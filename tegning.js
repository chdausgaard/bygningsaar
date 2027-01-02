// Drawings of the forms, in the manner of the window (vindue.js): what the word means is dark,
// the rest of the building pale. One small oblique projection; measures in metres. They show
// the form only, never a year. Forms whose mark is the surface (walls, bands, base) have none:
// there the photograph says more. Key: feature/form, as in traits.js.
const BLAEK = '#1b1d1f', MOERK = '#53585b', GRAA = '#8d9497', VAEG = '#dfe3e5', SIDE = '#cbd1d4', HUL = '#fff', NABO = '#eef0f1', FUGE = '#a3aaad';
const LYST = ['#b9c0c3', '#cdd3d6', '#cdd3d6']; // a roof that is not what it is about
const P = ([x, y, z]) => [x * 0.88 + y * 0.46, -z + x * 0.1 - y * 0.27];
const flade = (pts, c) => ({ pts: pts.map(P), c });
// On the front wall (y = 0) and on a wall at x: a rectangle from (a, z) with width w and height h.
const front = (x, z, w, h, c, y = 0) => flade([[x, y, z], [x + w, y, z], [x + w, y, z + h], [x, y, z + h]], c);
const gavl = (x, y, z, d, h, c) => flade([[x, y, z], [x, y + d, z], [x, y + d, z + h], [x, y, z + h]], c);
const top = (x, y, z, w, d, c) => flade([[x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z]], c);
const kasse = (x, y, z, w, d, h, [f, s, t]) => [front(x, z, w, h, f, y), gavl(x + w, y, z, d, h, s), top(x, y, z + h, w, d, t)];
const vinduer = (L, etager, fag, { z0 = 0.9, eh = 3.1, w = 1.1, h = 1.7, x0 = 0, y = 0, c = HUL } = {}) => Array.from({ length: etager * fag }, (_, n) => front(x0 + (L / fag) * ((n % fag) + 0.5) - w / 2, z0 + eh * Math.floor(n / fag), w, h, c, y));
// A roof with the same profile all along: points (depth, height over the eaves); tones for the slopes that can be seen.
function laengde(L, D, H, profil, toner, { v = VAEG, s = SIDE } = {}) {
  const ud = [front(0, 0, L, H, v), flade([[L, 0, 0], ...profil.map(([y, z]) => [L, y, H + z]), [L, D, 0]], s)];
  toner.forEach((c, i) => { if (c) { const [a, b] = [profil[i], profil[i + 1]]; ud.push(flade([[0, a[0], H + a[1]], [L, a[0], H + a[1]], [L, b[0], H + b[1]], [0, b[0], H + b[1]]], c)); } });
  return ud;
}
const KBH = (D, h = 1.9, r = 1.9) => [[0, 0], [r, h], [D / 2, h + 0.1], [D - r, h], [D, 0]];
const kvist = (x, H, c = HUL, d = 0.55) => [front(x, H + 0.35, 1.1, 1.15, c, d)];
const L = 15, D = 10, H = 6.6;
const hus = (etager, fag, l = L, op = {}) => vinduer(l, etager, fag, op);

const vaeg = (h) => [front(0, 0, 15, h, VAEG), gavl(15, 0, 0, 3, h, SIDE)];
// A ground floor cut by grooves, so that it looks like blocks.
const furer = (l, h) => { const r = Math.round(h / 1.05); const b = 2.5; return [front(0, 0, l, h, MOERK), ...Array.from({ length: r - 1 }, (_, i) => front(0, (i + 1) * (h / r) - 0.06, l, 0.14, FUGE)), ...Array.from({ length: r }, (_, i) => Array.from({ length: 7 }, (_, n) => n * b + (i % 2 ? b : b / 2)).filter((x) => x < l - 0.3).map((x) => front(x, i * (h / r), 0.13, h / r, FUGE))).flat()]; };
const karnap = (z, h, etager, fag, op) => [...kasse(5.6, -1.5, z, 3.8, 1.5, h, [BLAEK, MOERK, GRAA]), ...vinduer(3.8, etager, fag, { x0: 5.6, y: -1.5, z0: z + 0.7, ...op })];
// A wall with a door behind each balcony, for a balcony is a place one walks out on.
const altanvaeg = () => [front(0, 0, 13, 9.6, VAEG), ...[0, 9].flatMap((x0) => vinduer(4, 3, 1, { x0, w: 1.5, h: 2 })), ...[0, 3.1, 6.2].map((z) => front(5.75, z + 0.1, 1.5, 2.5, HUL))];
const trae = (x, y, r = 1.7) => { const [X, Y] = P([x, y, 2.3]); return { c: '#b4bcbf', d: `M${X - r} ${Y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z` }; };

