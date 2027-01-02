// The screen with one house: in the quiz, and the same for a house opened from the map.
// Picture at the top, her year on the measure, and below it three columns: the names of the
// features from the roof to the pavement, their years, and the window of the year. While she
// guesses there are only the names she has asked for. At the answer the others come too, and
// nothing that is already there moves.
import { D, $, $$, still, state, gem, gættet, dansk, navn, spand, afstand, typiske, TAL, stort } from './faelles.js';
import { makeAar, spalter, svarAkse, KANT } from './aarstal.js';
import { makeVindue, station, vinduesord } from './vindue.js';
import { billedModul } from './billede.js';

const RK = 36;        // height of a row: one touch
const OVER = 189;     // what stands above the rows: views, address, number and measure
const SLIP = 6;       // the last row needs less
const FOERSTE = 3;    // so many answers have a word about the two shades of a bar
const VIN_H = 146;    // the tallest the window's drawing may be
const VENT = 180;     // ms before the window is built, and how long it takes: all of the
const BYG = 480;      // answer is in place within 700

// One line of text in a place of a given width: set narrower, then smaller, then said with
// fewer words, until it is whole.
function indpas(el, ordvalg, plads, trin = [[100], [94], [88], [82], [75], [75, 13]]) {
  for (const tekst of ordvalg) {
    el.textContent = tekst.replace(/ (\S+)$/, '\u00a0$1');
    for (const [bredde, px = ''] of trin) {
      el.style.fontStretch = bredde === 100 ? '' : `${bredde}%`;
      el.style.fontSize = px && `${px}px`;
      if (el.offsetWidth <= plads) return true;
    }
  }
  return false;
}
const KORT = [['Gammel ', 'Gl. '], ['Borgmester ', 'Borgm. '], ['Hovedvej', 'Hovedv.']];
const kortere = (t) => KORT.reduce((u, [a, b]) => u.replace(a, b), t);

// The register's words: who drew it, and the style.
const arkitekt = (h) => (h.arkitekt ? `Tegnet af ${h.arkitekt}` : '');
function stil(h) {
  const l = h.stilart.map((s, i) => (i ? s.charAt(0).toLowerCase() + s.slice(1) : s));
  return l.length > 1 ? `${l.slice(0, -1).join(', ')} og ${l.at(-1)}` : l[0] ?? '';
}

const NED = '<svg viewBox="0 0 16 16" width="14" height="14"><path d="M3 5.5l5 5 5-5"/></svg>';
const PIL = '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M14.5 5l-7 7 7 7"/></svg>';

