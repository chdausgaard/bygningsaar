// The window. One set of measures (in metres) per type; everything between two
// types is the same joinery with other measures, so bars slide and the opening
// changes proportion. Nothing fades.
//
// Parts, from outside and in: karm (frame, fixed in the wall), lodpost and
// tværpost (mullion, transom), ramme (casement), sprosse (glazing bar), rude.

const KARM = 0.052;
const RAMME = 0.046;
const BUND = 0.062; // the lowest rail is taller: it carries the drip mould
const SPROSSE = 0.027;

// w, h     opening
// m1, m2   mullions, centre as a share of the clear width; 1 is behind the right frame
// t        mullion thickness
// k, kt    transom: centre as a share of the clear height, thickness
// kr       casement rails at the transom: 1 two casements above each other, 0 one
// tv, th   glazing bars in the upper lights; 0 and 1 are behind the casement
// bh       glazing bar in the lower lights
const MAAL = {
  // ref_vinduer_0_1: opening 0.57 wide to 1 high, transom a third down.
  dannebrog: { w: 1.04, h: 1.84, m1: 0.5, m2: 1, t: 0.058, k: 0.335, kt: 0.066, kr: 1, tv: 0, th: 0, bh: 1 },
  // ref_taarn_1_1 (1907): four small panes in each upper casement, large panes below.
  smaa: { w: 1.1, h: 1.66, m1: 0.5, m2: 1, t: 0.058, k: 0.36, kt: 0.066, kr: 1, tv: 0.5, th: 0.5, bh: 1 },
  // ref_vinduer_2_1 (1927): two casements with three equal panes each.
  seks: { w: 1.14, h: 1.44, m1: 0.5, m2: 1, t: 0.05, k: 0.3355, kt: SPROSSE, kr: 0, tv: 0, th: 0, bh: 0.5 },
  // ref_vinduer_3_4 (1934): three undivided casements, wider than high.
  bred: { w: 1.98, h: 1.24, m1: 1 / 3, m2: 2 / 3, t: 0.05, k: 0, kt: SPROSSE, kr: 0, tv: 0, th: 0, bh: 1 },
  // From the 1950s to 1979. The source says only large panes and simple details; one fixed
  // pane and a narrow casement is my reading of it.
  rude: { w: 1.98, h: 1.38, m1: 0.27, m2: 1, t: 0.05, k: 0, kt: SPROSSE, kr: 0, tv: 0, th: 0, bh: 1 },
};

// Stations along the years. At two of them both kinds were built, and both stand: 1895 to
// 1900, where the spans in the data overlap, and the 1950s, where the sources do.
const STATION = ['dannebrog', 'begge', 'smaa', 'seks', 'bred', 'baade', 'rude', 'intet'];
export const NAVN = {
  dannebrog: 'Dannebrogsvindue',
  begge: 'Dannebrog og små ruder',
  smaa: 'Små ruder over store',
  seks: 'Seks lige store ruder',
  bred: 'Bredt vindue i tre fag',
  baade: 'Bredt i tre fag og stor rude',
  rude: 'Én stor rude',
  intet: '',
};
// From 1980 there is no source, so there is no window and no word about one.
const FRA = [1850, 1895, 1901, 1915, 1930, 1950, 1960, 1980];
export const INTET = 7;
// While the finger moves, a change is spread over some years of travel.
const VEJ = [[1890.5, 1895], [1900, 1904], [1911, 1915.5], [1926, 1930.5], [1945.5, 1950], [1959, 1963], [1976, 1980.5]];

export const station = (year) => FRA.findLastIndex((y) => year >= y);
// What may be said of the drawing: it is the kind of the year, never this house's own.
export const vinduesord = (year) => {
  const s = station(year);
  return s < 0 || s === INTET ? '' : s === 1 || s === 5 ? `Typiske vinduer i ${year}` : `Typisk vindue i ${year}`;
};
export const typeAt = (year) => STATION[Math.max(0, station(year))];
const ease = (t) => t * t * (3 - 2 * t);
export function gliding(pos) {
  let s = 0;
  for (const [a, b] of VEJ) s += ease(Math.min(1, Math.max(0, (pos - a) / (b - a))));
  return s;
}

