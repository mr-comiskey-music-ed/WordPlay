// WordPlay: the start screen, switching modes, the settings panel, and themes.

import { state, getTheme, saveTheme } from "./state.js";
import { makeSeed } from "./rng.js";
import { loadBank } from "./words.js";
import * as beat from "./beat.js";
import { wordFlowMode } from "./wordflow.js";
import { lyricPromptMode } from "./lyricprompt.js";
import { rhymeBoardMode } from "./rhymeboard.js";
import { h, section, toast, copyText, bandOf } from "./ui.js";

const LINK_COPIED = "Link copied: everyone who opens it gets these words";

const MODES = { flow: wordFlowMode, prompt: lyricPromptMode, board: rhymeBoardMode };

const START_CARDS = [
  { id: "flow", name: "Word Flow", front: "Freestyle", back: "Words land on the beat. Rhyme, flow, and keep moving.", color: 0 },
  { id: "prompt", name: "Lyric Prompt", front: "Write", back: "A prompt and a constraint. Make choices fast.", color: 1 },
  { id: "board", name: "Rhyme Board", front: "Rhymes", back: "A whole wall of rhymes, big enough for the back row.", color: 2 },
];

const stage = document.getElementById("stage");
const panel = document.getElementById("panel");
const panelBody = document.getElementById("panel-body");
const modeTabs = [...document.querySelectorAll(".mode-tab")];
const panelBtn = document.getElementById("panel-btn");
const linkBtn = document.getElementById("link-btn");
const scrim = document.getElementById("scrim");
const fsBtn = document.getElementById("fs-btn");
const homeBtn = document.getElementById("home-btn");
const imgBtn = document.getElementById("img-btn");
const panelClose = document.getElementById("panel-close");

let bank = null;
let cleanup = null;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const ctx = {
  get bank() { return bank; },
  get seed() { return state.get("s"); },
  rerender: () => route(),
};

// ------------------------------------------------------------------ theme

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
}
applyTheme(getTheme());

// Dark or light: shown at the bottom of the settings panel
function themeSection() {
  const current = document.documentElement.dataset.theme;
  return section(
    "Theme",
    h("div", { class: "chips" },
      [["dark", "Dark"], ["light", "Light"]].map(([value, label]) =>
        h("button", {
          class: "chip",
          "aria-pressed": current === value ? "true" : "false",
          onclick: () => { saveTheme(value); applyTheme(value); fillPanel(); },
        }, label)))
  );
}

// Keyboard shortcuts: listed at the bottom of the settings panel, like CueCard's
function keysSection() {
  return section(
    "Keyboard",
    h("p", { class: "hint keys" },
      h("kbd", {}, "Space"), " play or pause the beat   ",
      h("kbd", {}, "←"), " ", h("kbd", {}, "→"), " back or ahead 5 seconds   ",
      h("kbd", {}, "F"), " full screen   ",
      h("kbd", {}, "Esc"), " close settings or the beat player   ",
      h("kbd", {}, "Tab"), " move between buttons")
  );
}

async function copyLink() {
  toast((await copyText(state.link())) ? LINK_COPIED : "Couldn't copy. Try again.");
}
linkBtn.addEventListener("click", copyLink);

// "Save as image" works in the modes that can draw a picture (Lyric Prompt and Rhyme Board)
imgBtn.addEventListener("click", () => {
  const mode = MODES[state.get("m")];
  if (mode && mode.saveImage) mode.saveImage(ctx);
});

// ------------------------------------------------------------------ full screen

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else if (document.documentElement.requestFullscreen) {
    document.documentElement.requestFullscreen().catch(() => toast("Full screen isn't available here"));
  }
}
fsBtn.addEventListener("click", toggleFullscreen);
document.addEventListener("fullscreenchange", () => {
  fsBtn.textContent = document.fullscreenElement ? "Exit full screen" : "Full screen";
});

// ------------------------------------------------------------------ settings panel