// tilbage: words for the way back to the map, if she came from there. Then the address is
// known before the answer, and no house can be skipped.
export function husSkaerm(root, { tilbage = '', videre, paaVidere, paaSpring = () => {}, paaSvar = () => {} }) {
  root.classList.add('huset');
  root.innerHTML = `<div class="ramme"></div><div class="eksempel foto"></div>
    <div class="panel">
      <div class="billedlinje"><span class="kredit"></span><div class="blik" role="group" aria-label="Billede"></div></div>
      <div class="titel">${tilbage ? `<button type="button" class="hjem" aria-label="${tilbage}">${PIL}</button>` : ''}<h2></h2></div>
      <p class="om-huset"><span></span></p>
      <div class="husaar">
        <div class="felt">
          <div class="liste"><ul></ul></div>
          <button type="button" class="flere"><span></span>${NED}</button>
          <div class="forklar"></div>
          <figure class="aarets"><svg class="vindue"></svg><figcaption></figcaption></figure>
          <p class="tegn" hidden><i class="kerne"></i>især<br><i class="spand"></i>de fleste</p>
          <p class="foerst" hidden>Tryk på linjen for at gætte</p>
          <div class="ord"><button type="button" class="giv link"></button><button type="button" class="skjul link"></button><button type="button" class="spring link">Spring over</button></div>
        </div>
      </div>
    </div>`;
  const panel = $('.panel', root);
  const liste = $('.liste', root);
  const ul = $('ul', liste);
  const forklar = $('.forklar', root);
  const flere = $('.flere', root);
  const [giv, skjul, spring] = $$('.ord button', root);
  const tegn = $('.tegn', root);       // what the two shades of a bar are
  const foerst = $('.foerst', root);   // how one guesses, until she has done it once
  // A touch on the number or the measure chooses a year. Under it only a pull does.
  const aar = makeAar($('.husaar', root), {
    fri: (e) => !e.target.closest('.felt'),
    onYear: (y) => { if (!tur || tur.svaret) return; tur.gaet = y; knap.hidden = y === null; visFoerst(); },
  });
  $('.aar-top', root).insertAdjacentHTML('beforeend', '<button type="button" class="hoved" hidden>Svar</button>');
  $('.maal', root).insertAdjacentHTML('beforeend', '<p class="afstand"></p>');
  const knap = $('.hoved', root);
  const langt = $('.afstand', root);
  const aarets = $('.aarets', root);
  const win = makeVindue($('.vindue', aarets), { scale: 60, width: 58, height: VIN_H, plads: 57, align: 'left', stak: true });

  let hus = null;
  let tur = null;   // { id, gaet, n, skjult, aaben, svaret, blik, tegn, spoerg }: what is under way, in her
                    // memory. spoerg: another question than the usual, for the first building of all
  let R = 6;        // rows there is room for
  let nye = 99;     // the names from this one on came with the answer

  const billede = billedModul(root, { fuld: () => panel.offsetTop, valgt: (b) => { tur.blik = b; }, luk: () => vaelg(null) });

  // ---------------------------------------------------------------- the names
  // Her clues so far, or everything. A house without known features gets three that are
  // typical of its year, under words that ask instead of telling.
  const traekkene = () => (!tur.svaret ? hus.spor.slice(0, tur.n) : hus.spor.length ? hus.spor : typiske(hus.aar));
  const aaben = () => (tur.aaben ? traekkene().find((t) => t.noegle === tur.aaben) ?? null : null);

  const gaetter = () => tur.svaret && !hus.spor.length; // what is typical of the year, not of the house
  let side = 0;     // which page of the list
  let paaSide = 6;  // rows on a page

  function tegnListe() {
    const W = root.clientWidth;
    const list = traekkene();
    const top = gaetter() && list.length ? 1 : 0;
    const akse = tur.svaret && !top ? svarAkse(W, tur.gaet, hus.aar) : null;
    const L = akse ? Math.round(akse.x(hus.aar)) : 0;
    const bjaelke = (klasse, [a, b]) => {
      const x = Math.round(akse.x(a));
      return `<i class="${klasse}" style="left:${x}px;width:${Math.max(4, Math.round(akse.x(b)) - x)}px"></i>`;
    };
    // When there are more rows than there is room for, the last place leads on. Before the
    // answer that place is taken by the words she gives orders with; at her first answers a
    // word about the two shades stands there.
    const plads = R - (tur.svaret ? 0 : 1) - (akse && tur.tegn ? 1 : 0);
    const antal = list.length + top;
    const mere = antal > plads;
    paaSide = mere ? R - 1 - (tur.svaret ? 0 : 1) : plads;
    const sider = Math.ceil(antal / paaSide);
    const raekke = (t, i) => `<li class="${tur.svaret && i >= nye ? 'ny' : ''}${i % paaSide ? '' : ' foerste'}"><button type="button" data-n="${t.noegle}" aria-expanded="${t.noegle === tur.aaben}"><b>${navn(t.navn)}</b></button>${akse ? bjaelke('spand', t.spand) + bjaelke('kerne', t.kerne) : ''}</li>`;
    // The line of the year ends with the last bar of each page.
    const linjer = !akse ? '' : Array.from({ length: sider }, (_, n) => {
      const sidst = Math.min(list.length, (n + 1) * paaSide) - 1;
      return `<i class="linje" style="left:${L - 1}px;top:${n * paaSide * RK}px;height:${(sidst - n * paaSide) * RK + 16}px"></i>`;
    }).join('');
    ul.innerHTML = (top ? `<li class="typisk foerste"><p>Træk fra tiden omkring ${hus.aar}</p></li>` : '') + list.map(raekke).join('') + linjer;
    ul.style.height = `${sider * paaSide * RK}px`;
    liste.style.height = `${paaSide * RK}px`;
    flere.hidden = !mere;
    flere.style.top = `${paaSide * RK}px`;
    tegn.hidden = !(akse && tur.tegn);
    // On one line where the window is above it, else on two beside the window, 8 px under the
    // last bar: in Safari the rows are few, and it may not reach the tabs.
    const under = (mere ? paaSide : list.length) * RK;
    const enlinje = under > 170;
    tegn.style.top = `${enlinje ? under - 1 : under - 12}px`;
    tegn.classList.toggle('linje1', enlinje);
    side = Math.min(side, sider - 1);
    liste.scrollTop = side * paaSide * RK;
    visSide();
  }
  function visSide() {
    side = Math.round(liste.scrollTop / (paaSide * RK));
    flere.dataset.op = side ? '1' : '';
    $('span', flere).textContent = side ? 'De første træk' : 'Flere træk';
  }
  const gaaTil = (n, glid = true) => { side = n; liste.scrollTo({ top: n * paaSide * RK, behavior: glid && !still.matches ? 'smooth' : 'auto' }); };
  liste.addEventListener('scroll', visSide, { passive: true });
  flere.addEventListener('click', () => gaaTil(flere.dataset.op ? 0 : side + 1));

  // ---------------------------------------------------------------- one name opened
  // The example comes up in the lower half of the picture, and what one sees on it is written
  // beside the names, where the spans stand at the answer. Its own years are there then too.
  function vaelg(noegle, glid = true) {
    tur.aaben = noegle;
    const t = aaben();
    if (!t) { tur.aaben = null; forklar.replaceChildren(); }
    root.classList.toggle('aabnet', Boolean(t));
    $$('[data-n]', ul).forEach((b) => b.setAttribute('aria-expanded', b.dataset.n === tur.aaben));
    if (t) {
      const aarene = !tur.svaret || gaetter() ? '' : `<p class="aarene"><i class="kerne"></i>Især ${spand(t.kerne)}${spand(t.kerne) === spand(t.spand) ? '' : `<br><i class="spand"></i>De fleste er fra ${spand(t.spand)}`}</p>`;
      const mere = `<a class="link" href="#traek/${t.trait}${t.stage === null ? '' : `/${t.stage}`}">Mere</a>`;
      forklar.innerHTML = `<p>${dansk(t.tekst)} ${mere}</p>${aarene}`;
      // It begins beside its own name, or as far down as there is room for all of it.
      const hoejde = tur.svaret ? R * RK - 2 * SLIP : (R - 1) * RK - 10; // clear of the orders under it
      const raekke = $(`[data-n="${CSS.escape(t.noegle)}"]`, ul).parentElement;
      const paa = Math.floor(raekke.offsetTop / (paaSide * RK));
      if (paa !== side) gaaTil(paa, false);
      forklar.style.top = `${Math.max(0, Math.min(raekke.offsetTop - paa * paaSide * RK + 1, hoejde - forklar.offsetHeight))}px`;
    }
    aar.streg(t ? 0 : gaetter() ? 1 : 2);
    visFoerst();
    billede.eksempel(t, glid);
  }
  ul.addEventListener('click', (e) => {
    const b = e.target.closest('[data-n]');
    if (b) vaelg(tur.aaben === b.dataset.n ? null : b.dataset.n);
  });

  // ---------------------------------------------------------------- clues
  function ordene() {
    const n = hus.spor.length;
    giv.hidden = !n;
    giv.disabled = tur.n >= n;
    giv.textContent = tur.n >= n ? 'Ikke flere ledetråde' : tur.n ? 'Ny ledetråd' : 'Ledetråd';
    skjul.hidden = !tur.n;
    skjul.textContent = tur.skjult ? 'Vis' : 'Skjul';
    spring.hidden = Boolean(tilbage);
    root.classList.toggle('skjulte', tur.skjult && !tur.svaret);
    visFoerst();
  }
  // Until her first guess of all: how it is done. It stands aside for her clues.
  function visFoerst() {
    foerst.hidden = tur.svaret || tur.gaet !== null || Boolean(tur.aaben) || Object.keys(state.svar).length > 0;
    foerst.classList.toggle('ved-navne', tur.n > 0 && !tur.skjult);
  }
  giv.addEventListener('click', () => {
    const skjulte = tur.skjult;
    tur.n += 1;
    tur.skjult = false;
    gem();
    tegnListe();
    ordene();
    vaelg(tur.aaben);
    gaaTil(Math.floor((tur.n - 1) / paaSide));
    if (!still.matches && !skjulte) $$('li', ul).at(-1).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 });
  });
  skjul.addEventListener('click', () => {
    tur.skjult = !tur.skjult;
    ordene();
    if (tur.skjult) vaelg(null);
  });
  spring.addEventListener('click', () => paaSpring(tur));

  // ---------------------------------------------------------------- the house, its answer
  function titel() {
    const kendt = tilbage || tur.svaret;
    const h2 = $('h2', root);
    const W = root.clientWidth - 2 * KANT;
    if (kendt) indpas(h2, [hus.adresse, kortere(hus.adresse)], W - (tilbage ? 18 : 0)); else h2.textContent = '';
    const linje = tur.svaret ? [arkitekt(hus), stil(hus)].filter(Boolean).join('. ') : '';
    const [om, ord] = [$('.om-huset span', root), [linje, linje.replace('Tegnet af ', '')]];
    if (!indpas(om, ord, W, [[100], [94], [88], [82]])) indpas(om, ord, W);
  }
  let byg = 0;
  function vindue(nu) {
    cancelAnimationFrame(byg);
    const s = station(hus.aar);
    // For a year before the drawings begin there is no window, and no word about one.
    if (s < 0) { win.draw(0, { rest: true, sat: 0 }); $('figcaption', aarets).textContent = ''; return; }
    $('.vindue', aarets).style.marginTop = `${Math.round(win.hoejde(s)) - VIN_H}px`;
    $('figcaption', aarets).innerHTML = vinduesord(hus.aar).replace(' ', '<br>').replace(' i ', '<br>i\u00a0');
    if (nu || still.matches) { win.draw(s, { rest: true, sat: 1 }); return; }
    const t0 = performance.now();
    const trin = (t) => {
      const sat = Math.min(1, Math.max(0, (t - t0 - VENT) / BYG));
      win.draw(s, { rest: sat === 1, sat });
      if (sat < 1) byg = requestAnimationFrame(trin);
    };
    byg = requestAnimationFrame(trin);
  }
  // The picture keeps about two fifths of the screen or more; the rows share the rest.
  function maalPlads() {
    const fri = root.clientHeight - OVER + SLIP - 0.39 * innerHeight;
    R = Math.min(6, Math.max(5, Math.floor(fri / RK)));
    const { fra, vin } = spalter(root.clientWidth);
    for (const [n, v] of [['--r', R], ['--fra', `${fra}px`], ['--vin', `${vin}px`]]) root.style.setProperty(n, v);
  }

  function vis(t) {
    cancelAnimationFrame(byg);
    tur = t;
    hus = D.huse.get(t.id);
    nye = 99;
    maalPlads();
    root.classList.remove('besvaret', 'paa-plads');
    langt.textContent = '';
    side = 0;
    billede.hus(hus, tur.blik);
    if (tur.svaret) { svar(true); return; }
    aar.set(tur.gaet, tur.spoerg);
    knap.textContent = 'Svar';
    knap.hidden = tur.gaet === null;
    titel();
    tegnListe();
    ordene();
    vaelg(tur.aaben, false);
  }
  function svar(nu = false) {
    nye = nu ? 99 : tur.skjult ? 0 : tur.n;
    tur.svaret = true;
    tur.skjult = false;
    root.classList.add('besvaret');
    side = 0;
    titel();
    tegnListe();
    ordene();
    vaelg(nu ? tur.aaben : null, !nu);
    knap.textContent = videre;
    knap.hidden = false;
    vindue(nu);
    aar.answer({ guess: tur.gaet, year: hus.aar, now: nu, slut: () => {
      indpas(langt, [afstand(tur.gaet, hus.aar)], spalter(root.clientWidth).fra - KANT - 11);
      root.classList.add('paa-plads');
    } });
  }
  knap.addEventListener('click', () => {
    if (tur.svaret) { paaVidere(tur); return; }
    if (aar.year === null) return;
    tur.gaet = aar.year;
    state.svar[tur.id] = tur.gaet;
    tur.tegn = hus.spor.length > 0 && Object.keys(state.svar).length <= FOERSTE;
    svar();
    gem();
    paaSvar(tur);
  });
  $('.hjem', root)?.addEventListener('click', () => paaVidere(tur));

  let maal = '';
  new ResizeObserver(() => {
    const nu = `${root.clientWidth}x${root.clientHeight}`;
    if (!tur || nu === maal) return;
    maal = nu;
    maalPlads();
    titel();
    if (!tur.svaret) { tegnListe(); aar.size(); } else if (root.classList.contains('paa-plads')) svar(true);
    billede.stil();
  }).observe(root);

  return { vis, get tur() { return tur; } };
}

// A house about to be guessed at, or one she already knows.
export const nyTur = (id, { blik = null, paany = false } = {}) => {
  const g = paany ? null : gættet(id);
  return { id, gaet: g, n: 0, skjult: false, aaben: null, svaret: g !== null, blik };
};
