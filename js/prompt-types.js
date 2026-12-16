// Every Lyric Prompt type. Each one has a make() that builds a prompt card from
// a seeded random function, so the same class link gives the same prompt.
//
// A prompt card looks like:
//   title:  the main instruction
//   big:    an optional big line (a starter line, a song title...)
//   items:  lines or words to show (layout says how)
//   tip:    an optional small hint

import { pick, pickSome, shuffle } from "./rng.js";
import { goodFamilies, makeSequence } from "./words.js";
import * as C from "./prompts-content.js";

export const CATEGORIES = [
  { id: "starters", name: "Starters", color: 0 },
  { id: "collisions", name: "Collisions", color: 1 },
  { id: "technique", name: "Technique", color: 2 },
  { id: "story", name: "Story shapes", color: 3 },
];

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const common = (b, max = 3000) => b.words.filter((w) => w.rank < max);

export const TYPES = [
  // ------------------------------------------------------------ Starters
  {
    id: "starter", cat: "starters", name: "Starter line",
    make: ({ r, bars }) => ({
      title: `Finish this verse (${bars} bars), starting from:`,
      big: pick(r, C.STARTER_LINES),
    }),
  },
  {
    id: "stems", cat: "starters", name: "Sentence stems",
    make: ({ r, bars }) => {
      const set = pick(r, C.STEM_SETS);
      const items = [];
      for (let i = 0; i < bars; i++) items.push({ text: set.stems[i % set.stems.length] });
      return {
        title: "Start each line with the stem, then finish it your way.",
        items, layout: "lines",
        tip: `Stem set: ${set.name}`,
      };
    },
  },
  {
    id: "endwords", cat: "starters", name: "End words",
    make: ({ r, b, bars }) => {
      // pairs of rhyming words, one family per pair
      const fams = shuffle(r, goodFamilies(b, { min: 4, syls: ["1", "2"], maxRank: 3000 }));
      const items = [];
      for (let p = 0; p < bars / 2; p++) {
        const fam = fams[p % fams.length];
        const ws = pickSome(r, fam.words.filter((w) => w.rank < 3000 && w.syl <= 2), 2);
        const letter = String.fromCharCode(65 + p);
        ws.forEach((w) => items.push({ text: w.w, mark: letter }));
      }
      return {
        title: "End each line with these words, in order. Each pair rhymes.",
        items, layout: "endwords",
      };
    },
  },
  {
    id: "acrostic", cat: "starters", name: "Acrostic",
    make: ({ r, b }) => {
      const candidates = b.words.filter(
        (w) => w.rank < 4000 && w.w.length >= 5 && w.w.length <= 8 && w.kind === "n"
      );
      const word = pick(r, candidates).w.toUpperCase();
      return {
        title: "Start each line with the next letter. Your verse can be about anything.",
        big: word.split("").join(" "),
        items: word.split("").map((l) => ({ text: l })),
        layout: "acrostic",
      };
    },
  },
  {
    id: "template", cat: "starters", name: "Fill-in template",
    make: ({ r, bars }) => {
      const picked = pickSome(r, C.TEMPLATES, Math.max(1, Math.round(bars / 4)));
      return {
        title: "Fill in the blanks. Make the lines rhyme if you can.",
        items: picked.flat().map((t) => ({ text: t })),
        layout: "lines",
      };
    },
  },
  {
    id: "everyother", cat: "starters", name: "Every other line",
    make: ({ r, bars, own }) => {
      const given = own.length ? own : pick(r, C.LINE_SETS);
      const items = [];
      for (let i = 0; i < bars / 2; i++) {
        items.push({ text: given[i % given.length] });
        items.push({ text: "", blank: true });
      }
      return {
        title: "Write the missing lines. Match the rhyme and the rhythm of the line above.",
        items, layout: "lines",
        tip: own.length ? "Lines from your teacher" : "",
      };
    },
  },

  // ------------------------------------------------------------ Collisions
  {
    id: "nouncollision", cat: "collisions", name: "Noun collision",
    make: ({ r, b }) => {
      const nouns = b.words.filter((w) => w.kind === "n" && w.rank < 5000 && w.w.length > 2);
      const [a, c] = pickSome(r, nouns, 2);
      return {
        title: "This is your song title. What could it possibly mean?",
        big: `${cap(a.w)} ${cap(c.w)}`,
        tip: "Write the verse that makes this title make sense.",
      };
    },
  },
  {
    id: "nounverb", cat: "collisions", name: "Noun + verb",
    make: ({ r, b }) => {
      // Skip nouns that end in a single s (like "works"), so the example reads right
      const nouns = pickSome(r, b.words.filter((w) => w.kind === "n" && w.rank < 5000 && !/[^su]s$/.test(w.w)), 4);
      const verbs = pickSome(r, b.words.filter((w) => w.kind === "v" && w.rank < 6000), 4);
      return {
        title: "Combine nouns and verbs into lines. Weird is good. No rhymes required.",
        groups: [
          { label: "Nouns", items: nouns.map((w) => ({ text: w.w })) },
          { label: "Verbs", items: verbs.map((w) => ({ text: w.w })) },
        ],
        tip: `Example: "The ${nouns[0].w} could ${verbs[0].w}..."`,
      };
    },
  },
  {
    id: "mustuse", cat: "collisions", name: "Must-use words",
    make: ({ r, b }) => ({
      title: "Your verse has to use all three of these words.",
      items: pickSome(r, common(b).filter((w) => w.kind || w.syl <= 2), 3).map((w) => ({ text: w.w })),
      layout: "chips",
    }),
  },
  {
    id: "worddrop", cat: "collisions", name: "Word drop",
    make: ({ b, bars, seed, flow }) => {
      // Same words as Word Flow with the same class link
      const wordAt = makeSequence(b, flow, seed, "a");
      const items = [];
      for (let i = 0; i < bars / 2; i++) items.push({ text: wordAt(i).w, mark: `Couplet ${i + 1}` });
      return {
        title: "Each couplet (2 lines) must use its word from Word Flow.",
        items, layout: "chips",
        tip: "These are the first Word Flow words for this class link.",
      };
    },
  },

  // ------------------------------------------------------------ Technique
  {
    id: "internal", cat: "technique", name: "Internal rhymes",
    make: ({ r, b, bars }) => {
      const fam = pick(r, goodFamilies(b, { min: 8, maxRank: 3000 }));
      const sample = fam.words.filter((w) => w.rank < 4000).slice(0, 6).map((w) => w.w);
      return {
        title: `Write ${bars} bars about ${pick(r, C.TOPICS)}.`,
        big: "Fit in as many internal rhymes as you can.",
        tip: `Rhymes inside the line, not just at the end. Need a start? ${sample.join(", ")}`,
      };
    },
  },
  {
    id: "alliteration", cat: "technique", name: "Alliteration",
    make: ({ r, b, bars }) => {
      const letters = pickSome(r, "BCDFGHJLMNPRSTW".split(""), 2);
      const items = letters.flatMap((l) =>
        pickSome(r, common(b).filter((w) => w.w[0] === l.toLowerCase()), 4).map((w) => ({ text: w.w }))
      );
      return {
        title: `Mind your ${letters[0]}'s and ${letters[1]}'s: ${bars} bars packed with words that start with ${letters[0]} and ${letters[1]}.`,
        big: `${letters[0]} + ${letters[1]}`,
        groups: [{ label: "Starters if you get stuck", items }],
      };
    },
  },
  {
    id: "simile", cat: "technique", name: "Similes",
    make: ({ r }) => {
      const words = pickSome(r, C.SIMILE_WORDS, 4);
      const refs = pickSome(r, C.REFERENCE_KINDS, 3);
      return {
        title: "Write lines that use similes. Reference movies, games, shows, anything.",
        big: "I'm ____ like ____",
        items: words.map((w) => ({ text: `I'm ${w} like...` })),
        layout: "lines",
        tip: `Try comparing yourself to ${refs.join(", ").replace(/, ([^,]*)$/, ", or $1")}.`,
      };
    },
  },
  {
    id: "checklist", cat: "technique", name: "Technique checklist",
    make: ({ r, bars }) => ({
      title: `Write ${bars} bars about ${pick(r, C.TOPICS)}. Use at least 2 of these:`,
      items: pickSome(r, C.TECHNIQUES, 4).map((t) => ({ text: t, check: true })),
      layout: "checklist",
    }),
  },
  {
    id: "scheme", cat: "technique", name: "Rhyme scheme",
    make: ({ r, bars }) => {
      const s = pick(r, C.RHYME_SCHEMES);
      const letters = [];
      for (let i = 0; i < bars; i++) {
        const block = Math.floor(i / 4) * 2; // each 4-line block gets fresh rhymes
        const ch = s.scheme.charCodeAt(i % 4) - 65 + block;
        letters.push({ text: String.fromCharCode(65 + Math.min(ch, 25)), mark: "line " + (i + 1) });
      }
      return {
        title: `Write ${bars} bars about ${pick(r, C.TOPICS)} in this rhyme scheme:`,
        big: s.scheme,
        items: letters, layout: "scheme",
        tip: s.note,
      };
    },
  },

  // ------------------------------------------------------------ Story shapes
  {
    id: "pov", cat: "story", name: "Point-of-view flip",
    make: ({ r, bars }) => ({
      title: `Tell the story of ${pick(r, C.POV_SUBJECTS)}, but you are...`,
      big: cap(pick(r, C.POV_NARRATORS)),
      tip: `${bars} bars. Write as "I". What do they see, want, and complain about?`,
    }),
  },
  {
    id: "alterego", cat: "story", name: "Alter ego",
    make: ({ r, bars }) => ({
      title: "Write a verse as your alter ego. Give them a name.",
      big: `${cap(pick(r, C.ALTER_EGO.jobs))} who ${pick(r, C.ALTER_EGO.quirks)}`,
      tip: `Their mission: ${pick(r, C.ALTER_EGO.missions)}. ${bars} bars.`,
    }),
  },
  {
    id: "conversation", cat: "story", name: "Conversation verse",
    make: ({ r, bars }) => {
      const [a, c] = shuffle(r, pick(r, C.CONVERSATIONS));
      const items = [];
      for (let i = 0; i < bars / 2; i++) items.push({ text: cap(i % 2 ? c : a), mark: `bars ${i * 2 + 1}-${i * 2 + 2}` });
      return {
        title: "Write a conversation. Switch who's talking every 2 bars.",
        big: `${cap(a)} vs. ${c}`,
        items, layout: "chips",
      };
    },
  },
  {
    id: "reverse", cat: "story", name: "Story in reverse",
    make: ({ r, bars }) => ({
      title: "Start at the end, then rewind to how it all started.",
      big: pick(r, C.REVERSE_ENDINGS),
      tip: `That's your first line. Each line goes further back in time. ${bars} bars.`,
    }),
  },
  {
    id: "senses", cat: "story", name: "Five senses",
    make: ({ r, bars }) => ({
      title: `Take us to ${pick(r, C.SENSE_SETTINGS)}. Hit all five senses.`,
      items: ["See", "Hear", "Smell", "Taste", "Touch"].map((t) => ({ text: t, check: true })),
      layout: "checklist",
      tip: `${bars} bars.`,
    }),
  },
  {
    id: "questions", cat: "story", name: "Questions",
    make: ({ r, bars }) => ({
      title: `Every line is a question about ${pick(r, C.QUESTION_THEMES)}.`,
      big: "What if...? Why...? How come...?",
      tip: `${bars} bars. You can answer them in the very last line, or never.`,
    }),
  },
];

export const TYPE_BY_ID = Object.fromEntries(TYPES.map((t) => [t.id, t]));
export const CAT_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

