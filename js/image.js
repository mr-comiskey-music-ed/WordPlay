// "Save image": draws the prompt or Rhyme Board onto a canvas in the browser
// and downloads it as a PNG. Nothing is uploaded anywhere.

const W = 1600;
const PAD = 90;

function colors() {
  const css = getComputedStyle(document.documentElement);
  const v = (name) => css.getPropertyValue(name).trim();
  return {
    bg: v("--bg"), ink: v("--ink"), soft: v("--ink-soft"), line: v("--rule"),
    c: [v("--c0"), v("--c1"), v("--c2"), v("--c3")],
    light: document.documentElement.dataset.theme === "light",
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

// Lays everything out twice: once to measure the height, once to draw.
function paint(draw) {
  const measure = document.createElement("canvas").getContext("2d");
  const height = Math.max(900, Math.ceil(draw(measure, false) + PAD));
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  const col = colors();
  ctx.fillStyle = col.bg;
  ctx.fillRect(0, 0, W, height);
  if (col.light) {
    // notebook rules
    ctx.strokeStyle = col.line;
    ctx.lineWidth = 2;
    for (let y = 120; y < height; y += 56) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
  }
  draw(ctx, true);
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

// card = { kicker, title, big, items: [{text, mark, blank}], tip, foot, color }
export async function savePromptImage(card) {
  await document.fonts.ready;
  const col = colors();
  const accent = col.c[card.color || 0];
  const canvas = paint((ctx, real) => {
    let y = PAD;
    const textW = W - PAD * 2;
    ctx.textBaseline = "top";

    ctx.font = font(600, 34, "Barlow Condensed");
    if (real) { ctx.fillStyle = accent; ctx.fillText(card.kicker.toUpperCase(), PAD, y); }
    y += 64;

    ctx.font = font(600, 46);
    for (const line of wrap(ctx, card.title, textW)) {
      if (real) { ctx.fillStyle = col.ink; ctx.fillText(line, PAD, y); }
      y += 58;
    }
    y += 16;

    if (card.big) {
      ctx.font = font(700, 84);
      for (const line of wrap(ctx, card.big, textW)) {
        if (real) { ctx.fillStyle = accent; ctx.fillText(line, PAD, y); }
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
        const x = PAD + (two && i >= rows ? colW + 40 : 0);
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
      ctx.font = font(500, 36);
      for (const line of wrap(ctx, card.tip, textW)) {
        if (real) { ctx.fillStyle = col.soft; ctx.fillText(line, PAD, y); }
        y += 46;
      }
    }

    y += 30;
    ctx.font = font(600, 28, "Barlow Condensed");
    if (real) { ctx.fillStyle = col.soft; ctx.fillText(`${card.foot}   |   WORDPLAY`, PAD, y); }
    return y + 40;
  });
  download(canvas, "wordplay-prompt.png");
}

// groups = [{ label, color, words: [{ w, near }] }]
export async function saveBoardImage(groups) {
  await document.fonts.ready;
  const col = colors();
  const canvas = paint((ctx, real) => {
    let y = PAD;
    const colW = (W - PAD * 2 - (groups.length - 1) * 50) / groups.length;
    ctx.textBaseline = "top";
    let bottom = y;
    groups.forEach((g, gi) => {
      const x0 = PAD + gi * (colW + 50);
      let x = x0;
      let yy = y;
      ctx.font = font(600, 34, "Barlow Condensed");
      if (real) { ctx.fillStyle = col.c[g.color]; ctx.fillText(`RHYMES WITH ${g.label.toUpperCase()}`, x0, yy); }
      yy += 70;
      const size = groups.length === 1 ? 64 : groups.length === 2 ? 52 : 44;
      ctx.font = font(700, size);
      for (const word of g.words) {
        const w = ctx.measureText(word.w).width;
        if (x + w > x0 + colW && x > x0) { x = x0; yy += size * 1.35; }
        if (real) {
          ctx.globalAlpha = word.near ? 0.55 : 1;
          ctx.fillStyle = col.c[g.color];
          ctx.fillText(word.w, x, yy);
          ctx.globalAlpha = 1;
        }
        x += w + size * 0.6;
      }
      bottom = Math.max(bottom, yy + size * 1.35);
    });
    const hasNear = groups.some((g) => g.words.some((w) => w.near));
    ctx.font = font(600, 28, "Barlow Condensed");
    if (real) {
      ctx.fillStyle = col.soft;
      ctx.fillText(`RHYME BOARD${hasNear ? "   |   LIGHTER WORDS ARE NEAR RHYMES" : ""}   |   WORDPLAY`, PAD, bottom + 30);
    }
    return bottom + 70;
  });
  download(canvas, "wordplay-rhyme-board.png");
}
