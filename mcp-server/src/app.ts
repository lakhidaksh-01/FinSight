import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env.js";
import { isMongoConnected } from "./db/mongo.js";
import { createOAuthRouter } from "./oauth/oauthRouter.js";
import { createMcpRouter } from "./mcp/mcpRouter.js";
import { createChatSessionRouter } from "./chat/chatSessionRouter.js";
import { createChatRouter } from "./chat/chatRouter.js";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use(
    helmet({
      // Allow /authorize POST form to 302-redirect to external OAuth redirect_uri
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          formAction: ["*"],
        },
      },
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || env.allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error("Origin not allowed by CORS"));
      },
      credentials: true,
      methods: ["GET", "POST", "DELETE", "OPTIONS"],
    })
  );

  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "1mb" }));

  // Service root ping
  app.get("/", (_req: Request, res: Response) => {
    res.status(200).json({
      success: true,
      service: "finsight-mcp-server",
      status: "running",
    });
  });

  // Render health check
  app.get("/health", (_req: Request, res: Response) => {
    const databaseConnected = isMongoConnected();
    res.status(databaseConnected ? 200 : 503).json({
      success: databaseConnected,
      status: databaseConnected ? "healthy" : "unhealthy",
      database: databaseConnected ? "connected" : "unavailable",
    });
  });

  // OAuth 2.1 discovery, registration, authorization, token, revocation
  app.use(createOAuthRouter());

  // Streamable HTTP MCP endpoint (/mcp)
  app.use(createMcpRouter());

  // FinSight in-app chatbot session endpoints (/chat/session/*)
  app.use(createChatSessionRouter());

  // FinSight in-app chatbot message endpoint (/chat/message)
  app.use("/chat", createChatRouter());

  // 404 handler
  app.use((_req: Request, res: Response) => {
    res.status(404).json({
      success: false,
      message: "Route not found",
    });
  });

  // Global error handler (never leaks tokens or internal stack traces)
  app.use(
    (err: Error & { statusCode?: number }, _req: Request, res: Response, _next: NextFunction) => {
      const statusCode =
        err.message === "Origin not allowed by CORS" ? 403 : err.statusCode ?? 500;
      const message =
        statusCode >= 500 && env.nodeEnv === "production"
          ? "Internal server error"
          : err.message || "Internal server error";

      res.status(statusCode).json({
        success: false,
        message,
      });
    }
  );

  return app;
}
