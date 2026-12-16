// Word Flow: random words land on the beat for students to rhyme or freestyle over.

import { state } from "./state.js";
import { rng, pick } from "./rng.js";
import * as beat from "./beat.js";
import { familyOf, makeSequence, lifeline } from "./words.js";
import { FILL_LINES } from "./prompts-content.js";
import { boardData, boardSettings, boardElement, fitBoard } from "./rhymeboard.js";
import { h, section, segmented, multi, toggle, selectField, toast, deal, bandOf } from "./ui.js";

export function flowSettings(b) {
  const diff = state.get("diff", "easy");
  const rf = state.get("rfam", "");
  return {
    diff,
    every: Number(state.get("every", "2")),
    syls: state.list("syl"),
    theme: state.get("theme", ""),
    rhymeWord: rf,
    rhymeFam: rf ? familyOf(b, rf) : null,
    chain: state.bool("chain", false),
    chainLen: 4,
    preview: state.bool("prev", true),
    life: state.bool("life", diff !== "hard"), // on for Easy, off for Hard
    battle: state.bool("battle", false),
    turn: state.num("turn", 8),
    fill: state.bool("fill", false),
    side: state.bool("side", false),
    round: state.num("round", 0),
  };
}

// The round timer survives settings changes, so it lives out here.
const round = { elapsed: 0, done: false };
let skip = 0;

