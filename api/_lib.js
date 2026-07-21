// Shared helpers for the API routes.
// Files starting with "_" are NOT exposed as routes by Vercel.
import postgres from "postgres";
import { scryptSync, randomBytes, timingSafeEqual, createHmac } from "crypto";

// Keep these two lists in sync with the front-end (index.html / profile.html).
export const COLORS = [
  "#e8546b", "#f2954e", "#f5c542", "#8bc34a", "#3fae84",
  "#4bb6c9", "#5b8def", "#7e6bd8", "#d16ba5", "#8d9199",
];
export const ANIMALS = ["🐱", "🐶", "🐯", "🐰", "🐸", "🦊", "🐹", "🐻", "🐨", "🐷", "🐧", "🐥"];

// ---- database ----
let _sql;
export function db() {
  if (!_sql) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    // prepare:false is required for the Supabase transaction pooler (port 6543).
    _sql = postgres(url, { prepare: false });
  }
  return _sql;
}

let _ready = false;
export async function ensureSchema() {
  if (_ready) return;
  const sql = db();
  await sql`
    create table if not exists users (
      id            serial primary key,
      username      text unique not null,
      password_hash text not null,
      color         text not null default '#8bc34a',
      animal        text not null default '🐱',
      balance       integer not null default 0,
      created_at    timestamptz not null default now()
    )`;
  _ready = true;
}

// ---- passwords ----
export function hashPassword(pw) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(pw, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(pw, stored) {
  if (!stored || !stored.includes(":")) return false;
  const [salt, hash] = stored.split(":");
  const hashBuf = Buffer.from(hash, "hex");
  const testBuf = scryptSync(pw, salt, 64);
  return hashBuf.length === testBuf.length && timingSafeEqual(hashBuf, testBuf);
}

// ---- session tokens (HMAC-signed, no DB session table needed) ----
const SECRET = process.env.SESSION_SECRET || "dev-insecure-secret-change-me";
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function signToken(uid) {
  const payload = `${uid}.${Date.now() + WEEK_MS}`;
  const sig = createHmac("sha256", SECRET).update(payload).digest("base64url");
  return `${Buffer.from(payload).toString("base64url")}.${sig}`;
}

export function verifyToken(token) {
  if (!token) return null;
  const [b64, sig] = token.split(".");
  if (!b64 || !sig) return null;
  const payload = Buffer.from(b64, "base64url").toString();
  const expect = createHmac("sha256", SECRET).update(payload).digest("base64url");
  if (sig !== expect) return null;
  const [uid, exp] = payload.split(".");
  if (Date.now() > Number(exp)) return null;
  return Number(uid);
}

export function bearer(req) {
  return verifyToken((req.headers.authorization || "").replace(/^Bearer\s+/i, ""));
}

// ---- request body ----
export async function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  let raw = "";
  for await (const chunk of req) raw += chunk;
  try {
    return JSON.parse(raw || "{}");
  } catch {
    return {};
  }
}
