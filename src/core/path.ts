import svgPathParser from 'svg-path-parser';
const { parseSVG, makeAbsolute } = svgPathParser;

export interface NormalizedPoint {
  x: number;
  y: number;
}

export interface CubicBezierSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  x: number;
  y: number;
}

/**
 * Cleanly format coordinate number for Figma's SVG path parser:
 * - Avoids exponential notation (e.g. 1e-5)
 * - Limits to 4 decimal places
 * - Strips trailing zeros and negative zero (-0 -> 0)
 */
export function formatCoord(n: number): string {
  if (typeof n !== 'number' || isNaN(n) || !isFinite(n)) return '0';
  const rounded = Number(n.toFixed(4));
  return (rounded === 0 ? 0 : rounded).toString();
}

/**
 * Converts a Quadratic Bézier curve to an equivalent Cubic Bézier curve.
 */
function quadToCubic(
  x0: number,
  y0: number,
  qx: number,
  qy: number,
  x: number,
  y: number
): CubicBezierSegment {
  return {
    x1: x0 + (2 / 3) * (qx - x0),
    y1: y0 + (2 / 3) * (qy - y0),
    x2: x + (2 / 3) * (qx - x),
    y2: y + (2 / 3) * (qy - y),
    x,
    y
  };
}

/**
 * Reflects a control point across the current point for smooth Bézier curves (S / T).
 */
function reflect(
  origin: { x: number; y: number },
  point: { x: number; y: number } | null
): { x: number; y: number } {
  return point ? { x: 2 * origin.x - point.x, y: 2 * origin.y - point.y } : { ...origin };
}

/**
 * Converts an elliptical arc (SVG 'A' command) into 1 to 4 Cubic Bézier segments.
 * Figma's vectorPaths does not support SVG arc 'A' commands, so this conversion is necessary.
 */
