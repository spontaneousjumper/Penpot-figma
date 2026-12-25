import type { PenpotParsedFile, ParsedPage, PenpotShapeRaw } from '../../ui-src/types';
import type {
  IRDocument,
  IRPageNode,
  IRNode,
  IRFrameNode,
  IRRectangleNode,
  IREllipseNode,
  IRTextNode,
  IRPathNode,
  IRBooleanNode,
  IRRawSvgNode,
  IRGroupNode,
  IRFill,
  IRStroke,
  IRCornerRadius,
  IREffect,
  IRGradientStop,
  IRInteraction
} from './ir';
import { hexToIRColor } from './color';
import { convertPenpotPathToSvgString } from './path';

export function parsePenpotToIR(parsedFile: PenpotParsedFile): IRDocument {
  const pages: IRPageNode[] = parsedFile.pages.map(page => parsePageToIR(page));

  return {
    name: parsedFile.name,
    pages,
    mediaAssets: parsedFile.mediaAssets,
    designSystem: parsedFile.designSystem
      ? {
          tokenSets: parsedFile.designSystem.tokenSets,
          themes: parsedFile.designSystem.themes,
          activeThemes: parsedFile.designSystem.activeThemes,
          typographies: parsedFile.designSystem.typographies
        }
      : undefined
  };
}

function parseAppliedTokens(value: unknown): Record<string, string> | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;

  const entries = Object.entries(value as Record<string, unknown>)
    .filter((entry): entry is [string, string] => typeof entry[1] === 'string' && entry[1].length > 0);

  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

function parsePageToIR(page: ParsedPage): IRPageNode {
  const { shapes, rootShapes } = page;
  const children: IRNode[] = [];

  let topLevelIds = rootShapes.length > 0
    ? rootShapes
    : Object.keys(shapes).filter(id => {
        const s = shapes[id];
        return !s.parentId || s.parentId === '00000000-0000-0000-0000-000000000000';
      });

  for (const shapeId of topLevelIds) {
    const rawShape = shapes[shapeId];
    if (!rawShape) continue;

    const parsedNode = parseShapeToIR(rawShape, shapes, 0, 0);
    if (parsedNode) {
      children.push(parsedNode);
    }
  }

  return {
    id: page.id,
    name: page.name,
    index: page.index,
    children,
    flows: (page.flows || []).map(flow => ({
      id: flow.id,
      name: flow.name,
      startingFrame: flow.startingFrame
    }))
  };
}

