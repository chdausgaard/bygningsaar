// The start, and the way between the screens.
import { start } from './data.js';
import { D, $, $$, brug, state, gem, gættet, forud, meterFraHer, findStille } from './faelles.js';
import { husSkaerm, nyTur } from './hus.js';
import { kortModul } from './kort.js';
import { mineModul } from './mine.js';
import { traekModul } from './traek.js';
import { oevModul } from './oev.js';
import { kodeskaerm } from './kode.js';
import { velkomstModul, forbered } from './velkomst.js';

const TAET = 60; // metres: this close the roof cannot be seen from the pavement
// The welcome comes the first time, until she has been through it, and never to someone who has
// guessed. #velkomst shows it again. On the home screen the app has a memory of its own, and
// there she has read the letter: only its building comes.
const foerste = state.velkommen !== true && !Object.keys(state.svar).length;
const medBrev = foerste || location.hash.startsWith('#velkomst');
const hjemme = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

// ---------------------------------------------------------------- opening
// The type first, then the code if one is needed, then the houses. Until they are there the
// picture's place stands empty; only if it takes time is there a word about it.
await document.fonts.load('17px "Special Gothic"').catch(() => {});
await document.fonts.load('600 17px "Special Gothic"').catch(() => {});
const venter = $('#venter');
const laas = kodeskaerm($('#kode'));
const tagene = medBrev && !(foerste && hjemme) ? forbered() : null;
let brev = null;
async function hent() {
  const p = $('p', venter);
  p.textContent = '';
  $('button', venter)?.remove();
  let ur = 0;
  const vent = () => { clearTimeout(ur); ur = setTimeout(() => { p.textContent = 'Henter bygningerne'; }, 500); };
  vent();
  try {
    brug(await start({
      kode: (o) => { clearTimeout(ur); p.textContent = ''; return laas.kode(o); },
      // Before the letter the window stays closed until there is something behind it.
      klar: () => { if (!medBrev) laas.klar(); vent(); },
      velkomst: medBrev,
    }));
    if (medBrev) await hentBrev();
    await tagene;
    clearTimeout(ur);
    return true;
  } catch (e) {
    clearTimeout(ur);
    laas.klar();
    p.textContent = e.message;
    venter.insertAdjacentHTML('beforeend', '<button type="button" class="hoved">Prøv igen</button>');
    await new Promise((r) => { $('button', venter).onclick = r; });
    return false;
  }
}
async function hentBrev() {
  const v = await D.velkomst();
  brev = v && D.huse.has(v.bygning) ? v : null;
}
while (!(await hent()));
laas.klar();
// Asks the browser to keep her guesses when it clears out. It may say no; then nothing changes.
navigator.storage?.persist?.().catch(() => {});
$('main').hidden = false;
$('#faner').hidden = false;
venter.remove();
$('#kode').remove();

