const { Pool } = require("pg");

if (!process.env.POSTGRES_URL) {
  console.error("POSTGRES_URL is required");
  process.exit(1);
}

const pool = new Pool({ connectionString: process.env.POSTGRES_URL, max: 1 });

/** Tagged-template shim, same shape as the Neon driver this used to call. */
async function sql(strings, ...values) {
  let text = "";
  for (let i = 0; i < strings.length; i++) {
    text += strings[i];
    if (i < values.length) text += `$${i + 1}`;
  }
  const result = await pool.query(text, values);
  return result.rows;
}

(async () => {
  await sql`CREATE TABLE IF NOT EXISTS admin_users (
    id SERIAL PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    last_login TIMESTAMPTZ
  )`;
  console.log("admin_users table created");

  const hash = "$2b$12$9WVtvjf/.JTJQ5qPa3ZY1OPq332kRhIaQP.23TDpsJip8A9muxEHq";
  await sql`INSERT INTO admin_users (username, password_hash) VALUES ('admin', ${hash}) ON CONFLICT (username) DO UPDATE SET password_hash = ${hash}`;
  console.log("admin user created/updated");

  const rows = await sql`SELECT id, username, created_at FROM admin_users`;
  console.log("Users:", JSON.stringify(rows));
  await pool.end();
})().catch(e => { console.error(e); process.exit(1); });
