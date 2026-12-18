// Lyric Prompt: a prompt card for written verses, with an optional timer and beat.
// Students write somewhere else (notebook, doc, Soundtrap).

import { state } from "./state.js";
import { rng, pick } from "./rng.js";
import { CATEGORIES, TYPES, TYPE_BY_ID, CAT_BY_ID } from "./prompt-types.js";
import { SPREAD_OUT } from "./prompts-content.js";
import { flowSettings } from "./wordflow.js";
import { sideBoard, boardPanel } from "./rhymeboard.js";
import { savePromptImage } from "./image.js";
import * as beat from "./beat.js";
import { h, section, segmented, toggle, selectField, toast, copyText, deal, bandOf } from "./ui.js";

function promptSettings() {
  return {
    type: state.get("type", "any"), // "any", a category id ("cat:story"), or a type id
    bars: Number(state.get("bars", "8")),
    n: state.num("n", 0), // which prompt in the seeded list we're on
    timer: state.num("timer", 0),
    board: state.bool("board", false),
    beat: state.bool("pbeat", false),
    own: state.get("own", "").split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 16),
  };
}

// Which prompt type a setting picks ("any", a category, or one type)
function pickType(r, setting) {
  let choices = TYPES;
  if (setting.startsWith("cat:")) choices = TYPES.filter((t) => t.cat === setting.slice(4));
  else if (TYPE_BY_ID[setting]) choices = [TYPE_BY_ID[setting]];
  return pick(r, choices);
}

// Draws prompt number n. "attempt" is 0 the first time; a higher number gives a
// different draw (used to skip a prompt that's too much like the last ones).
function drawPrompt(ctx, s, n, attempt) {
  const r = attempt ? rng(ctx.seed, "prompt", n, s.type, attempt) : rng(ctx.seed, "prompt", n, s.type);
  const type = pickType(r, s.type);
  const card = type.make({
    r, b: ctx.bank, bars: s.bars, seed: ctx.seed, own: s.own, flow: flowSettings(ctx.bank),
  });
  return { type, card };
}

// Which "spread out" themes a prompt is about (see SPREAD_OUT in prompts-content.js)
function themesOf(card) {
  const text = JSON.stringify(card).toLowerCase();
  return SPREAD_OUT.filter((t) => t.words.test(text)).map((t) => t.name);
}

// Builds the current prompt card. If the last two prompts were about the same
// theme (like sports), it draws again so the same theme doesn't come up back to
// back. Everything is still seeded, so the whole class sees the same prompts.
export function currentPrompt(ctx) {
  const s = promptSettings();
  const recent = new Set();
  for (let back = 1; back <= 2 && s.n - back >= 0; back++) {
    themesOf(drawPrompt(ctx, s, s.n - back, 0).card).forEach((t) => recent.add(t));
  }
  let drawn = drawPrompt(ctx, s, s.n, 0);
  for (let attempt = 1; attempt <= 10 && themesOf(drawn.card).some((t) => recent.has(t)); attempt++) {
    drawn = drawPrompt(ctx, s, s.n, attempt);
  }
  const { type, card } = drawn;
  const cat = CAT_BY_ID[type.cat];
  return {
    ...card,
    typeId: type.id,
    kicker: `${cat.name}: ${type.name}`,
    color: cat.color,
    foot: `${s.bars} bars`,
  };
}

// One list of prompt items (lines, words, checkboxes...)
function itemList(items, layout) {
  return h(
    "ol",
    { class: `prompt-items layout-${layout || "lines"}${items.length > 8 ? " two-col" : ""}` },
    items.map((it) =>
      h(
        "li",
        { class: it.blank ? "blank" : it.check ? "check" : "" },
        it.mark ? h("span", { class: "mark" }, it.mark) : null,
        // A blank line is a shaded space to write in, not a ruled line
        h("span", { class: "text" }, it.blank ? "your line" : it.text)
      )
    )
  );
}

// Word lists can come in groups (like Nouns and Verbs), each with a small label above it
function groupList(groups) {
  return groups.map((g) =>
    h("div", { class: "prompt-group" },
      g.label ? h("p", { class: "group-label" }, g.label) : null,
      itemList(g.items, "chips"))
  );
}

