import type { Request, Response } from 'express';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function hashSeed(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

const PALETTES: Record<string, { skyTop: string; skyBot: string; back: string; mid: string; fore: string; accent: string }> = {
  north: { skyTop: '#0B3C5D', skyBot: '#4FC3F7', back: '#1B5E20', mid: '#2E7D32', fore: '#133C17', accent: '#F9A825' },
  central: { skyTop: '#0B3C5D', skyBot: '#81D4FA', back: '#1A5276', mid: '#2E7D32', fore: '#1B5E20', accent: '#F9A825' },
  south: { skyTop: '#0277BD', skyBot: '#B3E5FC', back: '#0B3C5D', mid: '#0277BD', fore: '#1B5E20', accent: '#F9A825' },
  west: { skyTop: '#1B5E20', skyBot: '#C8E6C9', back: '#37474F', mid: '#2E7D32', fore: '#0B3C5D', accent: '#F9A825' },
  place: { skyTop: '#0B3C5D', skyBot: '#E1F2FB', back: '#1B5E20', mid: '#2E7D32', fore: '#0B3C5D', accent: '#F9A825' },
  food: { skyTop: '#1B5E20', skyBot: '#E8F5E9', back: '#2E7D32', mid: '#0B3C5D', fore: '#F9A825', accent: '#FFFFFF' },
  hotel: { skyTop: '#0B3C5D', skyBot: '#B3E5FC', back: '#1B5E20', mid: '#2E7D32', fore: '#0B3C5D', accent: '#F9A825' },
};

export function handleArtworkRequest(req: Request, res: Response): void {
  const themeKey = String(req.params.theme || 'north').toLowerCase();
  const slug = String(req.params.slug || 'pakistan');
  const rawLabel = typeof req.query.label === 'string' ? req.query.label : slug.replace(/-/g, ' ');
  const label = escapeXml(rawLabel.slice(0, 48));
  const palette = PALETTES[themeKey] ?? PALETTES.north;
  const seed = hashSeed(`${themeKey}:${slug}`);

  const sunX = 160 + (seed % 480);
  const sunY = 110 + (seed % 70);
  const peak1 = 180 + (seed % 90);
  const peak2 = 140 + ((seed >> 3) % 100);
  const peak3 = 200 + ((seed >> 5) % 80);

  let motif = '';

  if (themeKey === 'food') {
    motif = `
      <circle cx="400" cy="245" r="118" fill="#0B3C5D" opacity="0.18" />
      <circle cx="400" cy="235" r="108" fill="#FFFFFF" stroke="${palette.mid}" stroke-width="6" />
      <circle cx="400" cy="235" r="82" fill="#E8F5E9" />
      <circle cx="378" cy="222" r="24" fill="${palette.accent}" opacity="0.9" />
      <circle cx="422" cy="228" r="20" fill="${palette.mid}" opacity="0.85" />
      <circle cx="400" cy="258" r="22" fill="#D84315" opacity="0.85" />
      <path d="M 335 235 Q 400 285 465 235" fill="none" stroke="${palette.skyTop}" stroke-width="3" opacity="0.4" />
    `;
  } else if (themeKey === 'hotel') {
    motif = `
      <rect x="210" y="190" width="380" height="175" rx="8" fill="#FFFFFF" opacity="0.92" />
      <path d="M 190 190 L 400 125 L 610 190 Z" fill="${palette.fore}" />
      <rect x="245" y="220" width="44" height="52" rx="4" fill="${palette.skyBot}" />
      <rect x="315" y="220" width="44" height="52" rx="4" fill="${palette.skyBot}" />
      <rect x="441" y="220" width="44" height="52" rx="4" fill="${palette.skyBot}" />
      <rect x="511" y="220" width="44" height="52" rx="4" fill="${palette.skyBot}" />
      <path d="M 374 365 L 374 285 Q 400 250 426 285 L 426 365 Z" fill="${palette.mid}" />
      <rect x="0" y="365" width="800" height="85" fill="${palette.mid}" opacity="0.9" />
    `;
  } else if (themeKey === 'central' || slug.includes('mosque') || slug.includes('shrine') || slug.includes('stupa')) {
    motif = `
      <path d="M 0 365 Q 200 325 400 350 T 800 335 L 800 450 L 0 450 Z" fill="${palette.back}" opacity="0.55" />
      <rect x="260" y="235" width="280" height="130" fill="#FFFFFF" opacity="0.92" />
      <path d="M 335 235 Q 400 135 465 235 Z" fill="${palette.fore}" />
      <path d="M 275 235 Q 305 180 335 235 Z" fill="${palette.mid}" />
      <path d="M 465 235 Q 495 180 525 235 Z" fill="${palette.mid}" />
      <rect x="230" y="160" width="18" height="205" fill="#FFFFFF" opacity="0.9" />
      <rect x="552" y="160" width="18" height="205" fill="#FFFFFF" opacity="0.9" />
      <path d="M 372 365 L 372 285 Q 400 255 428 285 L 428 365 Z" fill="${palette.skyTop}" />
      <rect x="0" y="365" width="800" height="85" fill="${palette.fore}" />
    `;
  } else if (themeKey === 'south' || slug.includes('gwadar') || slug.includes('karachi')) {
    motif = `
      <path d="M 0 305 Q 190 255 370 295 T 800 275 L 800 450 L 0 450 Z" fill="${palette.back}" opacity="0.7" />
      <path d="M 0 340 Q 200 315 420 340 T 800 325 L 800 450 L 0 450 Z" fill="${palette.skyTop}" />
      <path d="M 0 370 Q 150 355 300 370 T 600 370 T 800 370" fill="none" stroke="#E1F2FB" stroke-width="4" opacity="0.6" />
      <path d="M 0 398 Q 180 383 360 398 T 720 398 T 800 398" fill="none" stroke="#E1F2FB" stroke-width="3" opacity="0.45" />
    `;
  } else {
    motif = `
      <polygon points="0,380 140,${peak1} 285,355 430,${peak2} 590,340 715,${peak3} 800,320 800,450 0,450" fill="${palette.back}" />
      <polygon points="140,${peak1} 175,${peak1 + 45} 108,${peak1 + 45}" fill="#FFFFFF" opacity="0.78" />
      <polygon points="430,${peak2} 472,${peak2 + 52} 390,${peak2 + 52}" fill="#FFFFFF" opacity="0.82" />
      <polygon points="0,410 190,295 360,390 540,285 730,375 800,345 800,450 0,450" fill="${palette.mid}" opacity="0.88" />
      <path d="M 0 395 Q 240 365 480 400 T 800 385 L 800 450 L 0 450 Z" fill="${palette.fore}" />
    `;
  }

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="800" height="450" role="img" aria-label="${label}">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${palette.skyTop}" />
      <stop offset="100%" stop-color="${palette.skyBot}" />
    </linearGradient>
    <linearGradient id="scrim" x1="0" y1="0" x2="0" y2="1">
      <stop offset="55%" stop-color="#0B3C5D" stop-opacity="0" />
      <stop offset="100%" stop-color="#0B3C5D" stop-opacity="0.78" />
    </linearGradient>
  </defs>
  <rect width="800" height="450" fill="url(#sky)" />
  <circle cx="${sunX}" cy="${sunY}" r="36" fill="${palette.accent}" opacity="0.85" />
  <circle cx="${sunX}" cy="${sunY}" r="56" fill="${palette.accent}" opacity="0.2" />
  ${motif}
  <rect width="800" height="450" fill="url(#scrim)" />
  <text x="36" y="408" fill="#FFFFFF" font-family="Outfit, Plus Jakarta Sans, sans-serif" font-size="24" font-weight="600">${label}</text>
</svg>`;

  res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.send(svg);
}
