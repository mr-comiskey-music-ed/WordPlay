// Finding a beat's BPM without tapping.
//
// Two ways:
// 1. bpmFromTitle: many YouTube type beats put the tempo in the title
//    ("... | 140 BPM"), so we read it from there first.
// 2. listenForBpm: the browser shares this tab's sound with the page for a
//    few seconds, and we listen for the drum hits and measure the gap
//    between them. Nothing is recorded or sent anywhere.

// ------------------------------------------------------------------ from text

// "140 BPM", "140bpm", "BPM: 140", "bpm 92.5" -> a number, or 0 if none.
export function bpmFromTitle(text) {
  const t = String(text || "");
  const m =
    t.match(/(\d{2,3}(?:[.,]\d+)?)\s*-?\s*bpm\b/i) ||
    t.match(/\bbpm\s*[:=\-]?\s*(\d{2,3}(?:[.,]\d+)?)/i);
  if (!m) return 0;
  const n = Math.round(parseFloat(m[1].replace(",", ".")));
  return n >= 50 && n <= 200 ? n : 0;
}

// ------------------------------------------------------------------ from sound

const HOP = 512; // samples per step of the loudness curve (about 11 ms)

// Ask Chrome to share this tab's sound. This has to be called straight from
// a button click. Chrome shows a small "Share this tab?" box every time; that
// box is Chrome's rule, and the page can't skip it.
export function askForTabAudio() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
    return Promise.reject(new Error("unsupported"));
  }
  return navigator.mediaDevices.getDisplayMedia({
    video: true, // Chrome requires video too; we stop it right away
    audio: {
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
      suppressLocalAudioPlayback: false, // keep the beat playing out loud
    },
    preferCurrentTab: true, // offer this tab first
    selfBrowserSurface: "include",
    surfaceSwitching: "exclude",
    systemAudio: "include",
  });
}

// Listen to a shared tab's sound for a few seconds and guess the BPM.
// onTick(secondsLeft) updates the button. Returns the BPM, or 0 if unsure.
export function listenForBpm(stream, seconds, onTick, signal) {
  return new Promise((resolve) => {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const source = ctx.createMediaStreamSource(stream);

    // Split the sound into the kick (low) and snares and hats (high).
    const low = ctx.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = 150;
    const high = ctx.createBiquadFilter();
    high.type = "highpass";
    high.frequency.value = 2000;
    const merge = ctx.createChannelMerger(2);
    source.connect(low).connect(merge, 0, 0);
    source.connect(high).connect(merge, 0, 1);

    // ScriptProcessor is old but simple, and fine for a few seconds.
    const proc = ctx.createScriptProcessor(4096, 2, 1);
    const silent = ctx.createGain();
    silent.gain.value = 0; // it must connect to the speakers to run, so mute it
    merge.connect(proc).connect(silent).connect(ctx.destination);

    const lowE = [];
    const highE = [];
    proc.onaudioprocess = (e) => {
      const a = e.inputBuffer.getChannelData(0);
      const b = e.inputBuffer.getChannelData(1);
      for (let i = 0; i + HOP <= a.length; i += HOP) {
        let sa = 0;
        let sb = 0;
        for (let j = i; j < i + HOP; j++) {
          sa += a[j] * a[j];
          sb += b[j] * b[j];
        }
        lowE.push(sa);
        highE.push(sb);
      }
    };

    let left = seconds;
    onTick(left);
    const timer = setInterval(() => {
      left -= 1;
      if (left > 0) onTick(left);
      else finish();
    }, 1000);
    if (signal) signal.addEventListener("abort", () => finish(true));

    let done = false;
    function finish(cancelled) {
      if (done) return;
      done = true;
      clearInterval(timer);
      proc.onaudioprocess = null;
      ctx.close();
      if (cancelled) return resolve(0);
      const rate = ctx.sampleRate / HOP;
      resolve(estimateBpm(onsetCurves(lowE, highE), rate));
    }
  });
}

// Turn loudness into "how much louder did it just get?" A drum hit is a jump.
// The kick (low) and the snares and hats (high) each get their own curve.
export function onsetCurves(lowE, highE) {
  return [lowE, highE].map((e) => {
    const out = new Float32Array(e.length);
    for (let i = 1; i < e.length; i++) {
      out[i] = Math.max(0, Math.log1p(1000 * e[i]) - Math.log1p(1000 * e[i - 1]));
    }
    return out;
  });
}

// How well does a curve match itself shifted by each lag (in steps)?
function selfMatch(curve, maxLag) {
  const n = curve.length;
  let mean = 0;
  for (let i = 0; i < n; i++) mean += curve[i];
  mean /= n;
  const x = Float32Array.from(curve, (v) => v - mean);
  const ac = new Float32Array(maxLag + 2);
  for (let lag = 0; lag <= maxLag; lag++) {
    let s = 0;
    for (let i = lag; i < n; i++) s += x[i] * x[i - lag];
    ac[lag] = s / (n - lag);
  }
  // Scale so loud and quiet parts count the same.
  const top = ac[0] || 1;
  for (let lag = 0; lag <= maxLag; lag++) ac[lag] /= top;
  return ac;
}

// Find the steady pulse. We compare each curve with itself shifted by one
// beat, two beats, and so on (up to two bars), for every tempo from 60 to 190
// BPM, and keep the tempo where the hits line up best.
export function estimateBpm(curves, rate) {
  const n = curves[0].length;
  if (n < rate * 4) return 0; // less than 4 seconds: not enough to go on

  const maxLag = Math.min(Math.floor(n / 2), Math.ceil(rate * 6)); // up to 6 seconds
  const acs = curves.map((c) => selfMatch(c, maxLag));
  const at = (lag) => {
    const i = Math.floor(lag);
    if (i + 1 > maxLag) return 0;
    const f = lag - i;
    let s = 0;
    for (const ac of acs) s += ac[i] * (1 - f) + ac[i + 1] * f;
    return s / acs.length;
  };

  let best = 0;
  let bestScore = -Infinity;
  for (let b = 60; b <= 190; b += 0.1) {
    const beat = (60 / b) * rate;
    let s = 0;
    let count = 0;
    for (let k = 1; k <= 8 && k * beat <= maxLag; k++) {
      // Beats patterns repeat every bar (4 beats), so whole bars count most.
      const weight = k % 4 === 0 ? 3 : k % 2 === 0 ? 1.5 : 1;
      s += weight * at(k * beat);
      count += weight;
    }
    if (!count) continue;
    // Gently prefer tempos near 110, so 140 wins over 70 and 90 over 180.
    const prior = Math.exp(-0.5 * Math.pow(Math.log2(b / 110) / 0.9, 2));
    const score = (s / count) * prior;
    if (score > bestScore) {
      bestScore = score;
      best = b;
    }
  }
  if (bestScore <= 0.05) return 0; // no clear pulse
  return Math.round(best);
}