function cardElement(card) {
  const items = card.items || [];
  return h(
    "article",
    { class: "card prompt-card deal", "data-color": bandOf(card.color) },
    h("div", { class: "card-label" }, card.kicker),
    // Everything under the band sits in one box that the app sizes to fit the card
    h("div", { class: "prompt-content" },
    h("h2", { class: "prompt-title" }, card.title),
    card.big ? h("p", { class: "prompt-big" + (card.big.length > 40 ? " smaller" : "") }, card.big) : null,
    card.groups ? groupList(card.groups) : null,
    items.length ? itemList(items, card.layout) : null,
    card.tip ? h("p", { class: "prompt-tip" }, card.tip) : null),
    h("div", { class: "prompt-foot" }, h("span", { class: "prompt-length" }, card.foot))
  );
}

// Makes the prompt as big as it can be while everything still fits on the
// card without scrolling (like the Rhyme Board's fitBoard). On a phone the
// page scrolls instead.
const MIN_FIT = 0.55;
const MAX_FIT = 1.6;

function fitPrompt(cardEl) {
  const content = cardEl.querySelector(".prompt-content");
  if (window.innerWidth <= 700) {
    cardEl.style.removeProperty("--fit");
    return;
  }
  const fits = () => content.scrollHeight <= content.clientHeight + 1 && content.scrollWidth <= content.clientWidth + 1;
  // Try sizes halfway between "too big" and "fits" until they're close.
  let low = MIN_FIT;
  let high = MAX_FIT;
  while (high - low > 0.02) {
    const mid = (low + high) / 2;
    cardEl.style.setProperty("--fit", mid.toFixed(3));
    if (fits()) low = mid;
    else high = mid;
  }
  cardEl.style.setProperty("--fit", low.toFixed(3));
}

// Plain text version for "Copy prompt"
function cardText(card) {
  const lines = [card.kicker, "", card.title];
  if (card.big) lines.push("", card.big);
  for (const g of card.groups || []) {
    lines.push("", g.label ? `${g.label}: ${g.items.map((it) => it.text).join(", ")}` : g.items.map((it) => it.text).join(", "));
  }
  if (card.items && card.items.length) {
    lines.push("");
    for (const it of card.items) {
      const text = it.blank ? "________________" : it.text;
      lines.push(it.mark ? `${it.mark}: ${text}` : it.check ? `[ ] ${text}` : text);
    }
  }
  if (card.tip) lines.push("", card.tip);
  lines.push("", `Length: ${card.foot}`);
  return lines.join("\n");
}

// Earlier prompts, for the Back button (in the page's memory only)
const earlier = [];

// Countdown timer for writing time
const timer = { left: 0, running: false, last: 0 };

