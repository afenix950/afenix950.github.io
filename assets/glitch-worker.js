// Эффект «бегущих букв». Рисуется в отдельном потоке (OffscreenCanvas),
// поэтому не мешает прокрутке. Автор: zyrvane · Сделано с помощью Claude AI
const PAL = [[94, 68, 145], [164, 118, 255], [36, 26, 56]];
const CHARS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZАБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЭЮЯ!@#$&*()-_+=/[]{};:<>,0123456789'];
const CW = 10, CH = 20;
const pick = a => a[Math.floor(Math.random() * a.length)];
const frame = self.requestAnimationFrame ? f => self.requestAnimationFrame(f) : f => setTimeout(() => f(performance.now()), 16);
// Слово, которое время от времени проступает среди букв
const WORD = [...'PROGRAMMER'], SHOW = 3200, PAUSE = 2200, BRIGHT = [240, 232, 255];
let word = null, wordAt = 0;
let cv, ctx, w = 0, h = 0, cols = 0, letters = [], visible = true, still = false, last = 0, running = false;

function size(W, H, dpr) {
  w = W; h = H; word = null; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cols = Math.ceil(w / CW);
  letters = Array.from({ length: cols * Math.ceil(h / CH) }, () => {
    const c = pick(PAL); return { ch: pick(CHARS), c: c.slice(), from: c.slice(), to: c, t: 1 };
  });
  draw();
}
function placeWord(now) {
  const rows = Math.ceil(h / CH);
  if (cols < WORD.length + 2 || rows < 3) { word = null; return; }
  const row = 1 + Math.floor(Math.random() * (rows - 2));
  const col = 1 + Math.floor(Math.random() * (cols - WORD.length - 1));
  word = { start: row * cols + col, t0: now };
}
function wordLevel(now) {
  if (!word) return 0;
  const t = now - word.t0;
  if (t > SHOW) return 0;
  return Math.min(1, t / 500, (SHOW - t) / 700);
}
function draw() {
  ctx.clearRect(0, 0, w, h); ctx.font = '16px monospace'; ctx.textBaseline = 'top';
  for (let i = 0; i < letters.length; i++) {
    const l = letters[i];
    ctx.fillStyle = `rgb(${l.c[0]},${l.c[1]},${l.c[2]})`;
    ctx.fillText(l.ch, (i % cols) * CW, Math.floor(i / cols) * CH);
  }
  const k = wordLevel(performance.now());
  if (k > 0) {
    ctx.save(); ctx.shadowColor = `rgba(164,118,255,${k})`; ctx.shadowBlur = 12 * k;
    WORD.forEach((ch, j) => {
      const i = word.start + j, l = letters[i]; if (!l) return;
      const c = l.c.map((v, n) => Math.round(v + (BRIGHT[n] - v) * k));
      ctx.clearRect((i % cols) * CW, Math.floor(i / cols) * CH, CW, CH);
      ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
      ctx.fillText(k > .35 ? ch : l.ch, (i % cols) * CW, Math.floor(i / cols) * CH);
    });
    ctx.restore();
  }
}
function tick(now) {
  if (!visible || still) { running = false; return; }
  if (!word || now - word.t0 > SHOW + PAUSE) placeWord(now);
  if (now - last >= 33) {
    last = now;
    for (let n = Math.max(1, Math.floor(letters.length * .05)); n--;) {
      const l = pick(letters); l.ch = pick(CHARS); l.from = l.c.slice(); l.to = pick(PAL); l.t = 0;
    }
  }
  for (const l of letters) if (l.t < 1) {
    l.t = Math.min(1, l.t + .05);
    for (let k = 0; k < 3; k++) l.c[k] = Math.round(l.from[k] + (l.to[k] - l.from[k]) * l.t);
  }
  draw(); frame(tick);
}
function go() { if (!running && visible && !still) { running = true; frame(tick); } }

self.onmessage = ({ data }) => {
  if (data.canvas) { cv = data.canvas; ctx = cv.getContext('2d'); still = data.still; }
  if (data.w) size(data.w, data.h, data.dpr);
  if ('visible' in data) visible = data.visible;
  go();
};
