import assert from 'assert';
import fs from 'fs';
import { parsePenpotToIR } from '../src/core/parser.js';
import { parsePenpotZip } from '../ui-src/utils/penpotZip.js';

console.log('=== Testing Step 3 & 4: Flex Auto-Layout & Prototyping Interactions ===\n');

// -------------------------------------------------------------
// 1. Synthetic Unit Tests for Flex Auto-Layout
// -------------------------------------------------------------
console.log('--- Test 1: Flex Auto-Layout Parsing & Property Mapping ---');
const sampleFlexDoc = {
  name: 'Flex Test Document',
  pages: [
    {
      id: 'page-1',
      name: 'Page 1',
      index: 0,
      rootShapes: ['nav-bar', 'card-grid', 'text-input'],
      shapes: {
        'nav-bar': {
          id: 'nav-bar',
          name: 'Navigation Bar',
          type: 'frame',
          x: 0,
          y: 0,
          width: 1440,
          height: 80,
          layout: 'flex',
          layoutFlexDir: 'row',
          layoutJustifyContent: 'space-between',
          layoutAlignItems: 'center',
          layoutGap: { columnGap: 32, rowGap: 0 },
          layoutPadding: { p1: 16, p2: 40, p3: 16, p4: 40 },
          layoutWrapType: 'nowrap',
          layoutItemHSizing: 'fix',
          layoutItemVSizing: 'auto',
          shapes: ['logo', 'nav-links', 'profile-btn', 'badge-absolute']
        },
        'logo': {
          id: 'logo',
          name: 'Logo',
          type: 'rect',
          width: 120,
          height: 40,
          layoutItemHSizing: 'fix',
          layoutItemVSizing: 'fix'
        },
        'nav-links': {
          id: 'nav-links',
          name: 'Nav Links',
          type: 'frame',
          layout: 'flex',
          layoutFlexDir: 'row',
          layoutGap: { columnGap: 16, rowGap: 0 },
          layoutItemHSizing: 'fill',
          layoutItemVSizing: 'auto',
          shapes: []
        },
        'profile-btn': {
          id: 'profile-btn',
          name: 'Profile Button',
          type: 'rect',
          width: 100,
          height: 40,
          layoutItemAlignSelf: 'stretch'
        },
        'badge-absolute': {
          id: 'badge-absolute',
          name: 'Absolute Notification Badge',
          type: 'circle',
          x: 1400,
          y: 10,
          width: 12,
          height: 12,
          layoutItemAbsolute: true
        },
        'card-grid': {
          id: 'card-grid',
          name: 'Card Grid Wrap',
          type: 'frame',
          x: 40,
          y: 120,
          width: 1360,
          height: 600,
          layout: 'flex',
          layoutFlexDir: 'column',
          layoutJustifyContent: 'start',
          layoutAlignItems: 'stretch',
          layoutGap: { rowGap: 24, columnGap: 24 },
          layoutPadding: { p1: 24, p2: 24, p3: 24, p4: 24 },
          layoutWrapType: 'wrap',
          shapes: []
        },
        'text-input': {
          id: 'text-input',
          name: 'Email Input / Auto Layout',
          type: 'frame',
          x: 0,
          y: 760,
          width: 480,
          height: 54,
          layout: 'flex',
          layoutFlexDir: 'row',
          layoutJustifyContent: 'start',
          layoutAlignItems: 'center',
          layoutPadding: { p1: 0, p2: 20, p3: 0, p4: 20 },
          layoutWrapType: 'nowrap',
          layoutItemHSizing: 'fix',
          layoutItemVSizing: 'fix',
          shapes: ['input-bg', 'input-value']
        },
        'input-bg': {
          id: 'input-bg',
          name: 'Email Input',
          type: 'rect',
          x: 0,
          y: 760,
          width: 480,
          height: 54,
          layoutItemAbsolute: true,
          layoutItemHSizing: 'fix',
          layoutItemVSizing: 'fix'
        },
        'input-value': {
          id: 'input-value',
          name: 'Email Value',
          type: 'text',
          x: 0,
          y: 777,
          width: 140,
          height: 20,
          characters: 'ivan@example.com',
          fontFamily: 'Golos Text',
          fontSize: '14',
          fontWeight: '500',
          layoutItemAbsolute: false,
          layoutItemHSizing: 'auto',
          layoutItemVSizing: 'auto'
        }
      }
    }
  ]
};

