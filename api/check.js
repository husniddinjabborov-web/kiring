// GET /api/check?slug=nom&repo=egasi/repo  ->  { ok: true } yoki { ok: false, reason: "format" | "reserved" | "taken" }
import { sqlClient, slugProblem, holderValid, send } from "./_lib.js";

export default async function handler(req, res) {
  if (req.method !== "GET") return send(res, 405, { error: "method" });
  const slug = String(req.query?.slug ?? "").toLowerCase();
  const repo = typeof req.query?.repo === "string" ? req.query.repo.toLowerCase() : "";

  const bad = slugProblem(slug);
  if (bad) return send(res, 200, { ok: false, reason: bad });

  try {
    const sql = sqlClient();
    const rows = await sql`select repo_id, repo from links where slug = ${slug}`;
    if (!rows.length) return send(res, 200, { ok: true });
    const row = rows[0];
    if (repo && String(row.repo).toLowerCase() === repo) return send(res, 200, { ok: true, own: true });
    // Egasi nashrdan olib tashlagan bo'lsa, nom bo'sh hisoblanadi
    if (!(await holderValid(row))) return send(res, 200, { ok: true });
    return send(res, 200, { ok: false, reason: "taken" });
  } catch (e) {
    return send(res, 503, { error: "unavailable" });
  }
}
