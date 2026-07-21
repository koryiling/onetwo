import { db, ensureSchema, bearer, readBody, COLORS, ANIMALS } from "./_lib.js";

// GET  /api/profile        -> { username, color, animal, balance }
// POST /api/profile        -> update color/animal, returns the new profile
// Auth: Authorization: Bearer <token>
export default async function handler(req, res) {
  try {
    await ensureSchema();
    const uid = bearer(req);
    if (!uid) return res.status(401).json({ error: "未登录" });

    const sql = db();

    if (req.method === "GET") {
      const rows = await sql`select username, color, animal, balance from users where id = ${uid}`;
      if (!rows.length) return res.status(404).json({ error: "用户不存在" });
      return res.status(200).json(rows[0]);
    }

    if (req.method === "POST") {
      const { color, animal } = await readBody(req);
      const c = COLORS.includes(color) ? color : null;
      const a = ANIMALS.includes(animal) ? animal : null;
      if (!c && !a) return res.status(400).json({ error: "无效的选择" });

      await sql`
        update users
        set color = coalesce(${c}, color),
            animal = coalesce(${a}, animal)
        where id = ${uid}`;

      const rows = await sql`select username, color, animal, balance from users where id = ${uid}`;
      return res.status(200).json(rows[0]);
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
