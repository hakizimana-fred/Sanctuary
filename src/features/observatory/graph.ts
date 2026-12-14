import { MODULES } from "./modules";

/**
 * Local theological knowledge graph. Modules and sections are generated from the module registry; concepts,
 * doctrines, passages and sources are curated below. Everything is static data: no network, no model.
 */
export type NodeKind = "module" | "section" | "concept" | "doctrine" | "scripture" | "source";
export interface GNode { id: string; label: string; kind: NodeKind; desc: string; ref?: string; go?: { module: string; section?: string } }
export interface GEdge { a: string; b: string; why: string }

const nodes = new Map<string, GNode>();
const edges: GEdge[] = [];
const add = (n: GNode) => { nodes.set(n.id, n); };
const link = (a: string, b: string, why: string) => { edges.push({ a, b, why }); };

for (const m of MODULES) {
  add({ id: `m:${m.id}`, label: m.title, kind: "module", desc: m.tagline, go: { module: m.id } });
  for (const r of m.related) if (m.id < r) link(`m:${m.id}`, `m:${r}`, "related module");
  for (const s of m.deep?.sections ?? []) {
    add({ id: `s:${m.id}/${s.id}`, label: s.title, kind: "section", desc: s.kicker, go: { module: m.id, section: s.id } });
    link(`m:${m.id}`, `s:${m.id}/${s.id}`, "contains");
    for (const r of s.related) {
      const to = r.section ? `s:${r.module}/${r.section}` : `m:${r.module}`;
      if (to !== `s:${m.id}/${s.id}`) link(`s:${m.id}/${s.id}`, to, "cross-reference");
    }
  }
}

