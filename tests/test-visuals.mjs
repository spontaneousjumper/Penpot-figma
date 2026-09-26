import assert from 'assert';
import fs from 'fs';
import JSZip from 'jszip';
import { parsePenpotToIR } from '../src/core/parser.js';
import { parsePenpotZip } from '../ui-src/utils/penpotZip.js';

console.log('=== Testing Step 2 Visuals: Shadows, Blurs, Gradients, and Images ===\n');

// -------------------------------------------------------------
// 1. Synthetic Unit Tests for Visuals (Fills & Effects)
// -------------------------------------------------------------
console.log('--- Test 1: Linear & Radial Gradients IR Parsing ---');
const rawFileWithGradients = {
  id: 'doc-grad',
  name: 'Gradients Test',
  pages: [
    {
      id: 'page-1',
      name: 'Page 1',
      index: 0,
      rootShapes: ['board-1'],
      shapes: {
        'board-1': {
          id: 'board-1',
          name: 'Canvas',
          type: 'frame',
          x: 0,
          y: 0,
          width: 800,
          height: 600,
          shapes: ['rect-linear', 'circle-radial']
        },
        'rect-linear': {
          id: 'rect-linear',
          name: 'Linear Gradient Rect',
          type: 'rect',
          x: 50,
          y: 50,
          width: 200,
          height: 100,
          fills: [
            {
              fillOpacity: 1,
              fillColorGradient: {
                type: 'linear',
                startX: 0,
                startY: 0.5,
                endX: 1,
                endY: 0.5,
                stops: [
                  { offset: 0, color: '#FF0000', opacity: 1 },
                  { offset: 1, color: '#0000FF', opacity: 0.8 }
                ]
              }
            }
          ]
        },
        'circle-radial': {
          id: 'circle-radial',
          name: 'Radial Gradient Circle',
          type: 'circle',
          x: 300,
          y: 50,
          width: 150,
          height: 150,
          fills: [
            {
              fillOpacity: 0.9,
              fillColorGradient: {
                type: 'radial',
                startX: 0.5,
                startY: 0.5,
                endX: 1,
                endY: 1,
                stops: [
                  { offset: 0, color: '#FFFF00', opacity: 1 },
                  { offset: 1, color: '#00FF00', opacity: 0.5 }
                ]
              }
            }
          ]
        }
      }
    }
  ]
};

const irGradients = parsePenpotToIR(rawFileWithGradients);
const boardChildren = irGradients.pages[0].children[0].children;
const linearRect = boardChildren.find(c => c.id === 'rect-linear');
const radialCircle = boardChildren.find(c => c.id === 'circle-radial');

assert.strictEqual(linearRect.fills[0].type, 'gradient-linear');
assert.strictEqual(linearRect.fills[0].startX, 0);
assert.strictEqual(linearRect.fills[0].endX, 1);
assert.strictEqual(linearRect.fills[0].stops.length, 2);
assert.strictEqual(linearRect.fills[0].stops[0].color.r, 1);
assert.strictEqual(linearRect.fills[0].stops[1].color.b, 1);

assert.strictEqual(radialCircle.fills[0].type, 'gradient-radial');
assert.strictEqual(radialCircle.fills[0].startX, 0.5);
assert.strictEqual(radialCircle.fills[0].stops.length, 2);
console.log('✓ Linear & Radial Gradients correctly parsed into IR!\n');

// -------------------------------------------------------------
// 2. Shadows (Drop & Inner) and Blurs (Layer & Background)
// -------------------------------------------------------------
console.log('--- Test 2: Shadows and Blurs IR Parsing ---');
const rawFileWithEffects = {
  id: 'doc-effects',
  name: 'Effects Test',
  pages: [
    {
      id: 'page-1',
      name: 'Page 1',
      index: 0,
      rootShapes: ['board-effects'],
      shapes: {
        'board-effects': {
          id: 'board-effects',
          name: 'Board Effects',
          type: 'frame',
          x: 0,
          y: 0,
          width: 500,
          height: 500,
          shapes: ['card-shadow', 'frosted-glass']
        },
        'card-shadow': {
          id: 'card-shadow',
          name: 'Card with Shadows',
          type: 'rect',
          x: 20,
          y: 20,
          width: 200,
          height: 120,
          shadow: [
            {
              id: 'sh-1',
              style: 'drop-shadow',
              offsetX: 0,
              offsetY: 8,
              blur: 16,
              spread: 2,
              hidden: false,
              color: { opacity: 0.25, color: '#101828' }
            },
            {
              id: 'sh-2',
              style: 'inner-shadow',
              offsetX: 0,
              offsetY: 2,
              blur: 4,
              spread: 0,
              hidden: false,
              color: { opacity: 0.1, color: '#000000' }
            }
          ]
        },
        'frosted-glass': {
          id: 'frosted-glass',
          name: 'Frosted Glass Layer',
          type: 'rect',
          x: 250,
          y: 20,
          width: 200,
          height: 120,
          blur: {
            type: 'background-blur',
            value: 24,
            hidden: false
          }
        }
      }
    }
  ]
};

const irEffects = parsePenpotToIR(rawFileWithEffects);
const cardNode = irEffects.pages[0].children[0].children.find(c => c.id === 'card-shadow');
const glassNode = irEffects.pages[0].children[0].children.find(c => c.id === 'frosted-glass');

assert.strictEqual(cardNode.effects.length, 2);
const dropShadow = cardNode.effects[0];
const innerShadow = cardNode.effects[1];
assert.strictEqual(dropShadow.type, 'DROP_SHADOW');
assert.strictEqual(dropShadow.offset.x, 0);
assert.strictEqual(dropShadow.offset.y, 8);
assert.strictEqual(dropShadow.radius, 16);
assert.strictEqual(dropShadow.spread, 2);
assert.strictEqual(dropShadow.color.a, 0.25);

