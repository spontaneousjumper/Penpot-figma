export type IRNodeType =
  | 'document'
  | 'page'
  | 'frame'
  | 'group'
  | 'rectangle'
  | 'ellipse'
  | 'text'
  | 'path'
  | 'bool'
  | 'svg-raw';

export interface IRColor {
  r: number; // 0 to 1
  g: number; // 0 to 1
  b: number; // 0 to 1
  a: number; // 0 to 1
}

export interface IRSolidFill {
  type: 'solid';
  color: IRColor;
  visible?: boolean;
  opacity?: number;
}

export interface IRGradientStop {
  position: number; // 0 to 1
  color: IRColor;
}

export interface IRLinearGradientFill {
  type: 'gradient-linear';
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  stops: IRGradientStop[];
  opacity?: number;
  visible?: boolean;
}

export interface IRRadialGradientFill {
  type: 'gradient-radial';
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  stops: IRGradientStop[];
  opacity?: number;
  visible?: boolean;
}

export interface IRImageFill {
  type: 'image';
  imageId?: string; // id matching mediaAssets (uuid or filename)
  dataUri?: string; // data:image/png;base64,...
  scaleMode?: 'FILL' | 'FIT' | 'CROP' | 'TILE';
  opacity?: number;
  visible?: boolean;
}

export type IRFill =
  | IRSolidFill
  | IRLinearGradientFill
  | IRRadialGradientFill
  | IRImageFill;

export interface IRStroke {
  color: IRColor;
  width: number;
  alignment: 'CENTER' | 'INSIDE' | 'OUTSIDE';
  style: 'solid' | 'dashed' | 'dotted';
}

export interface IRCornerRadius {
  topLeft: number;
  topRight: number;
  bottomRight: number;
  bottomLeft: number;
}

export interface IRDropShadowEffect {
  type: 'DROP_SHADOW';
  color: IRColor;
  offset: { x: number; y: number };
  radius: number;
  spread?: number;
  visible?: boolean;
}

export interface IRInnerShadowEffect {
  type: 'INNER_SHADOW';
  color: IRColor;
  offset: { x: number; y: number };
  radius: number;
  spread?: number;
  visible?: boolean;
}

export interface IRLayerBlurEffect {
  type: 'LAYER_BLUR';
  radius: number;
  visible?: boolean;
}

export interface IRBackgroundBlurEffect {
  type: 'BACKGROUND_BLUR';
  radius: number;
  visible?: boolean;
}

export type IREffect =
  | IRDropShadowEffect
  | IRInnerShadowEffect
  | IRLayerBlurEffect
  | IRBackgroundBlurEffect;

export interface IRInteraction {
  trigger: 'ON_CLICK' | 'ON_HOVER' | 'ON_PRESS' | 'ON_DRAG' | 'AFTER_TIMEOUT';
  timeout?: number;
  actionType: 'NAVIGATE' | 'OVERLAY' | 'BACK' | 'URL';
  destinationId?: string;
  url?: string;
  preserveScroll?: boolean;
  overlay?: {
    position: 'CENTER' | 'TOP_LEFT' | 'TOP_CENTER' | 'TOP_RIGHT' |
      'BOTTOM_LEFT' | 'BOTTOM_CENTER' | 'BOTTOM_RIGHT' | 'MANUAL';
    background: boolean;
    closeOnClickOutside: boolean;
  };
  transition?: {
    type: 'DISSOLVE' | 'SMART_ANIMATE' | 'PUSH' | 'MOVE_IN' |
      'MOVE_OUT' | 'SLIDE_IN' | 'SLIDE_OUT';
    duration: number;
    direction?: 'LEFT' | 'RIGHT' | 'TOP' | 'BOTTOM';
    matchLayers?: boolean;
    easing?: 'EASE_IN' | 'EASE_OUT' | 'EASE_IN_AND_OUT' | 'LINEAR' |
      'EASE_IN_BACK' | 'EASE_OUT_BACK' | 'EASE_IN_AND_OUT_BACK';
  };
}

export interface IRFlowStartingPoint {
  id: string;
  name: string;
  startingFrame: string;
}

