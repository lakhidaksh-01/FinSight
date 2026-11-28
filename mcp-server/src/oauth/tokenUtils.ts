import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export interface McpAccessTokenClaims {
  typ: "mcp_access";
  sid: string;
  sub?: string;
  client_id: string;
  scope: string;
}

function getSigningSecret(): string {
  if (!env.tokenSigningSecret) {
    throw new Error("TOKEN_SIGNING_SECRET is not configured");
  }
  return env.tokenSigningSecret;
}

export function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex");
}

export function verifyPkceS256(codeVerifier: string, codeChallenge: string): boolean {
  const computed = crypto
    .createHash("sha256")
    .update(codeVerifier, "ascii")
    .digest("base64url");
  const a = Buffer.from(computed);
  const b = Buffer.from(codeChallenge);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * Issue a 15-minute MCP access token.
 */
export function signMcpAccessToken(claims: Omit<McpAccessTokenClaims, "typ">): string {
  const payload: McpAccessTokenClaims = {
    typ: "mcp_access",
    ...claims,
  };
  return jwt.sign(payload, getSigningSecret(), {
    expiresIn: "15m",
    issuer: env.mcpPublicUrl,
  });
}

/**
 * Verify an MCP access token and return its claims, or null if invalid/expired.
 */
export function verifyMcpAccessToken(token: string): McpAccessTokenClaims | null {
  try {
    const decoded = jwt.verify(token, getSigningSecret(), {
      issuer: env.mcpPublicUrl,
    }) as Partial<McpAccessTokenClaims>;

    if (decoded.typ !== "mcp_access" || !decoded.sid || !decoded.client_id) {
      return null;
    }
    return decoded as McpAccessTokenClaims;
  } catch {
    return null;
  }
}

export function generateOpaqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

export interface ChatTokenClaims {
  typ: "chat";
  sid: string;
  sub?: string;
  jti: string;
}

/**
 * Issue a 5-minute chat token scoped only to chat endpoints.
 */
export function signChatToken(claims: Omit<ChatTokenClaims, "typ">): string {
  const payload: ChatTokenClaims = {
    typ: "chat",
    ...claims,
  };
  return jwt.sign(payload, getSigningSecret(), {
    expiresIn: "5m",
    issuer: env.mcpPublicUrl,
  });
}

/**
 * Verify a chat token and return its claims, or null if invalid/expired.
 */
export function verifyChatToken(token: string): ChatTokenClaims | null {
  try {
    const decoded = jwt.verify(token, getSigningSecret(), {
      issuer: env.mcpPublicUrl,
    }) as Partial<ChatTokenClaims>;

    if (decoded.typ !== "chat" || !decoded.sid || !decoded.jti) {
      return null;
    }
    return decoded as ChatTokenClaims;
  } catch {
    return null;
  }
}