const mix = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, a[k] + (b[k] - a[k]) * t]));

// The windows that stand at station s: [{ x, m }] from left to right, in metres
// from the right edge, the one behind first.
const GAB = 0.13;
// A new kind comes out from behind the old one, taking its own form on the way.
const frem = (gl, ny, t) => {
  const b = mix(gl, ny, t);
  return [{ x: -b.w, m: b }, { x: -b.w - (gl.w + GAB) * t - (gl.w - b.w) * (1 - t), m: gl }];
};
// The old one goes in behind the new.
const bort = (gl, ny, t) => [{ x: -ny.w - (gl.w + GAB) * (1 - t), m: mix(gl, ny, t) }, { x: -ny.w, m: ny }];
const en = (m) => [{ x: -m.w, m }];
function stand(s) {
  const { dannebrog: A, smaa: B, seks: C, bred: D, rude: E } = MAAL;
  if (s <= 0) return en(A);
  if (s < 1) return frem(A, B, s);
  if (s < 2) return bort(A, B, s - 1);
  if (s < 3) return en(mix(B, C, s - 2));
  if (s < 4) return en(mix(C, D, s - 3));
  if (s === 4) return en(D);
  if (s < 5) return frem(D, E, s - 4);
  if (s < 6) return bort(D, E, s - 5);
  return en(E);
}

// The same window with its glazing bars still behind the casements.
const udenSprosser = (m) => (m.kr > 0.5 ? { ...m, tv: 0, th: 0 } : { ...m, k: 0, bh: 1 });

const rect = (x0, y0, x1, y1) => (x1 - x0 > 0.01 && y1 - y0 > 0.01 ? `M${x0} ${y0}H${x1}V${y1}H${x0}Z` : '');

// The same rectangle the other way round: cuts a hole when filled by winding.
const aftryk = (x0, y0, x1, y1) => `M${x0} ${y0}V${y1}H${x1}V${y0}Z`;

// Paths for one window. x is the left edge in px, the sill stands on y = base.
function joinery(m, x, base, s, q) {
  const X = (v) => q(x + v * s);
  const Y = (v) => q(base - (m.h - v) * s);
  const iw = m.w - 2 * KARM;
  const ih = m.h - 2 * KARM;
  const out = rect(X(0), Y(0), X(m.w), Y(m.h));
  let glas = '';
  let fuger = '';
  const t = m.t / 2;
  const c1 = KARM + m.m1 * iw;
  // The last stretch takes the mullion in behind the right frame.
  const c2 = KARM + m.m2 * iw + t * Math.max(0, (m.m2 - 0.9) / 0.1);
  const right = m.w - KARM;
  const cols = [[KARM, c1 - t], [Math.max(KARM, c1 + t), Math.min(right, c2 - t)], [Math.min(right, c2 + t), right]];
  // The transom slides up behind the top rail when k goes to 0.
  const ky = KARM + m.k * ih - (1 - Math.min(1, m.k / 0.1)) * m.kt;
  const top = [KARM, Math.max(KARM, ky - m.kt / 2)];
  const low = [Math.max(KARM, ky + m.kt / 2), m.h - KARM];
  const split = (a, b, p) => {
    const c = a - SPROSSE / 2 + p * (b - a + SPROSSE);
    return [[a, Math.min(b, c - SPROSSE / 2)], [Math.max(a, c + SPROSSE / 2), b]];
  };
  const fag = []; // one entry per casement: its place, its hinge side and its panes
  for (const [x0, x1] of cols) {
    if (x1 - x0 < 0.01) continue;
    const g0 = x0 + RAMME;
    const g1 = x1 - RAMME;
    const mirror = x0 + x1 < m.w ? 1 - m.tv : m.tv;
    const rail = RAMME * m.kr;
    const upper = [top[0] + RAMME, top[1] - rail];
    const lower = [Math.max(low[0] + rail, KARM + RAMME), low[1] - BUND];
    const oppe = split(g0, g1, mirror).flatMap(([a, b]) => split(upper[0], upper[1], m.th).map(([c, d]) => [a, c, b, d]));
    const nede = split(lower[0], lower[1], m.bh).map(([c, d]) => [g0, c, g1, d]);
    for (const [a, c, b, d] of [...oppe, ...nede]) glas += rect(X(a), Y(c), X(b), Y(d));
    const side = x0 + x1 <= m.w + 0.01 ? x0 : x1;
    if (m.kr > 0.5) fag.push({ r: [x0, top[0], x1, top[1]], side, ruder: oppe }, { r: [x0, low[0], x1, low[1]], side, ruder: nede });
    else fag.push({ r: [x0, KARM, x1, m.h - KARM], side, ruder: [...oppe, ...nede] });
    if (m.kr > 0.02) fuger += rect(X(x0), Y(top[0]), X(x1), Y(top[1])) + rect(X(x0), Y(low[0]), X(x1), Y(low[1]));
    else fuger += rect(X(x0), Y(KARM), X(x1), Y(m.h - KARM));
  }
  return { out, glas, fuger, fag, X, Y, c1, c2, ky };
}