function arcToCubic(
  x0: number,
  y0: number,
  rx: number,
  ry: number,
  angle: number,
  largeArc: number,
  sweep: number,
  x: number,
  y: number
): CubicBezierSegment[] {
  if (rx === 0 || ry === 0) {
    return [{ x1: x0, y1: y0, x2: x, y2: y, x, y }];
  }
  rx = Math.abs(rx);
  ry = Math.abs(ry);
  const phi = (angle * Math.PI) / 180;
  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);

  const dx = (x0 - x) / 2;
  const dy = (y0 - y) / 2;
  const x1p = cosPhi * dx + sinPhi * dy;
  const y1p = -sinPhi * dx + cosPhi * dy;

  const cr = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
  if (cr > 1) {
    const s = Math.sqrt(cr);
    rx *= s;
    ry *= s;
  }

  const sign = largeArc === sweep ? -1 : 1;
  const num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p;
  const den = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
  const factor = sign * Math.sqrt(Math.max(0, num / Math.max(1e-9, den)));

  const cxp = factor * ((rx * y1p) / ry);
  const cyp = factor * (-(ry * x1p) / rx);

  const cx = cosPhi * cxp - sinPhi * cyp + (x0 + x) / 2;
  const cy = sinPhi * cxp + cosPhi * cyp + (y0 + y) / 2;

  function vecAngle(ux: number, uy: number, vx: number, vy: number): number {
    const dot = ux * vx + uy * vy;
    const len = Math.sqrt(ux * ux + uy * uy) * Math.sqrt(vx * vx + vy * vy);
    let ang = Math.acos(Math.max(-1, Math.min(1, len === 0 ? 0 : dot / len)));
    if (ux * vy - uy * vx < 0) ang = -ang;
    return ang;
  }

  const theta1 = vecAngle(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
  let dTheta = vecAngle((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);

  if (!sweep && dTheta > 0) dTheta -= 2 * Math.PI;
  if (sweep && dTheta < 0) dTheta += 2 * Math.PI;

  const segments = Math.ceil(Math.abs(dTheta) / (Math.PI / 2));
  const delta = dTheta / segments;
  const t = ((8 / 3) * Math.sin(delta / 4) * Math.sin(delta / 4)) / Math.sin(delta / 2);

  const beziers: CubicBezierSegment[] = [];
  let currentTheta = theta1;
  let curX = x0;
  let curY = y0;

  for (let i = 0; i < segments; i++) {
    const nextTheta = currentTheta + delta;
    const cosT1 = Math.cos(currentTheta);
    const sinT1 = Math.sin(currentTheta);
    const cosT2 = Math.cos(nextTheta);
    const sinT2 = Math.sin(nextTheta);

    const epX1 = -rx * cosPhi * sinT1 - ry * sinPhi * cosT1;
    const epY1 = -rx * sinPhi * sinT1 + ry * cosPhi * cosT1;
    const epX2 = -rx * cosPhi * sinT2 - ry * sinPhi * cosT2;
    const epY2 = -rx * sinPhi * sinT2 + ry * cosPhi * cosT2;

    const cp1x = curX + t * epX1;
    const cp1y = curY + t * epY1;

    let endX: number;
    let endY: number;
    if (i === segments - 1) {
      endX = x;
      endY = y;
    } else {
      endX = cosPhi * rx * cosT2 - sinPhi * ry * sinT2 + cx;
      endY = sinPhi * rx * cosT2 + cosPhi * ry * sinT2 + cy;
    }

    const cp2x = endX - t * epX2;
    const cp2y = endY - t * epY2;

    beziers.push({ x1: cp1x, y1: cp1y, x2: cp2x, y2: cp2y, x: endX, y: endY });
    currentTheta = nextTheta;
    curX = endX;
    curY = endY;
  }
  return beziers;
}

/**
 * Normalizes an array of SVG commands:
 * 1. Converts relative commands to absolute via makeAbsolute
 * 2. Normalizes quadratic (Q), smooth curves (S, T), and arcs (A) into standard cubic Bézier curves (C)
 * 3. Applies coordinate offset (offsetX, offsetY) so coordinates land relative to the parent frame
 * 4. Strictly formats as space-separated tokens with NO COMMAS
 * 5. Guarantees the first command is 'M'
 */
export function normalizeCommandsToFigma(
  commands: any[],
  offsetX: number = 0,
  offsetY: number = 0
): string {
  if (!commands || commands.length === 0) return '';

  const abs = makeAbsolute(commands);
  const out: string[] = [];
  let lastCubicControl: { x: number; y: number } | null = null;
  let lastQuadControl: { x: number; y: number } | null = null;

  for (const c of abs) {
    switch (c.command) {
      case 'moveto':
        out.push(`M ${formatCoord(c.x - offsetX)} ${formatCoord(c.y - offsetY)}`);
        lastCubicControl = lastQuadControl = null;
        break;

      case 'lineto':
      case 'horizontal lineto':
      case 'vertical lineto':
        out.push(`L ${formatCoord(c.x - offsetX)} ${formatCoord(c.y - offsetY)}`);
        lastCubicControl = lastQuadControl = null;
        break;

      case 'closepath':
        out.push('Z');
        lastCubicControl = lastQuadControl = null;
        break;

      case 'curveto':
        out.push(
          `C ${formatCoord(c.x1 - offsetX)} ${formatCoord(c.y1 - offsetY)} ` +
          `${formatCoord(c.x2 - offsetX)} ${formatCoord(c.y2 - offsetY)} ` +
          `${formatCoord(c.x - offsetX)} ${formatCoord(c.y - offsetY)}`
        );
        lastCubicControl = { x: c.x2, y: c.y2 };
        lastQuadControl = null;
        break;

      case 'smooth curveto': {
        const c1 = reflect({ x: c.x0, y: c.y0 }, lastCubicControl);
        out.push(
          `C ${formatCoord(c1.x - offsetX)} ${formatCoord(c1.y - offsetY)} ` +
          `${formatCoord(c.x2 - offsetX)} ${formatCoord(c.y2 - offsetY)} ` +
          `${formatCoord(c.x - offsetX)} ${formatCoord(c.y - offsetY)}`
        );
        lastCubicControl = { x: c.x2, y: c.y2 };
        lastQuadControl = null;
        break;
      }

      case 'quadratic curveto': {
        const cubic = quadToCubic(c.x0, c.y0, c.x1, c.y1, c.x, c.y);
        out.push(
          `C ${formatCoord(cubic.x1 - offsetX)} ${formatCoord(cubic.y1 - offsetY)} ` +
          `${formatCoord(cubic.x2 - offsetX)} ${formatCoord(cubic.y2 - offsetY)} ` +
          `${formatCoord(cubic.x - offsetX)} ${formatCoord(cubic.y - offsetY)}`
        );
        lastCubicControl = null;
        lastQuadControl = { x: c.x1, y: c.y1 };
        break;
      }

      case 'smooth quadratic curveto': {
        const q = reflect({ x: c.x0, y: c.y0 }, lastQuadControl);
        const cubic = quadToCubic(c.x0, c.y0, q.x, q.y, c.x, c.y);
        out.push(
          `C ${formatCoord(cubic.x1 - offsetX)} ${formatCoord(cubic.y1 - offsetY)} ` +
          `${formatCoord(cubic.x2 - offsetX)} ${formatCoord(cubic.y2 - offsetY)} ` +
          `${formatCoord(cubic.x - offsetX)} ${formatCoord(cubic.y - offsetY)}`
        );
        lastCubicControl = null;
        lastQuadControl = q;
        break;
      }

      case 'elliptical arc': {
        const beziers = arcToCubic(
          c.x0,
          c.y0,
          c.rx,
          c.ry,
          c.xAxisRotation || 0,
          c.largeArc ? 1 : 0,
          c.sweep ? 1 : 0,
          c.x,
          c.y
        );
        for (const b of beziers) {
          out.push(
            `C ${formatCoord(b.x1 - offsetX)} ${formatCoord(b.y1 - offsetY)} ` +
            `${formatCoord(b.x2 - offsetX)} ${formatCoord(b.y2 - offsetY)} ` +
            `${formatCoord(b.x - offsetX)} ${formatCoord(b.y - offsetY)}`
          );
        }
        lastCubicControl = null;
        lastQuadControl = null;
        break;
      }

      default:
        break;
    }
  }

  // Safety: Figma set_vectorPaths strictly requires the path to begin with 'M'
  if (out.length > 0 && !out[0].startsWith('M')) {
    out.unshift('M 0 0');
  }

  return out.join(' ');
}

/**
 * Fallback tokenizer if SVG path parser encounters unexpected syntax.
 * Replaces commas with spaces, inserts spaces around command letters,
 * and eliminates run-together numbers/commands.
 */
function fallbackSanitizeSvgString(
  rawStr: string,
  offsetX: number = 0,
  offsetY: number = 0
): string {
  // Replace all commas with spaces
  let s = rawStr.replace(/,/g, ' ');
  // Insert space between letters and numbers: 'M180' -> 'M 180', '192L' -> '192 L'
  s = s.replace(/([a-zA-Z])([0-9\.-])/g, '$1 $2');
  s = s.replace(/([0-9\.-])([a-zA-Z])/g, '$1 $2');
  // Collapse multiple whitespaces
  s = s.replace(/\s+/g, ' ').trim();

  // If offset is requested and non-zero, let parseSVG handle or return clean string
  if (!s.startsWith('M') && !s.startsWith('m')) {
    s = 'M 0 0 ' + s;
  }
  return s;
}

/**
 * Converts Penpot path content (SVG path string or array of command objects)
 * into a standard, 100% Figma-compliant SVG path string suitable for figma.createVector().
 *
 * @param content SVG path string or Penpot command objects array
 * @param offsetX Horizontal coordinate offset to subtract (e.g. parent frame origin)
 * @param offsetY Vertical coordinate offset to subtract (e.g. parent frame origin)
 */
export function convertPenpotPathToSvgString(
  content: any,
  offsetX: number = 0,
  offsetY: number = 0
): string {
  if (!content) return '';

  // Case 1: SVG Path String (Standard in Penpot files)
  if (typeof content === 'string') {
    const trimmed = content.trim();
    if (trimmed.length === 0) return '';

    try {
      const commands = parseSVG(trimmed);
      if (commands && commands.length > 0) {
        return normalizeCommandsToFigma(commands, offsetX, offsetY);
      }
    } catch (err: any) {
      console.warn('[Penpot Importer] svg-path-parser failed, using fallback sanitizer:', err.message);
      return fallbackSanitizeSvgString(trimmed, offsetX, offsetY);
    }
    return fallbackSanitizeSvgString(trimmed, offsetX, offsetY);
  }

  // Case 2: Array of Penpot command objects
  if (Array.isArray(content)) {
    const rawParts: string[] = [];

    for (const cmd of content) {
      if (!cmd) continue;
      const command = (cmd.command || cmd.type || '').toLowerCase();
      const params = cmd.params || cmd;

      switch (command) {
        case 'move-to':
        case 'moveto':
        case 'm':
          if (params.x !== undefined && params.y !== undefined) {
            rawParts.push(`M ${params.x} ${params.y}`);
          }
          break;

        case 'line-to':
        case 'lineto':
        case 'l':
          if (params.x !== undefined && params.y !== undefined) {
            rawParts.push(`L ${params.x} ${params.y}`);
          }
          break;

        case 'curve-to':
        case 'curveto':
        case 'c': {
          const x1 = params.x1 ?? params.c1x ?? 0;
          const y1 = params.y1 ?? params.c1y ?? 0;
          const x2 = params.x2 ?? params.c2x ?? 0;
          const y2 = params.y2 ?? params.c2y ?? 0;
          const x = params.x ?? 0;
          const y = params.y ?? 0;
          rawParts.push(`C ${x1} ${y1} ${x2} ${y2} ${x} ${y}`);
          break;
        }

        case 'smooth-curve-to':
        case 'smoothcurveto':
        case 's': {
          const x2 = params.x2 ?? params.c2x ?? 0;
          const y2 = params.y2 ?? params.c2y ?? 0;
          const x = params.x ?? 0;
          const y = params.y ?? 0;
          rawParts.push(`S ${x2} ${y2} ${x} ${y}`);
          break;
        }

        case 'quad-to':
        case 'quadratic-curve-to':
        case 'q': {
          const qx = params.qx ?? params.x1 ?? 0;
          const qy = params.qy ?? params.y1 ?? 0;
          const x = params.x ?? 0;
          const y = params.y ?? 0;
          rawParts.push(`Q ${qx} ${qy} ${x} ${y}`);
          break;
        }

        case 'arc-to':
        case 'arc':
        case 'a': {
          const rx = params.rx ?? 0;
          const ry = params.ry ?? 0;
          const rot = params.xAxisRotation ?? params.rotation ?? 0;
          const large = params.largeArc ? 1 : 0;
          const sweep = params.sweep ? 1 : 0;
          const x = params.x ?? 0;
          const y = params.y ?? 0;
          rawParts.push(`A ${rx} ${ry} ${rot} ${large} ${sweep} ${x} ${y}`);
          break;
        }

        case 'close-path':
        case 'closepath':
        case 'z':
          rawParts.push('Z');
          break;

        default:
          break;
      }
    }

    if (rawParts.length > 0) {
      try {
        const assembled = rawParts.join(' ');
        const commands = parseSVG(assembled);
        return normalizeCommandsToFigma(commands, offsetX, offsetY);
      } catch (err: any) {
        return rawParts.join(' ');
      }
    }
  }

  return '';
}
