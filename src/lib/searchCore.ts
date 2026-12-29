import MiniSearch from 'minisearch';
import type { Query } from 'minisearch';

/** k: the kind; t: title; c: where it belongs; u: its address; x: its text; d: a release's date. */
export type Item = { k: 'app' | 'doc' | 'release' | 'shot'; t: string; c: string; u: string; x: string; d?: string };
export type Hit = Item & { id: number; terms: string[]; score: number };

/** Words that mean the same to someone asking, one group a line. Matches of another word count for less. */
const SAME = [
  'mac companion computer laptop desktop', 'linux ubuntu desktop', 'iphone ios ipad', 'android apk', 'phone mobile',
  'install setup set-up installer', 'update upgrade', 'uninstall remove delete', 'pair pairing pin link connect connection',
  'message chat', 'friend together', 'remote away internet relay', 'offline disconnected', 'wifi wi-fi network', 'usb cable cord', 'file folder path data',
  'queue roadmap road', 'autoplay auto-play radio', 'backup restore export', 'server headless nas',
  'metadata tag', 'cover artwork art', 'quality lossless hires flac', 'fix fixed bug crash', 'terminal command cli', 'security privacy encryption',
  'download get', 'stream streaming', 'jarvis assistant ai', 'duplicate copy', 'convert conversion transcode', 'eq equaliser equalizer sound',
].map((l) => l.split(' ').map(stem));
const IDLE = new Set('a an and are as at be by can do does for from have how i if in into is it its me my of on or so that the there this to use was what when where which who why will with you your'.split(' '));

/** Words that say what to do with a thing, not which: they help the order and never rule a result out. */
const SOFT = new Set('add adding use using make get find see show set turn enable change want need put new work works working keep open choose'.split(' '));
/** Ways of saying a thing in several words. */
const SAY: [RegExp, string][] = [[/\bback(ing)? up\b/g, 'backup'], [/\b(away from|outside|out of|not at) (the )?(home|house)\b/g, 'remote'], [/\bset up\b/g, 'setup'], [/\bplays? on\b/g, 'playback'], [/\bauto play\b/g, 'auto-play'], [/\bwi fi\b/g, 'wi-fi'], [/\bopen source\b/g, 'license']];

/** Words, with versions whole: "v5.2.2" is 5.2.2. */
export const words = (s: string) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().match(/[\p{L}\p{N}]+(?:[.-][\p{L}\p{N}]+)*/gu) ?? [];
/** One form for "install", "installs", "installed" and "installing". */
export function stem(w: string) {
  w = w.replace(/^v(?=\d)/, '');
  if (/\d/.test(w)) return w;
  const s = w.replace(/ies$/, 'y').replace(/(?<=\p{L}{4})(?:ing|ed)$/u, '').replace(/(?<=\p{L}{3})(?<![su])s$/u, '');
  return s.replace(/([b-df-hj-km-np-rtv-z])\1$/, '$1').replace(/(?<=\p{L}{4})e$/u, '');
}
/** A compound is found whole and by its parts: "auto-play" by "play" too. */
const terms = (w: string) => { const parts = /\d\.\d/.test(w) ? [] : w.split(/[.-]/); return [...new Set([w, ...(parts.length > 1 ? [...parts, parts.join('')] : [])].map(stem))]; };
const KIND = { app: 1.15, doc: 1.6, release: 1, shot: 0.8 };