// The window on its way in, in the order of the work: the frame comes up from the line,
// the posts slide in from it, the casements are hung on their sides and closed, and the
// glazing bars slide to their places. Until a casement closes one looks through the frame.
function opbygning(e, x, base, s, q, sat) {
  const m = e.m;
  const op = del(sat, 0, 0.36);
  const post = del(sat, 0.28, 0.56);
  const luk = del(sat, 0.48, 0.8);
  const sp = del(sat, 0.74, 1);
  const p = joinery(mix(udenSprosser(m), m, sp), x, base, s, q);
  const { X, Y } = p;
  const ned = (1 - op) * m.h; // how far below its place the frame still is
  let trae = rect(X(0), Y(ned), X(m.w), Y(m.h + ned)) + aftryk(X(KARM), Y(KARM + ned), X(m.w - KARM), Y(m.h - KARM + ned));
  let fuger = rect(X(KARM), Y(KARM + ned), X(m.w - KARM), Y(m.h - KARM + ned));
  let glas = '';
  if (post > 0) {
    const t = m.t / 2;
    const c1 = KARM - t + (p.c1 - KARM + t) * post;
    trae += rect(X(Math.max(KARM, c1 - t)), Y(KARM), X(c1 + t), Y(m.h - KARM));
    if (m.m2 < 1) { const c2 = m.w - KARM + t + (p.c2 - m.w + KARM - t) * post; trae += rect(X(c2 - t), Y(KARM), X(Math.min(m.w - KARM, c2 + t)), Y(m.h - KARM)); }
    if (m.kr > 0.5) { const y = KARM - m.kt / 2 + (p.ky - KARM + m.kt / 2) * post; trae += rect(X(KARM), Y(Math.max(KARM, y - m.kt / 2)), X(m.w - KARM), Y(y + m.kt / 2)); }
  }
  if (luk > 0) for (const { r, side, ruder } of p.fag) {
    const H = (v) => X(side + (v - side) * luk);
    const [a, b] = [H(r[0]), H(r[2])];
    trae += rect(a, Y(r[1]), b, Y(r[3]));
    fuger += rect(a, Y(r[1]), b, Y(r[3]));
    for (const g of ruder) glas += rect(H(g[0]), Y(g[1]), H(g[2]), Y(g[3]));
  }
  return { trae, glas, fuger };
}

const NS = 'http://www.w3.org/2000/svg';
const el = (name, cls, parent) => {
  const e = document.createElementNS(NS, name);
  if (cls) e.setAttribute('class', cls);
  parent.append(e);
  return e;
};
const del = (t, a, b) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return 1 - (1 - u) ** 3; };
let klip = 0;