// Opening the panel moves keyboard focus into it (to Close), and closing it
// puts focus back on the settings button.
function openPanel(open) {
  const wasOpen = panel.classList.contains("open");
  panel.classList.toggle("open", open);
  scrim.hidden = !open;
  panel.setAttribute("aria-hidden", open ? "false" : "true");
  panelBtn.setAttribute("aria-expanded", open ? "true" : "false");
  if (open) {
    fillPanel();
    panelClose.focus();
  } else if (wasOpen && panel.contains(document.activeElement)) {
    panelBtn.focus();
  }
}
panelBtn.addEventListener("click", () => openPanel(!panel.classList.contains("open")));
panelClose.addEventListener("click", () => openPanel(false));
scrim.addEventListener("click", () => openPanel(false));

function fillPanel() {
  const mode = MODES[state.get("m")];
  const scrollTop = panelBody.scrollTop;
  if (!mode || !bank) {
    panelBody.replaceChildren(themeSection(), keysSection());
    return;
  }
  panelBody.replaceChildren(
    mode.panel(ctx),
    section(
      "Class link",
      h("p", { class: "hint" }, "Everyone who opens the class link gets the same words and prompts."),
      h("div", { class: "btn-row" },
        h("button", { class: "btn", onclick: copyLink }, "Share link"),
        h("button", { class: "btn btn-quiet", onclick: newWordsForEveryone }, "New words for everyone"))
    ),
    themeSection(),
    keysSection()
  );
  panelBody.scrollTop = scrollTop;
}

// New words and prompts for the whole class. The old link is kept in the
// browser's history, so Undo (or the Back button) brings it back.
function newWordsForEveryone() {
  state.set({ s: makeSeed(), n: null, bk: null, bsh: null }, { push: true });
  route();
  toast("New words: share the new link with the class", () => history.back());
}

// ------------------------------------------------------------------ opening a mode

// Lights up the tab for the mode you're in (or none on the start screen).
function markTab(id) {
  for (const tab of modeTabs) {
    const on = tab.dataset.mode === id;
    tab.classList.toggle("active", on);
    if (on) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  }
}

// Opens a mode. Its cards fly in from the card or tab you picked, flipping
// over from their paper back on the way (one card, or two or three if the
// mode has more).
const FLY_TIME = 600; // milliseconds for each card
const FLY_STAGGER = 90; // the next card starts this much later
let opening = false;

async function openMode(id, from) {
  if (opening) return;
  const go = () => {
    state.set({ m: id, s: state.get("s") || makeSeed() }, { push: true });
    return route();
  };
  if (reduceMotion || !from) return go();
  opening = true;
  markTab(id);
  const source = from.getBoundingClientRect();

  // On the start screen, the other two cards fade away first.
  const others = [...stage.querySelectorAll(".start-card, .start-hello")].filter((x) => x !== from);
  if (others.length) {
    await Promise.all(others.map((x) => x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: "forwards" }).finished));
  }

  await go();
  flyIn(source);
  opening = false;
}

// The cards on the new page, in reading order.
function modeCards() {
  return [...stage.querySelectorAll(".word-card, .prompt-card, .board-group")].filter((card) => {
    if (card.closest(".flow-side")) return false; // the small board beside Word Flow scrolls, so it stays put
    const r = card.getBoundingClientRect();
    return r.width > 0 && r.top < innerHeight; // skip hidden or off-screen cards
  });
}