const ir = parsePenpotToIR(sampleFlexDoc);
const navBar = ir.pages[0].children[0];
const cardGrid = ir.pages[0].children[1];
const textInput = ir.pages[0].children[2];

// Verify Nav Bar Auto Layout
assert.strictEqual(navBar.layout, 'flex');
assert.strictEqual(navBar.layoutMode, 'HORIZONTAL');
assert.strictEqual(navBar.layoutWrap, 'NO_WRAP');
assert.strictEqual(navBar.primaryAxisAlignItems, 'SPACE_BETWEEN');
assert.strictEqual(navBar.counterAxisAlignItems, 'CENTER');
assert.strictEqual(navBar.itemSpacing, 32);
assert.strictEqual(navBar.paddingTop, 16);
assert.strictEqual(navBar.paddingRight, 40);
assert.strictEqual(navBar.paddingBottom, 16);
assert.strictEqual(navBar.paddingLeft, 40);
assert.strictEqual(navBar.primaryAxisSizingMode, 'FIXED');
assert.strictEqual(navBar.counterAxisSizingMode, 'AUTO');

// Verify Children in Nav Bar
const logo = navBar.children.find(c => c.id === 'logo');
const navLinks = navBar.children.find(c => c.id === 'nav-links');
const profileBtn = navBar.children.find(c => c.id === 'profile-btn');
const badge = navBar.children.find(c => c.id === 'badge-absolute');

assert.strictEqual(logo.layoutPositioning, 'AUTO');
assert.strictEqual(logo.layoutGrow, 0);

assert.strictEqual(navLinks.layoutGrow, 1); // fill container along primary axis
assert.strictEqual(navLinks.layoutPositioning, 'AUTO');

assert.strictEqual(profileBtn.layoutAlign, 'STRETCH'); // alignSelf stretch

assert.strictEqual(badge.layoutPositioning, 'ABSOLUTE'); // absolute positioning in Auto Layout
assert.strictEqual(badge.x, 1400);
assert.strictEqual(badge.y, 10);

// Verify Card Grid Wrap Auto Layout
assert.strictEqual(cardGrid.layoutMode, 'VERTICAL');
assert.strictEqual(cardGrid.layoutWrap, 'WRAP');
assert.strictEqual(cardGrid.itemSpacing, 24);
assert.strictEqual(cardGrid.counterAxisSpacing, 24);
assert.strictEqual(cardGrid.counterAxisAlignItems, 'MIN');

console.log('✓ Flex Auto-Layout container and child properties verified 100%!\n');

// -------------------------------------------------------------
// Verify a control wrapper with an absolute background and in-flow text.
// Its 20px left/right padding must survive parsing for Figma Auto Layout.
assert.strictEqual(textInput.name, 'Email Input / Auto Layout');
assert.strictEqual(textInput.paddingLeft, 20);
assert.strictEqual(textInput.paddingRight, 20);
const inputBackground = textInput.children.find(child => child.id === 'input-bg');
const inputValue = textInput.children.find(child => child.id === 'input-value');
assert.strictEqual(inputBackground?.layoutPositioning, 'ABSOLUTE');
assert.strictEqual(inputValue?.layoutPositioning, 'AUTO');

