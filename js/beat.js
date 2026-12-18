// The beat player, shared by Word Flow and Lyric Prompt.
//
// It plays a YouTube beat (built-in or pasted), a click track, or a silent
// clock, and tells the rest of the app where we are: which bar and which beat.
// Word Flow uses that to drop each new word exactly on the 1.

import { state } from "./state.js";
import { BEATS } from "./beats-list.js";
import { bpmFromTitle, askForTabAudio, listenForBpm } from "./tempo.js";

const listeners = new Set();
let bar = null; // the beat player, which opens above the bottom links
let beatBtn = null; // the "Beat" link that opens it
let el = {}; // its parts

// YouTube
let ytApi = null;
let player = null;
let playerReady = false;
let playWhenReady = false;
let loadedId = "";
let lastReported = 0;
let lastReportedAt = 0;

// Click track / silent clock
let clockStart = 0; // performance.now() when play was pressed
let clockAccum = 0; // seconds counted before the last pause
let audio = null;
let lastClickBeat = -1;

let playing = false;
let taps = [];
let titleCheckedFor = ""; // the video whose title we already searched for a BPM
let listening = null; // set while the Listen button is listening

// ------------------------------------------------------------------ settings

function choice() {
  return state.get("beat", "0"); // "0", "1"... = built-in, "yt" = pasted link, "click", "silent"
}
function listBeat() {
  const c = choice();
  return /^\d+$/.test(c) ? BEATS[Number(c)] || BEATS[0] : null;
}
function videoId() {
  const c = choice();
  if (c === "yt") return state.get("yt", "");
  const b = listBeat();
  return b ? b.youtube : "";
}
function isClock() {
  return choice() === "click" || choice() === "silent";
}

export function bpm() {
  // A built-in beat with no BPM listed starts at 90 until someone sets it
  const fallback = (listBeat() && listBeat().bpm) || 90;
  return Math.min(200, Math.max(50, state.num("bpm", fallback)));
}
export function barSeconds() {
  return (4 * 60) / bpm();
}
function offset() {
  // Click track and silent clock get a one-bar count-in.
  if (isClock()) return barSeconds();
  const fallback = listBeat() ? listBeat().offset : 0;
  return state.num("off", fallback);
}

