import { db, ensureSchema, verifyPassword, signToken, readBody } from "./_lib.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    await ensureSchema();
    const { username, password } = await readBody(req);
    if (!username || !password) return res.status(400).json({ error: "用户名和密码不能为空" });

    const sql = db();
    const rows = await sql`select id, password_hash from users where username = ${username}`;
    if (!rows.length || !verifyPassword(password, rows[0].password_hash)) {
      return res.status(401).json({ error: "用户名或密码错误" });
    }

    return res.status(200).json({ token: signToken(rows[0].id) });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
