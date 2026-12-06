import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import type { AppConfig } from "./config.js";
import type { ApiStore } from "./db/store.js";
import { createAuthRoutes } from "./routes/auth.js";
import { createChantsRoutes } from "./routes/chants.js";
import { createMediaApiRoutes, createMediaStaticRoutes } from "./routes/media.js";
import { createSettingsRoutes } from "./routes/settings.js";

export function createApp(store: ApiStore, config: AppConfig) {
  const allowedOrigins = new Set(config.corsOrigins);

  const app = new Hono()
    .use(
      "*",
      secureHeaders({
        crossOriginResourcePolicy: "cross-origin",
        xFrameOptions: "DENY",
        xContentTypeOptions: "nosniff",
        referrerPolicy: "strict-origin-when-cross-origin",
      }),
    )
    .use(
      "/api/*",
      cors({
        origin: (origin) => (origin && allowedOrigins.has(origin) ? origin : ""),
        allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allowHeaders: ["Content-Type", "Authorization"],
        maxAge: 86400,
      }),
    )
    .use(
      "/api/*",
      bodyLimit({
        maxSize: 55 * 1024 * 1024,
        onError: (c) => c.json({ error: "Payload terlalu besar" }, 413),
      }),
    )
    .route("/media", createMediaStaticRoutes(config))
    .route("/api/auth", createAuthRoutes(store, config))
    .route("/api/chants", createChantsRoutes(store, config))
    .route("/api/settings", createSettingsRoutes(store, config))
    .route("/api/media", createMediaApiRoutes(config))
    .get("/api/health", (c) =>
      c.json({
        status: "ok",
        timestamp: new Date().toISOString(),
        service: "civilion-api",
        version: "2.0.0",
      }),
    );

  app.notFound((c) => c.json({ error: `Endpoint not found: ${c.req.method} ${c.req.path}` }, 404));

  app.onError((err, c) => {
    console.error("[API Unhandled Error]:", err);
    return c.json({ error: "Internal Server Error" }, 500);
  });

  return app;
}

export type AppType = ReturnType<typeof createApp>;