// Pull the video ID out of any kind of YouTube link.
export function parseYouTube(text) {
  const t = String(text || "").trim();
  if (/^[\w-]{11}$/.test(t)) return t;
  const m = t.match(/(?:youtu\.be\/|v=|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/);
  return m ? m[1] : "";
}

// ------------------------------------------------------------------ time

// Seconds into the beat right now.
export function time() {
  if (isClock()) {
    return clockAccum + (playing ? (performance.now() - clockStart) / 1000 : 0);
  }
  if (!player || !playerReady) return 0;
  const reported = player.getCurrentTime() || 0;
  const now = performance.now();
  // YouTube only updates its clock every so often; fill in between updates.
  if (reported !== lastReported) {
    lastReported = reported;
    lastReportedAt = now;
  }
  return playing ? lastReported + (now - lastReportedAt) / 1000 : lastReported;
}

// Where are we? bar counts from 0 at the first downbeat (negative = intro).
export function position() {
  const t = time();
  const sinceOne = t - offset();
  const beatLen = 60 / bpm();
  return {
    t,
    bar: sinceOne / barSeconds(),
    beat: ((Math.floor(sinceOne / beatLen) % 4) + 4) % 4,
    playing,
  };
}

export function isPlaying() {
  return playing;
}

export function onChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function notify(what) {
  for (const fn of listeners) fn(what);
}

// ------------------------------------------------------------------ controls

export function play() {
  if (playing) return;
  if (isClock()) {
    clockStart = performance.now();
    playing = true;
    ensureAudio();
  } else if (playerReady) {
    player.playVideo(); // "playing" turns true when YouTube says so
    return;
  } else {
    playWhenReady = true;
    loadVideo();
    return;
  }
  updatePlayButton();
  notify("play");
}

export function pause() {
  playWhenReady = false;
  if (isClock()) {
    if (playing) clockAccum += (performance.now() - clockStart) / 1000;
    playing = false;
  } else if (player && playerReady) {
    player.pauseVideo();
    playing = false;
  }
  updatePlayButton();
  notify("pause");
}

export function toggle() {
  if (playing) pause();
  else play();
}

export function restart() {
  clockAccum = 0;
  clockStart = performance.now();
  lastClickBeat = -1;
  if (!isClock() && player && playerReady) {
    player.seekTo(0, true);
    lastReported = 0;
    lastReportedAt = performance.now();
  }
  notify("restart");
}

// Skip back or ahead in the beat (the left and right arrow keys: 5 seconds).
export function seekBy(seconds) {
  const target = Math.max(0, time() + seconds);
  if (isClock()) {
    clockAccum += target - time();
  } else if (player && playerReady) {
    player.seekTo(target, true);
    lastReported = target;
    lastReportedAt = performance.now();
  } else {
    return;
  }
  lastClickBeat = -1;
  notify("seek");
}

function tapTempo() {
  const now = performance.now();
  if (taps.length && now - taps[taps.length - 1] > 2000) taps = [];
  taps.push(now);
  if (taps.length > 8) taps.shift();
  if (taps.length >= 3) {
    const gaps = [];
    for (let i = 1; i < taps.length; i++) gaps.push(taps[i] - taps[i - 1]);
    const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    const newBpm = Math.round(60000 / avg);
    if (newBpm >= 50 && newBpm <= 200) {
      state.set({ bpm: newBpm });
      el.bpm.value = newBpm;
      notify("tempo");
    }
  }
  el.tap.textContent = taps.length < 3 ? `Tap ${3 - taps.length} more` : "Tap tempo";
  clearTimeout(tapTempo.timer);
  tapTempo.timer = setTimeout(() => (el.tap.textContent = "Tap tempo"), 2200);
}

function tapOne() {
  if (isClock()) return; // the click track always starts on the 1
  const t = time();
  const off = Math.round((t % barSeconds()) * 1000) / 1000;
  state.set({ off });
  flash(el.one);
  notify("tempo");
}

function flash(button) {
  button.classList.add("flash");
  setTimeout(() => button.classList.remove("flash"), 200);
}

// A short note next to the BPM box ("Found 140 BPM in the title...").
function hint(text) {
  if (el.hint) el.hint.textContent = text;
}

function setBpm(n) {
  state.set({ bpm: n });
  el.bpm.value = bpm();
  notify("tempo");
}

// ------------------------------------------------------------------ finding the BPM

// 1. When a pasted video loads, look for "140 BPM" in its title.
function checkTitleForBpm(data) {
  if (choice() !== "yt" || !data.title) return;
  if (data.video_id && data.video_id !== loadedId) return;
  if (titleCheckedFor === loadedId) return;
  titleCheckedFor = loadedId;
  if (state.has("bpm")) return; // the link or the teacher already set it
  const found = bpmFromTitle(data.title);
  if (found) {
    setBpm(found);
    hint(`Found ${found} BPM in the title. Now tap on the 1.`);
  } else {
    hint("No BPM in the title. Press Listen or Tap tempo, then tap on the 1.");
  }
}

// 2. The Listen button: Chrome shares this tab's sound for 10 seconds, and
//    we listen for the drums. Chrome asks "Share this tab?" each time.
async function listen() {
  if (listening) {
    listening.abort(); // pressing it again stops early
    return;
  }
  if (!playing) play(); // the beat has to be playing to hear it
  let stream;
  try {
    stream = await askForTabAudio();
  } catch {
    hint("Listening didn't start. Press Listen and choose Allow, or use Tap tempo.");
    return;
  }
  stream.getVideoTracks().forEach((t) => t.stop()); // we only want the sound
  if (!stream.getAudioTracks().length) {
    stream.getTracks().forEach((t) => t.stop());
    hint('Chrome didn\'t share the sound. Press Listen again and leave "Also share tab audio" on.');
    return;
  }
  listening = new AbortController();
  const signal = listening.signal;
  hint("Listening to the beat...");
  const found = await listenForBpm(stream, 10, (left) => (el.listen.textContent = `Listening ${left}`), signal);
  stream.getTracks().forEach((t) => t.stop());
  listening = null;
  el.listen.textContent = "Listen";
  if (signal.aborted) {
    hint("");
  } else if (found) {
    setBpm(found);
    const other = found < 100 ? `or ${found * 2} if it feels faster` : `or ${Math.round(found / 2)} if it feels slower`;
    hint(`Heard about ${found} BPM (${other}). Now tap on the 1.`);
  } else {
    hint("Couldn't hear a steady beat. Try again once the drums come in, or use Tap tempo.");
  }
}

// ------------------------------------------------------------------ YouTube

function loadYouTubeApi() {
  if (ytApi) return ytApi;
  ytApi = new Promise((resolve) => {
    if (window.YT && window.YT.Player) return resolve(window.YT);
    window.onYouTubeIframeAPIReady = () => resolve(window.YT);
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    document.head.append(s);
  });
  return ytApi;
}

async function loadVideo() {
  const id = videoId();
  if (!id) return;
  if (player && playerReady) {
    if (id !== loadedId) {
      loadedId = id;
      player.cueVideoById(id);
      lastReported = 0;
    }
    if (playWhenReady) player.playVideo();
    return;
  }
  if (player) return; // still starting up
  const YT = await loadYouTubeApi();
  loadedId = id;
  const holder = document.createElement("div");
  el.video.replaceChildren(holder);
  player = new YT.Player(holder, {
    videoId: id,
    host: "https://www.youtube-nocookie.com",
    playerVars: { playsinline: 1, rel: 0, modestbranding: 1 },
    events: {
      onReady() {
        playerReady = true;
        if (videoId() !== loadedId) loadVideo();
        if (playWhenReady) player.playVideo();
        showTitle();
      },
      onStateChange(e) {
        const P = YT.PlayerState;
        const was = playing;
        playing = e.data === P.PLAYING;
        if (playing) playWhenReady = false;
        lastReported = player.getCurrentTime() || 0;
        lastReportedAt = performance.now();
        if (e.data === P.ENDED) notify("ended");
        if (was !== playing) {
          updatePlayButton();
          notify(playing ? "play" : "pause");
        }
        showTitle();
      },
    },
  });
}

function showTitle() {
  if (!player || !player.getVideoData) return;
  const data = player.getVideoData();
  if (data && data.title) {
    el.credit.textContent = data.title + (data.author ? " | " + data.author : "");
    checkTitleForBpm(data);
  }
}

// ------------------------------------------------------------------ click track

function ensureAudio() {
  if (choice() !== "click") return;
  if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
  if (audio.state === "suspended") audio.resume();
}

function click(accent) {
  if (!audio) return;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.frequency.value = accent ? 1500 : 1000;
  gain.gain.setValueAtTime(0.25, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.05);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + 0.06);
}

