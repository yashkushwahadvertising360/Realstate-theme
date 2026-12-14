import {
  COLOR_PALETTES,
  FONT_PAIRINGS,
  FRAMING_VARIATIONS,
  TEMPLATES,
  TOTAL_TEMPLATE_COUNT,
} from '../data/presets';
import { FadeMode, TemplateVariantPreset } from '../types/studio';

const FADE_MODES: FadeMode[] = ['fade', 'non-fade'];

const T_COUNT = TEMPLATES.length; // 16
const F_COUNT = FADE_MODES.length; // 2
const P_COUNT = COLOR_PALETTES.length; // 25
const FN_COUNT = FONT_PAIRINGS.length; // 25
const FR_COUNT = FRAMING_VARIATIONS.length; // 20

const gcd = (a: number, b: number): number => {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
};

const getCoprimeStride = (total: number): number => {
  if (total <= 2) return 1;
  if (total === TOTAL_TEMPLATE_COUNT) return 154873; // coprime to 400,000
  let step = Math.max(1, Math.floor(total * 0.38196601125));
  if (step >= total) step = 1;
  while (gcd(step, total) !== 1) {
    step = step + 1 >= total ? 1 : step + 1;
  }
  return step;
};

export function formatTemplateCount(n: number): string {
  return n.toLocaleString('en-IN');
}

export function materializePresetFromAxes(
  tIdx: number,
  fIdx: number,
  pIdx: number,
  fnIdx: number,
  frIdx: number
): TemplateVariantPreset {
  const tpl = TEMPLATES[tIdx];
  const fadeMode = FADE_MODES[fIdx];
  const theme = COLOR_PALETTES[pIdx];
  const fontPairing = FONT_PAIRINGS[fnIdx];
  const framing = FRAMING_VARIATIONS[frIdx];

  const zeroBasedSerial =
    (((tIdx * F_COUNT + fIdx) * P_COUNT + pIdx) * FN_COUNT + fnIdx) * FR_COUNT +
    frIdx;
  const serial = zeroBasedSerial + 1;
  const code = String(serial).padStart(6, '0');
  const fadeLabel = fadeMode === 'fade' ? 'Fade' : 'Solid';

  return {
    index: serial,
    id: `${tpl.id}-${fadeMode}-${theme.id}-${fontPairing.id}-${framing.id}`,
    code,
    name: `${tpl.name} · ${framing.label}`,
    archetypeName: tpl.name,
    templateId: tpl.id,
    category: `${tpl.category} · ${fadeLabel}`,
    fadeMode,
    theme,
    fontPairing,
    flipHorizontal: framing.flipHorizontal,
    cornerRadius: framing.cornerRadius,
    borderScale: framing.borderScale,
    scrimBoost: framing.scrimBoost,
    textAlignOverride: framing.textAlignOverride,
  };
}

/**
 * Decodes a 0-based canonical template serial index [0 .. 399,999] in O(1) time.
 */
export function getCatalogPresetAt(zeroBasedSerial: number): TemplateVariantPreset {
  const clamped =
    ((Math.floor(zeroBasedSerial) % TOTAL_TEMPLATE_COUNT) +
      TOTAL_TEMPLATE_COUNT) %
    TOTAL_TEMPLATE_COUNT;

  let rem = clamped;
  const frIdx = rem % FR_COUNT;
  rem = Math.floor(rem / FR_COUNT);
  const fnIdx = rem % FN_COUNT;
  rem = Math.floor(rem / FN_COUNT);
  const pIdx = rem % P_COUNT;
  rem = Math.floor(rem / P_COUNT);
  const fIdx = rem % F_COUNT;
  rem = Math.floor(rem / F_COUNT);
  const tIdx = rem % T_COUNT;

  return materializePresetFromAxes(tIdx, fIdx, pIdx, fnIdx, frIdx);
}

