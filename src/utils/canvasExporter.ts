import {
  CanvasElement,
  PlatformPreset,
  PropertyDetails,
} from '../types/studio';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawImageFitted(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  fit: 'cover' | 'contain' = 'cover'
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = w / Math.max(1, h);

  if (fit === 'contain') {
    let drawW = w;
    let drawH = h;
    if (imgRatio > boxRatio) {
      drawH = w / imgRatio;
    } else {
      drawW = h * imgRatio;
    }
    const offsetX = x + (w - drawW) / 2;
    const offsetY = y + (h - drawH) / 2;
    ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
    return;
  }

  // Cover crop
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = (img.naturalHeight - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

function drawSpacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  align: 'left' | 'center' | 'right',
  letterSpacing: number
) {
  if (!letterSpacing || letterSpacing === 0) {
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
    return;
  }

  const chars = Array.from(text);
  const widths = chars.map((c) => ctx.measureText(c).width);
  const totalWidth =
    widths.reduce((acc, w) => acc + w, 0) + letterSpacing * Math.max(0, chars.length - 1);

  let cursorX = x;
  if (align === 'center') cursorX = x - totalWidth / 2;
  if (align === 'right') cursorX = x - totalWidth;

  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursorX, y);
    cursorX += widths[i] + letterSpacing;
  }
}

