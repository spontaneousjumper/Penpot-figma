import type { PenpotParsedFile, ParsedPage, PenpotShapeRaw, PenpotStats } from '../types';

export function extractFileIdFromUrl(input: string): string {
  const trimmed = input.trim();
  // UUID regex pattern
  const uuidRegex = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

  // Check if input itself is a UUID
  if (uuidRegex.test(trimmed)) {
    const match = trimmed.match(uuidRegex);
    if (match) return match[0];
  }

  return trimmed;
}

export async function fetchPenpotFileFromApi(
  instanceUrl: string,
  fileId: string,
  accessToken: string
): Promise<PenpotParsedFile> {
  const cleanBaseUrl = instanceUrl.trim().replace(/\/+$/, '');
  const cleanFileId = extractFileIdFromUrl(fileId);
  const endpoint = `${cleanBaseUrl}/api/rpc/command/get-file`;

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Token ${accessToken.trim()}`
      },
      body: JSON.stringify({ id: cleanFileId })
    });
  } catch (err: any) {
    if (cleanBaseUrl.includes('design.penpot.app')) {
      throw new Error(
        'Direct connection to design.penpot.app was blocked by browser CORS / Cloudflare protection. ' +
        'Please export the file from Penpot as a .penpot file and drop it into the "Upload .penpot File" tab!'
      );
    }
    throw new Error(
      `Network request failed: ${err.message}. Ensure the instance URL allows CORS from Figma plugins.`
    );
  }

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error('Authentication failed (401/403). Please verify your Penpot Access Token.');
    }
    if (response.status === 404) {
      throw new Error('Penpot file not found (404). Check the File ID.');
    }
    const errText = await response.text();
    throw new Error(`Penpot API error (${response.status}): ${errText.slice(0, 200)}`);
  }

  const data = await response.json();
  return parseApiResponseToPenpotFile(data, cleanFileId);
}

function parseApiResponseToPenpotFile(data: any, fallbackId: string): PenpotParsedFile {
  const fileName = data.name || data.data?.name || 'Penpot API File';
  const rawPages = data.pages || data.data?.pages || [];
  const rawShapesIndex = data.shapes || data.data?.shapes || {};

  const pages: ParsedPage[] = [];
  const distinctFonts = new Set<string>();
  let rectCount = 0;
  let circleCount = 0;
  let pathCount = 0;
  let textCount = 0;
  let groupCount = 0;
  let boardCount = 0;
  let componentCount = 0;

  for (let idx = 0; idx < rawPages.length; idx++) {
    const rawPage = rawPages[idx];
    const pageId = rawPage.id || `page-${idx}`;
    const pageName = rawPage.name || `Page ${idx + 1}`;

    const shapes: Record<string, PenpotShapeRaw> = {};
    const rootShapes: string[] = [];

    // In API responses, shapes may be in rawPage.shapes or in a global dictionary
    const pageShapes = rawPage.shapes || [];
    for (const shapeOrId of pageShapes) {
      const shape: PenpotShapeRaw = typeof shapeOrId === 'string' ? rawShapesIndex[shapeOrId] : shapeOrId;
      if (!shape || !shape.id) continue;

      if (shape.id === '00000000-0000-0000-0000-000000000000') {
        if (Array.isArray(shape.shapes)) {
          rootShapes.push(...shape.shapes);
        }
      } else {
        shapes[shape.id] = shape;
        const type = shape.type;
        if (type === 'frame') boardCount++;
        else if (type === 'rect') rectCount++;
        else if (type === 'circle') circleCount++;
        else if (type === 'path') pathCount++;
        else if (type === 'text') {
          textCount++;
          if (shape.fontFamily) distinctFonts.add(shape.fontFamily);
        } else if (type === 'group') groupCount++;
        else if (type === 'component' || type === 'instance') componentCount++;
      }
    }

    pages.push({
      id: pageId,
      name: pageName,
      index: idx,
      rootShapes,
      shapes
    });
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
    imageAssetCount: Object.keys(data.media || data.data?.media || {}).length
  };

  return {
    name: fileName,
    version: data.version || 1,
    pages,
    stats,
    mediaAssets: {}
  };
}