function parseShapeToIR(
  raw: PenpotShapeRaw,
  shapesMap: Record<string, PenpotShapeRaw>,
  parentOriginX: number,
  parentOriginY: number
): IRNode | null {
  const localX = (raw.x ?? (raw.type === 'path' ? 0 : raw.selrect?.x ?? 0)) - parentOriginX;
  const localY = (raw.y ?? (raw.type === 'path' ? 0 : raw.selrect?.y ?? 0)) - parentOriginY;
  const width = Math.max(0.01, raw.width ?? raw.selrect?.width ?? 100);
  const height = Math.max(0.01, raw.height ?? raw.selrect?.height ?? 100);

  const effects = parseEffects(raw);
  const interactions = parseInteractions(raw.interactions);

  const layoutPositioning: 'AUTO' | 'ABSOLUTE' = raw.layoutItemAbsolute === true ? 'ABSOLUTE' : 'AUTO';
  const layoutAlign: 'INHERIT' | 'STRETCH' = raw.layoutItemAlignSelf === 'stretch' ? 'STRETCH' : 'INHERIT';
  const layoutGrow: number = (
    raw.layoutItemHSizing === 'fill' ||
    raw.layoutItemVSizing === 'fill' ||
    (typeof raw.layoutItemGrow === 'number' && raw.layoutItemGrow > 0)
  ) ? 1 : 0;

  const baseProps = {
    id: raw.id,
    name: raw.name || 'Layer',
    x: localX,
    y: localY,
    width,
    height,
    rotation: raw.rotation || 0,
    opacity: raw.opacity !== undefined ? raw.opacity : 1,
    visible: raw.hidden !== true,
    locked: raw.locked === true,
    effects,
    interactions,
    appliedTokens: parseAppliedTokens(raw.appliedTokens),
    layoutPositioning,
    layoutAlign,
    layoutGrow
  };

  const fills = parseFills(raw.fills);
  const strokes = parseStrokes(raw.strokes, raw.type);
  const cornerRadius = parseCornerRadius(raw);

  const type = raw.type || 'rect';

  switch (type) {
    case 'frame':
    case 'component':
    case 'instance': {
      const childNodes: IRNode[] = [];
      const childIds = Array.isArray(raw.shapes) ? raw.shapes : [];

      const currentFrameAbsX = raw.x ?? 0;
      const currentFrameAbsY = raw.y ?? 0;

      for (const childId of childIds) {
        const childRaw = shapesMap[childId];
        if (childRaw) {
          const childNode = parseShapeToIR(childRaw, shapesMap, currentFrameAbsX, currentFrameAbsY);
          if (childNode) {
            childNodes.push(childNode);
          }
        }
      }

      const flexProps = parseFlexLayout(raw);

      const frameNode: IRFrameNode = {
        ...baseProps,
        type: 'frame',
        fills,
        strokes,
        cornerRadius,
        children: childNodes,
        clipsContent: raw.hideFillOnExport !== true,
        ...flexProps
      };
      return frameNode;
    }

    case 'rect': {
      const rectNode: IRRectangleNode = {
        ...baseProps,
        type: 'rectangle',
        fills,
        strokes,
        cornerRadius
      };
      return rectNode;
    }

    case 'circle': {
      const circleNode: IREllipseNode = {
        ...baseProps,
        type: 'ellipse',
        fills,
        strokes
      };
      return circleNode;
    }

    case 'text': {
      const textMeta = extractTextMetadata(raw);
      const textFills = fills.length > 0 ? fills : textMeta.fills;

      const textNode: IRTextNode = {
        ...baseProps,
        type: 'text',
        characters: textMeta.characters,
        fontFamily: textMeta.fontFamily,
        fontSize: textMeta.fontSize,
        fontWeight: textMeta.fontWeight,
        fontStyle: textMeta.fontStyle,
        textAlignHorizontal: textMeta.textAlignHorizontal,
        textAlignVertical: textMeta.textAlignVertical,
        textAutoResize: textMeta.textAutoResize,
        fills: textFills,
        strokes,
        lineHeight: textMeta.lineHeight,
        letterSpacing: textMeta.letterSpacing
      };
      return textNode;
    }

    case 'path': {
      // In Penpot, paths with null x/y have coordinates baked in page-absolute space in raw.content.
      // Offset them by (parentOriginX, parentOriginY) so they land precisely in the frame's coordinate space.
      const hasExplicitPosition = raw.x !== null && raw.x !== undefined;
      const offsetX = hasExplicitPosition ? 0 : parentOriginX;
      const offsetY = hasExplicitPosition ? 0 : parentOriginY;
      const pathData = convertPenpotPathToSvgString(raw.content, offsetX, offsetY);
      const windingRule = raw.svgAttrs?.fillRule === 'evenodd' ? 'evenodd' : 'nonzero';

      const pathNode: IRPathNode = {
        ...baseProps,
        x: hasExplicitPosition ? baseProps.x : 0,
        y: hasExplicitPosition ? baseProps.y : 0,
        // Since Penpot path content coordinates already bake in any shape rotation, reset rotation to 0 to avoid double-rotation
        rotation: hasExplicitPosition ? baseProps.rotation : 0,
        type: 'path',
        pathData,
        windingRule,
        fills,
        strokes
      };
      return pathNode;
    }

    case 'bool': {
      const childNodes: IRNode[] = [];
      const childIds = Array.isArray(raw.shapes) ? raw.shapes : [];

      for (const childId of childIds) {
        const childRaw = shapesMap[childId];
        if (childRaw) {
          const childNode = parseShapeToIR(childRaw, shapesMap, parentOriginX, parentOriginY);
          if (childNode) {
            childNodes.push(childNode);
          }
        }
      }

      const boolType = (raw.boolType as any) || 'union';

      const boolNode: IRBooleanNode = {
        ...baseProps,
        type: 'bool',
        boolType,
        children: childNodes,
        fills,
        strokes
      };
      return boolNode;
    }

    case 'svg-raw': {
      const svgNode: IRRawSvgNode = {
        ...baseProps,
        type: 'svg-raw',
        svgContent: typeof raw.content === 'string' ? raw.content : ''
      };
      return svgNode;
    }

    case 'group': {
      const childNodes: IRNode[] = [];
      const childIds = Array.isArray(raw.shapes) ? raw.shapes : [];

      for (const childId of childIds) {
        const childRaw = shapesMap[childId];
        if (childRaw) {
          const childNode = parseShapeToIR(childRaw, shapesMap, parentOriginX, parentOriginY);
          if (childNode) {
            childNodes.push(childNode);
          }
        }
      }

      const groupNode: IRGroupNode = {
        ...baseProps,
        type: 'group',
        children: childNodes
      };
      return groupNode;
    }

    default: {
      const rectFallback: IRRectangleNode = {
        ...baseProps,
        type: 'rectangle',
        name: `[${type}] ${raw.name}`,
        fills,
        strokes,
        cornerRadius
      };
      return rectFallback;
    }
  }
}

