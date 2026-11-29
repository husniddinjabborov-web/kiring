// Umumiy yordamchilar: baza, GitHub, tekshiruvlar. "_" bilan boshlangan fayl alohida manzil bo'lmaydi.
import { neon } from "@neondatabase/serverless";

export const STORE_TOPIC = "mini-app-host-store";
export const VERIFY_PREFIX = "kiring-verify-";
export const MAX_LINKS_PER_OWNER = 10;
export const CHANGE_COOLDOWN_MS = 5 * 60 * 1000; // nomni o'zgartirish orasidagi minimal vaqt
export const NONCE_TTL_MS = 10 * 60 * 1000;
export const MAX_ACTIVE_NONCES = 20; // bir repo uchun bir vaqtdagi faol kodlar soni
export const verifyDelayMs = () => Number(process.env.KIRING_VERIFY_DELAY_MS ?? 900);

// Band so'zlar: mini app havolasi sifatida berilmaydi
export const RESERVED = new Set([
  "www", "api", "admin", "app", "apps", "mail", "email", "smtp", "imap", "pop", "ftp", "ns", "ns1", "ns2",
  "kiring", "store", "shop", "dokon", "support", "help", "blog", "status", "docs", "doc", "download",
  "downloads", "cdn", "static", "assets", "login", "logout", "auth", "oauth", "root", "dashboard", "panel",
  "about", "contact", "terms", "privacy", "security", "billing", "account", "accounts", "user", "users",
  "home", "dev", "staging", "test", "demo", "example", "null", "undefined", "localhost", "github", "vercel",
]);

// ---------- Baza ----------
let _sql = null;

/** Baza manzili: avval DATABASE_URL, bo'lmasa Vercel Neon qo'shgan boshqa nomdagi (masalan POSTGRES_URL yoki STORAGE_URL) postgres manzili */
export function databaseUrl() {
  const env = process.env;
  if (env.DATABASE_URL) return env.DATABASE_URL;
  const names = Object.keys(env).filter((k) => /^postgres(ql)?:\/\//i.test(env[k] || ""));
  const rank = (k) => (/UNPOOLED|NON_POOLING|NO_SSL/i.test(k) ? 1 : 0);
  names.sort((a, b) => rank(a) - rank(b));
  return names.length ? env[names[0]] : "";
}

export function sqlClient() {
  if (!_sql) {
    const url = databaseUrl();
    if (!url) throw new Error("no_database_url");
    _sql = neon(url);
  }
  return _sql;
}
/** Sinov uchun: boshqa baza ulagichini qo'yish */
export function setSql(fn) {
  _sql = fn;
}

/** Xatoning xavfsiz (sirsiz) qisqa sababi: brauzerda ko'rinadi va nosozlikni topishga yordam beradi */
export function hintOf(e) {
  const msg = String((e && e.message) || "");
  if (msg === "no_database_url") return "no_database_url";
  if (e && e.code === "42P01") return "no_tables";
  if ((e && e.code === "28P01") || /password authentication/i.test(msg)) return "db_auth";
  if (/^github/i.test(msg)) return "github";
  if (/fetch failed|ENOTFOUND|ECONN|timeout|abort/i.test(msg)) return "connection";
  return "error";
}

/** Server xatosi: Vercel Logs'ga yozadi va 503 qaytaradi */
export function fail(res, e) {
  console.error("[kiring-api]", (e && e.code) || "", (e && e.message) || e);
  return send(res, 503, { error: "unavailable", hint: hintOf(e) });
}

// ---------- Tekshiruvlar ----------
/** Nom muammosi: null (yaroqli), "format" yoki "reserved" */
export function slugProblem(slug) {
  if (typeof slug !== "string") return "format";
  if (!/^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/.test(slug) || slug.includes("--")) return "format";
  if (RESERVED.has(slug)) return "reserved";
  return null;
}

/** "egasi/repo" ni tekshirib bo'laklarga ajratadi, yaroqsiz bo'lsa null */
export function parseRepo(s) {
  if (typeof s !== "string") return null;
  const m = s.match(/^([A-Za-z0-9-]{1,39})\/([A-Za-z0-9._-]{1,100})$/);
  if (!m || m[2] === "." || m[2] === "..") return null;
  return { owner: m[1], name: m[2], full: m[1] + "/" + m[2] };
}

// ---------- GitHub (faqat ochiq ma'lumot; GITHUB_TOKEN so'rov limitini oshirish uchun) ----------
async function ghGet(path, useToken = true) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 8000);
  try {
    const headers = {
      Accept: "application/vnd.github+json",
      "User-Agent": "kiring-links",
      "X-GitHub-Api-Version": "2022-11-28",
    };
    const token = useToken ? process.env.GITHUB_TOKEN : "";
    if (token) headers.Authorization = "Bearer " + token;
    const r = await fetch("https://api.github.com" + path, { headers, signal: ctl.signal });
    // Token muddati tugagan yoki noto'g'ri bo'lsa, tokensiz qayta urinamiz (sayt to'xtab qolmasin)
    if (r.status === 401 && token) return ghGet(path, false);
    if (r.status === 404 || r.status === 451) return null;
    if (!r.ok) throw new Error("github " + r.status);
    return await r.json();
  } finally {
    clearTimeout(timer);
  }
}
export const repoByName = (full) => ghGet("/repos/" + full);
export const repoById = (id) => ghGet("/repositories/" + Number(id));

export const hasTopic = (r, topic) => Array.isArray(r?.topics) && r.topics.includes(topic);

// Nom egasi hali amal qiladimi: repo bor, ochiq va do'konga nashr qilingan
const validCache = new Map(); // repo_id -> { at, valid }
export async function holderValid(row) {
  const hit = validCache.get(String(row.repo_id));
  if (hit && Date.now() - hit.at < 5 * 60 * 1000) return hit.valid;
  const r = await repoById(row.repo_id);
  const valid = !!r && !r.private && hasTopic(r, STORE_TOPIC);
  validCache.set(String(row.repo_id), { at: Date.now(), valid });
  return valid;
}
export function forgetValidity(repoId) {
  validCache.delete(String(repoId));
}

// ---------- Javob ----------
export function send(res, status, body, cache) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", cache || "no-store");
  res.status(status).send(JSON.stringify(body));
}

export function tsOf(v) {
  return v instanceof Date ? v.getTime() : new Date(v).getTime();
}