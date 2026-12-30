import type {
  IRDesignSystem,
  IRDesignToken,
  IRNode,
  IRPageNode,
  IRTypographyStyle
} from '../core/ir';
import { getFigmaFontCandidates } from '../core/font';

type FigmaVariableType = 'COLOR' | 'FLOAT' | 'STRING' | 'BOOLEAN';
type VariableValue = RGBA | number | string | boolean;

interface ThemeMode {
  name: string;
  setKeys: string[];
  active: boolean;
  tokensByPath: Map<string, IRDesignToken>;
  tokensByAlias: Map<string, IRDesignToken>;
}

export interface DesignSystemImportResult {
  variablesByAlias: Map<string, Variable>;
  textStylesByAlias: Map<string, TextStyle>;
  variablesCreated: number;
  textStylesCreated: number;
}

const COMPOSITE_TYPOGRAPHY_FIELDS: Record<string, string> = {
  fontfamily: 'fontFamilies',
  fontfamilies: 'fontFamilies',
  'font-family': 'fontFamilies',
  fontsize: 'fontSizes',
  fontsizes: 'fontSizes',
  'font-size': 'fontSizes',
  fontweight: 'fontWeights',
  fontweights: 'fontWeights',
  'font-weight': 'fontWeights',
  fontstyle: 'string',
  'font-style': 'string',
  lineheight: 'lineHeights',
  lineheights: 'lineHeights',
  'line-height': 'lineHeights',
  letterspacing: 'letterSpacing',
  'letter-spacing': 'letterSpacing'
};

