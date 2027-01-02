// Mine bygninger: every house she has dated, as its footprint, all at one scale and north
// up, in the order of their years. Few stand large, each at its own year; many by decade,
// packed as a town packs.
import { D, $, still, stort, TAL, adresse, afstand, byen, gættet, sti, kasse } from './faelles.js';

// Each house goes into the first place where its outline fits.
function pak(list, W, S) {
  const g = 2; const luft = 7;
  const sp = Math.floor(W / g);
  const taget = [];
  const cv = document.createElement('canvas');
  const c = cv.getContext('2d', { willReadFrequently: true });
  let H = 0;
  for (const h of list) {
    const w = Math.ceil((h.w * S + luft) / g); const t = Math.ceil((h.h * S + luft) / g);
    cv.width = w; cv.height = t;
    c.setTransform(S / g, 0, 0, S / g, luft / 2 / g - (h.b[0] * S) / g, luft / 2 / g - (h.b[1] * S) / g);
    const o = new Path2D(h.ydre);
    c.fill(o); c.lineWidth = luft / S; c.stroke(o);
    const px = c.getImageData(0, 0, w, t).data;
    const felter = [];
    for (let y = 0; y < t; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 40) felter.push([x, y]);
    const frit = (X, Y) => felter.every(([x, y]) => !taget[Y + y]?.[X + x]);
    plads: for (let Y = 0; ; Y++) for (let X = 0; X + w <= sp + 1; X++) if (frit(X, Y)) {
      for (const [x, y] of felter) (taget[Y + y] ??= new Uint8Array(sp + 2))[X + x] = 1;
      h.x = X * g + luft / 2; h.y = Y * g + luft / 2;
      H = Math.max(H, h.y + h.h * S);
      break plads;
    }
  }
  return Math.ceil(H) + 1;
}