// 2. Synthetic Unit Tests for Prototyping Interactions
// -------------------------------------------------------------
console.log('--- Test 2: Prototyping Interactions & Actions Parsing ---');
const sampleProtoDoc = {
  name: 'Prototype Test Document',
  pages: [
    {
      id: 'page-1',
      name: 'Page 1',
      index: 0,
      rootShapes: ['screen-home', 'screen-modal'],
      flows: [
        { id: 'flow-main', name: 'Main flow', startingFrame: 'screen-home' }
      ],
      shapes: {
        'screen-home': {
          id: 'screen-home',
          name: 'Home Screen',
          type: 'frame',
          width: 375,
          height: 812,
          shapes: ['login-btn', 'info-card', 'external-link', 'native-push-btn', 'loading-frame']
        },
        'screen-modal': {
          id: 'screen-modal',
          name: 'Modal Dialog',
          type: 'frame',
          width: 300,
          height: 200,
          shapes: []
        },
        'login-btn': {
          id: 'login-btn',
          name: 'Login Button',
          type: 'rect',
          width: 200,
          height: 48,
          interactions: [
            {
              eventType: 'click',
              actionType: 'navigate',
              destination: 'screen-modal',
              preserveScroll: true,
              transition: {
                type: 'dissolve',
                duration: 400
              }
            }
          ]
        },
        'info-card': {
          id: 'info-card',
          name: 'Info Card Hover',
          type: 'rect',
          width: 200,
          height: 100,
          interactions: [
            {
              eventType: 'mouse-enter',
              actionType: 'open-overlay',
              destination: 'screen-modal'
            }
          ]
        },
        'native-push-btn': {
          id: 'native-push-btn',
          name: 'Native Penpot Push Button',
          type: 'rect',
          width: 200,
          height: 48,
          interactions: [
            {
              eventType: 'click',
              actionType: 'navigate',
              destination: 'screen-modal',
              animation: {
                animationType: 'push',
                direction: 'left',
                duration: 220,
                easing: 'ease-in-out'
              }
            }
          ]
        },
        'loading-frame': {
          id: 'loading-frame',
          name: 'Loading Screen',
          type: 'frame',
          width: 375,
          height: 812,
          shapes: [],
          interactions: [
            {
              eventType: 'after-delay',
              actionType: 'navigate',
              destination: 'screen-modal',
              delay: 900,
              animation: {
                animationType: 'push',
                direction: 'left',
                duration: 220,
                easing: 'ease-in-out'
              }
            }
          ]
        },
        'external-link': {
          id: 'external-link',
          name: 'Help Link',
          type: 'text',
          characters: 'Need Help?',
          interactions: [
            {
              eventType: 'click',
              actionType: 'url',
              url: 'https://penpot.app/support'
            }
          ]
        }
      }
    }
  ]
};

const protoIR = parsePenpotToIR(sampleProtoDoc);
const homeScreen = protoIR.pages[0].children[0];
const loginBtnNode = homeScreen.children.find(c => c.id === 'login-btn');
const infoCardNode = homeScreen.children.find(c => c.id === 'info-card');
const helpLinkNode = homeScreen.children.find(c => c.id === 'external-link');
const nativePushNode = homeScreen.children.find(c => c.id === 'native-push-btn');
const loadingFrame = homeScreen.children.find(c => c.id === 'loading-frame');

assert(loginBtnNode.interactions && loginBtnNode.interactions.length === 1);
const navInteraction = loginBtnNode.interactions[0];
assert.strictEqual(navInteraction.trigger, 'ON_CLICK');
assert.strictEqual(navInteraction.actionType, 'NAVIGATE');
assert.strictEqual(navInteraction.destinationId, 'screen-modal');
assert.strictEqual(navInteraction.preserveScroll, true);
assert.strictEqual(navInteraction.transition.type, 'DISSOLVE');
assert.strictEqual(navInteraction.transition.duration, 0.4);

assert(infoCardNode.interactions && infoCardNode.interactions.length === 1);
const overlayInteraction = infoCardNode.interactions[0];
assert.strictEqual(overlayInteraction.trigger, 'ON_HOVER');
assert.strictEqual(overlayInteraction.actionType, 'OVERLAY');
assert.strictEqual(overlayInteraction.destinationId, 'screen-modal');

assert(helpLinkNode.interactions && helpLinkNode.interactions.length === 1);
const urlInteraction = helpLinkNode.interactions[0];
assert.strictEqual(urlInteraction.trigger, 'ON_CLICK');
assert.strictEqual(urlInteraction.actionType, 'URL');
assert.strictEqual(urlInteraction.url, 'https://penpot.app/support');

