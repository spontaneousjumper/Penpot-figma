import fs from 'fs';
import { parsePenpotZip } from '../ui-src/utils/penpotZip.ts';
import { parsePenpotToIR } from '../src/core/parser.ts';

async function testRealFile() {
  console.log('Testing Real .penpot File Pipeline...');

  const buffer = fs.readFileSync('sample-test.penpot');
  const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);

  const parsedFile = await parsePenpotZip(arrayBuffer);
  console.log('Parsed File Name:', parsedFile.name);
  console.log('Parsed Stats:', JSON.stringify(parsedFile.stats, null, 2));

  const irDoc = parsePenpotToIR(parsedFile);
  console.log('IR Doc Name:', irDoc.name);
  console.log('IR Pages Count:', irDoc.pages.length);

  const page = irDoc.pages[0];
  console.log('IR Page Name:', page.name, 'with', page.children.length, 'top-level boards');

  const board = page.children[0];
  console.log('Board:', board.name, 'dimensions:', board.width, 'x', board.height, 'at', board.x, board.y);
  console.log('Board children count:', board.children.length);

  for (const child of board.children) {
    console.log(` - Child: "${child.name}" [${child.type}] at local (${child.x}, ${child.y}), size: ${child.width}x${child.height}`);
    console.log('   Fills:', JSON.stringify(child.fills));
    console.log('   Strokes:', JSON.stringify(child.strokes));
  }

  if (board.children.length !== 2) {
    throw new Error('Expected 2 children inside Main Board');
  }

  console.log('REAL .PENPOT FILE TEST PASSED COMPLETELY!');
}

testRealFile().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