function flyIn(source) {
  const sx = source.left + source.width / 2;
  const sy = source.top + source.height / 2;
  const cards = modeCards();
  // Let the cards fly outside the stage while they move.
  stage.style.overflow = "visible";
  setTimeout(() => { stage.style.overflow = ""; }, FLY_TIME + FLY_STAGGER * cards.length);
  cards.forEach((card, i) => {
    const r = card.getBoundingClientRect();
    // Start where the picked card (or tab) was, at its size, face down.
    const dx = sx - (r.left + r.width / 2);
    const dy = sy - (r.top + r.height / 2);
    const scaleX = source.width / r.width;
    const scaleY = source.height / r.height;
    const delay = i * FLY_STAGGER;
    card.classList.remove("deal");
    card.style.setProperty("--fly-time", FLY_TIME + "ms");
    card.style.setProperty("--fly-delay", delay + "ms");
    card.classList.add("fly-in"); // shows the paper back for the first half
    card.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${scaleX}, ${scaleY}) perspective(1200px) rotateY(180deg)` },
        { transform: "translate(0, 0) scale(1, 1) perspective(1200px) rotateY(0deg)" },
      ],
      { duration: FLY_TIME, delay, easing: "cubic-bezier(0.3, 0, 0.2, 1)", fill: "backwards" }
    ).finished.then(() => card.classList.remove("fly-in"));
  });
}

for (const tab of modeTabs) {
  tab.addEventListener("click", (e) => {
    e.preventDefault();
    if (state.get("m") === tab.dataset.mode) return; // already here
    openMode(tab.dataset.mode, tab);
  });
}

// ------------------------------------------------------------------ start screen

function renderStart() {
  markTab(null);
  document.title = "WordPlay";
  linkBtn.hidden = true;
  imgBtn.hidden = true;
  beat.showBeatBar(false);
  stage.replaceChildren(
    h(
      "div",
      { class: "start" },
      h("p", { class: "start-hello" }, "Pick a card to start."),
      h(
        "div",
        { class: "start-cards" },
        START_CARDS.map((c) =>
          h(
            "button",
            {
              class: "card start-card",
              "data-color": bandOf(c.color),
              onclick: (e) => openMode(c.id, e.currentTarget),
            },
            h("span", { class: "card-label" }, c.front),
            h("span", { class: "start-name" }, c.name),
            h("span", { class: "start-back" }, c.back)
          )
        )
      )
    )
  );
}

// ------------------------------------------------------------------ routing

async function route() {
  if (cleanup) { cleanup(); cleanup = null; }
  const mode = MODES[state.get("m")];
  if (!mode) return renderStart();

  if (!state.get("s")) state.set({ s: makeSeed() });
  if (!bank) {
    stage.replaceChildren(h("div", { class: "loading" }, "Loading words..."));
    try {
      bank = await loadBank();
    } catch {
      stage.replaceChildren(h("div", { class: "loading" }, "Couldn't load the word bank. Check the connection and refresh."));
      return;
    }
  }
  linkBtn.hidden = false;
  imgBtn.hidden = !mode.saveImage;
  markTab(mode.id);
  document.title = `WordPlay · ${mode.title}`;
  beat.showBeatBar(mode.usesBeat);
  cleanup = mode.render(stage, ctx) || null;
  if (panel.classList.contains("open")) fillPanel();
}

homeBtn.addEventListener("click", (e) => {
  e.preventDefault();
  state.set({ m: null }, { push: true });
  route();
});

window.addEventListener("popstate", () => {
  state.reload();
  beat.refresh();
  route();
});

// After a mouse click, a button lets go of keyboard focus, so Space and F
// keep working as shortcuts. (Buttons in the settings panel keep focus.)
document.addEventListener("click", (e) => {
  const button = e.target.closest("button");
  if (e.detail > 0 && button && !panel.contains(button)) button.blur();
});

// Keep Tab inside the settings panel while it's open
function trapTab(e) {
  const items = [...panel.querySelectorAll("button, input, select, textarea")].filter((el) => el.offsetParent !== null);
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

// Keyboard: Space plays or pauses the beat, the arrows skip 5 seconds back or ahead,
// F is full screen, and Escape closes the beat player or the settings panel.
document.addEventListener("keydown", (e) => {
  if (e.key === "Tab" && panel.classList.contains("open")) return trapTab(e);
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "Escape") {
    if (beat.isBeatBarOpen()) return beat.openBeatBar(false);
    return openPanel(false);
  }
  if (panel.classList.contains("open")) return;
  // Typing in a text box never triggers a shortcut
  const t = e.target;
  if (t.tagName === "TEXTAREA" || t.tagName === "SELECT" || (t.tagName === "INPUT" && !["checkbox", "radio", "button"].includes(t.type))) return;
  // Space and Enter on a focused button press that button, as usual
  if ((e.key === " " || e.key === "Enter") && t.closest("button, a")) return;
  if (e.key === " " && !document.getElementById("beatbar").hidden) {
    e.preventDefault();
    beat.toggle();
  } else if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && !document.getElementById("beatbar").hidden) {
    e.preventDefault();
    beat.seekBy(e.key === "ArrowLeft" ? -5 : 5);
  } else if (e.key.toLowerCase() === "f") {
    toggleFullscreen();
  }
});

beat.setupBeatBar(document.getElementById("beatbar"), document.getElementById("beat-btn"));
route();
