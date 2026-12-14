import {
  COLOR_PALETTES,
  FONT_PAIRINGS,
} from '../data/presets';
import {
  CanvasElement,
  ColorTheme,
  FadeMode,
  FontPairing,
  PlatformPreset,
  PropertyDetails,
  TemplateId,
  TemplateVariantPreset,
} from '../types/studio';
import { pickRandomVirtualPreset } from './catalogEngine';

export interface LayoutVariation {
  flipHorizontal: boolean;
  cornerRadius: number;
  fadeMode?: FadeMode;
  borderScale?: number;
  scrimBoost?: number;
  textAlignOverride?: 'left' | 'center' | 'right';
}

const makeId = (prefix: string) =>
  `${prefix}-${Math.random().toString(36).slice(2, 8)}`;

/**
 * Generates responsive, platform-native real estate post elements for any
 * template and any Instagram / Facebook dimensions without overlaps or clipping.
 */
export function buildTemplateElements(
  templateId: TemplateId,
  platform: PlatformPreset,
  property: PropertyDetails,
  theme: ColorTheme,
  fonts: FontPairing,
  variation: LayoutVariation = { flipHorizontal: false, cornerRadius: 0, fadeMode: 'fade' }
): CanvasElement[] {
  const W = platform.width;
  const H = platform.height;
  const isWide = W / H > 1.35; // e.g., FB Feed 1200x630
  const isTall = H / W > 1.45; // e.g., IG Story 1080x1920

  // Proportional scale factor relative to 1080px baseline
  const s = isWide ? H / 720 : W / 1080;
  const pad = Math.round(isWide ? 42 : isTall ? 64 : 56);
  const r = variation.cornerRadius;
  const isFade = variation.fadeMode !== 'non-fade';
  const align = variation.textAlignOverride || 'left';
  const borderPx = (base: number) =>
    Math.max(1, Math.round(base * (variation.borderScale ?? 1)));
  const scrimAlpha = (base: number) =>
    Math.max(0.24, Math.min(0.88, base + (variation.scrimBoost ?? 0)));

  const elements: CanvasElement[] = [];
  let z = 1;

  const push = (el: Omit<CanvasElement, 'zIndex'>) => {
    elements.push({ ...el, zIndex: z++ });
  };

  const addAgentStrip = (
    x: number,
    y: number,
    w: number,
    h: number,
    textColor: string,
    subColor: string,
    bg?: string
  ) => {
    push({
      id: makeId('agent'),
      name: 'Advisor Signature',
      kind: 'agent-card',
      x,
      y,
      width: w,
      height: h,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      color: textColor,
      backgroundColor: bg || 'transparent',
      borderColor: subColor,
      borderRadius: bg ? Math.min(12, r || 8) : 0,
      fontFamily: fonts.bodyFont,
      fontSize: Math.round(22 * s),
      paddingX: bg ? Math.round(20 * s) : 0,
      paddingY: bg ? Math.round(12 * s) : 0,
    });
  };

  const addSpecsBar = (
    x: number,
    y: number,
    w: number,
    h: number,
    textColor: string,
    borderColor: string,
    align: 'left' | 'center' | 'right' = 'left',
    bg?: string
  ) => {
    push({
      id: makeId('specs'),
      name: 'Property Specs',
      kind: 'specs',
      x,
      y,
      width: w,
      height: h,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      color: textColor,
      borderColor,
      backgroundColor: bg || 'transparent',
      borderRadius: bg ? Math.min(10, r || 6) : 0,
      fontFamily: fonts.bodyFont,
      fontSize: Math.round(24 * s),
      textAlign: align,
    });
  };

  const addBadge = (
    x: number,
    y: number,
    w: number,
    h: number,
    bg: string,
    fg: string,
    align: 'left' | 'center' | 'right' = 'center',
    border?: string
  ) => {
    push({
      id: makeId('badge'),
      name: 'Status Tag',
      kind: 'badge',
      bindingKey: 'status',
      text: property.status,
      x,
      y,
      width: w,
      height: h,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: bg,
      color: fg,
      borderColor: border || 'transparent',
      borderWidth: border ? 2 : 0,
      borderRadius: Math.min(8, r || 4),
      fontFamily: fonts.bodyFont,
      fontSize: Math.round(20 * s),
      fontWeight: 700,
      letterSpacing: 2.5,
      textTransform: 'uppercase',
      textAlign: align,
    });
  };

  // Optional uploaded brokerage logo corner placement helper
  const maybeAddLogo = (x: number, y: number, w: number, h: number) => {
    if (!property.brokerageLogo) return;
    push({
      id: makeId('logo'),
      name: 'Brokerage Logo',
      kind: 'logo',
      bindingKey: 'brokerageLogo',
      imageSrc: property.brokerageLogo,
      objectFit: 'contain',
      x,
      y,
      width: w,
      height: h,
      rotation: 0,
      opacity: 0.95,
      visible: true,
      locked: false,
    });
  };

  switch (templateId) {
    // 1. EDITORIAL SPLIT
    case 'editorial-split': {
      if (isWide) {
        const photoW = Math.round(W * 0.54);
        const photoX = variation.flipHorizontal ? W - photoW : 0;
        const infoX = variation.flipHorizontal ? pad : photoW + pad;
        const infoW = W - photoW - pad * 2;

        push({
          id: makeId('img'),
          name: 'Primary Property Photo',
          kind: 'image',
          bindingKey: 'primaryImage',
          imageSrc: property.primaryImage,
          objectFit: 'cover',
          x: photoX,
          y: 0,
          width: photoW,
          height: H,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          borderRadius: 0,
          overlayGradient: isFade
            ? variation.flipHorizontal
              ? 'fade-left-bg'
              : 'fade-right-bg'
            : 'none',
          overlayColor: theme.background,
          overlayOpacity: isFade ? 1 : 0,
        });

        addBadge(infoX, 44, 210, 40, theme.accent, theme.accentText);
        push({
          id: makeId('price'),
          name: 'Listing Price',
          kind: 'text',
          bindingKey: 'price',
          text: property.price,
          x: infoX,
          y: 112,
          width: infoW,
          height: 68,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.displayFont,
          fontSize: Math.round(52 * s),
          fontWeight: fonts.displayWeight,
          lineHeight: 1.08,
          color: theme.textPrimary,
          textAlign: 'left',
        });
        push({
          id: makeId('headline'),
          name: 'Property Headline',
          kind: 'text',
          bindingKey: 'headline',
          text: property.headline,
          x: infoX,
          y: 190,
          width: infoW,
          height: 82,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.displayFont,
          fontSize: Math.round(32 * s),
          fontWeight: 500,
          lineHeight: 1.2,
          color: theme.textPrimary,
          textAlign: 'left',
        });
        push({
          id: makeId('address'),
          name: 'Address',
          kind: 'text',
          bindingKey: 'address',
          text: property.address,
          x: infoX,
          y: 282,
          width: infoW,
          height: 48,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.bodyFont,
          fontSize: Math.round(20 * s),
          fontWeight: 500,
          lineHeight: 1.35,
          color: theme.textSecondary,
          textAlign: 'left',
        });
        addSpecsBar(infoX, 355, infoW, 64, theme.textPrimary, theme.textSecondary + '40', 'left');
        addAgentStrip(infoX, H - 108, infoW, 74, theme.textPrimary, theme.textSecondary);
        maybeAddLogo(variation.flipHorizontal ? photoX + 24 : 24, 24, 130, 52);
      } else {
        const photoH = isTall ? Math.round(H * 0.52) : Math.round(H * 0.56);
        const photoY = variation.flipHorizontal ? H - photoH : 0;
        const infoY = variation.flipHorizontal ? pad : photoH + Math.round(38 * s);

        push({
          id: makeId('img'),
          name: 'Primary Property Photo',
          kind: 'image',
          bindingKey: 'primaryImage',
          imageSrc: property.primaryImage,
          objectFit: 'cover',
          x: 0,
          y: photoY,
          width: W,
          height: photoH,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          overlayGradient: isFade
            ? variation.flipHorizontal
              ? 'fade-top-bg'
              : 'fade-bottom-bg'
            : 'none',
          overlayColor: theme.background,
          overlayOpacity: isFade ? 1 : 0,
        });

        addBadge(pad, infoY, Math.round(230 * s), Math.round(44 * s), theme.accent, theme.accentText);
        push({
          id: makeId('price'),
          name: 'Listing Price',
          kind: 'text',
          bindingKey: 'price',
          text: property.price,
          x: pad,
          y: infoY + Math.round(62 * s),
          width: W - pad * 2,
          height: Math.round(78 * s),
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.displayFont,
          fontSize: Math.round((isTall ? 68 : 60) * s),
          fontWeight: fonts.displayWeight,
          lineHeight: 1.08,
          color: theme.textPrimary,
          textAlign: 'left',
        });
        push({
          id: makeId('headline'),
          name: 'Property Headline',
          kind: 'text',
          bindingKey: 'headline',
          text: property.headline,
          x: pad,
          y: infoY + Math.round(146 * s),
          width: W - pad * 2,
          height: Math.round(64 * s),
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.displayFont,
          fontSize: Math.round(36 * s),
          fontWeight: 500,
          lineHeight: 1.2,
          color: theme.textPrimary,
          textAlign: 'left',
        });
        push({
          id: makeId('address'),
          name: 'Address',
          kind: 'text',
          bindingKey: 'address',
          text: property.address,
          x: pad,
          y: infoY + Math.round(204 * s),
          width: W - pad * 2,
          height: Math.round(44 * s),
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.bodyFont,
          fontSize: Math.round(23 * s),
          fontWeight: 400,
          lineHeight: 1.35,
          color: theme.textSecondary,
          textAlign: 'left',
        });

        const specsY = isTall ? infoY + Math.round(290 * s) : infoY + Math.round(268 * s);
        addSpecsBar(pad, specsY, W - pad * 2, Math.round(68 * s), theme.textPrimary, theme.textSecondary + '38', 'left');

        const agentY = variation.flipHorizontal
          ? infoY + Math.round(372 * s)
          : H - Math.round((isTall ? 156 : 108) * s);
        addAgentStrip(pad, agentY, W - pad * 2, Math.round(78 * s), theme.textPrimary, theme.textSecondary);
        maybeAddLogo(W - pad - 140, variation.flipHorizontal ? H - 90 : 36, 140, 56);
      }
      break;
    }

    // 2. FULL-BLEED TWILIGHT
    case 'dusk-fullbleed': {
      push({
        id: makeId('img'),
        name: 'Full-Bleed Backdrop',
        kind: 'image',
        bindingKey: 'primaryImage',
        imageSrc: property.primaryImage,
        objectFit: 'cover',
        x: 0,
        y: 0,
        width: W,
        height: H,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        overlayGradient: isFade ? 'bottom' : 'none',
        overlayColor: theme.scrimColor,
        overlayOpacity: isFade ? Math.max(theme.scrimOpacity, 0.58) : 0,
      });

      const topY = isTall ? 140 : pad;
      addBadge(pad, topY, Math.round(240 * s), Math.round(46 * s), theme.accent, theme.accentText);
      maybeAddLogo(W - pad - 150, topY, 150, 54);

      const bottomPad = isTall ? 130 : pad;
      const agentH = Math.round(76 * s);
      const agentY = H - bottomPad - agentH;
      const specsY = agentY - Math.round(82 * s);
      const addrY = specsY - Math.round(52 * s);
      const headY = addrY - Math.round(62 * s);
      const priceY = headY - Math.round((isWide ? 74 : 92) * s);

      if (!isFade) {
        const plaqueTop = priceY - Math.round(24 * s);
        push({
          id: makeId('solid-plaque'),
          name: 'Solid Contrast Plaque',
          kind: 'shape',
          x: pad - Math.round(20 * s),
          y: plaqueTop,
          width: W - (pad - Math.round(20 * s)) * 2,
          height: H - bottomPad - plaqueTop + Math.round(16 * s),
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          backgroundColor: theme.surface,
          borderColor: theme.accent,
          borderWidth: 2,
          borderRadius: Math.min(r, 8),
        });
      }

      const textMain = isFade ? '#FFFFFF' : theme.textPrimary;
      const textSub = isFade ? '#E2E8F0' : theme.textSecondary;

      push({
        id: makeId('price'),
        name: 'Listing Price',
        kind: 'text',
        bindingKey: 'price',
        text: property.price,
        x: pad,
        y: priceY,
        width: W - pad * 2,
        height: Math.round(90 * s),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fontFamily: fonts.displayFont,
        fontSize: Math.round((isWide ? 56 : 74) * s),
        fontWeight: fonts.displayWeight,
        lineHeight: 1.05,
        color: textMain,
        textAlign: align,
      });
      push({
        id: makeId('headline'),
        name: 'Property Headline',
        kind: 'text',
        bindingKey: 'headline',
        text: property.headline,
        x: pad,
        y: headY,
        width: W - pad * 2,
        height: Math.round(58 * s),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fontFamily: fonts.displayFont,
        fontSize: Math.round((isWide ? 32 : 40) * s),
        fontWeight: 500,
        lineHeight: 1.15,
        color: textMain,
        textAlign: align,
      });
      push({
        id: makeId('address'),
        name: 'Address',
        kind: 'text',
        bindingKey: 'address',
        text: property.address,
        x: pad,
        y: addrY,
        width: W - pad * 2,
        height: Math.round(42 * s),
        rotation: 0,
        opacity: 0.92,
        visible: true,
        locked: false,
        fontFamily: fonts.bodyFont,
        fontSize: Math.round(22 * s),
        color: textSub,
        textAlign: align,
      });
      addSpecsBar(
        pad,
        specsY,
        isWide ? Math.round(W * 0.56) : W - pad * 2,
        Math.round(62 * s),
        textMain,
        isFade ? 'rgba(255,255,255,0.35)' : theme.textSecondary + '40',
        align
      );
      addAgentStrip(pad, agentY, W - pad * 2, agentH, textMain, textSub);
      break;
    }

    // 3. GALLERY MAT FRAME
    case 'gallery-frame': {
      const framePad = Math.round(isWide ? 38 : 64);
      const topHeaderH = Math.round(isWide ? 112 : isTall ? 260 : 184);
      const bottomFooterH = Math.round(isWide ? 110 : isTall ? 240 : 170);

      push({
        id: makeId('badge'),
        name: 'Status Tag',
        kind: 'badge',
        bindingKey: 'status',
        text: property.status,
        x: Math.round(W / 2 - 125 * s),
        y: isTall ? 120 : framePad,
        width: Math.round(250 * s),
        height: Math.round(40 * s),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        backgroundColor: theme.accent,
        color: theme.accentText,
        borderRadius: Math.min(8, r || 4),
        fontFamily: fonts.bodyFont,
        fontSize: Math.round(19 * s),
        fontWeight: 700,
        letterSpacing: 2.8,
        textTransform: 'uppercase',
        textAlign: 'center',
      });

      push({
        id: makeId('headline'),
        name: 'Property Headline',
        kind: 'text',
        bindingKey: 'headline',
        text: property.headline,
        x: framePad,
        y: (isTall ? 120 : framePad) + Math.round(52 * s),
        width: W - framePad * 2,
        height: Math.round(62 * s),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fontFamily: fonts.displayFont,
        fontSize: Math.round((isWide ? 34 : 46) * s),
        fontWeight: fonts.displayWeight,
        lineHeight: 1.15,
        color: theme.textPrimary,
        textAlign: 'center',
      });

      const photoTop = (isTall ? 120 : 0) + topHeaderH;
      const photoH = H - photoTop - bottomFooterH;
      push({
        id: makeId('img'),
        name: 'Framed Property Photo',
        kind: 'image',
        bindingKey: 'primaryImage',
        imageSrc: property.primaryImage,
        objectFit: 'cover',
        x: framePad,
        y: photoTop,
        width: W - framePad * 2,
        height: Math.max(photoH, 220),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        borderRadius: isFade ? Math.max(r, 4) : r,
        borderColor: isFade ? 'transparent' : theme.textPrimary,
        borderWidth: isFade ? 0 : 2,
        overlayGradient: isFade ? 'fade-bottom-bg' : 'none',
        overlayColor: theme.background,
        overlayOpacity: isFade ? 1 : 0,
      });

      const footerY = photoTop + Math.max(photoH, 220) + Math.round(24 * s);
      push({
        id: makeId('price'),
        name: 'Listing Price',
        kind: 'text',
        bindingKey: 'price',
        text: property.price,
        x: framePad,
        y: footerY,
        width: isWide ? 360 : W - framePad * 2,
        height: Math.round(58 * s),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fontFamily: fonts.displayFont,
        fontSize: Math.round((isWide ? 40 : 50) * s),
        fontWeight: fonts.displayWeight,
        color: theme.textPrimary,
        textAlign: isWide ? 'left' : 'center',
      });

      if (isWide) {
        addSpecsBar(framePad + 380, footerY + 2, W - framePad * 2 - 380, 52, theme.textSecondary, theme.textSecondary + '35', 'right');
      } else {
        push({
          id: makeId('address'),
          name: 'Address',
          kind: 'text',
          bindingKey: 'address',
          text: property.address,
          x: framePad,
          y: footerY + Math.round(62 * s),
          width: W - framePad * 2,
          height: Math.round(36 * s),
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.bodyFont,
          fontSize: Math.round(21 * s),
          color: theme.textSecondary,
          textAlign: 'center',
        });
        addSpecsBar(framePad, footerY + Math.round(104 * s), W - framePad * 2, Math.round(54 * s), theme.textPrimary, theme.textSecondary + '35', 'center');
      }
      maybeAddLogo(framePad, isTall ? 120 : framePad, 120, 44);
      break;
    }

    // 4. ARCHITECTURAL GRID (Multi-photo)
    case 'architectural-grid': {
      const gap = Math.round(18 * s);
      if (isWide) {
        const leftW = Math.round(W * 0.44);
        const rightW = W - leftW - pad * 2 - gap;
        const smallW = Math.round((rightW - gap) / 2);

        push({
          id: makeId('img1'),
          name: 'Main Residence Photo',
          kind: 'image',
          bindingKey: 'primaryImage',
          imageSrc: property.primaryImage,
          objectFit: 'cover',
          x: pad,
          y: pad,
          width: leftW,
          height: H - pad * 2,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          borderRadius: isFade ? Math.max(r, 6) : r,
          borderColor: isFade ? 'transparent' : theme.textPrimary,
          borderWidth: isFade ? 0 : 2,
          overlayGradient: isFade ? 'bottom' : 'none',
          overlayColor: theme.scrimColor,
          overlayOpacity: isFade ? 0.42 : 0,
        });

        push({
          id: makeId('img2'),
          name: 'Interior Detail Photo',
          kind: 'image',
          bindingKey: 'secondaryImage',
          imageSrc: property.secondaryImage || property.primaryImage,
          objectFit: 'cover',
          x: pad + leftW + gap,
          y: pad,
          width: rightW,
          height: Math.round((H - pad * 2) * 0.46),
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          borderRadius: Math.max(r, 6),
          overlayGradient: 'none',
          overlayOpacity: 0,
        });

        const infoX = pad + leftW + gap;
        const infoY = pad + Math.round((H - pad * 2) * 0.46) + gap;
        addBadge(infoX, infoY, 195, 38, theme.accent, theme.accentText);
        push({
          id: makeId('price'),
          name: 'Listing Price',
          kind: 'text',
          bindingKey: 'price',
          text: property.price,
          x: infoX,
          y: infoY + 48,
          width: smallW * 2 + gap,
          height: 60,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.displayFont,
          fontSize: 44,
          fontWeight: fonts.displayWeight,
          color: theme.textPrimary,
          textAlign: 'left',
        });
        push({
          id: makeId('address'),
          name: 'Address',
          kind: 'text',
          bindingKey: 'address',
          text: property.address,
          x: infoX,
          y: infoY + 114,
          width: rightW,
          height: 44,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.bodyFont,
          fontSize: 19,
          color: theme.textSecondary,
          textAlign: 'left',
        });
        addSpecsBar(infoX, H - pad - 56, rightW, 56, theme.textPrimary, theme.textSecondary + '38', 'left');
      } else {
        const topY = isTall ? 120 : pad;
        const headerH = Math.round(135 * s);
        addBadge(pad, topY, Math.round(220 * s), Math.round(42 * s), theme.accent, theme.accentText);
        push({
          id: makeId('price'),
          name: 'Listing Price',
          kind: 'text',
          bindingKey: 'price',
          text: property.price,
          x: pad + Math.round(240 * s),
          y: topY - Math.round(6 * s),
          width: W - pad * 2 - Math.round(240 * s),
          height: Math.round(60 * s),
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.displayFont,
          fontSize: Math.round(48 * s),
          fontWeight: fonts.displayWeight,
          color: theme.textPrimary,
          textAlign: 'right',
        });
        push({
          id: makeId('headline'),
          name: 'Property Headline',
          kind: 'text',
          bindingKey: 'headline',
          text: property.headline,
          x: pad,
          y: topY + Math.round(58 * s),
          width: W - pad * 2,
          height: Math.round(64 * s),
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.displayFont,
          fontSize: Math.round(40 * s),
          fontWeight: fonts.displayWeight,
          color: theme.textPrimary,
          textAlign: 'left',
        });

        const gridY = topY + headerH;
        const footerSpace = Math.round((isTall ? 310 : 210) * s);
        const gridH = H - gridY - footerSpace;
        const primaryW = Math.round((W - pad * 2 - gap) * 0.62);
        const secondaryW = W - pad * 2 - gap - primaryW;

        push({
          id: makeId('img1'),
          name: 'Main Residence Photo',
          kind: 'image',
          bindingKey: 'primaryImage',
          imageSrc: property.primaryImage,
          objectFit: 'cover',
          x: pad,
          y: gridY,
          width: primaryW,
          height: gridH,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          borderRadius: Math.max(r, 8),
          overlayGradient: 'none',
          overlayOpacity: 0,
        });
        push({
          id: makeId('img2'),
          name: 'Secondary Detail Photo',
          kind: 'image',
          bindingKey: 'secondaryImage',
          imageSrc: property.secondaryImage || property.primaryImage,
          objectFit: 'cover',
          x: pad + primaryW + gap,
          y: gridY,
          width: secondaryW,
          height: Math.round((gridH - gap) * 0.56),
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          borderRadius: Math.max(r, 8),
          overlayGradient: 'none',
          overlayOpacity: 0,
        });
        // Info accent card in bottom-right grid cell
        const tileY = gridY + Math.round((gridH - gap) * 0.56) + gap;
        const tileH = gridH - Math.round((gridH - gap) * 0.56) - gap;
        push({
          id: makeId('tile-bg'),
          name: 'Detail Accent Tile',
          kind: 'shape',
          x: pad + primaryW + gap,
          y: tileY,
          width: secondaryW,
          height: tileH,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          backgroundColor: theme.surface,
          borderColor: theme.textSecondary + '30',
          borderWidth: 1,
          borderRadius: Math.max(r, 8),
        });
        push({
          id: makeId('openhouse'),
          name: 'Viewing Note',
          kind: 'text',
          bindingKey: 'openHouse',
          text: property.openHouse,
          x: pad + primaryW + gap + Math.round(18 * s),
          y: tileY + Math.round(tileH / 2 - 42 * s),
          width: secondaryW - Math.round(36 * s),
          height: Math.round(84 * s),
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.bodyFont,
          fontSize: Math.round(21 * s),
          fontWeight: 600,
          lineHeight: 1.35,
          color: theme.textPrimary,
          textAlign: 'left',
        });

        const footY = gridY + gridH + Math.round(26 * s);
        addSpecsBar(pad, footY, W - pad * 2, Math.round(62 * s), theme.textPrimary, theme.textSecondary + '35', 'left');
        addAgentStrip(pad, footY + Math.round(78 * s), W - pad * 2, Math.round(74 * s), theme.textPrimary, theme.textSecondary);
      }
      break;
    }

    // 5. MINIMALIST BAND
    case 'minimal-band': {
      const bandH = isWide ? Math.round(H * 0.36) : isTall ? Math.round(H * 0.28) : Math.round(H * 0.3);
      const bandY = variation.flipHorizontal ? 0 : H - bandH;
      const photoY = variation.flipHorizontal ? bandH : 0;
      const photoH = H - bandH;

      push({
        id: makeId('img'),
        name: 'Primary Property Photo',
        kind: 'image',
        bindingKey: 'primaryImage',
        imageSrc: property.primaryImage,
        objectFit: 'cover',
        x: 0,
        y: photoY,
        width: W,
        height: photoH,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        overlayGradient: isFade
          ? variation.flipHorizontal
            ? 'fade-top-bg'
            : 'fade-bottom-bg'
          : 'none',
        overlayColor: theme.surface,
        overlayOpacity: isFade ? 1 : 0,
      });

      push({
        id: makeId('band'),
        name: 'Typographic Band',
        kind: 'shape',
        x: 0,
        y: bandY,
        width: W,
        height: bandH,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        backgroundColor: theme.surface,
        borderColor: isFade ? 'transparent' : theme.accent,
        borderWidth: isFade ? 0 : 3,
      });

      addBadge(
        pad,
        variation.flipHorizontal ? bandY + Math.round(24 * s) : photoH - Math.round(64 * s),
        Math.round(220 * s),
        Math.round(42 * s),
        theme.accent,
        theme.accentText
      );

      const contentY = bandY + Math.round((variation.flipHorizontal ? 80 : 32) * s);
      push({
        id: makeId('price'),
        name: 'Listing Price',
        kind: 'text',
        bindingKey: 'price',
        text: property.price,
        x: pad,
        y: contentY,
        width: Math.round((W - pad * 2) * 0.45),
        height: Math.round(74 * s),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fontFamily: fonts.displayFont,
        fontSize: Math.round((isWide ? 48 : 56) * s),
        fontWeight: fonts.displayWeight,
        color: theme.textPrimary,
        textAlign: 'left',
      });
      push({
        id: makeId('headline'),
        name: 'Property Headline',
        kind: 'text',
        bindingKey: 'headline',
        text: property.headline,
        x: pad + Math.round((W - pad * 2) * 0.47),
        y: contentY + Math.round(6 * s),
        width: Math.round((W - pad * 2) * 0.53),
        height: Math.round(60 * s),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fontFamily: fonts.displayFont,
        fontSize: Math.round((isWide ? 28 : 34) * s),
        fontWeight: 500,
        color: theme.textPrimary,
        textAlign: 'right',
      });
      push({
        id: makeId('address'),
        name: 'Address',
        kind: 'text',
        bindingKey: 'address',
        text: property.address,
        x: pad,
        y: contentY + Math.round(76 * s),
        width: W - pad * 2,
        height: Math.round(38 * s),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fontFamily: fonts.bodyFont,
        fontSize: Math.round(22 * s),
        color: theme.textSecondary,
        textAlign: 'left',
      });
      if (!isWide) {
        addSpecsBar(pad, contentY + Math.round(130 * s), W - pad * 2, Math.round(60 * s), theme.textPrimary, theme.textSecondary + '38', 'left');
        if (isTall) {
          addAgentStrip(pad, bandY + bandH - 130, W - pad * 2, 74, theme.textPrimary, theme.textSecondary);
        }
      }
      break;
    }

    // 6. FLOATING DOSSIER
    case 'floating-dossier': {
      push({
        id: makeId('img'),
        name: 'Full-Bleed Backdrop',
        kind: 'image',
        bindingKey: 'primaryImage',
        imageSrc: property.primaryImage,
        objectFit: 'cover',
        x: 0,
        y: 0,
        width: W,
        height: H,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        overlayGradient: isFade ? 'full' : 'none',
        overlayColor: theme.scrimColor,
        overlayOpacity: isFade ? 0.28 : 0,
      });

      const cardW = isWide ? Math.round(W * 0.46) : W - pad * 2;
      const cardH = isWide ? H - pad * 2 : isTall ? 590 : 410;
      const cardX = isWide && variation.flipHorizontal ? W - cardW - pad : pad;
      const cardY = isWide ? pad : H - cardH - (isTall ? 120 : pad);

      push({
        id: makeId('dossier-card'),
        name: 'Dossier Card',
        kind: 'shape',
        x: cardX,
        y: cardY,
        width: cardW,
        height: cardH,
        rotation: 0,
        opacity: isFade ? 0.88 : 1,
        visible: true,
        locked: false,
        backgroundColor: theme.surface,
        borderColor: isFade ? theme.textSecondary + '28' : theme.accent,
        borderWidth: isFade ? 1 : 2,
        borderRadius: isFade ? Math.max(r, 12) : Math.min(r, 8),
        shadow: true,
      });

      const innerPad = Math.round(36 * s);
      addBadge(cardX + innerPad, cardY + innerPad, Math.round(210 * s), Math.round(40 * s), theme.accent, theme.accentText);
      push({
        id: makeId('price'),
        name: 'Listing Price',
        kind: 'text',
        bindingKey: 'price',
        text: property.price,
        x: cardX + innerPad,
        y: cardY + innerPad + Math.round(56 * s),
        width: cardW - innerPad * 2,
        height: Math.round(72 * s),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fontFamily: fonts.displayFont,
        fontSize: Math.round((isWide ? 48 : 56) * s),
        fontWeight: fonts.displayWeight,
        color: theme.textPrimary,
        textAlign: 'left',
      });
      push({
        id: makeId('headline'),
        name: 'Property Headline',
        kind: 'text',
        bindingKey: 'headline',
        text: property.headline,
        x: cardX + innerPad,
        y: cardY + innerPad + Math.round(134 * s),
        width: cardW - innerPad * 2,
        height: Math.round(56 * s),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fontFamily: fonts.displayFont,
        fontSize: Math.round(32 * s),
        fontWeight: 500,
        color: theme.textPrimary,
        textAlign: 'left',
      });
      push({
        id: makeId('address'),
        name: 'Address',
        kind: 'text',
        bindingKey: 'address',
        text: property.address,
        x: cardX + innerPad,
        y: cardY + innerPad + Math.round(192 * s),
        width: cardW - innerPad * 2,
        height: Math.round(42 * s),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fontFamily: fonts.bodyFont,
        fontSize: Math.round(20 * s),
        color: theme.textSecondary,
        textAlign: 'left',
      });
      addSpecsBar(
        cardX + innerPad,
        cardY + cardH - innerPad - (isWide ? 136 : 146) * s,
        cardW - innerPad * 2,
        Math.round(56 * s),
        theme.textPrimary,
        theme.textSecondary + '35',
        'left'
      );
      addAgentStrip(
        cardX + innerPad,
        cardY + cardH - innerPad - Math.round(68 * s),
        cardW - innerPad * 2,
        Math.round(68 * s),
        theme.textPrimary,
        theme.textSecondary
      );
      maybeAddLogo(pad, isTall ? 110 : pad, 140, 52);
      break;
    }

    // 7. DUAL COLLAGE
    case 'dual-collage': {
      const topY = isTall ? 120 : pad;
      const mainW = isWide ? Math.round(W * 0.48) : Math.round(W * 0.64);
      const mainH = isWide ? H - pad * 2 : isTall ? Math.round(H * 0.45) : Math.round(H * 0.56);
      const mainX = variation.flipHorizontal ? W - pad - mainW : pad;

      push({
        id: makeId('img1'),
        name: 'Primary Residence Photo',
        kind: 'image',
        bindingKey: 'primaryImage',
        imageSrc: property.primaryImage,
        objectFit: 'cover',
        x: mainX,
        y: topY,
        width: mainW,
        height: mainH,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        borderRadius: Math.max(r, 10),
        overlayGradient: 'none',
        overlayOpacity: 0,
      });

      const insetW = isWide ? Math.round(W * 0.22) : Math.round(W * 0.36);
      const insetH = isWide ? Math.round(H * 0.48) : Math.round(mainH * 0.55);
      const insetX = variation.flipHorizontal ? pad : W - pad - insetW;
      const insetY = isWide ? pad : topY + Math.round(mainH * 0.36);

      push({
        id: makeId('img2'),
        name: 'Secondary Inset Photo',
        kind: 'image',
        bindingKey: 'secondaryImage',
        imageSrc: property.secondaryImage || property.primaryImage,
        objectFit: 'cover',
        x: insetX,
        y: insetY,
        width: insetW,
        height: insetH,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        borderRadius: Math.max(r, 10),
        borderColor: theme.background,
        borderWidth: 6,
        shadow: true,
        overlayGradient: 'none',
        overlayOpacity: 0,
      });

      if (isWide) {
        const textX = variation.flipHorizontal ? pad : pad + mainW + 32;
        const textW = W - mainW - pad * 2 - 32;
        addBadge(textX, pad, 190, 38, theme.accent, theme.accentText);
        push({
          id: makeId('price'),
          name: 'Listing Price',
          kind: 'text',
          bindingKey: 'price',
          text: property.price,
          x: textX,
          y: pad + 56,
          width: textW,
          height: 60,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.displayFont,
          fontSize: 44,
          fontWeight: fonts.displayWeight,
          color: theme.textPrimary,
          textAlign: 'left',
        });
        push({
          id: makeId('headline'),
          name: 'Property Headline',
          kind: 'text',
          bindingKey: 'headline',
          text: property.headline,
          x: textX,
          y: pad + 124,
          width: textW,
          height: 66,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.displayFont,
          fontSize: 28,
          fontWeight: 500,
          color: theme.textPrimary,
          textAlign: 'left',
        });
        push({
          id: makeId('address'),
          name: 'Address',
          kind: 'text',
          bindingKey: 'address',
          text: property.address,
          x: textX,
          y: H - pad - 120,
          width: textW,
          height: 40,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.bodyFont,
          fontSize: 19,
          color: theme.textSecondary,
          textAlign: 'left',
        });
        addSpecsBar(textX, H - pad - 60, textW, 56, theme.textPrimary, theme.textSecondary + '35', 'left');
      } else {
        addBadge(
          variation.flipHorizontal ? pad : W - pad - Math.round(220 * s),
          topY,
          Math.round(220 * s),
          Math.round(44 * s),
          theme.accent,
          theme.accentText
        );
        const textY = topY + mainH + Math.round(42 * s);
        push({
          id: makeId('price'),
          name: 'Listing Price',
          kind: 'text',
          bindingKey: 'price',
          text: property.price,
          x: pad,
          y: textY,
          width: W - pad * 2,
          height: Math.round(74 * s),
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.displayFont,
          fontSize: Math.round(58 * s),
          fontWeight: fonts.displayWeight,
          color: theme.textPrimary,
          textAlign: 'left',
        });
        push({
          id: makeId('headline'),
          name: 'Property Headline',
          kind: 'text',
          bindingKey: 'headline',
          text: property.headline,
          x: pad,
          y: textY + Math.round(78 * s),
          width: W - pad * 2,
          height: Math.round(54 * s),
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.displayFont,
          fontSize: Math.round(35 * s),
          fontWeight: 500,
          color: theme.textPrimary,
          textAlign: 'left',
        });
        push({
          id: makeId('address'),
          name: 'Address',
          kind: 'text',
          bindingKey: 'address',
          text: property.address,
          x: pad,
          y: textY + Math.round(136 * s),
          width: W - pad * 2,
          height: Math.round(42 * s),
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.bodyFont,
          fontSize: Math.round(22 * s),
          color: theme.textSecondary,
          textAlign: 'left',
        });
        addSpecsBar(pad, textY + Math.round(196 * s), W - pad * 2, Math.round(62 * s), theme.textPrimary, theme.textSecondary + '38', 'left');
        addAgentStrip(pad, H - Math.round((isTall ? 150 : 108) * s), W - pad * 2, Math.round(74 * s), theme.textPrimary, theme.textSecondary);
      }
      break;
    }

    // 8. BOLD PRICE STATEMENT
    case 'bold-statement': {
      push({
        id: makeId('img'),
        name: 'Property Backdrop',
        kind: 'image',
        bindingKey: 'primaryImage',
        imageSrc: property.primaryImage,
        objectFit: 'cover',
        x: 0,
        y: 0,
        width: W,
        height: H,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        overlayGradient: isFade ? 'full' : 'none',
        overlayColor: '#0A0D12',
        overlayOpacity: isFade ? 0.56 : 0,
      });

      // Architectural framing border
      push({
        id: makeId('border-frame'),
        name: 'Editorial Frame Border',
        kind: 'shape',
        x: Math.round(pad * 0.65),
        y: Math.round(isTall ? 100 : pad * 0.65),
        width: W - Math.round(pad * 1.3),
        height: H - Math.round(isTall ? 200 : pad * 1.3),
        rotation: 0,
        opacity: isFade ? 0.55 : 0.92,
        visible: true,
        locked: false,
        backgroundColor: 'transparent',
        borderColor: '#FFFFFF',
        borderWidth: isFade ? 2 : 3,
        borderRadius: r,
      });

      const centerY = Math.round(H * 0.36);

      if (!isFade) {
        push({
          id: makeId('solid-center-box'),
          name: 'Solid Statement Plaque',
          kind: 'shape',
          x: Math.round(pad * 1.15),
          y: centerY - Math.round(108 * s),
          width: W - Math.round(pad * 2.3),
          height: Math.round(350 * s),
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          backgroundColor: theme.background,
          borderColor: theme.accent,
          borderWidth: 2,
          borderRadius: Math.min(r, 8),
        });
      }

      const stmtMain = isFade ? '#FFFFFF' : theme.textPrimary;
      const stmtSub = isFade ? '#E2E8F0' : theme.textSecondary;

      addBadge(Math.round(W / 2 - 135 * s), centerY - Math.round(80 * s), Math.round(270 * s), Math.round(44 * s), theme.accent, theme.accentText);
      push({
        id: makeId('price'),
        name: 'Statement Price',
        kind: 'text',
        bindingKey: 'price',
        text: property.price,
        x: pad,
        y: centerY - Math.round(16 * s),
        width: W - pad * 2,
        height: Math.round(115 * s),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fontFamily: fonts.displayFont,
        fontSize: Math.round((isWide ? 76 : 96) * s),
        fontWeight: 700,
        lineHeight: 1.0,
        color: stmtMain,
        textAlign: 'center',
      });
      push({
        id: makeId('headline'),
        name: 'Property Headline',
        kind: 'text',
        bindingKey: 'headline',
        text: property.headline,
        x: pad,
        y: centerY + Math.round(108 * s),
        width: W - pad * 2,
        height: Math.round(56 * s),
        rotation: 0,
        opacity: 0.96,
        visible: true,
        locked: false,
        fontFamily: fonts.displayFont,
        fontSize: Math.round((isWide ? 32 : 40) * s),
        fontWeight: 500,
        color: stmtMain,
        textAlign: 'center',
      });
      push({
        id: makeId('address'),
        name: 'Address',
        kind: 'text',
        bindingKey: 'address',
        text: property.address,
        x: pad,
        y: centerY + Math.round(168 * s),
        width: W - pad * 2,
        height: Math.round(40 * s),
        rotation: 0,
        opacity: 0.88,
        visible: true,
        locked: false,
        fontFamily: fonts.bodyFont,
        fontSize: Math.round(22 * s),
        color: stmtSub,
        textAlign: 'center',
      });
      addSpecsBar(
        Math.round(W * 0.14),
        H - Math.round((isTall ? 230 : isWide ? 115 : 145) * s),
        Math.round(W * 0.72),
        Math.round(58 * s),
        '#FFFFFF',
        'rgba(255,255,255,0.4)',
        'center',
        isFade ? undefined : theme.accent
      );
      break;
    }

    // 9. OPEN HOUSE INVITATION
    case 'open-house-ribbon': {
      const topPad = isTall ? 120 : pad;
      const bannerH = Math.round((isWide ? 110 : 146) * s);

      push({
        id: makeId('ribbon-bg'),
        name: 'Invitation Banner',
        kind: 'shape',
        x: pad,
        y: topPad,
        width: W - pad * 2,
        height: bannerH,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        backgroundColor: theme.accent,
        borderRadius: Math.max(r, 8),
      });

      push({
        id: makeId('status-title'),
        name: 'Event Heading',
        kind: 'text',
        bindingKey: 'status',
        text: property.status,
        x: pad + Math.round(28 * s),
        y: topPad + Math.round(22 * s),
        width: W - pad * 2 - Math.round(56 * s),
        height: Math.round(48 * s),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fontFamily: fonts.displayFont,
        fontSize: Math.round((isWide ? 36 : 46) * s),
        fontWeight: 700,
        color: theme.accentText,
        textAlign: 'center',
      });
      push({
        id: makeId('openhouse'),
        name: 'Open House Hours',
        kind: 'text',
        bindingKey: 'openHouse',
        text: property.openHouse,
        x: pad + Math.round(28 * s),
        y: topPad + Math.round(76 * s),
        width: W - pad * 2 - Math.round(56 * s),
        height: Math.round(40 * s),
        rotation: 0,
        opacity: 0.94,
        visible: true,
        locked: false,
        fontFamily: fonts.bodyFont,
        fontSize: Math.round(22 * s),
        fontWeight: 600,
        color: theme.accentText,
        textAlign: 'center',
      });

      const photoY = topPad + bannerH + Math.round(22 * s);
      const bottomBlockH = Math.round((isWide ? 140 : isTall ? 320 : 225) * s);
      const photoH = H - photoY - bottomBlockH - (isTall ? 90 : pad);

      push({
        id: makeId('img'),
        name: 'Property Showcase Photo',
        kind: 'image',
        bindingKey: 'primaryImage',
        imageSrc: property.primaryImage,
        objectFit: 'cover',
        x: pad,
        y: photoY,
        width: W - pad * 2,
        height: Math.max(photoH, 180),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        borderRadius: Math.max(r, 8),
        overlayGradient: 'none',
        overlayOpacity: 0,
      });

      const infoY = photoY + Math.max(photoH, 180) + Math.round(24 * s);
      push({
        id: makeId('price'),
        name: 'Listing Price',
        kind: 'text',
        bindingKey: 'price',
        text: property.price,
        x: pad,
        y: infoY,
        width: Math.round((W - pad * 2) * 0.45),
        height: Math.round(60 * s),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fontFamily: fonts.displayFont,
        fontSize: Math.round((isWide ? 38 : 48) * s),
        fontWeight: fonts.displayWeight,
        color: theme.textPrimary,
        textAlign: 'left',
      });
      push({
        id: makeId('address'),
        name: 'Address',
        kind: 'text',
        bindingKey: 'address',
        text: property.address,
        x: pad + Math.round((W - pad * 2) * 0.46),
        y: infoY + Math.round(8 * s),
        width: Math.round((W - pad * 2) * 0.54),
        height: Math.round(52 * s),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fontFamily: fonts.bodyFont,
        fontSize: Math.round(20 * s),
        color: theme.textSecondary,
        textAlign: 'right',
      });

      if (!isWide) {
        addSpecsBar(pad, infoY + Math.round(74 * s), W - pad * 2, Math.round(56 * s), theme.textPrimary, theme.textSecondary + '35', 'left');
        addAgentStrip(pad, infoY + Math.round(142 * s), W - pad * 2, Math.round(72 * s), theme.textPrimary, theme.textSecondary);
      }
      break;
    }

    // 10. SIGNATURE AGENT SPOTLIGHT CARD
    case 'spotlight-card': {
      const topPhotoH = isWide ? H : isTall ? Math.round(H * 0.62) : Math.round(H * 0.66);
      const photoW = isWide ? Math.round(W * 0.58) : W;

      push({
        id: makeId('img'),
        name: 'Property Hero Photo',
        kind: 'image',
        bindingKey: 'primaryImage',
        imageSrc: property.primaryImage,
        objectFit: 'cover',
        x: 0,
        y: 0,
        width: photoW,
        height: topPhotoH,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        overlayGradient: isFade ? 'bottom' : 'none',
        overlayColor: theme.scrimColor,
        overlayOpacity: isFade ? 0.52 : 0,
      });

      addBadge(pad, isTall ? 120 : pad, Math.round(230 * s), Math.round(44 * s), theme.accent, theme.accentText);

      if (isWide) {
        const rightX = photoW + 36;
        const rightW = W - photoW - 36 - pad;
        push({
          id: makeId('price'),
          name: 'Listing Price',
          kind: 'text',
          bindingKey: 'price',
          text: property.price,
          x: rightX,
          y: pad,
          width: rightW,
          height: 64,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.displayFont,
          fontSize: 46,
          fontWeight: fonts.displayWeight,
          color: theme.textPrimary,
          textAlign: 'left',
        });
        push({
          id: makeId('headline'),
          name: 'Property Headline',
          kind: 'text',
          bindingKey: 'headline',
          text: property.headline,
          x: rightX,
          y: pad + 74,
          width: rightW,
          height: 66,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.displayFont,
          fontSize: 28,
          fontWeight: 500,
          color: theme.textPrimary,
          textAlign: 'left',
        });
        push({
          id: makeId('address'),
          name: 'Address',
          kind: 'text',
          bindingKey: 'address',
          text: property.address,
          x: rightX,
          y: pad + 150,
          width: rightW,
          height: 44,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.bodyFont,
          fontSize: 19,
          color: theme.textSecondary,
          textAlign: 'left',
        });
        addSpecsBar(rightX, pad + 225, rightW, 56, theme.textPrimary, theme.textSecondary + '38', 'left');
        addAgentStrip(rightX, H - pad - 86, rightW, 82, theme.textPrimary, theme.textSecondary, theme.surface);
      } else {
        if (!isFade) {
          push({
            id: makeId('solid-price-bar'),
            name: 'Solid Price Banner',
            kind: 'shape',
            x: pad - 16,
            y: topPhotoH - Math.round(145 * s),
            width: W - (pad - 16) * 2,
            height: Math.round(130 * s),
            rotation: 0,
            opacity: 1,
            visible: true,
            locked: false,
            backgroundColor: theme.background,
            borderColor: theme.accent,
            borderWidth: 2,
            borderRadius: Math.min(r, 6),
          });
        }
        const heroInk = isFade ? '#FFFFFF' : theme.textPrimary;
        const heroSub = isFade ? '#F1F5F9' : theme.textSecondary;
        push({
          id: makeId('price'),
          name: 'Listing Price',
          kind: 'text',
          bindingKey: 'price',
          text: property.price,
          x: pad,
          y: topPhotoH - Math.round(135 * s),
          width: W - pad * 2,
          height: Math.round(78 * s),
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.displayFont,
          fontSize: Math.round(64 * s),
          fontWeight: fonts.displayWeight,
          color: heroInk,
          textAlign: 'left',
        });
        push({
          id: makeId('address'),
          name: 'Address',
          kind: 'text',
          bindingKey: 'address',
          text: property.address,
          x: pad,
          y: topPhotoH - Math.round(54 * s),
          width: W - pad * 2,
          height: Math.round(38 * s),
          rotation: 0,
          opacity: 0.94,
          visible: true,
          locked: false,
          fontFamily: fonts.bodyFont,
          fontSize: Math.round(23 * s),
          color: heroSub,
          textAlign: 'left',
        });

        const lowerY = topPhotoH + Math.round(28 * s);
        push({
          id: makeId('headline'),
          name: 'Property Headline',
          kind: 'text',
          bindingKey: 'headline',
          text: property.headline,
          x: pad,
          y: lowerY,
          width: W - pad * 2,
          height: Math.round(54 * s),
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.displayFont,
          fontSize: Math.round(36 * s),
          fontWeight: 600,
          color: theme.textPrimary,
          textAlign: 'left',
        });
        addSpecsBar(pad, lowerY + Math.round(64 * s), W - pad * 2, Math.round(58 * s), theme.textPrimary, theme.textSecondary + '38', 'left');
        addAgentStrip(
          pad,
          H - Math.round((isTall ? 170 : 122) * s),
          W - pad * 2,
          Math.round(88 * s),
          theme.textPrimary,
          theme.textSecondary,
          theme.surface
        );
      }
      break;
    }

    // 11. SIDE COLUMN TERRACE
    case 'diagonal-terrace': {
      const railW = isWide ? Math.round(W * 0.48) : Math.round(W * 0.44);
      const railX = variation.flipHorizontal ? W - railW : 0;
      const contentX = variation.flipHorizontal ? pad : railW + Math.round(36 * s);
      const contentW = W - railW - pad - Math.round(36 * s);

      push({
        id: makeId('img'),
        name: 'Side Rail Photo',
        kind: 'image',
        bindingKey: 'primaryImage',
        imageSrc: property.primaryImage,
        objectFit: 'cover',
        x: railX,
        y: 0,
        width: railW,
        height: H,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        overlayGradient: isFade
          ? variation.flipHorizontal
            ? 'fade-left-bg'
            : 'fade-right-bg'
          : 'none',
        overlayColor: theme.background,
        overlayOpacity: isFade ? 1 : 0,
      });

      const startY = isTall ? 150 : pad;
      addBadge(contentX, startY, Math.round(210 * s), Math.round(42 * s), theme.accent, theme.accentText);
      push({
        id: makeId('price'),
        name: 'Listing Price',
        kind: 'text',
        bindingKey: 'price',
        text: property.price,
        x: contentX,
        y: startY + Math.round(70 * s),
        width: contentW,
        height: Math.round(80 * s),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fontFamily: fonts.displayFont,
        fontSize: Math.round((isWide ? 48 : 56) * s),
        fontWeight: fonts.displayWeight,
        color: theme.textPrimary,
        textAlign: 'left',
      });
      push({
        id: makeId('headline'),
        name: 'Property Headline',
        kind: 'text',
        bindingKey: 'headline',
        text: property.headline,
        x: contentX,
        y: startY + Math.round(160 * s),
        width: contentW,
        height: Math.round(110 * s),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fontFamily: fonts.displayFont,
        fontSize: Math.round((isWide ? 30 : 38) * s),
        fontWeight: 500,
        lineHeight: 1.2,
        color: theme.textPrimary,
        textAlign: 'left',
      });
      push({
        id: makeId('address'),
        name: 'Address',
        kind: 'text',
        bindingKey: 'address',
        text: property.address,
        x: contentX,
        y: startY + Math.round(278 * s),
        width: contentW,
        height: Math.round(70 * s),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fontFamily: fonts.bodyFont,
        fontSize: Math.round(21 * s),
        lineHeight: 1.35,
        color: theme.textSecondary,
        textAlign: 'left',
      });
      addSpecsBar(
        contentX,
        H - Math.round((isTall ? 260 : isWide ? 155 : 190) * s),
        contentW,
        Math.round(58 * s),
        theme.textPrimary,
        theme.textSecondary + '40',
        'left'
      );
      addAgentStrip(
        contentX,
        H - Math.round((isTall ? 170 : isWide ? 90 : 112) * s),
        contentW,
        Math.round(74 * s),
        theme.textPrimary,
        theme.textSecondary
      );
      break;
    }

    // 12. MONOGRAPH POSTER
    case 'monograph-poster': {
      const headerY = isTall ? 120 : pad;
      addBadge(pad, headerY, Math.round(215 * s), Math.round(42 * s), theme.accent, theme.accentText);
      push({
        id: makeId('price'),
        name: 'Listing Price',
        kind: 'text',
        bindingKey: 'price',
        text: property.price,
        x: pad + Math.round(230 * s),
        y: headerY - Math.round(8 * s),
        width: W - pad * 2 - Math.round(230 * s),
        height: Math.round(64 * s),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fontFamily: fonts.displayFont,
        fontSize: Math.round((isWide ? 42 : 52) * s),
        fontWeight: fonts.displayWeight,
        color: theme.textPrimary,
        textAlign: 'right',
      });
      push({
        id: makeId('headline'),
        name: 'Property Headline',
        kind: 'text',
        bindingKey: 'headline',
        text: property.headline,
        x: pad,
        y: headerY + Math.round(64 * s),
        width: W - pad * 2,
        height: Math.round(64 * s),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fontFamily: fonts.displayFont,
        fontSize: Math.round((isWide ? 34 : 44) * s),
        fontWeight: 500,
        color: theme.textPrimary,
        textAlign: 'left',
      });

      const photoTop = headerY + Math.round((isWide ? 116 : 140) * s);
      const bottomH = Math.round((isWide ? 95 : isTall ? 220 : 156) * s);
      const photoH = H - photoTop - bottomH - (isTall ? 80 : pad);

      push({
        id: makeId('img'),
        name: 'Panoramic Showcase Photo',
        kind: 'image',
        bindingKey: 'primaryImage',
        imageSrc: property.primaryImage,
        objectFit: 'cover',
        x: pad,
        y: photoTop,
        width: W - pad * 2,
        height: Math.max(photoH, 190),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        borderRadius: isFade ? Math.max(r, 8) : r,
        borderColor: isFade ? 'transparent' : theme.accent,
        borderWidth: isFade ? 0 : borderPx(2),
        overlayGradient: isFade ? 'fade-top-bg' : 'none',
        overlayColor: theme.background,
        overlayOpacity: isFade ? 1 : 0,
      });

      const footY = photoTop + Math.max(photoH, 190) + Math.round(22 * s);
      push({
        id: makeId('address'),
        name: 'Address',
        kind: 'text',
        bindingKey: 'address',
        text: property.address,
        x: pad,
        y: footY,
        width: W - pad * 2,
        height: Math.round(38 * s),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fontFamily: fonts.bodyFont,
        fontSize: Math.round(21 * s),
        color: theme.textSecondary,
        textAlign: 'left',
      });
      if (!isWide) {
        addSpecsBar(pad, footY + Math.round(48 * s), W - pad * 2, Math.round(54 * s), theme.textPrimary, theme.textSecondary + '38', 'left');
      }
      break;
    }

    // 13. PAVILION ARCH
    case 'penthouse-arch': {
      if (isWide) {
        const photoW = Math.round(W * 0.44);
        const photoX = variation.flipHorizontal ? W - pad - photoW : pad;
        const infoX = variation.flipHorizontal ? pad : pad + photoW + 38;
        const infoW = W - photoW - pad * 2 - 38;

        push({
          id: makeId('img'),
          name: 'Pavilion Arch Photo',
          kind: 'image',
          bindingKey: 'primaryImage',
          imageSrc: property.primaryImage,
          objectFit: 'cover',
          x: photoX,
          y: pad,
          width: photoW,
          height: H - pad * 2,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          borderRadius: isFade ? Math.max(r, 28) : Math.max(r, 12),
          borderColor: isFade ? 'transparent' : theme.accent,
          borderWidth: isFade ? 0 : borderPx(2),
          overlayGradient: isFade ? 'fade-bottom-bg' : 'none',
          overlayColor: theme.background,
          overlayOpacity: isFade ? 1 : 0,
        });

        addBadge(infoX, pad + 12, 210, 40, theme.accent, theme.accentText);
        push({
          id: makeId('price'),
          name: 'Listing Price',
          kind: 'text',
          bindingKey: 'price',
          text: property.price,
          x: infoX,
          y: pad + 72,
          width: infoW,
          height: 66,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.displayFont,
          fontSize: 50,
          fontWeight: fonts.displayWeight,
          color: theme.textPrimary,
          textAlign: 'left',
        });
        push({
          id: makeId('headline'),
          name: 'Property Headline',
          kind: 'text',
          bindingKey: 'headline',
          text: property.headline,
          x: infoX,
          y: pad + 148,
          width: infoW,
          height: 76,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.displayFont,
          fontSize: 30,
          fontWeight: 500,
          color: theme.textPrimary,
          textAlign: 'left',
        });
        push({
          id: makeId('address'),
          name: 'Address',
          kind: 'text',
          bindingKey: 'address',
          text: property.address,
          x: infoX,
          y: pad + 234,
          width: infoW,
          height: 44,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.bodyFont,
          fontSize: 19,
          color: theme.textSecondary,
          textAlign: 'left',
        });
        addSpecsBar(infoX, H - pad - 134, infoW, 54, theme.textPrimary, theme.textSecondary + '38', 'left');
        addAgentStrip(infoX, H - pad - 70, infoW, 70, theme.textPrimary, theme.textSecondary);
      } else {
        const topY = isTall ? 116 : pad;
        addBadge(Math.round(W / 2 - 120 * s), topY, Math.round(240 * s), Math.round(42 * s), theme.accent, theme.accentText);
        push({
          id: makeId('headline'),
          name: 'Property Headline',
          kind: 'text',
          bindingKey: 'headline',
          text: property.headline,
          x: pad,
          y: topY + Math.round(56 * s),
          width: W - pad * 2,
          height: Math.round(62 * s),
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.displayFont,
          fontSize: Math.round(42 * s),
          fontWeight: fonts.displayWeight,
          color: theme.textPrimary,
          textAlign: 'center',
        });

        const photoTop = topY + Math.round(132 * s);
        const pedestalH = Math.round((isTall ? 320 : 250) * s);
        const photoH = Math.max(240, H - photoTop - pedestalH - (isTall ? 90 : pad));
        const archW = Math.round(W - pad * 2.4);
        const archX = Math.round((W - archW) / 2);

        push({
          id: makeId('img'),
          name: 'Pavilion Showcase Photo',
          kind: 'image',
          bindingKey: 'primaryImage',
          imageSrc: property.primaryImage,
          objectFit: 'cover',
          x: archX,
          y: photoTop,
          width: archW,
          height: photoH,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          borderRadius: isFade ? Math.max(r, 34) : Math.max(r, 12),
          borderColor: isFade ? 'transparent' : theme.accent,
          borderWidth: isFade ? 0 : borderPx(2),
          overlayGradient: isFade ? 'fade-bottom-bg' : 'none',
          overlayColor: theme.background,
          overlayOpacity: isFade ? 1 : 0,
        });

        const pedY = photoTop + photoH + Math.round(24 * s);
        push({
          id: makeId('price'),
          name: 'Listing Price',
          kind: 'text',
          bindingKey: 'price',
          text: property.price,
          x: pad,
          y: pedY,
          width: W - pad * 2,
          height: Math.round(66 * s),
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.displayFont,
          fontSize: Math.round(56 * s),
          fontWeight: fonts.displayWeight,
          color: theme.textPrimary,
          textAlign: 'center',
        });
        push({
          id: makeId('address'),
          name: 'Address',
          kind: 'text',
          bindingKey: 'address',
          text: property.address,
          x: pad,
          y: pedY + Math.round(68 * s),
          width: W - pad * 2,
          height: Math.round(38 * s),
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.bodyFont,
          fontSize: Math.round(21 * s),
          color: theme.textSecondary,
          textAlign: 'center',
        });
        addSpecsBar(pad, pedY + Math.round(114 * s), W - pad * 2, Math.round(54 * s), theme.textPrimary, theme.textSecondary + '38', 'center');
        addAgentStrip(pad, pedY + Math.round(176 * s), W - pad * 2, Math.round(70 * s), theme.textPrimary, theme.textSecondary);
        maybeAddLogo(pad, topY, 120, 42);
      }
      break;
    }

    // 14. ATELIER LOOKBOOK
    case 'atelier-lookbook': {
      if (isWide) {
        const halfW = Math.round(W / 2);
        push({
          id: makeId('img1'),
          name: 'Lookbook Left Panel',
          kind: 'image',
          bindingKey: variation.flipHorizontal ? 'secondaryImage' : 'primaryImage',
          imageSrc: variation.flipHorizontal ? (property.secondaryImage || property.primaryImage) : property.primaryImage,
          objectFit: 'cover',
          x: 0,
          y: 0,
          width: halfW,
          height: H,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          overlayGradient: isFade ? 'full' : 'none',
          overlayColor: theme.scrimColor,
          overlayOpacity: isFade ? scrimAlpha(0.32) : 0,
        });
        push({
          id: makeId('img2'),
          name: 'Lookbook Right Panel',
          kind: 'image',
          bindingKey: variation.flipHorizontal ? 'primaryImage' : 'secondaryImage',
          imageSrc: variation.flipHorizontal ? property.primaryImage : (property.secondaryImage || property.primaryImage),
          objectFit: 'cover',
          x: halfW,
          y: 0,
          width: W - halfW,
          height: H,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          overlayGradient: isFade ? 'full' : 'none',
          overlayColor: theme.scrimColor,
          overlayOpacity: isFade ? scrimAlpha(0.32) : 0,
        });

        const cardW = 620;
        const cardH = 440;
        const cardX = Math.round((W - cardW) / 2);
        const cardY = Math.round((H - cardH) / 2);

        push({
          id: makeId('medallion'),
          name: 'Atelier Medallion',
          kind: 'shape',
          x: cardX,
          y: cardY,
          width: cardW,
          height: cardH,
          rotation: 0,
          opacity: isFade ? 0.9 : 1,
          visible: true,
          locked: false,
          backgroundColor: theme.surface,
          borderColor: theme.accent,
          borderWidth: borderPx(2),
          borderRadius: Math.max(r, 8),
          shadow: true,
        });
        addBadge(Math.round(W / 2 - 110), cardY + 34, 220, 38, theme.accent, theme.accentText);
        push({
          id: makeId('price'),
          name: 'Listing Price',
          kind: 'text',
          bindingKey: 'price',
          text: property.price,
          x: cardX + 36,
          y: cardY + 90,
          width: cardW - 72,
          height: 68,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.displayFont,
          fontSize: 54,
          fontWeight: fonts.displayWeight,
          color: theme.textPrimary,
          textAlign: 'center',
        });
        push({
          id: makeId('headline'),
          name: 'Property Headline',
          kind: 'text',
          bindingKey: 'headline',
          text: property.headline,
          x: cardX + 36,
          y: cardY + 168,
          width: cardW - 72,
          height: 54,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.displayFont,
          fontSize: 30,
          fontWeight: 500,
          color: theme.textPrimary,
          textAlign: 'center',
        });
        push({
          id: makeId('address'),
          name: 'Address',
          kind: 'text',
          bindingKey: 'address',
          text: property.address,
          x: cardX + 36,
          y: cardY + 230,
          width: cardW - 72,
          height: 36,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.bodyFont,
          fontSize: 19,
          color: theme.textSecondary,
          textAlign: 'center',
        });
        addSpecsBar(cardX + 42, cardY + 286, cardW - 84, 52, theme.textPrimary, theme.textSecondary + '38', 'center');
        addAgentStrip(cardX + 42, cardY + 348, cardW - 84, 68, theme.textPrimary, theme.textSecondary);
      } else {
        const topY = isTall ? 114 : pad;
        const gap = Math.round(14 * s);
        const panelW = Math.round((W - pad * 2 - gap) / 2);
        const panelH = Math.round((isTall ? 880 : H * 0.56));
        const leftImg = variation.flipHorizontal ? (property.secondaryImage || property.primaryImage) : property.primaryImage;
        const rightImg = variation.flipHorizontal ? property.primaryImage : (property.secondaryImage || property.primaryImage);

        push({
          id: makeId('img1'),
          name: 'Lookbook Panel A',
          kind: 'image',
          bindingKey: variation.flipHorizontal ? 'secondaryImage' : 'primaryImage',
          imageSrc: leftImg,
          objectFit: 'cover',
          x: pad,
          y: topY,
          width: panelW,
          height: panelH,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          borderRadius: Math.max(r, 8),
          borderColor: isFade ? 'transparent' : theme.accent,
          borderWidth: isFade ? 0 : borderPx(2),
          overlayGradient: isFade ? 'fade-bottom-bg' : 'none',
          overlayColor: theme.background,
          overlayOpacity: isFade ? 0.92 : 0,
        });
        push({
          id: makeId('img2'),
          name: 'Lookbook Panel B',
          kind: 'image',
          bindingKey: variation.flipHorizontal ? 'primaryImage' : 'secondaryImage',
          imageSrc: rightImg,
          objectFit: 'cover',
          x: pad + panelW + gap,
          y: topY,
          width: panelW,
          height: panelH,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          borderRadius: Math.max(r, 8),
          borderColor: isFade ? 'transparent' : theme.accent,
          borderWidth: isFade ? 0 : borderPx(2),
          overlayGradient: isFade ? 'fade-bottom-bg' : 'none',
          overlayColor: theme.background,
          overlayOpacity: isFade ? 0.92 : 0,
        });

        const cardW = Math.round(W - pad * 2.4);
        const cardH = Math.round(256 * s);
        const cardX = Math.round((W - cardW) / 2);
        const cardY = topY + panelH - Math.round(118 * s);

        push({
          id: makeId('medallion'),
          name: 'Atelier Medallion',
          kind: 'shape',
          x: cardX,
          y: cardY,
          width: cardW,
          height: cardH,
          rotation: 0,
          opacity: isFade ? 0.9 : 1,
          visible: true,
          locked: false,
          backgroundColor: theme.surface,
          borderColor: isFade ? theme.textSecondary + '38' : theme.accent,
          borderWidth: borderPx(2),
          borderRadius: Math.max(r, 8),
          shadow: true,
        });

        addBadge(Math.round(W / 2 - 115 * s), cardY + Math.round(22 * s), Math.round(230 * s), Math.round(40 * s), theme.accent, theme.accentText);
        push({
          id: makeId('price'),
          name: 'Listing Price',
          kind: 'text',
          bindingKey: 'price',
          text: property.price,
          x: cardX + Math.round(28 * s),
          y: cardY + Math.round(74 * s),
          width: cardW - Math.round(56 * s),
          height: Math.round(68 * s),
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.displayFont,
          fontSize: Math.round(54 * s),
          fontWeight: fonts.displayWeight,
          color: theme.textPrimary,
          textAlign: 'center',
        });
        push({
          id: makeId('headline'),
          name: 'Property Headline',
          kind: 'text',
          bindingKey: 'headline',
          text: property.headline,
          x: cardX + Math.round(28 * s),
          y: cardY + Math.round(146 * s),
          width: cardW - Math.round(56 * s),
          height: Math.round(48 * s),
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.displayFont,
          fontSize: Math.round(31 * s),
          fontWeight: 500,
          color: theme.textPrimary,
          textAlign: 'center',
        });
        push({
          id: makeId('address'),
          name: 'Address',
          kind: 'text',
          bindingKey: 'address',
          text: property.address,
          x: cardX + Math.round(28 * s),
          y: cardY + Math.round(198 * s),
          width: cardW - Math.round(56 * s),
          height: Math.round(38 * s),
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.bodyFont,
          fontSize: Math.round(20 * s),
          color: theme.textSecondary,
          textAlign: 'center',
        });

        const footY = cardY + cardH + Math.round(26 * s);
        addSpecsBar(pad, footY, W - pad * 2, Math.round(56 * s), theme.textPrimary, theme.textSecondary + '38', 'center');
        addAgentStrip(pad, H - Math.round((isTall ? 156 : 108) * s), W - pad * 2, Math.round(74 * s), theme.textPrimary, theme.textSecondary);
      }
      break;
    }

    // 15. SKYLINE PANORAMA
    case 'skyline-panorama': {
      const heroRatio = isWide ? 0.56 : isTall ? 0.54 : 0.58;
      const heroH = Math.round(H * heroRatio);
      const heroY = variation.flipHorizontal ? H - heroH : 0;
      const dossierY = variation.flipHorizontal ? (isTall ? 116 : pad) : heroH + Math.round(28 * s);

      push({
        id: makeId('img'),
        name: 'Panorama Hero Photo',
        kind: 'image',
        bindingKey: 'primaryImage',
        imageSrc: property.primaryImage,
        objectFit: 'cover',
        x: 0,
        y: heroY,
        width: W,
        height: heroH,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        overlayGradient: isFade
          ? variation.flipHorizontal
            ? 'fade-top-bg'
            : 'fade-bottom-bg'
          : 'none',
        overlayColor: theme.background,
        overlayOpacity: isFade ? 1 : 0,
      });

      if (!isFade) {
        push({
          id: makeId('panorama-rule'),
          name: 'Horizon Rule',
          kind: 'divider',
          x: pad,
          y: variation.flipHorizontal ? heroY - Math.round(14 * s) : heroH + Math.round(8 * s),
          width: W - pad * 2,
          height: Math.max(8, borderPx(3)),
          rotation: 0,
          opacity: 0.95,
          visible: true,
          locked: false,
          backgroundColor: theme.accent,
          borderWidth: borderPx(3),
        });
      }

      const leftW = Math.round((W - pad * 2) * 0.56);
      const rightX = pad + leftW + Math.round(24 * s);
      const rightW = W - pad - rightX;

      addBadge(pad, dossierY, Math.round(210 * s), Math.round(40 * s), theme.accent, theme.accentText);
      push({
        id: makeId('price'),
        name: 'Listing Price',
        kind: 'text',
        bindingKey: 'price',
        text: property.price,
        x: rightX,
        y: dossierY - Math.round(6 * s),
        width: rightW,
        height: Math.round(68 * s),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fontFamily: fonts.displayFont,
        fontSize: Math.round((isWide ? 42 : 52) * s),
        fontWeight: fonts.displayWeight,
        color: theme.textPrimary,
        textAlign: 'right',
      });
      push({
        id: makeId('headline'),
        name: 'Property Headline',
        kind: 'text',
        bindingKey: 'headline',
        text: property.headline,
        x: pad,
        y: dossierY + Math.round(56 * s),
        width: leftW,
        height: Math.round(74 * s),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fontFamily: fonts.displayFont,
        fontSize: Math.round((isWide ? 28 : 36) * s),
        fontWeight: 500,
        lineHeight: 1.18,
        color: theme.textPrimary,
        textAlign: 'left',
      });
      push({
        id: makeId('address'),
        name: 'Address',
        kind: 'text',
        bindingKey: 'address',
        text: property.address,
        x: pad,
        y: dossierY + Math.round(134 * s),
        width: leftW,
        height: Math.round(42 * s),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fontFamily: fonts.bodyFont,
        fontSize: Math.round(20 * s),
        color: theme.textSecondary,
        textAlign: 'left',
      });

      addSpecsBar(
        rightX,
        dossierY + Math.round(74 * s),
        rightW,
        Math.round(56 * s),
        theme.textPrimary,
        theme.textSecondary + '38',
        'right'
      );

      if (!isWide) {
        addAgentStrip(
          pad,
          variation.flipHorizontal ? dossierY + Math.round(200 * s) : H - Math.round((isTall ? 156 : 104) * s),
          W - pad * 2,
          Math.round(72 * s),
          theme.textPrimary,
          theme.textSecondary
        );
      }
      break;
    }

    // 16. PRIVATE VAULT EDITION
    case 'vault-edition':
    default: {
      const outerPad = Math.round(isWide ? 24 : 36);
      const topOuterY = isTall ? 92 : outerPad;
      const frameH = H - (isTall ? 184 : outerPad * 2);

      push({
        id: makeId('vault-outer'),
        name: 'Vault Outer Frame',
        kind: 'shape',
        x: outerPad,
        y: topOuterY,
        width: W - outerPad * 2,
        height: frameH,
        rotation: 0,
        opacity: 0.95,
        visible: true,
        locked: false,
        backgroundColor: 'transparent',
        borderColor: theme.accent,
        borderWidth: borderPx(2),
        borderRadius: Math.min(r, 8),
      });
      push({
        id: makeId('vault-inner'),
        name: 'Vault Hairline Frame',
        kind: 'shape',
        x: outerPad + 12,
        y: topOuterY + 12,
        width: W - (outerPad + 12) * 2,
        height: frameH - 24,
        rotation: 0,
        opacity: 0.55,
        visible: true,
        locked: false,
        backgroundColor: 'transparent',
        borderColor: theme.textSecondary,
        borderWidth: 1,
        borderRadius: Math.min(r, 6),
      });

      const innerPad = outerPad + Math.round(34 * s);
      if (isWide) {
        const photoW = Math.round(W * 0.45);
        const photoX = variation.flipHorizontal ? W - innerPad - photoW : innerPad;
        const infoX = variation.flipHorizontal ? innerPad : innerPad + photoW + 32;
        const infoW = W - photoW - innerPad * 2 - 32;

        push({
          id: makeId('img'),
          name: 'Vault Residence Photo',
          kind: 'image',
          bindingKey: 'primaryImage',
          imageSrc: property.primaryImage,
          objectFit: 'cover',
          x: photoX,
          y: topOuterY + 28,
          width: photoW,
          height: frameH - 56,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          borderRadius: Math.min(r, 6),
          borderColor: isFade ? 'transparent' : theme.accent,
          borderWidth: isFade ? 0 : borderPx(2),
          overlayGradient: isFade
            ? variation.flipHorizontal
              ? 'fade-left-bg'
              : 'fade-right-bg'
            : 'none',
          overlayColor: theme.background,
          overlayOpacity: isFade ? 1 : 0,
        });

        addBadge(infoX, topOuterY + 34, 210, 38, theme.accent, theme.accentText);
        push({
          id: makeId('price'),
          name: 'Listing Price',
          kind: 'text',
          bindingKey: 'price',
          text: property.price,
          x: infoX,
          y: topOuterY + 90,
          width: infoW,
          height: 64,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.displayFont,
          fontSize: 48,
          fontWeight: fonts.displayWeight,
          color: theme.textPrimary,
          textAlign: 'left',
        });
        push({
          id: makeId('headline'),
          name: 'Property Headline',
          kind: 'text',
          bindingKey: 'headline',
          text: property.headline,
          x: infoX,
          y: topOuterY + 162,
          width: infoW,
          height: 68,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.displayFont,
          fontSize: 30,
          fontWeight: 500,
          color: theme.textPrimary,
          textAlign: 'left',
        });
        push({
          id: makeId('address'),
          name: 'Address',
          kind: 'text',
          bindingKey: 'address',
          text: property.address,
          x: infoX,
          y: topOuterY + 236,
          width: infoW,
          height: 40,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.bodyFont,
          fontSize: 19,
          color: theme.textSecondary,
          textAlign: 'left',
        });
        addSpecsBar(infoX, topOuterY + frameH - 156, infoW, 52, theme.textPrimary, theme.textSecondary + '38', 'left');
        addAgentStrip(infoX, topOuterY + frameH - 92, infoW, 66, theme.textPrimary, theme.textSecondary);
      } else {
        const headerY = topOuterY + Math.round(34 * s);
        addBadge(Math.round(W / 2 - 115 * s), headerY, Math.round(230 * s), Math.round(38 * s), theme.accent, theme.accentText);
        push({
          id: makeId('price'),
          name: 'Listing Price',
          kind: 'text',
          bindingKey: 'price',
          text: property.price,
          x: innerPad,
          y: headerY + Math.round(52 * s),
          width: W - innerPad * 2,
          height: Math.round(68 * s),
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.displayFont,
          fontSize: Math.round(54 * s),
          fontWeight: fonts.displayWeight,
          color: theme.textPrimary,
          textAlign: 'center',
        });
        push({
          id: makeId('vault-divider'),
          name: 'Vault Divider',
          kind: 'divider',
          x: Math.round(W / 2 - 90 * s),
          y: headerY + Math.round(126 * s),
          width: Math.round(180 * s),
          height: 12,
          rotation: 0,
          opacity: 0.9,
          visible: true,
          locked: false,
          backgroundColor: theme.accent,
          borderWidth: borderPx(2),
        });

        const photoTop = headerY + Math.round(154 * s);
        const footerSpace = Math.round((isTall ? 280 : 220) * s);
        const photoH = Math.max(210, topOuterY + frameH - photoTop - footerSpace);

        push({
          id: makeId('img'),
          name: 'Vault Residence Photo',
          kind: 'image',
          bindingKey: 'primaryImage',
          imageSrc: property.primaryImage,
          objectFit: 'cover',
          x: innerPad,
          y: photoTop,
          width: W - innerPad * 2,
          height: photoH,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          borderRadius: Math.min(r, 6),
          borderColor: isFade ? 'transparent' : theme.accent,
          borderWidth: isFade ? 0 : borderPx(2),
          overlayGradient: isFade ? 'fade-top-bg' : 'none',
          overlayColor: theme.background,
          overlayOpacity: isFade ? 0.92 : 0,
        });

        const footY = photoTop + photoH + Math.round(22 * s);
        push({
          id: makeId('headline'),
          name: 'Property Headline',
          kind: 'text',
          bindingKey: 'headline',
          text: property.headline,
          x: innerPad,
          y: footY,
          width: W - innerPad * 2,
          height: Math.round(48 * s),
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.displayFont,
          fontSize: Math.round(32 * s),
          fontWeight: 500,
          color: theme.textPrimary,
          textAlign: 'center',
        });
        push({
          id: makeId('address'),
          name: 'Address',
          kind: 'text',
          bindingKey: 'address',
          text: property.address,
          x: innerPad,
          y: footY + Math.round(52 * s),
          width: W - innerPad * 2,
          height: Math.round(36 * s),
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fontFamily: fonts.bodyFont,
          fontSize: Math.round(20 * s),
          color: theme.textSecondary,
          textAlign: 'center',
        });
        addSpecsBar(innerPad, footY + Math.round(98 * s), W - innerPad * 2, Math.round(52 * s), theme.textPrimary, theme.textSecondary + '38', 'center');
      }
      break;
    }
  }

  return elements;
}