const fmt = (sec) => {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

// Keeps a word on one line: if it's wider than the card, shrink it to fit.
function fitWord(el) {
  el.style.fontSize = "";
  const room = el.clientWidth;
  if (!room || el.scrollWidth <= room) return;
  const size = parseFloat(getComputedStyle(el).fontSize);
  el.style.fontSize = Math.floor((size * room) / el.scrollWidth) + "px";
}

function laneEl(label, color = 0, battle = false) {
  const parts = {
    kicker: h("div", { class: "card-kicker" }),
    fill: h("div", { class: "fill-line" }),
    land: h("div", { class: "card-kicker fill-land", hidden: true }),
    word: h("div", { class: "flow-word" }),
    next: h("div", { class: "flow-next" }),
    life: h("ul", { class: "lifeline-list", "aria-live": "polite" }),
  };
  // The colored band across the top of the card holds the label
  const band = h("div", { class: "card-label" }, label, battle ? h("span", { class: "your-turn" }, ": your turn") : null);
  parts.card = h("div", { class: "card word-card", "data-color": bandOf(color) }, band, parts.kicker, parts.fill, parts.land, parts.word, parts.next, parts.life);
  parts.root = h("section", { class: "lane" }, parts.card);
  return parts;
}

export const wordFlowMode = {
  id: "flow",
  title: "Word Flow",
  usesBeat: true,

  render(stage, ctx) {
    const s = flowSettings(ctx.bank);
    const seq = {
      a: makeSequence(ctx.bank, s, ctx.seed, "a"),
      b: makeSequence(ctx.bank, s, ctx.seed, "b"),
    };
    // What the settings are, written on the card's band
    const about = [
      { easy: "Easy", medium: "Medium", hard: "Hard", mixed: "Mixed" }[s.diff],
      `new word every ${s.every === 1 ? "bar" : s.every + " bars"}`,
      s.theme ? `${s.theme} words` : "",
      s.rhymeFam ? `rhymes with ${s.rhymeFam.label}` : "",
      s.chain ? "rhyme chain" : "",
      s.battle ? `switch sides every ${s.turn} bars` : "",
    ].filter(Boolean).join(", ");
    const lanes = s.battle
      ? { a: laneEl("Side A", 0, true), b: laneEl("Side B", 2, true) }
      : { a: laneEl(about) };
    const timerEl = h("div", { class: "round-timer", hidden: !s.round });
    const info = h("div", { class: "flow-info", hidden: !s.round }, timerEl);

    const lifeBtn = h("button", { class: "btn", hidden: !s.life }, "Lifeline");
    const skipBtn = h("button", { class: "btn btn-quiet", title: "Skip to the next word" }, "Skip word");
    const resetBtn = h("button", { class: "btn btn-quiet", hidden: !s.round }, "Reset round");
    const playBtn = h("button", { class: "btn btn-play btn-big" }, beat.isPlaying() ? "Pause" : "Start");
    const actions = h("div", { class: "flow-actions" }, playBtn, lifeBtn, skipBtn, resetBtn);

    const sideWrap = h("aside", { class: "flow-side", hidden: !s.side });
    const body = h(
      "div",
      { class: "flow-body" + (s.side ? " with-side" : "") },
      h("div", { class: "lanes" + (s.battle ? " battle" : "") }, Object.values(lanes).map((l) => l.root)),
      sideWrap
    );
    stage.replaceChildren(h("div", { class: "flow" }, info, body, actions));

    let shown = {}; // what each lane is showing, so we only redraw on change
    let current = null; // the active word, for Lifeline
    let lastFrame = performance.now();
    let sideFam = null;

    playBtn.addEventListener("click", () => {
      if (round.done) resetRound();
      beat.toggle();
    });
    skipBtn.addEventListener("click", () => { skip++; });
    lifeBtn.addEventListener("click", () => {
      if (!current) return toast("Press Start first: the Lifeline shows rhymes for the word on screen");
      const lane = Object.values(lanes).find((l) => l.root.classList.contains("active")) || lanes.a;
      const words = lifeline(ctx.bank, current, ctx.seed);
      lane.life.replaceChildren(...words.map((w) => h("li", {}, w)));
      if (!words.length) lane.life.replaceChildren(h("li", {}, "No rhymes in the bank. Make one up."));
    });
    function resetRound() {
      round.elapsed = 0;
      round.done = false;
      skip = 0;
      beat.restart();
    }
    resetBtn.addEventListener("click", () => { beat.pause(); resetRound(); });

    const offBeat = beat.onChange((what) => {
      playBtn.textContent = beat.isPlaying() ? "Pause" : round.done ? "Go again" : "Start";
      if (what === "restart" || what === "beat") { round.elapsed = 0; round.done = false; skip = 0; }
    });

    function show(lane, key, fn) {
      if (shown[lane] === key) return false;
      shown[lane] = key;
      const l = lanes[lane];
      l.life.replaceChildren();
      fn(l);
      return true;
    }

    function showWord(l, word, idx, laneId, dim) {
      // Fill in the blank: a short start, then anything you want, then a rhyme for the word
      l.kicker.textContent = dim ? "Up next" : s.fill ? "Start with" : "";
      l.fill.textContent = s.fill ? pick(rng(ctx.seed, "fill", laneId, idx), FILL_LINES) : "";
      l.fill.hidden = !s.fill;
      l.land.textContent = "say anything, then end on a rhyme for";
      l.land.hidden = !s.fill;
      l.word.textContent = word.w;
      l.word.classList.toggle("long", word.w.length > 9);
      fitWord(l.word);
      const next = seq[laneId](idx + 1);
      l.next.textContent = s.preview && !dim ? `next: ${next.w}` : "";
      if (!dim) deal(l.card);
    }

    function showMessage(l, kicker, big, small = "") {
      l.kicker.textContent = kicker;
      l.fill.hidden = true;
      l.land.hidden = true;
      l.word.textContent = big;
      l.word.classList.remove("long");
      fitWord(l.word);
      l.next.textContent = small;
    }

    // Refit the words when the window changes size or the fonts finish loading.
    let sideBoardEl = null;
    const refit = () => {
      Object.values(lanes).forEach((l) => fitWord(l.word));
      if (sideBoardEl) fitBoard(sideBoardEl, 12);
    };
    const watcher = new ResizeObserver(refit);
    Object.values(lanes).forEach((l) => watcher.observe(l.card));
    watcher.observe(sideWrap);
    document.fonts?.ready.then(refit);

    let raf = 0;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = (now - lastFrame) / 1000;
      lastFrame = now;
      const p = beat.position();

      // Round timer
      if (s.round) {
        if (p.playing && p.bar >= 0 && !round.done) round.elapsed += dt;
        const left = s.round - round.elapsed;
        timerEl.textContent = fmt(left);
        timerEl.classList.toggle("low", left <= 10);
        if (left <= 0 && !round.done) {
          round.done = true;
          beat.pause();
        }
      }

      if (round.done) {
        for (const id of Object.keys(lanes)) {
          show(id, "done", (l) => showMessage(l, "", "Time's up", "Press Go again for another round."));
          lanes[id].root.classList.remove("active", "waiting");
        }
        current = null;
        return;
      }

      // Before the first downbeat
      if (p.bar < 0 || (!p.playing && p.t === 0)) {
        const beatsLeft = Math.ceil(-p.bar * 4);
        for (const id of Object.keys(lanes)) {
          if (!p.playing && p.t === 0) {
            show(id, "ready", (l) => showMessage(l, "Ready?", "Press Start", `Words land on the 1. New word every ${s.every === 1 ? "bar" : s.every + " bars"}.`));
          } else {
            show(id, "intro" + Math.min(beatsLeft, 99), (l) => showMessage(l, "Get ready", beatsLeft <= 4 ? String(beatsLeft) : "...", "First word lands on the 1"));
          }
          lanes[id].root.classList.remove("active", "waiting");
        }
        current = null;
        return;
      }

      const barNum = Math.floor(p.bar);
      if (!s.battle) {
        const idx = Math.floor(barNum / s.every) + skip;
        const word = seq.a(idx);
        current = word;
        show("a", "w" + idx, (l) => showWord(l, word, idx, "a", false));
        lanes.a.root.classList.add("active");
      } else {
        const turnIdx = Math.floor(barNum / s.turn);
        const perTurn = Math.max(1, Math.floor(s.turn / s.every));
        const active = turnIdx % 2 === 0 ? "a" : "b";
        for (const id of ["a", "b"]) {
          const l = lanes[id];
          if (id === active) {
            const idx = Math.floor(turnIdx / 2) * perTurn + Math.floor((barNum % s.turn) / s.every) + skip;
            const word = seq[id](idx);
            current = word;
            show(id, "w" + idx, (ln) => showWord(ln, word, idx, id, false));
            l.root.classList.add("active");
            l.root.classList.remove("waiting");
          } else {
            const k = id === "a" ? Math.floor((turnIdx + 1) / 2) : Math.floor(turnIdx / 2);
            const idx = k * perTurn + skip;
            show(id, "n" + idx, (ln) => showWord(ln, seq[id](idx), idx, id, true));
            l.root.classList.remove("active");
            l.root.classList.add("waiting");
          }
        }
      }

      // Rhyme Board alongside follows the current word's family
      if (s.side && current && current.fam !== sideFam) {
        sideFam = current.fam;
        const groups = boardData(ctx.bank, ctx.seed, boardSettings(), [sideFam]);
        groups[0].label = current.w;
        sideBoardEl = boardElement(groups, { compact: true });
        sideWrap.replaceChildren(sideBoardEl);
        fitBoard(sideBoardEl, 12);
      }
    }
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      offBeat();
      watcher.disconnect();
    };
  },

  panel(ctx) {
    const s = flowSettings(ctx.bank);
    const set = (changes) => { state.set(changes); ctx.rerender(); };
    const rhymeInput = h("input", { type: "text", value: s.rhymeWord, placeholder: "Type a word, like light", spellcheck: "false" });
    const applyRhyme = () => {
      const word = rhymeInput.value.trim().toLowerCase();
      if (word && !familyOf(ctx.bank, word)) return toast(`"${word}" isn't in the word bank yet. Try another word.`);
      set({ rfam: word || null });
    };
    return h(
      "div",
      {},
      section(
        "Words",
        segmented("Difficulty", [["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"], ["mixed", "Mixed"]], s.diff,
          (v) => set({ diff: v === "easy" ? null : v, life: null })),
        h("p", { class: "hint" }, "Difficulty is how hard a word is to rhyme, not how fancy it is."),
        segmented("New word every", [[1, "1 bar"], [2, "2 bars"], [4, "4 bars"]], s.every, (v) => set({ every: v == 2 ? null : v })),
        multi("Syllables", [["1", "1"], ["2", "2"], ["3", "3"], ["4", "4+"]], s.syls, (v) => set({ syl: v.join(",") })),
        selectField("Theme pack", [["", "None"], ...ctx.bank.themes.map((t) => [t, t[0].toUpperCase() + t.slice(1)])], s.theme,
          (v) => set({ theme: v })),
        h(
          "div",
          { class: "field" },
          h("span", { class: "field-label" }, "Rhyme mode: all words from one rhyme family"),
          h("form", { class: "inline-form", onsubmit: (e) => { e.preventDefault(); applyRhyme(); } },
            rhymeInput,
            h("button", { class: "btn btn-quiet", type: "submit" }, "Use"),
            s.rhymeWord ? h("button", { class: "btn btn-quiet", type: "button", onclick: () => set({ rfam: null }) }, "Clear") : null)
        )
      ),
      section(
        "Options",
        toggle("Next-word preview", s.preview, (v) => set({ prev: v ? null : false }), "Small text under the word"),
        toggle("Rhyme chain", s.chain, (v) => set({ chain: v ? true : null }), "Each word rhymes with the last, switching every 4 words"),
        toggle("Lifeline", s.life, (v) => set({ life: v }), "A button that shows three rhymes"),
        toggle("Fill in the blank", s.fill, (v) => set({ fill: v ? true : null }), "A line to finish, plus a rhyme target"),
        toggle("Battle view", s.battle, (v) => set({ battle: v ? true : null }), "Two sides take turns, each with their own words"),
        s.battle ? segmented("Switch sides every", [[4, "4 bars"], [8, "8 bars"], [16, "16 bars"]], s.turn, (v) => set({ turn: v == 8 ? null : v })) : null,
        toggle("Rhyme Board alongside", s.side, (v) => set({ side: v ? true : null }), "Rhymes for the current word")
      ),
      section(
        "Round timer",
        segmented("Length", [[0, "Off"], [60, "1 min"], [120, "2 min"], [180, "3 min"], [300, "5 min"]], s.round, (v) => {
          round.elapsed = 0;
          round.done = false;
          set({ round: v == 0 ? null : v });
        })
      )
    );
  },
};
