// Quick checks for the feed parser and the keyword rules:  npm test
import assert from "node:assert/strict";
import { parseFeed } from "./feed.mjs";
import { classify } from "./geo.mjs";

const rss = `<?xml version="1.0"?><rss version="2.0"><channel><title>X</title>
<item><title><![CDATA[Putin gives no timeline to end war on Ukraine]]></title><link>https://example.com/a?utm_source=rss</link>
<pubDate>Thu, 10 Dec 2026 21:11:18 +0100</pubDate><description><![CDATA[<p>The Kremlin leader spoke for <b>four</b> hours.</p>]]></description></item>
<item><title>Second</title><guid>https://example.com/b</guid><pubDate>Thu, 10 Dec 2026 20:00:00 GMT</pubDate></item>
</channel></rss>`;
const rdf = `<?xml version="1.0"?><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns="http://purl.org/rss/1.0/" xmlns:dc="http://purl.org/dc/elements/1.1/">
<item rdf:about="https://example.com/c"><title>Nigeria: State police warning</title><link>https://example.com/c</link><dc:date>2026-12-10T12:27:00Z</dc:date></item></rdf:RDF>`;
const atom = `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"><entry><title>Séisme au Japon</title>
<link rel="alternate" href="https://example.com/d"/><updated>2026-12-10T08:00:00Z</updated><summary>Un séisme a frappé Tokyo.</summary></entry></feed>`;

const a = parseFeed(rss);
assert.equal(a.length, 2);
assert.equal(a[0].title, "Putin gives no timeline to end war on Ukraine");
assert.equal(a[0].desc, "The Kremlin leader spoke for four hours.");
assert.equal(a[1].link, "https://example.com/b");
const b = parseFeed(rdf);
assert.equal(b[0].link, "https://example.com/c");
assert.equal(b[0].date, "2026-12-10T12:27:00Z");
const c = parseFeed(atom);
assert.equal(c[0].link, "https://example.com/d");

const cases = [
  ["Putin gives no timeline to end war on Ukraine", "", ["Russia", "Ukraine"], "Conflict", "Europe"],
  ["Montenegro anuncia 1,3 milhões de euros para apoiar populações dos Açores", "", ["Portugal"], "Society", "Portugal", true],
  ["Sondagens: PS perde terreno, AD sobe", "", [], "Politics", "Portugal", true],
  ["Terremoto de magnitud 6 sacude el norte de Chile", "", ["Chile"], "Disaster", "Americas"],
  ["Séisme au Japon : alerte au tsunami levée", "", ["Japan"], "Disaster", "Asia"],
  ["US House votes again to end war on Iran", "", ["Iran", "United States"], "Conflict", "Middle East"],
  ["Fed raises rates as inflation stays hot", "", [], "Economy", "World"],
  ["Thai PM survives no-confidence vote", "", ["Thailand"], "Politics", "Asia"],
  ["Gadi Eisenkot confirmed as Israel's prime minister", "", ["Israel"], "Politics", "Middle East"],
  ["Lebanese army launch flares as pro-Hezbollah protests enter 10th day", "", ["Lebanon"], "Protest", "Middle East"],
  ["Investigation opened into Spanish rail crash", "", ["Spain"], "Society", "Europe"]
];
for (const [t, d, cs, tp, r, nat] of cases) {
  const got = classify(t, d, { national: !!nat });
  for (const x of cs) assert.ok(got.c.includes(x), `${t}: expected country ${x}, got ${got.c}`);
  assert.equal(got.tp, tp, `${t}: topic`);
  assert.equal(got.r, r, `${t}: region`);
}
console.log("All tests passed.");
