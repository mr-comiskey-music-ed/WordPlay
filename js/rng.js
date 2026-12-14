// Seeded random numbers.
// The same seed always gives the same "random" results, so every Chromebook
// that opens the same class link sees the same words and prompts.

// Turns any text into a number we can start a random sequence from.
function hashText(text) {
  let h = 1779033703 ^ text.length;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

// rng("abc", "flow", 3) gives a function that returns numbers from 0 to 1.
// Pass the seed plus anything that should make this sequence different.
export function rng(...parts) {
  let a = hashText(parts.join("|"));
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick(r, list) {
  return list[Math.floor(r() * list.length)];
}

// A shuffled copy of a list.
export function shuffle(r, list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Several different items from a list.
export function pickSome(r, list, count) {
  return shuffle(r, list).slice(0, count);
}

// A short, easy-to-read seed like "k7q2m" (no vowels, so no accidental words).
export function makeSeed() {
  const letters = "bcdfghjkmnpqrstvwxz23456789";
  let s = "";
  for (let i = 0; i < 5; i++) s += letters[Math.floor(Math.random() * letters.length)];
  return s;
}
