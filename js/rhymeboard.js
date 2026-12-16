// Rhyme Board: a wall of rhyming words, on its own or next to another mode.

import { state } from "./state.js";
import { rng, shuffle } from "./rng.js";
import { goodFamilies, familyOf, nearRhymesOf, sylOk } from "./words.js";
import { h, section, segmented, multi, toggle, toast, deal, bandOf } from "./ui.js";
import { saveBoardImage } from "./image.js";

const DIFF_RULES = {
  // Easy: short common words. Medium: up to two syllables. Hard: everything,
  // including the long multisyllabic rhymes.
  easy: (w) => w.syl === 1 && w.rank < 5000,
  medium: (w) => w.syl <= 2 && w.rank < 7000,
  hard: () => true,
  any: (w) => w.rank < 7000,
};

export function boardSettings() {
  return {
    count: Math.min(3, Math.max(1, state.num("bfams", 1))),
    diff: state.get("bdiff", "any"),
    syls: state.list("bsyl"),
    near: state.bool("near", false),
    fams: state.list("bfam"),
    k: state.num("bk", 0), // bumps up for "New rhyme family"
    shuffle: state.num("bsh", 0), // bumps up for "Shuffle"
  };
}

// Works out which families and words to show.
export function boardData(b, seed, s, forcedFams = null) {
  const rule = DIFF_RULES[s.diff] || DIFF_RULES.any;
  const ok = (w) => rule(w) && sylOk(w, s.syls);

  let fams = forcedFams;
  if (!fams) {
    fams = s.fams.map((word) => familyOf(b, word)).filter(Boolean).slice(0, s.count);
    if (fams.length < s.count) {
      const choices = goodFamilies(b, { min: 10, maxRank: 5000 }).filter(
        (f) => f.words.filter(ok).length >= 6 && !fams.includes(f)
      );
      const picks = shuffle(rng(seed, "board", s.k), choices);
      // Avoid two families that would slant-rhyme with each other
      for (const f of picks) {
        if (fams.length >= s.count) break;
        if (!fams.some((g) => g.near === f.near)) fams.push(f);
      }
    }
  }

  const perFamily = [44, 22, 15][fams.length - 1] || 15;
  return fams.map((fam, i) => {
    const r = rng(seed, "bsh", s.shuffle, fam.i);
    let words = fam.words.filter(ok);
    if (words.length < 4) words = fam.words.filter((w) => sylOk(w, s.syls));
    if (words.length < 4) words = fam.words.slice();
    words = shuffle(r, words.slice(0, perFamily * 2)).slice(0, perFamily);
    let near = [];
    if (s.near) {
      near = shuffle(r, nearRhymesOf(b, fam, { syls: s.syls, limit: 40, maxRank: 7000 }).filter(rule))
        .slice(0, Math.ceil(perFamily / 3));
    }
    const all = shuffle(r, [
      ...words.map((w) => ({ w: w.w, near: false })),
      ...near.map((w) => ({ w: w.w, near: true })),
    ]);
    return { fam, color: i, label: fam.label, words: all };
  });
}

export function boardElement(groups, { compact = false } = {}) {
  return h(
    "div",
    { class: `board board-${groups.length}${compact ? " compact" : ""}` },
    groups.map((g) =>
      h(
        "div",
        { class: "card board-group", "data-color": bandOf(g.color) },
        h("div", { class: "card-label board-label" }, "Rhymes with ", h("strong", {}, g.label)),
        h(
          "ul",
          { class: "board-words" },
          g.words.map((x) => h("li", { class: x.near ? "near" : "", title: x.near ? "Near rhyme" : null }, x.w))
        )
      )
    )
  );
}

// The toolbar: find a word's rhymes, shuffle, new rhyme family.
function toolbar(ctx, compact, redraw = ctx.rerender) {
  const input = h("input", {
    type: "text", placeholder: "Type a word", "aria-label": "Find rhymes for a word",
    autocomplete: "off", spellcheck: "false",
  });
  const form = h(
    "form",
    {
      class: "board-find",
      onsubmit: (e) => {
        e.preventDefault();
        const fam = familyOf(ctx.bank, input.value);
        if (!fam) {
          toast(`"${input.value}" isn't in the word bank yet. Try another word.`);
          return;
        }
        const keep = boardSettings().fams.slice(1, boardSettings().count);
        state.set({ bfam: [input.value.trim().toLowerCase(), ...keep].join(",") });
        redraw();
      },
    },
    h("label", {}, "Rhymes with ", input),
    h("button", { class: "btn btn-quiet", type: "submit" }, "Go")
  );
  return h(
    "div",
    { class: "board-toolbar" },
    form,
    h("button", { class: "btn", onclick: () => { state.set({ bsh: boardSettings().shuffle + 1 }); redraw(); } }, "Shuffle"),
    h("button", {
      class: "btn",
      onclick: () => { state.set({ bk: boardSettings().k + 1, bfam: null }); redraw(); },
    }, !compact && boardSettings().count > 1 ? "New rhyme families" : "New rhyme family")
  );
}

