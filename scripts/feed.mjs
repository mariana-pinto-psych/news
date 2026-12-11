import { XMLParser } from "fast-xml-parser";

export const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@", textNodeName: "#text", processEntities: true, htmlEntities: true });
export const arr = v => v == null ? [] : Array.isArray(v) ? v : [v];
export const txt = v => v == null ? "" : typeof v === "object" ? String(v["#text"] ?? v["@href"] ?? "") : String(v);
export const clean = s => txt(s).replace(/<!\[CDATA\[|\]\]>/g, "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
export const cut = (s, n) => s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s;
export const day = d => d.toISOString().slice(0, 10);

// Turns any RSS 2.0, RSS 1.0 (RDF) or Atom document into [{title, link, date, desc}]
export function parseFeed(xml) {
  const doc = parser.parse(xml);
  const items = doc.rss ? arr(doc.rss.channel?.item) : doc["rdf:RDF"] ? arr(doc["rdf:RDF"].item) : doc.feed ? arr(doc.feed.entry) : [];
  return items.map(it => {
    const links = arr(it.link);
    const link = typeof links[0] === "object" ? txt((links.find(l => !l["@rel"] || l["@rel"] === "alternate") || links[0])) : txt(links[0] || it.guid);
    const date = txt(it.pubDate || it["dc:date"] || it.published || it.updated);
    return { title: clean(it.title), link: link.trim(), date, desc: clean(it.description || it.summary || it["content:encoded"] || it.content) };
  }).filter(i => i.title && /^https?:\/\//.test(i.link));
}