function parseFills(rawFills?: any[]): IRFill[] {
  if (!Array.isArray(rawFills) || rawFills.length === 0) {
    return [];
  }

  const fills: IRFill[] = [];
  for (const f of rawFills) {
    if (!f) continue;

    // 1. Gradients (linear / radial)
    if (f.fillColorGradient) {
      const g = f.fillColorGradient;
      const stops: IRGradientStop[] = Array.isArray(g.stops)
        ? g.stops.map((s: any) => ({
            position: Math.max(0, Math.min(1, s.offset ?? 0)),
            color: hexToIRColor(s.color || '#000000', (s.opacity ?? 1) * (f.fillOpacity ?? 1))
          }))
        : [];

      if (g.type === 'radial') {
        fills.push({
          type: 'gradient-radial',
          startX: g.startX ?? 0.5,
          startY: g.startY ?? 0.5,
          endX: g.endX ?? 1,
          endY: g.endY ?? 1,
          stops,
          opacity: f.fillOpacity ?? 1,
          visible: f.hidden !== true
        });
      } else {
        // default to linear
        fills.push({
          type: 'gradient-linear',
          startX: g.startX ?? 0,
          startY: g.startY ?? 0.5,
          endX: g.endX ?? 1,
          endY: g.endY ?? 0.5,
          stops,
          opacity: f.fillOpacity ?? 1,
          visible: f.hidden !== true
        });
      }
    }
    // 2. Image Fill
    else if (f.fillImage) {
      const img = f.fillImage;
      const imageId = img.id || img.mediaId || img.name;
      fills.push({
        type: 'image',
        imageId,
        dataUri: img.dataUri,
        scaleMode: 'FILL',
        opacity: f.fillOpacity ?? 1,
        visible: f.hidden !== true
      });
    }
    // 3. Solid Fill
    else if (f.fillColor) {
      fills.push({
        type: 'solid',
        color: hexToIRColor(f.fillColor, f.fillOpacity ?? 1),
        visible: f.hidden !== true,
        opacity: f.fillOpacity ?? 1
      });
    }
  }
  return fills;
}

function parseEffects(raw: any): IREffect[] {
  const effects: IREffect[] = [];

  // 1. Shadows (raw.shadow)
  if (Array.isArray(raw.shadow)) {
    for (const sh of raw.shadow) {
      if (!sh) continue;
      const isInner = sh.style === 'inner-shadow' || sh.style === 'inner';
      const colorVal = typeof sh.color === 'object' && sh.color ? sh.color.color : (typeof sh.color === 'string' ? sh.color : '#000000');
      const opacityVal = typeof sh.color === 'object' && sh.color ? (sh.color.opacity ?? 1) : 1;
      const color = hexToIRColor(colorVal, opacityVal);

      if (isInner) {
        effects.push({
          type: 'INNER_SHADOW',
          color,
          offset: { x: sh.offsetX ?? 0, y: sh.offsetY ?? 0 },
          radius: Math.max(0, sh.blur ?? 0),
          spread: sh.spread ?? 0,
          visible: sh.hidden !== true
        });
      } else {
        effects.push({
          type: 'DROP_SHADOW',
          color,
          offset: { x: sh.offsetX ?? 0, y: sh.offsetY ?? 0 },
          radius: Math.max(0, sh.blur ?? 0),
          spread: sh.spread ?? 0,
          visible: sh.hidden !== true
        });
      }
    }
  }

  // 2. Blurs (raw.blur)
  if (raw.blur) {
    const b = raw.blur;
    const isBackground = b.type === 'background-blur';
    const radius = typeof b === 'number' ? b : (b.value ?? b.radius ?? 0);
    const visible = b.hidden !== true;

    if (radius > 0) {
      if (isBackground) {
        effects.push({
          type: 'BACKGROUND_BLUR',
          radius,
          visible
        });
      } else {
        effects.push({
          type: 'LAYER_BLUR',
          radius,
          visible
        });
      }
    }
  }

  return effects;
}

