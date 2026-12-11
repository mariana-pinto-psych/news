// Keyword rules that tag each headline with countries, a region and a topic.
// Works on English, Portuguese, Spanish and French text. Edit freely:
//   - a keyword ending in "*" matches as a prefix ("ukrain*" -> Ukraine, Ukrainian, Ucrânia is listed separately)
//   - matching ignores case and accents
//   - leaders change: update names when governments change

const COUNTRIES = [
  // Europe
  ["Portugal", "Europe", "portugal, portugues*, portuguese, lisbon, lisboa, acores, azores, madeira, luis montenegro, marcelo rebelo"],
  ["Spain", "Europe", "spain, spanish, espanha, espana, espagne, madrid, barcelona, catalon*, cataluna, sanchez"],
  ["France", "Europe", "france, french, franca, francia, frances*, paris, macron, elysee"],
  ["Germany", "Europe", "germany, german, alemanha, alemania, allemagne, berlin, bundestag, merz"],
  ["United Kingdom", "Europe", "britain, british, england, scotland, wales, london, londres, downing street, starmer, reino unido, royaume-uni"],
  ["Italy", "Europe", "italy, italian, italia, italie, rome, roma, meloni"],
  ["Netherlands", "Europe", "netherlands, dutch, holanda, paises baixos, pays-bas, amsterdam, the hague"],
  ["Belgium", "Europe", "belgium, belgian, belgica, belgique, brussels, bruxelas, bruselas, bruxelles"],
  ["Poland", "Europe", "poland, polish, polonia, pologne, warsaw, varsovia"],
  ["Ukraine", "Europe", "ukrain*, ucrania*, ucrain*, kyiv, kiev, zelensk*, zelenskyy, odesa, kharkiv, zaporizhzhia, donbas*, donetsk"],
  ["Russia", "Europe", "russia*, rusia, russie, russe*, russo*, moscow, moscovo, moscu, moscou, kremlin, putin, poutine"],
  ["Belarus", "Europe", "belarus*, bielorrussia, bielorrusia, minsk, lukashenko"],
  ["Hungary", "Europe", "hungar*, hungria, hongrie, budapest, orban"],
  ["Greece", "Europe", "greece, greek, grecia, grece, athens, atenas"],
  ["Romania", "Europe", "romania*, roumanie, bucharest"],
  ["Serbia", "Europe", "serbia*, servia, serbie, belgrade"],
  ["Estonia", "Europe", "estonia*, estonie, tallinn"],
  ["Latvia", "Europe", "latvia*, letonia, lettonie, riga"],
  ["Lithuania", "Europe", "lithuania*, lituania, lituanie, vilnius"],
  ["Sweden", "Europe", "sweden, swedish, suecia, suede, stockholm"],
  ["Norway", "Europe", "norway, norwegian, noruega, norvege, oslo"],
  ["Finland", "Europe", "finland, finnish, finlandia, finlande, helsinki"],
  ["Denmark", "Europe", "denmark, danish, dinamarca, danemark, copenhagen"],
  ["Switzerland", "Europe", "switzerland, swiss, suica, suiza, suisse, geneva, genebra, ginebra, geneve"],
  ["Ireland", "Europe", "ireland, irish, irlanda, irlande, dublin"],
  ["European Union", "Europe", "european union, european commission, uniao europeia, union europea, union europeenne, von der leyen, eurozone, zona euro"],
  ["Turkey", "Middle East", "turkey, turkish, turkiye, turquia, turquie, ankara, istanbul, erdogan"],
  // Middle East
  ["Israel", "Middle East", "israel*, tel aviv, jerusalem, jerusalen, netanyahu, eisenkot, knesset, idf"],
  ["Palestine", "Middle East", "palestin*, gaza, west bank, cisjordania, cisjordanie, hamas, ramallah"],
  ["Lebanon", "Middle East", "leban*, libano, liban, beirut, beirute, beyrouth, hezbollah"],
  ["Syria", "Middle East", "syria*, siria, syrie, damascus, damasco, damas"],
  ["Iran", "Middle East", "iran*, irao, tehran, teerao, teheran, khamenei"],
  ["Iraq", "Middle East", "iraq*, iraque, irak, baghdad, bagdad"],
  ["Yemen", "Middle East", "yemen*, iemen, houthi*, huthi*, sanaa, aden"],
  ["Saudi Arabia", "Middle East", "saudi*, arabia saudita, arabie saoudite, riyadh, riade, riad"],
  ["United Arab Emirates", "Middle East", "emirates, emirados, emiratos, dubai, abu dhabi"],
  ["Qatar", "Middle East", "qatar*, catar, doha"],
  ["Jordan", "Middle East", "jordania, jordanie, amman"],
  ["Egypt", "Africa", "egypt*, egito, egipto, egypte, cairo"],
  // Africa
  ["Sudan", "Africa", "sudan*, sudao, soudan, khartoum, cartum, darfur"],
  ["South Sudan", "Africa", "south sudan, sudao do sul, sudan del sur, soudan du sud, juba"],
  ["Ethiopia", "Africa", "ethiopia*, etiopia, ethiopie, addis ababa, tigray, amhara"],
  ["Somalia", "Africa", "somali*, somalie, mogadishu, al-shabaab"],
  ["Kenya", "Africa", "kenya*, quenia, nairobi"],
  ["Nigeria", "Africa", "nigeria*, abuja, tinubu"],
  ["Niger", "Africa", "niamey"],
  ["Mali", "Africa", "mali, bamako"],
  ["Burkina Faso", "Africa", "burkina*, ouagadougou"],
  ["DR Congo", "Africa", "congo*, kinshasa, goma, kivu, m23"],
  ["South Africa", "Africa", "south africa*, africa do sul, sudafrica, afrique du sud, johannesburg, cape town, pretoria, ramaphosa"],
  ["Angola", "Africa", "angola*, luanda, mpla, unita"],
  ["Mozambique", "Africa", "mozambi*, mocambique, mozambique, maputo, cabo delgado"],
  ["Cape Verde", "Africa", "cabo verde, cape verde, cap-vert"],
  ["Guinea-Bissau", "Africa", "guine-bissau, guinea-bissau, bissau"],
  ["Libya", "Africa", "libya*, libia, libye, tripoli, benghazi"],
  ["Morocco", "Africa", "morocc*, marrocos, marruecos, maroc, rabat"],
  ["Algeria", "Africa", "algeria*, argelia, algerie, algiers"],
  ["Chad", "Africa", "tchad, n'djamena"],
  // Asia
  ["China", "Asia", "china, chinese, chines*, chinois*, chine, beijing, pequim, pekin, xi jinping, shanghai, hong kong, taiwan strait"],
  ["Taiwan", "Asia", "taiwan*, taipei"],
  ["Japan", "Asia", "japan*, japao, japon, tokyo, toquio, tokio, takaichi"],
  ["South Korea", "Asia", "south korea*, coreia do sul, corea del sur, coree du sud, seoul, seul, kospi"],
  ["North Korea", "Asia", "north korea*, coreia do norte, corea del norte, coree du nord, pyongyang, kim jong"],
  ["India", "Asia", "india, indian, indiano*, indien*, inde, new delhi, nova deli, nueva delhi, modi, mumbai"],
  ["Pakistan", "Asia", "pakistan*, paquistao, islamabad, karachi, lahore"],
  ["Afghanistan", "Asia", "afghan*, afeganistao, afganistan, kabul, cabul, taliban"],
  ["Bangladesh", "Asia", "bangladesh*, dhaka"],
  ["Myanmar", "Asia", "myanmar, burma, birmania, birmanie, yangon, naypyidaw"],
  ["Thailand", "Asia", "thailand, thai, tailandia, thailande, bangkok, anutin"],
  ["Vietnam", "Asia", "vietnam*, vietna, hanoi"],
  ["Philippines", "Asia", "philippine*, filipinas, manila"],
  ["Indonesia", "Asia", "indonesia*, indonesie, jakarta, java, sumatra, prabowo"],
  ["Malaysia", "Asia", "malaysia*, malasia, malaisie, kuala lumpur"],
  ["Singapore", "Asia", "singapore, singapura, singapur, singapour"],
  ["Kazakhstan", "Asia", "kazakh*, cazaquistao, kazajistan, astana"],
  ["Uzbekistan", "Asia", "uzbek*, usbequistao, tashkent"],
  ["Azerbaijan", "Asia", "azerbaijan*, azerbaijao, azerbaiyan, baku"],
  ["Armenia", "Asia", "armenia*, armenie, yerevan"],
  ["Georgia", "Asia", "tbilisi, georgian dream"],
  // Americas
  ["United States", "Americas", "united states, estados unidos, etats-unis, washington, white house, casa branca, casa blanca, maison blanche, pentagon, pentagono, congress, senate, trump, rubio, vance, wall street, federal reserve"],
  ["Canada", "Americas", "canada*, canadian, ottawa, carney"],
  ["Mexico", "Americas", "mexic*, mexique, sheinbaum"],
  ["Brazil", "Americas", "brazil*, brasil*, bresil, brasilia, sao paulo, rio de janeiro, lula"],
  ["Argentina", "Americas", "argentin*, buenos aires, milei"],
  ["Venezuela", "Americas", "venezuela*, caracas, maduro"],
  ["Colombia", "Americas", "colombia*, colombie, bogota"],
  ["Chile", "Americas", "chile*, chili, santiago de chile"],
  ["Peru", "Americas", "peru*, perou, lima"],
  ["Ecuador", "Americas", "ecuador*, equador, equateur, quito, guayaquil"],
  ["Bolivia", "Americas", "bolivia*, bolivie, la paz"],
  ["Paraguay", "Americas", "paraguai, paraguay*, asuncion"],
  ["Cuba", "Americas", "cuba*, havana, habana"],
  ["Haiti", "Americas", "haiti*, port-au-prince"],
  // Oceania
  ["Australia", "Oceania", "australia*, australie, canberra, sydney, melbourne"],
  ["New Zealand", "Oceania", "new zealand, nova zelandia, nueva zelanda, nouvelle-zelande, wellington, auckland"],
  ["Papua New Guinea", "Oceania", "papua new guinea, papua-nova guine, port moresby"]
];

