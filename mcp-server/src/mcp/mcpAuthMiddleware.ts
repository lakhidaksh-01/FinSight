import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";
import { verifyMcpAccessToken } from "../oauth/tokenUtils.js";
import { VaultSession } from "../vault/vaultModel.js";

export interface AuthenticatedMcpRequest extends Request {
  mcpSessionId?: string;
  mcpUserId?: string;
}

function sendUnauthorized(res: Response, errorDescription: string): void {
  const resourceMetadataUrl = `${env.mcpPublicUrl}/.well-known/oauth-protected-resource`;
  res.setHeader(
    "WWW-Authenticate",
    `Bearer resource_metadata="${resourceMetadataUrl}", scope="mcp:read", error="invalid_token", error_description="${errorDescription}"`
  );
  res.status(401).json({
    jsonrpc: "2.0",
    error: {
      code: -32001,
      message: errorDescription,
    },
    id: null,
  });
}

export async function requireMcpAuth(
  req: AuthenticatedMcpRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    sendUnauthorized(res, "Bearer access token required");
    return;
  }

  const token = authHeader.slice("Bearer ".length).trim();
  const claims = verifyMcpAccessToken(token);
  if (!claims) {
    sendUnauthorized(res, "Invalid or expired MCP access token");
    return;
  }

  // Ensure the vault session is still present and not expired/revoked
  const sessionExists = await VaultSession.exists({
    sessionId: claims.sid,
    expiresAt: { $gt: new Date() },
  });

  if (!sessionExists) {
    sendUnauthorized(res, "Session expired or revoked. Please re-authenticate.");
    return;
  }

  req.mcpSessionId = claims.sid;
  req.mcpUserId = claims.sub;
  next();
}
