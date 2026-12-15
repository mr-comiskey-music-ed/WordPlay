// Lyric Prompt: a prompt card for written verses, with an optional timer and beat.
// Students write somewhere else (notebook, doc, Soundtrap).

import { state } from "./state.js";
import { rng, pick } from "./rng.js";
import { CATEGORIES, TYPES, TYPE_BY_ID, CAT_BY_ID } from "./prompt-types.js";
import { flowSettings } from "./wordflow.js";
import { sideBoard, boardPanel } from "./rhymeboard.js";
import { savePromptImage } from "./image.js";
import * as beat from "./beat.js";
import { h, section, segmented, toggle, selectField, toast, copyText, deal } from "./ui.js";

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

// Builds the current prompt card.
export function currentPrompt(ctx) {
  const s = promptSettings();
  const r = rng(ctx.seed, "prompt", s.n, s.type);
  let choices = TYPES;
  if (s.type.startsWith("cat:")) choices = TYPES.filter((t) => t.cat === s.type.slice(4));
  else if (TYPE_BY_ID[s.type]) choices = [TYPE_BY_ID[s.type]];
  const type = pick(r, choices);
  const cat = CAT_BY_ID[type.cat];
  const card = type.make({
    r, b: ctx.bank, bars: s.bars, seed: ctx.seed, own: s.own, flow: flowSettings(ctx.bank),
  });
  return {
    ...card,
    kicker: `${cat.name}: ${type.name}`,
    color: cat.color,
    foot: `${s.bars} bars`,
  };
}

function cardElement(card) {
  const items = card.items || [];
  return h(
    "article",
    { class: `card prompt-card c${card.color} deal` },
    h("div", { class: "card-label" }, card.kicker),
    h("h2", { class: "prompt-title" }, card.title),
    card.big ? h("p", { class: "prompt-big" + (card.big.length > 40 ? " smaller" : "") }, card.big) : null,
    items.length
      ? h(
          "ol",
          { class: `prompt-items layout-${card.layout || "lines"}${items.length > 8 ? " two-col" : ""}` },
          items.map((it) =>
            h(
              "li",
              { class: it.blank ? "blank" : it.check ? "check" : "" },
              it.mark ? h("span", { class: "mark" }, it.mark) : null,
              h("span", { class: "text" }, it.blank ? "" : it.text)
            )
          )
        )
      : null,
    card.tip ? h("p", { class: "prompt-tip" }, card.tip) : null,
    h("div", { class: "prompt-foot" }, h("span", { class: "chip" }, card.foot))
  );
}

// Plain text version for "Copy prompt"
function cardText(card) {
  const lines = [card.kicker, "", card.title];
  if (card.big) lines.push("", card.big);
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

    const actions = h(
      "div",
      { class: "prompt-actions" },
      h("button", { class: "btn btn-play btn-big", onclick: () => { state.set({ n: s.n + 1 }); timer.left = s.timer; timer.running = false; ctx.rerender(); } }, "New prompt"),
      s.n > 0 ? h("button", { class: "btn btn-quiet", onclick: () => { state.set({ n: s.n - 1 || null }); ctx.rerender(); } }, "Back") : null,
      h("button", { class: "btn", onclick: async () => toast((await copyText(cardText(card))) ? "Prompt copied. Paste it into Classroom or a doc." : "Couldn't copy. Try again.") }, "Copy prompt"),
      h("button", { class: "btn", onclick: () => savePromptImage(card) }, "Save image"),
      h("button", { class: "btn btn-quiet", "aria-pressed": s.board ? "true" : "false", onclick: () => { state.set({ board: s.board ? null : true }); ctx.rerender(); } },
        s.board ? "Hide Rhyme Board" : "Rhyme Board"),
      timerBox
    );

    const body = h(
      "div",
      { class: "prompt-body" + (s.board ? " with-side" : "") },
      h("div", { class: "prompt-main" }, cardElement(card)),
      s.board ? h("aside", { class: "prompt-side" }, sideBoard(ctx)) : null
    );
    stage.replaceChildren(h("div", { class: "prompt-mode" }, body, actions));

    let raf = 0;
    timer.last = performance.now();
    const fmt = (sec) => `${Math.floor(Math.ceil(sec) / 60)}:${String(Math.ceil(sec) % 60).padStart(2, "0")}`;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (timer.running) {
        timer.left = Math.max(0, timer.left - (now - timer.last) / 1000);
        if (timer.left === 0) {
          timer.running = false;
          toast("Time! Pens down.");
          if (beat.isPlaying()) beat.pause();
        }
      }
      timer.last = now;
      timerText.textContent = timer.left > 0 ? fmt(timer.left) : "Time!";
      timerText.classList.toggle("low", timer.left <= 10);
      const label = timer.running ? "Pause" : timer.left < s.timer && timer.left > 0 ? "Resume" : "Start timer";
      if (timerBtn.textContent !== label) timerBtn.textContent = label;
    }
    timerBtn.addEventListener("click", () => {
      if (timer.left === 0) timer.left = s.timer;
      timer.running = !timer.running;
    });
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  },

  panel(ctx) {
    const s = promptSettings();
    const set = (changes) => { state.set(changes); ctx.rerender(); };
    const typeOptions = [["any", "Any type (random)"]];
    for (const c of CATEGORIES) {
      typeOptions.push([`cat:${c.id}`, `Any ${c.name.toLowerCase()}`]);
      for (const t of TYPES.filter((x) => x.cat === c.id)) typeOptions.push([t.id, `   ${c.name}: ${t.name}`]);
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
        toggle("Play a beat while writing", s.beat, (v) => set({ pbeat: v ? true : null }), "Shows the beat player at the bottom"),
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
