// Pure game logic for the building-dating quiz.
// No browser globals or DOM imports; testable directly with Node.

export const UNKNOWN_YEAR = 1000;
export const MIN_INPUT_YEAR = 1100;
export const SLIDER_MIN_YEAR = 1850;
export const SLIDER_MAX_YEAR = 2025;
export const SLIDER_DEFAULT_YEAR = 1900;
export const DEFAULT_VISIBLE_CLUES = 3;

export const VISIBLE_FIELDS = Object.freeze([
  'stilart',
  'bygningsdel',
  'gavlkonstruktion',
  'gesims',
  'hovedplan',
  'kvist',
  'sokkel',
  'tagkonstruktion',
  'udsmykning',
  'ydermur',
]);

export const FIELD_LABELS_DA = Object.freeze({
  stilart: 'Stilart',
  bygningsdel: 'Bygningsdel',
  gavlkonstruktion: 'Gavl',
  gesims: 'Gesims',
  hovedplan: 'Hovedplan',
  kvist: 'Kvist',
  sokkel: 'Sokkel',
  tagkonstruktion: 'Tag',
  udsmykning: 'Udsmykning',
  ydermur: 'Ydermur',
});

// Warm-to-cool palette covering construction eras.
export const DECADE_BUCKETS = Object.freeze([
  { key: 'pre-1880', label: 'Før 1880', minYear: -Infinity, maxYear: 1879, color: '#7c2d12' },
  { key: '1880s', label: '1880’erne', minYear: 1880, maxYear: 1889, color: '#b8442a' },
  { key: '1890s', label: '1890’erne', minYear: 1890, maxYear: 1899, color: '#d47a27' },
  { key: '1900s', label: '1900’erne', minYear: 1900, maxYear: 1909, color: '#c49b22' },
  { key: '1910-1929', label: '1910–20’erne', minYear: 1910, maxYear: 1929, color: '#6b8e4e' },
  { key: '1930-1959', label: '1930–50’erne', minYear: 1930, maxYear: 1959, color: '#2d6a4f' },
  { key: '1960-1989', label: '1960–80’erne', minYear: 1960, maxYear: 1989, color: '#2c6e8a' },
  { key: '1990-plus', label: '1990+', minYear: 1990, maxYear: 9999, color: '#1e3a5f' },
]);

export const MAP_COLORS = Object.freeze({
  unguessedFill: '#9aa5b1',
  unguessedLine: '#4a5565',
  nonQuizFill: '#e8e2d8',
  nonQuizLine: '#cfc7ba',
  selectedLine: '#1e3a5f',
  fallbackGuessed: '#6f7c8a',
});

const BAAND_ORNAMENT_CODES = new Set([
  'Frise, bånd',
  'Vindues-, dør- eller portindfatning',
  'Fordakning',
  'Detaljer i natursten, puds, cement eller metal',
  'Lodrette skulpturelle elementer (søjler)',
]);

const SPOT_DISTRACTOR_CATALOG = Object.freeze([
  { trait: 'kvaderpuds', stage: 0, label: 'Kvaderpuds' },
  { trait: 'sokkel', stage: 1, label: 'Støbt sokkel' },
  { trait: 'karnap', stage: 1, label: 'Karnap' },
  { trait: 'altan', stage: 1, label: 'Altan' },
  { trait: 'taget', stage: 0, label: 'Københavnertag' },
  { trait: 'taget', stage: 1, label: 'Mansardtag' },
  { trait: 'taget', stage: 2, label: 'Valmtag' },
  { trait: 'taget', stage: 3, label: 'Fladt tag' },
  { trait: 'taarn', stage: 0, label: 'Tårn & spir' },
  { trait: 'taarn', stage: 1, label: 'Frontspids' },
  { trait: 'baand', stage: 0, label: 'Bånd & pynt' },
]);

function isNumericInput(value) {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') {
    return false;
  }
  return Number.isFinite(Number(value));
}

function parseKnownYear(value) {
  if (!isNumericInput(value)) return null;
  const intYear = Math.trunc(Number(value));
  return intYear === UNKNOWN_YEAR ? null : intYear;
}

