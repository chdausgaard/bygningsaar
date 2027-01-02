// The data side of the new app: the lock, loading, and everything the screens show.
// The contract is at start(). Nothing here touches the page.
//
// It reads the files of the present app one folder up (../data/), shares its lock
// (same passphrase, same saved key), and reads, never writes, the guesses made there.
import config from './config.js';
import { base64ToBytes, decryptBytes, deriveKey, normalisePassphrase, unpadBytes } from './lock.js';
import { buildStreetViewEmbedUrl, buildStreetViewUrl, getAnswerYear, isCompleteStreetView, resolveEmbedKey } from './logic.js';
import { TRAITS, TRAIT_ORDER } from './traits.js';
import { SPOR, TRAEKTEKST } from './spor.js';

const DATA = new URL('./data/', import.meta.url).href;
const GAMLE_GAET = 'bygningsaar-quiz-v0-guesses';
const LAGER = { db: 'bygningsaar-quiz-lock', rum: 'keys', post: 'active' };
const LUFT = /^[0-9]+_(oblique|nadir)\.webp$/;
const FOTO = /^(ref_[a-z0-9_]+|oev_[0-9]+)\.webp$/;
const MAX_FOTOS = 160;

const NET = 'Kunne ikke hente data. Tjek internetforbindelsen.';
const MANGLER = 'Noget mangler på siden. Prøv igen om lidt.';
const LAESE = 'Bygningerne kunne ikke læses. Prøv igen om lidt.';
const FORKERT = 'Koden passer ikke.';
const GAMMEL = 'Siden kan kun åbnes i en nyere browser og over en sikker forbindelse.';

const fejl = (tekst, kode) => Object.assign(new Error(tekst), { code: kode });
const vent = (ms) => new Promise((r) => { setTimeout(r, ms); });

// ---------------------------------------------------------------- fetching
// Three tries: a dropped request on the street should not end anything. A file that is
// not there (4xx) is not asked for again.
async function hent(url, forsoeg = 0) {
  const stop = new AbortController();
  const ur = setTimeout(() => stop.abort(), 45_000);
  let svar = null;
  try {
    svar = await fetch(url, { cache: 'no-cache', signal: stop.signal });
    if (svar.ok) return new Uint8Array(await svar.arrayBuffer());
  } catch { svar = null; } finally { clearTimeout(ur); }
  if (svar && svar.status < 500 && svar.status !== 429) throw fejl(MANGLER, 'MANGLER');
  if (forsoeg === 2) throw fejl(NET, 'NET');
  await vent(400 + forsoeg * 1200);
  return hent(url, forsoeg + 1);
}

const tekstAf = (bytes) => new TextDecoder().decode(bytes);

async function pakUd(bytes) {
  const stroem = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stroem).arrayBuffer());
}

let noegle = null; // the key, while the app is open

async function hentJson(navn, k = noegle) {
  if (!config.locked) return JSON.parse(tekstAf(await hent(DATA + navn)));
  const laast = await hent(`${DATA}${navn}.enc`);
  let klar;
  try { klar = await decryptBytes(k, laast); } catch { throw fejl(FORKERT, 'KODE'); }
  try { return JSON.parse(tekstAf(await pakUd(unpadBytes(klar)))); } catch { throw fejl(LAESE, 'LAESE'); }
}

// ---------------------------------------------------------------- the lock
// As in the present app: PBKDF2 to an AES-256-GCM key that cannot be taken out of the
// browser and can only decrypt. Saved only if she asks for it, together with the salt it
// belongs to, and thrown away when the salt has changed or it no longer opens the data.
function lager(maade, goer) {
  return new Promise((ja, nej) => {
    const aabn = indexedDB.open(LAGER.db, 1);
    aabn.onupgradeneeded = () => {
      if (!aabn.result.objectStoreNames.contains(LAGER.rum)) aabn.result.createObjectStore(LAGER.rum, { keyPath: 'id' });
    };
    aabn.onerror = () => nej(aabn.error);
    aabn.onsuccess = () => {
      const db = aabn.result;
      try {
        const t = db.transaction(LAGER.rum, maade);
        const r = goer(t.objectStore(LAGER.rum));
        t.oncomplete = () => { db.close(); ja(r.result ?? null); };
        t.onabort = () => { db.close(); nej(t.error); };
      } catch (e) { db.close(); nej(e); }
    };
  });
}
// Without storage (private browsing) the app still works; she types the code each time.
const gemtNoegle = () => lager('readonly', (s) => s.get(LAGER.post)).catch(() => null);
const glemNoegle = () => lager('readwrite', (s) => s.delete(LAGER.post)).catch(() => null);
const gemNoegle = (key, laas) => lager('readwrite', (s) => s.put({ id: LAGER.post, key, salt: laas.salt, iterations: laas.iterations, savedAt: Date.now() })).catch(() => null);

