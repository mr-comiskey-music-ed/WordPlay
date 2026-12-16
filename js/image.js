// "Save as image": draws the prompt or Rhyme Board onto a canvas in the browser
// and downloads it as a PNG. Nothing is uploaded anywhere.
// It copies the look of the screen: fabric wall, paper cards, and color bands
// (the same way CueCard does it).

import { toast } from "./ui.js";

const W = 1920;
const MARGIN = 72; // wall edge to card edge
const PAD = 44; // card edge to text
const TOP = 116; // room for the title and mode name across the top, like CueCard's picture
const BAND = ["--band-1", "--band-2", "--band-3", "--band-5"]; // c0 to c3

function colors() {
  const css = getComputedStyle(document.documentElement);
  const v = (name) => css.getPropertyValue(name).trim();
  const dark = document.documentElement.dataset.theme !== "light";
  return {
    dark,
    wall: v("--wall"), text: v("--text"), deckText: v("--deck-text"), paper: v("--paper"), ink: v("--ink"), soft: v("--ink-soft"), faint: v("--ink-faint"),
    band: BAND.map(v), bandText: BAND.map((b) => v(b + "-text")),
    shadows: dark
      ? [[0, 1, 1, 0.36], [2, 4, 6, 0.29], [5, 14, 26, 0.29]]
      : [[0, 1, 1, 0.22], [2, 4, 6, 0.18], [5, 14, 26, 0.18]],
  };
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

// The fabric photo and paper grain, plus the fonts
async function loadLook(col) {
  const [fabric, grain] = await Promise.all([
    loadImage(`textures/fabric-${col.dark ? "dark" : "light"}.jpg`),
    loadImage("textures/paper-grain.png"),
    document.fonts.load('700 40px "Barlow Condensed"'),
    document.fonts.load("700 40px Barlow"),
    document.fonts.load("600 40px Barlow"),
  ]);
  return { fabric, grain };
}

// Same as loadLook, but says so if something didn't load
async function loadLookOrSay(col) {
  try {
    return await loadLook(col);
  } catch {
    toast("Couldn't make the image. Try again.");
    return null;
  }
}

// Breaks text into lines that fit a width.
function wrap(ctx, text, width) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = "";
  for (const word of words) {
    const test = line ? line + " " + word : word;
    if (ctx.measureText(test).width > width && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

// The wall: fabric photo cropped to fill, with the WordPlay title and the
// mode name across the top (the same as CueCard's picture)
function wall(ctx, height, col, look, modeName) {
  ctx.fillStyle = col.wall;
  ctx.fillRect(0, 0, W, height);
  const zoom = Math.max(W / look.fabric.width, height / look.fabric.height);
  const fw = look.fabric.width * zoom;
  const fh = look.fabric.height * zoom;
  ctx.drawImage(look.fabric, (W - fw) / 2, (height - fh) / 2, fw, fh);
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = col.text;
  ctx.font = '700 56px "Barlow Condensed"';
  ctx.fillText("WordPlay", MARGIN, 78);
  const modeX = MARGIN + ctx.measureText("WordPlay").width + 24;
  ctx.fillStyle = col.deckText;
  ctx.font = '600 36px "Barlow Condensed"';
  ctx.fillText(modeName, modeX, 77);
}

// One paper card with its soft shadow and a colored band holding the label.
// Returns the y position just under the band.
function paperCard(ctx, x, y, w, h, colorIndex, label, col, look) {
  ctx.fillStyle = col.paper;
  for (const [sx, sy, blur, alpha] of col.shadows) {
    ctx.shadowColor = `rgba(0, 0, 0, ${alpha})`;
    ctx.shadowOffsetX = sx * 1.4;
    ctx.shadowOffsetY = sy * 1.4;
    ctx.shadowBlur = blur * 1.4;
    ctx.fillRect(x, y, w, h);
  }
  ctx.shadowColor = "transparent";
  ctx.fillStyle = ctx.createPattern(look.grain, "repeat");
  ctx.fillRect(x, y, w, h);

  const bandFont = 32;
  const bandH = bandFont * 2.2;
  ctx.fillStyle = col.band[colorIndex];
  ctx.fillRect(x, y, w, bandH);
  ctx.fillStyle = col.bandText[colorIndex];
  ctx.font = `600 ${bandFont}px Barlow`;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(label, x + PAD, y + bandFont * 1.45);
  return y + bandH;
}

// Lays everything out twice: once to measure the height, once to draw.
function paint(draw, col, look, modeName) {
  const measure = document.createElement("canvas").getContext("2d");
  const height = Math.max(1080, Math.ceil(draw(measure, false, 0) + MARGIN + 40));
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  wall(ctx, height, col, look, modeName);
  draw(ctx, true, height);
  return canvas;
}

function download(canvas, name) {
  canvas.toBlob((blob) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast("Image saved");
  }, "image/png");
}

const font = (weight, size) => `${weight} ${size}px Barlow`;

// card = { kicker, title, big, groups: [{label, items}], items: [{text, mark, blank, check}], tip, foot, color }
export async function savePromptImage(card) {
  const col = colors();
  const look = await loadLookOrSay(col);
  if (!look) return;
  const canvas = paint((ctx, real, height) => {
    const x0 = MARGIN;
    const cardW = W - MARGIN * 2;
    const textW = cardW - PAD * 2;
    const left = x0 + PAD;
    let y = TOP + 70 + 36;
    if (real) y = paperCard(ctx, x0, TOP, cardW, height - TOP - MARGIN, card.color || 0, card.kicker, col, look) + 36;
    ctx.textBaseline = "top";
    ctx.fillStyle = col.ink;

    ctx.font = font(600, 48);
    for (const line of wrap(ctx, card.title, textW)) {
      if (real) ctx.fillText(line, left, y);
      y += 60;
    }
    y += 16;

    if (card.big) {
      ctx.font = font(700, 88);
      for (const line of wrap(ctx, card.big, textW)) {
        if (real) ctx.fillText(line, left, y);
        y += 100;
      }
      y += 16;
    }

    // Groups of words (like Nouns and Verbs): a small label, then the words on one line
    for (const g of card.groups || []) {
      if (g.label) {
        ctx.font = '600 34px "Barlow Condensed"';
        if (real) { ctx.fillStyle = col.soft; ctx.fillText(g.label, left, y); }
        y += 44;
      }
      ctx.font = font(600, 46);
      for (const line of wrap(ctx, g.items.map((it) => it.text).join(" · "), textW)) {
        if (real) { ctx.fillStyle = col.ink; ctx.fillText(line, left, y); }
        y += 58;
      }
      y += 12;
    }

    if (card.items && card.items.length) {
      const two = card.items.length > 8;
      const colW = two ? textW / 2 - 20 : textW;
      const rows = two ? Math.ceil(card.items.length / 2) : card.items.length;
      ctx.font = font(600, 42);
      card.items.forEach((item, i) => {
        const x = left + (two && i >= rows ? colW + 40 : 0);
        const yy = y + (two ? i % rows : i) * 62;
        const label = item.blank ? "your line" : item.text;
        const text = item.mark ? `${item.mark}:  ${label}` : (item.check ? "[  ]  " : "") + label;
        if (real && item.blank) {
          // A shaded, dashed space to write in (like on screen)
          ctx.save();
          ctx.fillStyle = "rgba(34, 38, 42, 0.06)";
          ctx.strokeStyle = "rgba(34, 38, 42, 0.35)";
          ctx.lineWidth = 2;
          ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.roundRect(x, yy - 6, colW, 54, 5);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
          ctx.font = '500 32px "Barlow Condensed"';
          ctx.fillStyle = col.soft;
          ctx.fillText(label, x + 14, yy + 6);
          ctx.font = font(600, 42);
          return;
        }
        if (real) {
          ctx.fillStyle = item.blank ? col.soft : col.ink;
          ctx.fillText(wrap(ctx, text, colW)[0], x, yy);
        }
      });
      y += rows * 62 + 16;
    }

    if (card.tip) {
      ctx.font = font(600, 36);
      for (const line of wrap(ctx, card.tip, textW)) {
        if (real) { ctx.fillStyle = col.soft; ctx.fillText(line, left, y); }
        y += 46;
      }
    }

    y += 20;
    ctx.font = '600 32px "Barlow Condensed"';
    if (real) { ctx.fillStyle = col.soft; ctx.fillText(card.foot, left, y); }
    return y + 40 + PAD;
  }, col, look, "Lyric Prompt");
  download(canvas, "wordplay-prompt.png");
}

// groups = [{ label, color, words: [{ w, near }] }]
export async function saveBoardImage(groups) {
  const col = colors();
  const look = await loadLookOrSay(col);
  if (!look) return;
  const gap = 48;
  const cardW = (W - MARGIN * 2 - (groups.length - 1) * gap) / groups.length;
  const size = groups.length === 1 ? 68 : groups.length === 2 ? 54 : 44;

  // Works out where each word goes on its card
  function layout(ctx) {
    ctx.font = font(700, size);
    let tallest = 0;
    const placed = groups.map((g) => {
      let x = 0;
      let y = 0;
      const spots = g.words.map((word) => {
        const w = ctx.measureText(word.w).width;
        if (x + w > cardW - PAD * 2 && x > 0) { x = 0; y += size * 1.3; }
        const spot = { word, x, y };
        x += w + size * 0.6;
        return spot;
      });
      tallest = Math.max(tallest, y + size * 1.3);
      return spots;
    });
    return { placed, cardH: tallest + 130 };
  }

  const canvas = paint((ctx, real) => {
    const { placed, cardH } = layout(ctx);
    if (real) {
      groups.forEach((g, gi) => {
        const x0 = MARGIN + gi * (cardW + gap);
        const top = paperCard(ctx, x0, TOP, cardW, cardH, g.color, `Rhymes with ${g.label}`, col, look) + 28;
        ctx.textBaseline = "top";
        for (const { word, x, y } of placed[gi]) {
          ctx.font = word.near ? `italic ${font(600, size)}` : font(700, size);
          ctx.fillStyle = word.near ? col.faint : col.ink;
          ctx.fillText(word.w, x0 + PAD + x, top + y);
        }
      });
      if (groups.some((g) => g.words.some((w) => w.near))) {
        ctx.font = '600 32px "Barlow Condensed"';
        ctx.fillStyle = col.text;
        ctx.textBaseline = "top";
        ctx.fillText("Slanted, lighter words are near rhymes.", MARGIN, TOP + cardH + 30);
      }
    }
    return TOP + cardH + 70;
  }, col, look, "Rhyme Board");
  download(canvas, "wordplay-rhyme-board.png");
}