const C = (id: string, label: string, kind: NodeKind, desc: string, extra: Partial<GNode> = {}) => add({ id, label, kind, desc, ...extra });
// Concepts
C("c:fear-of-lord", "Fear of the Lord", "concept", "Reverent trust before God; the 'beginning' of wisdom in Proverbs, Job and Psalms.");
C("c:discernment", "Discernment", "concept", "Skill in testing teaching, spirits, character and choices.");
C("c:idolatry", "Idolatry", "concept", "Placing trust or ultimate loyalty in something other than God; the biblical frame for occult practice and for greed.");
C("c:divination", "Divination", "concept", "Seeking hidden knowledge or the future by means other than God's revealed word.");
C("c:necromancy", "Necromancy", "concept", "Consulting the dead; forbidden in Deuteronomy 18 and illustrated at Endor.");
C("c:sorcery", "Sorcery", "concept", "Harmful magic (Hebrew kashaph); the source of the English 'witch' in Exodus 22:18.");
C("c:fear", "Fear and freedom", "concept", "Biblical contrast between fear-driven religion and the freedom Christ gives.");
C("c:repentance", "Repentance", "concept", "Change of mind and direction, met by forgiveness.");
C("c:stewardship", "Stewardship", "concept", "Managing what belongs to God; accountability and faithfulness.");
C("c:contentment", "Contentment", "concept", "Learned freedom from the compulsion to accumulate.");
C("c:generosity", "Generosity", "concept", "Open-handed giving; proportionate, voluntary and just.");
C("c:greed", "Greed", "concept", "Covetousness, named idolatry in Colossians 3:5.");
C("c:justice", "Justice for the poor", "concept", "Prophetic and Jesus' concern for the vulnerable and oppressed.");
C("c:vocation", "Vocation and work", "concept", "Work as calling, honoured in creation and in ordinary trades.");
C("c:prudence", "Prudence (phronesis)", "concept", "Practical wisdom: judging well in particular cases.");
C("c:conscience", "Conscience", "concept", "Moral awareness; can be informed, weak or seared.");
C("c:providence", "Providence", "doctrine", "God's wise ordering and care of creation and history.");
C("c:witch-trials", "European witch trials", "concept", "c. 1450–1750 prosecutions; a case study in fear, law and accusation.");
C("c:ethics", "Christian ethics", "doctrine", "Moral theology: virtues, commandments, love of neighbour.");
// Doctrines
C("d:creation", "Creation", "doctrine", "God as maker; the world as ordered and good.");
C("d:christology", "Christ the wisdom of God", "doctrine", "Christ as the embodiment of God's wisdom (1 Corinthians 1:24, 30).");
C("d:pneumatology", "Holy Spirit", "doctrine", "The Spirit who gives wisdom, gifts and discernment.");
C("d:eschatology", "Eschatology", "doctrine", "Doctrine of last things: resurrection, judgment, new creation.");
C("d:prosperity", "Prosperity theology", "doctrine", "Teaching that faith, confession or giving secures wealth and health; contested.");
C("d:warfare", "Principalities and powers", "doctrine", "New Testament language about hostile powers and Christ's victory.");
C("d:atonement", "Cross and victory", "doctrine", "Christ's death and resurrection as defeat of the powers (Colossians 2:15).");
// Scripture
const V = (ref: string, label: string, desc: string) => C(`v:${ref}`, label, "scripture", desc, { ref });
V("Deuteronomy 18:9-14", "Deuteronomy 18:9–14", "Prohibited practices and the promised prophet.");
V("1 Samuel 28:3-25", "1 Samuel 28", "Saul and the medium at Endor.");
V("Acts 19:18-20", "Acts 19:18–20", "Ephesian converts renounce magic.");
V("Proverbs 1:7", "Proverbs 1:7", "Fear of the Lord, beginning of knowledge.");
V("Proverbs 8:22-31", "Proverbs 8:22–31", "Wisdom beside the Creator.");
V("Job 28:12-28", "Job 28", "Where is wisdom found?");
V("1 Corinthians 1:18-25", "1 Corinthians 1:18–25", "The wisdom of the cross.");
V("James 3:13-18", "James 3:13–18", "Wisdom from above.");
V("1 John 4:1-4", "1 John 4:1–4", "Test the spirits.");
V("Colossians 2:13-15", "Colossians 2:13–15", "The powers disarmed.");
V("Matthew 6:19-34", "Matthew 6:19–34", "Treasure, mammon, anxiety.");
V("Luke 12:13-21", "Luke 12:13–21", "The rich fool.");
V("1 Timothy 6:6-19", "1 Timothy 6:6–19", "Contentment and the love of money.");
V("Galatians 3:13-14", "Galatians 3:13–14", "The blessing of Abraham and the Spirit.");
V("Acts 2:42-47", "Acts 2:42–47", "Sharing in the early church.");
V("Matthew 25:31-46", "Matthew 25:31–46", "The least of these.");
V("Ephesians 6:10-18", "Ephesians 6:10–18", "Armor of God.");
V("Romans 8:31-39", "Romans 8:31–39", "Nothing separates from God's love.");
// Sources
const S = (id: string, label: string, desc: string, mod?: string, sec?: string) => C(`r:${id}`, label, "source", desc, mod ? { go: { module: mod, section: sec } } : {});
S("augustine", "Augustine", "Confessions (in your Library), City of God, On Christian Doctrine; critic of astrology and magic, theorist of faith and reason.", "wisdom", "philosophy");
S("aquinas", "Aquinas", "Summa Theologiae: prudence, wisdom, superstition and divination.", "wisdom", "philosophy");
S("calvin", "Calvin", "Institutes (vol. 1 in your Library); wisdom as knowing God and self; critic of judicial astrology.", "wisdom", "divine");
S("didache", "Didache", "Early Christian instruction; forbids magic and commends sharing (in the Apostolic Fathers, in your Library).", "witchcraft", "biblical");
S("levack", "Levack", "The Witch-Hunt in Early Modern Europe — standard scholarly survey.", "witchcraft", "historical");
S("evans-pritchard", "Evans-Pritchard", "Classic anthropology of Azande witchcraft (1937).", "witchcraft", "historical");
S("geschiere", "Geschiere", "Witchcraft, Intimacy, and Trust: African witchcraft discourse in modern life.", "witchcraft", "historical");
S("bowler", "Bowler", "Blessed: A History of the American Prosperity Gospel (2013).", "wealth", "prosperity");
S("lausanne", "Lausanne statement", "Africa chapter statement on the prosperity gospel (2008).", "wealth", "prosperity");
S("gifford", "Gifford", "Studies of African Pentecostalism and prosperity preaching.", "wealth", "african");
S("blomberg", "Blomberg", "Neither Poverty nor Riches — a biblical theology of possessions.", "wealth", "biblical");
S("waltke", "Waltke / Fox / Longman", "Major commentaries on Proverbs.", "wisdom", "biblical");
S("catholic-social", "Catholic social teaching", "Rerum Novarum to Laudato Si': dignity, common good, option for the poor.", "wealth", "poverty");
S("wesley", "Wesley", "'The Use of Money': earn, save, give.", "wealth", "stewardship");
S("cassian", "Cassian / Ignatius", "Classic sources on discernment (discretio; discernment of spirits).", "wisdom", "discernment");

