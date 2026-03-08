import type { Express } from "express";
import { type Server } from "http";
import { createProxyMiddleware, fixRequestBody } from "http-proxy-middleware";

const GO_BACKEND_PORT = process.env.GO_API_PORT || "3001";
const GO_BACKEND_URL = process.env.GO_BACKEND_URL || `http://127.0.0.1:${GO_BACKEND_PORT}`;

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.use(
    "/api",
    createProxyMiddleware({
      target: GO_BACKEND_URL,
      changeOrigin: true,
      pathRewrite: (path, req) => `/api${path}`,
      on: {
        proxyReq: fixRequestBody,
      },
    })
  );

  return httpServer;
}
