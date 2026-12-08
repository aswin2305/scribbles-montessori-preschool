import "dotenv/config";
import bcrypt from "bcryptjs";
import { pool } from "../config/db.js";

const [username, password] = process.argv.slice(2);

if (!username || !password) {
  console.error('Usage: node scripts/seedAdmin.js <username> "<password>"');
  process.exit(1);
}
if (username.length < 3 || username.length > 50) {
  console.error("Username must be 3 to 50 characters.");
  process.exit(1);
}
if (password.length < 10) {
  console.error("Password must be at least 10 characters.");
  process.exit(1);
}

const hash = await bcrypt.hash(password, 12);

await pool.query(
  `insert into admins (username, password_hash) values ($1, $2)
   on conflict (username) do update set password_hash = excluded.password_hash`,
  [username.toLowerCase(), hash]
);

console.log(`Admin "${username.toLowerCase()}" saved.`);
await pool.end();