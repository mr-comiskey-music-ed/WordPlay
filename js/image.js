// "Save image": draws the prompt or Rhyme Board onto a canvas in the browser
// and downloads it as a PNG. Nothing is uploaded anywhere.
// It looks like the app: index cards on the chalkboard or whiteboard.

const W = 1600;
const MARGIN = 70; // board edge to card edge
const PAD = 60; // card edge to text
const PAPER = ["--paper-1", "--paper-2", "--paper-3", "--paper-5"]; // c0 to c3

function colors() {
  const css = getComputedStyle(document.documentElement);
  const v = (name) => css.getPropertyValue(name).trim();
  return {
    bg: v("--bg"), text: v("--text"), muted: v("--muted"), frame: v("--frame"),
    ink: v("--ink"), soft: v("--ink-soft"), paper: PAPER.map(v),
  };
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

// The board, its frame, and the WordPlay mark at the bottom
function board(ctx, height, col) {
  ctx.fillStyle = col.bg;
  ctx.fillRect(0, 0, W, height);
  ctx.strokeStyle = col.frame;
  ctx.lineWidth = 28;
  ctx.strokeRect(0, 0, W, height);
  ctx.fillStyle = col.muted;
  ctx.font = '26px "Special Elite"';
  ctx.textBaseline = "alphabetic";
  ctx.fillText("WordPlay", MARGIN, height - 30);
}

// One index card: paper, shadow, faint rules, and a header line under its label
function indexCard(ctx, x, y, w, h, paper, tilt, label, col) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate((tilt * Math.PI) / 180);
  ctx.translate(-(x + w / 2), -(y + h / 2));
  ctx.shadowColor = "rgba(0, 0, 0, 0.25)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = paper;
  ctx.fillRect(x, y, w, h);
  ctx.shadowColor = "transparent";
  ctx.fillStyle = "rgba(0, 0, 0, 0.07)";
  for (let ly = y + 140; ly < y + h - 10; ly += 44) ctx.fillRect(x, ly, w, 2);
  ctx.fillStyle = col.ink;
  ctx.font = '36px "Special Elite"';
  ctx.textBaseline = "alphabetic";
  ctx.fillText(label, x + PAD / 1.5, y + 60);
  ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
  ctx.fillRect(x, y + 78, w, 3);
  ctx.restore();
}

// Lays everything out twice: once to measure the height, once to draw.
function paint(draw) {
  const measure = document.createElement("canvas").getContext("2d");
  const height = Math.max(900, Math.ceil(draw(measure, false, 0) + MARGIN + 30));
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  board(ctx, height, colors());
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
  }, "image/png");
}

const font = (weight, size, family = "Barlow") => `${weight} ${size}px "${family}", sans-serif`;

async function fontsReady() {
  await document.fonts.ready;
  await document.fonts.load('36px "Special Elite"');
}

// card = { kicker, title, big, items: [{text, mark, blank, check}], tip, foot, color }
export async function savePromptImage(card) {
  await fontsReady();
  const col = colors();
  const canvas = paint((ctx, real, height) => {
    const x0 = MARGIN;
    const cardW = W - MARGIN * 2;
    const textW = cardW - PAD * 2;
    const left = x0 + PAD;
    if (real) indexCard(ctx, x0, MARGIN, cardW, height - MARGIN * 2 - 30, col.paper[card.color || 0], -0.4, card.kicker, col);
    let y = MARGIN + 110;
    ctx.textBaseline = "top";
    ctx.fillStyle = col.ink;

    ctx.font = font(600, 46);
    for (const line of wrap(ctx, card.title, textW)) {
      if (real) ctx.fillText(line, left, y);
      y += 58;
    }
    y += 16;

    if (card.big) {
      ctx.font = font(700, 84);
      for (const line of wrap(ctx, card.big, textW)) {
        if (real) ctx.fillText(line, left, y);
        y += 98;
      }
      y += 16;
    }

    if (card.items && card.items.length) {
      const two = card.items.length > 8;
      const colW = two ? textW / 2 - 20 : textW;
      const rows = two ? Math.ceil(card.items.length / 2) : card.items.length;
      ctx.font = font(600, 40);
      card.items.forEach((item, i) => {
        const x = left + (two && i >= rows ? colW + 40 : 0);
        const yy = y + (two ? i % rows : i) * 60;
        const label = item.blank ? "________________________" : item.text;
        const text = item.mark ? `${item.mark}:  ${label}` : (item.check ? "[  ]  " : "") + label;
        if (real) {
          ctx.fillStyle = item.blank ? col.soft : col.ink;
          ctx.fillText(wrap(ctx, text, colW)[0], x, yy);
        }
      });
      y += rows * 60 + 16;
    }

    if (card.tip) {
      ctx.font = '34px "Special Elite"';
      for (const line of wrap(ctx, card.tip, textW)) {
        if (real) { ctx.fillStyle = col.soft; ctx.fillText(line, left, y); }
        y += 46;
      }
    }

    y += 20;
    ctx.font = '28px "Special Elite"';
    if (real) { ctx.fillStyle = col.soft; ctx.fillText(card.foot, left, y); }
    return y + 40 + PAD;
  });
  download(canvas, "wordplay-prompt.png");
}

// groups = [{ label, color, words: [{ w, near }] }]
export async function saveBoardImage(groups) {
  await fontsReady();
  const col = colors();
  const gap = 50;
  const cardW = (W - MARGIN * 2 - (groups.length - 1) * gap) / groups.length;
  const size = groups.length === 1 ? 64 : groups.length === 2 ? 52 : 42;
  const tilts = [-0.6, 0.5, -0.3];

  // Works out where each word goes on its card; returns the tallest card's height
  function layout(ctx) {
    ctx.font = font(700, size);
    let tallest = 0;
    const placed = groups.map((g) => {
      let x = 0;
      let y = 0;
      const spots = g.words.map((word) => {
        const w = ctx.measureText(word.w).width;
        if (x + w > cardW - PAD * 2 && x > 0) { x = 0; y += size * 1.35; }
        const spot = { word, x, y };
        x += w + size * 0.6;
        return spot;
      });
      tallest = Math.max(tallest, y + size * 1.35);
      return spots;
    });
    return { placed, cardH: tallest + 130 };
  }

  const canvas = paint((ctx, real) => {
    const { placed, cardH } = layout(ctx);
    if (real) {
      groups.forEach((g, gi) => {
        const x0 = MARGIN + gi * (cardW + gap);
        indexCard(ctx, x0, MARGIN, cardW, cardH, col.paper[g.color], tilts[gi], `Rhymes with ${g.label}`, col);
        ctx.textBaseline = "top";
        for (const { word, x, y } of placed[gi]) {
          ctx.font = word.near ? `italic ${font(600, size)}` : font(700, size);
          ctx.fillStyle = word.near ? col.soft : col.ink;
          ctx.fillText(word.w, x0 + PAD + x, MARGIN + 110 + y);
        }
      });
      if (groups.some((g) => g.words.some((w) => w.near))) {
        ctx.font = '26px "Special Elite"';
        ctx.fillStyle = col.muted;
        ctx.textBaseline = "top";
        ctx.fillText("Slanted, lighter words are near rhymes.", MARGIN, MARGIN + cardH + 30);
      }
    }
    return MARGIN + cardH + 60;
  });
  download(canvas, "wordplay-rhyme-board.png");
}
