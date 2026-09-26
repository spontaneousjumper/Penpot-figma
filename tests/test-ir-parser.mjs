import fs from 'fs';
import JSZip from 'jszip';
import { parsePenpotToIR } from '../src/core/parser.js';

async function run() {
  console.log('Testing Penpot -> IR Parser...');

  // Test with synthetic parsed Penpot file
  const mockPenpotFile = {
    name: 'Test Document',
    pages: [
      {
        id: 'page-1',
        name: 'Page 1',
        index: 0,
        rootShapes: ['board-1'],
        shapes: {
          'board-1': {
            id: 'board-1',
            name: 'Hero Board',
            type: 'frame',
            x: 200,
            y: 300,
            width: 1440,
            height: 900,
            r1: 16,
            r2: 16,
            r3: 16,
            r4: 16,
            fills: [{ fillColor: '#1E293B', fillOpacity: 1 }],
            shapes: ['rect-1', 'circle-1']
          },
          'rect-1': {
            id: 'rect-1',
            name: 'Card Background',
            type: 'rect',
            x: 250, // Absolute: 250 -> Relative to board: 50
            y: 380, // Absolute: 380 -> Relative to board: 80
            width: 320,
            height: 200,
            r1: 8,
            r2: 8,
            r3: 8,
            r4: 8,
            fills: [{ fillColor: '#3B82F6', fillOpacity: 0.9 }],
            strokes: [{ strokeColor: '#FFFFFF', strokeWidth: 2, strokeAlignment: 'inner' }]
          },
          'circle-1': {
            id: 'circle-1',
            name: 'Avatar',
            type: 'circle',
            x: 600, // Absolute: 600 -> Relative to board: 400
            y: 400, // Absolute: 400 -> Relative to board: 100
            width: 80,
            height: 80,
            fills: [{ fillColor: '#10B981', fillOpacity: 1 }]
          }
        }
      }
    ],
    stats: {
      pageCount: 1,
      boardCount: 1,
      shapeCount: 3,
      rectCount: 1,
      circleCount: 1,
      pathCount: 0,
      textCount: 0,
      groupCount: 0,
      componentCount: 0,
      distinctFonts: [],
      imageAssetCount: 0
    },
    mediaAssets: {}
  };

  const irDoc = parsePenpotToIR(mockPenpotFile);

  console.log('Document name:', irDoc.name);
  console.log('Pages count:', irDoc.pages.length);
  const page = irDoc.pages[0];
  console.log('Top level children count:', page.children.length);

  const board = page.children[0];
  console.log('Board name:', board.name, 'type:', board.type);
  console.log('Board dimensions:', board.width, 'x', board.height, 'at', board.x, ',', board.y);
  console.log('Board corner radius:', JSON.stringify(board.cornerRadius));
  console.log('Board fill color:', JSON.stringify(board.fills[0].color));

  if (board.type !== 'frame') throw new Error('Expected board to be frame');
  if (board.children.length !== 2) throw new Error('Expected 2 children in board');

  const rect = board.children[0];
  console.log('Child 1 (Rect) name:', rect.name);
  console.log('Child 1 local relative position:', rect.x, rect.y, '(Expected: 50, 80)');
  if (rect.x !== 50 || rect.y !== 80) {
    throw new Error(`Expected rect local coords (50, 80), got (${rect.x}, ${rect.y})`);
  }
  if (rect.fills[0].color.a !== 0.9) {
    throw new Error('Expected fill opacity 0.9');
  }

  const circle = board.children[1];
  console.log('Child 2 (Circle) name:', circle.name);
  console.log('Child 2 local relative position:', circle.x, circle.y, '(Expected: 400, 100)');
  if (circle.x !== 400 || circle.y !== 100) {
    throw new Error(`Expected circle local coords (400, 100), got (${circle.x}, ${circle.y})`);
  }

  console.log('ALL IR PARSER CHECKS PASSED SUCCESSFULLY!');
}

run().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