export interface CatalogQueryOptions {
  fadeFilter: 'all' | FadeMode;
  archetypeFilter: string;
  paletteFilter: string;
  searchQuery: string;
  page: number;
  pageSize: number;
}

export interface CatalogQueryResult {
  items: TemplateVariantPreset[];
  totalCount: number;
  totalPages: number;
  safePage: number;
}

/**
 * Queries up to 400,000 templates in O(1) per visible card without materializing
 * the combinatorial array in browser memory.
 */
export function queryCatalogPage(opts: CatalogQueryOptions): CatalogQueryResult {
  const { fadeFilter, archetypeFilter, paletteFilter, searchQuery, page, pageSize } =
    opts;
  const rawQ = searchQuery.trim().toLowerCase();

  // Direct jump if searching a template serial code like "#042150" or "248192"
  const numericMatch = rawQ.match(/^#?(\d{1,6})$/);
  if (numericMatch) {
    const requested = parseInt(numericMatch[1], 10);
    if (requested >= 1 && requested <= TOTAL_TEMPLATE_COUNT) {
      const preset = getCatalogPresetAt(requested - 1);
      const matchesFade =
        fadeFilter === 'all' || preset.fadeMode === fadeFilter;
      const matchesArchetype =
        archetypeFilter === 'all' || preset.templateId === archetypeFilter;
      const matchesPalette =
        paletteFilter === 'all' || preset.theme.id === paletteFilter;

      if (matchesFade && matchesArchetype && matchesPalette) {
        return {
          items: [preset],
          totalCount: 1,
          totalPages: 1,
          safePage: 1,
        };
      }
    }
    return { items: [], totalCount: 0, totalPages: 1, safePage: 1 };
  }

  // Filter along each small orthogonal axis (16, 2, 25, 25, 20)
  const baseT = TEMPLATES.map((_, i) => i).filter(
    (i) => archetypeFilter === 'all' || TEMPLATES[i].id === archetypeFilter
  );
  const baseF = FADE_MODES.map((_, i) => i).filter(
    (i) => fadeFilter === 'all' || FADE_MODES[i] === fadeFilter
  );
  const baseP = COLOR_PALETTES.map((_, i) => i).filter(
    (i) => paletteFilter === 'all' || COLOR_PALETTES[i].id === paletteFilter
  );
  const baseFn = FONT_PAIRINGS.map((_, i) => i);
  const baseFr = FRAMING_VARIATIONS.map((_, i) => i);

  let matchedT = baseT;
  let matchedF = baseF;
  let matchedP = baseP;
  let matchedFn = baseFn;
  let matchedFr = baseFr;

  if (rawQ && !numericMatch) {
    const tokens = rawQ.split(/\s+/).filter(Boolean);
    for (const tok of tokens) {
      const tHit = matchedT.filter((i) =>
        `${TEMPLATES[i].name} ${TEMPLATES[i].category} ${TEMPLATES[i].id}`
          .toLowerCase()
          .includes(tok)
      );
      const fHit = matchedF.filter((i) =>
        (FADE_MODES[i] === 'fade' ? 'fade gradient scrim' : 'non-fade nonfade solid crisp')
          .toLowerCase()
          .includes(tok)
      );
      const pHit = matchedP.filter((i) =>
        `${COLOR_PALETTES[i].name} ${COLOR_PALETTES[i].id}`
          .toLowerCase()
          .includes(tok)
      );
      const fnHit = matchedFn.filter((i) =>
        `${FONT_PAIRINGS[i].name} ${FONT_PAIRINGS[i].category} ${FONT_PAIRINGS[i].displayFont} ${FONT_PAIRINGS[i].bodyFont}`
          .toLowerCase()
          .includes(tok)
      );
      const frHit = matchedFr.filter((i) =>
        `${FRAMING_VARIATIONS[i].label} ${FRAMING_VARIATIONS[i].id}`
          .toLowerCase()
          .includes(tok)
      );

      let applied = false;
      if (tHit.length > 0 && tHit.length < matchedT.length) {
        matchedT = tHit;
        applied = true;
      }
      if (fHit.length > 0 && fHit.length < matchedF.length) {
        matchedF = fHit;
        applied = true;
      }
      if (pHit.length > 0 && pHit.length < matchedP.length) {
        matchedP = pHit;
        applied = true;
      }
      if (fnHit.length > 0 && fnHit.length < matchedFn.length) {
        matchedFn = fnHit;
        applied = true;
      }
      if (frHit.length > 0 && frHit.length < matchedFr.length) {
        matchedFr = frHit;
        applied = true;
      }

      if (!applied) {
        const matchesAnyAxis =
          tHit.length > 0 ||
          fHit.length > 0 ||
          pHit.length > 0 ||
          fnHit.length > 0 ||
          frHit.length > 0;
        if (!matchesAnyAxis) {
          return { items: [], totalCount: 0, totalPages: 1, safePage: 1 };
        }
      }
    }
  }

  const nT = matchedT.length;
  const nF = matchedF.length;
  const nP = matchedP.length;
  const nFn = matchedFn.length;
  const nFr = matchedFr.length;

  const totalCount = nT * nF * nP * nFn * nFr;
  if (totalCount === 0) {
    return { items: [], totalCount: 0, totalPages: 1, safePage: 1 };
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.max(1, Math.min(page, totalPages));
  const start = (safePage - 1) * pageSize;
  const end = Math.min(totalCount, start + pageSize);

  const stride = getCoprimeStride(totalCount);
  const items: TemplateVariantPreset[] = [];

  for (let pos = start; pos < end; pos++) {
    const permuted = (pos * stride) % totalCount;
    let rem = permuted;
    const frIdx = matchedFr[rem % nFr];
    rem = Math.floor(rem / nFr);
    const fnIdx = matchedFn[rem % nFn];
    rem = Math.floor(rem / nFn);
    const pIdx = matchedP[rem % nP];
    rem = Math.floor(rem / nP);
    const fIdx = matchedF[rem % nF];
    rem = Math.floor(rem / nF);
    const tIdx = matchedT[rem % nT];

    items.push(materializePresetFromAxes(tIdx, fIdx, pIdx, fnIdx, frIdx));
  }

  return {
    items,
    totalCount,
    totalPages,
    safePage,
  };
}

/**
 * Picks a uniform random preset from the 400,000-template universe in O(1).
 */
export function pickRandomVirtualPreset(
  excludeId?: string,
  fadeFilter: 'all' | FadeMode = 'all',
  archetypeFilter: string = 'all',
  paletteFilter: string = 'all'
): TemplateVariantPreset {
  const matchedT = TEMPLATES.map((_, i) => i).filter(
    (i) => archetypeFilter === 'all' || TEMPLATES[i].id === archetypeFilter
  );
  const matchedF = FADE_MODES.map((_, i) => i).filter(
    (i) => fadeFilter === 'all' || FADE_MODES[i] === fadeFilter
  );
  const matchedP = COLOR_PALETTES.map((_, i) => i).filter(
    (i) => paletteFilter === 'all' || COLOR_PALETTES[i].id === paletteFilter
  );

  for (let attempt = 0; attempt < 6; attempt++) {
    const tIdx = matchedT[Math.floor(Math.random() * matchedT.length)] ?? 0;
    const fIdx = matchedF[Math.floor(Math.random() * matchedF.length)] ?? 0;
    const pIdx = matchedP[Math.floor(Math.random() * matchedP.length)] ?? 0;
    const fnIdx = Math.floor(Math.random() * FN_COUNT);
    const frIdx = Math.floor(Math.random() * FR_COUNT);
    const candidate = materializePresetFromAxes(tIdx, fIdx, pIdx, fnIdx, frIdx);
    if (!excludeId || candidate.id !== excludeId) {
      return candidate;
    }
  }

  return getCatalogPresetAt(0);
}
