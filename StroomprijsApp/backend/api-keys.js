/**
 * api-keys.js — free SmartPrice API keys (Home Assistant integration first).
 *
 * - POST /api/keys/request {email, lang}  → emails a new key (never returned in
 *   the response, so a key proves the requester owns the email address).
 * - GET  /api/keys/verify                 → {valid, plan} for the key sent.
 * - apiKeyMiddleware: reads X-SmartPrice-Key (or Authorization: Bearer sp_…).
 *     · a valid key   → req.apiKey = {id, plan}; usage counted
 *     · an invalid key → 401
 *     · no key from the Home Assistant integration → allowed until
 *       HA_KEY_REQUIRED_FROM (default 2027-03-01) with a notice header, 401 after.
 *     · no key from anyone else → unchanged (public endpoints stay open).
 * Keys are stored as sha256 hashes only.
 */
const crypto = require("crypto");

const KEY_URL = "https://smartprice.be/api-docs#key";
const KEY_HEADER = "x-smartprice-key";
const MAX_ACTIVE_PER_EMAIL = 3;

function requiredFrom() {
  return process.env.HA_KEY_REQUIRED_FROM || "2027-03-01";
}
function haKeyRequiredNow(now = new Date()) {
  return now >= new Date(requiredFrom() + "T00:00:00Z");
}

const hashKey = (k) => crypto.createHash("sha256").update(k).digest("hex");
const newKey = () => "sp_" + crypto.randomBytes(24).toString("base64url");
const isEmail = (e) => typeof e === "string" && e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function readKey(req) {
  const h = req.headers[KEY_HEADER];
  if (h) return String(h).trim();
  const auth = req.headers.authorization || "";
  const m = auth.match(/^Bearer\s+(sp_[A-Za-z0-9_-]+)$/);
  return m ? m[1] : null;
}

const COPY = {
  en: {
    subject: "Your SmartPrice API key",
    body: (key) => `<p>Hello,</p><p>Here is your free SmartPrice API key:</p>
      <p style="font-family:monospace;font-size:16px;background:#F1F5F9;padding:12px 16px;border-radius:8px">${key}</p>
      <p><b>Home Assistant:</b> Settings → Devices &amp; services → SmartPrice Belgium → Configure, and paste the key.<br>
      <b>Your own scripts:</b> send it in the <code>X-SmartPrice-Key</code> header.</p>
      <p>Keep it private. If you didn't ask for this key, you can ignore this email.</p>
      <p>SmartPrice.be · <a href="https://smartprice.be/api-docs">API docs</a></p>`,
  },
  nl: {
    subject: "Uw SmartPrice API-sleutel",
    body: (key) => `<p>Hallo,</p><p>Hier is uw gratis SmartPrice API-sleutel:</p>
      <p style="font-family:monospace;font-size:16px;background:#F1F5F9;padding:12px 16px;border-radius:8px">${key}</p>
      <p><b>Home Assistant:</b> Instellingen → Apparaten &amp; diensten → SmartPrice Belgium → Configureren, en plak de sleutel.<br>
      <b>Eigen scripts:</b> stuur hem mee in de header <code>X-SmartPrice-Key</code>.</p>
      <p>Houd hem privé. Heeft u deze sleutel niet aangevraagd, dan kunt u deze e-mail negeren.</p>
      <p>SmartPrice.be · <a href="https://smartprice.be/api-docs">API-documentatie</a></p>`,
  },
  fr: {
    subject: "Votre clé API SmartPrice",
    body: (key) => `<p>Bonjour,</p><p>Voici votre clé API SmartPrice gratuite :</p>
      <p style="font-family:monospace;font-size:16px;background:#F1F5F9;padding:12px 16px;border-radius:8px">${key}</p>
      <p><b>Home Assistant :</b> Paramètres → Appareils et services → SmartPrice Belgium → Configurer, puis collez la clé.<br>
      <b>Vos propres scripts :</b> envoyez-la dans l'en-tête <code>X-SmartPrice-Key</code>.</p>
      <p>Gardez-la privée. Si vous n'avez pas demandé cette clé, ignorez cet e-mail.</p>
      <p>SmartPrice.be · <a href="https://smartprice.be/api-docs">Documentation API</a></p>`,
  },
};