// Curated edges: [a, b, why]
const E: [string, string, string][] = [
  ["s:witchcraft/biblical", "c:sorcery", "vocabulary"], ["s:witchcraft/biblical", "c:divination", "prohibition"], ["s:witchcraft/biblical", "c:necromancy", "prohibition"],
  ["c:sorcery", "c:idolatry", "biblical logic"], ["c:divination", "c:idolatry", "biblical logic"], ["c:necromancy", "v:1 Samuel 28:3-25", "case study"],
  ["c:divination", "v:Deuteronomy 18:9-14", "key text"], ["c:necromancy", "v:Deuteronomy 18:9-14", "key text"], ["s:witchcraft/biblical", "v:Deuteronomy 18:9-14", "key text"],
  ["s:witchcraft/freedom", "v:Acts 19:18-20", "case study"], ["s:witchcraft/freedom", "c:repentance", "theme"], ["s:witchcraft/freedom", "c:fear", "theme"],
  ["s:witchcraft/theology", "d:warfare", "theme"], ["d:warfare", "v:Ephesians 6:10-18", "key text"], ["d:warfare", "v:Colossians 2:13-15", "key text"], ["d:warfare", "d:atonement", "victory"],
  ["c:fear", "v:Romans 8:31-39", "answer"], ["c:fear", "v:1 John 4:1-4", "discernment"], ["c:discernment", "v:1 John 4:1-4", "key text"], ["c:discernment", "s:wisdom/discernment", "studied in"],
  ["s:witchcraft/historical", "c:witch-trials", "case"], ["c:witch-trials", "r:levack", "source"], ["s:witchcraft/historical", "r:evans-pritchard", "source"], ["s:witchcraft/historical", "r:geschiere", "source"],
  ["s:witchcraft/biblical", "r:didache", "early church"], ["s:witchcraft/divination", "r:augustine", "astrology"], ["s:witchcraft/divination", "r:calvin", "astrology"], ["s:witchcraft/theology", "r:aquinas", "superstition"],
  ["m:demons", "d:warfare", "theme"], ["m:warfare", "d:warfare", "theme"],
  ["c:fear-of-lord", "v:Proverbs 1:7", "key text"], ["c:fear-of-lord", "v:Job 28:12-28", "key text"], ["c:fear-of-lord", "s:wisdom/biblical", "studied in"],
  ["d:creation", "v:Proverbs 8:22-31", "key text"], ["d:creation", "s:wisdom/divine", "studied in"], ["d:christology", "v:1 Corinthians 1:18-25", "key text"], ["d:christology", "s:wisdom/divine", "studied in"],
  ["c:providence", "s:wisdom/divine", "studied in"], ["c:providence", "m:wisdom", "theme"], ["d:pneumatology", "s:wisdom/discernment", "Spirit and discernment"], ["d:pneumatology", "m:spirit", "module"],
  ["c:prudence", "s:wisdom/philosophy", "studied in"], ["c:prudence", "r:aquinas", "source"], ["c:conscience", "s:wisdom/discernment", "studied in"], ["c:ethics", "c:prudence", "virtue"], ["c:ethics", "m:wisdom", "theme"], ["c:ethics", "c:stewardship", "applied"],
  ["s:wisdom/practical", "v:James 3:13-18", "key text"], ["s:wisdom/biblical", "r:waltke", "commentary"], ["s:wisdom/discernment", "r:cassian", "source"], ["s:wisdom/philosophy", "r:augustine", "source"],
  ["c:stewardship", "s:wealth/stewardship", "studied in"], ["c:stewardship", "r:wesley", "source"], ["c:generosity", "s:wealth/stewardship", "studied in"], ["c:generosity", "v:Acts 2:42-47", "early church"],
  ["c:contentment", "v:1 Timothy 6:6-19", "key text"], ["c:contentment", "s:wealth/spirituality", "studied in"], ["c:greed", "v:Luke 12:13-21", "key text"], ["c:greed", "c:idolatry", "Colossians 3:5"], ["c:greed", "s:wealth/spirituality", "studied in"],
  ["c:justice", "v:Matthew 25:31-46", "key text"], ["c:justice", "s:wealth/poverty", "studied in"], ["c:justice", "r:catholic-social", "source"], ["c:vocation", "s:wealth/work", "studied in"],
  ["d:prosperity", "s:wealth/prosperity", "studied in"], ["d:prosperity", "v:Galatians 3:13-14", "key text"], ["d:prosperity", "r:bowler", "source"], ["d:prosperity", "r:lausanne", "critique"], ["d:prosperity", "s:wealth/african", "context"], ["s:wealth/african", "r:gifford", "source"],
  ["s:wealth/biblical", "v:Matthew 6:19-34", "key text"], ["s:wealth/biblical", "v:Luke 12:13-21", "key text"], ["s:wealth/biblical", "r:blomberg", "source"],
  ["d:eschatology", "m:heaven", "module"], ["d:eschatology", "m:resurrection", "module"], ["d:eschatology", "m:judgment", "module"], ["d:eschatology", "m:eternal-life", "module"],
  ["s:wealth/spirituality", "m:judgment", "accountability"], ["s:wealth/african", "s:witchcraft/historical", "occult economies"], ["m:wealth", "c:ethics", "theme"],
];
for (const [a, b, why] of E) { if (nodes.has(a) && nodes.has(b)) link(a, b, why); else if (typeof process !== "undefined" && process.env.NODE_ENV !== "production") console.warn("graph: missing node for edge", a, b); }

export const GRAPH_NODES = [...nodes.values()];
export const GRAPH_EDGES = edges;
export const nodeById = (id: string) => nodes.get(id);

const adj = new Map<string, { id: string; why: string }[]>();
for (const e of edges) {
  (adj.get(e.a) ?? adj.set(e.a, []).get(e.a)!).push({ id: e.b, why: e.why });
  (adj.get(e.b) ?? adj.set(e.b, []).get(e.b)!).push({ id: e.a, why: e.why });
}
export const neighbors = (id: string) => {
  const seen = new Set<string>();
  return (adj.get(id) ?? []).filter((n) => (seen.has(n.id) ? false : (seen.add(n.id), true)));
};
