import { db, ensureSchema, hashPassword, signToken, readBody, COLORS, ANIMALS } from "./_lib.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    await ensureSchema();
    const { username, password, color, animal } = await readBody(req);

    if (!username || !password) return res.status(400).json({ error: "用户名和密码不能为空" });
    if (String(username).length > 32) return res.status(400).json({ error: "用户名过长" });

    const c = COLORS.includes(color) ? color : COLORS[3];
    const a = ANIMALS.includes(animal) ? animal : ANIMALS[0];

    const sql = db();
    const exists = await sql`select id from users where username = ${username}`;
    if (exists.length) return res.status(409).json({ error: "用户名已存在" });

    const rows = await sql`
      insert into users (username, password_hash, color, animal)
      values (${username}, ${hashPassword(password)}, ${c}, ${a})
      returning id`;

    return res.status(200).json({ token: signToken(rows[0].id) });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
