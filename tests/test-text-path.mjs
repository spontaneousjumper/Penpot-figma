import fs from 'fs';
import { parsePenpotZip } from '../ui-src/utils/penpotZip.ts';
import { parsePenpotToIR } from '../src/core/parser.ts';

async function testTextAndPath() {
  console.log('Testing Text & Path Parsing on sample-text-path.penpot...');

  const buffer = fs.readFileSync('sample-text-path.penpot');
  const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);

  const parsedFile = await parsePenpotZip(arrayBuffer);
  console.log('Stats:', JSON.stringify(parsedFile.stats, null, 2));

  const irDoc = parsePenpotToIR(parsedFile);
  const board = irDoc.pages[0].children[0];

  console.log('Board:', board.name, 'with', board.children.length, 'children');

  const textChild = board.children.find(c => c.type === 'text');
  if (!textChild) throw new Error('Expected to find text child node');
  console.log('Text node:', JSON.stringify({
    name: textChild.name,
    characters: textChild.characters,
    fontFamily: textChild.fontFamily,
    fontSize: textChild.fontSize,
    fontWeight: textChild.fontWeight,
    fills: textChild.fills
  }, null, 2));

  if (!textChild.characters || textChild.characters !== 'Hello Penpot to Figma!') {
    throw new Error(`Expected characters "Hello Penpot to Figma!", got "${textChild.characters}"`);
  }

  const pathChild = board.children.find(c => c.type === 'path');
  if (!pathChild) throw new Error('Expected to find path child node');
  console.log('Path node:', JSON.stringify({
    name: pathChild.name,
    pathData: pathChild.pathData,
    windingRule: pathChild.windingRule,
    fills: pathChild.fills,
    strokes: pathChild.strokes
  }, null, 2));

  if (!pathChild.pathData || !pathChild.pathData.startsWith('M 0 0')) {
    throw new Error(`Expected SVG path data starting with "M 0 0", got "${pathChild.pathData}"`);
  }

  console.log('✓ TEXT AND PATH TEST PASSED 100%!');
}

testTextAndPath().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