export function mineModul({ visPaaKort }) {
  const side = $('#mine');
  side.innerHTML = `<div class="rulle"><div class="mine-top"><h1></h1><p></p></div><div class="by"></div></div>
    <div class="kortkort"><svg class="sted" aria-hidden="true"></svg><button type="button" class="ikon luk" aria-label="Luk"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="huslinje"><div><h2></h2><p></p></div><button type="button" class="link">Vis på kortet</button></div></div>`;
  const rulle = $('.rulle', side);
  const town = $('.by', side);
  const kort = $('.kortkort', side);
  let by = null;
  let hs = [];
  let valgt = null;
  let tegnet = '';

  // Where it lies: the houses around it, hers in its colour.
  function sted(h) {
    const svg = $('.sted', kort);
    const W = side.clientWidth; const H = 176; const S = 1.9;
    const cx = (h.b[0] + h.b[2]) / 2; const cy = (h.b[1] + h.b[3]) / 2;
    const k = Math.min(S, (H - 28) / h.h, (W - 40) / h.w);
    const r = [W / 2 / k + 60, H / 2 / k + 60];
    const naer = by.alle.filter((f) => { const b = f.kasse ??= kasse([f]); return b[2] > cx - r[0] && b[0] < cx + r[0] && b[3] > cy - r[1] && b[1] < cy + r[1] && f.properties.id !== h.id; });
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('width', W); svg.setAttribute('height', H);
    svg.innerHTML = `<g transform="translate(${W / 2} ${H / 2}) scale(${k}) translate(${-cx} ${-cy})"><path class="andre" d="${sti(naer)}"/><path class="hendes" d="${h.d}" style="--t:${by.tone(h.year)}"/></g>`;
  }
  function vaelg(h) {
    valgt = h && h !== valgt ? h : null;
    side.classList.toggle('valgt', !!valgt);
    for (const x of hs) x.el.classList.toggle('mig', x === valgt);
    kort.inert = !valgt;
    if (!valgt) return;
    sted(valgt);
    $('h2', kort).textContent = valgt.year;
    $('p', kort).innerHTML = `${adresse(valgt.address)}<br>Dit gæt ${valgt.guess}${valgt.guess === valgt.year ? '' : `, ${afstand(valgt.guess, valgt.year)}`}`;
    // The house itself stays in sight above the card.
    const r = valgt.el.getBoundingClientRect();
    const over = r.bottom + 16 - (side.getBoundingClientRect().bottom - kort.offsetHeight);
    if (over > 0) rulle.scrollBy({ top: over, behavior: still.matches ? 'auto' : 'smooth' });
  }

  function tegn() {
    const ids = [...by.afId.keys()].filter((id) => D.huse.has(id) && gættet(id) !== null);
    const key = `${ids.join()}|${side.clientWidth}`;
    if (key === tegnet) return;
    tegnet = key;
    if (valgt) vaelg(null);
    hs = ids.map((id) => {
      const dele = by.afId.get(id);
      const { aar: year, adresse: address } = D.huse.get(id);
      const b = kasse(dele);
      return { id, year, address, guess: gættet(id), b, w: b[2] - b[0], h: b[3] - b[1], d: sti(dele), ydre: sti(dele, true) };
    }).sort((a, b) => a.year - b.year || b.w * b.h - a.w * a.h);
    const n = hs.length;
    const faa = n < 9;
    const fejl = hs.map((h) => Math.abs(h.year - h.guess)).sort((a, b) => a - b);
    $('h1', side).textContent = !n ? 'Mine bygninger' : n === 1 ? 'Én bygning' : `${TAL[n] ? stort(TAL[n]) : n.toLocaleString('da-DK')} bygninger`;
    $('.mine-top p', side).textContent = !n ? 'Her kommer de bygninger, du har dateret.' : faa ? '' : `Halvdelen af dine gæt er højst ${fejl[Math.floor((n - 1) / 2)]}\u00a0år ved siden af`;
    const grupper = new Map();
    for (const h of hs) { const k = faa ? h.year : Math.floor(h.year / 10) * 10; if (grupper.has(k)) grupper.get(k).push(h); else grupper.set(k, [h]); }
    if (!n) { town.replaceChildren(); return; }

    const W = side.clientWidth - 20 - 60 - 20;
    const areal = hs.reduce((s, h) => s + h.w * h.h, 0);
    const S0 = Math.min(Math.sqrt(((faa ? 0.62 * 520 : 0.6 * 1100) * W) / areal), W / Math.max(...hs.map((h) => h.w)), faa ? 4.4 : 2.4);
    // The first screen ends between two decades, never through a house: try a few sizes
    // close to the one that fits, and spread what is left over between the rows.
    const plads = rulle.clientHeight - town.offsetTop - 12;
    const LUFT = faa ? 28 : 20;
    let bedst = null;
    for (const f of n > 120 ? [1] : [1, 0.96, 0.92, 0.88, 0.84, 1.04]) {
      const S = Math.min(S0 * f, W / Math.max(...hs.map((h) => h.w)));
      const hoej = [...grupper.values()].map((l) => pak(l, W, S));
      let sum = 0; let m = 0;
      while (m < hoej.length && sum + hoej[m] <= plads) { sum += hoej[m] + LUFT; m += 1; }
      const alt = m === hoej.length;
      const luft = alt || !m ? LUFT : LUFT + Math.max(0, plads + 12 - sum) / m;
      const point = alt ? 0 : m ? luft : 999;
      if (!bedst || point < bedst.point - 2) bedst = { S, luft: Math.min(luft, 64), point, pos: hs.map((h) => [h.x, h.y]), hoej };
      if (bedst.point <= LUFT + 6) break;
    }
    const { S, luft, pos, hoej } = bedst;
    hs.forEach((h, i) => { [h.x, h.y] = pos[i]; });
    town.style.rowGap = `${luft}px`;
    town.innerHTML = [...grupper].map(([k, l], i) => `<h2>${k}</h2><svg width="${W}" height="${hoej[i]}" role="group" aria-label="${k}">${l.map((h) =>
      `<path data-id="${h.id}" role="button" tabindex="0" aria-label="${adresse(h.address)}, ${h.year}" d="${h.d}" transform="translate(${h.x - h.b[0] * S} ${h.y - h.b[1] * S}) scale(${S})" style="--t:${by.tone(h.year)}"/>`).join('')}</svg>`).join('');
    for (const h of hs) h.el = $(`[data-id="${h.id}"]`, town);
  }

  // A touch beside a small house takes the nearest one within 22 px.
  rulle.addEventListener('click', (e) => {
    const eget = e.target.closest('[data-id]');
    if (eget) { vaelg(hs.find((h) => h.el === eget)); return; }
    const naer = hs.map((h) => { const r = h.el.getBoundingClientRect(); return [Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom)), h]; }).sort((a, b) => a[0] - b[0])[0];
    vaelg(naer?.[0] <= 22 ? naer[1] : null);
  });
  town.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.dataset.id) vaelg(hs.find((h) => h.el === e.target)); });
  $('.luk', kort).addEventListener('click', () => vaelg(null));
  $('.link', kort).addEventListener('click', () => visPaaKort(valgt.id));

  // The card follows the finger down and away.
  let træk = null;
  kort.addEventListener('pointerdown', (e) => { if (!e.target.closest('button')) { træk = { y: e.clientY, d: 0, t: e.timeStamp }; kort.setPointerCapture(e.pointerId); kort.style.transition = 'none'; } });
  kort.addEventListener('pointermove', (e) => { if (træk) { træk.d = Math.max(0, e.clientY - træk.y); kort.style.transform = `translateY(${træk.d}px)`; } });
  for (const n of ['pointerup', 'pointercancel']) kort.addEventListener(n, (e) => {
    if (!træk) return;
    const { d, t } = træk;
    træk = null;
    kort.style.transition = ''; kort.style.transform = '';
    if (d > kort.offsetHeight / 3 || (d > 24 && d / Math.max(1, e.timeStamp - t) > 0.5)) vaelg(null);
  });

  return {
    async vis() {
      try { by ??= await byen(); tegn(); } catch { $('.mine-top p', side).textContent = 'Bygningerne kunne ikke hentes. Tryk på Mine bygninger igen.'; }
    },
  };
}
