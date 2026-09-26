import JSZip from 'jszip';
import type { PenpotParsedFile, ParsedPage, PenpotShapeRaw, PenpotStats } from '../types';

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

    try {
      const pageFile = zip.file(pageFilePath);
      if (pageFile) {
        const pageText = await pageFile.async('string');
        const pageJson = JSON.parse(pageText);
        if (pageJson.name) pageName = pageJson.name;
        if (typeof pageJson.index === 'number') pageIndex = pageJson.index;
      }
    } catch (e) {
      console.warn(`Could not read page metadata for ${pageId}`, e);
    }

    // Now gather all shapes for this page: files/<fileId>/pages/<pageId>/<shapeId>.json
    const shapeDirPrefix = pageFilePath.replace(/\.json$/, '/');
    const shapeFiles = Object.keys(zip.files).filter(
      p => p.startsWith(shapeDirPrefix) && p.endsWith('.json')
    );

    const shapes: Record<string, PenpotShapeRaw> = {};
    let rootShapes: string[] = [];

    for (const shapePath of shapeFiles) {
      const shapeFile = zip.file(shapePath);
      if (!shapeFile) continue;

      try {
        const shapeText = await shapeFile.async('string');
        const shapeJson: PenpotShapeRaw = JSON.parse(shapeText);
        if (!shapeJson || !shapeJson.id) continue;

        // Is this the root frame?
        if (shapeJson.id === '00000000-0000-0000-0000-000000000000') {
          if (Array.isArray(shapeJson.shapes)) {
            rootShapes = shapeJson.shapes;
          }
        } else {
          shapes[shapeJson.id] = shapeJson;

          // Categorize shape types for stats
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
        }
      } catch (e) {
        console.warn(`Error reading shape ${shapePath}`, e);
      }
    }

    pages.push({
      id: pageId,
      name: pageName,
      index: pageIndex,
      rootShapes,
      shapes
    });
  }

  // Sort pages by index
  pages.sort((a, b) => a.index - b.index);

  // 4. Gather media assets (images)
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
    imageAssetCount: Object.keys(mediaAssets).length
  };

  return {
    name: fileName,
    version: manifest?.version || 1,
    pages,
    stats,
    mediaAssets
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
