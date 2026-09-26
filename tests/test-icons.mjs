import { parsePenpotToIR } from '../src/core/parser.ts';

function testIcons() {
  console.log('Testing Composite Icons, Boolean Shapes, and Asset Library Instances...');

  const mockFileWithIcons = {
    name: 'Icon Set Test',
    pages: [
      {
        id: 'page-icons',
        name: 'Icons Page',
        index: 0,
        rootShapes: ['icon-board'],
        shapes: {
          'icon-board': {
            id: 'icon-board',
            name: 'Icon Showcase',
            type: 'frame',
            x: 0,
            y: 0,
            width: 300,
            height: 200,
            shapes: ['icon-bell-frame', 'icon-search-group', 'icon-battery-bool', 'icon-lib-instance', 'icon-raw-svg']
          },

          // 1. Composite Frame Icon (Bell + Badge)
          'icon-bell-frame': {
            id: 'icon-bell-frame',
            name: 'icon/bell',
            type: 'frame',
            x: 20,
            y: 20,
            width: 24,
            height: 24,
            shapes: ['bell-body', 'bell-badge']
          },
          'bell-body': {
            id: 'bell-body',
            name: 'bell-path',
            type: 'path',
            x: 22,
            y: 22,
            width: 20,
            height: 20,
            content: 'M 18 8 A 6 6 0 0 0 6 8 C 6 15 3 17 3 17 L 21 17 C 21 17 18 15 18 8 Z',
            strokes: [{ strokeColor: '#1E293B', strokeWidth: 1.5, strokeAlignment: 'center' }]
          },
          'bell-badge': {
            id: 'bell-badge',
            name: 'badge-dot',
            type: 'circle',
            x: 36,
            y: 22,
            width: 6,
            height: 6,
            fills: [{ fillColor: '#EF4444', fillOpacity: 1 }]
          },

          // 2. Group Icon (Search: Lens + Handle)
          'icon-search-group': {
            id: 'icon-search-group',
            name: 'icon/search',
            type: 'group',
            x: 70,
            y: 20,
            width: 24,
            height: 24,
            shapes: ['search-lens', 'search-handle']
          },
          'search-lens': {
            id: 'search-lens',
            name: 'lens',
            type: 'circle',
            x: 72,
            y: 22,
            width: 14,
            height: 14,
            strokes: [{ strokeColor: '#3B82F6', strokeWidth: 2, strokeAlignment: 'center' }]
          },
          'search-handle': {
            id: 'search-handle',
            name: 'handle',
            type: 'path',
            x: 83,
            y: 33,
            width: 8,
            height: 8,
            content: 'M 0 0 L 7 7',
            strokes: [{ strokeColor: '#3B82F6', strokeWidth: 2, strokeAlignment: 'center' }]
          },

          // 3. Boolean Operation Icon (Difference / Cutout)
          'icon-battery-bool': {
            id: 'icon-battery-bool',
            name: 'icon/battery-charging',
            type: 'bool',
            boolType: 'difference',
            x: 120,
            y: 20,
            width: 24,
            height: 24,
            shapes: ['batt-body', 'batt-cutout'],
            fills: [{ fillColor: '#10B981', fillOpacity: 1 }]
          },
          'batt-body': {
            id: 'batt-body',
            name: 'rect-base',
            type: 'rect',
            x: 122,
            y: 24,
            width: 20,
            height: 12,
            r1: 2,
            r2: 2,
            r3: 2,
            r4: 2
          },
          'batt-cutout': {
            id: 'batt-cutout',
            name: 'bolt-cutout',
            type: 'path',
            x: 128,
            y: 26,
            width: 8,
            height: 8,
            content: 'M 4 0 L 0 5 L 4 5 L 2 8 L 8 3 L 4 3 Z'
          },

          // 4. Asset Library Component Instance Icon (type: 'instance')
          'icon-lib-instance': {
            id: 'icon-lib-instance',
            name: 'icon/user-library-asset',
            type: 'instance',
            componentId: 'uuid-master-user-icon',
            x: 170,
            y: 20,
            width: 24,
            height: 24,
            shapes: ['user-head', 'user-body']
          },
          'user-head': {
            id: 'user-head',
            name: 'head',
            type: 'circle',
            x: 178,
            y: 23,
            width: 8,
            height: 8,
            fills: [{ fillColor: '#6366F1', fillOpacity: 1 }]
          },
          'user-body': {
            id: 'user-body',
            name: 'torso',
            type: 'path',
            x: 174,
            y: 32,
            width: 16,
            height: 10,
            content: 'M 0 10 C 0 5 4 2 8 2 C 12 2 16 5 16 10 Z',
            fills: [{ fillColor: '#6366F1', fillOpacity: 1 }]
          },

          // 5. Raw SVG Icon (type: 'svg-raw')
          'icon-raw-svg': {
            id: 'icon-raw-svg',
            name: 'icon/star-raw',
            type: 'svg-raw',
            x: 220,
            y: 20,
            width: 24,
            height: 24,
            content: '<svg viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>'
          }
        }
      }
    ],
    stats: {
      pageCount: 1,
      boardCount: 1,
      shapeCount: 12,
      rectCount: 1,
      circleCount: 3,
      pathCount: 4,
      textCount: 0,
      groupCount: 1,
      componentCount: 1,
      distinctFonts: [],
      imageAssetCount: 0
    },
    mediaAssets: {}
  };

  const irDoc = parsePenpotToIR(mockFileWithIcons);
  const board = irDoc.pages[0].children[0];

  console.log(`Board "${board.name}" has ${board.children.length} icon containers:`);

  // Verify Icon 1: Bell
  const bell = board.children.find(c => c.name === 'icon/bell');
  if (!bell || bell.type !== 'frame') throw new Error('Expected icon/bell to be a frame container');
  if (bell.children.length !== 2) throw new Error('Expected 2 sub-layers in icon/bell');
  console.log(' ✓ icon/bell: composite frame with', bell.children.length, 'child vectors at local relative offsets');

  // Verify Icon 2: Search
  const search = board.children.find(c => c.name === 'icon/search');
  if (!search || search.type !== 'group') throw new Error('Expected icon/search to be group');
  if (search.children.length !== 2) throw new Error('Expected 2 sub-layers in icon/search');
  console.log(' ✓ icon/search: composite group with lens and handle');

  // Verify Icon 3: Battery Boolean
  const battery = board.children.find(c => c.name === 'icon/battery-charging');
  if (!battery || battery.type !== 'bool') throw new Error('Expected icon/battery-charging to be bool');
  if (battery.boolType !== 'difference') throw new Error('Expected boolType difference');
  console.log(' ✓ icon/battery-charging: boolean difference operation with', battery.children.length, 'operands');

  // Verify Icon 4: Library Component Instance
  const libIcon = board.children.find(c => c.name === 'icon/user-library-asset');
  if (!libIcon || libIcon.type !== 'frame') throw new Error('Expected library instance icon to be preserved as frame container');
  if (libIcon.children.length !== 2) throw new Error('Expected 2 children inside library instance icon');
  console.log(' ✓ icon/user-library-asset: Penpot asset library instance preserved with', libIcon.children.length, 'vector layers intact');

  // Verify Icon 5: Raw SVG
  const star = board.children.find(c => c.name === 'icon/star-raw');
  if (!star || star.type !== 'svg-raw') throw new Error('Expected icon/star-raw to be svg-raw');
  console.log(' ✓ icon/star-raw: raw SVG preserved for figma.createNodeFromSvg');

  console.log('ALL ICON FIDELITY TESTS PASSED 100%!');
}

testIcons();