async function hentLaas() {
  const l = JSON.parse(tekstAf(await hent(`${DATA}lock.json`)));
  const ok = l && l.version === 1 && Number.isInteger(l.iterations) && l.iterations > 0 && typeof l.salt === 'string';
  const saltBytes = ok ? base64ToBytes(l.salt) : null;
  if (!saltBytes || saltBytes.byteLength < 16) throw fejl(LAESE, 'LAESE');
  return { salt: l.salt, iterations: l.iterations, saltBytes };
}

// meta.json is the file a key is tried on.
async function proev(key) {
  const meta = await hentJson('meta.json', key);
  if (!Array.isArray(meta?.start) || !meta.start.every(Number.isFinite)) throw fejl(LAESE, 'LAESE');
  return meta;
}

async function laasOp(ui) {
  if (!config.locked) return proev(null);
  if (!globalThis.crypto?.subtle || typeof DecompressionStream === 'undefined') throw fejl(GAMMEL, 'BROWSER');
  if (noegle) return proev(noegle); // start() called again after a failed load

  let laas = await hentLaas();
  const gemt = await gemtNoegle();
  if (gemt?.key && gemt.salt === laas.salt && gemt.iterations === laas.iterations) {
    try {
      const meta = await proev(gemt.key);
      noegle = gemt.key;
      return meta;
    } catch (e) {
      if (e.code !== 'KODE') throw e;
      await glemNoegle();
    }
  } else if (gemt) await glemNoegle();

  let besked = '';
  for (;;) {
    const { kode, husk } = await ui.kode({ fejl: besked, arbejder: false });
    if (!normalisePassphrase(String(kode ?? ''))) { besked = FORKERT; continue; }
    await vent(30); // let the screen show that it is working; the next step takes about a second
    const med = async (l) => {
      const key = await deriveKey(String(kode), l.saltBytes, l.iterations, false, ['decrypt']);
      return { key, meta: await proev(key) };
    };
    try {
      let aaben;
      try { aaben = await med(laas); } catch (e) {
        if (e.code !== 'KODE') throw e;
        const ny = await hentLaas(); // a new build may have come while the page was open
        if (ny.salt === laas.salt && ny.iterations === laas.iterations) throw e;
        laas = ny;
        aaben = await med(laas);
      }
      if (husk) await gemNoegle(aaben.key, laas); else await glemNoegle();
      noegle = aaben.key;
      return aaben.meta;
    } catch (e) { besked = e.code ? e.message : LAESE; }
  }
}

// ---------------------------------------------------------------- photographs
// Every photograph comes as an address of its own, decrypted when the site is locked.
// The oldest are dropped: ask again each time a picture is shown, do not keep the address.
const fotos = new Map();
function billede(fil) {
  const mappe = LUFT.test(fil) ? 'aerial/' : FOTO.test(fil) ? 'ref/' : null;
  if (!mappe) return Promise.reject(fejl('Billedet findes ikke.', 'FIL'));
  let lovet = fotos.get(fil);
  if (lovet) fotos.delete(fil);
  else {
    lovet = (async () => {
      const k = noegle;
      let bytes = await hent(`${DATA}${mappe}${fil}${config.locked ? '.enc' : ''}`);
      if (config.locked) {
        try { bytes = unpadBytes(await decryptBytes(k, bytes)); } catch { throw fejl('Billedet kunne ikke læses.', 'LAESE'); }
        if (k !== noegle) throw fejl('Appen er låst.', 'LAAST');
      }
      return URL.createObjectURL(new Blob([bytes], { type: 'image/webp' }));
    })();
    lovet.catch(() => { if (fotos.get(fil) === lovet) fotos.delete(fil); });
  }
  fotos.set(fil, lovet);
  if (fotos.size > MAX_FOTOS) slip(fotos.keys().next().value);
  return lovet;
}
function slip(fil) {
  const lovet = fotos.get(fil);
  fotos.delete(fil);
  lovet.then((url) => URL.revokeObjectURL(url), () => {});
}

