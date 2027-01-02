// The year control: a number on a line, and a measure below it. Until she touches it there
// is no year, and the whole span lies on the measure. Where the finger lands the measure
// opens to ten pixels a year and is pulled past a mark. The answer is given by the same
// measure: it runs to the right year and draws together into the column beside the names,
// where a line stands at the right year and a dot at hers. The dot is on it all the way.
import { makeVindue, gliding, station } from './vindue.js';

export const MIN = 1850;
export const MAX = 2025;
export const KANT = 20;
const PX = 10;
const IND = 680;   // ms to build the window
const LABEL = 26;  // baseline of the measure's figures
const LUFT = 10;   // between two figures that do not belong together
const TID = 440;   // ms for the measure to draw together
const OVER = 8;    // room above the line, for the dot
const still = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const inOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const ud = (t) => 1 - (1 - t) ** 3;

// The columns under the measure at the answer: the names from the left margin, the spans
// from fra to til, and the window of the year from vin to the right margin.
const VINDUE = 58;
export function spalter(W) {
  const vin = W - KANT - VINDUE;
  return { fra: Math.round(W * 0.385), til: vin - 10, vin, bredde: VINDUE };
}
// The measure of the answer: where a year lies. No feature in the data is typical later than
// 1960, so the measure ends there, unless the house or her guess is younger.
export function svarAkse(W, ...aar) {
  const { fra, til } = spalter(W);
  const slut = Math.max(...aar) > 1960 ? MAX : 1960;
  const k = (til - fra) / (slut - MIN);
  return { slut, k, fra, til, x: (y) => fra + (clamp(y, MIN, slut) - MIN) * k };
}

