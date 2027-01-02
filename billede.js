// The picture of a house: from the street, slantwise, from above. Its box has one size from
// the question to the answer; only an example divides it in two, and then the frame itself
// gets lower, so that nothing ever lies on Street View. Each view has its own layer, which
// stays in the page as long as the house does: a live frame is not loaded again when she
// changes view, tab or clue.
import { D, $, $$, still, UD, esc, aer, navn, fotoHtml, tænd } from './faelles.js';
import { noegleAf, tegning } from './tegning.js';
import { TRIN, EKSEMPEL } from './udsnit.js';

const BLIK = [['gade', 'Gade'], ['skraa', 'Skråt'], ['ovenfra', 'Ovenfra']];
const ALT = { skraa: 'Bygningen set skråt fra oven', ovenfra: 'Bygningen set lige ovenfra' };
const MELLEM = 4;
const TAVS = 20_000; // ms before a silent Street View is given up

export const findes = (hus) => BLIK.filter(([k]) => hus[k]);

// The example's crop: the part of the photograph that is the thing itself.
function klipAf(fil) {
  if (EKSEMPEL[fil]) { const [x, y, z] = EKSEMPEL[fil]; return { x, y, z }; }
  const [, x, y, z] = Object.values(TRIN).flat().find(([n]) => `${n}.webp` === fil) ?? [0, 50, 50, 1];
  return { x, y, z };
}

