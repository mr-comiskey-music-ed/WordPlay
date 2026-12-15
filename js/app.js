// WordPlay: the start screen, switching modes, the settings panel, and themes.

import { state, getTheme, saveTheme } from "./state.js";
import { makeSeed } from "./rng.js";
import { loadBank } from "./words.js";
import * as beat from "./beat.js";
import { wordFlowMode } from "./wordflow.js";
import { lyricPromptMode } from "./lyricprompt.js";
import { rhymeBoardMode } from "./rhymeboard.js";
import { h, section, toast, copyText } from "./ui.js";

const LINK_COPIED = "Link copied: everyone who opens it gets these words";

const MODES = { flow: wordFlowMode, prompt: lyricPromptMode, board: rhymeBoardMode };

const START_CARDS = [
  { id: "flow", name: "Word Flow", front: "Freestyle", back: "Words land on the beat. Rhyme, flow, and keep moving.", color: 0 },
  { id: "prompt", name: "Lyric Prompt", front: "Write", back: "A prompt, a constraint, and a timer. Make choices fast.", color: 1 },
  { id: "board", name: "Rhyme Board", front: "Rhymes", back: "A whole wall of rhymes, big enough for the back row.", color: 2 },
];

const stage = document.getElementById("stage");
const panel = document.getElementById("panel");
const panelBody = document.getElementById("panel-body");
const modeTitle = document.getElementById("mode-title");
const panelBtn = document.getElementById("panel-btn");
const linkBtn = document.getElementById("link-btn");
const scrim = document.getElementById("scrim");
const fsBtn = document.getElementById("fs-btn");
const homeBtn = document.getElementById("home-btn");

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
    h("div", { class: "seg" },
      [["dark", "Dark"], ["light", "Light"]].map(([value, label]) =>
        h("button", {
          class: "seg-btn" + (current === value ? " on" : ""),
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
      h("kbd", {}, "F"), " full screen   ",
      h("kbd", {}, "Esc"), " close settings")
  );
}

linkBtn.addEventListener("click", async () => {
  toast((await copyText(state.link())) ? LINK_COPIED : "Couldn't copy. Try again.");
});

// ------------------------------------------------------------------ full screen

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else if (document.documentElement.requestFullscreen) {
    document.documentElement.requestFullscreen().catch(() => toast("Full screen isn't available here."));
  }
}
fsBtn.addEventListener("click", toggleFullscreen);
document.addEventListener("fullscreenchange", () => {
  fsBtn.textContent = document.fullscreenElement ? "Exit full screen" : "Full screen";
});

// ------------------------------------------------------------------ settings panel

function openPanel(open) {
  panel.classList.toggle("open", open);
  scrim.hidden = !open;
  panel.setAttribute("aria-hidden", open ? "false" : "true");
  panelBtn.setAttribute("aria-expanded", open ? "true" : "false");
  if (open) fillPanel();
}
panelBtn.addEventListener("click", () => openPanel(!panel.classList.contains("open")));
document.getElementById("panel-close").addEventListener("click", () => openPanel(false));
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
      h("p", { class: "hint" }, "Everyone who opens this link gets the same words and prompts. ",
        "Class code: ", h("strong", {}, ctx.seed)),
      h("div", { class: "btn-row" },
        h("button", { class: "btn", onclick: async () => toast((await copyText(state.link())) ? LINK_COPIED : "Couldn't copy. Try again.") }, "Copy class link"),
        h("button", { class: "btn btn-quiet", onclick: () => { state.set({ s: makeSeed(), n: null, bk: null, bsh: null }); route(); } }, "New words for everyone"))
    ),
    themeSection(),
    keysSection()
  );
  panelBody.scrollTop = scrollTop;
}

// ------------------------------------------------------------------ start screen

function renderStart() {
  modeTitle.textContent = "";
  linkBtn.hidden = true;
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
              class: `card start-card c${c.color}`,
              onclick: (e) => {
                const card = e.currentTarget;
                const go = () => {
                  state.set({ m: c.id, s: state.get("s") || makeSeed() }, { push: true });
                  route();
                };
                if (reduceMotion) return go();
                card.classList.add("flipped");
                setTimeout(go, 400);
              },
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
  modeTitle.textContent = mode.title;
  document.title = `WordPlay · ${mode.title}`;
  beat.showBeatBar(mode.usesBeat);
  cleanup = mode.render(stage, ctx) || null;
  if (panel.classList.contains("open")) fillPanel();
}

homeBtn.addEventListener("click", (e) => {
  e.preventDefault();
  state.set({ m: null }, { push: true });
  document.title = "WordPlay";
  route();
});

window.addEventListener("popstate", () => {
  state.reload();
  beat.refresh();
  route();
});

// Keyboard: Space plays or pauses the beat, F is full screen, and Escape closes the panel.
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "Escape") return openPanel(false);
  const tag = e.target.tagName;
  if (["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(tag)) return;
  if (e.key === " " && !document.getElementById("beatbar").hidden) {
    e.preventDefault();
    beat.toggle();
  } else if (e.key.toLowerCase() === "f") {
    toggleFullscreen();
  }
});

beat.setupBeatBar(document.getElementById("beatbar"));
route();