// Finds the biggest word size where every rhyme family fits inside the board,
// without scrolling and without any word running off the side of its card.
const MIN_SIZE = 16; // pixels: never smaller than this (a phone may scroll)
const MAX_SIZE = 150; // pixels: never bigger than this (on a huge screen)

export function fitBoard(board, min = MIN_SIZE) {
  const groups = [...board.querySelectorAll(".board-group")];
  // Measured from the layout (offsetTop and offsetHeight), not from how the
  // cards look right now, because they may still be flying in at a smaller
  // size when a mode opens.
  const fits = () =>
    groups.every((g) => g.offsetTop + g.offsetHeight <= board.clientHeight + 1 && g.scrollWidth <= g.clientWidth + 1);
  // Try sizes halfway between "too big" and "fits" until they're close.
  let low = min;
  let high = MAX_SIZE;
  while (high - low > 1) {
    const mid = Math.floor((low + high) / 2);
    board.style.setProperty("--word-size", mid + "px");
    if (fits()) low = mid;
    else high = mid;
  }
  board.style.setProperty("--word-size", low + "px");
}

// Used by Lyric Prompt to show a board alongside the prompt. Shuffle, Go,
// and New rhyme family only redraw the board's own cards (they flip in),
// so the prompt card next to it stays put.
export function sideBoard(ctx) {
  const holder = h("div", { class: "side-board" });
  let board = null;
  const draw = (flip) => {
    board = boardElement(boardData(ctx.bank, ctx.seed, boardSettings()), { compact: true });
    holder.replaceChildren(toolbar(ctx, true, () => draw(true)), board);
    if (holder.isConnected) fitBoard(board, SIDE_MIN_SIZE);
    if (flip) board.querySelectorAll(".board-group").forEach(deal);
  };
  draw(false);
  // The mode calls this after the board is on the page and when the window changes size
  holder.refit = () => board && fitBoard(board, SIDE_MIN_SIZE);
  return holder;
}
const SIDE_MIN_SIZE = 12; // a board beside a prompt can go a little smaller

export const rhymeBoardMode = {
  id: "board",
  title: "Rhyme Board",
  usesBeat: false,
  render(stage, ctx) {
    const groups = boardData(ctx.bank, ctx.seed, boardSettings());
    const board = boardElement(groups);
    stage.replaceChildren(h("div", { class: "board-mode" }, toolbar(ctx, false), board));

    // Make the words as big as they can be while still fitting on the screen.
    // Refit when the window changes size or the fonts finish loading.
    const refit = () => fitBoard(board);
    refit();
    document.fonts?.ready.then(refit);
    const watcher = new ResizeObserver(refit);
    watcher.observe(stage);
    return () => watcher.disconnect();
  },
  panel(ctx) {
    return boardPanel(ctx);
  },
  saveImage(ctx) {
    return saveBoardImage(boardData(ctx.bank, ctx.seed, boardSettings()));
  },
};

export function boardPanel(ctx, title = "Rhyme Board") {
  const s = boardSettings();
  const set = (changes) => { state.set(changes); ctx.rerender(); };
  return section(
    title,
    segmented("Rhyme families", [[1, "One"], [2, "Two"], [3, "Three"]], s.count, (v) => set({ bfams: v == 1 ? null : v })),
    segmented("Difficulty", [["any", "Any"], ["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"]], s.diff,
      (v) => set({ bdiff: v === "any" ? null : v })),
    multi("Syllables", [["1", "1"], ["2", "2"], ["3", "3"], ["4", "4+"]], s.syls, (v) => set({ bsyl: v.join(",") })),
    toggle("Near rhymes", s.near, (v) => set({ near: v ? true : null }), "Slant rhymes, shown lighter")
  );
}
