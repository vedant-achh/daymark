// End-to-end smoke check against a running Daymark: node scripts/smoke.mjs http://localhost:3000
// Plain Node, no dependencies. It makes the same HTTP calls the browser makes, with the Origin header sameOrigin needs and
// the cookies a browser would carry, so a failure here is a failure a visitor would meet.
const base = (process.argv[2] ?? "").replace(/\/+$/, "");
if (!URL.canParse(base)) {
  console.error("usage: node scripts/smoke.mjs <base url>, for example http://localhost:3000");
  process.exit(2);
}

// One cookie jar for the worker. The employer's visit uses none.
const jar = new Map();
const cookieHeader = () => [...jar].map(([name, value]) => `${name}=${value}`).join("; ");

async function call(path, { json, cookies = true } = {}) {
  const headers = { origin: new URL(base).origin };
  if (json !== undefined) headers["content-type"] = "application/json";
  if (cookies && jar.size > 0) headers.cookie = cookieHeader();
  const response = await fetch(base + path, {
    method: json === undefined ? "GET" : "POST", headers, redirect: "manual",
    ...(json === undefined ? {} : { body: JSON.stringify(json) }),
  }).catch((error) => fail(`${json === undefined ? "GET" : "POST"} ${path}`, `no answer from ${base}`, String(error.cause ?? error)));
  if (cookies) {
    for (const line of response.headers.getSetCookie()) {
      const [pair] = line.split(";");
      const at = pair.indexOf("=");
      jar.set(pair.slice(0, at).trim(), pair.slice(at + 1));
    }
  }
  const text = await response.text();
  let data = null;
  try { data = JSON.parse(text); } catch { /* a page, not JSON */ }
  return { status: response.status, text, data };
}

function fail(step, message, got) {
  console.error(`FAIL ${step}: ${message}`);
  if (got !== undefined) console.error(`  got: ${typeof got === "string" ? got.slice(0, 400) : JSON.stringify(got).slice(0, 400)}`);
  process.exit(1);
}

let n = 0;
const ok = (step, detail = "") => console.log(`ok ${++n} ${step}${detail ? `: ${detail}` : ""}`);
// A page's text with the tags gone, so a sentence split across elements still reads as one.
const plain = (html) => html.replace(/<[^>]*>/g, " ").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/\s+/g, " ");

// The last full week, Monday to Saturday, the way lib/engine/dates.ts demoWeek works it out in IST. A work day inside it is
// one the hisaab counts.
function lastWeekWednesday() {
  const today = new Date(Date.now() + 5.5 * 3600_000);
  const day = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const saturday = day - ((new Date(day).getUTCDay() + 1) % 7) * 86_400_000;
  return new Date(saturday - 3 * 86_400_000).toISOString().slice(0, 10);
}

// 1. A new worker, through the calls the first run makes. English, so the pages can be read for words below.
const start = await call("/start?lang=en", { cookies: false });
if (start.status !== 200) fail("first run", "/start did not load", start.status);
// The page hands the consent step the hash of the notice it shows; the consent route checks it against its own.
const noticeHash = /hash\\?":\\?"([0-9a-f]{64})/.exec(start.text)?.[1];
if (!noticeHash) fail("first run", "the notice hash is not in the /start page");
const consent = await call("/api/start", { json: { lang: "en", adult: true, consent: { on: true, noticeHash } } });
if (consent.status !== 200) fail("first run", "consent (on) was not accepted", consent);
if (![...jar.keys()].length) fail("first run", "no worker cookie came back from /api/start");
let employer;
for (const [field, value] of [["name", "Smoke Worker"], ["work", "construction"], ["state", "MH"], ["city", "Pune"], ["employer", "Smoke Builders"]]) {
  const saved = await call("/api/start/field", { json: { field, value, via: "tap" } });
  if (saved.status !== 200) fail("first run", `the ${field} answer was refused`, saved);
  if (field === "employer") employer = saved.data?.employer;
}
if (!employer?.id) fail("first run", "the employer answer made no employer", employer);
ok("new worker, consent on", `employer ${employer.name}`);

// 2. A hand-entry work day, as the sheet sends it: the card first, then its confirm with the card's own hash.
const date = lastWeekWednesday();
const made = await call("/api/cards", { json: { items: [{ kind: "work", employer: { id: employer.id }, date, part: "full", rate: 600 }] } });
const card = made.data?.card;
if (made.status !== 200 || !card?.id || !card?.hash) fail("work day", "/api/cards made no card", made);
const confirmed = await call("/api/cards/confirm", { json: { cardId: card.id, hash: card.hash } });
if (confirmed.status !== 200 || !Array.isArray(confirmed.data?.saved) || confirmed.data.saved.length === 0) fail("work day", "the card was not saved", confirmed);
ok("work day saved", `${date}, entry #${confirmed.data.saved[0].seq}`);

// 3. The chain: one entry, unbroken. Postgres worked the hashes out again here.
const verify = await call("/verify");
const verifyText = plain(verify.text);
if (verify.status !== 200 || !/\b1 entries\b/.test(verifyText)) fail("verify", "/verify does not report 1 entry", verifyText.slice(0, 400));
if (!/has not broken/.test(verifyText)) fail("verify", "/verify does not say the chain is unbroken", verifyText.slice(0, 400));
ok("verify", "1 entry, chain unbroken");

// 4. The hisaab, and the link the employer opens, taken out of the share text.
const hisaab = await call("/api/hisaab", { json: { employerId: employer.id } });
if (hisaab.status !== 200 || typeof hisaab.data?.share !== "string") fail("hisaab", "/api/hisaab made no hisaab", hisaab);
const link = new RegExp(`${base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/h/([A-Za-z0-9_-]{43})`).exec(hisaab.data.share);
if (!link) fail("hisaab", "no /h/<token> link in the share text", hisaab.data.share);
const token = link[1];
ok("hisaab made", `/h/${token.slice(0, 6)}...`);

// 5. The employer, with no cookies: the page, one answer (200), a second (409).
const page = await call(`/h/${token}`, { cookies: false });
if (page.status !== 200) fail("employer", "/h/<token> did not load", page.status);
if (!plain(page.text).includes("Smoke Builders")) fail("employer", "the hisaab page does not show the employer's account", plain(page.text).slice(0, 300));
const answer = await call("/api/hisaab/reply", { json: { token, verdict: "ok" }, cookies: false });
if (answer.status !== 200 || answer.data?.ok !== true) fail("employer", "the first answer was not accepted", answer);
const again = await call("/api/hisaab/reply", { json: { token, verdict: "wrong", note: "second try" }, cookies: false });
if (again.status !== 409) fail("employer", "a second answer should get 409", { status: again.status, body: again.data });
if (again.data?.reply?.verdict !== "ok") fail("employer", "the 409 should carry the answer that stands (ok)", again.data);
ok("employer answered once", "first 200, second 409, first answer kept");

// 6. The worker's employer page shows the confirmed state.
const screen = await call(`/employer/${employer.id}`);
const screenText = plain(screen.text);
if (screen.status !== 200) fail("employer page", "the worker's employer page did not load", screen.status);
if (!/Marked right on/.test(screenText)) fail("employer page", "the page does not show the hisaab as confirmed", screenText.slice(0, 500));
ok("employer page", "shows the hisaab as confirmed");

console.log(`smoke passed: ${n} steps against ${base}`);