// ---------------------------------------------------------------- the houses on the screen
let dybt = 0;          // steps taken since the tab
let skridt = false;    // the next change of address is a step forward
let faneskift = false; // or a change of tab
const gaaTil = (hash) => { if (location.hash !== hash) { skridt = true; location.hash = hash; } };
const skift = (hash) => { if (location.hash !== hash) { faneskift = true; dybt = 0; location.replace(hash); } };
const tilbage = (hash) => { if (dybt > 0) history.back(); else location.replace(hash); };
// So close to the house that she stands by it, it opens slantwise from above.
const blikFor = (id) => { const h = D.huse.get(id); return h.skraa && meterFraHer([h.lon, h.lat]) < TAET ? 'skraa' : null; };
const naeste = () => {
  const id = D.quiz.next(Object.keys(state.svar));
  state.quiz = nyTur(id, { blik: blikFor(id), paany: true });
  quiz.vis(state.quiz);
  $('#quiz').scrollTop = 0;
  gem();
};
const quiz = husSkaerm($('#quiz'), { videre: 'Næste bygning', paaVidere: naeste, paaSpring: naeste });
const hus = husSkaerm($('#hus'), { tilbage: 'Tilbage til kortet', videre: 'Til kortet', paaVidere: () => tilbage('#kort') });
const kort = kortModul({ aabn: (id) => gaaTil(`#kort/${id}`) });
const mine = mineModul({ visPaaKort: (id) => { skift('#kort'); kort.find(id); } });
const oev = oevModul({ stort: (i) => gaaTil(`#oev/${i}`), tilbage: () => tilbage(location.hash === '#oev' ? '#traek' : '#oev') });
const traek = traekModul({ par: oev.par, tilbage: () => tilbage('#traek') });
const velkomst = velkomstModul($('#velkomst'), { videre: (til) => { if (til === 'kan') gaaTil('#velkomst/kan'); else { denFoerste(); skift('#quiz'); } } });
// The building the letter ends at: the quiz as it always is, but for the question.
function denFoerste() {
  state.velkommen = true;
  // She may have swiped back to the letter: then her year and her clues still stand.
  if (state.quiz?.spoerg && !state.quiz.svaret) return;
  state.quiz = { ...nyTur(brev.bygning, { blik: 'gade', paany: true }), spoerg: brev.spoergsmaal };
}
function visVelkomst(trin) {
  // Asked for in a running app: the letter has to be fetched first.
  if (!brev) { hentBrev().catch(() => {}).then(() => { if (!/^#velkomst/.test(location.hash)) return; if (brev) rute(); else skift('#quiz'); }); return false; }
  if (foerste && state.velkommen !== true) state.velkommen = location.hash;
  velkomst.vis(trin, brev);
  forud(D.huse.get(brev.bygning).skraa);
  return true;
}

// ---------------------------------------------------------------- where she is
// The address after # says it: quiz, kort, kort/<house>, mine, traek, traek/<feature>/<form>,
// oev, oev/<picture>, and velkomst, velkomst/kan over it all. A tab is a place; what opens from it is a step, and the phone's own
// gesture goes back.
const skaerme = Object.fromEntries(['quiz', 'kort', 'hus', 'mine', 'traek', 'side', 'oev', 'velkomst'].map((n) => [n, $(`#${n}`)]));
let fraHus = false;    // the feature was opened from a house
const sidste = {};     // where she was in each tab
function rute() {
  const hash = location.hash || '#quiz';
  const [navn, a, b] = hash.slice(1).split('/');
  let skaerm = navn === 'kort' && a ? 'hus' : navn === 'traek' && a ? 'side' : skaerme[navn] && navn !== 'hus' && navn !== 'side' ? navn : 'quiz';
  if (skaerm === 'velkomst' && !visVelkomst(a)) return;
  if (skaerm === 'hus' && !D.huse.has(a)) skaerm = 'kort';
  if (skaerm === 'side' && !traek.side(a, b, fraHus)) skaerm = 'traek';
  for (const [n, el] of Object.entries(skaerme)) { el.classList.toggle('vis', n === skaerm); el.inert = n !== skaerm; }
  $('#faner').inert = skaerm === 'velkomst';
  if (skaerm === 'velkomst') { gem(); return; }
  const fane = skaerm === 'hus' ? 'kort' : skaerm === 'side' || skaerm === 'oev' ? (fraHus ? sidste.fane : 'traek') : skaerm;
  $$('#faner a').forEach((l) => (l.hash === `#${fane}` ? l.setAttribute('aria-current', 'page') : l.removeAttribute('aria-current')));
  if (skaerm !== 'side' || !fraHus) { sidste[fane] = hash; sidste.fane = fane; state.rute = hash; }
  if (skaerm === 'quiz') { if (!state.quiz || !D.huse.has(state.quiz.id)) naeste(); else if (quiz.tur !== state.quiz) quiz.vis(state.quiz); }
  if (skaerm === 'hus' && (hus.tur?.id !== a || (!hus.tur.svaret && gættet(a) !== null))) {
    if (state.hus?.id !== a || (!state.hus.svaret && gættet(a) !== null)) state.hus = nyTur(a, { blik: blikFor(a) });
    hus.vis(state.hus);
  }
  if (skaerm === 'kort') kort.vis();
  if (skaerm === 'mine') mine.vis();
  if (skaerm === 'traek') traek.vis();
  if (skaerm === 'oev') oev.vis(a);
  gem();
}
addEventListener('hashchange', () => {
  if (skridt) { dybt += 1; skridt = false; } else if (!faneskift) dybt = Math.max(0, dybt - 1);
  faneskift = false;
  if (!/#traek\/./.test(location.hash)) fraHus = false;
  rute();
});
// Every step forward is a link or gaaTil; the tabs put one place in another's stead.
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  if (!a.closest('#faner')) { fraHus = Boolean(a.closest('.huset')); skridt = true; return; }
  e.preventDefault();
  const fane = a.hash.slice(1);
  // From another tab: back to where she was in this one. From inside it: to its first page.
  const maal = sidste.fane === fane || !sidste[fane] ? a.hash : sidste[fane];
  fraHus = false;
  if (location.hash === maal) rute(); else skift(maal);
});
document.addEventListener('touchstart', () => {}, { passive: true }); // lets :active work in Safari

findStille();
if (foerste && brev) {
  if (hjemme) denFoerste();
  history.replaceState(null, '', hjemme ? '#quiz' : state.velkommen || '#velkomst');
}
if (!location.hash) history.replaceState(null, '', state.rute || '#quiz');
rute();
document.documentElement.dataset.klar = '1';
