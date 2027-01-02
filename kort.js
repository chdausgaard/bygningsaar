// The map. Colour means one thing: a house she has dated. Its tone is the age, dark for old,
// and the year lies in it. All others are grey and say nothing. A touch on a house opens it
// on a screen of its own, the same as in the quiz, and the way back leads to the same place.
import { D, $, still, state, gem, byen, gættet, midt, meterFraHer, meterPrPixel, her, naarHer, find, findStille, esc } from './faelles.js';
import { inde } from './aarstalkort.js';

const samling = (features) => ({ type: 'FeatureCollection', features });
const FARVER = { hus: '#cfd3d5', uden: '#e6e8e9', kant: '#a3a9ad', datkant: '#541c25', ink: '#1b1d1f' };
const LANGT_VAEK = 1500; // metres to the nearest house: then she is outside the area

export function kortModul({ aabn }) {
  const side = $('#kort');
  side.innerHTML = `<div id="kortflade"></div>
    <div class="kortfod">
      <div class="farvemaal" role="img" aria-label="Bygningernes farver følger byggeåret: de mørkeste er de ældste"></div>
      <p class="kredit"><a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://www.openmaptiles.org" target="_blank" rel="noopener">OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a></p>
      <div class="kortknapper">${D.start.omraader.map((o, i) => `<button type="button" class="link" data-o="${i}">${esc(o.navn)}</button>`).join('')}
        <p role="status"></p><button type="button" class="naermeste link" hidden>Nærmeste bygning</button>
        <button type="button" class="position" aria-label="Vis, hvor jeg er" aria-pressed="false"><svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="6.25"/><circle class="prik" cx="12" cy="12" r="2.5"/><path d="M12 2v3.75M12 18.25V22M2 12h3.75M18.25 12H22"/></svg></button>
      </div>
    </div>`;
  const flade = $('#kortflade');
  const besked = $('.kortknapper p', side);
  const naermeste = $('.naermeste', side);
  const position = $('.position', side);
  let kort = null;
  let by = null;
  let sidst = null;    // the house she opened last keeps its outline
  let foelger = false; // the map follows her until she moves it
  let spurgt = false;  // she has asked where she is: then she is told when it fails
  const ms = () => (still.matches ? 0 : 320);

  function farver() {
    const dele = [...by.afId].filter(([id]) => D.huse.has(id) && gættet(id) !== null).map(([, l]) => l);
    kort.getSource('daterede').setData(samling(dele.flat()));
    // A year that would be cut by the edge of the map is left out.
    const z = kort.getZoom();
    const { clientWidth: W, clientHeight: H } = kort.getContainer();
    const hel = (s) => { const q = kort.project(s); return q.x > 20 && q.x < W - 20 && q.y > 20 && q.y < H - 20; };
    const naer = z < 15 ? [] : dele.map(([b]) => b).filter((b) => { const q = kort.project(midt([b])); return q.x > -300 && q.x < W + 300 && q.y > -300 && q.y < H + 300; });
    kort.getSource('aarstal').setData(samling(naer.map((b) => ({ b, i: inde(b) })).filter(({ i }) => i.fra <= z + 0.05 && hel(i.sted))
      .map(({ b, i }) => ({ type: 'Feature', properties: { aar: b.properties.aar, drejet: i.grader }, geometry: { type: 'Point', coordinates: i.sted } }))));
    kort.getSource('valgt').setData(samling(sidst ? by.afId.get(sidst) ?? [] : []));
  }

  // The colours with their years, from the oldest to now, as far apart as on the measure.
  const FRA = 1850; const TIL = 2025;
  function visFarver() {
    const pct = (y) => `${((100 * (y - FRA)) / (TIL - FRA)).toFixed(1)}%`;
    const toner = Array.from({ length: (TIL - FRA) / 5 + 1 }, (_, i) => FRA + 5 * i).map((y) => `${by.tone(y)} ${pct(y)}`);
    $('.farvemaal', side).innerHTML = `<i style="background:linear-gradient(90deg,${toner.join(',')})"></i>${[1850, 1900, 1950, 2000].map((y) => `<span style="left:${pct(y)}">${y}</span>`).join('')}`;
  }

  let klar = null;
  async function start() {
    const [{ nytKort }, b] = await Promise.all([import('./kortstil.js'), byen()]);
    by = b;
    visFarver();
    flade.replaceChildren();
    kort = await nytKort(flade, {
      center: state.kort?.center ?? D.start.center, zoom: state.kort?.zoom ?? 17, huse: samling(by.alle),
      farver: { ...FARVER, udtryk: by.udtryk, lyst: by.lyst },
    });
    farver();
    kort.on('moveend', () => { farver(); const c = kort.getCenter(); state.kort = { center: [c.lng, c.lat], zoom: kort.getZoom() }; gem(); });
    kort.on('dragstart', () => foelg(false));
    kort.on('click', (e) => {
      // A finger is wide: take the house under it, or the nearest within 22 px.
      const { x, y } = e.point;
      const ramt = (r) => kort.queryRenderedFeatures([[x - r, y - r], [x + r, y + r]], { layers: ['hus'] })[0];
      const f = ramt(1) || ramt(8) || ramt(15) || ramt(22);
      if (!f) return;
      sidst = f.properties.id;
      farver();
      aabn(sidst);
    });
    naarHer(tegnHer);
    tegnHer();
  }

  // ---------------------------------------------------------------- where she is
  const naermest = (med) => [...D.huse.values()].filter(med).map((h) => [meterFraHer([h.lon, h.lat]), h]).reduce((a, b) => (b[0] < a[0] ? b : a), [Infinity, null]);
  let ude = null;
  function foelg(ja) { foelger = ja; position.setAttribute('aria-pressed', ja); }
  // A word about it stands for a while in the place of the names beside it.
  let ur = 0;
  function sig(tekst) {
    clearTimeout(ur);
    side.classList.toggle('besked', Boolean(tekst));
    besked.textContent = tekst;
    if (tekst && her.slags !== 'leder') ur = setTimeout(() => { spurgt = false; sig(''); }, 4000);
  }
  function tegnHer() {
    if (!kort) return;
    const { sted, slags, noejagtig } = her;
    kort.getSource('her').setData(samling(sted ? [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: sted } }] : []));
    // When the position is poor a circle of its true size shows it.
    const r = sted && noejagtig > 25 ? noejagtig / meterPrPixel() : 0;
    kort.setPaintProperty('her-omkring', 'circle-radius', ['interpolate', ['exponential', 2], ['zoom'], 0, r, 22, r * 2 ** 22]);
    ude = sted ? naermest(() => true)[0] > LANGT_VAEK : null;
    naermeste.hidden = !sted || ude;
    const tekst = !spurgt ? '' : slags === 'nej' ? 'Telefonen viser ikke, hvor du er' : slags === 'ukendt' || slags === 'uden' ? 'Kan ikke finde dig' : slags === 'leder' && !sted ? 'Finder dig' : ude ? 'Her er ingen bygninger' : '';
    sig(tekst);
    if (slags === 'nej' || ude) foelg(false);
    if (foelger && sted) kort.easeTo({ center: sted, zoom: Math.max(kort.getZoom(), 17), duration: ms() });
  }
  position.addEventListener('click', () => { if (!kort) return; spurgt = true; foelg(true); if (her.slags === 'fundet') tegnHer(); else find(); });
  naermeste.addEventListener('click', () => {
    const [, h] = naermest((x) => (x.gade || x.skraa || x.ovenfra) && gættet(x.id) === null);
    if (!h) return;
    sidst = h.id;
    farver();
    aabn(h.id);
  });
  side.addEventListener('click', (e) => {
    const o = e.target.closest('[data-o]');
    if (!o || !kort) return;
    foelg(false);
    kort.jumpTo({ center: D.start.omraader[+o.dataset.o].center, zoom: 16 });
  });

  return {
    async vis() {
      klar ??= start();
      try {
        await klar;
        kort.resize();
        farver();
        findStille();
      } catch {
        klar = null;
        flade.innerHTML = '<button type="button" class="mangler">Kortet kunne ikke hentes. <u>Prøv igen</u></button>';
        // A module that was lost on the way is not always asked for again; a fresh page is.
        $('button', flade).onclick = () => { if (navigator.onLine !== false) { location.reload(); return; } flade.replaceChildren(); this.vis(); };
      }
    },
    // The house in the middle of the map, with its outline.
    async find(id) {
      await this.vis();
      if (!by?.afId.has(id)) return;
      sidst = id;
      foelg(false);
      kort.jumpTo({ center: midt(by.afId.get(id)), zoom: Math.max(kort.getZoom(), 17) });
      farver();
    },
  };
}