function parseStrokes(rawStrokes?: any[], shapeType?: string): IRStroke[] {
  if (!Array.isArray(rawStrokes) || rawStrokes.length === 0) {
    return [];
  }

  const strokes: IRStroke[] = [];
  for (const s of rawStrokes) {
    if (!s || !s.strokeColor) continue;

    let alignment: 'CENTER' | 'INSIDE' | 'OUTSIDE';
    if (s.strokeAlignment === 'inner') {
      alignment = 'INSIDE';
    } else if (s.strokeAlignment === 'outer') {
      alignment = 'OUTSIDE';
    } else if (s.strokeAlignment === 'center') {
      alignment = 'CENTER';
    } else {
      // Default behavior: For rectangles and frames, default to INSIDE to prevent border expansion drift.
      // For paths and vectors, default to CENTER (Figma open paths require CENTER).
      alignment = shapeType === 'path' ? 'CENTER' : 'INSIDE';
    }

    let style: 'solid' | 'dashed' | 'dotted' = 'solid';
    if (s.strokeStyle === 'dashed') style = 'dashed';
    else if (s.strokeStyle === 'dotted') style = 'dotted';

    strokes.push({
      color: hexToIRColor(s.strokeColor, s.strokeOpacity ?? 1),
      width: typeof s.strokeWidth === 'number' ? s.strokeWidth : 1,
      alignment,
      style
    });
  }
  return strokes;
}

function parseCornerRadius(raw: PenpotShapeRaw): IRCornerRadius {
  return {
    topLeft: raw.r1 || 0,
    topRight: raw.r2 || 0,
    bottomRight: raw.r3 || 0,
    bottomLeft: raw.r4 || 0
  };
}

export function parseLineHeightToPx(val: any, fontSize: number): number | undefined {
  if (val === undefined || val === null || val === 'normal') return undefined;
  if (typeof val === 'number') {
    if (val <= 3 && val > 0) return val * fontSize; // multiplier like 1.4 or 1.5
    return val; // absolute px like 24
  }
  if (typeof val === 'string') {
    const clean = val.trim().toLowerCase();
    if (clean.endsWith('%')) {
      const pct = parseFloat(clean);
      return Number.isNaN(pct) ? undefined : (pct / 100) * fontSize;
    }
    if (clean.endsWith('px')) {
      const px = parseFloat(clean);
      return Number.isNaN(px) ? undefined : px;
    }
    const num = parseFloat(clean);
    if (!Number.isNaN(num)) {
      return num <= 3 && num > 0 ? num * fontSize : num;
    }
  }
  return undefined;
}

