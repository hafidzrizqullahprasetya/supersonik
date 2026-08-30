const { Pool } = require("pg");
const config = require("../config");

const connectionString = config.databaseUrl;

const pool = new Pool({
  connectionString,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on("error", (err) => {
  console.error("[PostgreSQL Pool Error]:", err);
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
};
