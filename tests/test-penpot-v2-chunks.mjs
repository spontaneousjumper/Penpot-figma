import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { parsePenpotZip } from '../ui-src/utils/penpotZip.ts';

const fileId = '11111111-1111-4111-8111-111111111111';
const pageId = '22222222-2222-4222-8222-222222222222';
const frameId = '33333333-3333-4333-8333-333333333333';
const textId = '44444444-4444-4444-8444-444444444444';
const typographyId = '55555555-5555-4555-8555-555555555555';
const rootId = '00000000-0000-0000-0000-000000000000';

const zip = new JSZip();
zip.file('manifest.json', JSON.stringify({
  version: 2,
  type: 'penpot/export-files',
  files: [{ id: fileId, name: 'Chunked Market Pilot' }]
}));
zip.file(`files/${fileId}.json`, JSON.stringify({
  id: fileId,
  name: 'Chunked Market Pilot'
}));
zip.file(`files/${fileId}/pages/${pageId}.json`, JSON.stringify({
  id: pageId,
  name: 'Screens',
  index: 0,
  chunks: 1,
  flows: {
    'flow-main': {
      id: 'flow-main',
      name: 'Main prototype',
      startingFrame: frameId
    }
  }
}));

const shapeEntries = [
  [rootId, { shapes: [frameId] }],
  [frameId, {
    type: 'frame',
    name: 'Dashboard',
    x: 0,
    y: 0,
    width: 1440,
    height: 900,
    shapes: [textId]
  }],
  [textId, {
    type: 'text',
    name: 'Dashboard Title',
    x: 24,
    y: 24,
    width: 300,
    height: 36,
    characters: 'Market Pilot',
    fontFamily: 'Golos Text',
    fontSize: '24',
    fontWeight: '600'
  }]
];
zip.file(
  `files/${fileId}/pages/${pageId}/chunks/0.json`,
  shapeEntries.map(entry => JSON.stringify(entry)).join('\n') + '\n'
);

zip.file(`files/${fileId}/tokens.json`, JSON.stringify({
  sets: {
    base: {
      id: '66666666-6666-4666-8666-666666666666',
      name: 'Base',
      tokens: {
        color: {
          surface: {
            id: '77777777-7777-4777-8777-777777777777',
            name: 'surface',
            type: 'color',
            value: '#ffffff'
          }
        }
      }
    }
  },
  themes: {
    light: {
      id: '88888888-8888-4888-8888-888888888888',
      name: 'Light',
      group: 'Color scheme',
      sets: ['base']
    }
  },
  activeThemes: ['light']
}));

zip.file(`files/${fileId}/typographies.json`, JSON.stringify({ chunks: 1 }));
zip.file(
  `files/${fileId}/typographies/chunks/0.json`,
  JSON.stringify([typographyId, {
    id: typographyId,
    name: 'Body',
    fontId: 'font-golos',
    fontFamily: 'Golos Text',
    fontVariantId: 'regular',
    fontSize: '17',
    fontWeight: '400',
    fontStyle: 'normal',
    lineHeight: '1.55',
    letterSpacing: '0',
    textTransform: 'none'
  }]) + '\n'
);

// Legacy Penpot exports may store typography styles as one JSON file each.
const legacyTypographyIds = Array.from({ length: 11 }, (_, index) =>
  `aaaaaaaa-0000-4000-8000-${String(index + 1).padStart(12, '0')}`
);
legacyTypographyIds.forEach((id, index) => {
  zip.file(`files/${fileId}/typographies/${id}.json`, JSON.stringify({
    id,
    name: `Legacy style ${index + 1}`,
    path: 'UI',
    fontFamily: 'Golos Text',
    fontSize: String(12 + index),
    fontWeight: '400',
    lineHeight: '1.2',
    letterSpacing: '0'
  }));
});

