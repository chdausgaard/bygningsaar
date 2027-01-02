// Which house is the oldest? Two pictures, and under them the choice. A touch on a picture
// opens it large, from the street and slantwise; it chooses nothing.
import { D, $, $$, dansk, TAL, aer, fotoHtml, tænd } from './faelles.js';
import { PIL } from './traek.js';

const RUNDE = 10;
const STOR = '<svg viewBox="0 0 20 20" width="18" height="18"><path d="M11.5 3H17v5.5M8.5 17H3v-5.5M17 3l-6 6M3 17l6-6"/></svg>';
const HVILKET = ['Den øverste', 'Den nederste'];

// stort(i): show picture i large. tilbage(): one step back.
export function oevModul({ stort, tilbage }) {
  const side = $('#oev');
  let par = D.oevelse.next();
  let runde = { nr: 0, fejl: [] };
  let svaret = false;
  let blik = 'foto';
  const klip = { x: 50, y: 40, z: 1.05 };

  function tegn() {
    svaret = false;
    side.className = 'skaerm vis';
    if (runde.nr === RUNDE) { tegnSlut(); return; }
    side.innerHTML = `<div class="hovedlinje">${PIL}<h1>Hvilken er ældst?</h1><span class="hvor">Par ${runde.nr + 1} af ${RUNDE}</span></div>
      <div class="parret">${par.map((h, i) => `<div class="valg"><button type="button" data-stort="${i}" aria-label="${HVILKET[i]} bygning, vis stort"><div class="foto">${fotoHtml(h.foto, `${HVILKET[i]} bygning`, klip, false)}</div>${STOR}</button>
        <div class="facit"><b>${h.aar}</b><p>${dansk(h.hvorfor)}</p></div></div>`).join('')}</div>
      <div class="vaelger">${HVILKET.map((t, i) => `<button type="button" data-valg="${i}">${t}</button>`).join('')}</div>
      <div class="knapper"><p class="dom" aria-live="polite"></p><button type="button" class="hoved naeste">Næste par</button></div>
      <div class="stort" hidden></div>`;
    tænd(side);
  }
  function tegnSlut() {
    const n = runde.fejl.length;
    side.innerHTML = `<div class="hovedlinje">${PIL}<h1>Hvilken er ældst?</h1></div>
      <div class="rulle"><div class="slut"><p>Du fandt den ældste i ${TAL[RUNDE - n]} af ${TAL[RUNDE]} par.${n ? ' Her var det omvendt:' : ''}</p>
      ${runde.fejl.map((p) => `<div class="fejl">${[...p].sort((a, b) => a.aar - b.aar).map((h) => `<div><div class="foto">${fotoHtml(h.foto, 'Bygning', klip)}</div><span>${h.aar}</span></div>`).join('')}</div>`).join('')}</div></div>
      <div class="knapper"><button type="button" class="hoved igen">Ti nye par</button></div>`;
    tænd(side);
  }
  function vaelg(i) {
    svaret = true;
    const aeldst = par[0].aar < par[1].aar ? 0 : 1;
    const d = `${Math.abs(par[0].aar - par[1].aar)}\u00a0år ældre`;
    side.classList.add('besvaret');
    const felt = $$('.valg', side);
    side.classList.toggle('kort', felt.some((e) => e.offsetHeight - $('.facit', e).offsetHeight < 120));
    $$('.facit b', side)[i].insertAdjacentHTML('afterend', '<i>Dit valg</i>');
    $('.dom', side).textContent = i === aeldst ? `Ja, ${d}` : `Nej, den anden er ${d}`;
    if (i !== aeldst) runde.fejl.push(par);
    runde.nr += 1;
    if (runde.nr === RUNDE) $('.naeste', side).textContent = 'Færdig';
  }

  // The picture as high as the screen allows; she pulls it sideways to see all of it.
  function tegnStort(i) {
    const h = par[i];
    const felt = $('.stort', side);
    const fil = blik === 'skraa' && h.skraa ? h.skraa : h.foto;
    felt.hidden = false;
    felt.innerHTML = `<div class="hovedlinje">${PIL}<h1>${HVILKET[i]} bygning</h1></div>
      <div class="flade"><div class="foto">${fotoHtml(fil, `${HVILKET[i]} bygning`, null, false)}${fil === h.skraa ? '<i class="her"></i>' : ''}</div></div>
      <div class="knapper"><span class="kredit">${aer(fil)}</span><div class="blik" role="group" aria-label="Billede">${h.skraa ? [['foto', 'Gade'], ['skraa', 'Skråt']].map(([k, t]) => `<button type="button" data-blik="${k}" data-t="${t}" aria-pressed="${k === (fil === h.skraa ? 'skraa' : 'foto')}">${t}</button>`).join('') : ''}</div></div>`;
    const flade = $('.flade', felt);
    const img = $('img', flade);
    img.addEventListener('load', () => { flade.scrollLeft = (flade.scrollWidth - flade.clientWidth) / 2; });
    tænd(flade);
  }

  let aabent = null;
  side.addEventListener('click', (e) => {
    const paa = (s) => e.target.closest(s);
    if (paa('.mangler')) return;
    if (paa('.tilbage')) { tilbage(); return; }
    if (paa('[data-blik]')) { blik = paa('[data-blik]').dataset.blik; tegnStort(aabent); return; }
    if (paa('[data-stort]')) { stort(+paa('[data-stort]').dataset.stort); return; }
    if (paa('[data-valg]') && !svaret) { vaelg(+paa('[data-valg]').dataset.valg); return; }
    if (paa('.igen')) { runde = { nr: 0, fejl: [] }; par = D.oevelse.next(); tegn(); return; }
    if (paa('.naeste')) { par = D.oevelse.next(); tegn(); }
  });

  return {
    par: () => par,
    vis(nr) {
      if (!$('.hovedlinje', side)) tegn();
      const felt = $('.stort', side);
      aabent = nr === undefined || !felt ? null : +nr ? 1 : 0;
      if (aabent !== null) { blik = 'foto'; tegnStort(aabent); } else if (felt) { felt.hidden = true; felt.replaceChildren(); }
    },
  };
}