export const lyricPromptMode = {
  id: "prompt",
  title: "Lyric Prompt",
  get usesBeat() {
    return promptSettings().beat;
  },

  render(stage, ctx) {
    const s = promptSettings();
    const card = currentPrompt(ctx);
    if (!timer.running && timer.left === 0) timer.left = s.timer;

    const timerText = h("span", { class: "round-timer" });
    const timerBtn = h("button", { class: "btn btn-quiet" });
    const timerBox = h("div", { class: "prompt-timer", hidden: !s.timer }, timerText, timerBtn,
      h("button", { class: "btn btn-quiet", onclick: () => { timer.left = s.timer; timer.running = false; } }, "Reset"));

    // New prompt: "Random" picks any type; "Same type" keeps this prompt's type.
    // Back returns to the prompts from before (kept in the page's memory only).
    const next = (type) => {
      earlier.push({ type: s.type, n: s.n });
      state.set({ type: type === "any" ? null : type, n: s.n + 1 });
      timer.left = s.timer;
      timer.running = false;
      ctx.rerender();
    };
    const back = () => {
      const last = earlier.pop();
      state.set({ type: last.type === "any" ? null : last.type, n: last.n || null });
      ctx.rerender();
    };
    const actions = h(
      "div",
      { class: "prompt-actions" },
      h("button", { class: "btn btn-play btn-big", onclick: () => next("any") }, "New prompt: random"),
      h("button", { class: "btn", onclick: () => next(card.typeId) }, "New prompt: same type"),
      earlier.length ? h("button", { class: "btn btn-quiet", onclick: back }, "Back") : null,
      h("button", { class: "btn", onclick: async () => toast((await copyText(cardText(card))) ? "Prompt copied: paste it into Classroom or a doc" : "Couldn't copy. Try again.") }, "Copy prompt"),
      h("button", { class: "btn btn-quiet", "aria-pressed": s.board ? "true" : "false", onclick: () => { state.set({ board: s.board ? null : true }); ctx.rerender(); } },
        s.board ? "Hide Rhyme Board" : "Rhyme Board"),
      timerBox
    );

    const cardEl = cardElement(card);
    const side = s.board ? sideBoard(ctx) : null;
    const body = h(
      "div",
      { class: "prompt-body" + (s.board ? " with-side" : "") },
      h("div", { class: "prompt-main" }, cardEl),
      side ? h("aside", { class: "prompt-side" }, side) : null
    );
    stage.replaceChildren(h("div", { class: "prompt-mode" }, body, actions));

    // Size the prompt (and the board beside it) to fill their cards, and again
    // when the window changes size
    const refit = () => {
      fitPrompt(cardEl);
      if (side) side.refit();
    };
    refit();
    document.fonts?.ready.then(refit);
    const watcher = new ResizeObserver(refit);
    watcher.observe(stage);

    let raf = 0;
    timer.last = performance.now();
    const fmt = (sec) => `${Math.floor(Math.ceil(sec) / 60)}:${String(Math.ceil(sec) % 60).padStart(2, "0")}`;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (timer.running) {
        timer.left = Math.max(0, timer.left - (now - timer.last) / 1000);
        if (timer.left === 0) {
          timer.running = false;
          toast("Time's up");
          if (beat.isPlaying()) beat.pause();
        }
      }
      timer.last = now;
      timerText.textContent = timer.left > 0 ? fmt(timer.left) : "Time's up";
      timerText.classList.toggle("low", timer.left <= 10);
      const label = timer.running ? "Pause" : timer.left < s.timer && timer.left > 0 ? "Resume" : "Start timer";
      if (timerBtn.textContent !== label) timerBtn.textContent = label;
    }
    timerBtn.addEventListener("click", () => {
      if (timer.left === 0) timer.left = s.timer;
      timer.running = !timer.running;
    });
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      watcher.disconnect();
    };
  },

  saveImage(ctx) {
    return savePromptImage(currentPrompt(ctx));
  },

  panel(ctx) {
    const s = promptSettings();
    const set = (changes) => { state.set(changes); ctx.rerender(); };
    // Prompt types, grouped by category in the menu
    const typeOptions = [["any", "Any type (random)"]];
    for (const c of CATEGORIES) {
      typeOptions.push({
        group: c.name,
        options: [[`cat:${c.id}`, `Any ${c.name.toLowerCase()}`], ...TYPES.filter((x) => x.cat === c.id).map((t) => [t.id, t.name])],
      });
    }
    const own = h("textarea", { rows: 5, placeholder: "One line per row. These are used for \"Every other line\" prompts." });
    own.value = s.own.join("\n");
    return h(
      "div",
      {},
      section(
        "Prompt",
        selectField("Prompt type", typeOptions, s.type, (v) => set({ type: v === "any" ? null : v, n: null })),
        segmented("Length", [[8, "8 bars"], [12, "12 bars"], [16, "16 bars"]], s.bars, (v) => set({ bars: v == 8 ? null : v })),
        segmented("Writing timer", [[0, "Off"], [120, "2 min"], [300, "5 min"], [600, "10 min"], [900, "15 min"]], s.timer, (v) => {
          timer.left = Number(v);
          timer.running = false;
          set({ timer: v == 0 ? null : v });
        }),
        toggle("Play a beat while writing", s.beat, (v) => set({ pbeat: v ? true : null }), "Adds a Beat link at the bottom that opens the beat player"),
        toggle("Rhyme Board alongside", s.board, (v) => set({ board: v ? true : null }))
      ),
      section(
        "Your own lines",
        h("p", { class: "hint" }, "For \"Every other line\": paste original lines (not real song lyrics). They're saved in the class link."),
        own,
        h("button", { class: "btn btn-quiet", onclick: () => set({ own: own.value.trim() ? own.value.trim().slice(0, 1200) : null, type: "everyother", n: null }) }, "Use these lines")
      ),
      s.board ? boardPanel(ctx, "Rhyme Board alongside") : null
    );
  },
};