function extractTextMetadata(raw: PenpotShapeRaw): {
  characters: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: string;
  fontStyle: 'normal' | 'italic';
  textAlignHorizontal: 'LEFT' | 'CENTER' | 'RIGHT' | 'JUSTIFIED';
  textAlignVertical: 'TOP' | 'CENTER' | 'BOTTOM';
  textAutoResize: 'WIDTH_AND_HEIGHT' | 'HEIGHT' | 'NONE';
  fills: IRFill[];
  lineHeight?: number;
  letterSpacing?: number;
  textCase?: 'ORIGINAL' | 'UPPER' | 'LOWER' | 'TITLE' | 'SMALL_CAPS' | 'SMALL_CAPS_FORCED';
  textDecoration?: 'NONE' | 'UNDERLINE' | 'STRIKETHROUGH';
} {
  let characters = typeof raw.characters === 'string' ? raw.characters : '';
  let fontFamily = raw.fontFamily || '';
  let fontSize = raw.fontSize ? parseDimension(raw.fontSize) : 14;
  let fontWeight = raw.fontWeight ? String(raw.fontWeight) : '400';
  let fontStyle: 'normal' | 'italic' = raw.fontStyle === 'italic' ? 'italic' : 'normal';
  let textAlignHorizontal: 'LEFT' | 'CENTER' | 'RIGHT' | 'JUSTIFIED' = 'LEFT';
  let textAlignVertical: 'TOP' | 'CENTER' | 'BOTTOM' = 'TOP';
  let fills: IRFill[] = [];
  let lineHeight: number | undefined = parseLineHeightToPx(raw.lineHeight, fontSize);
  let letterSpacing: number | undefined = raw.letterSpacing ? parseDimension(raw.letterSpacing) : undefined;
  const textCase = parsePenpotTextCase(raw.textTransform);
  const textDecoration = parsePenpotTextDecoration(raw.textDecoration);

  // Horizontal align
  const hAlign = (raw.textAlign || raw.align || '').toLowerCase();
  if (hAlign === 'center') textAlignHorizontal = 'CENTER';
  else if (hAlign === 'right') textAlignHorizontal = 'RIGHT';
  else if (hAlign === 'justify') textAlignHorizontal = 'JUSTIFIED';

  // Vertical align
  const vAlign = (raw.verticalAlign || '').toLowerCase();
  if (vAlign === 'center') textAlignVertical = 'CENTER';
  else if (vAlign === 'bottom') textAlignVertical = 'BOTTOM';

  // Traverse content tree if characters or styles are missing
  if (raw.content && raw.content.children) {
    const paragraphs: string[] = [];
    traverseContentTree(raw.content.children, {
      onTextNode: (node: any) => {
        if (!fontFamily && node.fontFamily) fontFamily = node.fontFamily;
        if (fontSize === 14 && node.fontSize) fontSize = parseDimension(node.fontSize);
        if (fontWeight === '400' && node.fontWeight) fontWeight = String(node.fontWeight);
        if (node.fontStyle === 'italic') fontStyle = 'italic';
        if (fills.length === 0 && node.fills) fills = parseFills(node.fills);
        if (!lineHeight && node.lineHeight) lineHeight = parseLineHeightToPx(node.lineHeight, fontSize);
        if (!letterSpacing && node.letterSpacing) letterSpacing = parseDimension(node.letterSpacing);
      },
      onParagraph: (paraText: string) => {
        paragraphs.push(paraText);
      }
    });

    if (!characters && paragraphs.length > 0) {
      characters = paragraphs.join('\n');
    }
  }

  if (!fontFamily) fontFamily = 'Inter';

  // Auto resize and box sizing logic
  let textAutoResize: 'WIDTH_AND_HEIGHT' | 'HEIGHT' | 'NONE' = 'WIDTH_AND_HEIGHT';
  const hasSubstantialHeight = raw.height && raw.height > fontSize * 1.4;
  const isVerticallyCentered = textAlignVertical === 'CENTER' || textAlignVertical === 'BOTTOM';

  if (raw.growType === 'fixed') {
    textAutoResize = 'NONE';
  } else if (raw.growType === 'auto-height') {
    textAutoResize = 'HEIGHT';
  } else if (raw.growType === 'auto-width') {
    // If Penpot specified auto-width, but the box has explicit height with vertical centering (common in buttons/cards),
    // preserve the height so textAlignVertical does not collapse!
    if (hasSubstantialHeight && isVerticallyCentered) {
      textAutoResize = 'NONE';
    } else {
      textAutoResize = 'WIDTH_AND_HEIGHT';
    }
  } else {
    // Default fallback
    if (hasSubstantialHeight && isVerticallyCentered) {
      textAutoResize = 'NONE';
    } else if (raw.width && raw.width > 0 && raw.height && raw.height > 0) {
      textAutoResize = 'HEIGHT';
    }
  }

  return {
    characters,
    fontFamily,
    fontSize,
    fontWeight,
    fontStyle,
    textAlignHorizontal,
    textAlignVertical,
    textAutoResize,
    fills,
    lineHeight,
    letterSpacing,
    textCase,
    textDecoration
  };
}