// ------------------------------------------------------------------ the beat bar

function updatePlayButton() {
  if (!el.play) return;
  el.play.textContent = playing ? "Pause" : "Play";
  el.play.setAttribute("aria-pressed", playing ? "true" : "false");
}

function syncControls() {
  const c = choice();
  el.select.value = c;
  el.link.hidden = c !== "yt";
  el.link.value = c === "yt" ? state.get("yt", "") : "";
  el.bpm.value = bpm();
  el.one.hidden = isClock();
  el.listen.hidden = isClock() || !(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia);
  el.videoBox.hidden = isClock();
  // A pasted link needs its BPM and downbeat set, so the timing controls show
  if (c === "yt") showTiming(true);
  const b = listBeat();
  // So does a built-in beat with no BPM listed
  if (b && !b.bpm && !state.has("bpm")) {
    showTiming(true);
    hint("This beat has no BPM listed. Press Listen or Tap tempo, then tap on the 1.");
  }
  // Placeholder credits ("Producer TBD") stay off the screen; the title still shows
  if (b) el.credit.textContent = /tbd/i.test(b.producer) ? b.title : `${b.title} | ${b.producer}`;
  else if (c === "click") el.credit.textContent = "Click track with a one-bar count-in";
  else if (c === "silent") el.credit.textContent = "No sound: the bar count still runs";
  else el.credit.textContent = state.get("yt") ? "Your beat: set the BPM and tap on the 1" : "";
}