// ---------------------------------------------------------------- draws
const ider = (x) => (!x ? [] : x instanceof Map ? x.keys() : typeof x[Symbol.iterator] === 'function' ? x : Object.keys(x));
const vaelg = (liste, slump) => liste[Math.min(liste.length - 1, Math.floor(slump() * liste.length))];

// Every period equally often, whatever its number of houses; the last group (the few young
// houses) a quarter as often. Inside a period no house comes twice before all have been
// there. `tidligere`: ids she has dated before. next(besvarede): pass the ids she has
// answered in this app (array, Set, Map or an object with ids as names), so that houses do
// not come again after a reload; what has been drawn since start is remembered here.
export const SJAELDEN = 0.25;
export function lavQuiz(perioder, tidligere = [], slump = Math.random) {
  const navne = Object.keys(perioder).filter((p) => perioder[p].length).sort((a, b) => a - b);
  const vaegt = navne.map((_, i) => (i === navne.length - 1 && navne.length > 1 ? SJAELDEN : 1));
  const sum = vaegt.reduce((a, b) => a + b, 0);
  const haft = new Set([...ider(tidligere)].map(String));
  const igen = new Map(); // period -> ids drawn since it was used up
  let sidst = null;
  return {
    antal: navne.reduce((n, p) => n + perioder[p].length, 0),
    next(besvarede) {
      for (const id of ider(besvarede)) haft.add(String(id));
      let u = slump() * sum;
      let i = 0;
      while (i < navne.length - 1 && u >= vaegt[i]) { u -= vaegt[i]; i += 1; }
      const alle = perioder[navne[i]];
      let mulige = alle.filter((id) => !haft.has(id));
      if (!mulige.length) {
        const runde = igen.get(navne[i]) ?? new Set();
        if (alle.every((id) => runde.has(id))) runde.clear();
        mulige = alle.filter((id) => !runde.has(id) && (id !== sidst || alle.length === 1));
        if (!mulige.length) mulige = alle;
        igen.set(navne[i], runde);
      }
      sidst = vaelg(mulige, slump);
      igen.get(navne[i])?.add(sidst);
      haft.add(sidst);
      return sidst;
    },
  };
}

