import crypto from "node:crypto";
import { Router, type Request, type Response } from "express";
import {
  callBackend,
  FinSightAuthError,
} from "../backend/finsightClient.js";
import { signChatToken } from "../oauth/tokenUtils.js";
import {
  createVaultSession,
  deleteVaultSession,
  touchVaultSession,
} from "../vault/vaultService.js";
import {
  requireChatAuth,
  type AuthenticatedChatRequest,
} from "./chatAuthMiddleware.js";

const CHAT_SESSION_TTL_MS = 5 * 60 * 1000; // 5 minutes
const CHAT_SESSION_TTL_SECONDS = 5 * 60;

export function createChatSessionRouter(): Router {
  const router = Router();

  // ── 1. Start chat session ─────────────────────────────────────────────────
  // Frontend sends the logged-in user's FinSight JWT once.
  // Verified via GET /api/profile; stored encrypted in MongoDB vault.
  router.post("/chat/session/start", async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization;
    const headerToken =
      authHeader && authHeader.startsWith("Bearer ")
        ? authHeader.slice("Bearer ".length).trim()
        : undefined;
    const bodyToken =
      typeof req.body?.token === "string" ? req.body.token.trim() : undefined;

    const finSightJwt = bodyToken || headerToken;
    if (!finSightJwt) {
      return res.status(400).json({
        success: false,
        message: "FinSight JWT is required",
      });
    }

    try {
      const profileRes = await callBackend("/api/profile", finSightJwt);
      const profileData = profileRes.data as { _id?: string; id?: string } | undefined;
      const userId = profileData?._id ?? profileData?.id;

      const jti = crypto.randomUUID();
      const expiresAt = new Date(Date.now() + CHAT_SESSION_TTL_MS);

      const sessionId = await createVaultSession({
        sessionType: "chat",
        userId,
        chatJti: jti,
        finSightJwt,
        expiresAt,
      });

      const chatToken = signChatToken({
        sid: sessionId,
        sub: userId,
        jti,
      });

      return res.status(200).json({
        success: true,
        data: {
          chatToken,
          expiresIn: CHAT_SESSION_TTL_SECONDS,
        },
      });
    } catch (error) {
      if (error instanceof FinSightAuthError) {
        return res.status(401).json({
          success: false,
          code: "session_expired",
          message: "FinSight session is invalid or expired",
        });
      }
      return res.status(502).json({
        success: false,
        message: "Unable to verify FinSight session",
      });
    }
  });

  // ── 2. Refresh chat session (~every 4 minutes) ───────────────────────────
  // Issues a new 5-minute chat token and invalidates the previous one.
  router.post(
    "/chat/session/refresh",
    requireChatAuth,
    async (req: AuthenticatedChatRequest, res: Response) => {
      const sessionId = req.chatSessionId!;
      const newJti = crypto.randomUUID();
      const newExpiresAt = new Date(Date.now() + CHAT_SESSION_TTL_MS);

      const updated = await touchVaultSession(sessionId, newExpiresAt, newJti);
      if (!updated) {
        return res.status(401).json({
          success: false,
          code: "session_expired",
          message: "Chat session expired",
        });
      }

      const chatToken = signChatToken({
        sid: sessionId,
        sub: req.chatUserId,
        jti: newJti,
      });

      return res.status(200).json({
        success: true,
        data: {
          chatToken,
          expiresIn: CHAT_SESSION_TTL_SECONDS,
        },
      });
    }
  );

  // ── 3. End chat session (on logout) ──────────────────────────────────────
  router.post(
    "/chat/session/end",
    requireChatAuth,
    async (req: AuthenticatedChatRequest, res: Response) => {
      await deleteVaultSession(req.chatSessionId!);
      return res.status(200).json({
        success: true,
        message: "Chat session ended",
      });
    }
  );

  return router;
}