// Draws into an <svg class="vindue">. scale is px per metre, the same for all types.
// draw(s, { rest, sat }): s is the station; sat is how far the window has been built,
// 0 nothing, 1 in place.
// plads: the width there is. Two broad windows need more, and then both are drawn smaller.
// stak: where the place is narrow, two kinds from the same years stand above each other.
export function makeVindue(svg, { scale: fuld = 64, width = 153, height = 120, align = 'right', fit = false, plads = 168, stak = false } = {}) {
  const hoejt = (list) => Math.max(0.1, ...list.map((e) => (e.y ?? 0) + e.m.h));
  const maal = (list) => (fit ? fuld : Math.min(fuld, plads / -Math.min(-0.1, ...list.map((e) => e.x)), stak ? (height - 1) / hoejt(list) : fuld));
  const over = (a, b) => { const x = -Math.max(a.w, b.w); return [{ x, y: 0, m: b }, { x, y: b.h + GAB, m: a }]; };
  const staar = (s) => (stak && s === 1 ? over(MAAL.dannebrog, MAAL.smaa) : stak && s === 5 ? over(MAAL.bred, MAAL.rude) : stand(s));
  const bred = (w) => {
    width = w;
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.setAttribute('width', width);
  };
  bred(width);
  svg.setAttribute('height', height);
  svg.setAttribute('aria-hidden', 'true');
  const sets = [0, 1].map(() => {
    const id = `aabning${klip += 1}`;
    const g = el('g', '', svg);
    const c = el('clipPath', '', g);
    c.id = id;
    const maske = el('path', '', c);
    const ydre = el('g', '', g);
    const ind = el('g', '', ydre);
    return { g, maske, ydre, id, ind, trae: el('path', 'trae', ind), glas: el('path', 'glas', ind), fuger: el('path', 'fuge', ind), kant: el('path', 'kant', ind) };
  });
  const dpr = Math.max(2, Math.min(3, window.devicePixelRatio || 2));
  const crisp = (v) => Math.round(v * dpr) / dpr;
  let last = null;
  function draw(s, { rest = false, sat = 1 } = {}) {
    const key = `${s}|${rest}|${sat}`;
    if (key === last) return;
    last = key;
    const q = rest ? crisp : (v) => Math.round(v * 100) / 100;
    const ned = Math.max(0, s - 6); // after 1979 it goes back down behind the line
    const list = ned < 1 ? staar(s) : [];
    const wide = -Math.min(0, ...list.map((e) => e.x));
    const scale = maal(list);
    if (fit) bred(Math.ceil(wide * scale) + 1);
    const right = align === 'right' ? width - 0.5 : align === 'left' ? wide * scale + 0.5 : (width + wide * scale) / 2;
    sets.forEach((set, i) => {
      const e = list[i];
      const base = height - 0.5 - (e?.y ?? 0) * scale;
      if (!e) { set.g.setAttribute('display', 'none'); return; }
      set.g.removeAttribute('display');
      const x = right + e.x * scale;
      const p = sat < 1 ? opbygning(e, x, base, scale, q, sat) : joinery(e.m, x, base, scale, q);
      set.trae.setAttribute('d', p.trae ?? p.out);
      set.glas.setAttribute('d', p.glas);
      set.fuger.setAttribute('d', p.fuger);
      set.kant.setAttribute('d', p.out ?? '');
      set.ind.setAttribute('transform', `translate(0 ${q(ned * (e.m.h * scale + 1))})`);
      if (sat === 1 && !ned) { set.ydre.removeAttribute('clip-path'); return; }
      // The frame comes up from behind the line, inside the measure of its own opening.
      set.maske.setAttribute('d', rect(q(x), q(base - e.m.h * scale), q(x + e.m.w * scale), q(base)));
      set.ydre.setAttribute('clip-path', `url(#${set.id})`);
    });
  }
  // The height of what stands at station s, in px.
  const hoejde = (s) => { const l = staar(s); return hoejt(l) * maal(l); };
  return { draw, hoejde };
}
