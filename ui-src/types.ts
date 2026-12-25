export interface PenpotShapeRaw {
  id: string;
  name: string;
  type?: 'frame' | 'group' | 'bool' | 'rect' | 'path' | 'text' | 'circle' | 'image' | 'component' | 'instance' | string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  parentId?: string;
  frameId?: string;
  shapes?: string[];
  fills?: any[];
  strokes?: any[];
  characters?: string;
  content?: any;
  r1?: number;
  r2?: number;
  r3?: number;
  r4?: number;
  opacity?: number;
  hidden?: boolean;
  locked?: boolean;
  layout?: 'flex' | 'grid';
  componentId?: string;
  componentRoot?: boolean;
  [key: string]: any;
}

export interface PenpotFlow {
  id: string;
  name: string;
  startingFrame: string;
}

export interface ParsedPage {
  id: string;
  name: string;
  index: number;
  rootShapes: string[];
  shapes: Record<string, PenpotShapeRaw>;
  flows?: PenpotFlow[];
}

export interface PenpotStats {
  pageCount: number;
  boardCount: number;
  shapeCount: number;
  rectCount: number;
  circleCount: number;
  pathCount: number;
  textCount: number;
  groupCount: number;
  componentCount: number;
  distinctFonts: string[];
  imageAssetCount: number;
  designTokenCount?: number;
  tokenSetCount?: number;
  themeCount?: number;
  typographyStyleCount?: number;
  shapeTokenBindingCount?: number;
  flowCount?: number;
  interactionCount?: number;
}

export interface PenpotDesignToken {
  id?: string;
  name: string;
  type: string;
  value: unknown;
  path: string;
  aliases: string[];
  description?: string;
}

export interface PenpotTokenSet {
  key: string;
  id?: string;
  name: string;
  tokens: PenpotDesignToken[];
}

export interface PenpotTheme {
  key: string;
  id?: string;
  name: string;
  group?: string;
  sets: string[];
}

export interface PenpotTypography {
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
  [key: string]: unknown;
}

export interface PenpotDesignSystem {
  tokenSets: PenpotTokenSet[];
  themes: PenpotTheme[];
  activeThemes: string[];
  typographies: PenpotTypography[];
}

export interface PenpotParsedFile {
  name: string;
  version?: number | string;
  pages: ParsedPage[];
  stats: PenpotStats;
  mediaAssets: Record<string, { name: string; type: string; base64?: string }>;
  designSystem?: PenpotDesignSystem;
}

export type PluginMessage =
  | { type: 'UI_READY' }
  | { type: 'START_IMPORT'; fileData: PenpotParsedFile }
  | { type: 'RESIZE_WINDOW'; width: number; height: number };

export type SandboxMessage =
  | { type: 'IMPORT_PROGRESS'; current: number; total: number; message: string }
  | {
      type: 'IMPORT_COMPLETE';
      stats: PenpotStats;
      warnings: string[];
      variablesCreated: number;
      textStylesCreated: number;
      tokenBindingsApplied: number;
      interactionsConnected: number;
      interactionsSkipped: number;
      flowStartingPointsCreated: number;
    }
  | { type: 'IMPORT_ERROR'; error: string };
