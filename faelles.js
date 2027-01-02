// What the screens share: the page, her memory, text, photographs, features and the town.
import { OPPEFRA } from './udsnit.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const still = matchMedia('(prefers-reduced-motion: reduce)');
export const UD = 'cubic-bezier(0.23, 1, 0.32, 1)';

// The data, from data.js: houses, features, the exercise, pictures. Set once at the start.
export let D = null;
export const brug = (d) => { D = d; MIDT = d.start.center; LAENGDE = 111320 * Math.cos((MIDT[1] * Math.PI) / 180); };

// ---------------------------------------------------------------- memory
// Everything she has under way: where she is, the two houses that may be open (one in the
// quiz, one from the map), a year not yet answered, the clues, the map's place, her guesses.
// velkommen: how far she is in the welcome (its address), true when she has been through it.
const KEY = 'bygningsaar-ny-1';
const gemt = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
export const state = { rute: '#quiz', quiz: null, hus: null, svar: {}, kort: null, velkommen: null, ...gemt };
export const gem = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode */ } };
addEventListener('pagehide', gem);
document.addEventListener('visibilitychange', () => { if (document.hidden) gem(); });
// Her guess at a house: made here, or in the app she used before.
export const gættet = (id) => state.svar[id] ?? D.tidligere.get(id) ?? null;

// ---------------------------------------------------------------- text
export const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const stort = (t) => t.charAt(0).toUpperCase() + t.slice(1);
// The data's sentences as they are, with Danish punctuation and no-break spaces.
export const dansk = (t) => esc(stort(String(t).replace(/^Fælde: /, '')))
  .replace(/ — /g, ' – ').replace(/ &amp; /g, ' og ').replace(/'/g, '’')
  .replace(/(\d)\. verdenskrig/g, '$1.\u00a0verdenskrig').replace(/(\d)\. sal/g, '$1.\u00a0sal').replace(/(\d) (etager|fag|år)/g, '$1\u00a0$2')
  .replace(/\bca\. (\d)/g, 'ca.\u00a0$1').replace(/(\d)–(\d)/g, '$1\u2060–\u2060$2');
export const navn = (t) => dansk(t).replace(/^\+ /, 'Med ').replace('Med Kvader', 'Med kvader').replace('Med Støbt', 'Med støbt').replace(' / ', ' eller ');
export const spand = ([a, b]) => `${a}\u2060–\u2060${b}`;
export const adresse = (t) => esc(t).replace(/ (\S+)$/, '\u00a0$1');
export const TAL = ['nul', 'ét', 'to', 'tre', 'fire', 'fem', 'seks', 'syv', 'otte', 'ni', 'ti'];
// How far off her year was.
export const afstand = (gæt, år) => {
  const d = Math.abs(gæt - år);
  return d === 0 ? 'Det rigtige år' : `${d}\u00a0år for ${gæt < år ? 'tidligt' : 'sent'}`;
};
// Who a photograph is from. The pictures from the air have their name in the file.
export const aer = (p) => {
  const fil = p.file ?? p;
  const kendt = p.file ? p : D.traek.flatMap((t) => t.stages.flatMap((s) => s.photos)).find((x) => x.file === fil);
  return /_(oblique|nadir|skraa)\./.test(fil) || kendt?.is_aerial ? 'Klimadatastyrelsen' : 'Slots- og Kulturstyrelsen';
};

// ---------------------------------------------------------------- photographs
// The box has its size from the start; the picture comes in when it is fetched and decoded.
const klip = (c) => (c ? `--x:${c.x}%;--y:${c.y}%;--z:${c.z}` : '');
export const fotoHtml = (fil, alt, c, lazy = true) =>
  `<img data-fil="${esc(fil)}" alt="${esc(alt)}" style="${klip(c)}"${lazy ? ' data-lazy' : ''}>`;
async function hent(img) {
  img.dataset.i = '1';
  const boks = img.parentElement;
  try {
    img.src = await D.billede(img.dataset.fil);
    await img.decode();
    img.classList.add('klar');
    boks.classList.add('hentet');
  } catch {
    if (!img.isConnected) return;
    img.removeAttribute('src');
    delete img.dataset.i;
    if (!$('.mangler', boks)) boks.insertAdjacentHTML('beforeend', '<span class="mangler" role="button" tabindex="0">Billedet kunne ikke hentes. <u>Prøv igen</u></span>');
  }
}
const seer = new IntersectionObserver((list) => {
  for (const e of list) if (e.isIntersecting) { seer.unobserve(e.target); hent(e.target); }
}, { rootMargin: '400px 300px' });
export const tænd = (root) => $$('img[data-fil]:not([data-i])', root).forEach((i) => (i.hasAttribute('data-lazy') ? seer.observe(i) : hent(i)));
export const forud = (fil) => { if (fil) D.billede(fil).catch(() => {}); };
document.addEventListener('click', (e) => {
  const m = e.target.closest('.foto .mangler');
  if (!m) return;
  e.preventDefault();
  e.stopPropagation();
  const boks = m.parentElement;
  m.remove();
  const img = $('img[data-fil]', boks);
  if (img) hent(img); else boks.dispatchEvent(new CustomEvent('igen', { bubbles: true }));
}, true);

// ---------------------------------------------------------------- features against a year
// Three things to look up at, for a house whose features are not known: those that say most
// about its year. All features stand on some house; they are gathered from there. Nothing
// about height, block or balcony: it would be wrong for too many of these houses.
const IKKE = ['skala', 'altan'];
let alle = null;
export function typiske(y) {
  alle ??= [...new Map([...D.huse.values()].flatMap((h) => h.spor).map((t) => [t.noegle, t])).values()];
  const bredt = (t) => t.kerne[1] - t.kerne[0];
  return alle.filter((t) => !IKKE.includes(t.trait) && t.kerne[0] <= y && y <= t.kerne[1]).sort((a, b) => bredt(a) - bredt(b))
    .filter((t, i, l) => l.findIndex((x) => x.trait === t.trait) === i).slice(0, 3)
    .sort((a, b) => OPPEFRA.indexOf(a.trait) - OPPEFRA.indexOf(b.trait));
}

// ---------------------------------------------------------------- the town
// Dark is old. The tones are spread over the years that occur, not over the calendar.
const TONER = [[43, 8, 15], [84, 28, 37], [122, 56, 64], [162, 95, 100], [211, 176, 175], [239, 225, 223]];
let by = null;
export const byen = () => (by ??= D.by().then((d) => {
  const y = [...D.huse.values()].map((h) => h.aar).sort((a, b) => a - b);
  let sidst = 0;
  const trin = [0.02, 0.25, 0.5, 0.72, 0.88, 0.99].map((q) => { sidst = Math.max(sidst + 1, y[Math.floor(q * (y.length - 1))]); return sidst; });
  const rgb = (c) => `rgb(${c.map(Math.round).join(',')})`;
  const tone = (år) => {
    const i = Math.max(0, Math.min(trin.length - 2, trin.findLastIndex((t) => år >= t)));
    const u = Math.max(0, Math.min(1, (år - trin[i]) / (trin[i + 1] - trin[i])));
    return rgb(TONER[i].map((c, k) => c + (TONER[i + 1][k] - c) * u));
  };
  const afId = new Map();
  for (const b of d.features) { const l = afId.get(b.properties.id); if (l) l.push(b); else afId.set(b.properties.id, [b]); }
  return { alle: d.features, afId, tone, udtryk: ['interpolate', ['linear'], ['get', 'aar'], ...trin.flatMap((a, i) => [a, rgb(TONER[i])])], lyst: trin[3] + (trin[4] - trin[3]) * 0.3 };
}).catch((e) => { by = null; throw e; }));
// Metres east and south of the middle of the area, close enough at this size.
let MIDT = [0, 0];
let LAENGDE = 1;
export const meter = ([x, y]) => [(x - MIDT[0]) * LAENGDE, (MIDT[1] - y) * 111320];
export const punkt = ([x, y]) => [MIDT[0] + x / LAENGDE, MIDT[1] - y / 111320];
// How many metres a pixel of the map is at zoom 0.
export const meterPrPixel = () => (40075016.7 * Math.cos((MIDT[1] * Math.PI) / 180)) / 512;
export const ringe = (f) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates);
export const sti = (dele, kunYdre) => dele.flatMap(ringe).flatMap((p) => (kunYdre ? [p[0]] : p))
  .map((r) => `M${r.map((q) => meter(q).map((v) => v.toFixed(1)).join(' ')).join('L')}Z`).join('');