export async function renderDesignToCanvas(
  elements: CanvasElement[],
  platform: PlatformPreset,
  backgroundColor: string,
  property: PropertyDetails
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const canvas = document.createElement('canvas');
  canvas.width = platform.width;
  canvas.height = platform.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to initialize 2D export context.');

  // Background fill
  ctx.fillStyle = backgroundColor;
  ctx.fillRect(0, 0, platform.width, platform.height);

  // Preload all needed images
  const visibleElements = elements
    .filter((e) => e.visible)
    .slice()
    .sort((a, b) => a.zIndex - b.zIndex);

  const imageMap = new Map<string, HTMLImageElement>();
  const srcsToLoad = new Set<string>();
  for (const el of visibleElements) {
    if (el.imageSrc) srcsToLoad.add(el.imageSrc);
    if (el.kind === 'agent-card' && property.agentHeadshot) {
      srcsToLoad.add(property.agentHeadshot);
    }
  }

  await Promise.all(
    Array.from(srcsToLoad).map(async (src) => {
      const loaded = await loadImage(src);
      if (loaded) imageMap.set(src, loaded);
    })
  );

  for (const el of visibleElements) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, el.opacity));

    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;
    if (el.rotation) {
      ctx.translate(cx, cy);
      ctx.rotate((el.rotation * Math.PI) / 180);
      ctx.translate(-cx, -cy);
    }

    if (el.shadow) {
      ctx.shadowColor = 'rgba(15, 23, 42, 0.22)';
      ctx.shadowBlur = 32;
      ctx.shadowOffsetY = 12;
    }

    const r = el.borderRadius || 0;

    // IMAGE / LOGO
    if (el.kind === 'image' || el.kind === 'logo') {
      ctx.save();
      drawRoundedRectPath(ctx, el.x, el.y, el.width, el.height, r);
      ctx.clip();

      const img = el.imageSrc ? imageMap.get(el.imageSrc) : undefined;
      if (img) {
        drawImageFitted(ctx, img, el.x, el.y, el.width, el.height, el.objectFit || 'cover');
      } else {
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(el.x, el.y, el.width, el.height);
      }

      // Scrim & edge-fade overlay
      if (el.overlayGradient && el.overlayGradient !== 'none') {
        const op = el.overlayOpacity ?? 0.55;
        const baseColor = el.overlayColor || '#0F172A';
        const hex = baseColor.replace('#', '');
        const cr = parseInt(hex.substring(0, 2), 16) || 15;
        const cg = parseInt(hex.substring(2, 4), 16) || 23;
        const cb = parseInt(hex.substring(4, 6), 16) || 42;

        if (el.overlayGradient === 'full' && op > 0) {
          ctx.fillStyle = baseColor;
          ctx.globalAlpha = op * el.opacity;
          ctx.fillRect(el.x, el.y, el.width, el.height);
        } else if (el.overlayGradient.startsWith('fade-')) {
          let grad: CanvasGradient;
          if (el.overlayGradient === 'fade-bottom-bg') {
            grad = ctx.createLinearGradient(0, el.y + el.height, 0, el.y + el.height * 0.44);
          } else if (el.overlayGradient === 'fade-top-bg') {
            grad = ctx.createLinearGradient(0, el.y, 0, el.y + el.height * 0.56);
          } else if (el.overlayGradient === 'fade-left-bg') {
            grad = ctx.createLinearGradient(el.x, 0, el.x + el.width * 0.54, 0);
          } else {
            grad = ctx.createLinearGradient(el.x + el.width, 0, el.x + el.width * 0.46, 0);
          }
          grad.addColorStop(0, `rgba(${cr},${cg},${cb},1)`);
          grad.addColorStop(0.18, `rgba(${cr},${cg},${cb},0.88)`);
          grad.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
          ctx.fillStyle = grad;
          ctx.fillRect(el.x, el.y, el.width, el.height);
        } else if (op > 0) {
          let grad: CanvasGradient;
          if (el.overlayGradient === 'bottom') {
            grad = ctx.createLinearGradient(0, el.y + el.height * 0.15, 0, el.y + el.height);
            grad.addColorStop(0, `rgba(${cr},${cg},${cb},0)`);
            grad.addColorStop(0.5, `rgba(${cr},${cg},${cb},${op * 0.48})`);
            grad.addColorStop(1, `rgba(${cr},${cg},${cb},${Math.min(0.92, op * 1.25)})`);
          } else if (el.overlayGradient === 'top') {
            grad = ctx.createLinearGradient(0, el.y, 0, el.y + el.height * 0.7);
            grad.addColorStop(0, `rgba(${cr},${cg},${cb},${Math.min(0.9, op)})`);
            grad.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
          } else if (el.overlayGradient === 'left') {
            grad = ctx.createLinearGradient(el.x, 0, el.x + el.width * 0.72, 0);
            grad.addColorStop(0, `rgba(${cr},${cg},${cb},${Math.min(0.9, op)})`);
            grad.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
          } else {
            grad = ctx.createLinearGradient(el.x + el.width, 0, el.x + el.width * 0.28, 0);
            grad.addColorStop(0, `rgba(${cr},${cg},${cb},${Math.min(0.9, op)})`);
            grad.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
          }
          ctx.fillStyle = grad;
          ctx.fillRect(el.x, el.y, el.width, el.height);
        }
      }
      ctx.restore();

      if (el.borderWidth && el.borderWidth > 0 && el.borderColor) {
        ctx.strokeStyle = el.borderColor;
        ctx.lineWidth = el.borderWidth;
        drawRoundedRectPath(ctx, el.x, el.y, el.width, el.height, r);
        ctx.stroke();
      }
    }

    // SHAPE
    else if (el.kind === 'shape') {
      if (el.backgroundColor && el.backgroundColor !== 'transparent') {
        ctx.fillStyle = el.backgroundColor;
        drawRoundedRectPath(ctx, el.x, el.y, el.width, el.height, r);
        ctx.fill();
      }
      ctx.shadowColor = 'transparent';
      if (el.borderWidth && el.borderWidth > 0 && el.borderColor) {
        ctx.strokeStyle = el.borderColor;
        ctx.lineWidth = el.borderWidth;
        drawRoundedRectPath(ctx, el.x, el.y, el.width, el.height, r);
        ctx.stroke();
      }
    }

    // DIVIDER
    else if (el.kind === 'divider') {
      ctx.fillStyle = el.backgroundColor || el.color || '#CBD5E1';
      ctx.fillRect(el.x, el.y + el.height / 2 - 1, el.width, Math.max(2, el.borderWidth || 2));
    }

    // BADGE
    else if (el.kind === 'badge') {
      if (el.backgroundColor && el.backgroundColor !== 'transparent') {
        ctx.fillStyle = el.backgroundColor;
        drawRoundedRectPath(ctx, el.x, el.y, el.width, el.height, r);
        ctx.fill();
      }
      ctx.shadowColor = 'transparent';
      if (el.borderWidth && el.borderWidth > 0 && el.borderColor) {
        ctx.strokeStyle = el.borderColor;
        ctx.lineWidth = el.borderWidth;
        drawRoundedRectPath(ctx, el.x, el.y, el.width, el.height, r);
        ctx.stroke();
      }
      const fSize = el.fontSize || 18;
      ctx.font = `${el.fontWeight || 700} ${fSize}px "${el.fontFamily || 'DM Sans'}", sans-serif`;
      ctx.fillStyle = el.color || '#FFFFFF';
      ctx.textBaseline = 'middle';
      const label =
        el.textTransform === 'uppercase'
          ? (el.text || '').toUpperCase()
          : el.text || '';
      const align = el.textAlign || 'center';
      const textX =
        align === 'center'
          ? el.x + el.width / 2
          : align === 'right'
            ? el.x + el.width - 14
            : el.x + 14;
      drawSpacedText(ctx, label, textX, el.y + el.height / 2 + 1, align, el.letterSpacing || 2);
    }

    // TEXT
    else if (el.kind === 'text') {
      const fSize = el.fontSize || 32;
      const fWeight = el.fontWeight || 500;
      const fStyle = el.fontStyle || 'normal';
      const lHeight = (el.lineHeight || 1.2) * fSize;
      ctx.font = `${fStyle} ${fWeight} ${fSize}px "${el.fontFamily || 'Playfair Display'}", serif`;
      ctx.fillStyle = el.color || '#0F172A';
      ctx.textBaseline = 'top';

      const content =
        el.textTransform === 'uppercase'
          ? (el.text || '').toUpperCase()
          : el.text || '';
      const lines = wrapTextLines(ctx, content, el.width);
      const align = el.textAlign || 'left';
      const textX =
        align === 'center'
          ? el.x + el.width / 2
          : align === 'right'
            ? el.x + el.width
            : el.x;

      lines.forEach((line, idx) => {
        const lineY = el.y + idx * lHeight;
        if (lineY + fSize * 0.7 <= el.y + el.height + 16) {
          drawSpacedText(ctx, line, textX, lineY, align, el.letterSpacing || 0);
        }
      });
    }

    // SPECS BAR (Beds / Baths / SqFt)
    else if (el.kind === 'specs') {
      if (el.backgroundColor && el.backgroundColor !== 'transparent') {
        ctx.fillStyle = el.backgroundColor;
        drawRoundedRectPath(ctx, el.x, el.y, el.width, el.height, r);
        ctx.fill();
      }
      ctx.shadowColor = 'transparent';
      // Top hairline divider
      ctx.fillStyle = el.borderColor || 'rgba(148,163,184,0.35)';
      ctx.fillRect(el.x, el.y, el.width, 1.5);

      const fSize = el.fontSize || 22;
      const specsText = `${property.beds} Beds   ·   ${property.baths} Baths   ·   ${property.sqft} Sq Ft`;
      ctx.font = `600 ${fSize}px "${el.fontFamily || 'DM Sans'}", sans-serif`;
      ctx.fillStyle = el.color || '#0F172A';
      ctx.textBaseline = 'middle';
      const align = el.textAlign || 'left';
      const textX =
        align === 'center'
          ? el.x + el.width / 2
          : align === 'right'
            ? el.x + el.width
            : el.x;
      ctx.textAlign = align;
      ctx.fillText(specsText, textX, el.y + el.height / 2 + 4);
    }

    // AGENT CARD
    else if (el.kind === 'agent-card') {
      if (el.backgroundColor && el.backgroundColor !== 'transparent') {
        ctx.fillStyle = el.backgroundColor;
        drawRoundedRectPath(ctx, el.x, el.y, el.width, el.height, r);
        ctx.fill();
      }
      ctx.shadowColor = 'transparent';
      const padX = el.paddingX || 0;
      const avatarSize = Math.min(el.height - 10, 62);
      const avatarX = el.x + padX;
      const avatarY = el.y + (el.height - avatarSize) / 2;

      const headshot = property.agentHeadshot
        ? imageMap.get(property.agentHeadshot)
        : undefined;
      if (headshot) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(
          avatarX + avatarSize / 2,
          avatarY + avatarSize / 2,
          avatarSize / 2,
          0,
          Math.PI * 2
        );
        ctx.closePath();
        ctx.clip();
        drawImageFitted(ctx, headshot, avatarX, avatarY, avatarSize, avatarSize, 'cover');
        ctx.restore();
      }

      const textStartX = headshot ? avatarX + avatarSize + 16 : avatarX;
      const nameSize = el.fontSize || 20;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = `600 ${nameSize}px "${el.fontFamily || 'DM Sans'}", sans-serif`;
      ctx.fillStyle = el.color || '#0F172A';
      ctx.fillText(
        `${property.agentName}  ·  ${property.brokerage}`,
        textStartX,
        el.y + el.height * 0.36
      );

      ctx.font = `400 ${Math.round(nameSize * 0.85)}px "${el.fontFamily || 'DM Sans'}", sans-serif`;
      ctx.fillStyle = el.borderColor || el.color || '#64748B';
      ctx.globalAlpha = 0.86 * el.opacity;
      ctx.fillText(property.contact, textStartX, el.y + el.height * 0.68);
    }

    ctx.restore();
  }

  return canvas;
}

