import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import {
  requireChatAuth,
  type AuthenticatedChatRequest,
} from "./chatAuthMiddleware.js";
import { chatService } from "./chatService.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { z } from "zod";

// ── Rate limiting: 10 chat messages per minute per client ──────────────────
const chatRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // 10 messages per window
  message: { success: false, message: "Too many messages. Please wait a moment." },
  standardHeaders: true,
  legacyHeaders: false,
});

const messageSchema = z.object({
  role: z.enum(["user", "assistant", "system", "tool"]),
  content: z.string().min(1),
  tool_call_id: z.string().optional(),
});

const chatRequestSchema = z.object({
  messages: z.array(messageSchema).min(1),
  stream: z.boolean().optional().default(false),
});

export function createChatRouter(): Router {
  const router = Router();

  // ── POST /chat/message ───────────────────────────────────────────────────
  // Requires a valid chat token. Runs the LLM tool-calling loop over the
  // shared read-only tool registry and returns the assistant's reply.
  router.post(
    "/message",
    chatRateLimit,
    requireChatAuth,
    asyncHandler(async (req, res) => {
      const { messages, stream } = chatRequestSchema.parse(req.body);
      const sessionId = (req as AuthenticatedChatRequest).chatSessionId;
      if (!sessionId) {
        return res.status(401).json({
          success: false,
          code: "session_expired",
          message: "Chat session expired",
        });
      }

      const reply = await chatService.processMessage(messages, sessionId);
      // `stream` is accepted for API compatibility; the full reply is always
      // returned (providers without streaming fall back to the full reply).
      void stream;

      return res.status(200).json({
        success: true,
        data: {
          message: {
            role: "assistant",
            content: reply ?? "",
          },
        },
      });
    })
  );

  return router;
}