export interface IRDesignToken {
  id?: string;
  name: string;
  type: string;
  value: unknown;
  path: string;
  aliases: string[];
  description?: string;
}

export interface IRTokenSet {
  key: string;
  id?: string;
  name: string;
  tokens: IRDesignToken[];
}

export interface IRTheme {
  key: string;
  id?: string;
  name: string;
  group?: string;
  sets: string[];
}

export interface IRTypographyStyle {
  id?: string;
  name: string;
  fontId?: string;
  fontFamily?: string;
  fontVariantId?: string;
  fontSize?: string;
  fontWeight?: string;
  fontStyle?: string;
  lineHeight?: string;
  letterSpacing?: string;
  textTransform?: string;
  textDecoration?: string;
  [key: string]: unknown;
}

export interface IRDesignSystem {
  tokenSets: IRTokenSet[];
  themes: IRTheme[];
  activeThemes: string[];
  typographies: IRTypographyStyle[];
}

export interface IRBaseNode {
  id: string;
  name: string;
  type: IRNodeType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  opacity?: number;
  visible?: boolean;
  locked?: boolean;
  effects?: IREffect[];
  interactions?: IRInteraction[];
  /** Penpot's appliedTokens map: token property name -> token name. */
  appliedTokens?: Record<string, string>;
  layoutPositioning?: 'AUTO' | 'ABSOLUTE';
  layoutAlign?: 'INHERIT' | 'STRETCH';
  layoutGrow?: number;
}

export interface IRRectangleNode extends IRBaseNode {
  type: 'rectangle';
  fills: IRFill[];
  strokes: IRStroke[];
  cornerRadius: IRCornerRadius;
}

export interface IREllipseNode extends IRBaseNode {
  type: 'ellipse';
  fills: IRFill[];
  strokes: IRStroke[];
}

export interface IRTextNode extends IRBaseNode {
  type: 'text';
  characters: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: string;
  fontStyle: 'normal' | 'italic';
  textAlignHorizontal: 'LEFT' | 'CENTER' | 'RIGHT' | 'JUSTIFIED';
  textAlignVertical: 'TOP' | 'CENTER' | 'BOTTOM';
  textAutoResize: 'WIDTH_AND_HEIGHT' | 'HEIGHT' | 'NONE';
  fills: IRFill[];
  strokes: IRStroke[];
  lineHeight?: number;
  letterSpacing?: number;
  textCase?: 'ORIGINAL' | 'UPPER' | 'LOWER' | 'TITLE' | 'SMALL_CAPS' | 'SMALL_CAPS_FORCED';
  textDecoration?: 'NONE' | 'UNDERLINE' | 'STRIKETHROUGH';
}

export interface IRPathNode extends IRBaseNode {
  type: 'path';
  pathData: string;
  windingRule: 'nonzero' | 'evenodd';
  fills: IRFill[];
  strokes: IRStroke[];
}

export interface IRBooleanNode extends IRBaseNode {
  type: 'bool';
  boolType: 'union' | 'difference' | 'intersection' | 'exclude';
  children: IRNode[];
  fills: IRFill[];
  strokes: IRStroke[];
}

export interface IRRawSvgNode extends IRBaseNode {
  type: 'svg-raw';
  svgContent: string;
}

export interface IRFrameNode extends IRBaseNode {
  type: 'frame';
  fills: IRFill[];
  strokes: IRStroke[];
  cornerRadius: IRCornerRadius;
  children: IRNode[];
  clipsContent?: boolean;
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
}

export interface IRGroupNode extends IRBaseNode {
  type: 'group';
  children: IRNode[];
}

export type IRNode =
  | IRFrameNode
  | IRGroupNode
  | IRRectangleNode
  | IREllipseNode
  | IRTextNode
  | IRPathNode
  | IRBooleanNode
  | IRRawSvgNode;

export interface IRPageNode {
  id: string;
  name: string;
  index: number;
  children: IRNode[];
  flows?: IRFlowStartingPoint[];
}

export interface IRDocument {
  name: string;
  pages: IRPageNode[];
  mediaAssets?: Record<string, { name: string; type: string; base64?: string }>;
  designSystem?: IRDesignSystem;
}