// vindue: the window of the year stands on the line and changes with it (the features' page).
// tom: what stands where the number will be; set() can ask something else for once.
// fri: does a touch here choose a year at once? Elsewhere only a pull does.
export function makeAar(root, { onYear = () => {}, vindue = false, tom = 'Hvornår er bygningen fra?', fri = () => true } = {}) {
  root.classList.add('aar');
  root.insertAdjacentHTML('afterbegin', `
    <div class="aar-top"><p class="tal" aria-live="polite"></p>${vindue ? '<svg class="vindue"></svg>' : ''}</div>
    <div class="maal" role="slider" tabindex="0" aria-label="År" aria-valuemin="${MIN}" aria-valuemax="${MAX}"><canvas></canvas><i class="viser"></i></div>`);
  const $ = (s) => root.querySelector(s);
  const tal = $('.tal');
  const maal = $('.maal');
  const viser = $('.viser');
  const canvas = $('canvas');
  const ctx = canvas.getContext('2d');
  const win = vindue ? makeVindue($('.vindue'), { scale: 33, width: 76, height: 62, plads: 200 }) : null;

  let pos = MIN;        // the year under the mark, with fractions
  let px = 2;           // pixels per year
  let skub = 0;         // how far the mark is from the middle
  let year = null;
  let spoerg = tom;
  let s = 0;            // which window
  let sat = 0;          // how far it is built: 0 nothing, 1 in place
  let satFra = null;
  let aabner = null;    // { t0, px, skub }
  let anim = null;      // { step(now) -> done, end }
  let drag = null;
  let movedAt = 0;
  let svar = null;      // { guess, ret, akse, u }; u: 0 as she left it, 1 in place
  let raf = 0;
  let prev = 0;
  let W = 0;
  let M = 0;
  let H = 0;
  let ink = '#000';
  let paint = '#000';
  let ned = 2;          // the line of the right year: 2 goes on down to the rows, 1 only on the measure, 0 none
  let iRo = true;       // nothing moves: a figure is then written whole or left out

  function size() {
    const r = maal.getBoundingClientRect();
    if (!r.width) return;
    const dpr = window.devicePixelRatio || 1;
    W = r.width;
    M = Math.round(W / 2);
    H = r.height;
    canvas.style.height = `${H + OVER}px`;
    canvas.style.top = `${-OVER}px`;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round((H + OVER) * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, OVER * dpr);
    const cs = getComputedStyle(root);
    ink = cs.getPropertyValue('--ink').trim();
    paint = cs.getPropertyValue('--maling').trim();
    if (year === null) { px = (W - 2 * KANT) / (MAX - MIN); pos = MIN + (M - KANT) / px; }
    draw();
  }

  const xOf = (y) => M + skub + (y - pos) * px;
  function draw() {
    if (!W) return;
    ctx.clearRect(0, -OVER, W, H + OVER);
    ctx.font = '400 13px "Special Gothic"';
    const u = svar?.u ?? 0;
    const faerdig = u === 1;
    // The line goes from edge to edge of the screen while she guesses, and draws together
    // with its marks until it is as long as the measure of the answer.
    const fra = svar ? svar.akse.fra * u : 0;
    const til = svar ? W + (svar.akse.til - W) * u : W;
    ctx.fillStyle = ink;
    ctx.fillRect(fra - 0.5 * u, 0, til - fra + u, 1);
    const from = Math.max(MIN, Math.floor(pos - (M + skub) / px) - 1);
    const to = Math.min(faerdig ? svar.akse.slut : MAX, Math.ceil(pos + (W - M - skub) / px) + 1);
    // When there is no room for every year, their marks draw back into the line.
    const fin = clamp((px - 3) / 5, 0, 1);
    const ti = px > 3.8;
    const halv = ctx.measureText('1900').width / 2;
    const ret = svar ? Math.round(M + skub) : 0;
    const tallene = [];
    for (let y = from; y <= to; y++) {
      const ten = y % 10 === 0;
      const fifty = y % 50 === 0;
      // At the answer the measure says where it begins and ends, and what has room between.
      const ende = faerdig && (y === MIN || y === svar.akse.slut);
      if (!ten && fin === 0 && !ende) continue;
      const x = xOf(y);
      if (svar && (x < fra - 1 || x > til + 1)) continue;
      ctx.fillStyle = ink;
      ctx.fillRect(x - 0.5, 0, 1, fifty || ende ? 11 : ten ? 6 + 5 * fin : 5 * fin);
      if (!ende && (!ten || !(ti || fifty))) continue;
      if (faerdig && !ende && (xOf(svar.akse.slut) - x < 3 * halv + LUFT || x - xOf(MIN) < 3 * halv + LUFT)) continue;
      // At rest the outermost figures stand on the margin; under the finger they go out quietly.
      const w = ctx.measureText(y).width / 2;
      // The first and the last figure stand inside the ends of the measure.
      const cx = year === null ? clamp(x, KANT + w, W - KANT - w) : ende ? (y === MIN ? x + w - 0.5 : x - w + 0.5) : x;
      let ude = year === null || faerdig ? 1 : clamp((Math.min(x - halv - fra, til - x - halv) - 6) / 12, 0, 1);
      if (iRo) ude = Math.round(ude);
      if (!ude) continue;
      tallene.push({ y, a: cx - w, b: cx + w, ude, ende });
    }
    // Her year always stands under her dot. A printed figure that is too near gives way to it.
    const g = svar ? xOf(svar.guess) : 0;
    let hendes = null;
    if (faerdig && svar.guess !== svar.ret) {
      const w = ctx.measureText(svar.guess).width;
      const x = clamp(g - w / 2, fra, W - KANT - w);
      hendes = { a: x, b: x + w };
      for (let i = tallene.length - 1; i >= 0; i--) if (tallene[i].a < hendes.b + LUFT && tallene[i].b > hendes.a - LUFT) tallene.splice(i, 1);
    }
    for (const t of tallene) { ctx.globalAlpha = t.ude; ctx.fillText(t.y, t.a, LABEL); }
    ctx.globalAlpha = 1;
    viser.style.transform = skub ? `translateX(${skub}px)` : '';
    if (!svar) return;
    // The stretch between is how far off it was: a thin band from her dot to the line.
    ctx.fillStyle = paint;
    ctx.fillRect(Math.min(g, ret), -0.5, Math.abs(g - ret), 2);
    if (hendes) { ctx.fillText(svar.guess, hendes.a, LABEL); tallene.push(hendes); }
    // The line of the right year breaks where a figure of the measure stands in its way.
    ctx.fillStyle = ink;
    if (ned) {
      ctx.fillRect(ret - 1, 0, 2, 12);
      if (faerdig && ned === 2) { const y = tallene.some((t) => ret > t.a - 3 && ret < t.b + 3) ? LABEL + 3 : 12; ctx.fillRect(ret - 1, y, 2, H - y); }
    }
    ctx.beginPath();
    ctx.arc(g, 0.5, 5, 0, 7);
    ctx.fillStyle = paint;
    ctx.fill();
  }

  function text() {
    root.classList.toggle('tom', year === null);
    tal.classList.toggle('spoerg', year === null);
    tal.textContent = year ?? spoerg;
    if (year === null) maal.removeAttribute('aria-valuenow'); else maal.setAttribute('aria-valuenow', year);
  }

  function frame(now) {
    const dt = Math.min(50, now - prev);
    prev = now;
    raf = 0;
    if (aabner) {
      const u = still.matches ? 1 : ud(clamp((now - aabner.t0) / 280, 0, 1));
      px = aabner.px * (PX / aabner.px) ** u;
      skub = aabner.skub * (1 - u);
      if (u === 1) aabner = null;
    }
    if (anim && anim.step(now)) { const a = anim; anim = null; a.end?.(); }
    const y = clamp(Math.round(pos), MIN, MAX);
    if (!svar && y !== year) { year = y; text(); onYear(year); }
    const going = anim || (drag?.on && now - movedAt < 120);
    let rest = !going;
    if (win) {
      const goal = going ? gliding(pos) : station(year);
      s = still.matches ? goal : s + (goal - s) * (1 - Math.exp(-dt / (going ? 30 : 75)));
      if (satFra !== null) { sat = still.matches ? 1 : clamp((now - satFra) / IND, 0, 1); if (sat === 1) satFra = null; }
      rest = !going && satFra === null && Math.abs(goal - s) < 0.004;
      if (rest) s = goal;
      win.draw(s, { rest, sat });
    }
    iRo = rest && !anim && !aabner && !drag?.on;
    draw();
    if (!rest || anim || aabner || satFra !== null || drag?.on) ask();
  }
  function ask() { if (!raf) raf = requestAnimationFrame(frame); }
  const wake = () => { if (!raf) prev = performance.now(); ask(); };

  // The first touch: the year under the finger, and the measure opens there.
  function vaelg(y) {
    const fra = clamp(y, MIN, MAX);
    aabner = { t0: performance.now(), px, skub: xOf(fra) - M };
    skub = aabner.skub;
    pos = fra;
    year = Math.round(fra);
    s = Math.max(0, station(year));
    if (win && sat === 0 && satFra === null) satFra = performance.now();
    text();
    onYear(year);
    wake();
  }

  // Slows down on its own and stops exactly on a year.
  function glide(target, tau = 300) {
    const goal = clamp(Math.round(target), MIN, MAX);
    if (year === null) { vaelg(goal); return; }
    const d = goal - pos;
    const t0 = performance.now();
    if (still.matches) { pos = goal; wake(); return; }
    anim = { step(now) {
      const e = Math.exp(-(now - t0) / tau);
      pos = goal - d * e;
      if (Math.abs(d * e) > 0.03) return false;
      pos = goal;
      return true;
    } };
    wake();
  }

  // ---- finger: anywhere on the number, the measure or the free space under it
  const local = (e) => e.clientX - maal.getBoundingClientRect().left;
  const yearAt = (x) => pos + (x - M - skub) / px;
  root.addEventListener('pointerdown', (e) => {
    if (svar || e.button > 0 || e.target.closest('button, a')) return;
    anim = null;
    drag = { id: e.pointerId, x: e.clientX, from: pos, on: false, log: [[e.timeStamp, e.clientX]], t: e.target };
    if (year === null && fri(e)) { vaelg(yearAt(local(e))); drag.from = pos; drag.ny = true; }
  });
  root.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.on) {
      if (Math.abs(dx) < 5) return;
      if (year === null) { vaelg(yearAt(local(e))); drag.from = pos; drag.x = e.clientX; } else drag.x += Math.sign(dx) * 5;
      drag.on = true;
      root.setPointerCapture(drag.id);
      root.classList.add('i-haand');
    }
    let p = drag.from - (e.clientX - drag.x) / PX;
    if (p < MIN) p = MIN - (MIN - p) * 0.25;
    if (p > MAX) p = MAX + (p - MAX) * 0.25;
    pos = p;
    movedAt = performance.now();
    drag.log.push([e.timeStamp, e.clientX]);
    if (drag.log.length > 12) drag.log.shift();
    wake();
  });
  const up = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    root.classList.remove('i-haand');
    if (!d.on) {
      if (year === null) return;
      if (!d.ny && maal.contains(d.t) && e.type === 'pointerup') glide(yearAt(local(e)), 90);
      else glide(pos, 60);
      return;
    }
    const last = d.log.filter(([t]) => e.timeStamp - t < 90);
    const v = last.length > 1 ? (last.at(-1)[1] - last[0][1]) / Math.max(8, last.at(-1)[0] - last[0][0]) : 0;
    if (Math.abs(v) < 0.12) glide(pos, 60);
    else glide(pos - (v * 300) / PX, 300);
  };
  root.addEventListener('pointerup', up);
  root.addEventListener('pointercancel', up);
  maal.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 }[e.key];
    if (!step || svar) return;
    e.preventDefault();
    glide((year ?? 1900) + step, 60);
  });

  new ResizeObserver(size).observe(maal);
  document.fonts.ready.then(size);

  return {
    get year() { return year === null ? null : clamp(Math.round(pos), MIN, MAX); },
    // A year, or null: no year yet.
    set(y = null, andet = null) {
      spoerg = andet ?? tom;
      anim = null; svar = null; drag = null; aabner = null; skub = 0; satFra = null;
      year = y;
      sat = y === null ? 0 : 1;
      if (y !== null) { px = PX; pos = y; s = station(y); } else s = 0;
      win?.draw(s, { rest: true, sat });
      root.classList.remove('svaret', 'faerdig');
      text();
      size();
    },
    // Draws the measure together into its column, with her dot on it all the way. slut is
    // called when it stands.
    answer({ guess, year: right, now = false, slut = () => {} }) {
      const w = maal.getBoundingClientRect().width || W;
      const akse = svarAkse(w, guess, right);
      aabner = null;
      anim = null;
      // A house older than the measure stands at its beginning.
      const maal1 = clamp(right, MIN, MAX);
      svar = { guess, ret: right, akse, u: 0 };
      root.classList.add('svaret');
      size();
      const maalSkub = akse.x(right) - M;
      const last = () => {
        pos = maal1; px = akse.k; skub = maalSkub; year = right;
        svar.u = 1;
        iRo = true;
        root.classList.add('faerdig');
        text();
        draw();
        slut();
      };
      // The number says the right year at once; the measure draws together under it.
      year = right;
      text();
      if (now || still.matches) { last(); return; }
      skub = 0; px = PX; pos = guess;
      const t0 = performance.now();
      anim = { end: last, step(t) {
        const u = inOut(clamp((t - t0) / TID, 0, 1));
        pos = guess + (maal1 - guess) * u;
        px = PX * (akse.k / PX) ** u;
        skub = maalSkub * u;
        svar.u = Math.min(u, 0.9999);
        return u === 1;
      } };
      wake();
    },
    streg(ja) { if (ned !== ja) { ned = ja; draw(); } },
    size,
  };
}