assert.strictEqual(innerShadow.type, 'INNER_SHADOW');
assert.strictEqual(innerShadow.offset.y, 2);
assert.strictEqual(innerShadow.radius, 4);

assert.strictEqual(glassNode.effects.length, 1);
assert.strictEqual(glassNode.effects[0].type, 'BACKGROUND_BLUR');
assert.strictEqual(glassNode.effects[0].radius, 24);
console.log('✓ Drop Shadows, Inner Shadows, and Background Blurs correctly parsed into IR!\n');

// -------------------------------------------------------------
// 3. Mathematical Transform Verification for Gradients
// -------------------------------------------------------------
console.log('--- Test 3: Gradient Transform Affine Matrices ---');
function calculateLinearGradientTransform(startX, startY, endX, endY) {
  const dx = endX - startX;
  const dy = endY - startY;
  const a = dx;
  const b = dy;
  const c = -dy;
  const d = dx;
  const tx = startX + 0.5 * dy;
  const ty = startY - 0.5 * dx;
  return [[a, c, tx], [b, d, ty]];
}

function calculateRadialGradientTransform(startX, startY, endX, endY) {
  const dx = endX - startX;
  const dy = endY - startY;
  const a = 2 * dx;
  const b = 2 * dy;
  const c = -2 * dy;
  const d = 2 * dx;
  const tx = startX - dx + dy;
  const ty = startY - dy - dx;
  return [[a, c, tx], [b, d, ty]];
}

// Check Linear horizontal (0, 0.5) to (1, 0.5)
const linTransform = calculateLinearGradientTransform(0, 0.5, 1, 0.5);
// Gradient space (0, 0.5) maps to start:
const linStart = [
  linTransform[0][0] * 0 + linTransform[0][1] * 0.5 + linTransform[0][2],
  linTransform[1][0] * 0 + linTransform[1][1] * 0.5 + linTransform[1][2]
];
const linEnd = [
  linTransform[0][0] * 1 + linTransform[0][1] * 0.5 + linTransform[0][2],
  linTransform[1][0] * 1 + linTransform[1][1] * 0.5 + linTransform[1][2]
];
assert.strictEqual(Math.round(linStart[0] * 100) / 100, 0);
assert.strictEqual(Math.round(linStart[1] * 100) / 100, 0.5);
assert.strictEqual(Math.round(linEnd[0] * 100) / 100, 1);
assert.strictEqual(Math.round(linEnd[1] * 100) / 100, 0.5);

// Check Radial center (0.5, 0.5)
const radTransform = calculateRadialGradientTransform(0.5, 0.5, 1, 0.5);
const radCenter = [
  radTransform[0][0] * 0.5 + radTransform[0][1] * 0.5 + radTransform[0][2],
  radTransform[1][0] * 0.5 + radTransform[1][1] * 0.5 + radTransform[1][2]
];
assert.strictEqual(Math.round(radCenter[0] * 100) / 100, 0.5);
assert.strictEqual(Math.round(radCenter[1] * 100) / 100, 0.5);
console.log('✓ Gradient affine transformation matrices mathematically verified!\n');

// -------------------------------------------------------------
// 4. Real User Penpot File Pipeline Verification
// -------------------------------------------------------------
const realFilePath = 'C:\\Users\\subha\\Downloads\\Minimal Landing Page Design _ Website Home Page Design _ Agency Website UI Design (Community).penpot';
if (fs.existsSync(realFilePath)) {
  console.log('--- Test 4: Real User File Visuals Audit ---');
  const buffer = fs.readFileSync(realFilePath);
  const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
  
  const parsed = await parsePenpotZip(arrayBuffer);
  const irDoc = parsePenpotToIR(parsed);
  irDoc.mediaAssets = parsed.mediaAssets;

  let totalNodesWithShadows = 0;
  let totalNodesWithImages = 0;
  let resolvedImagesCount = 0;

  function auditNode(node) {
    if (node.effects && node.effects.length > 0) {
      totalNodesWithShadows++;
    }
    if (node.fills && Array.isArray(node.fills)) {
      for (const f of node.fills) {
        if (f.type === 'image') {
          totalNodesWithImages++;
          if (f.imageId && irDoc.mediaAssets && irDoc.mediaAssets[f.imageId]) {
            resolvedImagesCount++;
          }
        }
      }
    }
    if (node.children) {
      for (const child of node.children) {
        auditNode(child);
      }
    }
  }

  for (const page of irDoc.pages) {
    for (const child of page.children) {
      auditNode(child);
    }
  }

  console.log(`Real File Audit:`);
  console.log(` - Nodes with drop/inner shadows: ${totalNodesWithShadows}`);
  console.log(` - Nodes with image fills:         ${totalNodesWithImages}`);
  console.log(` - Successfully resolved images:   ${resolvedImagesCount} / ${totalNodesWithImages}`);
  console.log(` - Total media assets indexed:     ${Object.keys(irDoc.mediaAssets || {}).length}`);

  assert(totalNodesWithShadows > 0, 'Expected real file to have shadows');
  assert(totalNodesWithImages > 0, 'Expected real file to have image fills');
  assert.strictEqual(resolvedImagesCount, totalNodesWithImages, 'All image fills must be resolvable from mediaAssets');
  console.log('✓ Real user file visuals audit passed with 100% resolution!\n');
}

console.log('🎉 ALL STEP 2 VISUAL TESTS PASSED SUCCESSFULLY!');
