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

export interface ParsedPage {
  id: string;
  name: string;
  index: number;
  rootShapes: string[];
  shapes: Record<string, PenpotShapeRaw>;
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
}

export interface PenpotParsedFile {
  name: string;
  version?: number | string;
  pages: ParsedPage[];
  stats: PenpotStats;
  mediaAssets: Record<string, { name: string; type: string; base64?: string }>;
}

export type PluginMessage =
  | { type: 'UI_READY' }
  | { type: 'START_IMPORT'; fileData: PenpotParsedFile }
  | { type: 'RESIZE_WINDOW'; width: number; height: number };

export type SandboxMessage =
  | { type: 'IMPORT_PROGRESS'; current: number; total: number; message: string }
  | { type: 'IMPORT_COMPLETE'; stats: PenpotStats; warnings: string[] }
  | { type: 'IMPORT_ERROR'; error: string };
