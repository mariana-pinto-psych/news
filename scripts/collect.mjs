// Munin lite collector: reads RSS/Atom feeds, earthquake/disaster feeds and market closes,
// and writes JSON files into site/data/ for the page to read.
// Run locally with:  npm install && npm run collect
import { readFile, writeFile, readdir, unlink, mkdir } from "node:fs/promises";
import { classify } from "./geo.mjs";
import { parser, arr, txt, clean, cut, parseFeed } from "./feed.mjs";
import { collectPolitics } from "./politics.mjs";

const ROOT = new URL("..", import.meta.url);
const DATA = process.env.MUNIN_DATA ? new URL("file://" + process.env.MUNIN_DATA.replace(/\/?$/, "/")) : new URL("site/data/", ROOT);
const DAYS = new URL("days/", DATA);
const KEEP_DAYS = 30;          // day files kept in site/data/days
const MAX_AGE_H = 72;          // ignore items older than this
const UA = "MuninLite/1.0 (personal news reader; RSS)";

async function get(url, type = "text") {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(url, { headers: { "user-agent": UA, accept: "application/rss+xml, application/atom+xml, application/xml, text/xml, application/json, text/csv, */*" }, signal: ctl.signal, redirect: "follow" });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return type === "json" ? await r.json() : await r.text();
  } finally { clearTimeout(t); }
}

function cleanLink(u) {
  try {
    const x = new URL(u);
    [...x.searchParams.keys()].forEach(k => { if (/^(utm_|traffic_source|ref|cmpid|ito|at_)/i.test(k)) x.searchParams.delete(k); });
    x.hash = "";
    return x.toString();
  } catch { return ""; }
}