export async function exportDesignAsBlob(
  elements: CanvasElement[],
  platform: PlatformPreset,
  backgroundColor: string,
  property: PropertyDetails,
  format: 'png' | 'jpeg' = 'png'
): Promise<Blob> {
  const canvas = await renderDesignToCanvas(elements, platform, backgroundColor, property);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to encode exported image.'));
      },
      format === 'jpeg' ? 'image/jpeg' : 'image/png',
      0.95
    );
  });
}

export function generateSocialCaption(
  property: PropertyDetails,
  targetPlatform: 'Instagram' | 'Facebook'
): string {
  const headlineLine = `${property.status.toUpperCase()} — ${property.headline}`;
  const priceLine = `Offered at ${property.price} | ${property.address}`;
  const specsLine = `${property.beds} Beds · ${property.baths} Baths · ${property.sqft} Sq Ft`;
  const showingLine = property.openHouse ? `Viewing: ${property.openHouse}` : '';
  const contactLine = `Presented by ${property.agentName}, ${property.brokerage} (${property.contact})`;

  if (targetPlatform === 'Instagram') {
    return [
      headlineLine,
      priceLine,
      specsLine,
      showingLine,
      '',
      contactLine,
      '',
      '#LuxuryRealEstate #JustListed #DreamHome #ArchitecturalDigest #RealEstateDesign #PropertyShowcase #OpenHouse #HomeForSale',
    ]
      .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
      .join('\n');
  }

  return [
    `${headlineLine}`,
    `${priceLine}`,
    '',
    `Residence Highlights: ${specsLine}.`,
    showingLine ? `${showingLine}.` : '',
    '',
    `Message directly or contact ${property.agentName} at ${property.contact} for a private tour or full property dossier.`,
  ]
    .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
    .join('\n');
}
