// GET /api/resolve?slug=nom  ->  { repo: "egasi/repo" } yoki 404. nom.kiring.uz sahifasi shuni ishlatadi.
import { sqlClient, slugProblem, repoById, hasTopic, STORE_TOPIC, send } from "./_lib.js";

export default async function handler(req, res) {
  if (req.method !== "GET") return send(res, 405, { error: "method" });
  const slug = String(req.query?.slug ?? "").toLowerCase();
  if (slugProblem(slug)) return send(res, 404, { error: "not_found" }, "public, s-maxage=60");

  try {
    const sql = sqlClient();
    const rows = await sql`select repo_id, repo from links where slug = ${slug}`;
    if (!rows.length) return send(res, 404, { error: "not_found" }, "public, s-maxage=30");
    const row = rows[0];

    // Repo raqami bo'yicha olamiz: repo nomi o'zgargan bo'lsa ham topiladi
    const r = await repoById(row.repo_id);
    if (!r || r.private || !hasTopic(r, STORE_TOPIC)) {
      return send(res, 404, { error: "not_found" }, "public, s-maxage=30");
    }
    if (r.full_name && r.full_name !== row.repo) {
      try {
        await sql`update links set repo = ${r.full_name} where slug = ${slug} and repo_id = ${row.repo_id}`;
      } catch {
        /* ahamiyatsiz */
      }
    }
    return send(res, 200, { repo: r.full_name || row.repo }, "public, s-maxage=60, stale-while-revalidate=300");
  } catch (e) {
    return send(res, 503, { error: "unavailable" });
  }
}