const arrayBuffer = await zip.generateAsync({ type: 'arraybuffer' });
const parsed = await parsePenpotZip(arrayBuffer);

assert.equal(parsed.name, 'Chunked Market Pilot');
assert.equal(parsed.pages.length, 1);
assert.equal(parsed.pages[0].name, 'Screens');
assert.deepEqual(parsed.pages[0].rootShapes, [frameId]);
assert.equal(parsed.pages[0].shapes[frameId].shapes[0], textId);
assert.equal(parsed.pages[0].shapes[textId].characters, 'Market Pilot');
assert.equal(parsed.pages[0].flows?.length, 1);
assert.equal(parsed.pages[0].flows?.[0].name, 'Main prototype');
assert.equal(parsed.pages[0].flows?.[0].startingFrame, frameId);

assert.equal(parsed.stats.boardCount, 1);
assert.equal(parsed.stats.textCount, 1);
assert.equal(parsed.stats.designTokenCount, 1);
assert.equal(parsed.stats.tokenSetCount, 1);
assert.equal(parsed.stats.themeCount, 1);
assert.equal(parsed.stats.typographyStyleCount, 12);
assert.equal(parsed.designSystem.typographies.length, 12);
for (const id of legacyTypographyIds) {
  assert.ok(parsed.designSystem.typographies.some(style => style.id === id));
}
assert.deepEqual(parsed.stats.distinctFonts, ['Golos Text']);

assert.equal(parsed.designSystem.tokenSets[0].tokens[0].path, 'color.surface');
assert.equal(parsed.designSystem.themes[0].name, 'Light');
assert.equal(parsed.designSystem.typographies[0].name, 'Body');
assert.equal(parsed.designSystem.typographies[0].fontFamily, 'Golos Text');

console.log('✓ Penpot v2 page chunks, tokens, themes, and packed typography collections parsed successfully.');


import { Buffer } from 'node:buffer';

const zstdZip = new JSZip();
const v3FileId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const v3PageId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const v3FrameId = '33333333-3333-4333-8333-333333333333';
zstdZip.file('manifest.json', JSON.stringify({
  version: 3,
  type: 'penpot/export-files',
  files: [{ id: v3FileId, name: 'Zstandard v3 fixture' }]
}));
zstdZip.file(`files/${v3FileId}.json`, JSON.stringify({
  id: v3FileId,
  name: 'Zstandard v3 fixture'
}));
zstdZip.file(`files/${v3FileId}/pages/${v3PageId}.json`, JSON.stringify({
  id: v3PageId,
  name: 'Screens',
  index: 0,
  chunks: 1
}));

// A real Zstandard frame containing two Penpot [id, shape] JSONL entries.
const compressedChunk = Buffer.from(
  'KLUv/QRIvQMAMscXHIC5GQPNvks9xc62iJ0PEULRLdCUA0VjERMAEAKGAjwKMwf7a4eEtTFTCuztIYlizL0Zc1+MI8xKFJpbhHemLMQ4UxZjeGdL83bQUI9agFQ1IVVVpB+7Y8tqbgdH+REIAArKbJFTRcELMl8CXIF3oSSRgSEwOn5S',
  'base64'
);
zstdZip.file(
  `files/${v3FileId}/pages/${v3PageId}/chunks/0.json.zstd`,
  compressedChunk
);

const zstdArrayBuffer = await zstdZip.generateAsync({ type: 'arraybuffer' });
const zstdParsed = await parsePenpotZip(zstdArrayBuffer);
assert.equal(zstdParsed.version, 3);
assert.equal(zstdParsed.pages.length, 1);
assert.deepEqual(zstdParsed.pages[0].rootShapes, [v3FrameId]);
assert.equal(zstdParsed.pages[0].shapes[v3FrameId].name, 'Dashboard');
assert.equal(zstdParsed.stats.boardCount, 1);

console.log('✓ Penpot v3 Zstandard-compressed page chunks parsed successfully.');