function parsePenpotTextCase(value: unknown):
  | 'ORIGINAL' | 'UPPER' | 'LOWER' | 'TITLE' | 'SMALL_CAPS' | 'SMALL_CAPS_FORCED'
  | undefined {
  if (typeof value !== 'string') return undefined;
  switch (value.toLowerCase()) {
    case 'uppercase': return 'UPPER';
    case 'lowercase': return 'LOWER';
    case 'capitalize': return 'TITLE';
    case 'small-caps': return 'SMALL_CAPS';
    case 'small-caps-forced': return 'SMALL_CAPS_FORCED';
    case 'none':
    case 'original': return 'ORIGINAL';
    default: return undefined;
  }
}

function parsePenpotTextDecoration(value: unknown):
  | 'NONE' | 'UNDERLINE' | 'STRIKETHROUGH'
  | undefined {
  if (typeof value !== 'string') return undefined;
  switch (value.toLowerCase().replace(/[-_ ]/g, '')) {
    case 'none': return 'NONE';
    case 'underline': return 'UNDERLINE';
    case 'line-through':
    case 'linethrough':
    case 'strikethrough': return 'STRIKETHROUGH';
    default: return undefined;
  }
}

function traverseContentTree(
  children: any[],
  callbacks: { onTextNode: (node: any) => void; onParagraph: (paraText: string) => void }
): void {
  for (const item of children) {
    if (!item) continue;
    if (item.type === 'paragraph') {
      const paraTextPieces: string[] = [];
      if (Array.isArray(item.children)) {
        for (const child of item.children) {
          if (child && child.text !== undefined) {
            paraTextPieces.push(String(child.text));
            callbacks.onTextNode(child);
          }
        }
      }
      callbacks.onParagraph(paraTextPieces.join(''));
    } else if (item.children && Array.isArray(item.children)) {
      traverseContentTree(item.children, callbacks);
    }
  }
}

function parseDimension(val: any): number {
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const parsed = parseFloat(val.replace(/[^0-9.-]/g, ''));
    if (!Number.isNaN(parsed)) return parsed;
  }
  return 14;
}