function createApiKeys({ pool, sendMail, clientIp }) {
  let tableReady = null;
  function ensureTable() {
    tableReady ||= pool.query(`CREATE TABLE IF NOT EXISTS api_keys (
      id SERIAL PRIMARY KEY,
      key_hash TEXT UNIQUE NOT NULL,
      key_prefix TEXT NOT NULL,
      email TEXT NOT NULL,
      plan TEXT NOT NULL DEFAULT 'free',
      status TEXT NOT NULL DEFAULT 'active',
      source TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      last_used_at TIMESTAMPTZ,
      request_count BIGINT NOT NULL DEFAULT 0
    )`).then(() => pool.query(`CREATE INDEX IF NOT EXISTS api_keys_email_idx ON api_keys (email)`))
      .catch(e => { tableReady = null; throw e; });
    return tableReady;
  }

  // ── lookup cache (10 min) and batched usage counters ──
  const cache = new Map(); // hash -> {row|null, at}
  const CACHE_MS = 10 * 60 * 1000;
  const usage = new Map(); // id -> count
  async function lookup(key) {
    const h = hashKey(key);
    const hit = cache.get(h);
    if (hit && Date.now() - hit.at < CACHE_MS) return hit.row;
    await ensureTable();
    const { rows } = await pool.query(
      `SELECT id, plan FROM api_keys WHERE key_hash = $1 AND status = 'active'`, [h]);
    const row = rows[0] || null;
    cache.set(h, { row, at: Date.now() });
    return row;
  }
  async function flushUsage() {
    if (!usage.size) return;
    const batch = [...usage.entries()]; usage.clear();
    for (const [id, n] of batch) {
      await pool.query(`UPDATE api_keys SET request_count = request_count + $2, last_used_at = NOW() WHERE id = $1`, [id, n])
        .catch(e => console.error("[api-keys] usage flush failed:", e.message));
    }
  }
  const flushTimer = setInterval(flushUsage, 5 * 60 * 1000);
  flushTimer.unref?.();

  async function middleware(req, res, next) {
    const key = readKey(req);
    const isHa = req.headers["x-smartprice-client"] === "homeassistant";
    if (!key) {
      if (!isHa || !req.path.startsWith("/api/") || req.path.startsWith("/api/keys/")) return next();
      if (!haKeyRequiredNow()) {
        res.set("X-SmartPrice-Notice", `A free API key is required from ${requiredFrom()}. Get one at ${KEY_URL}`);
        return next();
      }
      return res.status(401).json({ success: false, error: "api_key_required",
        message: `Home Assistant needs a free SmartPrice API key. Get one at ${KEY_URL}`, get_key_url: KEY_URL });
    }
    try {
      const row = await lookup(key);
      if (!row) return res.status(401).json({ success: false, error: "invalid_api_key",
        message: `This SmartPrice API key is not valid. Get a new one at ${KEY_URL}`, get_key_url: KEY_URL });
      req.apiKey = row;
      usage.set(row.id, (usage.get(row.id) || 0) + 1);
      next();
    } catch (e) {
      // Never take the API down because the key table is unreachable.
      console.error("[api-keys] lookup failed:", e.message);
      next();
    }
  }

  // ── request limits for POST /api/keys/request ──
  const ipHits = new Map();   // ip -> [timestamps] (5 per hour)
  const emailHits = new Map(); // email -> [timestamps] (3 per day)
  function tooMany(map, k, max, windowMs) {
    const now = Date.now();
    const arr = (map.get(k) || []).filter(t => now - t < windowMs);
    if (arr.length >= max) { map.set(k, arr); return true; }
    arr.push(now); map.set(k, arr); return false;
  }

  function routes(app) {
    app.post("/api/keys/request", async (req, res) => {
      const { email: raw, lang: rawLang, website, source } = req.body || {};
      if (website) return res.json({ success: true }); // honeypot
      const email = String(raw || "").toLowerCase().trim();
      if (!isEmail(email)) return res.status(400).json({ success: false, error: "invalid_email" });
      const lang = ["en", "nl", "fr"].includes(rawLang) ? rawLang : "en";
      if (tooMany(ipHits, clientIp(req), 5, 3600e3) || tooMany(emailHits, email, 3, 86400e3)) {
        return res.status(429).json({ success: false, error: "too_many_requests" });
      }
      try {
        await ensureTable();
        const key = newKey();
        const { rows } = await pool.query(
          `INSERT INTO api_keys (key_hash, key_prefix, email, source) VALUES ($1, $2, $3, $4) RETURNING id`,
          [hashKey(key), key.slice(0, 8), email, String(source || "web").slice(0, 40)]);
        // keep at most MAX_ACTIVE_PER_EMAIL active keys: revoke the oldest
        await pool.query(
          `UPDATE api_keys SET status = 'revoked' WHERE email = $1 AND status = 'active' AND id NOT IN (
             SELECT id FROM api_keys WHERE email = $1 AND status = 'active' ORDER BY created_at DESC, id DESC LIMIT $2)`,
          [email, MAX_ACTIVE_PER_EMAIL]);
        cache.clear();
        const c = COPY[lang];
        try {
          await sendMail({ from: "SmartPrice.be <info@smartprice.be>", to: email, subject: c.subject, html: c.body(esc(key)) });
        } catch (e) {
          await pool.query(`UPDATE api_keys SET status = 'revoked' WHERE id = $1`, [rows[0].id]).catch(() => {});
          console.error("[api-keys] email failed:", e.message);
          return res.status(502).json({ success: false, error: "email_failed" });
        }
        console.log(`[api-keys] key ${key.slice(0, 8)}… issued (${source || "web"}, ${lang})`);
        res.json({ success: true });
      } catch (e) {
        console.error("[api-keys] request failed:", e.message);
        res.status(500).json({ success: false, error: "server_error" });
      }
    });

    app.get("/api/keys/verify", async (req, res) => {
      const key = readKey(req);
      if (!key) return res.status(400).json({ success: false, valid: false, error: "no_key" });
      try {
        const row = await lookup(key);
        res.status(row ? 200 : 401).json({ success: !!row, valid: !!row, plan: row?.plan || null });
      } catch (e) {
        res.status(503).json({ success: false, valid: false, error: "unavailable" });
      }
    });
  }

  async function stats() {
    await ensureTable();
    const { rows } = await pool.query(`SELECT
      COUNT(*) FILTER (WHERE status = 'active') AS keys_active,
      COUNT(*) FILTER (WHERE status = 'active' AND last_used_at >= NOW() - INTERVAL '7 days') AS keys_used_7d
      FROM api_keys`);
    return { keys_active: parseInt(rows[0].keys_active), keys_used_7d: parseInt(rows[0].keys_used_7d), key_required_from: requiredFrom() };
  }

  return { middleware, routes, stats, flushUsage, _internal: { readKey, hashKey, haKeyRequiredNow } };
}

module.exports = { createApiKeys };
