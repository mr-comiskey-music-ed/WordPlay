// The word bank: loading it, filtering it, and finding rhymes.
// The bank itself is data/words.json, built offline by tools/build-wordbank.py.

import { rng, shuffle, pick } from "./rng.js";

let bank = null;

export async function loadBank() {
  if (bank) return bank;
  const res = await fetch("data/words.json");
  const data = await res.json();

  const families = data.families.map(([label, key, near], i) => ({
    i, label, key, near, words: [],
  }));
  // Words are stored most-common first, so a word's position is its "rank".
  const words = data.words.map(([w, syl, fam, diff, themes, kind], rank) => ({
    w, syl, diff, rank,
    fam: families[fam],
    themes: themes ? themes.split(",") : [],
    kind: kind || "",
  }));
  for (const word of words) word.fam.words.push(word);

  const byWord = new Map(words.map((x) => [x.w, x]));
  const byNear = new Map();
  for (const f of families) {
    if (!byNear.has(f.near)) byNear.set(f.near, []);
    byNear.get(f.near).push(f);
  }
  bank = { words, families, byWord, byNear, themes: data.themes };
  return bank;
}

export const DIFFS = { easy: 1, medium: 2, hard: 3 };

// Does a word pass the syllable filter? "4" means 4 or more.
export function sylOk(word, syls) {
  if (!syls || !syls.length) return true;
  return syls.some((s) => (s === "4" ? word.syl >= 4 : word.syl === Number(s)));
}

// The pool of words for Word Flow, from the current settings.
export function flowPool(b, { diff = "easy", syls = [], theme = "" }) {
  let list = b.words;
  if (theme) {
    list = list.filter((w) => w.themes.includes(theme) && sylOk(w, syls));
    // Theme packs are small, so only apply difficulty if enough words are left.
    const level = DIFFS[diff];
    const narrowed = level ? list.filter((w) => w.diff === level) : list;
    return narrowed.length >= 12 ? narrowed : list;
  }
  const level = DIFFS[diff];
  list = list.filter((w) => (!level || w.diff === level) && sylOk(w, syls));
  // Keep medium words reasonably common; Hard can reach deeper.
  if (diff === "medium" || diff === "mixed") list = list.filter((w) => w.rank < 6000);
  return list;
}

// Other words that rhyme perfectly, most common first.
export function rhymesOf(word, { syls = [], limit = 60, maxRank = Infinity } = {}) {
  return word.fam.words
    .filter((w) => w !== word && w.rank < maxRank && sylOk(w, syls))
    .slice(0, limit);
}

// Slant rhymes: same vowel sounds and similar consonants (a first-pass rule).
export function nearRhymesOf(b, fam, { syls = [], limit = 30, maxRank = Infinity } = {}) {
  const out = [];
  for (const f of b.byNear.get(fam.near) || []) {
    if (f === fam) continue;
    for (const w of f.words) {
      if (w.rank < maxRank && sylOk(w, syls)) out.push(w);
    }
  }
  out.sort((a, c) => a.rank - c.rank);
  return out.slice(0, limit);
}

// Three rhymes for the Lifeline button.
export function lifeline(b, word, seed) {
  const r = rng(seed, "life", word.w);
  let options = rhymesOf(word, { limit: 12, maxRank: 7000 });
  if (options.length < 3) options = options.concat(nearRhymesOf(b, word.fam, { limit: 12 }));
  return shuffle(r, options).slice(0, 3).map((w) => w.w);
}

// Families with enough common words to be fun (used for chains and boards).
export function goodFamilies(b, { min = 6, syls = [], maxRank = 6000 } = {}) {
  return b.families.filter(
    (f) => f.words.filter((w) => w.rank < maxRank && sylOk(w, syls)).length >= min
  );
}

// Find a family from a word the teacher types. Returns null if not in the bank.
export function familyOf(b, text) {
  const w = b.byWord.get(String(text || "").trim().toLowerCase());
  return w ? w.fam : null;
}

// ------------------------------------------------------------ Word Flow sequence
// wordAt(i) gives the i-th word for a lane. Same seed + settings = same words,
// so every Chromebook running the same beat shows the same word on each bar.
export function makeSequence(b, settings, seed, lane = "a") {
  const { diff, syls, theme, rhymeFam, chain, chainLen = 4 } = settings;
  const cache = new Map();
  const shuffledOnce = (key, list) => {
    if (!cache.has(key)) cache.set(key, shuffle(rng(seed, key, lane), list));
    return cache.get(key);
  };

  // Rhyme mode: every word comes from one family.
  if (rhymeFam) {
    let list = rhymeFam.words.filter((w) => sylOk(w, syls) && w.rank < 9000);
    if (list.length < 4) list = rhymeFam.words.slice();
    return (i) => {
      const cycle = Math.floor(i / list.length);
      return shuffledOnce("rf" + cycle, list)[i % list.length];
    };
  }

  // Rhyme chain: a few words in a row rhyme, then switch to a new family.
  if (chain) {
    const maxRank = diff === "hard" ? 9000 : diff === "medium" ? 6000 : 4000;
    const chainSyls = syls.length ? syls : diff === "easy" ? ["1", "2"] : [];
    const fams = goodFamilies(b, { min: Math.min(chainLen, 4), syls: chainSyls, maxRank })
      .filter((f) => !theme || f.words.some((w) => w.themes.includes(theme)));
    const famList = fams.length ? fams : goodFamilies(b, { min: 4 });
    return (i) => {
      const link = Math.floor(i / chainLen);
      const famOrder = shuffledOnce("chainfams" + Math.floor(link / famList.length), famList);
      const fam = famOrder[link % famList.length];
      const ws = fam.words.filter((w) => w.rank < maxRank && sylOk(w, chainSyls));
      const list = ws.length ? ws : fam.words;
      return shuffledOnce("chain" + link, list)[(i % chainLen) % list.length];
    };
  }

  // Normal: shuffle the pool and deal it out, reshuffling when it runs out.
  let pool = flowPool(b, { diff, syls, theme });
  if (!pool.length) pool = flowPool(b, { diff: "easy" });
  return (i) => {
    const cycle = Math.floor(i / pool.length);
    return shuffledOnce("flow" + cycle, pool)[i % pool.length];
  };
}

export function randomWord(b, r, test) {
  const list = b.words.filter(test);
  return list.length ? pick(r, list) : pick(r, b.words);
}