export const kasse = (dele) => {
  const p = dele.flatMap(ringe).flatMap((r) => r[0]).map(meter);
  const xs = p.map((q) => q[0]); const ys = p.map((q) => q[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
};
export const midt = (dele) => { const [a, b, c, d] = kasse(dele); return punkt([(a + c) / 2, (b + d) / 2]); };

// ---------------------------------------------------------------- where she is
// Asked for only when she presses the button on the map; used without asking if the phone
// already allows it. Nothing of it is kept.
export const her = { sted: null, slags: '' };
let vagt = null;
const lyttere = new Set();
export const naarHer = (f) => { lyttere.add(f); };
export function find() {
  if (!navigator.geolocation) { her.slags = 'uden'; lyttere.forEach((f) => f()); return; }
  if (vagt !== null) { navigator.geolocation.clearWatch(vagt); vagt = null; }
  her.slags = 'leder';
  lyttere.forEach((f) => f());
  vagt = navigator.geolocation.watchPosition(
    (p) => { her.sted = [p.coords.longitude, p.coords.latitude]; her.noejagtig = p.coords.accuracy; her.slags = 'fundet'; lyttere.forEach((f) => f()); },
    (e) => { her.slags = e.code === 1 ? 'nej' : her.sted ? 'fundet' : 'ukendt'; if (e.code === 1) her.sted = null; lyttere.forEach((f) => f()); },
    { enableHighAccuracy: true, maximumAge: 10_000, timeout: 20_000 },
  );
}
export async function findStille() {
  if (vagt !== null) return;
  try { if ((await navigator.permissions.query({ name: 'geolocation' })).state === 'granted') find(); } catch { /* not told */ }
}
export const meterFraHer = (punkt) => { if (!her.sted) return Infinity; const a = meter(her.sted); const b = meter(punkt); return Math.hypot(a[0] - b[0], a[1] - b[1]); };
