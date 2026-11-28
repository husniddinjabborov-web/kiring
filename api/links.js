// GET /api/links?repos=egasi/repo,egasi/boshqa  ->  { links: { "egasi/repo": "nom" } }  (dasturda havolani ko'rsatish uchun)
import { sqlClient, parseRepo, send } from "./_lib.js";

export default async function handler(req, res) {
  if (req.method !== "GET") return send(res, 405, { error: "method" });
  const raw = String(req.query?.repos ?? "");
  const list = [];
  for (const part of raw.split(",")) {
    const ref = parseRepo(part.trim());
    if (ref) list.push(ref.full.toLowerCase());
    if (list.length >= 100) break;
  }
  if (!list.length) return send(res, 200, { links: {} }, "public, s-maxage=30");

  try {
    const sql = sqlClient();
    const rows = await sql`select slug, repo from links where lower(repo) = any(${list})`;
    const links = {};
    for (const r of rows) links[String(r.repo).toLowerCase()] = r.slug;
    return send(res, 200, { links }, "public, s-maxage=30, stale-while-revalidate=120");
  } catch (e) {
    return send(res, 503, { error: "unavailable" });
  }
}