// root holds .ramme (the house), .eksempel and the line with .blik and .kredit; fuld() is the
// height there is.
export function billedModul(root, { fuld, valgt, luk }) {
  const ramme = $('.ramme', root);
  const eks = $('.eksempel', root);
  const kredit = $('.billedlinje .kredit', root);
  const knapper = $('.blik', root);
  let hus = null;
  let blik = null;
  let spor = null; // the feature whose example is open

  function gadelag(lag) {
    lag.className = 'foto lag henter';
    const src = D.gade(hus);
    if (!src) {
      const link = D.gadeLink(hus);
      lag.classList.add('hentet', 'uden-gade');
      lag.innerHTML = `<p>Street View kan ikke vises her.${link ? ` <a class="link" href="${esc(link)}" target="_blank" rel="noopener">Se det i Google Maps</a>` : ''}</p>`;
      return;
    }
    // Without a connection there is nothing to ask for. It comes by itself when she is back.
    if (navigator.onLine === false) {
      lag.innerHTML = '<button type="button" class="mangler">Street View kræver internet. <u>Prøv igen</u></button>';
      addEventListener('online', () => { if (lag.isConnected && !$('iframe', lag)) lag.dispatchEvent(new CustomEvent('igen')); }, { once: true });
      return;
    }
    const f = document.createElement('iframe');
    f.title = 'Bygningen set fra gaden';
    f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    // Google says nothing when it fails. If the frame is silent for long she is told.
    const ur = setTimeout(() => {
      if (!lag.isConnected || lag.classList.contains('hentet')) return;
      f.remove();
      lag.insertAdjacentHTML('beforeend', '<button type="button" class="mangler">Street View svarer ikke. <u>Prøv igen</u></button>');
    }, TAVS);
    f.addEventListener('load', () => { clearTimeout(ur); lag.classList.add('hentet'); });
    f.src = src;
    lag.append(f);
  }
  function vis(key) {
    blik = key;
    let lag = $(`[data-lag="${key}"]`, ramme);
    if (!lag && key) {
      lag = document.createElement('div');
      lag.dataset.lag = key;
      if (key === 'gade') {
        gadelag(lag);
        lag.addEventListener('igen', () => { lag.replaceChildren(); gadelag(lag); });
      } else {
        lag.className = 'foto lag henter';
        lag.innerHTML = `${fotoHtml(hus[key], ALT[key], null, false)}<i class="her"></i>`;
      }
      ramme.append(lag);
      const ny = lag;
      $('img', ny)?.addEventListener('load', () => sigt(ny, ramme.clientWidth, ramme.clientHeight));
      tænd(lag);
    }
    $$('.lag', ramme).forEach((l) => l.classList.toggle('vist', l === lag));
    $$('button', knapper).forEach((b) => b.setAttribute('aria-pressed', b.dataset.blik === key));
  }

  // Where the house is in a photograph from the air: a share of the whole picture, from the
  // data; the middle if nothing is said, and no mark if it cannot be seen. The picture is cut
  // at its middle as long as the mark is well inside what is left, and else just so much to
  // the side that it is.
  const INDE = 0.24;
  function sigt(lag, W, H) {
    const img = $('img', lag);
    const her = $('.her', lag);
    if (!img || !her) return;
    const m = hus.maerke?.[lag.dataset.lag];
    her.hidden = m === null;
    const [b, h] = [img.naturalWidth || 4, img.naturalHeight || 3];
    const k = Math.max(W / b, H / h);
    const led = (del, stor, lille) => {
      const fri = lille - stor; // how much is cut away, below zero
      const fra = Math.min(0, Math.max(fri, Math.min(Math.max(fri / 2, lille * INDE - del * stor), lille * (1 - INDE) - del * stor)));
      return [fri ? (100 * fra) / fri : 50, del * stor + fra];
    };
    const [x, venstre] = led(m?.[0] ?? 0.5, b * k, W);
    const [y, top] = led(m?.[1] ?? 0.5, h * k, H);
    img.style.objectPosition = `${x}% ${y}%`;
    her.style.left = `${venstre}px`;
    her.style.top = `${top}px`;
  }
  function hoejde(px) {
    ramme.style.height = `${px}px`;
    for (const lag of $$('.lag', ramme)) sigt(lag, ramme.clientWidth, px);
  }

  let senere = 0;
  function stil(glid = false) {
    const h = fuld();
    if (!h) return;
    const to = Boolean(spor);
    const havde = eks.classList.contains('vises');
    kredit.textContent = blik && blik !== 'gade' ? 'Klimadatastyrelsen' : '';
    const oppe = to ? Math.floor((h - MELLEM) / 2) : h;
    const ms = glid && !still.matches ? 320 : 0;
    clearTimeout(senere);
    eks.getAnimations().forEach((a) => a.cancel());
    eks.classList.toggle('vises', to);
    if (to) { eks.style.top = `${oppe + MELLEM}px`; eks.style.height = `${h - oppe - MELLEM}px`; }
    const faerdig = () => { hoejde(oppe); eks.style.visibility = to ? 'inherit' : 'hidden'; };
    if (!ms || to === havde) { faerdig(); return; }
    // Opening: the house's frame takes its size at once and the example comes up under it.
    // Closing: the example goes first, and then the frame has the whole height again.
    eks.style.visibility = 'inherit';
    const nede = { transform: `translateY(${h - oppe}px)` };
    if (to) { hoejde(oppe); eks.animate([nede, { transform: 'none' }], { duration: ms, easing: UD }); return; }
    eks.animate([{ transform: 'none' }, nede], { duration: 200, easing: UD, fill: 'forwards' });
    senere = setTimeout(faerdig, 190);
  }

  knapper.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    vis(b.dataset.blik);
    valgt(blik);
    stil();
  });
  eks.addEventListener('click', (e) => { if (!e.target.closest('.mangler')) luk(); });

  return {
    // A house comes in, with the view it opens on.
    hus(h, oenske) {
      hus = h; spor = null;
      const f = findes(hus);
      knapper.innerHTML = f.length < 2 ? '' : f.map(([k, t]) => `<button type="button" data-blik="${k}" data-t="${t}">${t}</button>`).join('');
      ramme.replaceChildren();
      eks.replaceChildren();
      vis(f.some(([k]) => k === oenske) ? oenske : f[0]?.[0] ?? null);
      valgt(blik);
      // The other views are fetched at once, so that they are there when she asks.
      for (const k of ['skraa', 'ovenfra']) if (hus[k] && k !== blik) D.billede(hus[k]).catch(() => {});
      stil();
    },
    // An example opens, changes or closes.
    eksempel(t, glid = true) {
      if (t && t.foto !== spor?.foto) {
        // A form is drawn first, and the photograph beside it shows the same on a real house.
        const tegnet = tegning(noegleAf(t), 124, 108);
        const foto = fotoHtml(t.foto, `En anden bygning: ${navn(t.navn)}`, klipAf(t.foto), false);
        eks.classList.toggle('medtegning', Boolean(tegnet));
        eks.innerHTML = `${tegnet ? `<div class="skitse">${tegnet}</div><div class="foto halv">${foto}</div>` : foto}<p class="skilt">Eksempel <span class="kredit">${aer(t.foto)}</span></p>`;
        tænd(eks);
      }
      spor = t;
      stil(glid);
    },
    stil,
  };
}