// Two houses at least 12 years apart. Each house is used once before any comes again, as
// far as pairs can be made.
export const MIN_AFSTAND = 12;
export function lavOevelse(huse, slump = Math.random) {
  const bland = () => {
    const l = [...huse];
    for (let i = l.length - 1; i > 0; i -= 1) { const j = Math.floor(slump() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
    return l;
  };
  let bunke = [];
  const tag = () => {
    for (let i = 0; i < bunke.length; i += 1) {
      const j = bunke.findIndex((h, n) => n > i && Math.abs(h.aar - bunke[i].aar) >= MIN_AFSTAND);
      if (j > 0) { const [b] = bunke.splice(j, 1); const [a] = bunke.splice(i, 1); return [a, b]; }
    }
    return null;
  };
  return {
    antal: huse.length,
    next() {
      let par = tag();
      if (!par) { bunke = bland(); par = tag(); }
      if (!par) throw fejl('Der er ikke billeder nok til en øvelse.', 'DATA');
      return slump() < 0.5 ? par : par.reverse();
    },
  };
}

// ---------------------------------------------------------------- houses, features, map
export function lavSpor(ny) {
  return ny.noegler.map((noegle_) => {
    const [trait, trin] = noegle_.split('/');
    // The form under Træk that the clue belongs to; null where one clue covers several forms.
    const stage = { jern: 0, muret: 1, indeliggende: 2 }[trin] ?? (/^\d$/.test(trin) ? Number(trin) : null);
    return Object.freeze({ noegle: noegle_, trait, stage, ...SPOR[noegle_], ...ny.spand[noegle_] });
  });
}

// The register's styles, without the one that says nothing. The architects come tidied in ny.json.
export const stilartAf = (t) => [...new Set((t ?? '').split(';').map((s) => s.trim()))].filter((s) => s && s !== 'Anden stilart');

const FULD = (a) => Boolean(a && a.oblique && a.nadir);
// Neither photograph shows the house, but another one: then it has none.
const FORKERT_HUS = (m) => Boolean(m && !m.skraa && !m.ovenfra);
const MIDTEN = Object.freeze({ skraa: [0.5, 0.5], ovenfra: [0.5, 0.5] });

export function lavHuse(bygninger, ny) {
  const spor = lavSpor(ny);
  const huse = new Map();
  for (const [id, b] of Object.entries(bygninger)) {
    const aar = ny.aar?.[id] ?? getAnswerYear(b); // ny.aar: years corrected from building certificates
    if (aar === null) continue;
    const luft = FULD(b.aerial) && !FORKERT_HUS(ny.maerker[id]) ? b.aerial : null;
    const komma = (b.address ?? '').indexOf(',');
    huse.set(id, {
      id,
      adresse: komma < 0 ? b.address ?? '' : b.address.slice(0, komma).trim(),
      sted: komma < 0 ? '' : b.address.slice(komma + 1).trim(),
      aar,
      etager: Number(b.floors) || null,
      lat: b.lat,
      lon: b.lon,
      gade: isCompleteStreetView(b.sv),
      skraa: luft?.oblique ?? null,
      ovenfra: luft?.nadir ?? null,
      // Where the house is in the two pictures, as shares from the top left corner; null for
      // a picture where it cannot be seen, and for a house without pictures.
      maerke: luft ? ny.maerker[id] ?? MIDTEN : null,
      arkitekt: ny.arkitekt[id] ?? null,
      stilart: ny.fremmed?.includes(id) ? [] : stilartAf(b.stilart),
      spor: (ny.spor[id] ?? []).map((n) => spor[n]),
    });
  }
  return huse;
}

// Spelling in texts that are shared with the present app and not changed there.
export const ret = (t) => t
  .replace(/Mørk rød(?= blankmur)/g, 'Mørkerød').replace(/Lys gul(?= blankmur)/g, 'Lysegul')
  .replace(/(?<=^|\s)(lav|stram|høj|glat|symmetrisk|enkel|skarp|solbelyst) (?=(rød|gul|mørk) blankmur)/gi, '$1, ')
  .replace(/(?<=^|\s)(i|på|af|med|etagers) blankmur(?!\p{L})/giu, '$1 blank mur')
  .replace(/(?<=\p{L}) blankmur(?!\p{L})/gu, ', blank mur')
  .replace(/teglhængt/g, 'tegltækt')
  .replace(/tandsnitgesims/g, 'tandsnitsgesims');

// The features with the texts of spor.js. Each form's photographs: first those built inside
// the form's years, otherwise in the order they had.
// Photographs that do not show their feature (the audit of 2027-01-02): left out.
const VISER_IKKE = new Set(['sokkel_1_1', 'sokkel_1_2', 'sokkel_1_3', 'sokkel_1_4', 'murflade_0_2', 'baand_1_1', 'vinduer_1_1', 'vinduer_1_2', 'vinduer_1_3', 'vinduer_1_4', 'vinduer_2_2', 'karnap_2_2', 'altan_0_3', 'altan_0_4', 'altan_1_2', 'altan_2_1', 'altan_2_3', 'altan_2_4', 'taget_0_1', 'taget_0_2', 'taget_1_1', 'taget_1_2', 'taget_1_3', 'taget_1_4', 'taget_2_1', 'taget_2_2', 'taget_2_3', 'taget_2_4', 'taget_3_1', 'skala_3_2'].map((n) => `ref_${n}.webp`));

export const lavTraek = (katalog) => TRAIT_ORDER.map((t) => {
  const { om, pas, hvorfor, noter } = TRAEKTEKST[t];
  return {
    ...TRAITS[t],
    plain: om,
    trap: pas,
    why: hvorfor,
    stages: TRAITS[t].stages.map(({ label, range }, i) => {
      const uden = ({ year }) => year < range[0] || year > range[1];
      const photos = (katalog.stages[t]?.[i] ?? []).filter(({ file }) => !VISER_IKKE.has(file))
        .map(({ file, year, floors, caption, w, h, is_aerial }) => ({ file, year, floors, caption: ret(caption ?? ''), w, h, is_aerial }))
        .sort((a, b) => uden(a) - uden(b));
      return { label: ret(label), range, note: noter[i], photos };
    }),
  };
});

// Footprints as plain polygons: { id, aar (null if unknown), vis: can the house be opened }.
// A house can have several footprints. The number in `id` on the feature is the house too.
export function lavBy(omrids, huse) {
  const flade = (c) => (typeof c[0] === 'number' ? [c[0], c[1]] : c.map(flade));
  const dele = (g) => (!g ? [] : g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : (g.geometries ?? []).flatMap(dele));
  const features = [];
  for (const f of omrids.features) {
    const d = flade(dele(f.geometry));
    if (!d.length) continue;
    const id = String(f.properties.fbb_id);
    const h = huse.get(id);
    features.push({
      type: 'Feature',
      id: Number(id),
      properties: { id, aar: h?.aar ?? null, vis: Boolean(h && (h.gade || h.skraa || h.ovenfra)) },
      geometry: d.length === 1 ? { type: 'Polygon', coordinates: d[0] } : { type: 'MultiPolygon', coordinates: d },
    });
  }
  return { type: 'FeatureCollection', features };
}

// Guesses made in the present app: read once, never written back.
export function laesTidligere(raa) {
  const ud = new Map();
  try {
    for (const [id, g] of Object.entries(JSON.parse(raa) ?? {})) {
      const y = Number(g?.guess);
      if (g?.guess !== null && g?.guess !== '' && Number.isFinite(y)) ud.set(id, Math.round(y));
    }
  } catch { /* nothing saved, or not readable */ }
  return ud;
}

// ---------------------------------------------------------------- start
// ui.kode({ fejl, arbejder }) -> Promise<{ kode, husk }>: show the passphrase screen, with
//   `fejl` if it is not empty. From the moment the promise resolves the code is being tried
//   (about a second on a phone): show that, until kode() is called again or klar() comes.
//   `arbejder` is always false here; the screen is never asked for a code while one is tried.
// ui.klar(): hide the passphrase screen. Called once the code is right, before the houses
//   are loaded. Also called when no code was needed.
// ui.velkomst: true fetches the letter together with the houses, so that it does not wait for
//   them. Otherwise it is fetched when velkomst() is called.
// Rejects with a Danish sentence in `message` when the houses cannot be had. start() may be
// called again after that, and does not ask for a code that was right once.
export async function start(ui) {
  const meta = await laasOp(ui);
  ui.klar();
  // The letter of the first visit, { til, fra, brev: [paragraphs], bygning: id, spoergsmaal },
  // or null if the site has none.
  let velkomst = null;
  const hentVelkomst = () => (velkomst ??= hentJson('velkomst.json').catch((e) => { velkomst = null; if (e.code === 'MANGLER') return null; throw e; }));
  if (ui.velkomst) hentVelkomst().catch(() => {});
  const [bygninger, katalog, ny] = await Promise.all(['buildings.json', 'ref_catalog.json', 'ny.json'].map((f) => hentJson(f)));
  const kortnoegle = resolveEmbedKey(meta, config);
  const huse = lavHuse(bygninger, ny);
  const udsigt = new Map([...huse.keys()].map((id) => [id, bygninger[id].sv]));
  const tidligere = laesTidligere((() => { try { return localStorage.getItem(GAMLE_GAET); } catch { return null; } })());

  const aar = {};
  for (const h of huse.values()) aar[h.aar] = (aar[h.aar] ?? 0) + 1;

  let by = null;
  return {
    huse,
    quiz: lavQuiz(ny.quiz, tidligere),
    traek: lavTraek(katalog),
    oevelse: lavOevelse(ny.oevelse),
    aar,
    start: { center: meta.start, omraader: Object.entries(meta.district_centers ?? {}).map(([navn, center]) => ({ navn, center })) },
    by: () => (by ??= hentJson('footprints.geojson').then((o) => lavBy(o, huse)).catch((e) => { by = null; throw e; })),
    billede,
    velkomst: hentVelkomst,
    gade: (hus) => buildStreetViewEmbedUrl(udsigt.get(hus.id), kortnoegle),
    gadeLink: (hus) => buildStreetViewUrl(udsigt.get(hus.id)),
    tidligere,
    // Forgets the key on this phone and loads the page again, so that nothing decrypted
    // stays in memory. Does nothing when the site has no lock (on this Mac).
    async laas() {
      if (!config.locked) return;
      noegle = null;
      for (const fil of [...fotos.keys()]) slip(fil);
      await glemNoegle();
      location.reload();
    },
  };
}
