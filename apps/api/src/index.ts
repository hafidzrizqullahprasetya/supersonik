import fs from "node:fs";
import { serve } from "@hono/node-server";
import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { createDbConnection } from "./db/index.js";
import { migrateAndSeed } from "./db/migrate.js";
import { createDrizzleStore } from "./db/store.js";

async function main() {
  const config = loadConfig();
  fs.mkdirSync(config.mediaRoot, { recursive: true });

  const { pool, db } = createDbConnection(config.databaseUrl);
  await migrateAndSeed(pool, db, config);

  const store = createDrizzleStore(db);
  const app = createApp(store, config);

  const server = serve(
    {
      fetch: app.fetch,
      hostname: "0.0.0.0",
      port: config.port,
    },
    (info) => {
      console.log(`Civilion API v2 listening on http://0.0.0.0:${info.port}`);
    },
  );

  const shutdown = async () => {
    server.close();
    await pool.end();
    process.exit(0);
  };

  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

main().catch((err) => {
  console.error("[Startup Error]:", err);
  process.exit(1);
});