/**
 * Proportionally auto-resizes arbitrary/user-customized elements when switching
 * between Instagram (1:1, 4:5, 9:16) and Facebook (1200x630, 1:1) platforms.
 */
export function reflowElementsProportionally(
  elements: CanvasElement[],
  from: PlatformPreset,
  to: PlatformPreset
): CanvasElement[] {
  const scaleX = to.width / from.width;
  const scaleY = to.height / from.height;
  const fontScale = Math.min(scaleX, scaleY) * 0.96 + Math.max(scaleX, scaleY) * 0.04;

  return elements.map((el) => {
    const newX = Math.round(el.x * scaleX);
    const newY = Math.round(el.y * scaleY);
    const newW = Math.max(40, Math.round(el.width * scaleX));
    const newH = Math.max(24, Math.round(el.height * scaleY));
    return {
      ...el,
      x: newX,
      y: newY,
      width: newW,
      height: newH,
      fontSize: el.fontSize ? Math.max(12, Math.round(el.fontSize * fontScale)) : undefined,
    };
  });
}

/**
 * Syncs bound property text/images into existing elements immediately as the user types.
 */
export function syncElementsWithProperty(
  elements: CanvasElement[],
  property: PropertyDetails
): CanvasElement[] {
  return elements.map((el) => {
    if (!el.bindingKey) return el;
    switch (el.bindingKey) {
      case 'status':
        return { ...el, text: property.status };
      case 'price':
        return { ...el, text: property.price };
      case 'headline':
        return { ...el, text: property.headline };
      case 'address':
        return { ...el, text: property.address };
      case 'openHouse':
        return { ...el, text: property.openHouse };
      case 'primaryImage':
        return { ...el, imageSrc: property.primaryImage };
      case 'secondaryImage':
        return { ...el, imageSrc: property.secondaryImage || property.primaryImage };
      case 'brokerageLogo':
        return { ...el, imageSrc: property.brokerageLogo };
      default:
        return el;
    }
  });
}

