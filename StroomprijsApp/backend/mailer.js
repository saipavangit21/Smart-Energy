const axios = require("axios");

const RESEND_API_KEY = process.env.RESEND_API_KEY;

// ── Daily send budget ────────────────────────────────────────────────────
// Resend's free plan allows 100 emails a day. Bulk mail (price alerts,
// weekly digest, outreach) may use at most MAIL_BULK_DAILY_LIMIT of them, so
// transactional mail (login, API keys, business requests, admin notices)
// always has room. Counted per UTC day (Resend's day) in the database, so a
// restart doesn't reset it. Set the env vars higher on a paid Resend plan.
const DAILY_LIMIT = parseInt(process.env.MAIL_DAILY_LIMIT || "100", 10);
const BULK_LIMIT  = parseInt(process.env.MAIL_BULK_DAILY_LIMIT || String(Math.floor(DAILY_LIMIT * 0.7)), 10);

let _pool = null;
function pool() {
  if (!_pool) { try { _pool = require("./db").pool; } catch { _pool = null; } }
  return _pool;
}
let tableReady = null;
function ensureTable(p) {
  tableReady ||= p.query(`CREATE TABLE IF NOT EXISTS mail_counts (
    day DATE NOT NULL, category TEXT NOT NULL, n INT NOT NULL DEFAULT 0,
    PRIMARY KEY (day, category))`).catch(e => { tableReady = null; throw e; });
  return tableReady;
}
const utcDay = () => new Date().toISOString().slice(0, 10);

// Reserve one send in the category. Returns false if the bulk budget is used up.
async function reserve(category) {
  const p = pool();
  if (!p) return true;
  try {
    await ensureTable(p);
    const { rows } = await p.query(
      `INSERT INTO mail_counts (day, category, n) VALUES ($1, $2, 1)
       ON CONFLICT (day, category) DO UPDATE SET n = mail_counts.n + 1 RETURNING n`,
      [utcDay(), category]);
    if (category === "bulk" && rows[0].n > BULK_LIMIT) {
      await p.query(`UPDATE mail_counts SET n = n - 1 WHERE day = $1 AND category = $2`, [utcDay(), category]);
      return false;
    }
    return true;
  } catch (e) {
    console.error("[mailer] budget check failed:", e.message);
    return category !== "bulk"; // if we can't count, don't risk bulk mail
  }
}
async function release(category) {
  const p = pool();
  if (!p) return;
  await p.query(`UPDATE mail_counts SET n = GREATEST(n - 1, 0) WHERE day = $1 AND category = $2`, [utcDay(), category]).catch(() => {});
}

class MailBudgetError extends Error {
  constructor() { super(`Daily bulk email budget reached (${BULK_LIMIT}/day)`); this.code = "MAIL_BUDGET"; }
}

async function sendMail({ from, to, subject, html, replyTo, category = "transactional" }) {
  if (!RESEND_API_KEY) throw new Error("RESEND_API_KEY not set");
  if (!(await reserve(category))) {
    console.warn(`[mailer] bulk budget reached, skipped: ${subject}`);
    throw new MailBudgetError();
  }
  try {
    const { data } = await axios.post(
      "https://api.resend.com/emails",
      { from, to, subject, html, reply_to: replyTo },
      {
        headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
        timeout: 15000,
      }
    );
    return data;
  } catch (e) {
    await release(category); // not sent, so it doesn't count
    throw e;
  }
}

async function mailCountsToday() {
  const p = pool();
  if (!p) return null;
  await ensureTable(p);
  const { rows } = await p.query(`SELECT category, n FROM mail_counts WHERE day = $1`, [utcDay()]);
  const out = { day: utcDay(), daily_limit: DAILY_LIMIT, bulk_limit: BULK_LIMIT, bulk: 0, transactional: 0 };
  rows.forEach(r => { out[r.category] = r.n; });
  return out;
}

// Bulk sends left today, or null if it can't be counted.
async function bulkRemaining() {
  try { const c = await mailCountsToday(); return c ? Math.max(BULK_LIMIT - (c.bulk || 0), 0) : null; }
  catch { return null; }
}

module.exports = { sendMail, MailBudgetError, mailCountsToday, bulkRemaining };