function parseFlexLayout(raw: any): {
  layout?: 'none' | 'flex' | 'grid';
  layoutMode?: 'NONE' | 'HORIZONTAL' | 'VERTICAL';
  layoutWrap?: 'NO_WRAP' | 'WRAP';
  primaryAxisAlignItems?: 'MIN' | 'CENTER' | 'MAX' | 'SPACE_BETWEEN';
  counterAxisAlignItems?: 'MIN' | 'CENTER' | 'MAX' | 'BASELINE';
  itemSpacing?: number;
  counterAxisSpacing?: number;
  paddingTop?: number;
  paddingRight?: number;
  paddingBottom?: number;
  paddingLeft?: number;
  primaryAxisSizingMode?: 'FIXED' | 'AUTO';
  counterAxisSizingMode?: 'FIXED' | 'AUTO';
} {
  if (raw.layout !== 'flex') {
    return {
      layout: 'none',
      layoutMode: 'NONE'
    };
  }

  const isRow = !raw.layoutFlexDir || raw.layoutFlexDir.startsWith('row');
  const layoutMode: 'HORIZONTAL' | 'VERTICAL' = isRow ? 'HORIZONTAL' : 'VERTICAL';
  const layoutWrap: 'NO_WRAP' | 'WRAP' = raw.layoutWrapType === 'wrap' ? 'WRAP' : 'NO_WRAP';

  let primaryAxisAlignItems: 'MIN' | 'CENTER' | 'MAX' | 'SPACE_BETWEEN' = 'MIN';
  const jc = (raw.layoutJustifyContent || '').toLowerCase();
  if (jc === 'center') primaryAxisAlignItems = 'CENTER';
  else if (jc === 'end' || jc === 'flex-end') primaryAxisAlignItems = 'MAX';
  else if (jc === 'space-between' || jc === 'space-around' || jc === 'space-evenly') primaryAxisAlignItems = 'SPACE_BETWEEN';

  let counterAxisAlignItems: 'MIN' | 'CENTER' | 'MAX' | 'BASELINE' = 'MIN';
  const ai = (raw.layoutAlignItems || '').toLowerCase();
  if (ai === 'center') counterAxisAlignItems = 'CENTER';
  else if (ai === 'end' || ai === 'flex-end') counterAxisAlignItems = 'MAX';
  else if (ai === 'baseline') counterAxisAlignItems = 'BASELINE';

  const rowGap = typeof raw.layoutGap?.rowGap === 'number' ? raw.layoutGap.rowGap : (typeof raw.rowGap === 'number' ? raw.rowGap : 0);
  const colGap = typeof raw.layoutGap?.columnGap === 'number' ? raw.layoutGap.columnGap : (typeof raw.columnGap === 'number' ? raw.columnGap : 0);

  const itemSpacing = isRow ? (colGap || rowGap || 0) : (rowGap || colGap || 0);
  const counterAxisSpacing = isRow ? (rowGap || 0) : (colGap || 0);

  const p = raw.layoutPadding || {};
  const paddingTop = typeof p.p1 === 'number' ? p.p1 : (typeof raw.p1 === 'number' ? raw.p1 : 0);
  const paddingRight = typeof p.p2 === 'number' ? p.p2 : (typeof raw.p2 === 'number' ? raw.p2 : 0);
  const paddingBottom = typeof p.p3 === 'number' ? p.p3 : (typeof raw.p3 === 'number' ? raw.p3 : 0);
  const paddingLeft = typeof p.p4 === 'number' ? p.p4 : (typeof raw.p4 === 'number' ? raw.p4 : 0);

  let primaryAxisSizingMode: 'FIXED' | 'AUTO' = 'FIXED';
  let counterAxisSizingMode: 'FIXED' | 'AUTO' = 'FIXED';

  if (isRow) {
    if (raw.layoutItemHSizing === 'auto') primaryAxisSizingMode = 'AUTO';
    if (raw.layoutItemVSizing === 'auto') counterAxisSizingMode = 'AUTO';
  } else {
    if (raw.layoutItemVSizing === 'auto') primaryAxisSizingMode = 'AUTO';
    if (raw.layoutItemHSizing === 'auto') counterAxisSizingMode = 'AUTO';
  }

  return {
    layout: 'flex',
    layoutMode,
    layoutWrap,
    primaryAxisAlignItems,
    counterAxisAlignItems,
    itemSpacing: Math.round(itemSpacing * 100) / 100,
    counterAxisSpacing: Math.round(counterAxisSpacing * 100) / 100,
    paddingTop: Math.round(paddingTop * 100) / 100,
    paddingRight: Math.round(paddingRight * 100) / 100,
    paddingBottom: Math.round(paddingBottom * 100) / 100,
    paddingLeft: Math.round(paddingLeft * 100) / 100,
    primaryAxisSizingMode,
    counterAxisSizingMode
  };
}

