/**
 * Generates an idempotent Cloudflare D1 SQL statement to seed the initial ADMIN account
 * using the exact same PBKDF2-SHA256 format verified by `src/lib/auth/password.ts`.
 *
 * Usage:
 *   $env:ADMIN_USERNAME="admin"
 *   $env:ADMIN_FULL_NAME="Abinaya"
 *   $env:ADMIN_PASSWORD="your-strong-temp-password"
 *   npm run seed:admin
 *
 * Then execute the printed SQL against Cloudflare D1 using `cf d1 query` or save to a file.
 */
import crypto from 'node:crypto';

const username = (process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase();
const fullName = (process.env.ADMIN_FULL_NAME || 'Abinaya').trim();
const password = process.env.ADMIN_PASSWORD;

if (!password || password.length < 8) {
  console.error('Set ADMIN_PASSWORD (min 8 chars) before running seed:admin.');
  process.exit(1);
}

const salt = crypto.randomBytes(16);
const derived = crypto.pbkdf2Sync(password, salt, 100_000, 32, 'sha256');
const passwordHash = `pbkdf2$${salt.toString('hex')}$${derived.toString('hex')}`;
const id = crypto.randomUUID();
const sqlEscape = (v) => v.replaceAll("'", "''");

console.log(
  [
    '-- Run against D1 database skill-wings-db (76f02e2f-9ff8-4f96-828a-04c36c44effb):',
    `INSERT OR IGNORE INTO profiles (id, username, full_name, password_hash, role, status, must_change_password)`,
    `VALUES ('${id}', '${sqlEscape(username)}', '${sqlEscape(fullName)}', '${passwordHash}', 'ADMIN', 'ACTIVE', 1);`,
  ].join('\n'),
);
