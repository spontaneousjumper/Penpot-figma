import JSZip from 'jszip';
import { decompress as decompressZstd } from 'fzstd';
import type {
  PenpotParsedFile,
  ParsedPage,
  PenpotShapeRaw,
  PenpotStats,
  PenpotDesignSystem,
  PenpotTypography
} from '../types';
import { parsePenpotDesignTokens } from '../../src/core/designTokens';

export async function parsePenpotZip(fileBuffer: ArrayBuffer): Promise<PenpotParsedFile> {
  const zip = await JSZip.loadAsync(fileBuffer);

  // 1. Read manifest.json
  const manifestFile = zip.file('manifest.json');
  let manifest: any = null;
  if (manifestFile) {
    try {
      const manifestText = await manifestFile.async('string');
      manifest = JSON.parse(manifestText);
    } catch (e) {
      console.warn('Failed to parse manifest.json', e);
    }
  }

  // 2. Identify file ID and name
  let fileId = manifest?.files?.[0]?.id;
  let fileName = manifest?.files?.[0]?.name || 'Imported Penpot File';

  // If fileId not in manifest, find first matching files/<uuid>.json
  if (!fileId) {
    const fileMetadataEntry = Object.keys(zip.files).find(
      p => /^files\/[a-f0-9-]+\.json$/i.test(p)
    );
    if (fileMetadataEntry) {
      const match = fileMetadataEntry.match(/^files\/([a-f0-9-]+)\.json$/i);
      if (match) fileId = match[1];
    }
  }

  if (fileId) {
    const metaFile = zip.file(`files/${fileId}.json`);
    if (metaFile) {
      try {
        const metaText = await metaFile.async('string');
        const metaJson = JSON.parse(metaText);
        if (metaJson.name) fileName = metaJson.name;
      } catch (e) {
        console.warn('Could not read file metadata', e);
      }
    }
  }

  // 3. Find and parse pages
  // Page metadata files match: files/<fileId>/pages/<pageId>.json
  const pageRegex = new RegExp(`^files\/${fileId || '[a-f0-9-]+'}\/pages\/([a-f0-9-]+)\\.json$`, 'i');
  const pageFiles = Object.keys(zip.files).filter(p => pageRegex.test(p));

  const pages: ParsedPage[] = [];
  const distinctFonts = new Set<string>();
  let rectCount = 0;
  let circleCount = 0;
  let pathCount = 0;
  let textCount = 0;
  let groupCount = 0;
  let boardCount = 0;
  let componentCount = 0;

  for (const pageFilePath of pageFiles) {
    const pageIdMatch = pageFilePath.match(pageRegex);
    if (!pageIdMatch) continue;
    const pageId = pageIdMatch[1];

    let pageName = 'Page';
    let pageIndex = 0;
    let pageMetadata: Record<string, unknown> = {};

    try {
      const pageFile = zip.file(pageFilePath);
      if (pageFile) {
        const pageText = await pageFile.async('string');
        pageMetadata = JSON.parse(pageText);
        if (typeof pageMetadata.name === 'string') pageName = pageMetadata.name;
        if (typeof pageMetadata.index === 'number') pageIndex = pageMetadata.index;
      }
    } catch (e) {
      console.warn(`Could not read page metadata for ${pageId}`, e);
    }

    // Version 1 stores one JSON file per shape. Versions 2/3 store JSONL
    // chunks of [shape-id, shape-data] pairs; v3 may use Zstandard frames.
    const shapeDirPrefix = pageFilePath.replace(/\.json$/, '/');
    const shapes: Record<string, PenpotShapeRaw> = {};
    let rootShapes: string[] = [];

    const registerShape = (shapeId: string, rawShape: unknown): void => {
      if (!rawShape || typeof rawShape !== 'object' || Array.isArray(rawShape)) return;
      const shapeJson = { ...(rawShape as Record<string, unknown>), id: shapeId } as PenpotShapeRaw;

      // The synthetic root object only carries the top-level shape IDs.
      if (shapeId === '00000000-0000-0000-0000-000000000000') {
        if (Array.isArray(shapeJson.shapes)) rootShapes = shapeJson.shapes;
        return;
      }

      shapes[shapeId] = shapeJson;
      const type = shapeJson.type;
      if (type === 'frame') boardCount++;
      else if (type === 'rect') rectCount++;
      else if (type === 'circle') circleCount++;
      else if (type === 'path') pathCount++;
      else if (type === 'text') {
        textCount++;
        extractFonts(shapeJson, distinctFonts);
      } else if (type === 'group') groupCount++;
      else if (type === 'component' || type === 'instance') componentCount++;
    };

    if (typeof pageMetadata.chunks === 'number') {
      const chunkPrefix = `${shapeDirPrefix}chunks/`;
      const chunkPaths = Object.keys(zip.files)
        .filter(path => path.startsWith(chunkPrefix) && /\.json(?:\.zstd)?$/i.test(path) && !zip.files[path].dir)
        .sort((a, b) => {
          const ai = Number(a.slice(chunkPrefix.length).match(/^(\d+)/)?.[1] ?? 0);
          const bi = Number(b.slice(chunkPrefix.length).match(/^(\d+)/)?.[1] ?? 0);
          return ai - bi;
        });

      for (let index = 0; index < pageMetadata.chunks; index++) {
        const chunkPath = chunkPaths.find(path =>
          Number(path.slice(chunkPrefix.length).match(/^(\d+)/)?.[1]) === index
        );
        if (!chunkPath) {
          console.warn(`Missing Penpot page chunk ${index} for page ${pageId}`);
          continue;
        }

        try {
          const chunkText = await readZipEntryText(zip, chunkPath);
          parsePackedShapeChunk(chunkText, registerShape);
        } catch (e) {
          console.warn(`Could not read Penpot page chunk: ${chunkPath}`, e);
        }
      }
    } else {
      const shapeFiles = Object.keys(zip.files).filter(
        p => p.startsWith(shapeDirPrefix) &&
          p.endsWith('.json') &&
          !p.includes('/chunks/') &&
          !zip.files[p].dir
      );

      for (const shapePath of shapeFiles) {
        try {
          const shapeText = await readZipEntryText(zip, shapePath);
          const shapeJson = JSON.parse(shapeText);
          const shapeId = shapeJson?.id || shapePath.slice(shapeDirPrefix.length).replace(/\.json$/, '');
          registerShape(shapeId, shapeJson);
        } catch (e) {
          console.warn(`Error reading shape ${shapePath}`, e);
        }
      }
    }

    const rawFlows = pageMetadata.flows && typeof pageMetadata.flows === 'object'
      ? Object.values(pageMetadata.flows as Record<string, unknown>)
      : [];
    const flows = rawFlows
      .filter((flow): flow is Record<string, unknown> =>
        flow !== null && typeof flow === 'object' && !Array.isArray(flow)
      )
      .filter(flow =>
        typeof flow.id === 'string' &&
        typeof flow.startingFrame === 'string'
      )
      .map(flow => ({
        id: flow.id as string,
        name: typeof flow.name === 'string' ? flow.name : 'Flow',
        startingFrame: flow.startingFrame as string
      }));

    pages.push({
      id: pageId,
      name: pageName,
      index: pageIndex,
      rootShapes,
      shapes,
      flows
    });
  }

  // Sort pages by index
  pages.sort((a, b) => a.index - b.index);

  // 4. Read the file-level design system: tokens and library typography styles.
  const designSystem: PenpotDesignSystem = {
    tokenSets: [],
    themes: [],
    activeThemes: [],
    typographies: []
  };

  if (fileId) {
    const tokenFile = zip.file(`files/${fileId}/tokens.json`);
    if (tokenFile) {
      try {
        const tokenJson = JSON.parse(await tokenFile.async('string'));
        Object.assign(designSystem, parsePenpotDesignTokens(tokenJson));
      } catch (e) {
        console.warn('Could not read Penpot design tokens', e);
      }
    }

    // Version 2/3 archives pack library typographies in a collection.
    // Version 1 archives store one JSON file per typography.
    const packedTypographyPath = `files/${fileId}/typographies.json`;
    const packedTypographyFile = zip.file(packedTypographyPath);
    if (packedTypographyFile) {
      try {
        const packedText = await packedTypographyFile.async('string');
        const packedJson = JSON.parse(packedText);
        if (packedJson && typeof packedJson.chunks === 'number') {
          const chunkPrefix = `files/${fileId}/typographies/chunks/`;
          const chunkPaths = Object.keys(zip.files)
            .filter(path => path.startsWith(chunkPrefix) && /\.json(?:\.zstd)?$/i.test(path) && !zip.files[path].dir)
            .sort((a, b) => {
              const ai = Number(a.slice(chunkPrefix.length).match(/^(\d+)/)?.[1] ?? 0);
              const bi = Number(b.slice(chunkPrefix.length).match(/^(\d+)/)?.[1] ?? 0);
              return ai - bi;
            });

          for (let index = 0; index < packedJson.chunks; index++) {
            const chunkPath = chunkPaths.find(path =>
              Number(path.slice(chunkPrefix.length).match(/^(\d+)/)?.[1]) === index
            );
            if (!chunkPath) {
              console.warn(`Missing Penpot typography chunk ${index}`);
              continue;
            }

            try {
              const chunkText = await readZipEntryText(zip, chunkPath);
              parsePackedTypographyChunk(chunkText, designSystem.typographies);
            } catch (e) {
              console.warn(`Could not read Penpot typography chunk: ${chunkPath}`, e);
            }
          }
        } else {
          collectTypographyRecords(packedJson, designSystem.typographies);
        }
      } catch (e) {
        console.warn('Could not read packed Penpot typography collection', e);
      }
    }

    // Read legacy per-typography entries as well (version 1).
    const typographyPrefix = `files/${fileId}/typographies/`;
    const typographyFiles = Object.keys(zip.files).filter(
      path => path.startsWith(typographyPrefix) &&
        /[^/]+\\.json$/i.test(path) &&
        !path.includes('/chunks/') &&
        !zip.files[path].dir
    );

    for (const typographyPath of typographyFiles) {
      try {
        const rawTypography = JSON.parse(await readZipEntryText(zip, typographyPath));
        collectTypographyRecords(rawTypography, designSystem.typographies, typographyPath);
      } catch (e) {
        console.warn(`Could not read Penpot typography style: ${typographyPath}`, e);
      }
    }
  }

  // 5. Gather media assets (images)
  const mediaAssets: Record<string, { name: string; type: string; base64?: string }> = {};

  // First, parse media object metadata files: files/<fileId>/media/<mediaObjectId>.json
  const mediaJsonFiles = Object.keys(zip.files).filter(
    p => p.includes('/media/') && p.endsWith('.json') && !zip.files[p].dir
  );
  const mediaObjectMap: Record<string, string> = {}; // mediaObjectId -> mediaId (binary id)
  for (const mjp of mediaJsonFiles) {
    const file = zip.file(mjp);
    if (file) {
      try {
        const text = await file.async('string');
        const json = JSON.parse(text);
        if (json && json.id && json.mediaId) {
          mediaObjectMap[json.id] = json.mediaId;
        }
      } catch (e) {}
    }
  }

  // Second, load binary media files (typically in objects/ or media/ excluding .json)
  const binaryMediaFiles = Object.keys(zip.files).filter(
    p => (p.startsWith('objects/') || p.includes('/media/')) && !p.endsWith('.json') && !zip.files[p].dir
  );

  for (const mediaPath of binaryMediaFiles) {
    const parts = mediaPath.split('/');
    const filename = parts[parts.length - 1];
    const binaryId = filename.replace(/\.[^/.]+$/, '');
    const extension = filename.split('.').pop()?.toLowerCase() || 'png';
    const mimeType = extension === 'svg' ? 'image/svg+xml' : `image/${extension === 'jpg' ? 'jpeg' : extension}`;

    const file = zip.file(mediaPath);
    if (file) {
      try {
        const base64 = await file.async('base64');
        const asset = {
          name: filename,
          type: mimeType,
          base64: `data:${mimeType};base64,${base64}`
        };
        // Index by binaryId (e.g. 53ba2f43-ed53...)
        mediaAssets[binaryId] = asset;
        // Index by filename
        mediaAssets[filename] = asset;
        // Index by mediaObjectId (e.g. a5ac146a-5787...)
        for (const [mediaObjId, targetMediaId] of Object.entries(mediaObjectMap)) {
          if (targetMediaId === binaryId) {
            mediaAssets[mediaObjId] = asset;
          }
        }
      } catch (e) {
        console.warn(`Could not read media asset ${mediaPath}`, e);
      }
    }
  }

  const totalShapes = rectCount + circleCount + pathCount + textCount + groupCount + boardCount + componentCount;

  const designTokenCount = designSystem.tokenSets.reduce((sum, set) => sum + set.tokens.length, 0);
  const shapeTokenBindingCount = pages.reduce((sum, page) => {
    return sum + Object.values(page.shapes).reduce((shapeSum, shape) => {
      const bindings = shape.appliedTokens;
      return shapeSum + (bindings && typeof bindings === 'object' ? Object.keys(bindings).length : 0);
    }, 0);
  }, 0);

  const stats: PenpotStats = {
    pageCount: pages.length,
    boardCount,
    shapeCount: totalShapes,
    rectCount,
    circleCount,
    pathCount,
    textCount,
    groupCount,
    componentCount,
    distinctFonts: Array.from(distinctFonts).sort(),
    imageAssetCount: Object.keys(mediaAssets).length,
    designTokenCount,
    tokenSetCount: designSystem.tokenSets.length,
    themeCount: designSystem.themes.length,
    typographyStyleCount: designSystem.typographies.length,
    shapeTokenBindingCount,
    flowCount: pages.reduce((sum, page) => sum + (page.flows?.length || 0), 0),
    interactionCount: pages.reduce((sum, page) =>
      sum + Object.values(page.shapes).reduce((pageSum, shape) =>
        pageSum + (Array.isArray(shape.interactions) ? shape.interactions.length : 0), 0
      ), 0
    )
  };

  return {
    name: fileName,
    version: manifest?.version || 1,
    pages,
    stats,
    mediaAssets,
    designSystem
  };
}

