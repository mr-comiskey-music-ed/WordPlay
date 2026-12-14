// WordPlay: the start screen, switching modes, the settings panel, and themes.

import { state, getTheme, saveTheme } from "./state.js";
import { makeSeed } from "./rng.js";
import { loadBank } from "./words.js";
import * as beat from "./beat.js";
import { wordFlowMode } from "./wordflow.js";
import { lyricPromptMode } from "./lyricprompt.js";
import { rhymeBoardMode } from "./rhymeboard.js";
import { h, section, toast, copyText } from "./ui.js";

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
const themeBtn = document.getElementById("theme-btn");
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
  themeBtn.textContent = theme === "dark" ? "Whiteboard" : "Chalkboard";
  themeBtn.setAttribute("aria-label", `Switch to ${theme === "dark" ? "light" : "dark"} theme`);
}
themeBtn.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  saveTheme(next);
  applyTheme(next);
});
applyTheme(getTheme());

// ------------------------------------------------------------------ full screen

fsBtn.addEventListener("click", () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.();
});
document.addEventListener("fullscreenchange", () => {
  fsBtn.textContent = document.fullscreenElement ? "Exit full screen" : "Full screen";
});

// ------------------------------------------------------------------ settings panel

function openPanel(open) {
  panel.classList.toggle("open", open);
  panel.setAttribute("aria-hidden", open ? "false" : "true");
  panelBtn.setAttribute("aria-expanded", open ? "true" : "false");
  if (open) fillPanel();
}
panelBtn.addEventListener("click", () => openPanel(!panel.classList.contains("open")));
document.getElementById("panel-close").addEventListener("click", () => openPanel(false));

function fillPanel() {
  const mode = MODES[state.get("m")];
  if (!mode || !bank) return;
  const scrollTop = panelBody.scrollTop;
  panelBody.replaceChildren(
    mode.panel(ctx),
    section(
      "Class link",
      h("p", { class: "hint" }, "Everyone who opens this link gets the same words and prompts. ",
        "Class code: ", h("strong", {}, ctx.seed)),
      h("div", { class: "btn-row" },
        h("button", { class: "btn", onclick: async () => toast((await copyText(state.link())) ? "Class link copied." : "Couldn't copy.") }, "Copy class link"),
        h("button", { class: "btn btn-quiet", onclick: () => { state.set({ s: makeSeed(), n: null, bk: null, bsh: null }); route(); } }, "New words for everyone"))
    )
  );
  panelBody.scrollTop = scrollTop;
}

// ------------------------------------------------------------------ start screen

function renderStart() {
  modeTitle.textContent = "";
  panelBtn.hidden = true;
  openPanel(false);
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
              class: `start-card c${c.color}`,
              onclick: (e) => {
                const card = e.currentTarget;
                const go = () => {
                  state.set({ m: c.id, s: state.get("s") || makeSeed() }, { push: true });
                  route();
                };
                if (reduceMotion) return go();
                card.classList.add("flipped");
                setTimeout(go, 380);
              },
            },
            h(
              "span",
              { class: "flip" },
              h("span", { class: "face front" }, h("span", { class: "card-kicker" }, c.front), h("span", { class: "start-name" }, c.name)),
              h("span", { class: "face back" }, h("span", { class: "start-back" }, c.back))
            )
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
  panelBtn.hidden = false;
  modeTitle.textContent = mode.title;
  document.title = `${mode.title} | WordPlay`;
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

// Keyboard: Space plays or pauses the beat, Escape closes the panel.
document.addEventListener("keydown", (e) => {
  const tag = e.target.tagName;
  if (["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(tag)) return;
  if (e.key === " " && !document.getElementById("beatbar").hidden) {
    e.preventDefault();
    beat.toggle();
  } else if (e.key === "Escape") {
    openPanel(false);
  }
});

beat.setupBeatBar(document.getElementById("beatbar"));
route();