const FLOAT_TOKEN_TYPES = new Set([
  'dimension', 'dimensions', 'spacing', 'sizing', 'borderRadius', 'borderWidth',
  'fontSizes', 'fontWeights', 'lineHeights', 'letterSpacing', 'number',
  'opacity', 'rotation'
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function unique(values: string[]): string[] {
  return Array.from(new Set(values.filter(Boolean)));
}

function expandToken(token: IRDesignToken): IRDesignToken[] {
  if (token.type !== 'typography' || !isRecord(token.value)) return [token];

  const expanded: IRDesignToken[] = [];
  for (const [field, value] of Object.entries(token.value)) {
    const normalizedField = field.toLowerCase().replace(/[-_]/g, '');
    const fieldType = COMPOSITE_TYPOGRAPHY_FIELDS[field] ||
      COMPOSITE_TYPOGRAPHY_FIELDS[field.toLowerCase()];
    const normalizedValue = normalizedField === 'lineheight'
      ? normalizeLineHeightVariableValue(value, token.value.fontSizes ?? token.value.fontSize)
      : normalizedField === 'fontstyle'
        ? normalizeFontStyleValue(value)
        : value;
    if (!fieldType) continue;

    const aliases = token.aliases.flatMap(alias => [`${alias}.${field}`, `${alias}.${field.replace(/[A-Z]/g, m => `-${m.toLowerCase()}`)}`]);
    const path = `${token.path}.${field}`;
    expanded.push({
      id: token.id,
      name: `${token.name}.${field}`,
      type: fieldType,
      value: normalizedValue,
      path,
      aliases: unique([...aliases, path, `${token.name}.${field}`]),
      description: token.description
    });
  }
  return expanded.length > 0 ? expanded : [token];
}

function normalizeLineHeightVariableValue(value: unknown, fontSize: unknown): unknown {
  const numeric = parseNumber(value);
  if (numeric === undefined) return value;

  const raw = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (raw.endsWith('%') || raw.endsWith('px')) return numeric;
  if (numeric > 0 && numeric <= 3) {
    const size = parseNumber(fontSize);
    return size !== undefined ? numeric * size : numeric;
  }
  return numeric;
}

function normalizeFontStyleValue(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const normalized = value.trim().toLowerCase();
  if (normalized === 'normal' || normalized === 'regular') return 'Regular';
  if (normalized === 'italic') return 'Italic';
  return value;
}

function setForReference(
  reference: string,
  sets: IRDesignSystem['tokenSets']
): string | undefined {
  return sets.find(set =>
    set.key === reference || set.id === reference || set.name === reference
  )?.key;
}

function isActiveTheme(theme: IRDesignSystem['themes'][number], activeThemes: string[]): boolean {
  return activeThemes.some(active =>
    active === theme.key || active === theme.id || active === theme.name
  );
}

function buildThemeModes(system: IRDesignSystem, warnings: string[]): ThemeMode[] {
  if (system.themes.length === 0) {
    const setKeys = system.tokenSets.map(set => set.key);
    const context = buildThemeTokenContext(system, setKeys);
    return [{
      name: 'Default',
      setKeys,
      active: true,
      tokensByPath: context.byPath,
      tokensByAlias: context.byAlias
    }];
  }

  const groups = new Map<string, IRDesignSystem['themes']>();
  for (const theme of system.themes) {
    const group = theme.group || 'Theme';
    const current = groups.get(group) || [];
    current.push(theme);
    groups.set(group, current);
  }

  const options = Array.from(groups.entries()).map(([group, themes]) => ({
    group,
    themes: [...themes].sort((a, b) => Number(isActiveTheme(b, system.activeThemes)) - Number(isActiveTheme(a, system.activeThemes)))
  }));

  let combinations: Array<IRDesignSystem['themes']> = [[]];
  for (const group of options) {
    const next: Array<IRDesignSystem['themes']> = [];
    for (const combination of combinations) {
      for (const theme of group.themes) next.push([...combination, theme]);
    }
    combinations = next;
  }

  combinations.sort((a, b) =>
    Number(b.every(theme => isActiveTheme(theme, system.activeThemes))) -
    Number(a.every(theme => isActiveTheme(theme, system.activeThemes)))
  );

  if (combinations.length > 12) {
    warnings.push(`The Penpot file defines ${combinations.length} theme combinations; only the first 12 will be imported as Figma modes.`);
    combinations = combinations.slice(0, 12);
  }

  return combinations.map(combination => {
    const setKeys: string[] = [];
    for (const theme of combination) {
      for (const reference of theme.sets) {
        const key = setForReference(reference, system.tokenSets);
        if (key && !setKeys.includes(key)) setKeys.push(key);
      }
    }
    if (setKeys.length === 0) {
      for (const set of system.tokenSets) setKeys.push(set.key);
    }

    const context = buildThemeTokenContext(system, setKeys);
    const name = combination.length === 1
      ? combination[0].name
      : combination.map(theme => theme.name).join(' · ');
    return {
      name: name || 'Default',
      setKeys,
      active: combination.every(theme => isActiveTheme(theme, system.activeThemes)),
      tokensByPath: context.byPath,
      tokensByAlias: context.byAlias
    };
  });
}

function buildThemeTokenContext(
  system: IRDesignSystem,
  setKeys: string[]
): { byPath: Map<string, IRDesignToken>; byAlias: Map<string, IRDesignToken> } {
  const byPath = new Map<string, IRDesignToken>();
  const byAlias = new Map<string, IRDesignToken>();

  for (const key of setKeys) {
    const set = system.tokenSets.find(candidate => candidate.key === key);
    if (!set) continue;
    for (const sourceToken of set.tokens) {
      for (const token of expandToken(sourceToken)) {
        byPath.set(token.path, token);
        byAlias.set(token.name, token);
        byAlias.set(token.path, token);
        for (const alias of token.aliases) byAlias.set(alias, token);
      }
    }
  }

  return { byPath, byAlias };
}

function resolveTokenValue(
  value: unknown,
  byAlias: Map<string, IRDesignToken>,
  visiting = new Set<string>()
): unknown {
  if (typeof value === 'string') {
    const exactReference = value.match(/^\{([^{}]+)\}$/);
    if (exactReference) {
      const reference = exactReference[1];
      const token = byAlias.get(reference);
      if (!token || visiting.has(token.path)) return value;
      const next = new Set(visiting);
      next.add(token.path);
      return resolveTokenValue(token.value, byAlias, next);
    }

    return value.replace(/\{([^{}]+)\}/g, (match, reference: string) => {
      const token = byAlias.get(reference);
      if (!token || visiting.has(token.path)) return match;
      const resolved = resolveTokenValue(token.value, byAlias, new Set([...visiting, token.path]));
      return typeof resolved === 'string' || typeof resolved === 'number'
        ? String(resolved)
        : match;
    });
  }

  if (Array.isArray(value)) {
    return value.map(item => resolveTokenValue(item, byAlias, visiting));
  }

  if (isRecord(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [key, resolveTokenValue(child, byAlias, visiting)])
    );
  }

  return value;
}

function variableTypeForToken(token: IRDesignToken): FigmaVariableType | undefined {
  if (token.type === 'color') return 'COLOR';
  if (FLOAT_TOKEN_TYPES.has(token.type)) return 'FLOAT';
  if (token.type === 'fontFamilies' || token.type === 'string') return 'STRING';
  if (token.type === 'boolean') return 'BOOLEAN';
  return undefined;
}

function parseFontWeight(value: unknown): number | undefined {
  const numeric = parseNumber(value);
  if (numeric !== undefined) return numeric;
  if (typeof value !== 'string') return undefined;

  const normalized = value.trim().toLowerCase().replace(/[ _-]+/g, '');
  const aliases: Record<string, number> = {
    thin: 100,
    hairline: 100,
    extralight: 200,
    ultralight: 200,
    light: 300,
    regular: 400,
    normal: 400,
    book: 400,
    medium: 500,
    semibold: 600,
    demibold: 600,
    bold: 700,
    extrabold: 800,
    ultrabold: 800,
    black: 900,
    heavy: 900
  };
  return aliases[normalized];
}

function parseNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (isRecord(value) && Object.prototype.hasOwnProperty.call(value, 'value')) {
    return parseNumber(value.value);
  }
  if (typeof value === 'string') {
    const parsed = Number.parseFloat(value.trim());
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

function parseColor(value: unknown): RGBA | undefined {
  if (isRecord(value)) {
    if (typeof value.color === 'string') return parseColor(value.color);
    if (typeof value.hex === 'string') return parseColor(value.hex);
    if (typeof value.r === 'number' && typeof value.g === 'number' && typeof value.b === 'number') {
      return {
        r: value.r > 1 ? value.r / 255 : value.r,
        g: value.g > 1 ? value.g / 255 : value.g,
        b: value.b > 1 ? value.b / 255 : value.b,
        a: typeof value.a === 'number' ? value.a : 1
      };
    }
    return undefined;
  }

  if (typeof value !== 'string') return undefined;
  let hex = value.trim().replace(/^#/, '');
  if (hex.length === 3 || hex.length === 4) {
    hex = hex.split('').map(char => char + char).join('');
  }
  if (!/^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(hex)) return undefined;

  const r = Number.parseInt(hex.slice(0, 2), 16) / 255;
  const g = Number.parseInt(hex.slice(2, 4), 16) / 255;
  const b = Number.parseInt(hex.slice(4, 6), 16) / 255;
  const a = hex.length === 8 ? Number.parseInt(hex.slice(6, 8), 16) / 255 : 1;
  return { r, g, b, a };
}

function toFigmaValue(token: IRDesignToken, mode: ThemeMode): VariableValue | undefined {
  const value = resolveTokenValue(token.value, mode.tokensByAlias);
  const variableType = variableTypeForToken(token);

  if (variableType === 'COLOR') return parseColor(value);
  if (variableType === 'FLOAT') {
    if (token.type === 'fontWeights') {
      return parseFontWeight(value);
    }
    return parseNumber(value);
  }
  if (variableType === 'BOOLEAN') return typeof value === 'boolean' ? value : undefined;
  if (variableType === 'STRING') {
    if (token.type === 'fontFamilies' && Array.isArray(value)) {
      const firstFamily = value.find(item => typeof item === 'string' && item.trim());
      return typeof firstFamily === 'string' ? firstFamily : undefined;
    }
    if (typeof value === 'string') return value;
    return value === undefined || value === null ? undefined : JSON.stringify(value);
  }
  return undefined;
}

function figmaVariableName(path: string): string {
  return path.split('.').map(part => part.trim()).filter(Boolean).join('/');
}

function buildVariableSpecs(system: IRDesignSystem): Map<string, IRDesignToken> {
  const specs = new Map<string, IRDesignToken>();
  for (const set of system.tokenSets) {
    for (const sourceToken of set.tokens) {
      for (const token of expandToken(sourceToken)) {
        if (variableTypeForToken(token)) specs.set(token.path, token);
      }
    }
  }
  return specs;
}

async function ensureCollection(name: string): Promise<VariableCollection> {
  const collections = await figma.variables.getLocalVariableCollectionsAsync();
  let collection = collections.find(candidate => candidate.getPluginData('penpot-importer:source') === name);

  if (!collection) {
    collection = figma.variables.createVariableCollection(name);
    collection.setPluginData('penpot-importer:source', name);
  }
  return collection;
}

function ensureModes(
  collection: VariableCollection,
  modes: ThemeMode[],
  warnings: string[]
): Array<{ mode: ThemeMode; modeId: string }> {
  const result: Array<{ mode: ThemeMode; modeId: string }> = [];
  const existing = [...collection.modes];

  for (let index = 0; index < modes.length; index++) {
    const mode = modes[index];
    let match = collection.modes.find(candidate => candidate.name === mode.name);

    if (!match && index === 0 && collection.modes.length === 1 &&
        collection.modes[0].name === 'Mode 1') {
      collection.renameMode(collection.modes[0].modeId, mode.name);
      match = collection.modes[0];
    }

    if (!match) {
      try {
        const modeId = collection.addMode(mode.name);
        match = { modeId, name: mode.name };
      } catch (error) {
        warnings.push(`Could not create Figma mode "${mode.name}": ${String(error)}. Check the Figma plan's mode limit.`);
        continue;
      }
    }

    result.push({ mode, modeId: match.modeId });
  }

  if (result.length === 0 && existing.length > 0) {
    result.push({
      mode: modes[0],
      modeId: existing[0].modeId
    });
  }

  return result;
}

function collectAliases(system: IRDesignSystem): Map<string, Set<string>> {
  const aliases = new Map<string, Set<string>>();
  for (const set of system.tokenSets) {
    for (const sourceToken of set.tokens) {
      for (const token of expandToken(sourceToken)) {
        for (const alias of unique([token.name, token.path, ...token.aliases])) {
          const paths = aliases.get(alias) || new Set<string>();
          paths.add(token.path);
          aliases.set(alias, paths);
        }
      }
    }
  }
  return aliases;
}

async function importVariables(
  system: IRDesignSystem,
  documentName: string,
  modes: ThemeMode[],
  warnings: string[]
): Promise<{ variablesByAlias: Map<string, Variable>; created: number }> {
  const collectionName = `Penpot Import / ${documentName} / Tokens`;
  const collection = await ensureCollection(collectionName);
  const modeBindings = ensureModes(collection, modes, warnings);
  const specs = buildVariableSpecs(system);
  const localVariables = await figma.variables.getLocalVariablesAsync();
  const inCollection = localVariables.filter(variable => variable.variableCollectionId === collection.id);
  const existingByName = new Map(inCollection.map(variable => [variable.name, variable]));

  let created = 0;
  const variablesByPath = new Map<string, Variable>();

  for (const [path, token] of specs) {
    const variableName = figmaVariableName(path);
    const variableType = variableTypeForToken(token);
    if (!variableType) continue;

    let variable = existingByName.get(variableName);
    if (variable && variable.resolvedType !== variableType) {
      warnings.push(`Variable "${variableName}" already exists with type ${variable.resolvedType}; expected ${variableType}. It was left unchanged.`);
      continue;
    }

    if (!variable) {
      try {
        variable = figma.variables.createVariable(variableName, collection, variableType);
        created++;
      } catch (error) {
        warnings.push(`Could not create variable "${variableName}": ${String(error)}`);
        continue;
      }
    }

    variable.description = token.description || `Imported from Penpot token "${token.name}".`;
    variablesByPath.set(path, variable);
    existingByName.set(variableName, variable);

    const values = modeBindings.map(({ mode, modeId }) => ({
      modeId,
      value: mode.tokensByPath.get(path)
        ? toFigmaValue(mode.tokensByPath.get(path)!, mode)
        : undefined
    }));
    const fallback = values.find(entry => entry.value !== undefined)?.value;

    for (const entry of values) {
      const value = entry.value !== undefined ? entry.value : fallback;
      if (value === undefined) continue;
      try {
        variable.setValueForMode(entry.modeId, value);
      } catch (error) {
        warnings.push(`Could not set "${variableName}" for mode "${entry.modeId}": ${String(error)}`);
      }
    }
  }

  const aliases = collectAliases(system);
  const variablesByAlias = new Map<string, Variable>();
  for (const [alias, paths] of aliases) {
    if (paths.size !== 1) continue;
    const path = Array.from(paths)[0];
    const variable = variablesByPath.get(path);
    if (variable) variablesByAlias.set(alias, variable);
  }

  return { variablesByAlias, created };
}

function parseFontSize(value: unknown): number | undefined {
  return parseNumber(value);
}

function parseLineHeight(value: unknown, fontSize: number): LineHeight | undefined {
  if (value === undefined || value === null || value === '' || value === 'normal') return undefined;

  const raw = typeof value === 'number' ? String(value) : String(value).trim().toLowerCase();
  const parsed = Number.parseFloat(raw);
  if (!Number.isFinite(parsed)) return undefined;
  if (raw.endsWith('%')) return { value: parsed, unit: 'PERCENT' };
  if (raw.endsWith('px')) return { value: parsed, unit: 'PIXELS' };
  return { value: parsed > 0 && parsed <= 3 ? parsed * fontSize : parsed, unit: 'PIXELS' };
}

function parseLetterSpacing(value: unknown): LetterSpacing | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const raw = String(value).trim().toLowerCase();
  const parsed = Number.parseFloat(raw);
  if (!Number.isFinite(parsed)) return undefined;
  return raw.endsWith('%')
    ? { value: parsed, unit: 'PERCENT' }
    : { value: parsed, unit: 'PIXELS' };
}

function mapTextDecoration(value: unknown): TextDecoration | undefined {
  if (typeof value !== 'string') return undefined;
  switch (value.toLowerCase().replace(/[-_ ]/g, '')) {
    case 'none': return 'NONE';
    case 'underline': return 'UNDERLINE';
    case 'line-through':
    case 'linethrough':
    case 'strikethrough': return 'STRIKETHROUGH';
    default: return undefined;
  }
}

function mapTextCase(value: unknown): TextCase | undefined {
  if (typeof value !== 'string') return undefined;
  switch (value.toLowerCase()) {
    case 'uppercase': return 'UPPER';
    case 'lowercase': return 'LOWER';
    case 'capitalize': return 'TITLE';
    case 'small-caps': return 'SMALL_CAPS';
    case 'small-caps-forced': return 'SMALL_CAPS_FORCED';
    case 'none':
    case 'original':
      return 'ORIGINAL';
    default:
      return undefined;
  }
}

async function loadFont(family: string, weight: string, style: string): Promise<FontName | undefined> {
  const candidates = getFigmaFontCandidates(family, weight, style);
  for (const candidate of candidates) {
    try {
      await figma.loadFontAsync(candidate);
      return candidate;
    } catch {
      // Continue through the font fallbacks.
    }
  }
  return undefined;
}

async function createOrUpdateTextStyle(
  styleName: string,
  typography: IRTypographyStyle,
  warnings: string[]
): Promise<TextStyle | undefined> {
  const family = typeof typography.fontFamily === 'string' ? typography.fontFamily : 'Inter';
  const weight = typeof typography.fontWeight === 'string' ? typography.fontWeight : '400';
  const fontStyle = typeof typography.fontStyle === 'string' ? typography.fontStyle : 'normal';
  const font = await loadFont(family, weight, fontStyle);
  if (!font) {
    warnings.push(`Could not load a font for text style "${styleName}" (${family} ${weight}).`);
    return undefined;
  }
  if (font.family.toLowerCase() !== family.toLowerCase()) {
    warnings.push(`Font "${family}" was unavailable for text style "${styleName}"; using "${font.family}" instead.`);
  }

  const localStyles = await figma.getLocalTextStylesAsync();
  const style = localStyles.find(candidate => candidate.name === styleName) || figma.createTextStyle();
  style.name = styleName;
  style.fontName = font;

  const fontSize = parseFontSize(typography.fontSize);
  if (fontSize && fontSize > 0) style.fontSize = fontSize;

  const lineHeight = parseLineHeight(typography.lineHeight, fontSize || 14);
  if (lineHeight) style.lineHeight = lineHeight;

  const letterSpacing = parseLetterSpacing(typography.letterSpacing);
  if (letterSpacing) style.letterSpacing = letterSpacing;

  const textCase = mapTextCase(typography.textTransform);
  if (textCase) style.textCase = textCase;

  const textDecoration = mapTextDecoration(typography.textDecoration);
  if (textDecoration) style.textDecoration = textDecoration;

  style.setPluginData('penpot-importer:source', styleName);
  return style;
}

async function importTextStyles(
  system: IRDesignSystem,
  documentName: string,
  modes: ThemeMode[],
  variablesByAlias: Map<string, Variable>,
  warnings: string[]
): Promise<{ textStylesByAlias: Map<string, TextStyle>; created: number }> {
  const textStylesByAlias = new Map<string, TextStyle>();
  let created = 0;
  const prefix = `Penpot Import/${documentName}/Typography`;
  const localStylesBefore = await figma.getLocalTextStylesAsync();

  for (const typography of system.typographies) {
    const styleName = `${prefix}/${typography.name}`;
    const existed = localStylesBefore.some(style => style.name === styleName);
    const style = await createOrUpdateTextStyle(styleName, typography, warnings);
    if (!style) continue;
    if (!existed) created++;

    for (const alias of unique([typography.name, typography.id || '', `typography.${typography.name}`])) {
      textStylesByAlias.set(alias, style);
    }
  }

  const activeMode = modes.find(mode => mode.active) || modes[0];
  if (!activeMode) return { textStylesByAlias, created };

  for (const set of system.tokenSets) {
    for (const token of set.tokens) {
      if (token.type !== 'typography' || !isRecord(token.value)) continue;
      const resolved = resolveTokenValue(token.value, activeMode.tokensByAlias);
      if (!isRecord(resolved)) continue;

      const fontFamilies = resolved.fontFamilies ?? resolved.fontFamily;
      const fontFamily = Array.isArray(fontFamilies)
        ? fontFamilies.find((item): item is string => typeof item === 'string' && item.trim().length > 0)
        : fontFamilies;
      const fontSize = resolved.fontSizes ?? resolved.fontSize;
      const fontWeight = resolved.fontWeights ?? resolved.fontWeight;
      const lineHeight = resolved.lineHeights ?? resolved.lineHeight;

      const typography: IRTypographyStyle = {
        name: token.name,
        fontFamily: typeof fontFamily === 'string' ? fontFamily : undefined,
        fontSize: fontSize !== undefined ? String(fontSize) : undefined,
        fontWeight: fontWeight !== undefined ? String(fontWeight) : undefined,
        fontStyle: typeof resolved.fontStyle === 'string' ? resolved.fontStyle : undefined,
        lineHeight: lineHeight !== undefined ? String(lineHeight) : undefined,
        letterSpacing: resolved.letterSpacing !== undefined ? String(resolved.letterSpacing) : undefined,
        textTransform: typeof resolved.textCase === 'string' ? resolved.textCase : undefined,
        textDecoration: typeof resolved.textDecoration === 'string' ? resolved.textDecoration : undefined
      };

      const styleName = `${prefix} Tokens/${figmaVariableName(token.path)}`;
      const existed = (await figma.getLocalTextStylesAsync()).some(style => style.name === styleName);
      const style = await createOrUpdateTextStyle(styleName, typography, warnings);
      if (!style) continue;
      if (!existed) created++;

      for (const alias of unique([token.name, token.path, ...token.aliases])) {
        textStylesByAlias.set(alias, style);
      }

      const fieldBindings: Array<[VariableBindableTextField, string[]]> = [
        ['fontFamily', ['fontFamilies']],
        ['fontSize', ['fontSizes']],
        // Penpot's API uses singular field names in some versions, while the
        // native v1/v2 token export uses fontWeights/lineHeights.
        ['fontWeight', ['fontWeights', 'fontWeight']],
        ['lineHeight', ['lineHeights', 'lineHeight']],
        ['letterSpacing', ['letterSpacing']]
      ];
      for (const [field, suffixes] of fieldBindings) {
        const variable = suffixes
          .map(suffix =>
            variablesByAlias.get(`${token.name}.${suffix}`) ||
            variablesByAlias.get(`${token.path}.${suffix}`)
          )
          .find(Boolean);
        if (!variable) continue;
        try {
          style.setBoundVariable(field, variable);
        } catch (error) {
          warnings.push(`Could not bind ${field} on text style "${styleName}": ${String(error)}`);
        }
      }
    }
  }

  return { textStylesByAlias, created };
}

export async function importDesignSystemToFigma(
  system: IRDesignSystem,
  documentName: string,
  warnings: string[]
): Promise<DesignSystemImportResult> {
  const hasTokens = system.tokenSets.some(set => set.tokens.length > 0);
  const hasTypographies = system.typographies.length > 0 ||
    system.tokenSets.some(set => set.tokens.some(token => token.type === 'typography'));

  if (!hasTokens && !hasTypographies) {
    return {
      variablesByAlias: new Map<string, Variable>(),
      textStylesByAlias: new Map<string, TextStyle>(),
      variablesCreated: 0,
      textStylesCreated: 0
    };
  }

  const modes = buildThemeModes(system, warnings);
  let variablesByAlias = new Map<string, Variable>();
  let variablesCreated = 0;
  let textStylesByAlias = new Map<string, TextStyle>();
  let textStylesCreated = 0;

  try {
    const importedVariables = await importVariables(system, documentName, modes, warnings);
    variablesByAlias = importedVariables.variablesByAlias;
    variablesCreated = importedVariables.created;
  } catch (error) {
    warnings.push(`Design token Variables could not be imported: ${String(error)}`);
  }

  try {
    const importedStyles = await importTextStyles(
      system, documentName, modes, variablesByAlias, warnings
    );
    textStylesByAlias = importedStyles.textStylesByAlias;
    textStylesCreated = importedStyles.created;
  } catch (error) {
    warnings.push(`Typography styles could not be imported: ${String(error)}`);
  }

  return {
    variablesByAlias,
    textStylesByAlias,
    variablesCreated,
    textStylesCreated
  };
}

function getVariable(
  references: Record<string, string>,
  property: string,
  aliases: Map<string, Variable>
): Variable | undefined {
  const tokenName = references[property];
  return tokenName ? aliases.get(tokenName) : undefined;
}

function bindVariable(
  node: SceneNode,
  field: string,
  variable: Variable | undefined,
  warnings: string[]
): boolean {
  if (!variable || !('setBoundVariable' in node)) return false;
  try {
    (node as any).setBoundVariable(field, variable);
    return true;
  } catch (error) {
    warnings.push(`Could not bind token to "${node.name}" (${field}): ${String(error)}`);
    return false;
  }
}

function bindPaintArray(
  node: SceneNode,
  property: 'fills' | 'strokes',
  variable: Variable | undefined,
  warnings: string[]
): number {
  if (!variable || variable.resolvedType !== 'COLOR' || !(property in node)) return 0;
  try {
    const paints = [...((node as any)[property] as Paint[])];
    let bound = 0;
    for (let index = 0; index < paints.length; index++) {
      if (paints[index].type !== 'SOLID') continue;
      paints[index] = figma.variables.setBoundVariableForPaint(
        paints[index] as SolidPaint,
        'color',
        variable
      );
      bound++;
    }
    if (bound > 0) (node as any)[property] = paints;
    return bound;
  } catch (error) {
    warnings.push(`Could not bind ${property} token on "${node.name}": ${String(error)}`);
    return 0;
  }
}

async function applyNodeBindings(
  irNode: IRNode,
  figmaNode: SceneNode,
  imported: DesignSystemImportResult,
  warnings: string[]
): Promise<number> {
  const bindings = irNode.appliedTokens;
  if (!bindings) return 0;
  let count = 0;

  const typographyReference = bindings.typography;
  if (typographyReference && figmaNode.type === 'TEXT') {
    const textStyle = imported.textStylesByAlias.get(typographyReference);
    if (textStyle) {
      try {
        await figmaNode.setTextStyleIdAsync(textStyle.id);
        count++;
      } catch (error) {
        warnings.push(`Could not apply text style "${textStyle.name}" to "${figmaNode.name}": ${String(error)}`);
      }
    }
  }

  count += bindPaintArray(figmaNode, 'fills', getVariable(bindings, 'fill', imported.variablesByAlias), warnings);
  count += bindPaintArray(
    figmaNode,
    'strokes',
    getVariable(bindings, 'strokeColor', imported.variablesByAlias) ||
      getVariable(bindings, 'stroke-color', imported.variablesByAlias),
    warnings
  );

  const directFields: Record<string, string> = {
    opacity: 'opacity',
    width: 'width',
    height: 'height',
    strokeWidth: 'strokeWeight',
    'stroke-width': 'strokeWeight',
    borderRadiusTopLeft: 'topLeftRadius',
    borderRadiusTopRight: 'topRightRadius',
    borderRadiusBottomRight: 'bottomRightRadius',
    borderRadiusBottomLeft: 'bottomLeftRadius',
    layoutItemMinW: 'minWidth',
    layoutItemMaxW: 'maxWidth',
    layoutItemMinH: 'minHeight',
    layoutItemMaxH: 'maxHeight',
    fontFamilies: 'fontFamily',
    fontSize: 'fontSize',
    fontWeight: 'fontWeight',
    letterSpacing: 'letterSpacing',
    'font-family': 'fontFamily',
    'font-size': 'fontSize',
    'font-weight': 'fontWeight',
    'line-height': 'lineHeight',
    'letter-spacing': 'letterSpacing',
    r1: 'topLeftRadius',
    r2: 'topRightRadius',
    r3: 'bottomRightRadius',
    r4: 'bottomLeftRadius'
  };

  for (const [tokenField, figmaField] of Object.entries(directFields)) {
    count += Number(bindVariable(
      figmaNode,
      figmaField,
      getVariable(bindings, tokenField, imported.variablesByAlias),
      warnings
    ));
  }

  const paddingFields: Array<[string, string]> = [
    ['paddingTop', 'paddingTop'],
    ['paddingRight', 'paddingRight'],
    ['paddingBottom', 'paddingBottom'],
    ['paddingLeft', 'paddingLeft'],
    ['p1', 'paddingTop'],
    ['p2', 'paddingRight'],
    ['p3', 'paddingBottom'],
    ['p4', 'paddingLeft']
  ];

  for (const [tokenField, figmaField] of paddingFields) {
    count += Number(bindVariable(
      figmaNode,
      figmaField,
      getVariable(bindings, tokenField, imported.variablesByAlias),
      warnings
    ));
  }

  const rowGap = getVariable(bindings, 'rowGap', imported.variablesByAlias) ||
    getVariable(bindings, 'row-gap', imported.variablesByAlias);
  const columnGap = getVariable(bindings, 'columnGap', imported.variablesByAlias) ||
    getVariable(bindings, 'column-gap', imported.variablesByAlias);
  if (figmaNode.type === 'FRAME') {
    const rowIsMainAxis = figmaNode.layoutMode === 'VERTICAL';
    count += Number(bindVariable(figmaNode, 'itemSpacing', rowIsMainAxis ? rowGap : columnGap, warnings));
    count += Number(bindVariable(figmaNode, 'counterAxisSpacing', rowIsMainAxis ? columnGap : rowGap, warnings));
  }

  return count;
}

export async function applyImportedDesignTokens(
  pages: IRPageNode[],
  nodeMap: Map<string, SceneNode>,
  imported: DesignSystemImportResult,
  warnings: string[]
): Promise<number> {
  let bindingsApplied = 0;

  const visit = async (node: IRNode): Promise<void> => {
    const target = nodeMap.get(node.id);
    if (target) {
      bindingsApplied += await applyNodeBindings(node, target, imported, warnings);
    }
    if ('children' in node && Array.isArray(node.children)) {
      for (const child of node.children) await visit(child);
    }
  };

  for (const page of pages) {
    for (const node of page.children) await visit(node);
  }

  return bindingsApplied;
}