export const TEGNING = {
  'taget/0': () => [...laengde(L, D, H, KBH(D), [BLAEK, GRAA, GRAA]), ...hus(2, 5), ...[1, 2, 3].flatMap((i) => kvist(L / 5 * (i + 0.5) - 0.55, H, HUL, 0.9))],
  'taget/1': () => [...laengde(L, D, H, [[0, 0], [1, 2.7], [D / 2, 4.9], [D - 1, 2.7], [D, 0]], [BLAEK, MOERK]), ...hus(2, 5), ...[0, 1, 2, 3, 4].flatMap((i) => [front(L / 5 * (i + 0.5) - 0.55, H + 0.7, 1.1, 1.4, HUL, 0.3)])],
  'taget/2': () => { const h = 4.3, r = D / 2; return [front(0, 0, L, H, VAEG), gavl(L, 0, 0, D, H, SIDE), flade([[0, 0, H], [L, 0, H], [L - r, r, H + h], [r, r, H + h]], BLAEK), flade([[L, 0, H], [L, D, H], [L - r, r, H + h]], MOERK), ...hus(2, 5)]; },
  'taget/3': () => [front(0, 0, L, H + 0.7, VAEG), gavl(L, 0, 0, D, H + 0.7, SIDE), top(0, 0, H + 0.7, L, D, GRAA), front(0, H + 0.35, L, 0.35, BLAEK), gavl(L, 0, H + 0.35, D, 0.35, BLAEK), ...hus(2, 5)],
  'taarn/0': () => { const r = 2.1, cx = L - 1.3, h = H + 2.6, [X, Y] = P([cx, 0.6, 0]); const e = (z) => Y - z; const k = (c, d) => ({ d, c, ramme: [[X - r, e(h + 5.2)], [X + r, e(0) + 0.7]] });
    return [...laengde(L, D, H, KBH(D), LYST), ...hus(2, 4, L - 3.4), k(MOERK, `M${X - r} ${e(h)}V${e(0)}A${r} .7 0 0 0 ${X + r} ${e(0)}V${e(h)}Z`), ...[0.9, 4, 6.7].map((z) => k(HUL, `M${X - 0.55} ${e(z)}h1.1v${-1.6}h-1.1Z`)), k(BLAEK, `M${X - r - 0.25} ${e(h)}A${r + 0.25} .8 0 0 0 ${X + r + 0.25} ${e(h)}Q${X + 0.5} ${e(h + 2)} ${X} ${e(h + 5.2)}Q${X - 0.5} ${e(h + 2)} ${X - r - 0.25} ${e(h)}Z`)]; },
  'taarn/1': () => [...laengde(L, D, H, KBH(D), LYST), ...hus(2, 5), flade([[7.5, 0, H + 3.3], [10.1, 0, H + 1], [10.1, 1, H + 1], [7.5, 2.4, H + 3.3]], MOERK), flade([[4.9, 0, H], [10.1, 0, H], [10.1, 0, H + 1], [7.5, 0, H + 3.3], [4.9, 0, H + 1]], BLAEK), front(6.95, H + 0.6, 1.1, 1.6, HUL)],
  'skala/0': () => [...laengde(13, 9, 10, KBH(9), LYST), ...hus(3, 4, 13, { w: 1.5, h: 1.8, c: BLAEK })],
  'skala/1': () => [front(-7, 0, 7, 12.4, NABO), ...laengde(9, 9, 16, KBH(9), LYST), front(9, 0, 7, 13.2, NABO), ...hus(5, 3, 9, { w: 1.5, h: 1.8, c: BLAEK })],
  'skala/2': () => { const f = [VAEG, SIDE, MOERK], h = 5.4; const v = (l, x0, y) => vinduer(l, 4, 11, { x0, y, eh: 1.25, z0: 0.45, w: 0.9, h: 0.75 }); return [...kasse(0, 19, 0, 26, 4, h, f), ...kasse(0, 4, 0, 4, 15, h, f), top(4, 4, 0, 18, 15, '#e6e8e9'), front(4, 0, 18, h, VAEG, 19), ...vinduer(18, 4, 8, { x0: 4, y: 19, eh: 1.25, z0: 0.45, w: 0.9, h: 0.75 }), ...kasse(22, 4, 0, 4, 15, h, f), ...kasse(0, 0, 0, 26, 4, h, f), ...v(26, 0, 0)]; },
  'skala/3': () => { const f = [VAEG, SIDE, MOERK], h = 4.6; const blok = (y) => [...kasse(0, y, 0, 26, 4, h, f), ...vinduer(26, 3, 10, { y, eh: 1.4, z0: 0.5, w: 1, h: 0.85 })]; return [top(-2, -1.5, 0, 30, 53, '#e6e8e9'), ...blok(46), ...[4, 10, 17, 23].map((x) => trae(x, 36)), ...blok(23), ...[2, 8, 14, 21].map((x) => trae(x, 13)), ...blok(0)]; },
  'karnap/0': () => [...vaeg(13), ...furer(15, 4.2), ...hus(1, 5, 15, { z0: 1, h: 2 }), ...hus(3, 5, 15, { z0: 4.9 }), ...karnap(4.4, 6, 2, 2, { w: 1.2 }), flade([[5.4, -1.6, 10.4], [9.6, -1.6, 10.4], [8.7, 0, 11.8], [6.3, 0, 11.8]], BLAEK), flade([[9.6, -1.6, 10.4], [9.6, 0, 10.4], [8.7, 0, 11.8]], MOERK)],
  'karnap/1': () => [...vaeg(13.6), ...hus(4, 5, 15), ...karnap(3.3, 8.9, 3, 2, { w: 1.2 })],
  'karnap/2': () => [...vaeg(13.6), front(0, 0, 15, 1.1, GRAA), ...hus(4, 3, 15, { w: 2.4, h: 1.6, z0: 1.7 }), ...karnap(4.1, 8.6, 3, 1, { w: 3, h: 1.6 })],
  'altan/0': () => [...altanvaeg(), ...[3.2, 6.3].flatMap((z) => [...kasse(4.6, -1.5, z - 0.25, 3.8, 1.5, 0.25, [BLAEK, BLAEK, GRAA]), ...[0.3, 0.6, 0.9, 1.2, 1.5].map((d) => gavl(8.4, d - 1.5, z, 0.09, 1, BLAEK)), gavl(8.4, -1.5, z + 1, 1.5, 0.13, BLAEK), front(4.6, z + 1, 3.8, 0.13, BLAEK, -1.5), ...Array.from({ length: 11 }, (_, i) => front(4.6 + i * 0.371, z, 0.09, 1, BLAEK, -1.5))])],
  'altan/1': () => [...altanvaeg(), ...[3.2, 6.3].flatMap((z) => [...kasse(4.6, -1.5, z - 0.25, 3.8, 1.5, 1.3, [BLAEK, MOERK, BLAEK]), top(4.85, -1.3, z + 1.05, 3.3, 1.3, GRAA)])],
  'altan/2': () => [front(0, 0, 13, 9.6, VAEG), ...[0, 9].flatMap((x0) => vinduer(4, 3, 1, { x0, w: 1.5, h: 2 })), ...[0, 3.1, 6.2].flatMap((z) => { const a = z + 0.25, o = z + 2.95; return [front(4.5, a, 4, o - a, MOERK), flade([[4.5, 0, a], [4.5, 1.3, a], [4.5, 1.3, o - 0.42], [4.5, 0, o]], GRAA), front(5.5, a + 0.3, 1.5, 1.95, HUL, 1.3), front(4.5, a, 4, 1.05, BLAEK)]; })],
  'kvaderpuds/0': () => [front(0, 0, 15, 11, VAEG), ...furer(15, 4.2), ...vinduer(15, 1, 4, { z0: 1, h: 2.1, w: 1.4 }), ...vinduer(15, 2, 4, { z0: 5.2, h: 1.8 })],
};
/** One drawing as an SVG, fitted to w × h and standing on its lower edge; '' if there is none. */
export function tegning(noegle, w, h) {
  const l = TEGNING[noegle]?.();
  if (!l) return '';
  const pts = l.flatMap((e) => e.pts ?? e.ramme ?? []);
  const [xs, ys] = [0, 1].map((i) => pts.map((p) => p[i]));
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.min(w / (x1 - x0), h / (y1 - y0));
  const n = (v) => Math.round(v * 100) / 100;
  return `<svg class="tegning" aria-hidden="true" width="${n((x1 - x0) * k)}" height="${n((y1 - y0) * k)}" viewBox="${n(x0)} ${n(y0)} ${n(x1 - x0)} ${n(y1 - y0)}">${l.map((e) => `<path style="fill:${e.c};stroke:none" d="${e.d ?? `M${e.pts.map((p) => p.map(n).join(' ')).join('L')}Z`}"/>`).join('')}</svg>`;
}
/** The drawing that belongs to a clue: bays are one clue, drawn as the plainest of them. */
export const noegleAf = (t) => (t.trait === 'karnap' ? 'karnap/1' : `${t.trait}/${t.stage}`);
