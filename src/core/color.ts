import type { IRColor } from './ir';

/**
 * Converts a hex color string (e.g., "#FF5500" or "#F50" or with alpha "#FF5500AA")
 * and an optional opacity (0..1) into an IRColor with r, g, b, a in the 0..1 range.
 */
export function hexToIRColor(hex: string | undefined, opacity: number = 1): IRColor {
  if (!hex || typeof hex !== 'string') {
    return { r: 0, g: 0, b: 0, a: opacity };
  }

  let clean = hex.trim().replace(/^#/, '');

  // Handle 3 or 4 character shorthand (e.g. "FFF" -> "FFFFFF")
  if (clean.length === 3 || clean.length === 4) {
    clean = clean
      .split('')
      .map(c => c + c)
      .join('');
  }

  if (clean.length < 6) {
    return { r: 0, g: 0, b: 0, a: opacity };
  }

  const r = parseInt(clean.substring(0, 2), 16) / 255;
  const g = parseInt(clean.substring(2, 4), 16) / 255;
  const b = parseInt(clean.substring(4, 6), 16) / 255;

  let a = opacity;
  if (clean.length >= 8) {
    const hexAlpha = parseInt(clean.substring(6, 8), 16) / 255;
    a = a * hexAlpha;
  }

  return {
    r: Number.isNaN(r) ? 0 : Math.max(0, Math.min(1, r)),
    g: Number.isNaN(g) ? 0 : Math.max(0, Math.min(1, g)),
    b: Number.isNaN(b) ? 0 : Math.max(0, Math.min(1, b)),
    a: Number.isNaN(a) ? 1 : Math.max(0, Math.min(1, a))
  };
}
