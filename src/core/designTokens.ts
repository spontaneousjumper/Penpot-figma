import type {
  PenpotDesignSystem,
  PenpotDesignToken,
  PenpotTheme,
  PenpotTokenSet
} from '../../ui-src/types';

type JsonRecord = Record<string, unknown>;

const TOKEN_TYPE_ALIASES: Record<string, string> = {
  color: 'color',
  dimension: 'dimension',
  dimensions: 'dimension',
  spacing: 'spacing',
  sizing: 'sizing',
  borderradius: 'borderRadius',
  'border-radius': 'borderRadius',
  borderwidth: 'borderWidth',
  'border-width': 'borderWidth',
  fontfamilies: 'fontFamilies',
  fontfamily: 'fontFamilies',
  'font-family': 'fontFamilies',
  fontsizes: 'fontSizes',
  fontsize: 'fontSizes',
  'font-size': 'fontSizes',
  fontweights: 'fontWeights',
  fontweight: 'fontWeights',
  'font-weight': 'fontWeights',
  letterspacing: 'letterSpacing',
  'letter-spacing': 'letterSpacing',
  lineheights: 'lineHeights',
  lineheight: 'lineHeights',
  'line-height': 'lineHeights',
  typography: 'typography',
  shadow: 'shadow',
  boxshadow: 'shadow',
  opacity: 'opacity',
  number: 'number',
  rotation: 'rotation',
  textcase: 'textCase',
  'text-case': 'textCase',
  textdecoration: 'textDecoration',
  'text-decoration': 'textDecoration',
  string: 'string',
  boolean: 'boolean'
};

function isRecord(value: unknown): value is JsonRecord {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim() ? value : fallback;
}

function normalizeTokenType(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const key = value.replace(/^\$/, '').trim();
  return TOKEN_TYPE_ALIASES[key.toLowerCase()] || TOKEN_TYPE_ALIASES[key] || key || undefined;
}

function tokenValue(node: JsonRecord): unknown {
  if (Object.prototype.hasOwnProperty.call(node, '$value')) return node.$value;
  return node.value;
}

function hasTokenValue(node: JsonRecord): boolean {
  return Object.prototype.hasOwnProperty.call(node, '$value') ||
    Object.prototype.hasOwnProperty.call(node, 'value');
}

function unique(values: string[]): string[] {
  return Array.from(new Set(values.filter(Boolean)));
}

function flattenTokenTree(
  value: unknown,
  path: string[],
  inheritedType: string | undefined,
  output: PenpotDesignToken[]
): void {
  if (Array.isArray(value)) {
    value.forEach((item, index) => flattenTokenTree(item, [...path, String(index)], inheritedType, output));
    return;
  }

  if (!isRecord(value)) return;

  const explicitType = normalizeTokenType(value.$type ?? value.type);
  const type = explicitType || inheritedType;

  if (hasTokenValue(value) && type) {
    const leafName = asString(value.name, path[path.length - 1] || 'token');
    const fullPath = path.join('.');
    const aliases = unique([
      leafName,
      fullPath,
      path.slice(1).join('.'),
      type && leafName ? `${type}.${leafName}` : ''
    ]);
    const token: PenpotDesignToken = {
      id: typeof value.id === 'string' ? value.id : undefined,
      name: leafName,
      type,
      value: tokenValue(value),
      path: fullPath || leafName,
      aliases,
      description: asString(value.description ?? value.$description) || undefined
    };
    output.push(token);
    return;
  }

  for (const [key, child] of Object.entries(value)) {
    if (key === 'id' || key === 'name' || key === 'description' ||
        key === '$description' || key === 'modifiedAt' || key === 'modified-at') {
      continue;
    }

    if (key === 'tokens') {
      flattenTokenTree(child, path, type, output);
      continue;
    }

    if (key.startsWith('$')) continue;
    const childType = normalizeTokenType(key) || type;
    flattenTokenTree(child, [...path, key], childType, output);
  }
}

function normalizeSetReferences(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === 'string');
  }
  if (isRecord(value)) {
    return Object.keys(value);
  }
  return [];
}

/**
 * Converts the token catalog stored in files/{file-id}/tokens.json into a
 * predictable representation. Supports Penpot's nested token tree as well
 * as Design Tokens Community Group ($type/$value) leaves.
 */
export function parsePenpotDesignTokens(raw: unknown): PenpotDesignSystem {
  const source = isRecord(raw) ? raw : {};
  const rawSets = isRecord(source.sets) ? source.sets : {};
  const tokenSets: PenpotTokenSet[] = Object.entries(rawSets).map(([key, setValue]) => {
    const set = isRecord(setValue) ? setValue : {};
    const tokens: PenpotDesignToken[] = [];
    flattenTokenTree(set.tokens ?? {}, [], undefined, tokens);

    return {
      key,
      id: typeof set.id === 'string' ? set.id : undefined,
      name: asString(set.name, key),
      tokens
    };
  });

  const rawThemes = isRecord(source.themes) ? source.themes : {};
  const themes: PenpotTheme[] = Object.entries(rawThemes).map(([key, themeValue]) => {
    const theme = isRecord(themeValue) ? themeValue : {};
    return {
      key,
      id: typeof theme.id === 'string' ? theme.id : undefined,
      name: asString(theme.name, key),
      group: asString(theme.group) || undefined,
      sets: normalizeSetReferences(theme.sets)
    };
  });

  const activeThemes = normalizeSetReferences(source.activeThemes);
  return {
    tokenSets,
    themes,
    activeThemes,
    typographies: []
  };
}