// Words matched on the original text with exact case (short abbreviations that would misfire otherwise)
const CASED = [
  [/\b(US|U\.S\.|USA|EUA|EE\.\s?UU\.?)\b/, "United States"],
  [/\b(UK|U\.K\.)\b/, "United Kingdom"],
  [/\b(EU|UE)\b/, "European Union"],
  [/\b(Georgia)\b(?! state| governor|'s governor)/, null] // ambiguous: ignored
];

const TOPICS = [
  ["Disaster", "earthquake*, quake*, tremor*, flood*, storm*, cyclone*, typhoon*, hurricane*, wildfire*, landslide*, volcan*, eruption*, drought*, heatwave*, tsunami*, outbreak*, epidemic*, avalanche*, sismo*, terremoto*, inunda*, cheia*, tempestade*, temporal*, incendio*, seca, seisme*, inondation*, tempete*, ouragan*, canicule*, epidemi*, gripe avia*, bird flu, cholera*, ebola"],
  ["Conflict", "war, wars, warfare, airstrike*, air strike*, attack*, killed, kills, troops, militar*, missile*, drone*, ceasefire, rebel*, shelling, bomb*, offensive, invasion, insurgen*, militant*, hostage*, gunmen, guerra*, ataque*, bombard*, tropas, cessar-fogo, alto el fuego, refen*, guerre*, frappe*, attaque*, armee*, soldat*, otage*, conflit*, conflict*, front line, frontline"],
  ["Protest", "protest*, rally, rallies, demonstrat*, riot*, manifesta*, protesto*, protesta*, greve*, huelga*, emeute*, marcha*"],
  ["Economy", "econom*, market*, stock*, shares, inflation*, inflacao, inflacion, interest rate*, central bank*, tariff*, trade deal*, gdp, pib, recession*, budget*, orcamento*, presupuesto*, oil price*, bank*, banco*, banque*, fiscal*, tax, taxes, imposto*, impuesto*, impot*, wage*, salari*, unemploy*, desempreg*, desemple*, chomage*, investor*, investment*, privatiz*, privatis*, debt*, divida*, deuda*, dette*, billionaire*, profit*, lucro*, earnings, poverty, pobreza, pauvrete, tarif*"],
  ["Tech", "artificial intelligence, cyber*, hacker*, hacked, chip*, semiconductor*, nvidia, openai, anthropic, tech*, tecnolog*, inteligencia artificial, intelligence artificielle, satellite*, robot*, spacex, rocket*, foguete*, cohete*, fusee*"],
  ["Politics", "elect*, eleic*, eleccion*, vote*, voto*, votac*, minist*, president*, presiden*, parliament*, parlament*, congress*, senat*, government*, governo*, gobierno*, gouvernement*, coalition*, coligac*, coalicion*, poll*, sondage*, sondag*, encuesta*, party, partido*, prime minister, primeiro-ministro, diplomat*, summit*, cimeira*, cumbre*, sommet*, sanction*, sancao, sancoes, sancion*, treaty, tratado*, court*, tribunal*, judge*, juiz*, juez*, juge*, referendum*, opposition, oposic*, candidat*, nato, otan, un security council, onu"]
];

const norm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const compile = list => {
  const parts = list.split(",").map(k => norm(k.trim())).filter(Boolean).map(k =>
    k.endsWith("*") ? esc(k.slice(0, -1)) : esc(k) + "(?![a-z0-9])");
  return new RegExp("(?<![a-z0-9])(?:" + parts.join("|") + ")");
};
const CRX = COUNTRIES.map(([name, region, keys]) => ({ name, region, rx: compile(keys) }));
const TRX = TOPICS.map(([name, keys]) => ({ name, rx: compile(keys) }));
const REGION = Object.fromEntries(COUNTRIES.map(([n, r]) => [n, r]));

export function classify(title, desc = "", { national = false } = {}) {
  const raw = `${title} ${desc}`, text = norm(raw), head = norm(title);
  const found = new Set();
  for (const c of CRX) if (c.rx.test(text)) found.add(c.name);
  for (const [rx, name] of CASED) if (name && rx.test(raw)) found.add(name);
  if (found.has("South Sudan")) found.delete("Sudan");
  if (found.has("Papua New Guinea")) found.delete("Indonesia");
  // Topic: decided by the headline first, then the description
  let tp = "Society";
  for (const src of [head, text]) { const t = TRX.find(t => t.rx.test(src)); if (t) { tp = t.name; break; } }
  if (tp === "Society" && /\bAI\b/.test(raw)) tp = "Tech";
  const c = [...found];
  // Region: the most common region among the countries found
  const tally = {};
  c.forEach(n => { const r = REGION[n] || "World"; tally[r] = (tally[r] || 0) + 1; });
  let r = Object.entries(tally).sort((a, b) => b[1] - a[1])[0]?.[0] || "World";
  if (national && (c.length === 0 || c.includes("Portugal"))) r = "Portugal";
  if (c.length === 1 && c[0] === "Portugal") r = "Portugal";
  return { c, r, tp };
}