function parseInteractions(rawInteractions?: any[]): IRInteraction[] {
  if (!Array.isArray(rawInteractions) || rawInteractions.length === 0) return [];

  const result: IRInteraction[] = [];
  for (const it of rawInteractions) {
    if (!it || typeof it !== 'object') continue;

    const eventType = String(it.eventType ?? it.trigger?.type ?? '').toLowerCase();
    let trigger: IRInteraction['trigger'] = 'ON_CLICK';
    if (['hover', 'mouse-enter', 'on_hover'].includes(eventType)) trigger = 'ON_HOVER';
    else if (['mouse-press', 'press', 'on_press'].includes(eventType)) trigger = 'ON_PRESS';
    else if (['drag', 'on_drag'].includes(eventType)) trigger = 'ON_DRAG';
    else if (['after-delay', 'delay', 'after_timeout'].includes(eventType)) trigger = 'AFTER_TIMEOUT';

    const actionName = String(it.actionType ?? it.action?.type ?? '').toLowerCase();
    let actionType: IRInteraction['actionType'] = 'NAVIGATE';
    if (['open-overlay', 'toggle-overlay', 'overlay'].includes(actionName)) actionType = 'OVERLAY';
    else if (['back', 'close-overlay', 'prev-artboard', 'close'].includes(actionName)) actionType = 'BACK';
    else if (['url', 'open-url'].includes(actionName)) actionType = 'URL';

    const destinationId =
      (typeof it.destination === 'string' && it.destination) ||
      (typeof it.destinationId === 'string' && it.destinationId) ||
      (typeof it.action?.destinationId === 'string' && it.action.destinationId) ||
      undefined;
    const url =
      (typeof it.url === 'string' && it.url) ||
      (typeof it.action?.url === 'string' && it.action.url) ||
      undefined;

    const rawAnimation = it.animation ?? it.transition;
    let transition: IRInteraction['transition'];
    if (rawAnimation && typeof rawAnimation === 'object') {
      const rawType = String(rawAnimation.animationType ?? rawAnimation.type ?? '').toLowerCase();
      const directionValue = String(rawAnimation.direction ?? '').toUpperCase();
      const direction = ['LEFT', 'RIGHT', 'TOP', 'BOTTOM'].includes(directionValue)
        ? directionValue as NonNullable<IRInteraction['transition']>['direction']
        : undefined;
      const transitionTypes: Record<string, NonNullable<IRInteraction['transition']>['type']> = {
        dissolve: 'DISSOLVE',
        smart: 'SMART_ANIMATE',
        'smart-animate': 'SMART_ANIMATE',
        smart_animate: 'SMART_ANIMATE',
        push: 'PUSH',
        'move-in': 'MOVE_IN',
        'move-out': 'MOVE_OUT',
        'slide-in': 'SLIDE_IN',
        'slide-out': 'SLIDE_OUT'
      };
      const type = transitionTypes[rawType];
      if (type) {
        const durationValue = Number(rawAnimation.duration ?? 300);
        const duration = Number.isFinite(durationValue)
          ? (durationValue > 10 ? durationValue / 1000 : durationValue)
          : 0.3;
        const rawEasing = String(rawAnimation.easing ?? 'ease-in-out').toLowerCase();
        const easingMap: Record<string, NonNullable<IRInteraction['transition']>['easing']> = {
          linear: 'LINEAR',
          ease: 'EASE_IN_AND_OUT',
          'ease-in-out': 'EASE_IN_AND_OUT',
          'ease-in': 'EASE_IN',
          'ease-out': 'EASE_OUT',
          'ease-in-back': 'EASE_IN_BACK',
          'ease-out-back': 'EASE_OUT_BACK',
          'ease-in-out-back': 'EASE_IN_AND_OUT_BACK'
        };
        transition = {
          type,
          duration,
          easing: easingMap[rawEasing] || 'EASE_IN_AND_OUT',
          direction,
          matchLayers: ['PUSH', 'MOVE_IN', 'MOVE_OUT', 'SLIDE_IN', 'SLIDE_OUT'].includes(type)
        };
      }
    }

    const rawDelay = Number(it.delay ?? it.timeout);
    // Figma's AFTER_TIMEOUT trigger uses milliseconds.
    const timeout = Number.isFinite(rawDelay) && rawDelay > 0 ? rawDelay : undefined;

    const rawOverlayPosition = String(it.overlayPosType ?? 'center').toLowerCase().replace(/_/g, '-');
    const overlayPositionMap: Record<string, NonNullable<IRInteraction['overlay']>['position']> = {
      center: 'CENTER',
      'top-left': 'TOP_LEFT',
      'top-center': 'TOP_CENTER',
      'top-right': 'TOP_RIGHT',
      'bottom-left': 'BOTTOM_LEFT',
      'bottom-center': 'BOTTOM_CENTER',
      'bottom-right': 'BOTTOM_RIGHT',
      manual: 'MANUAL'
    };

    result.push({
      trigger,
      timeout,
      actionType,
      destinationId,
      url,
      preserveScroll: it.preserveScroll === true,
      overlay: actionType === 'OVERLAY' ? {
        position: overlayPositionMap[rawOverlayPosition] || 'CENTER',
        background: it.backgroundOverlay === true,
        closeOnClickOutside: it.closeClickOutside === true
      } : undefined,
      transition
    });
  }

  return result;
}

