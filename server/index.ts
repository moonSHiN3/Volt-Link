import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { serveStatic } from "./static";
import { createServer } from "http";
import { spawn } from "child_process";
import path from "path";

const app = express();
const httpServer = createServer(app);

declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}

app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);

app.use(express.urlencoded({ extended: false }));

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  console.log(`${formattedTime} [${source}] ${message}`);
}

function startGoBackend() {
  const backendDir = path.resolve(process.cwd(), "backend");

  log("Building Go backend...", "go-backend");

  const build = spawn("go", ["build", "-o", "/tmp/voltlink-api", "."], {
    cwd: backendDir,
    env: { ...process.env, CGO_ENABLED: "0" },
    stdio: "pipe",
  });

  build.stdout.on("data", (data: Buffer) => {
    log(data.toString().trim(), "go-build");
  });
  build.stderr.on("data", (data: Buffer) => {
    log(data.toString().trim(), "go-build");
  });

  build.on("close", (code: number | null) => {
    if (code !== 0) {
      log(`Go build failed with code ${code}`, "go-backend");
      return;
    }

    log("Go backend built successfully, starting...", "go-backend");

    const goProcess = spawn("/tmp/voltlink-api", [], {
      cwd: backendDir,
      env: process.env,
      stdio: "pipe",
    });

    goProcess.stdout.on("data", (data: Buffer) => {
      const lines = data.toString().trim().split("\n");
      lines.forEach((line: string) => {
        if (line.trim()) log(line.trim(), "go-api");
      });
    });

    goProcess.stderr.on("data", (data: Buffer) => {
      const lines = data.toString().trim().split("\n");
      lines.forEach((line: string) => {
        if (line.trim()) log(line.trim(), "go-api");
      });
    });

    goProcess.on("close", (code: number | null) => {
      log(`Go backend exited with code ${code}`, "go-backend");
    });

    process.on("exit", () => {
      goProcess.kill();
    });
  });
}

app.use((req, res, next) => {
  const start = Date.now();
  const reqPath = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (reqPath.startsWith("/api")) {
      let logLine = `${req.method} ${reqPath} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  if (process.env.SKIP_GO_START !== "true") {
    startGoBackend();
  }

  await registerRoutes(httpServer, app);

  app.use((err: any, _req: Request, res: Response, next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    console.error("Internal Server Error:", err);

    if (res.headersSent) {
      return next(err);
    }

    return res.status(status).json({ message });
  });

  if (process.env.NODE_ENV === "production") {
    serveStatic(app);
  } else {
    const { setupVite } = await import("./vite");
    await setupVite(httpServer, app);
  }

  const port = parseInt(process.env.PORT || "8080", 10);
  httpServer.listen(
    {
      port,
      host: "0.0.0.0",
      reusePort: true,
    },
    () => {
      log(`serving on port ${port}`);
    },
  );
})();
