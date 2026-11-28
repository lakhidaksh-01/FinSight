import type { NextFunction, Request, Response } from "express";
import { verifyChatToken } from "../oauth/tokenUtils.js";
import { VaultSession } from "../vault/vaultModel.js";

export interface AuthenticatedChatRequest extends Request {
  chatSessionId?: string;
  chatUserId?: string;
}

export async function requireChatAuth(
  req: AuthenticatedChatRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({
      success: false,
      code: "session_expired",
      message: "Chat token required",
    });
    return;
  }

  const token = authHeader.slice("Bearer ".length).trim();
  const claims = verifyChatToken(token);
  if (!claims) {
    res.status(401).json({
      success: false,
      code: "session_expired",
      message: "Invalid or expired chat token",
    });
    return;
  }

  const session = await VaultSession.findOne({
    sessionId: claims.sid,
    sessionType: "chat",
    expiresAt: { $gt: new Date() },
  })
    .select("sessionId chatJti userId")
    .lean();

  if (!session || session.chatJti !== claims.jti) {
    res.status(401).json({
      success: false,
      code: "session_expired",
      message: "Chat session expired or invalidated",
    });
    return;
  }

  req.chatSessionId = claims.sid;
  req.chatUserId = claims.sub ?? session.userId;
  next();
}
