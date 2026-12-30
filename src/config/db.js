const { Pool } = require("pg");
const { DATABASE_URL, DB_SSL, NODE_ENV } = require("./env");

if (!DATABASE_URL) {
  console.warn("[DB] DATABASE_URL is not set. Configure .env before querying PostgreSQL.");
}

const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: DB_SSL || NODE_ENV === "production" ? { rejectUnauthorized: false } : false,
});

pool.on("error", (err) => {
  console.error("[DB] Unexpected idle client error:", err.message);
});

const query = (text, params = []) => pool.query(text, params);

const initDatabase = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(80) NOT NULL CHECK (char_length(btrim(name)) >= 2),
      email VARCHAR(120) NOT NULL UNIQUE,
      age INTEGER NOT NULL CHECK (age BETWEEN 1 AND 120),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_users_email_lower ON users (LOWER(email));
  `);
};

module.exports = {
  pool,
  query,
  initDatabase,
};
