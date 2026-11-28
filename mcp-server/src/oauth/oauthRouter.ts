import crypto from "node:crypto";
import { Router, type Request, type Response } from "express";
import rateLimit from "express-rate-limit";
import { env } from "../config/env.js";
import { OAuthClient, OAuthCode, OAuthRefreshToken } from "./oauthModels.js";
import {
  generateOpaqueToken,
  sha256Hex,
  signMcpAccessToken,
  verifyMcpAccessToken,
  verifyPkceS256,
} from "./tokenUtils.js";
import { renderAuthorizePage } from "./loginTemplate.js";
import {
  createVaultSession,
  deleteVaultSession,
  getDecryptedJwt,
  touchVaultSession,
} from "../vault/vaultService.js";

const ACCESS_TOKEN_TTL_SECONDS = 15 * 60; // 15 minutes
const AUTH_CODE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "too_many_requests",
    error_description: "Too many requests. Please try again later.",
  },
});

function oauthError(
  res: Response,
  status: number,
  error: string,
  description: string
) {
  return res.status(status).json({ error, error_description: description });
}

function isValidRedirectUri(uri: string): boolean {
  try {
    const parsed = new URL(uri);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function createOAuthRouter(): Router {
  const router = Router();

  // ── 1. OAuth 2.0 Authorization Server Metadata (RFC 8414) ────────────────
  router.get("/.well-known/oauth-authorization-server", (_req: Request, res: Response) => {
    res.status(200).json({
      issuer: env.mcpPublicUrl,
      authorization_endpoint: `${env.mcpPublicUrl}/authorize`,
      token_endpoint: `${env.mcpPublicUrl}/token`,
      registration_endpoint: `${env.mcpPublicUrl}/register`,
      revocation_endpoint: `${env.mcpPublicUrl}/revoke`,
      response_types_supported: ["code"],
      grant_types_supported: ["authorization_code", "refresh_token"],
      code_challenge_methods_supported: ["S256"],
      token_endpoint_auth_methods_supported: ["none", "client_secret_post"],
      scopes_supported: ["mcp:read"],
    });
  });

  // ── 2. OAuth 2.0 Protected Resource Metadata (RFC 9728) ──────────────────
  router.get("/.well-known/oauth-protected-resource", (_req: Request, res: Response) => {
    res.status(200).json({
      resource: `${env.mcpPublicUrl}/mcp`,
      authorization_servers: [env.mcpPublicUrl],
      bearer_methods_supported: ["header"],
      scopes_supported: ["mcp:read"],
    });
  });

  // ── 3. Dynamic Client Registration (RFC 7591) ────────────────────────────
  router.post("/register", async (req: Request, res: Response) => {
    try {
      const {
        client_name,
        redirect_uris,
        grant_types,
        response_types,
        token_endpoint_auth_method,
        scope,
      } = req.body ?? {};

      if (
        !Array.isArray(redirect_uris) ||
        redirect_uris.length === 0 ||
        !redirect_uris.every((u) => typeof u === "string" && isValidRedirectUri(u))
      ) {
        return oauthError(
          res,
          400,
          "invalid_redirect_uri",
          "redirect_uris must be a non-empty array of valid HTTP/HTTPS URLs"
        );
      }

      const authMethod =
        token_endpoint_auth_method === "client_secret_post"
          ? "client_secret_post"
          : "none";

      const clientId = crypto.randomUUID();
      const rawSecret =
        authMethod === "client_secret_post" ? generateOpaqueToken(32) : undefined;

      const clientDoc = await OAuthClient.create({
        clientId,
        clientSecretHash: rawSecret ? sha256Hex(rawSecret) : undefined,
        clientName:
          typeof client_name === "string" && client_name.trim()
            ? client_name.trim().slice(0, 120)
            : "MCP Client",
        redirectUris: redirect_uris,
        grantTypes: Array.isArray(grant_types)
          ? grant_types
          : ["authorization_code", "refresh_token"],
        responseTypes: Array.isArray(response_types) ? response_types : ["code"],
        tokenEndpointAuthMethod: authMethod,
        scope: typeof scope === "string" && scope.trim() ? scope.trim() : "mcp:read",
      });

      return res.status(201).json({
        client_id: clientDoc.clientId,
        ...(rawSecret ? { client_secret: rawSecret } : {}),
        client_id_issued_at: Math.floor(Date.now() / 1000),
        client_name: clientDoc.clientName,
        redirect_uris: clientDoc.redirectUris,
        grant_types: clientDoc.grantTypes,
        response_types: clientDoc.responseTypes,
        token_endpoint_auth_method: clientDoc.tokenEndpointAuthMethod,
        scope: clientDoc.scope,
      });
    } catch {
      return oauthError(res, 500, "server_error", "Client registration failed");
    }
  });

  // ── 4. Authorization Endpoint (GET: render login page) ───────────────────
  router.get("/authorize", async (req: Request, res: Response) => {
    const responseType = String(req.query.response_type ?? "");
    const clientId = String(req.query.client_id ?? "");
    const redirectUri = String(req.query.redirect_uri ?? "");
    const codeChallenge = String(req.query.code_challenge ?? "");
    const codeChallengeMethod = String(req.query.code_challenge_method ?? "");
    const state = String(req.query.state ?? "");
    const scope = String(req.query.scope ?? "mcp:read") || "mcp:read";

    if (responseType !== "code") {
      return oauthError(res, 400, "unsupported_response_type", "Only response_type=code is supported");
    }

    if (!clientId || !redirectUri) {
      return oauthError(res, 400, "invalid_request", "client_id and redirect_uri are required");
    }

    const client = await OAuthClient.findOne({ clientId }).lean();
    if (!client) {
      return oauthError(res, 400, "invalid_client", "Unknown client_id");
    }

    if (!client.redirectUris.includes(redirectUri)) {
      return oauthError(res, 400, "invalid_request", "redirect_uri is not registered for this client");
    }

    if (!codeChallenge || codeChallengeMethod !== "S256") {
      return oauthError(
        res,
        400,
        "invalid_request",
        "PKCE with code_challenge_method=S256 is required"
      );
    }

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.status(200).send(
      renderAuthorizePage({
        clientName: client.clientName,
        clientId,
        redirectUri,
        codeChallenge,
        codeChallengeMethod,
        state,
        scope,
      })
    );
  });

  // ── 5. Authorization Endpoint (POST: authenticate via backend-v1) ────────
  router.post("/authorize", authLimiter, async (req: Request, res: Response) => {
    const {
      client_id: clientId = "",
      redirect_uri: redirectUri = "",
      code_challenge: codeChallenge = "",
      code_challenge_method: codeChallengeMethod = "",
      state = "",
      scope = "mcp:read",
      email = "",
      password = "",
    } = req.body ?? {};

    if (!clientId || !redirectUri || !codeChallenge || codeChallengeMethod !== "S256") {
      return oauthError(res, 400, "invalid_request", "Missing or invalid OAuth PKCE parameters");
    }

    const client = await OAuthClient.findOne({ clientId }).lean();
    if (!client || !client.redirectUris.includes(redirectUri)) {
      return oauthError(res, 400, "invalid_client", "Invalid client_id or redirect_uri");
    }

    const renderError = (status: number, msg: string) => {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      return res.status(status).send(
        renderAuthorizePage({
          clientName: client.clientName,
          clientId,
          redirectUri,
          codeChallenge,
          codeChallengeMethod,
          state,
          scope,
          errorMessage: msg,
        })
      );
    };

    if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
      return renderError(400, "Email and password are required.");
    }

    try {
      // Authenticate against backend-v1; password is never stored or logged
      const loginRes = await fetch(`${env.finsightApiUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const loginBody = (await loginRes.json()) as {
        success?: boolean;
        message?: string;
        data?: { token?: string; user?: { id?: string } };
      };

      if (!loginRes.ok || !loginBody.success || !loginBody.data?.token) {
        return renderError(
          401,
          loginBody.message || "Invalid email or password. Please try again."
        );
      }

      const finSightJwt = loginBody.data.token;
      const userId = loginBody.data.user?.id;

      // Store FinSight JWT encrypted in MongoDB vault
      const vaultSessionId = await createVaultSession({
        sessionType: "oauth",
        userId,
        finSightJwt,
        expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
      });

      // Issue short-lived authorization code (stored hashed)
      const rawCode = generateOpaqueToken(32);
      await OAuthCode.create({
        codeHash: sha256Hex(rawCode),
        clientId,
        redirectUri,
        codeChallenge,
        vaultSessionId,
        userId,
        scope: typeof scope === "string" && scope.trim() ? scope.trim() : "mcp:read",
        expiresAt: new Date(Date.now() + AUTH_CODE_TTL_MS),
      });

      const target = new URL(redirectUri);
      target.searchParams.set("code", rawCode);
      if (state) {
        target.searchParams.set("state", state);
      }

      return res.redirect(302, target.toString());
    } catch {
      return renderError(502, "Unable to reach FinSight authentication service.");
    }
  });

  // ── 6. Token Endpoint (authorization_code + rotating refresh_token) ──────
  router.post("/token", authLimiter, async (req: Request, res: Response) => {
    try {
      const { grant_type: grantType, client_id: clientId, client_secret: clientSecret } =
        req.body ?? {};

      if (typeof clientId !== "string" || !clientId) {
        return oauthError(res, 400, "invalid_request", "client_id is required");
      }

      const client = await OAuthClient.findOne({ clientId }).lean();
      if (!client) {
        return oauthError(res, 401, "invalid_client", "Unknown client_id");
      }

      if (client.tokenEndpointAuthMethod === "client_secret_post") {
        if (
          typeof clientSecret !== "string" ||
          !client.clientSecretHash ||
          sha256Hex(clientSecret) !== client.clientSecretHash
        ) {
          return oauthError(res, 401, "invalid_client", "Invalid client_secret");
        }
      }

      if (grantType === "authorization_code") {
        const {
          code,
          redirect_uri: redirectUri,
          code_verifier: codeVerifier,
        } = req.body ?? {};

        if (
          typeof code !== "string" ||
          typeof redirectUri !== "string" ||
          typeof codeVerifier !== "string"
        ) {
          return oauthError(
            res,
            400,
            "invalid_request",
            "code, redirect_uri, and code_verifier are required"
          );
        }

        // Atomically consume the authorization code to prevent replay
        const codeDoc = await OAuthCode.findOneAndDelete({
          codeHash: sha256Hex(code),
        }).lean();

        if (!codeDoc || new Date(codeDoc.expiresAt).getTime() <= Date.now()) {
          return oauthError(res, 400, "invalid_grant", "Authorization code is invalid or expired");
        }

        if (codeDoc.clientId !== clientId || codeDoc.redirectUri !== redirectUri) {
          return oauthError(res, 400, "invalid_grant", "Client or redirect_uri mismatch");
        }

        if (!verifyPkceS256(codeVerifier, codeDoc.codeChallenge)) {
          return oauthError(res, 400, "invalid_grant", "PKCE code_verifier verification failed");
        }

        const accessToken = signMcpAccessToken({
          sid: codeDoc.vaultSessionId,
          sub: codeDoc.userId,
          client_id: clientId,
          scope: codeDoc.scope,
        });

        const rawRefreshToken = generateOpaqueToken(32);
        await OAuthRefreshToken.create({
          tokenHash: sha256Hex(rawRefreshToken),
          clientId,
          vaultSessionId: codeDoc.vaultSessionId,
          userId: codeDoc.userId,
          scope: codeDoc.scope,
          revoked: false,
          expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
        });

        return res.status(200).json({
          access_token: accessToken,
          token_type: "Bearer",
          expires_in: ACCESS_TOKEN_TTL_SECONDS,
          refresh_token: rawRefreshToken,
          scope: codeDoc.scope,
        });
      }

      if (grantType === "refresh_token") {
        const { refresh_token: refreshToken } = req.body ?? {};
        if (typeof refreshToken !== "string" || !refreshToken) {
          return oauthError(res, 400, "invalid_request", "refresh_token is required");
        }

        const tokenDoc = await OAuthRefreshToken.findOne({
          tokenHash: sha256Hex(refreshToken),
        });

        if (
          !tokenDoc ||
          tokenDoc.revoked ||
          tokenDoc.clientId !== clientId ||
          new Date(tokenDoc.expiresAt).getTime() <= Date.now()
        ) {
          return oauthError(res, 400, "invalid_grant", "Refresh token is invalid or expired");
        }

        // Verify the underlying vault session is still alive
        const jwtInVault = await getDecryptedJwt(tokenDoc.vaultSessionId);
        if (!jwtInVault) {
          await OAuthRefreshToken.deleteMany({ vaultSessionId: tokenDoc.vaultSessionId });
          return oauthError(res, 400, "invalid_grant", "Session expired. Please re-authorize.");
        }

        // Rotate refresh token: revoke old one, issue new one
        tokenDoc.revoked = true;
        await tokenDoc.save();

        const newExpiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);
        await touchVaultSession(tokenDoc.vaultSessionId, newExpiresAt);

        const rawNewRefresh = generateOpaqueToken(32);
        await OAuthRefreshToken.create({
          tokenHash: sha256Hex(rawNewRefresh),
          clientId,
          vaultSessionId: tokenDoc.vaultSessionId,
          userId: tokenDoc.userId,
          scope: tokenDoc.scope,
          revoked: false,
          expiresAt: newExpiresAt,
        });

        const accessToken = signMcpAccessToken({
          sid: tokenDoc.vaultSessionId,
          sub: tokenDoc.userId,
          client_id: clientId,
          scope: tokenDoc.scope,
        });

        return res.status(200).json({
          access_token: accessToken,
          token_type: "Bearer",
          expires_in: ACCESS_TOKEN_TTL_SECONDS,
          refresh_token: rawNewRefresh,
          scope: tokenDoc.scope,
        });
      }

      return oauthError(res, 400, "unsupported_grant_type", "Unsupported grant_type");
    } catch {
      return oauthError(res, 500, "server_error", "Token issuance failed");
    }
  });

  // ── 7. Token Revocation Endpoint (RFC 7009) ──────────────────────────────
  router.post("/revoke", async (req: Request, res: Response) => {
    try {
      const { token } = req.body ?? {};
      if (typeof token === "string" && token) {
        const refreshDoc = await OAuthRefreshToken.findOne({
          tokenHash: sha256Hex(token),
        }).lean();

        if (refreshDoc) {
          await Promise.all([
            deleteVaultSession(refreshDoc.vaultSessionId),
            OAuthRefreshToken.deleteMany({ vaultSessionId: refreshDoc.vaultSessionId }),
          ]);
        } else {
          const claims = verifyMcpAccessToken(token);
          if (claims?.sid) {
            await Promise.all([
              deleteVaultSession(claims.sid),
              OAuthRefreshToken.deleteMany({ vaultSessionId: claims.sid }),
            ]);
          }
        }
      }
    } catch {
      // RFC 7009: revocation returns 200 even if token is invalid/unknown
    }
    return res.status(200).json({ success: true });
  });

  return router;
}