export function open(items: Item[]) {
  const index = new MiniSearch<Item & { id: number }>({ fields: ['t', 'c', 'x'], tokenize: words, processTerm: terms });
  index.addAll(items.map((e, id) => ({ ...e, id })));
  const releases = [...new Set(items.filter((e) => e.k === 'release').map((e) => e.u))]; // newest first
  const boost = items.map((e) => KIND[e.k] * (e.k === 'release' ? 1 - 0.35 * (releases.indexOf(e.u) / releases.length) : 1));

  /** Every item one word finds, with its score. `loose` allows two wrong letters in shorter words. */
  const find = (w: string, last: boolean, loose = false) => {
    const s = stem(w), number = /\d/.test(w);
    const other = [...new Set(SAME.filter((g) => g.includes(s)).flat())].filter((o) => o !== s);
    const query: Query = {
      combineWith: 'OR', queries: [
        { queries: [s], prefix: number || last || s.length > 3, fuzzy: !number && s.length > 3 ? (loose || s.length > 6 ? 2 : 1) : false, weights: { prefix: 0.6, fuzzy: 0.2 } },
        ...(other.length ? [{ queries: other, boost: { t: 1.4, c: 0.5, x: 0.35 } }] : []),
      ],
    };
    return index.search(query, { boost: { t: 4, c: 1.5 }, boostDocument: (id: number) => boost[id], tokenize: (q: string) => [q], processTerm: (q: string) => q });
  };

  return function search(text: string): Hit[] {
    let ask = words(text).join(' ');
    for (const [from, to] of SAY) ask = ask.replace(from, to);
    const typed = ask.split(' ').filter(Boolean), said = typed.filter((w) => !IDLE.has(w)), key = said.filter((w) => !SOFT.has(w));
    const need = key.length ? key : said.length ? said : typed; // the words that must be there; the others only help
    if (!need.length) return [];
    const unfinished = !/\s$/.test(text), last = typed[typed.length - 1];
    const sum = new Map<number, { score: number; full: number; terms: Set<string> }>();
    const add = (w: string, counts: boolean) => {
      let found = find(w, unfinished && w === last);
      if (!found.length && counts) found = find(w, unfinished && w === last, true);
      for (const r of found) {
        const e = sum.get(r.id) ?? { score: 0, full: 0, terms: new Set<string>() };
        if (!counts && !e.full) continue;
        e.score += r.score * (counts ? 1 : 0.4); e.full += counts ? 1 : 0; r.terms.forEach((t) => e.terms.add(t));
        sum.set(r.id, e);
      }
    };
    need.forEach((w) => add(w, true));
    said.filter((w) => !need.includes(w)).forEach((w) => add(w, false));
    // Those with every word; if they are few, also those with most of them, further down.
    const whole = [...sum.values()].filter((e) => e.full === need.length).length;
    const phrase = said.join(' '), many = said.length > 1;
    const hits = [...sum].filter(([, e]) => e.full === need.length || (whole < 5 && e.full * 2 >= need.length)).map(([id, e]) => {
      const it = items[id], title = words(it.t).filter((w) => !IDLE.has(w)).join(' ');
      const exact = title === phrase ? 2.5 : many && title.includes(phrase) ? 1.8 : many && words(it.x).join(' ').includes(phrase) ? 1.3 : 1;
      return { ...it, id, terms: [...e.terms], score: e.score * exact * (e.full / need.length) ** 3 };
    }).sort((a, b) => b.score - a.score);
    return hits.filter((h) => h.score > hits[0].score * 0.04);
  };
}

/** Splits text into runs, marking the words that were found. */
export function mark(text: string, found: string[]) {
  const set = new Set(found), out: { s: string; on: boolean }[] = [];
  for (const m of text.matchAll(/[\p{L}\p{N}]+(?:[.-][\p{L}\p{N}]+)*|[^\p{L}\p{N}]+|./gu)) {
    const on = words(m[0]).some((w) => terms(w).some((x) => set.has(x)));
    const last = out[out.length - 1];
    if (last && last.on === on) last.s += m[0]; else out.push({ s: m[0], on });
  }
  return out;
}
/** The stretch of text, about `size` long, with the most found words in it. */
export function excerpt(text: string, found: string[], size = 170) {
  if (text.length <= size) return text;
  const at: number[] = []; let n = 0;
  for (const r of mark(text, found)) { if (r.on) at.push(n); n += r.s.length; }
  let best = 0, most = 0;
  for (const a of at) { const c = at.filter((b) => b >= a && b < a + size - 40).length; if (c > most) { most = c; best = a; } }
  let from = Math.max(0, Math.min(best - 40, text.length - size));
  if (from) from = text.indexOf(' ', from) + 1;
  const cut = text.slice(from, from + size), end = from + size < text.length;
  return `${from ? '…' : ''}${end ? cut.replace(/\s+\S*$/, '') : cut}${end ? '…' : ''}`;
}