function changeBeat(c) {
  pause();
  clockAccum = 0;
  // A new beat starts with its own tempo and downbeat.
  state.set({ beat: c === "0" ? null : c, bpm: null, off: null });
  hint("");
  syncControls();
  if (!isClock() && videoId()) loadVideo();
  notify("beat");
}

export function setupBeatBar(container, button) {
  bar = container;
  beatBtn = button;
  // The "Beat" link at the bottom opens and closes the beat player
  beatBtn.addEventListener("click", () => openBeatBar(!bar.classList.contains("open")));
  // Clicking anywhere else closes it (the beat keeps playing)
  document.addEventListener("pointerdown", (e) => {
    if (bar.classList.contains("open") && !bar.contains(e.target) && !beatBtn.contains(e.target)) openBeatBar(false);
  });
  const options = BEATS.map(
    (b, i) => `<option value="${i}">${escapeHtml(b.title)}</option>`
  ).join("");
  bar.innerHTML = `
    <div class="bb-group">
      <button class="btn bb-play" aria-pressed="false">Play</button>
      <button class="btn btn-quiet bb-restart" title="Back to the start of the beat">Restart</button>
    </div>
    <div class="bb-group bb-count" aria-hidden="true">
      <span class="bb-dots"><i></i><i></i><i></i><i></i></span>
      <span class="bb-barnum">Bar 1</span>
    </div>
    <div class="bb-group bb-source">
      <label class="bb-label">Beat
        <select class="bb-select">
          ${options}
          <option value="yt">Paste a YouTube link</option>
          <option value="click">Click track</option>
          <option value="silent">Silent (no sound)</option>
        </select>
      </label>
      <input class="bb-link" type="url" placeholder="Paste a YouTube link, then press Enter" hidden>
      <span class="bb-credit"></span>
    </div>
    <button class="btn btn-quiet bb-timing-btn" aria-expanded="false" aria-controls="bb-timing">Beat timing</button>
    <div class="bb-group bb-timing" id="bb-timing" hidden>
      <label class="bb-label">BPM <input class="bb-bpm" type="number" min="50" max="200" step="1"></label>
      <button class="btn btn-quiet bb-listen" title="Chrome shares this tab's sound for 10 seconds to find the BPM">Listen</button>
      <button class="btn btn-quiet bb-tap" title="Tap along with the beat to find its BPM">Tap tempo</button>
      <button class="btn btn-quiet bb-one" title="Press right on a downbeat (the 1) so the words land on the bar">Tap on the 1</button>
      <span class="bb-hint" aria-live="polite"></span>
    </div>
    <div class="bb-videobox">
      <div class="bb-video" title="The beat's YouTube player"></div>
    </div>`;
  const q = (s) => bar.querySelector(s);
  el = {
    play: q(".bb-play"), restart: q(".bb-restart"), select: q(".bb-select"),
    link: q(".bb-link"), credit: q(".bb-credit"), bpm: q(".bb-bpm"),
    tap: q(".bb-tap"), one: q(".bb-one"), listen: q(".bb-listen"), hint: q(".bb-hint"), dots: [...bar.querySelectorAll(".bb-dots i")],
    barnum: q(".bb-barnum"), video: q(".bb-video"), videoBox: q(".bb-videobox"),
    timingBtn: q(".bb-timing-btn"), timing: q(".bb-timing"),
  };

  // BPM, Tap tempo, and Tap on the 1 stay tucked away until you need them
  el.timingBtn.addEventListener("click", () => showTiming(el.timing.hidden));

  el.play.addEventListener("click", toggle);
  el.restart.addEventListener("click", restart);
  el.select.addEventListener("change", () => {
    changeBeat(el.select.value);
    if (el.select.value === "yt") el.link.focus();
  });
  el.link.addEventListener("change", () => {
    const id = parseYouTube(el.link.value);
    if (!id) {
      el.credit.textContent = "That doesn't look like a YouTube link.";
      return;
    }
    pause();
    // A new video starts with no tempo, so its title can supply one.
    state.set({ beat: "yt", yt: id, bpm: null, off: null });
    titleCheckedFor = "";
    hint("");
    syncControls();
    loadVideo();
    notify("beat");
  });
  el.bpm.addEventListener("change", () => {
    const v = Math.round(Number(el.bpm.value));
    if (v >= 50 && v <= 200) state.set({ bpm: v });
    el.bpm.value = bpm();
    hint("");
    notify("tempo");
  });
  el.tap.addEventListener("click", tapTempo);
  el.listen.addEventListener("click", listen);
  el.one.addEventListener("click", tapOne);

  syncControls();
  requestAnimationFrame(tick);
}

