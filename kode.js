// The code. A closed window, and under it the place to write what stands on the card. While
// the code is tried the word on the button says so. The code is always remembered on the phone.
import { $ } from './faelles.js';

const LAVT = 430; // px: under this, the keyboard is open and only what is needed has room

export function kodeskaerm(side) {
  side.innerHTML = `<div class="rude" aria-hidden="true"></div>
    <form novalidate>
      <h1>Koden står på kortet</h1>
      <label for="kodefelt">Kode</label>
      <input id="kodefelt" type="text" name="kode" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go">
      <p class="kodefejl" role="alert"></p>
      <button type="submit" class="hoved">Luk op</button>
    </form>`;
  const felt = $('#kodefelt', side);
  const knap = $('.hoved', side);
  const fejlen = $('.kodefejl', side);
  const farve = $('meta[name="theme-color"]');
  const lys = farve.content;
  let svar = null;
  // The keyboard lies over the page and Safari pushes the page up behind it. The screen is
  // what can be seen above the keyboard, so that the button never lies under it.
  const syn = window.visualViewport;
  function plads() {
    if (!syn || !side.classList.contains('vis') || syn.scale > 1.01) return;
    side.style.top = `${syn.pageTop}px`;
    side.style.height = `${syn.height}px`;
    side.classList.toggle('lavt', syn.height < LAVT);
  }
  syn?.addEventListener('resize', plads);
  syn?.addEventListener('scroll', plads);
  const arbejder = (ja) => { knap.textContent = ja ? 'Lukker op' : 'Luk op'; side.classList.toggle('arbejder', ja); felt.readOnly = ja; };
  felt.addEventListener('input', () => { fejlen.textContent = ''; });
  $('form', side).addEventListener('submit', (e) => {
    e.preventDefault();
    if (!svar) return;
    if (!felt.value.trim()) { fejlen.textContent = 'Skriv koden fra kortet.'; felt.focus(); return; }
    felt.blur();
    arbejder(true);
    const s = svar;
    svar = null;
    s({ kode: felt.value, husk: true });
  });
  return {
    kode({ fejl = '' }) {
      side.classList.add('vis');
      // The strip above the page takes the colour of the window frame.
      farve.content = getComputedStyle(side).getPropertyValue('--maling').trim();
      plads();
      arbejder(false);
      fejlen.textContent = fejl;
      // What she wrote stays, so that one letter can be put right.
      if (fejl) felt.focus();
      return new Promise((r) => { svar = r; });
    },
    klar() { side.classList.remove('vis'); felt.value = ''; felt.blur(); farve.content = lys; },
  };
}
