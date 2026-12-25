import assert from 'node:assert/strict';
import { parsePenpotDesignTokens } from '../src/core/designTokens.ts';
import { parsePenpotToIR } from '../src/core/parser.ts';

const rawTokens = {
  sets: {
    base: {
      id: 'set-base',
      name: 'Base',
      tokens: {
        color: {
          background: {
            id: 'token-background',
            name: 'color.background',
            type: 'color',
            value: '#ffffff'
          },
          text: {
            primary: {
              id: 'token-text',
              name: 'color.text-primary',
              type: 'color',
              value: '#10121a'
            }
          }
        },
        spacing: {
          4: {
            id: 'token-space-4',
            name: 'space.4',
            type: 'spacing',
            value: '16'
          }
        },
        typography: {
          body: {
            id: 'token-body',
            name: 'typography.body',
            type: 'typography',
            value: {
              fontFamily: 'Golos Text',
              fontSize: '17',
              fontWeight: '400',
              lineHeight: '1.55',
              letterSpacing: '0'
            }
          }
        }
      }
    },
    dark: {
      id: 'set-dark',
      name: 'Dark overrides',
      tokens: {
        color: {
          background: {
            id: 'token-background-dark',
            name: 'color.background',
            type: 'color',
            value: '#10121a'
          }
        }
      }
    }
  },
  themes: {
    light: { id: 'theme-light', name: 'Light', group: 'Color scheme', sets: ['base'] },
    dark: { id: 'theme-dark', name: 'Dark', group: 'Color scheme', sets: ['base', 'dark'] }
  },
  activeThemes: ['light']
};

const designSystem = parsePenpotDesignTokens(rawTokens);

const nativePenpotExport = {
  Investments: {
    color: {
      background: { $value: '#eef3ea', $type: 'color' },
      surface: { $value: '#ffffff', $type: 'color' }
    },
    typography: {
      body: {
        $value: {
          fontFamilies: ['Golos Text', 'sans-serif'],
          fontSizes: '17',
          fontWeights: '400',
          lineHeights: '1.55',
          letterSpacing: '0',
          textCase: 'none',
          textDecoration: 'none'
        },
        $type: 'typography'
      }
    },
    radius: {
      card: { $value: '24', $type: 'borderRadius' }
    }
  },
  'Dark Theme': {
    color: {
      background: { $value: '#10121a', $type: 'color' },
      surface: { $value: '#191d28', $type: 'color' }
    }
  },
  $themes: [
    {
      id: 'theme-light',
      name: 'Light',
      group: 'Color scheme',
      selectedTokenSets: { Investments: 'enabled' }
    },
    {
      id: 'theme-dark',
      name: 'Dark',
      group: 'Color scheme',
      selectedTokenSets: { Investments: 'enabled', 'Dark Theme': 'enabled' }
    }
  ],
  $metadata: {
    tokenSetOrder: ['Investments', 'Dark Theme'],
    activeThemes: ['Color scheme/Dark'],
    activeSets: ['Investments', 'Dark Theme']
  }
};

const nativeDesignSystem = parsePenpotDesignTokens(nativePenpotExport);
assert.deepEqual(nativeDesignSystem.tokenSets.map(set => set.key), ['Investments', 'Dark Theme']);
assert.equal(nativeDesignSystem.tokenSets[0].tokens.length, 4);
assert.equal(nativeDesignSystem.tokenSets[1].tokens.length, 2);
assert.deepEqual(nativeDesignSystem.activeThemes, ['Color scheme/Dark']);

const nativeBackground = nativeDesignSystem.tokenSets[0].tokens.find(token => token.path === 'color.background');
assert.equal(nativeBackground?.type, 'color');
assert.equal(nativeBackground?.value, '#eef3ea');

const nativeTypography = nativeDesignSystem.tokenSets[0].tokens.find(token => token.path === 'typography.body');
assert.equal(nativeTypography?.type, 'typography');
assert.deepEqual(nativeTypography?.value.fontFamilies, ['Golos Text', 'sans-serif']);
assert.equal(nativeTypography?.value.fontSizes, '17');
assert.equal(nativeTypography?.value.fontWeights, '400');
assert.equal(nativeTypography?.value.lineHeights, '1.55');

const nativeDarkTheme = nativeDesignSystem.themes.find(theme => theme.key === 'Color scheme/Dark');
assert.deepEqual(nativeDarkTheme?.sets, ['Investments', 'Dark Theme']);

assert.equal(designSystem.tokenSets.length, 2);
assert.equal(designSystem.themes.length, 2);
assert.deepEqual(designSystem.activeThemes, ['light']);

const base = designSystem.tokenSets.find(set => set.key === 'base');
assert.ok(base);
assert.equal(base.tokens.length, 4);

const background = base.tokens.find(token => token.name === 'color.background');
assert.ok(background);
assert.equal(background.type, 'color');
assert.equal(background.value, '#ffffff');
assert.ok(background.aliases.includes('color.background'));

const spacing = base.tokens.find(token => token.name === 'space.4');
assert.ok(spacing);
assert.equal(spacing.type, 'spacing');
assert.equal(spacing.value, '16');

const typography = base.tokens.find(token => token.name === 'typography.body');
assert.ok(typography);
assert.equal(typography.type, 'typography');
assert.equal(typography.value.fontFamily, 'Golos Text');

const darkTheme = designSystem.themes.find(theme => theme.key === 'dark');
assert.deepEqual(darkTheme?.sets, ['base', 'dark']);

// Applied token bindings must survive the Penpot -> IR conversion.
const ir = parsePenpotToIR({
  name: 'Token test',
  pages: [{
    id: 'page-1',
    name: 'Page 1',
    index: 0,
    rootShapes: ['frame-1'],
    shapes: {
      'frame-1': {
        id: 'frame-1',
        name: 'Frame',
        type: 'frame',
        x: 0,
        y: 0,
        width: 100,
        height: 100,
        shapes: ['rect-1']
      },
      'rect-1': {
        id: 'rect-1',
        name: 'Card',
        type: 'rect',
        x: 10,
        y: 10,
        width: 80,
        height: 80,
        appliedTokens: {
          fill: 'color.surface',
          strokeColor: 'color.border',
          r1: 'radius.card'
        }
      }
    }
  }],
  stats: {
    pageCount: 1, boardCount: 1, shapeCount: 2, rectCount: 1, circleCount: 0,
    pathCount: 0, textCount: 0, groupCount: 0, componentCount: 0,
    distinctFonts: [], imageAssetCount: 0
  },
  mediaAssets: {},
  designSystem
});

const card = ir.pages[0].children[0].type === 'frame'
  ? ir.pages[0].children[0].children[0]
  : undefined;
assert.equal(card?.appliedTokens?.fill, 'color.surface');
assert.equal(card?.appliedTokens?.strokeColor, 'color.border');
assert.equal(ir.designSystem?.tokenSets.length, 2);
assert.equal(ir.designSystem?.typographies.length, 0);

console.log('✓ Penpot design token catalog and applied token bindings parsed successfully.');
