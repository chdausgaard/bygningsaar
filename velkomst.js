// The first time: a letter, what the app can do, and then the first building, which is the
// quiz itself. What the letter says, and to whom, is not in this file: it comes locked with
// the other data.
import { $, $$ } from './faelles.js';

// The view over the roofs. Its own unit is a little over three pixels on a phone. The white
// wall in it is where the letter is addressed, so the drawing may get smaller, but no smaller
// than that the words still have room there.
const TAGE = new URL('./tage.svg', import.meta.url).href;
const BREDT = 119.52;       // units across, when the drawing has its full size
const MINDST = 2.6;         // px per unit
const UDSNIT = [[97, 84], [92, 91.3]]; // where the drawing begins and how much is seen, smallest and full size

// The marks beside the four tabs.
const svg = (d) => `<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">${d}</svg>`;
const sti = (farve, d) => `<path fill="${farve}" d="${d}"/>`;
const TEGN = {
  quiz: svg(sti('#6a2830', 'M13 3h38v58H13z') + sti('#e2e6e8', 'M15.85 5.85h6.56v7.5h-6.56zM24.01 5.85h6.56v7.5h-6.56zM15.85 14.95h6.56v7.5h-6.56zM24.01 14.95h6.56v7.5h-6.56zM15.85 25.3h14.72v32.85H15.85zM33.43 5.85h6.56v7.5h-6.56zM41.59 5.85h6.56v7.5h-6.56zM33.43 14.95h6.56v7.5h-6.56zM41.59 14.95h6.56v7.5h-6.56zM33.43 25.3h14.72v32.85H33.43z')),
  kort: svg(sti('#cdd3d6', 'M6 34l14-5 4 11-14 5zM27 8h20v9H36v14h-9zM14 50h18v9H14zM6 8h13v15H6z') + sti('#6a2830', 'M40 30l16-3 4 20-9 2-2-11-7 1z')),
  mine: svg(sti('#3c0f17', 'M4 10l10-3 3 9-10 3zM23 6h9v12h-9z') + sti('#6a2830', 'M4 27h17v6H10v11H4zM27 27l11-3 3 9-11 3zM47 25h12v10H47z') + sti('#96525b', 'M4 51h24v8H4zM35 49h22v14h-6v-8H35z')),
  traek: svg(sti('#cdd3d6', 'M2 42h44v20H2z') + sti('#dfe3e5', 'M50 42h12v20H50z') + sti('#6a2830', 'M2 40L7 28l17-3 17 3 5 12zM18 15h7v11h-7z') + sti('#3c0f17', 'M0 40h48v2.4H0zM17.5 15h8v1.1h-8zM18.62 13.1h1.1V15h-1.1zM20.95 13.1h1.1V15h-1.1zM23.28 13.1h1.1V15h-1.1z')),
};
const PIL = '<svg viewBox="0 0 32 24" width="32" height="24" aria-hidden="true"><path d="M3 12h25M20 4l8 8-8 8"/></svg>';
const KAN = [
  ['quiz', 'Quiz', 'Du ser en bygning og gætter året. Ledetrådene nævner træk, den har, og viser eksempler på dem.'],
  ['kort', 'Kort', 'På en gåtur kan du trykke på den bygning, du står foran.'],
  ['mine', 'Mine bygninger', 'De bygninger, du har dateret, ordnet efter alder.'],
  ['traek', 'Træk', 'Det, der røber en bygnings alder: taget, karnappen, vinduerne, soklen.'],
];

// Fetches the drawing, so that the letter does not come without it.
export function forbered() {
  const i = new Image();
  i.src = TAGE;
  return i.decode().catch(() => {});
}

// videre('kan') after the letter, videre('bygning') after what the app can do.
export function velkomstModul(side, { videre }) {
  side.innerHTML = `
    <div class="trinnet brevet">
      <div class="rulle"><div class="tagene"><h1></h1><p></p></div><div class="brevtekst"></div></div>
      <div class="bund"><button type="button" class="hoved" data-til="kan" aria-label="Videre">${PIL}</button></div>
    </div>
    <div class="trinnet kan">
      <div class="rulle"><h1>Fire måder at kigge på bygninger</h1>
        <ul>${KAN.map(([k, navn, tekst]) => `<li>${TEGN[k]}<div><h2>${navn}</h2><p>${tekst}</p></div></li>`).join('')}</ul>
        <div class="hjemmeskaerm"><h2>Læg den på hjemmeskærmen</h2><p>Tryk på Del og så på »Føj til hjemmeskærm«. Så bliver dine gæt gemt. Koden skal skrives én gang til.</p></div></div>
      <div class="bund"><button type="button" class="hoved" data-til="bygning" aria-label="Videre">${PIL}</button></div>
    </div>`;
  const brevet = $('.brevet', side);
  const tagene = $('.tagene', side);
  const tekst = $('.brevtekst', side);
  side.addEventListener('click', (e) => { const k = e.target.closest('[data-til]'); if (k) videre(k.dataset.til); });

  // The drawing gives way until the whole letter can be seen, and then the space between the
  // lines. On the lowest screens that is not enough: then the letter scrolls, and the button
  // stands still under it.
  function plads() {
    const W = side.clientWidth;
    if (!W) return;
    const fuld = W / BREDT;
    const mindst = Math.min(MINDST, fuld);
    const udsnit = (k) => { const u = fuld > mindst ? (k - mindst) / (fuld - mindst) : 1; return UDSNIT[0].map((a, i) => a + (UDSNIT[1][i] - a) * u); };
    const fylder = (k) => k * udsnit(k)[1];
    let k = mindst;
    for (const taet of [false, true]) {
      side.classList.toggle('taet', taet);
      const fri = $('.rulle', brevet).clientHeight - tekst.offsetHeight;
      if (fylder(mindst) > fri) continue;
      for (k = fuld; k > mindst && fylder(k) > fri;) k = Math.max(mindst, k - 0.01);
      break;
    }
    const [fra, hoejt] = udsnit(k);
    for (const [n, v] of [['--k', `${k}px`], ['--fra', fra], ['--hoejt', hoejt]]) tagene.style.setProperty(n, v);
    // A line over the button only where there is more under it.
    for (const t of $$('.trinnet', side)) { const r = $('.rulle', t); t.classList.toggle('ruller', r.scrollHeight > r.clientHeight + 1); }
  }
  new ResizeObserver(plads).observe(side);

  return {
    vis(trin, brev) {
      tagene.style.backgroundImage = `url("${TAGE}")`; // not before: most days nobody comes here
      $('h1', tagene).textContent = brev.til;
      $('p', tagene).textContent = brev.fra;
      tekst.replaceChildren(...brev.brev.map((t) => Object.assign(document.createElement('p'), { textContent: t })));
      for (const t of $$('.trinnet', side)) { const ja = t.classList.contains(trin === 'kan' ? 'kan' : 'brevet'); t.classList.toggle('vist', ja); t.inert = !ja; }
      plads();
    },
  };
}