async function collectNews(feeds) {
  const now = Date.now(), status = [], out = [];
  const queue = [...feeds];
  async function worker() {
    for (let f; (f = queue.shift());) {
      try {
        const items = parseFeed(await get(f.url));
        const skip = f.skip ? new RegExp(f.skip, "i") : null;
        const kept = items.map(i => ({ ...i, ts: Date.parse(i.date) || now }))
          .filter(i => now - i.ts < (f.maxAgeH || (f.kind === "happy" ? 168 : MAX_AGE_H)) * 36e5 && i.ts - now < 36e5 && !(skip && skip.test(i.link)))
          .sort((a, b) => b.ts - a.ts).slice(0, f.max || 15);
        for (const i of kept) {
          const national = f.kind === "national";
          const { c, r, tp } = classify(i.title, i.desc, { national });
          out.push({ t: cut(i.title, 220), d: cut(i.desc, 200), s: f.name, u: cleanLink(i.link), ts: new Date(i.ts).toISOString(), lang: f.lang || "en", nat: national, happy: f.kind === "happy", tp, r, c });
        }
        status.push({ name: f.name, lang: f.lang, kind: f.kind, ok: true, count: kept.length });
      } catch (e) {
        status.push({ name: f.name, lang: f.lang, kind: f.kind, ok: false, count: 0, error: String(e.message || e).slice(0, 120) });
      }
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  status.sort((a, b) => a.name.localeCompare(b.name));
  return { articles: out.filter(a => a.u), status };
}

async function readJSON(url, fallback) { try { return JSON.parse(await readFile(url, "utf8")); } catch { return fallback; } }
const writeJSON = (url, v) => writeFile(url, JSON.stringify(v) + "\n");

async function saveDays(articles) {
  await mkdir(DAYS, { recursive: true });
  const byDay = {};
  for (const a of articles) (byDay[a.ts.slice(0, 10)] ||= []).push(a);
  for (const [d, list] of Object.entries(byDay)) {
    const file = new URL(d + ".json", DAYS);
    const prev = await readJSON(file, { date: d, articles: [] });
    const seen = new Map(prev.articles.map(a => [a.u, a]));
    for (const a of list) seen.set(a.u, a);          // newer copy wins
    const merged = [...seen.values()].sort((a, b) => b.ts.localeCompare(a.ts)).slice(0, 2000);
    await writeJSON(file, { date: d, articles: merged });
  }
  const files = (await readdir(DAYS)).filter(f => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().reverse();
  for (const f of files.slice(KEEP_DAYS)) await unlink(new URL(f, DAYS));
  return files.slice(0, KEEP_DAYS).map(f => f.slice(0, 10));
}

async function collectHazards() {
  const out = { updated: new Date().toISOString(), sources: [], quakes: [], events: [], counts: {} };
  try {
    const g = await get("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson", "json");
    out.quakes = g.features.map(f => ({ m: +f.properties.mag, p: f.properties.place || "", t: new Date(f.properties.time).toISOString(), lon: +f.geometry.coordinates[0], lat: +f.geometry.coordinates[1] }))
      .sort((a, b) => b.m - a.m).slice(0, 60);
    out.counts.earthquakes = g.features.length;
    out.sources.push("USGS (M4.5+, past day)");
  } catch (e) { console.warn("USGS failed:", e.message); }
  try {
    const doc = parser.parse(await get("https://www.gdacs.org/xml/rss.xml"));
    const items = arr(doc.rss?.channel?.item).filter(i => String(txt(i["gdacs:iscurrent"])).toLowerCase() !== "false");
    const ev = items.map(i => {
      const type = txt(i["gdacs:eventtype"]).toUpperCase();
      const sev = txt(i["gdacs:severity"]) + " " + clean(i.description);
      const wind = type === "TC" ? +(sev.match(/(\d{2,3})\s?km\/h/i)?.[1] || 0) : 0;
      const pt = i["geo:Point"] || {};
      return { type, name: clean(i.title), country: txt(i["gdacs:country"]), lon: +txt(pt["geo:long"]), lat: +txt(pt["geo:lat"]), alert: txt(i["gdacs:alertlevel"]), wind };
    }).filter(e => e.type && Number.isFinite(e.lat) && Number.isFinite(e.lon));
    const n = t => ev.filter(e => e.type === t).length;
    Object.assign(out.counts, { cyclones: n("TC"), floods: n("FL"), fires: n("WF"), droughts: n("DR"), volcanoes: n("VO") });
    out.events = [...ev.filter(e => ["TC", "FL", "DR", "VO"].includes(e.type)), ...ev.filter(e => e.type === "WF").slice(0, 15)];
    out.sources.push("GDACS");
  } catch (e) { console.warn("GDACS failed:", e.message); }
  return out;
}

// Market indices from Financial Modeling Prep (free account: https://site.financialmodelingprep.com).
// Needs the repository secret FMP_API_KEY. Refreshed every 6 hours to stay well inside the free daily limit.
// Indices the plan doesn't cover are skipped and listed in the log. Change the list freely.
const MARKETS = [["S&P 500", "^GSPC"], ["Dow", "^DJI"], ["Nasdaq", "^IXIC"], ["FTSE 100", "^FTSE"], ["DAX", "^GDAXI"], ["CAC 40", "^FCHI"], ["IBEX 35", "^IBEX"], ["PSI", "PSI20.LS"], ["Nikkei", "^N225"], ["Hang Seng", "^HSI"], ["Shanghai", "000001.SS"], ["Kospi", "^KS11"]];
async function collectMarkets(prev) {
  const key = process.env.FMP_API_KEY;
  if (!key) { console.log("Markets: no FMP_API_KEY secret set, skipping."); return prev; }
  if (prev?.updated && Date.now() - Date.parse(prev.updated) < 6 * 36e5) return prev;
  const items = [], skipped = []; let asOf = "";
  for (const [n, sym] of MARKETS) {
    try {
      const r = await fetch(`https://financialmodelingprep.com/stable/quote?symbol=${encodeURIComponent(sym)}&apikey=${encodeURIComponent(key)}`, { headers: { "user-agent": UA } });
      const body = await r.json().catch(() => null);
      const q = Array.isArray(body) ? body[0] : null;
      const pct = q && (q.changePercentage ?? q.changesPercentage);
      if (!r.ok || !q || !Number.isFinite(+pct)) { skipped.push(`${n} (${r.status}${body && !Array.isArray(body) ? ": " + String(body["Error Message"] || body.message || "").slice(0, 80) : ""})`); continue; }
      items.push({ n, v: +(+pct).toFixed(2), close: +q.price });
      const d = q.timestamp ? new Date(q.timestamp * 1000).toISOString().slice(0, 10) : "";
      if (d > asOf) asOf = d;
    } catch (e) { skipped.push(`${n} (${e.message})`); }
  }
  console.log(`Markets: ${items.length} indices saved.` + (skipped.length ? " Skipped: " + skipped.join(", ") : ""));
  if (!items.length) return prev;   // keep the last good file
  return { updated: new Date().toISOString(), asOf: asOf || new Date().toISOString().slice(0, 10), note: "Index quotes from Financial Modeling Prep", items };
}

const feeds = (await readJSON(process.env.MUNIN_FEEDS ? new URL("file://" + process.env.MUNIN_FEEDS) : new URL("feeds.json", ROOT), { feeds: [] })).feeds;
const { articles, status } = await collectNews(feeds);
const days = await saveDays(articles);
await writeJSON(new URL("hazards.json", DATA), await collectHazards());
await writeJSON(new URL("markets.json", DATA), await collectMarkets(await readJSON(new URL("markets.json", DATA), null)));
// Politics: refreshed from Wikidata about once a day (or every run with FORCE_POLITICS=1)
{
  const file = new URL("politics.json", DATA), logFile = new URL("politics-changes.json", DATA);
  const prev = await readJSON(file, null);
  const age = prev ? Date.now() - Date.parse(prev.updated) : Infinity;
  if (process.env.FORCE_POLITICS || !(age < 20 * 36e5)) {
    try {
      const { changes, ...data } = await collectPolitics(prev);
      await writeJSON(file, data);
      const log = await readJSON(logFile, { changes: [] });
      if (changes.length) { log.changes = [...changes, ...log.changes].slice(0, 300); await writeJSON(logFile, log); }
      console.log(`Politics: ${data.countries.length} countries, ${changes.length} changes in power.`);
    } catch (e) { console.warn("Politics failed (keeping previous data):", e.message); }
  }
}
await writeJSON(new URL("index.json", DATA), { updated: new Date().toISOString(), days, feeds: status });
const bad = status.filter(s => !s.ok);
console.log(`Saved ${articles.length} articles from ${status.length - bad.length}/${status.length} feeds.`);
bad.forEach(s => console.log(`  failed: ${s.name} — ${s.error}`));