function shuffleWithRng(items, rng = Math.random) {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const raw = Math.floor(rng() * (i + 1));
    const j = Math.max(0, Math.min(i, raw));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Extract valid answer year from a building record.
 * Only missing values and BBR's 1000 ("unknown") count as missing.
 */
export function getAnswerYear(building) {
  if (!building) {
    return null;
  }
  return parseKnownYear(building.year_bbr);
}

/**
 * Compute points: max(0, 100 - 5 * |guess - answer|).
 */
export function computePoints(guessYear, answerYear) {
  if (!isNumericInput(guessYear) || !isNumericInput(answerYear)) {
    return null;
  }
  const diff = Math.abs(Math.round(Number(guessYear)) - Math.round(Number(answerYear)));
  return Math.max(0, 100 - 5 * diff);
}

/**
 * Compute points for a guess. Hints are unlimited and free (0 point penalty),
 * while hintsUsed is still recorded on the guess for display.
 */
export function computePointsWithHints(guessYear, answerYear, _hintsUsed = 0) {
  return computePoints(guessYear, answerYear);
}

/**
 * Compute signed and absolute year error with Danish phrasing.
 */
export function describeYearError(guessYear, answerYear) {
  if (!isNumericInput(guessYear) || !isNumericInput(answerYear)) {
    return { diff: null, absDiff: null, label: '' };
  }
  const g = Math.round(Number(guessYear));
  const a = Math.round(Number(answerYear));
  const diff = g - a;
  const absDiff = Math.abs(diff);
  if (absDiff === 0) {
    return { diff: 0, absDiff: 0, label: 'Ramte plet' };
  }
  const unit = absDiff === 1 ? 'år' : 'år';
  const dir = diff < 0 ? 'for tidligt' : 'for sent';
  return {
    diff,
    absDiff,
    label: `${absDiff} ${unit} ${dir}`,
  };
}

/**
 * Return the decade floor for a valid year.
 */
export function getDecade(year) {
  const intYear = parseKnownYear(year);
  if (intYear === null) {
    return null;
  }
  return Math.floor(intYear / 10) * 10;
}

/**
 * Find the decade bucket (label + colour) for a year.
 */
export function getDecadeBucket(year) {
  const intYear = parseKnownYear(year);
  if (intYear === null) {
    return null;
  }
  for (const bucket of DECADE_BUCKETS) {
    if (intYear >= bucket.minYear && intYear <= bucket.maxYear) {
      return bucket;
    }
  }
  return null;
}

/**
 * Return the map fill colour for a building's answer year.
 */
export function getDecadeColor(year) {
  const bucket = getDecadeBucket(year);
  return bucket ? bucket.color : MAP_COLORS.fallbackGuessed;
}

/**
 * Split a full Danish address into street heading and postal/district line.
 * Example: "Eksempelsti 1, 9999 Prøveby" -> { street: "Eksempelsti 1", area: "9999 Prøveby" }
 */
export function splitAddress(address) {
  if (typeof address !== 'string') {
    return { street: '', area: '' };
  }
  const trimmed = address.trim();
  if (!trimmed) {
    return { street: '', area: '' };
  }
  const commaIdx = trimmed.indexOf(',');
  if (commaIdx === -1) {
    return { street: trimmed, area: '' };
  }
  return {
    street: trimmed.slice(0, commaIdx).trim(),
    area: trimmed.slice(commaIdx + 1).trim(),
  };
}

/**
 * Convert a single dating rule into structured clue parts for display.
 */
export function formatClue(rule) {
  const from = Math.round(Number(rule.year_p25));
  const to = Math.round(Number(rule.year_p75));
  const n = Math.round(Number(rule.n));
  return {
    field: rule.field,
    fieldLabel: rule.fieldLabel || FIELD_LABELS_DA[rule.field] || rule.field,
    code: String(rule.code),
    from,
    to,
    n,
  };
}

/**
 * Filter dating rules to visible passer-by fields, drop "And*" codes,
 * and sort by median year ascending (then narrowest IQR, then code).
 */
export function getVisibleRules(datingRules) {
  if (!Array.isArray(datingRules)) return [];
  const visibleSet = new Set(VISIBLE_FIELDS);
  return datingRules
    .filter((r) => (
      r &&
      visibleSet.has(r.field) &&
      typeof r.code === 'string' &&
      !r.code.startsWith('And')
    ))
    .map((r) => ({
      ...r,
      iqr: Number.isFinite(Number(r.iqr))
        ? Number(r.iqr)
        : Number(r.year_p75) - Number(r.year_p25),
      fieldLabel: FIELD_LABELS_DA[r.field] || r.field,
    }))
    .sort((a, b) => (
      (a.year_median - b.year_median) ||
      (a.iqr - b.iqr) ||
      a.code.localeCompare(b.code, 'da')
    ));
}

/**
 * Compute shared decade-aligned year axis bounds for the Spor range bars.
 */
export function getRulesAxisBounds(rules) {
  if (!Array.isArray(rules) || rules.length === 0) {
    return { min: 1860, max: 1970 };
  }
  let minVal = Infinity;
  let maxVal = -Infinity;
  for (const r of rules) {
    const p25 = Number(r.year_p25);
    const p75 = Number(r.year_p75);
    if (Number.isFinite(p25) && p25 < minVal) minVal = p25;
    if (Number.isFinite(p75) && p75 > maxVal) maxVal = p75;
  }
  if (!Number.isFinite(minVal) || !Number.isFinite(maxVal)) {
    return { min: 1860, max: 1970 };
  }
  const min = Math.floor(minVal / 10) * 10;
  const max = Math.ceil(maxVal / 10) * 10;
  return { min, max: max > min ? max : min + 10 };
}

/**
 * Build sorted clue lines for a building, narrowest IQR range first.
 */
export function getBuildingClues(building, datingRules) {
  if (!building || !Array.isArray(building.codes) || !Array.isArray(datingRules)) {
    return [];
  }
  const visibleRules = getVisibleRules(datingRules);
  const ruleIndex = new Map();
  for (const rule of visibleRules) {
    ruleIndex.set(`${rule.field}\0${rule.code}`, rule);
  }

  const seen = new Set();
  const matched = [];
  for (const item of building.codes) {
    if (!item || !item.field || !item.code) continue;
    const key = `${item.field}\0${item.code}`;
    if (seen.has(key)) continue;
    const rule = ruleIndex.get(key);
    if (!rule) continue;
    seen.add(key);
    const parts = formatClue(rule);
    matched.push({
      ...parts,
      iqr: rule.iqr,
      year_p25: rule.year_p25,
      year_median: rule.year_median,
      year_p75: rule.year_p75,
    });
  }

  matched.sort((a, b) => (
    (a.iqr - b.iqr) ||
    (b.n - a.n) ||
    a.code.localeCompare(b.code, 'da')
  ));

  return matched;
}

/**
 * Map a building's actual FBB codes, floors, and stilart (NEVER peeking at year_bbr)
 * to at most maxHints strictly non-overlapping visual trait hints (max 1 per trait ID).
 * Default maxHints = Infinity returns all non-overlapping visual hints, sharpest first.
 */
export function getBuildingVisualHints(building, maxHints = Infinity) {
  if (!building || typeof building !== 'object') return [];
  const rawLimit = maxHints === undefined || maxHints === null ? Infinity : Number(maxHints);
  if (Number.isNaN(rawLimit) || rawLimit <= 0) return [];
  const limit = rawLimit === Infinity ? Infinity : Math.floor(rawLimit);
  if (limit === 0) return [];

  const codes = Array.isArray(building.codes) ? building.codes : [];
  const byField = new Map();
  for (const item of codes) {
    if (!item || typeof item.field !== 'string' || typeof item.code !== 'string') continue;
    let set = byField.get(item.field);
    if (!set) {
      set = new Set();
      byField.set(item.field, set);
    }
    set.add(item.code);
  }

  const hasCode = (field, code) => {
    const set = byField.get(field);
    return Boolean(set && set.has(code));
  };
  const fieldValues = (field) => {
    const set = byField.get(field);
    return set ? Array.from(set) : [];
  };

  const floors = isNumericInput(building.floors) ? Number(building.floors) : null;
  const stilartStr = typeof building.stilart === 'string' ? building.stilart.trim() : '';
  const isFunkis = stilartStr === 'Funktionalisme' || hasCode('stilart', 'Funktionalisme');
  const hasStobtSokkel = hasCode('sokkel', 'Støbt (beton)');
  const udsmykningVals = fieldValues('udsmykning');
  const hasKvaderpuds = udsmykningVals.some((c) => c.startsWith('Markeret, sokkelpræget underfacade'));

  const bestByTrait = new Map();
  const consider = (candidate) => {
    const prev = bestByTrait.get(candidate.trait);
    if (!prev || candidate.priority < prev.priority) {
      bestByTrait.set(candidate.trait, candidate);
    }
  };

  // 1. taget
  if (hasCode('tagkonstruktion', 'Kuppel-/hjelmtag') && floors !== null && floors >= 3) {
    consider({ trait: 'taget', stage: 0, label: 'Københavnertag', priority: 1 });
  }
  if (hasCode('tagkonstruktion', 'Mansardtag') || hasCode('kvist', 'Manzardkvist')) {
    consider({ trait: 'taget', stage: 1, label: 'Mansardtag', priority: 1 });
  }
  if (hasCode('tagkonstruktion', 'Fladt tag (built up)')) {
    consider({ trait: 'taget', stage: 3, label: 'Fladt tag', priority: 1 });
  }
  if (hasCode('tagkonstruktion', 'Valmtag')) {
    consider({ trait: 'taget', stage: 2, label: 'Valmtag', priority: 2 });
  }

  // 2. sokkel
  if (hasStobtSokkel) {
    consider({ trait: 'sokkel', stage: 1, label: 'Støbt sokkel', priority: 1 });
  }
  if (hasCode('sokkel', 'Granit/kampesten') || hasCode('sokkel', 'Sandsten')) {
    consider({ trait: 'sokkel', stage: 0, label: 'Granitsokkel', priority: 5 });
  }
  if (
    hasCode('sokkel', 'Pudset sokkel (materialet kan ikke erkendes)') ||
    hasCode('sokkel', 'Markeret, puds eller maling')
  ) {
    consider({ trait: 'sokkel', stage: 0, label: 'Pudset sokkel', priority: 8 });
  }

  // 3. kvaderpuds
  if (hasKvaderpuds) {
    consider({ trait: 'kvaderpuds', stage: 0, label: 'Kvaderpuds', priority: 2 });
  }

  // 4. karnap
  if (hasCode('bygningsdel', 'Karnap')) {
    const stage = hasStobtSokkel ? 2 : (hasKvaderpuds ? 0 : 1);
    consider({ trait: 'karnap', stage, label: 'Karnap', priority: 2 });
  }

  // 5. taarn
  if (
    hasCode('bygningsdel', 'Tårn, spir, tagrytter') ||
    hasCode('bygningsdel', 'Beboelsestårn, trappetårn')
  ) {
    consider({ trait: 'taarn', stage: 0, label: 'Tårn & spir', priority: 2 });
  }
  if (hasCode('bygningsdel', 'Frontispice, fronton, frontspids')) {
    consider({ trait: 'taarn', stage: 1, label: 'Frontspids', priority: 2 });
  }

  // 6. altan
  if (hasCode('bygningsdel', 'Balkon, altan')) {
    const stage = (isFunkis || hasStobtSokkel) ? 1 : (hasKvaderpuds ? 0 : 1);
    consider({ trait: 'altan', stage, label: 'Altan', priority: 3 });
  }

  // 7. baand
  if (udsmykningVals.some((c) => BAAND_ORNAMENT_CODES.has(c))) {
    consider({ trait: 'baand', stage: 0, label: 'Bånd & pynt', priority: 4 });
  } else if (stilartStr === 'Funktionalisme' && udsmykningVals.length === 0) {
    consider({ trait: 'baand', stage: 1, label: 'Helt glat mur', priority: 4 });
  }

  // 8. skala
  if (
    (hasCode('hovedplan', 'Firefløjet bygning') || hasCode('hovedplan', 'Trefløjet bygning')) &&
    floors !== null &&
    floors >= 4
  ) {
    consider({ trait: 'skala', stage: 2, label: 'Storkarré', priority: 5 });
  }
  if (floors !== null && floors >= 3 && floors <= 4 && !isFunkis) {
    consider({ trait: 'skala', stage: 0, label: '3–4 etager', priority: 6 });
  }
  if (floors === 5 && hasCode('hovedplan', 'Enfløjet bygning')) {
    consider({ trait: 'skala', stage: 1, label: '5 etager', priority: 8 });
  }

  // 9. murflade
  if (hasCode('ydermur', 'Ubehandlet overflade')) {
    consider({ trait: 'murflade', stage: isFunkis ? 2 : 1, label: 'Blank mur', priority: 7 });
  }
  if (hasCode('ydermur', 'Puds, overfladebehandling') || hasCode('ydermur', 'Kalket/malet')) {
    consider({
      trait: 'murflade',
      stage: (isFunkis || hasStobtSokkel) ? 2 : 0,
      label: 'Puds & kalk',
      priority: 7,
    });
  }

  return Array.from(bestByTrait.values())
    .sort((a, b) => (a.priority - b.priority) || a.trait.localeCompare(b.trait, 'da'))
    .slice(0, limit);
}

/**
 * Return any differing register years (BBR-ændring or municipal register year).
 */
export function getAlternativeYears(building) {
  const answer = getAnswerYear(building);
  if (answer === null) return [];
  const out = [];

  const yc = parseKnownYear(building.year_change);
  if (yc !== null && yc !== answer) {
    out.push({
      year: yc,
      source: 'BBR-ændring',
      precision: building.year_precision || null,
    });
  }

  const ky = parseKnownYear(building.kk_year);
  if (
    ky !== null &&
    ky !== answer &&
    !out.some((entry) => entry.year === ky)
  ) {
    out.push({
      year: ky,
      source: 'Københavns Kommune',
      precision: null,
    });
  }

  return out;
}

/**
 * Summarise player progress across all saved guesses.
 */
export function computeSummary(guessesMap, buildingsMap) {
  const guesses = guessesMap && typeof guessesMap === 'object' ? guessesMap : {};
  const buildings = buildingsMap && typeof buildingsMap === 'object' ? buildingsMap : {};

  let totalQuizCount = 0;
  for (const b of Object.values(buildings)) {
    if (b && b.quiz) totalQuizCount += 1;
  }

  const items = [];
  let guessedCount = 0;
  let totalPoints = 0;
  let totalAbsError = 0;

  for (const [fbbId, entry] of Object.entries(guesses)) {
    if (!entry || !isNumericInput(entry.guess)) continue;
    const building = buildings[fbbId];
    const answer = building ? getAnswerYear(building) : parseKnownYear(entry.answer);
    if (answer === null) continue;

    const guess = Math.round(Number(entry.guess));
    const absError = Math.abs(guess - answer);
    const hintsUsed = isNumericInput(entry.hintsUsed) ? Math.max(0, Math.round(Number(entry.hintsUsed))) : 0;
    const points = computePointsWithHints(guess, answer, hintsUsed);

    if (building && building.quiz) {
      guessedCount += 1;
    }
    totalPoints += points;
    totalAbsError += absError;

    items.push({
      fbb_id: fbbId,
      address: building?.address || entry.address || `Bygning ${fbbId}`,
      guess,
      answer,
      absError,
      points,
      hintsUsed,
      timestamp: Number(entry.timestamp) || 0,
    });
  }

  items.sort((a, b) => (b.timestamp - a.timestamp) || a.address.localeCompare(b.address, 'da'));

  const meanError = items.length > 0 ? totalAbsError / items.length : null;

  return {
    guessedCount,
    totalQuizCount,
    totalPoints,
    meanError,
    items,
  };
}

/**
 * Return whether a building can be opened from the map:
 * current quiz buildings, plus any building with a stored guess.
 */
export function canOpenBuilding(building, guessesMap) {
  if (!building) return false;
  if (building.quiz) return true;
  const guesses = guessesMap && typeof guessesMap === 'object' ? guessesMap : {};
  return Object.prototype.hasOwnProperty.call(guesses, building.fbb_id);
}

export function isCompleteAerial(aerial) {
  return Boolean(
    aerial &&
    typeof aerial === 'object' &&
    typeof aerial.oblique === 'string' &&
    aerial.oblique.trim().length > 0 &&
    typeof aerial.nadir === 'string' &&
    aerial.nadir.trim().length > 0,
  );
}

const REF_FILE_RE = /^(ref_[a-z0-9_]+|oev_[0-9]+)\.webp$/;

export function buildAerialAssetPath(filename, locked = false) {
  if (typeof filename !== 'string') return null;
  const clean = filename.trim();
  if (!clean || clean.includes('/') || clean.includes('\\') || clean.includes('..')) {
    return null;
  }
  return `./data/aerial/${clean}${locked ? '.enc' : ''}`;
}

export function buildRefAssetPath(filename, locked = false) {
  if (typeof filename !== 'string') return null;
  const clean = filename.trim();
  if (!REF_FILE_RE.test(clean)) {
    return null;
  }
  return `./data/ref/${clean}${locked ? '.enc' : ''}`;
}

export function getStageRefPhotos(refCatalog, traitId, stageIdx) {
  if (!refCatalog || !refCatalog.stages || typeof refCatalog.stages !== 'object') return [];
  const stageMap = refCatalog.stages[traitId];
  if (!stageMap || typeof stageMap !== 'object') return [];
  const list = stageMap[String(stageIdx)];
  return Array.isArray(list) ? list.slice() : [];
}

export function getHintRefPhoto(refCatalog, traitId, stageIdx) {
  const photos = getStageRefPhotos(refCatalog, traitId, stageIdx);
  return photos.length > 0 ? photos[0] : null;
}

/**
 * Pick a curated photo question for Træk-tjek from all multi-stage traits
 * (or a single traitFilter), avoiding recentIds when possible.
 */
export function pickTraitCheckQuestion(
  refCatalog,
  traitsMap,
  traitFilter = 'all',
  recentIds = [],
  rng = Math.random,
) {
  if (!refCatalog || !refCatalog.stages || !traitsMap || typeof traitsMap !== 'object') {
    return null;
  }
  const filter = typeof traitFilter === 'string' && traitFilter.trim() ? traitFilter.trim() : 'all';
  const traitIds = filter === 'all'
    ? Object.keys(traitsMap)
    : (Object.prototype.hasOwnProperty.call(traitsMap, filter) ? [filter] : []);

  const candidates = [];
  for (const traitId of traitIds) {
    const trait = traitsMap[traitId];
    if (!trait || !Array.isArray(trait.stages) || trait.stages.length < 2) continue;
    for (let stageIdx = 0; stageIdx < trait.stages.length; stageIdx += 1) {
      const photos = getStageRefPhotos(refCatalog, traitId, stageIdx);
      for (const photo of photos) {
        if (!photo || typeof photo.id !== 'string' || typeof photo.file !== 'string') continue;
        candidates.push({
          type: 'trait-check',
          id: photo.id,
          trait: traitId,
          traitName: trait.name,
          stage: stageIdx,
          stageLabel: trait.stages[stageIdx].label,
          stageRange: trait.stages[stageIdx].range,
          photo,
          prompt: trait.quizPrompt || 'Hvilket træk ser du?',
          options: trait.stages.map((st, idx) => ({
            stage: idx,
            label: st.label,
            range: st.range,
          })),
        });
      }
    }
  }

  if (candidates.length === 0) return null;

  const recentArr = Array.isArray(recentIds) ? recentIds : [];
  const recentSet = new Set(recentArr);
  const lastId = recentArr.length > 0 ? recentArr[recentArr.length - 1] : null;

  let pool = candidates.filter((c) => !recentSet.has(c.id));
  if (pool.length === 0) {
    pool = candidates.length > 1 && lastId
      ? candidates.filter((c) => c.id !== lastId)
      : candidates;
  }

  const idx = Math.max(0, Math.min(pool.length - 1, Math.floor(rng() * pool.length)));
  return pool[idx];
}

/**
 * Pick two distinct curated good_for_older houses separated by >= minYearGap years.
 */
export function pickCuratedOlderPair(
  refCatalog,
  recentPairs = [],
  rng = Math.random,
  minYearGap = 20,
) {
  if (!refCatalog || !Array.isArray(refCatalog.oev_houses)) return null;
  const gap = Math.max(1, Math.round(Number(minYearGap) || 20));
  const houses = refCatalog.oev_houses.filter(
    (h) => h && h.good_for_older && isNumericInput(h.year) && typeof h.id === 'string' && typeof h.file === 'string',
  );
  if (houses.length < 2) return null;

  const recentArr = Array.isArray(recentPairs) ? recentPairs : [];
  const recentSet = new Set(recentArr);
  const lastKey = recentArr.length > 0 ? recentArr[recentArr.length - 1] : null;

  const allPairs = [];
  const freshPairs = [];
  for (let i = 0; i < houses.length; i += 1) {
    const a = houses[i];
    const yA = Number(a.year);
    for (let j = i + 1; j < houses.length; j += 1) {
      const b = houses[j];
      const yB = Number(b.year);
      if (a.id === b.id || Math.abs(yA - yB) < gap) continue;
      const pairKey = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
      const pair = { a, b, pairKey };
      allPairs.push(pair);
      if (!recentSet.has(pairKey)) {
        freshPairs.push(pair);
      }
    }
  }

  if (allPairs.length === 0) return null;
  let pool = freshPairs;
  if (pool.length === 0) {
    pool = allPairs.length > 1 && lastKey
      ? allPairs.filter((p) => p.pairKey !== lastKey)
      : allPairs;
  }

  const chosen = pool[Math.max(0, Math.min(pool.length - 1, Math.floor(rng() * pool.length)))];
  const swap = rng() >= 0.5;
  const left = swap ? chosen.b : chosen.a;
  const right = swap ? chosen.a : chosen.b;
  const correct = Number(left.year) < Number(right.year) ? 'left' : 'right';

  return {
    type: 'older-curated',
    id: chosen.pairKey,
    pairKey: chosen.pairKey,
    prompt: 'Hvilket hus er ældst?',
    left,
    right,
    correct,
  };
}

/**
 * Pick a curated good_for_spot house with 3 confirmed visible traits from distinct
 * families and 3 guaranteed-absent distractors from distinct non-colliding families
 * (zero overlap with visible_traits or extra_present, nor their families).
 */
export function pickCuratedSpotQuestion(
  refCatalog,
  spotCatalog,
  recentIds = [],
  rng = Math.random,
) {
  if (!refCatalog || !Array.isArray(refCatalog.oev_houses) || !spotCatalog || typeof spotCatalog !== 'object') {
    return null;
  }

  const catalogEntries = Object.values(spotCatalog).filter(
    (entry) => entry && typeof entry.id === 'string' && typeof entry.family === 'string',
  );
  if (catalogEntries.length < 6) return null;

  const eligible = [];
  for (const house of refCatalog.oev_houses) {
    if (!house || !house.good_for_spot || typeof house.id !== 'string' || typeof house.file !== 'string') continue;
    const visKeys = Array.isArray(house.visible_traits) ? house.visible_traits : [];
    const extraKeys = Array.isArray(house.extra_present) ? house.extra_present : [];

    // Group visible traits by family so we pick at most 1 per family
    const visByFamily = new Map();
    for (const key of visKeys) {
      const entry = spotCatalog[key];
      if (!entry) continue;
      let list = visByFamily.get(entry.family);
      if (!list) {
        list = [];
        visByFamily.set(entry.family, list);
      }
      if (!list.some((x) => x.id === entry.id)) {
        list.push(entry);
      }
    }
    if (visByFamily.size < 3) continue;

    // Exclude ALL IDs and ALL families present in visible_traits OR extra_present
    const forbiddenIds = new Set([...visKeys, ...extraKeys]);
    const forbiddenFamilies = new Set();
    for (const key of forbiddenIds) {
      const entry = spotCatalog[key];
      if (entry && entry.family) {
        forbiddenFamilies.add(entry.family);
      }
    }

    const freeByFamily = new Map();
    for (const entry of catalogEntries) {
      if (forbiddenIds.has(entry.id) || forbiddenFamilies.has(entry.family)) continue;
      let list = freeByFamily.get(entry.family);
      if (!list) {
        list = [];
        freeByFamily.set(entry.family, list);
      }
      list.push(entry);
    }
    if (freeByFamily.size < 3) continue;

    eligible.push({ house, visByFamily, freeByFamily });
  }

  if (eligible.length === 0) return null;

  const recentArr = Array.isArray(recentIds) ? recentIds : [];
  const recentSet = new Set(recentArr);
  const lastId = recentArr.length > 0 ? recentArr[recentArr.length - 1] : null;

  let pool = eligible.filter((item) => !recentSet.has(item.house.id));
  if (pool.length === 0) {
    pool = eligible.length > 1 && lastId
      ? eligible.filter((item) => item.house.id !== lastId)
      : eligible;
  }

  const picked = pool[Math.max(0, Math.min(pool.length - 1, Math.floor(rng() * pool.length)))];

  const chosenVisFamilies = shuffleWithRng(Array.from(picked.visByFamily.keys()), rng).slice(0, 3);
  const trueOpts = chosenVisFamilies.map((fam) => {
    const entries = picked.visByFamily.get(fam);
    const entry = entries[Math.max(0, Math.min(entries.length - 1, Math.floor(rng() * entries.length)))];
    return {
      id: entry.id,
      label: entry.label,
      family: entry.family,
      trait: entry.trait,
      stage: entry.stage,
      correct: true,
    };
  });

  const chosenFreeFamilies = shuffleWithRng(Array.from(picked.freeByFamily.keys()), rng).slice(0, 3);
  const distractorOpts = chosenFreeFamilies.map((fam) => {
    const entries = picked.freeByFamily.get(fam);
    const entry = entries[Math.max(0, Math.min(entries.length - 1, Math.floor(rng() * entries.length)))];
    return {
      id: entry.id,
      label: entry.label,
      family: entry.family,
      trait: entry.trait,
      stage: entry.stage,
      correct: false,
    };
  });

  return {
    type: 'spot-curated',
    id: picked.house.id,
    prompt: 'Find de 3 synlige træk på huset',
    house: picked.house,
    options: shuffleWithRng([...trueOpts, ...distractorOpts], rng),
  };
}

export function isCompleteStreetView(sv) {
  return Boolean(
    sv &&
    typeof sv === 'object' &&
    typeof sv.pano === 'string' &&
    sv.pano.trim().length > 0 &&
    isNumericInput(sv.lat) &&
    isNumericInput(sv.lon) &&
    isNumericInput(sv.heading) &&
    isNumericInput(sv.pitch),
  );
}

/**
 * Pick a random unguessed quiz building for Quiz mode.
 * Default options preserve exact Street View requirement and no district filter.
 */
export function pickRandomUnguessed(
  buildingsMap,
  guessesMap,
  excludeId = null,
  rng = Math.random,
  options = null,
) {
  if (!buildingsMap || typeof buildingsMap !== 'object') return null;
  const guesses = guessesMap && typeof guessesMap === 'object' ? guessesMap : {};
  const district = options && typeof options.district === 'string' && options.district.trim()
    ? options.district.trim()
    : null;
  const allowAerialFallback = Boolean(options && options.allowAerialFallback);
  const requireStreetView = options && typeof options.requireStreetView === 'boolean'
    ? options.requireStreetView
    : true;

  const candidates = [];
  for (const b of Object.values(buildingsMap)) {
    if (!b || !b.quiz) continue;
    if (district && b.district !== district) continue;
    if (allowAerialFallback) {
      if (!isCompleteStreetView(b.sv) && !isCompleteAerial(b.aerial)) continue;
    } else if (requireStreetView) {
      if (!isCompleteStreetView(b.sv)) continue;
    }
    if (Object.prototype.hasOwnProperty.call(guesses, b.fbb_id)) continue;
    candidates.push(b);
  }

  if (candidates.length === 0) return null;

  const pool = excludeId && candidates.length > 1
    ? candidates.filter((b) => b.fbb_id !== excludeId)
    : candidates;

  const rawIndex = Math.floor(rng() * pool.length);
  const index = Math.max(0, Math.min(pool.length - 1, rawIndex));
  return pool[index];
}

/**
 * Pick two distinct quiz buildings with aerial photos and years in [1850, 1980]
 * separated by at least minYearGap years for real-building "Hvilket hus er ældst?".
 */
export function pickRealBuildingOlderPair(buildingsMap, rng = Math.random, minYearGap = 20) {
  if (!buildingsMap || typeof buildingsMap !== 'object') return null;
  const gap = Math.max(1, Math.round(Number(minYearGap) || 20));

  const allEligible = [];
  const hintedEligible = [];
  for (const b of Object.values(buildingsMap)) {
    if (!b || !b.quiz || !isCompleteAerial(b.aerial)) continue;
    const yr = getAnswerYear(b);
    if (yr === null || yr < 1850 || yr > 1980) continue;
    allEligible.push(b);
    if (getBuildingVisualHints(b, 1).length > 0) {
      hintedEligible.push(b);
    }
  }

  const pickFrom = (pool) => {
    if (pool.length < 2) return null;
    for (let attempt = 0; attempt < 80; attempt += 1) {
      const i = Math.max(0, Math.min(pool.length - 1, Math.floor(rng() * pool.length)));
      const j = Math.max(0, Math.min(pool.length - 1, Math.floor(rng() * pool.length)));
      if (i === j) continue;
      const a = pool[i];
      const b = pool[j];
      const yA = getAnswerYear(a);
      const yB = getAnswerYear(b);
      if (Math.abs(yA - yB) >= gap) {
        return { left: a, right: b, correct: yA < yB ? 'left' : 'right' };
      }
    }
    // Deterministic fallback scan for small pools.
    const validPairs = [];
    const cap = Math.min(pool.length, 60);
    for (let i = 0; i < cap; i += 1) {
      for (let j = i + 1; j < cap; j += 1) {
        const yA = getAnswerYear(pool[i]);
        const yB = getAnswerYear(pool[j]);
        if (Math.abs(yA - yB) >= gap) {
          validPairs.push([pool[i], pool[j]]);
        }
      }
    }
    if (validPairs.length === 0) return null;
    const chosen = validPairs[Math.max(0, Math.min(validPairs.length - 1, Math.floor(rng() * validPairs.length)))];
    const swap = rng() >= 0.5;
    const left = swap ? chosen[1] : chosen[0];
    const right = swap ? chosen[0] : chosen[1];
    const yL = getAnswerYear(left);
    const yR = getAnswerYear(right);
    return { left, right, correct: yL < yR ? 'left' : 'right' };
  };

  return pickFrom(hintedEligible) || pickFrom(allEligible);
}

/**
 * Pick a quiz building with aerial + Street View and >= 3 visual hints
 * (preferring priority <= 5), plus 3 distractor traits from absent trait IDs.
 */
export function pickRealBuildingSpotExercise(buildingsMap, rng = Math.random) {
  if (!buildingsMap || typeof buildingsMap !== 'object') return null;

  const strongPool = [];
  const fallbackPool = [];
  for (const b of Object.values(buildingsMap)) {
    if (!b || !b.quiz || !isCompleteAerial(b.aerial) || !isCompleteStreetView(b.sv)) continue;
    const allHints = getBuildingVisualHints(b, 12);
    if (allHints.length < 3) continue;
    const strong = allHints.filter((h) => h.priority <= 5);
    if (strong.length >= 3) {
      strongPool.push({ building: b, trueHints: strong.slice(0, 3), allHints });
    } else {
      fallbackPool.push({ building: b, trueHints: allHints.slice(0, 3), allHints });
    }
  }

  const pool = strongPool.length > 0 ? strongPool : fallbackPool;
  if (pool.length === 0) return null;

  const orderedPool = shuffleWithRng(pool, rng);
  for (const candidate of orderedPool) {
    const presentTraits = new Set(candidate.allHints.map((h) => h.trait));
    const shuffledCatalog = shuffleWithRng(SPOT_DISTRACTOR_CATALOG, rng);
    const distractors = [];
    const usedTraits = new Set(presentTraits);
    for (const item of shuffledCatalog) {
      if (usedTraits.has(item.trait)) continue;
      usedTraits.add(item.trait);
      distractors.push({
        id: item.trait,
        trait: item.trait,
        stage: item.stage,
        label: item.label,
        correct: false,
      });
      if (distractors.length === 3) break;
    }
    if (distractors.length < 3) continue;

    const trueOpts = candidate.trueHints.map((h) => ({
      id: h.trait,
      trait: h.trait,
      stage: h.stage,
      label: h.label,
      correct: true,
    }));

    return {
      building: candidate.building,
      options: shuffleWithRng([...trueOpts, ...distractors], rng),
    };
  }

  return null;
}

/**
 * Assemble a varied interactive Øv round (default 8 questions):
 * 2 specimen recognize + 2 specimen older + 2 real-building older + 2 real-building spot,
 * with graceful fallback to specimen exercises if building data is sparse/unloaded.
 */
export function pickOevRound(
  buildingsMap,
  specimenExercises,
  rng = Math.random,
  roundSize = 8,
) {
  const target = Math.max(1, Math.round(Number(roundSize) || 8));
  const list = Array.isArray(specimenExercises) ? specimenExercises : [];
  const olderSpecPool = shuffleWithRng(list.filter((q) => q && q.type === 'older'), rng);
  const recSpecPool = shuffleWithRng(list.filter((q) => q && q.type === 'recognize'), rng);

  let olderCursor = 0;
  let recCursor = 0;
  const takeOlderSpec = () => (olderCursor < olderSpecPool.length ? { ...olderSpecPool[olderCursor++] } : null);
  const takeRecSpec = () => (recCursor < recSpecPool.length ? { ...recSpecPool[recCursor++] } : null);

  const usedBuildingIds = new Set();
  const buildFilteredMap = () => {
    if (!buildingsMap || typeof buildingsMap !== 'object') return null;
    if (usedBuildingIds.size === 0) return buildingsMap;
    const filtered = {};
    for (const [id, b] of Object.entries(buildingsMap)) {
      if (!usedBuildingIds.has(id)) filtered[id] = b;
    }
    return filtered;
  };

  const takeOlderReal = () => {
    const pair = pickRealBuildingOlderPair(buildFilteredMap(), rng, 20)
      || pickRealBuildingOlderPair(buildingsMap, rng, 20);
    if (!pair) return takeOlderSpec();
    usedBuildingIds.add(pair.left.fbb_id);
    usedBuildingIds.add(pair.right.fbb_id);
    return {
      type: 'older-real',
      prompt: 'Hvilket hus er ældst?',
      left: pair.left,
      right: pair.right,
      correct: pair.correct,
    };
  };

  const takeHouseReal = () => {
    const spot = pickRealBuildingSpotExercise(buildFilteredMap(), rng)
      || pickRealBuildingSpotExercise(buildingsMap, rng);
    if (!spot) return takeRecSpec();
    usedBuildingIds.add(spot.building.fbb_id);
    return {
      type: 'house-real',
      prompt: 'Hvilke 3 træk har dette hus?',
      building: spot.building,
      options: spot.options,
    };
  };

  // Interleaved blueprint for 8 varied questions (2 older spec, 2 rec spec, 2 older-real, 2 house-real)
  const slots = [
    takeOlderSpec,
    takeRecSpec,
    takeHouseReal,
    takeOlderReal,
    takeRecSpec,
    takeOlderSpec,
    takeOlderReal,
    takeHouseReal,
  ];

  const round = [];
  for (let i = 0; i < slots.length && round.length < target; i += 1) {
    const q = slots[i]();
    if (q) round.push(q);
  }

  // Top up if roundSize > 8 or any slot was empty
  while (round.length < target) {
    const next = takeOlderSpec() || takeRecSpec();
    if (!next) break;
    round.push(next);
  }

  return round.map((q, idx) => ({
    ...q,
    id: `oev-${idx + 1}`,
  }));
}

/**
 * Resolve Google Maps Embed API key: encrypted meta.embed_key wins over config.js.
 */
export function resolveEmbedKey(meta, appConfig) {
  const fromMeta = meta && typeof meta.embed_key === 'string'
    ? meta.embed_key.trim()
    : '';
  if (fromMeta) return fromMeta;
  const fromConfig = appConfig && typeof appConfig.googleMapsEmbedKey === 'string'
    ? appConfig.googleMapsEmbedKey.trim()
    : '';
  return fromConfig;
}

/**
 * Build Google Street View external link URL with panorama and viewing direction.
 */
export function buildStreetViewUrl(sv) {
  if (!isCompleteStreetView(sv)) {
    return null;
  }
  const pano = encodeURIComponent(sv.pano.trim());
  return (
    `https://www.google.com/maps/@?api=1&map_action=pano` +
    `&pano=${pano}&viewpoint=${sv.lat},${sv.lon}` +
    `&heading=${sv.heading}&pitch=${sv.pitch}&fov=90`
  );
}

/**
 * Build Google Maps Embed Street View URL when an API key is configured.
 */
export function buildStreetViewEmbedUrl(sv, apiKey) {
  const key = typeof apiKey === 'string' ? apiKey.trim() : '';
  if (!key || !isCompleteStreetView(sv)) {
    return null;
  }
  const pano = encodeURIComponent(sv.pano.trim());
  return (
    `https://www.google.com/maps/embed/v1/streetview?key=${encodeURIComponent(key)}` +
    `&pano=${pano}&location=${sv.lat},${sv.lon}` +
    `&heading=${sv.heading}&pitch=${sv.pitch}&fov=90`
  );
}

/**
 * Validate and clamp a user-entered guess year.
 * Slider stays in [1850, 2025]; typed years down to 1100 are accepted.
 */
export function parseGuessYear(value) {
  if (!isNumericInput(value)) return null;
  const rounded = Math.round(Number(value));
  if (rounded < MIN_INPUT_YEAR || rounded > SLIDER_MAX_YEAR) {
    return null;
  }
  return rounded;
}

/**
 * Build a MapLibre GL fill-color expression for building footprints.
 * Never reveals any year for unguessed buildings, and avoids invalid empty match().
 */
export function buildFootprintFillColorExpression(guessesMap, buildingsMap) {
  const guesses = guessesMap && typeof guessesMap === 'object' ? guessesMap : {};
  const buildings = buildingsMap && typeof buildingsMap === 'object' ? buildingsMap : {};

  const matchPairs = [];
  for (const [fbbId, entry] of Object.entries(guesses)) {
    if (!entry || !isNumericInput(entry.guess)) continue;
    const building = buildings[fbbId];
    const answer = building ? getAnswerYear(building) : parseKnownYear(entry.answer);
    if (answer === null) continue;
    matchPairs.push(fbbId, getDecadeColor(answer));
  }

  if (matchPairs.length === 0) {
    return [
      'case',
      ['boolean', ['get', 'quiz'], false],
      MAP_COLORS.unguessedFill,
      MAP_COLORS.nonQuizFill,
    ];
  }

  return [
    'match',
    ['get', 'fbb_id'],
    ...matchPairs,
    [
      'case',
      ['boolean', ['get', 'quiz'], false],
      MAP_COLORS.unguessedFill,
      MAP_COLORS.nonQuizFill,
    ],
  ];
}

/**
 * Format a number with Danish decimal comma.
 */
export function formatDanishDecimal(value, digits = 1) {
  if (!isNumericInput(value)) return '\u2014';
  return Number(value).toFixed(digits).replace('.', ',');
}