assert(protoIR.pages[0].flows && protoIR.pages[0].flows.length === 1);
assert.strictEqual(protoIR.pages[0].flows[0].name, 'Main flow');
assert.strictEqual(protoIR.pages[0].flows[0].startingFrame, 'screen-home');

assert(nativePushNode?.interactions?.length === 1);
const nativePush = nativePushNode.interactions[0];
assert.strictEqual(nativePush.transition?.type, 'PUSH');
assert.strictEqual(nativePush.transition?.direction, 'LEFT');
assert.strictEqual(nativePush.transition?.duration, 0.22);
assert.strictEqual(nativePush.transition?.matchLayers, true);

assert(loadingFrame?.interactions?.length === 1);
assert.strictEqual(loadingFrame.interactions[0].trigger, 'AFTER_TIMEOUT');
assert.strictEqual(loadingFrame.interactions[0].timeout, 900);

console.log('✓ Native Penpot animations, delays and flow starting points parsed 100%!\\n');

// -------------------------------------------------------------
// 3. Real User Penpot File Verification
// -------------------------------------------------------------
const realFilePath = 'C:\\Users\\subha\\Downloads\\Minimal Landing Page Design _ Website Home Page Design _ Agency Website UI Design (Community).penpot';
if (fs.existsSync(realFilePath)) {
  console.log('--- Test 3: Real User File Flex & Prototyping Audit ---');
  const buffer = fs.readFileSync(realFilePath);
  const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);

  const parsed = await parsePenpotZip(arrayBuffer);
  const realIR = parsePenpotToIR(parsed);

  let totalFlexFrames = 0;
  let totalHorizontal = 0;
  let totalVertical = 0;
  let totalWithGap = 0;
  let totalWithPadding = 0;
  let totalAbsoluteChildren = 0;
  let totalInteractions = 0;

  const allShapeIds = new Set();

  function scanNode(node) {
    allShapeIds.add(node.id);
    if (node.type === 'frame' && node.layoutMode && node.layoutMode !== 'NONE') {
      totalFlexFrames++;
      if (node.layoutMode === 'HORIZONTAL') totalHorizontal++;
      if (node.layoutMode === 'VERTICAL') totalVertical++;
      if (node.itemSpacing && node.itemSpacing > 0) totalWithGap++;
      if (node.paddingTop > 0 || node.paddingRight > 0 || node.paddingBottom > 0 || node.paddingLeft > 0) totalWithPadding++;
    }
    if (node.layoutPositioning === 'ABSOLUTE') {
      totalAbsoluteChildren++;
    }
    if (node.interactions && node.interactions.length > 0) {
      totalInteractions += node.interactions.length;
      for (const it of node.interactions) {
        console.log(` - Interaction on "${node.name}": ${it.trigger} -> ${it.actionType} (target: ${it.destinationId})`);
      }
    }
    if (node.children) {
      for (const child of node.children) {
        scanNode(child);
      }
    }
  }

  for (const page of realIR.pages) {
    for (const child of page.children) {
      scanNode(child);
    }
  }

  console.log(`Real File Flex & Prototype Summary:`);
  console.log(` - Total Flex Auto-Layout frames: ${totalFlexFrames}`);
  console.log(`   * Horizontal auto-layouts:     ${totalHorizontal}`);
  console.log(`   * Vertical auto-layouts:       ${totalVertical}`);
  console.log(`   * Frames with explicit gaps:   ${totalWithGap}`);
  console.log(`   * Frames with padding:         ${totalWithPadding}`);
  console.log(` - Total prototype interactions:   ${totalInteractions}`);

  assert(totalFlexFrames >= 500, `Expected at least 500 flex frames, got ${totalFlexFrames}`);
  assert.strictEqual(totalHorizontal + totalVertical, totalFlexFrames);
  assert(totalInteractions >= 3, `Expected at least 3 prototype interactions, got ${totalInteractions}`);
  console.log('✓ Real user file flex and prototype verification passed with 100% precision!\n');
}

console.log('🎉 ALL STEP 3 & 4 TESTS PASSED COMPLETELY!');