function extractFonts(shape: PenpotShapeRaw, fontsSet: Set<string>): void {
  // Check direct content tree
  if (shape.content && shape.content.children) {
    traverseContentForFonts(shape.content.children, fontsSet);
  }
  if (shape.fontFamily) {
    fontsSet.add(shape.fontFamily);
  }
}

function traverseContentForFonts(children: any[], fontsSet: Set<string>): void {
  for (const child of children) {
    if (child.fontFamily && typeof child.fontFamily === 'string') {
      fontsSet.add(child.fontFamily);
    }
    if (child.children && Array.isArray(child.children)) {
      traverseContentForFonts(child.children, fontsSet);
    }
  }
}


/**
 * Reads plain JSON entries and, where the browser supports it, Zstandard
 * compressed chunks used by current Penpot v3 archives.
 */
async function readZipEntryText(zip: JSZip, path: string): Promise<string> {
  const file = zip.file(path);
  if (!file) throw new Error(`ZIP entry not found: ${path}`);

  const bytes = await file.async('uint8array');
  if (!path.toLowerCase().endsWith('.zstd')) {
    return new TextDecoder().decode(bytes);
  }

  // Figma's embedded Chromium does not consistently expose Zstandard through
  // DecompressionStream. fzstd is a small, pure-JS decoder with no runtime APIs.
  const decompressed = decompressZstd(bytes);
  return new TextDecoder().decode(decompressed);
}