/**
 * Applies a newly chosen ColorTheme or FontPairing onto existing elements without resetting drag layout.
 */
export function applyStyleToElements(
  elements: CanvasElement[],
  theme?: ColorTheme,
  fonts?: FontPairing
): CanvasElement[] {
  return elements.map((el) => {
    let next = { ...el };
    if (theme) {
      if (el.kind === 'badge') {
        next.backgroundColor = theme.accent;
        next.color = theme.accentText;
      } else if (el.id.startsWith('ribbon-bg')) {
        next.backgroundColor = theme.accent;
      } else if (el.bindingKey === 'status' && el.kind === 'text') {
        next.color = theme.accentText;
      } else if (el.bindingKey === 'openHouse' && el.id.startsWith('openhouse')) {
        next.color = el.color === theme.textPrimary ? theme.textPrimary : theme.accentText;
      } else if (el.kind === 'shape' && el.backgroundColor !== 'transparent') {
        next.backgroundColor = theme.surface;
        if (el.borderColor) next.borderColor = theme.textSecondary + '30';
      } else if (el.kind === 'text') {
        const isOnDarkScrim = el.color === '#FFFFFF' || el.color === '#F8FAFC' || el.color === '#F1F5F9' || el.color === '#E2E8F0';
        if (!isOnDarkScrim) {
          next.color =
            el.bindingKey === 'address' ? theme.textSecondary : theme.textPrimary;
        }
      } else if (el.kind === 'specs') {
        const isWhite = el.color === '#FFFFFF';
        if (!isWhite) {
          next.color = theme.textPrimary;
          next.borderColor = theme.textSecondary + '38';
        }
      } else if (el.kind === 'agent-card') {
        const isWhite = el.color === '#FFFFFF';
        if (!isWhite) {
          next.color = theme.textPrimary;
          next.borderColor = theme.textSecondary;
          if (el.backgroundColor && el.backgroundColor !== 'transparent') {
            next.backgroundColor = theme.surface;
          }
        }
      } else if (el.kind === 'image' && el.overlayGradient && el.overlayGradient !== 'none') {
        next.overlayColor = el.overlayGradient.startsWith('fade-')
          ? theme.background
          : theme.scrimColor;
      }
    }

    if (fonts) {
      if (el.kind === 'text') {
        const isDisplay =
          el.bindingKey === 'price' ||
          el.bindingKey === 'headline' ||
          el.id.startsWith('status-title');
        next.fontFamily = isDisplay ? fonts.displayFont : fonts.bodyFont;
        if (isDisplay && el.bindingKey === 'price') {
          next.fontWeight = fonts.displayWeight;
        }
      } else if (el.kind === 'badge' || el.kind === 'specs' || el.kind === 'agent-card') {
        next.fontFamily = fonts.bodyFont;
      }
    }
    return next;
  });
}

