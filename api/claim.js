// POST /api/claim: nomni repoga biriktirish. Egalik GitHub tokenisiz, topic orqali isbotlanadi:
//   1-qadam  { step: "start",  repo, slug }         -> { nonce, topic, expires_in }
//            (dastur shu topic'ni repoga yozadi: buni faqat repo egasi qila oladi)
//   2-qadam  { step: "finish", repo, slug, nonce }  -> { ok: true, slug, url }
import { randomBytes } from "node:crypto";
import {
  sqlClient, slugProblem, parseRepo, repoByName, holderValid, forgetValidity, hasTopic, tsOf, send,
  VERIFY_PREFIX, MAX_LINKS_PER_OWNER, CHANGE_COOLDOWN_MS, NONCE_TTL_MS, MAX_ACTIVE_NONCES, verifyDelayMs,
} from "./_lib.js";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export default async function handler(req, res) {
  if (req.method !== "POST") return send(res, 405, { error: "method" });
  const b = req.body && typeof req.body === "object" ? req.body : {};
  const ref = parseRepo(b.repo);
  const slug = typeof b.slug === "string" ? b.slug.toLowerCase() : "";
  if (!ref) return send(res, 400, { error: "repo_format" });
  const problem = slugProblem(slug);
  if (problem) return send(res, 400, { error: problem });

  try {
    const gh = await repoByName(ref.full);
    if (!gh) return send(res, 404, { error: "repo_not_found" });
    if (gh.private) return send(res, 403, { error: "repo_private" });
    if (b.step === "start") return await start(res, gh, slug);
    if (b.step === "finish") return await finish(res, gh, slug, String(b.nonce ?? ""));
    return send(res, 400, { error: "step" });
  } catch (e) {
    return send(res, 503, { error: "unavailable" });
  }
}

/** Umumiy tekshiruvlar: o'zgartirish tezligi, egasi chegarasi, nom bandligi */
async function preflight(sql, gh, slug) {
  const mine = (await sql`select slug, changed_at from links where repo_id = ${gh.id}`)[0];
  if (mine && mine.slug === slug) return { same: true };
  if (mine) {
    const left = CHANGE_COOLDOWN_MS - (Date.now() - tsOf(mine.changed_at));
    if (left > 0) return { fail: [429, "cooldown", { retry_after: Math.ceil(left / 1000) }] };
  }
  const others = await sql`select count(*) as n from links where owner_id = ${gh.owner.id} and repo_id <> ${gh.id}`;
  if (Number(others[0].n) >= MAX_LINKS_PER_OWNER) return { fail: [429, "quota"] };

  const holder = (await sql`select repo_id, repo from links where slug = ${slug} and repo_id <> ${gh.id}`)[0];
  if (holder) {
    if (await holderValid(holder)) return { fail: [409, "taken"] };
    return { staleHolder: holder }; // egasi nashrdan olib tashlagan: nom bo'sh
  }
  return {};
}

function failure(res, pre) {
  const [status, error, extra] = pre.fail;
  return send(res, status, { error, ...(extra || {}) });
}

async function start(res, gh, slug) {
  const sql = sqlClient();
  const pre = await preflight(sql, gh, slug);
  if (pre.same) return send(res, 200, { ok: true, same: true, slug });
  if (pre.fail) return failure(res, pre);

  await sql`delete from claim_nonces where expires_at < now()`;
  const active = await sql`select count(*) as n from claim_nonces where repo_id = ${gh.id}`;
  if (Number(active[0].n) >= MAX_ACTIVE_NONCES) return send(res, 429, { error: "too_many" });

  const nonce = randomBytes(8).toString("hex");
  const expires = new Date(Date.now() + NONCE_TTL_MS).toISOString();
  await sql`insert into claim_nonces (nonce, repo_id, slug, expires_at) values (${nonce}, ${gh.id}, ${slug}, ${expires}::timestamptz)`;
  return send(res, 200, { nonce, topic: VERIFY_PREFIX + nonce, expires_in: Math.round(NONCE_TTL_MS / 1000) });
}

async function finish(res, gh, slug, nonce) {
  if (!/^[a-f0-9]{16}$/.test(nonce)) return send(res, 400, { error: "nonce" });
  const sql = sqlClient();
  const found = await sql`select nonce from claim_nonces where nonce = ${nonce} and repo_id = ${gh.id} and slug = ${slug} and expires_at > now()`;
  if (!found.length) return send(res, 400, { error: "nonce" });

  // GitHub'da kod-topic ko'rinishini kutamiz (bir necha urinish)
  const topic = VERIFY_PREFIX + nonce;
  let current = gh;
  let verified = hasTopic(current, topic);
  for (let i = 0; !verified && i < 3; i++) {
    await sleep(verifyDelayMs());
    const fresh = await repoByName(gh.full_name);
    if (fresh) current = fresh;
    verified = hasTopic(fresh, topic);
  }
  if (!verified) return send(res, 409, { error: "not_verified" });

  // Kod bir martalik: sarflaymiz
  const used = await sql`delete from claim_nonces where nonce = ${nonce} returning nonce`;
  if (!used.length) return send(res, 400, { error: "nonce" });

  const pre = await preflight(sql, current, slug);
  if (pre.same) return send(res, 200, { ok: true, same: true, slug, url: urlFor(slug) });
  if (pre.fail) return failure(res, pre);
  if (pre.staleHolder) {
    await sql`delete from links where slug = ${slug} and repo_id = ${pre.staleHolder.repo_id}`;
    forgetValidity(pre.staleHolder.repo_id);
  }

  try {
    await sql`
      insert into links (slug, repo_id, repo, owner_id)
      values (${slug}, ${current.id}, ${current.full_name}, ${current.owner.id})
      on conflict (repo_id) do update set slug = excluded.slug, repo = excluded.repo, changed_at = now()`;
  } catch (e) {
    if (e && e.code === "23505") return send(res, 409, { error: "taken" }); // poyga: boshqasi oldinroq oldi
    throw e;
  }
  forgetValidity(current.id);
  return send(res, 200, { ok: true, slug, url: urlFor(slug) });
}

const urlFor = (slug) => `https://${slug}.kiring.uz`;