function collectTypographyRecords(
  value: unknown,
  output: PenpotTypography[],
  fallbackPath?: string
): void {
  if (Array.isArray(value)) {
    if (value.length === 2 && typeof value[0] === 'string' &&
        value[1] !== null && typeof value[1] === 'object' && !Array.isArray(value[1])) {
      const entry = value[1] as PenpotTypography;
      appendTypography(entry, output, typeof entry.id === 'string' ? entry.id : value[0]);
      return;
    }
    for (const item of value) collectTypographyRecords(item, output, fallbackPath);
    return;
  }

  if (!value || typeof value !== 'object') return;
  const record = value as Record<string, unknown>;
  if (typeof record.name === 'string' || typeof record.id === 'string') {
    appendTypography(record as PenpotTypography, output, fallbackPath);
    return;
  }

  for (const [id, child] of Object.entries(record)) {
    collectTypographyRecords(child, output, id);
  }
}

function appendTypography(
  typography: PenpotTypography,
  output: PenpotTypography[],
  fallbackId?: string
): void {
  const id = typeof typography.id === 'string' ? typography.id : fallbackId;
  const name = typeof typography.name === 'string'
    ? typography.name
    : id || 'Typography';

  if (id && output.some(existing => existing.id === id)) return;
  output.push({ ...typography, id, name });
}

function parsePackedTypographyChunk(text: string, output: PenpotTypography[]): void {
  const trimmed = text.trim();
  if (!trimmed) return;

  // Packed Penpot collections use a JSON [key, value] tuple per line.
  const lines = trimmed.split(/\r?\n/);
  if (lines.length > 1) {
    for (const line of lines) {
      if (!line.trim()) continue;
      collectTypographyRecords(JSON.parse(line), output);
    }
    return;
  }

  collectTypographyRecords(JSON.parse(trimmed), output);
}


function parsePackedShapeChunk(
  text: string,
  onShape: (id: string, shape: unknown) => void
): void {
  const lines = text.trim().split(/\r?\n/);
  for (const line of lines) {
    if (!line.trim()) continue;
    const entry = JSON.parse(line);
    if (!Array.isArray(entry) || entry.length < 2 || typeof entry[0] !== 'string') {
      throw new Error('Invalid Penpot page chunk entry; expected [id, shape] JSONL tuple.');
    }
    onShape(entry[0], entry[1]);
  }
}
