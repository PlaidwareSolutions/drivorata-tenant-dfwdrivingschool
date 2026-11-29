import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes, currentSlug } from "./routes";
import { serveStatic } from "./static";
import { registerSeoRoutes } from "./seo";
import { createServer } from "http";

const app = express();
const httpServer = createServer(app);

// The upstream API key is the one setting the proxy cannot function without.
if (!process.env.DRIVORATA_API_KEY) {
  console.error(
    "FATAL: DRIVORATA_API_KEY is not set. Refusing to start: every upstream call would be sent unauthenticated.",
  );
  process.exit(1);
}

app.use(express.json());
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

// Liveness probe for the platform healthcheck. Registered before all other
// middleware so nothing can interfere with it, and always 200: upstream API
// availability is deliberately not part of liveness, so an upstream outage
// cannot put this service into a restart loop.
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", slug: currentSlug() || null });
});

// Request log: method/path/status/duration only. Response bodies carry
// student PII (enrollments) and must not reach stdout.
app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;

  res.on("finish", () => {
    if (path.startsWith("/api") && path !== "/api/health") {
      const duration = Date.now() - start;
      log(`${req.method} ${path} ${res.statusCode} in ${duration}ms`);
    }
  });

  next();
});

(async () => {
  await registerRoutes(httpServer, app);
  registerSeoRoutes(app);

  // Unmatched /api paths get a JSON 404 instead of falling through to the
  // SPA fallback, which would answer 200 with index.html.
  app.use("/api/{*path}", (_req, res) => {
    res.status(404).json({ message: "Not found" });
  });

  app.use((err: any, _req: Request, res: Response, next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    console.error("Internal Server Error:", err);

    if (res.headersSent) {
      return next(err);
    }

    return res.status(status).json({ message });
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (process.env.NODE_ENV === "production") {
    serveStatic(app);
  } else {
    const { setupVite } = await import("./vite");
    await setupVite(httpServer, app);
  }

  // Serve API + client on the platform-provided PORT (Railway injects it).
  const port = parseInt(process.env.PORT || "5000", 10);
  httpServer.listen(
    {
      port,
      host: "0.0.0.0",
    },
    () => {
      log(`serving on port ${port}`);
    },
  );
})();
