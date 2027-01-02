// Træk: what to look at, from the roof down, each feature's forms side by side from old to
// new. The exercise (oev.js) stands first.
import { D, $, $$, still, dansk, navn, spand, aer, fotoHtml, tænd } from './faelles.js';
import { makeAar } from './aarstal.js';
import { makeVindue } from './vindue.js';
import { TEGNING, tegning } from './tegning.js';
import { OPPEFRA, TRIN, FORM, EMNE } from './udsnit.js';

export const PIL = '<button type="button" class="ikon tilbage" aria-label="Tilbage"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M14.5 5l-7 7 7 7"/></svg></button>';

// par(): the two houses that wait in the exercise. tilbage(): one step back.
export function traekModul({ par, tilbage }) {
  const liste = $('#traekliste');
  const ordnet = OPPEFRA.map((id) => D.traek.find((t) => t.id === id)).filter(Boolean);
  const aar = makeAar($('#traek-aar'), { vindue: true, tom: 'Hvad byggede man hvornår?', onYear: iBrug });

  // ---------------------------------------------------------------- all ten
  // Set a year here too: the forms that were built that year get a bar in her colour.
  function iBrug(y) {
    $$('.trin[data-a]', liste).forEach((e) => e.classList.toggle('uden', y === null || y < +e.dataset.a || y > +e.dataset.b));
  }
  const udsnit = (t, i) => { const [navn_, x, y, z] = TRIN[t.id][i]; const p = t.stages[i].photos; const q = p.find((f) => f.file === `${navn_}.webp`); return q ? [q, { x, y, z }] : [p[0], { x: 50, y: 50, z: 1 }]; };
  const emne = (t) => EMNE[t.id] ?? navn(t.name);
  function tegn() {
    liste.innerHTML = `<a class="oevlinje" href="#oev"><div class="foto"></div><div class="foto"></div><p><u class="link">Hvilken bygning er ældst?</u><span>Ti par</span></p></a>
      ${ordnet.map((t) => `<a class="raekke" href="#traek/${t.id}"><h2>${emne(t)}</h2><div class="stribe-af">${t.stages.map((s, i) => {
        const [p, c] = udsnit(t, i);
        return `<div class="trin" data-a="${s.range[0]}" data-b="${s.range[1]}"><div class="foto">${fotoHtml(p.file, '', c)}</div><b>${FORM[t.id][i]}</b><span>${spand(s.range)}</span></div>`;
      }).join('')}</div></a>`).join('')}`;
    tænd(liste);
  }
  function tegnPar() {
    $$('.oevlinje .foto', liste).forEach((e, i) => {
      const { foto } = par()[i];
      if (e.dataset.foto === foto) return;
      e.dataset.foto = foto;
      e.innerHTML = fotoHtml(foto, '', { x: 50, y: 40, z: 1.05 });
      tænd(e);
    });
  }
  // The first screen ends in the next feature, so that one sees there are more: its name and
  // the beginning of its pictures. The photographs take the height that is left.
  const KIG = 72;
  function hoejde() {
    const r = $('.raekke', liste);
    if (!r) return;
    const foto = $('.trin .foto', r).offsetHeight;
    const plads = liste.clientHeight - r.offsetTop - KIG;
    const rest = r.offsetHeight - foto;
    const n = Math.max(1, Math.round(plads / (rest + 124)));
    liste.style.setProperty('--foto', `${Math.max(84, Math.min(168, Math.floor(plads / n - rest)))}px`);
  }

  // ---------------------------------------------------------------- one feature
  // The forms stand in a row from old to new, and the photographs below are one strip in the
  // same order. A tap on a form goes to its photographs; a swipe is a step forward in time,
  // and the row follows.
  const side = $('#side .rulle');
  function visSide(id, nr = 0, fraHus = false) {
    const t = D.traek.find((x) => x.id === id);
    if (!t) return false;
    const vin = id === 'vinduer';
    const tegnet = `${id}/0` in TEGNING; // the forms are drawn, as the windows are
    const fotos = t.stages.flatMap((s, i) => s.photos.map((p) => ({ ...p, i })));
    const form = (s, i) => {
      if (vin) return '<svg class="vindue"></svg>';
      if (tegnet) return tegning(`${id}/${i}`, Math.min(112, (side.clientWidth - 36) / t.stages.length - 10), 78);
      const [p, c] = udsnit(t, i);
      return `<div class="foto">${fotoHtml(p.file, '', c, false)}</div>`;
    };
    side.innerHTML = `<div class="hovedlinje">${PIL}<h1>${emne(t)}</h1></div><p class="om">${dansk(t.plain)}</p>
      ${t.stages.length > 1 ? `<div class="former${vin ? ' vin' : tegnet ? ' vin tegnet' : ''}">${t.stages.map((s, i) => `<button type="button" data-trin="${i}" aria-label="${FORM[id][i]}, ${spand(s.range)}">${form(s, i)}<b data-t="${FORM[id][i]}">${FORM[id][i]}</b><span>${spand(s.range)}</span></button>`).join('')}</div>` : ''}
      <div class="bane">${fotos.map((p) => `<figure><div class="foto">${fotoHtml(p.file, p.caption ?? '')}</div><figcaption><span>Bygget ${p.year}</span><span class="kredit">${aer(p)}</span></figcaption></figure>`).join('')}</div>
      <div class="trinene">${t.stages.map((s, i) => `<div><h2>${FORM[id][i]}, især ${spand(s.range)}</h2>${s.note ? `<p>${dansk(s.note)}</p>` : ''}</div>`).join('')}</div>
      <div class="laes">${t.trap ? `<p>${dansk(t.trap)}</p>` : ''}<p>${dansk(t.why)}</p></div>`;
    $('#side').classList.toggle('fra', fraHus);
    side.scrollTop = 0;
    tænd(side);
    if (vin) {
      const k = (side.clientWidth - 112) / 5.28;
      $$('.former .vindue', side).forEach((svg, i) => makeVindue(svg, { scale: k, height: Math.ceil(1.84 * k) + 1, fit: true }).draw([0, 2, 3, 4][i], { rest: true }));
    }
    const bane = $('.bane', side);
    // What belongs to the form fills the first screen; the longer text begins below it.
    const rest = $('.laes', side).offsetTop - $('.foto', bane).offsetHeight;
    side.style.setProperty('--billede', `${Math.max(150, Math.min(330, side.clientHeight - rest))}px`);
    const felt = () => (bane.children[1] ? bane.children[1].offsetLeft - bane.children[0].offsetLeft : bane.clientWidth);
    let nu = -1;
    const følg = () => {
      const k = Math.min(fotos.length - 1, Math.round(bane.scrollLeft / felt()));
      [...bane.children].forEach((f, j) => f.classList.toggle('foran', j === k));
      const i = fotos[k].i;
      if (i === nu) return;
      nu = i;
      $$('.former button', side).forEach((b, j) => b.setAttribute('aria-pressed', j === i));
      $$('.trinene > div', side).forEach((d, j) => d.classList.toggle('vises', j === i));
    };
    const gaa = (i, behavior) => bane.scrollTo({ left: Math.max(0, fotos.findIndex((p) => p.i === i)) * felt(), behavior });
    bane.addEventListener('scroll', følg, { passive: true });
    $('.former', side)?.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) gaa(+b.dataset.trin, still.matches ? 'auto' : 'smooth'); });
    gaa(+nr, 'auto');
    følg();
    return true;
  }
  side.addEventListener('click', (e) => { if (e.target.closest('.tilbage')) tilbage(); });
  $('.retur button').addEventListener('click', () => tilbage());

  aar.set(null);
  return {
    vis() { if (!liste.firstChild) tegn(); tegnPar(); hoejde(); aar.size(); iBrug(aar.year); },
    side: visSide,
  };
}
