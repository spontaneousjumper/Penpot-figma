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
  chunks: 1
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
  shapeEntries.map(entry => JSON.stringify(entry)).join('\\n') + '\\n'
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
  }]) + '\\n'
);

const arrayBuffer = await zip.generateAsync({ type: 'arraybuffer' });
const parsed = await parsePenpotZip(arrayBuffer);

assert.equal(parsed.name, 'Chunked Market Pilot');
assert.equal(parsed.pages.length, 1);
assert.equal(parsed.pages[0].name, 'Screens');
assert.deepEqual(parsed.pages[0].rootShapes, [frameId]);
assert.equal(parsed.pages[0].shapes[frameId].shapes[0], textId);
assert.equal(parsed.pages[0].shapes[textId].characters, 'Market Pilot');

assert.equal(parsed.stats.boardCount, 1);
assert.equal(parsed.stats.textCount, 1);
assert.equal(parsed.stats.designTokenCount, 1);
assert.equal(parsed.stats.tokenSetCount, 1);
assert.equal(parsed.stats.themeCount, 1);
assert.equal(parsed.stats.typographyStyleCount, 1);
assert.deepEqual(parsed.stats.distinctFonts, ['Golos Text']);

assert.equal(parsed.designSystem.tokenSets[0].tokens[0].path, 'color.surface');
assert.equal(parsed.designSystem.themes[0].name, 'Light');
assert.equal(parsed.designSystem.typographies[0].name, 'Body');
assert.equal(parsed.designSystem.typographies[0].fontFamily, 'Golos Text');

console.log('✓ Penpot v2 page chunks, tokens, themes, and packed typography collections parsed successfully.');
