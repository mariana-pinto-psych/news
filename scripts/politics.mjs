// Politics data from Wikidata (free, no key): who holds power in each sovereign state,
// its legislature, and upcoming national elections. Wikidata is edited by volunteers,
// so recent changes can take hours or days to appear.
const ENDPOINT = "https://query.wikidata.org/sparql";
const UA = "MuninLite/1.0 (personal news dashboard; https://github.com/) fast-xml-parser";

// Wikidata's English country names -> the names used by scripts/geo.mjs
const ALIAS = {
  "United States of America": "United States", "People's Republic of China": "China", "Kingdom of the Netherlands": "Netherlands",
  "State of Palestine": "Palestine", "Democratic Republic of the Congo": "DR Congo", "Kingdom of Denmark": "Denmark",
  "Republic of Ireland": "Ireland", "Czech Republic": "Czechia", "The Gambia": "Gambia", "Federated States of Micronesia": "Micronesia",
  "Republic of the Congo": "Congo-Brazzaville", "Ivory Coast": "Côte d'Ivoire", "Turkey": "Turkey", "Türkiye": "Turkey",
  "East Timor": "Timor-Leste", "Kingdom of Eswatini": "Eswatini", "Taiwan": "Taiwan"
};

const LEADERS = `
SELECT ?c ?cLabel ?iso ?role ?p ?pLabel ?start ?partyLabel ?leg ?legLabel ?seats WHERE {
  ?c wdt:P31 wd:Q3624078; wdt:P297 ?iso.
  FILTER NOT EXISTS { ?c wdt:P576 ?dissolved }
  OPTIONAL {
    VALUES (?prop ?ps ?role) { (p:P35 ps:P35 "hos") (p:P6 ps:P6 "hog") }
    ?c ?prop ?st. ?st ?ps ?p; wikibase:rank ?rank.
    FILTER(?rank != wikibase:DeprecatedRank)
    FILTER NOT EXISTS { ?st pq:P582 ?ended }
    OPTIONAL { ?st pq:P580 ?start }
    OPTIONAL { ?p wdt:P102 ?party }
  }
  OPTIONAL { ?c wdt:P194 ?leg. OPTIONAL { ?leg wdt:P1342 ?seats } }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}`;

// general (Q152450), presidential (Q858439) and legislative (Q2618461) elections, plus their
// country-specific subclasses ("Portuguese legislative election"...). The subclasses are looked up
// first so Wikidata only scans elections of those types (a single path query times out).
const ELECTIONS = `
SELECT DISTINCT ?e ?eLabel ?iso ?date ?prec WHERE {
  {
    SELECT DISTINCT ?type WHERE {
      VALUES ?base { wd:Q152450 wd:Q858439 wd:Q2618461 }
      { BIND(?base AS ?type) } UNION { ?type wdt:P279 ?base }
    }
  }
  ?e wdt:P31 ?type.
  ?e p:P585/psv:P585 ?tv. ?tv wikibase:timeValue ?date; wikibase:timePrecision ?prec.
  FILTER(?date > NOW() && ?date < "${new Date().getUTCFullYear() + 3}-01-01T00:00:00Z"^^xsd:dateTime)
  { ?e wdt:P17 ?c } UNION { ?e wdt:P1001 ?c }
  ?c wdt:P31 wd:Q3624078; wdt:P297 ?iso.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}`;

async function sparql(query, tries = 2) {
  try { return await sparqlOnce(query); }
  catch (e) { if (tries > 1 && /HTTP 5\d\d|abort/i.test(String(e.message || e.name))) { await new Promise(r => setTimeout(r, 15000)); return sparql(query, tries - 1); } throw e; }
}
async function sparqlOnce(query) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 90000);
  try {
    const r = await fetch(ENDPOINT, {
      method: "POST", signal: ctl.signal,
      headers: { "user-agent": UA, accept: "application/sparql-results+json", "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ query })
    });
    if (!r.ok) throw new Error("Wikidata HTTP " + r.status);
    return (await r.json()).results.bindings;
  } finally { clearTimeout(t); }
}

const qid = uri => String(uri || "").split("/").pop();
const v = (b, k) => b[k]?.value ?? "";
const isQid = s => /^Q\d+$/.test(s);          // unlabelled items come back as their id

export async function collectPolitics(prev) {
  const rows = await sparql(LEADERS);
  const countries = {};
  for (const b of rows) {
    const iso = v(b, "iso"), raw = v(b, "cLabel");
    const c = countries[iso] ||= { name: ALIAS[raw] || raw, iso, qid: qid(v(b, "c")), hos: [], hog: [], leg: null, elections: [] };
    if (b.p && !isQid(v(b, "pLabel"))) {
      const list = c[v(b, "role")];
      let person = list.find(x => x.qid === qid(v(b, "p")));
      if (!person) list.push(person = { name: v(b, "pLabel"), qid: qid(v(b, "p")), since: v(b, "start").slice(0, 10), party: [] });
      const party = v(b, "partyLabel");
      if (party && !isQid(party) && !person.party.includes(party)) person.party.push(party);
    }
    if (b.leg && !isQid(v(b, "legLabel"))) {
      const seats = +v(b, "seats") || null;
      if (!c.leg) c.leg = { name: v(b, "legLabel"), seats };
      else if (seats && (!c.leg.seats || seats > c.leg.seats)) c.leg.seats = seats;   // bicameral: keep the larger figure
    }
  }
  try {
    for (const b of await sparql(ELECTIONS)) {
      const c = countries[v(b, "iso")]; if (!c) continue;
      const name = v(b, "eLabel"); if (isQid(name) || c.elections.some(e => e.name === name)) continue;
      c.elections.push({ name, date: v(b, "date").slice(0, 10), prec: +v(b, "prec") });  // prec 9 = year, 10 = month, 11 = day
    }
  } catch (e) { console.warn("elections query failed:", e.message); if (prev) for (const c of Object.values(countries)) c.elections = prev.countries?.find(p => p.iso === c.iso)?.elections || []; }

  const list = Object.values(countries).filter(c => !isQid(c.name)).map(c => {
    for (const k of ["hos", "hog"]) c[k].forEach(p => { p.party = p.party.slice(0, 2); });
    c.elections.sort((a, b) => a.date.localeCompare(b.date));
    return c;
  }).sort((a, b) => a.name.localeCompare(b.name));

  // Changes in power since the last run
  const changes = [];
  const today = new Date().toISOString().slice(0, 10);
  if (prev?.countries?.length) {
    const old = Object.fromEntries(prev.countries.map(c => [c.iso, c]));
    for (const c of list) {
      const o = old[c.iso]; if (!o) continue;
      for (const [k, role] of [["hos", "Head of state"], ["hog", "Head of government"]]) {
        const was = new Set(o[k].map(p => p.qid));
        for (const p of c[k]) if (!was.has(p.qid) && o[k].length) changes.push({ date: today, country: c.name, role, name: p.name, replaced: o[k].map(x => x.name).join(", ") });
      }
    }
  }
  return { updated: new Date().toISOString(), source: "Wikidata", countries: list, changes };
}
