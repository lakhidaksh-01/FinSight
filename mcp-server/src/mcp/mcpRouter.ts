import { Router, type Response } from "express";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { TOOLS } from "../tools/registry.js";
import { FinSightAuthError } from "../backend/finsightClient.js";
import {
  requireMcpAuth,
  type AuthenticatedMcpRequest,
} from "./mcpAuthMiddleware.js";

function createMcpServerForSession(sessionId: string): McpServer {
  const server = new McpServer({
    name: "finsight",
    version: "1.0.0",
  });

  for (const tool of TOOLS) {
    server.tool(
      tool.name,
      tool.description,
      tool.inputSchema,
      async (args) => {
        try {
          const result = await tool.handler(args, { sessionId });
          return {
            content: [
              {
                type: "text" as const,
                text: JSON.stringify(result, null, 2),
              },
            ],
          };
        } catch (error) {
          const message =
            error instanceof FinSightAuthError
              ? "FinSight session expired. Please re-authenticate via OAuth."
              : error instanceof Error
                ? error.message
                : String(error);

          return {
            content: [{ type: "text" as const, text: `Error: ${message}` }],
            isError: true,
          };
        }
      }
    );
  }

  return server;
}

export function createMcpRouter(): Router {
  const router = Router();

  router.post("/mcp", requireMcpAuth, async (req: AuthenticatedMcpRequest, res: Response) => {
    const sessionId = req.mcpSessionId!;
    const mcpServer = createMcpServerForSession(sessionId);
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined, // stateless mode for horizontal scalability
    });

    res.on("close", () => {
      void transport.close();
      void mcpServer.close();
    });

    try {
      await mcpServer.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (error) {
      if (!res.headersSent) {
        const message = error instanceof Error ? error.message : "MCP transport error";
        res.status(500).json({
          jsonrpc: "2.0",
          error: { code: -32603, message },
          id: null,
        });
      }
    }
  });

  // In stateless Streamable HTTP mode, GET SSE stream & DELETE session are not used
  router.get("/mcp", requireMcpAuth, (_req: AuthenticatedMcpRequest, res: Response) => {
    res.status(405).setHeader("Allow", "POST").json({
      jsonrpc: "2.0",
      error: { code: -32000, message: "Method not allowed in stateless mode" },
      id: null,
    });
  });

  router.delete("/mcp", requireMcpAuth, (_req: AuthenticatedMcpRequest, res: Response) => {
    res.status(405).setHeader("Allow", "POST").json({
      jsonrpc: "2.0",
      error: { code: -32000, message: "Method not allowed in stateless mode" },
      id: null,
    });
  });

  return router;
}