function showTiming(show) {
  el.timing.hidden = !show;
  el.timingBtn.setAttribute("aria-expanded", show ? "true" : "false");
  el.timingBtn.textContent = show ? "Hide timing" : "Beat timing";
}

// Opens or closes the beat player above the bottom links. While it's closed,
// the "Beat" link says when the beat is playing.
export function openBeatBar(open) {
  if (!bar) return;
  bar.classList.toggle("open", open);
  beatBtn.setAttribute("aria-expanded", open ? "true" : "false");
  updateBeatBtn();
}

export function isBeatBarOpen() {
  return Boolean(bar && bar.classList.contains("open"));
}

function updateBeatBtn() {
  if (!beatBtn) return;
  const label = bar.classList.contains("open") ? "Hide beat" : playing ? "Beat (playing)" : "Beat";
  if (beatBtn.textContent !== label) beatBtn.textContent = label;
}

// Show the beat player's "Beat" link (and get the video ready) or hide it.
export function showBeatBar(show) {
  if (!bar) return;
  bar.hidden = !show;
  beatBtn.hidden = !show;
  if (!show) openBeatBar(false);
  document.body.classList.toggle("has-beatbar", show);
  if (!show) pause();
  else {
    syncControls();
    if (!isClock() && videoId() && !player) loadVideo();
  }
}

// Read settings again after the address changes (back button, new link).
export function refresh() {
  if (!bar) return;
  syncControls();
  if (!isClock() && videoId() && player && playerReady && videoId() !== loadedId) loadVideo();
}

function tick() {
  requestAnimationFrame(tick);
  if (!bar || bar.hidden) return;
  updateBeatBtn();
  const p = position();
  el.dots.forEach((d, i) => d.classList.toggle("on", p.bar >= 0 && i === p.beat && (playing || p.t > 0)));
  el.barnum.textContent = p.bar < 0 ? (isClock() ? "Count-in" : "Intro") : `Bar ${Math.floor(p.bar) + 1}`;
  if (choice() === "click" && playing) {
    // count-in clicks too: count beats from the very start
    const fromStart = Math.floor(p.t / (60 / bpm()));
    if (fromStart !== lastClickBeat) {
      lastClickBeat = fromStart;
      click(fromStart % 4 === 0);
    }
  }
}

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
