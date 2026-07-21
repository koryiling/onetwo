import { db, ensureSchema, verifyPassword, hashPassword, readBody } from "./_lib.js";

// Minimal, email-less reset: the user proves ownership with their CURRENT
// password, then sets a new one. (A real "forgot password" flow would email a
// one-time link — add that later if you wire up an email provider.)
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    await ensureSchema();
    const { username, currentPassword, newPassword } = await readBody(req);
    if (!username || !currentPassword || !newPassword) {
      return res.status(400).json({ error: "请填写所有字段" });
    }

    const sql = db();
    const rows = await sql`select id, password_hash from users where username = ${username}`;
    if (!rows.length || !verifyPassword(currentPassword, rows[0].password_hash)) {
      return res.status(401).json({ error: "用户名或当前密码错误" });
    }

    await sql`update users set password_hash = ${hashPassword(newPassword)} where id = ${rows[0].id}`;
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