export function pickRandomItem<T>(items: T[], exclude?: T): T {
  const pool = exclude ? items.filter((i) => i !== exclude) : items;
  return pool[Math.floor(Math.random() * pool.length)] || items[0];
}

export function pickRandomCatalogPreset(
  currentId?: string,
  fadeFilter: 'all' | FadeMode = 'all',
  archetypeFilter: string = 'all',
  paletteFilter: string = 'all'
): TemplateVariantPreset {
  return pickRandomVirtualPreset(currentId, fadeFilter, archetypeFilter, paletteFilter);
}

export function pickRandomDesignPreset(
  currentTemplateId: TemplateId,
  currentThemeId: string,
  currentFontId: string
) {
  const picked = pickRandomCatalogPreset(undefined, 'all');
  const template = picked.templateId !== currentTemplateId ? picked.templateId : picked.templateId;
  const theme = picked.theme.id !== currentThemeId ? picked.theme : pickRandomItem(COLOR_PALETTES, picked.theme);
  const fontPairing =
    picked.fontPairing.id !== currentFontId
      ? picked.fontPairing
      : pickRandomItem(FONT_PAIRINGS, picked.fontPairing);
  const variation: LayoutVariation = {
    flipHorizontal: picked.flipHorizontal,
    cornerRadius: picked.cornerRadius,
    fadeMode: picked.fadeMode,
    borderScale: picked.borderScale,
    scrimBoost: picked.scrimBoost,
    textAlignOverride: picked.textAlignOverride,
  };

  return { preset: picked, template, theme, fontPairing, variation };
}
