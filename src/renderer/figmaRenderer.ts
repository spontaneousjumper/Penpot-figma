import type {
  IRDocument,
  IRNode,
  IRFrameNode,
  IRRectangleNode,
  IREllipseNode,
  IRTextNode,
  IRPathNode,
  IRBooleanNode,
  IRRawSvgNode,
  IRGroupNode,
  IRFill,
  IRStroke,
  IREffect,
  IRInteraction
} from '../core/ir';
import { getFigmaFontCandidates } from '../core/font';
import {
  importDesignSystemToFigma,
  applyImportedDesignTokens
} from './designSystemImporter';

let currentMediaAssets: Record<string, { name: string; type: string; base64?: string }> = {};
const imageHashCache = new Map<string, string>();

export interface RenderResult {
  nodesCreated: number;
  boardsCreated: number;
  warnings: string[];
  textLogs: string[];
  variablesCreated: number;
  textStylesCreated: number;
  tokenBindingsApplied: number;
  interactionsConnected: number;
  interactionsSkipped: number;
  flowStartingPointsCreated: number;
}

export async function renderIRDocumentToFigma(
  doc: IRDocument,
  onProgress?: (current: number, total: number, message: string) => void
): Promise<RenderResult> {
  currentMediaAssets = doc.mediaAssets || {};
  imageHashCache.clear();

  const nodeMap = new Map<string, SceneNode>();
  const pageNodeMap = new Map<string, PageNode>();
  const pendingInteractions: { figmaNode: SceneNode; interactions: IRInteraction[] }[] = [];

  let nodesCreated = 0;
  let boardsCreated = 0;
  let interactionsConnected = 0;
  let interactionsSkipped = 0;
  let flowStartingPointsCreated = 0;
  const warnings: string[] = [];
  const textLogs: string[] = [];

  const createdTopLevelNodes: SceneNode[] = [];

  // Import the Penpot design system before creating visual nodes so all
  // imported layers can bind to the Variables and Text Styles.
  const designSystemImport = doc.designSystem
    ? await importDesignSystemToFigma(doc.designSystem, doc.name, warnings)
    : undefined;

  // Count total nodes for progress tracking
  let totalNodesToRender = 0;
  for (const page of doc.pages) {
    totalNodesToRender += countNodes(page.children);
  }

  let nodesRenderedSoFar = 0;

  for (let pageIdx = 0; pageIdx < doc.pages.length; pageIdx++) {
    const pageIR = doc.pages[pageIdx];

    let figmaPage: PageNode;
    if (pageIdx === 0) {
      figmaPage = figma.currentPage;
      if (doc.pages.length > 1) {
        figmaPage.name = pageIR.name;
      }
    } else {
      figmaPage = figma.createPage();
      figmaPage.name = pageIR.name;
    }

    pageNodeMap.set(pageIR.id, figmaPage);

    // Render top-level children
    for (const childIR of pageIR.children) {
      onProgress?.(
        nodesRenderedSoFar,
        totalNodesToRender,
        `Rendering "${childIR.name}"...`
      );

      const figmaNode = await renderNodeAsync(childIR, figmaPage, warnings, textLogs, nodeMap, pendingInteractions);
      if (figmaNode) {
        figmaPage.appendChild(figmaNode);
        if (pageIdx === 0) {
          createdTopLevelNodes.push(figmaNode);
        }
        nodesCreated++;
        if (childIR.type === 'frame') {
          boardsCreated++;
        }
      }
      nodesRenderedSoFar++;
    }
  }

  // Restore Penpot prototype flow starting points so Figma Presentation
  // opens at the same named scenarios as the source Penpot file.
  for (const pageIR of doc.pages) {
    const figmaPage = pageNodeMap.get(pageIR.id);
    if (!figmaPage || !pageIR.flows?.length) continue;

    const startingPoints: Array<{ nodeId: string; name: string }> = [];
    for (const flow of pageIR.flows) {
      const target = nodeMap.get(flow.startingFrame);
      if (!target || target.type !== 'FRAME') {
        warnings.push(`Prototype flow "${flow.name}" has a missing or non-frame starting node (${flow.startingFrame}).`);
        continue;
      }
      startingPoints.push({ nodeId: target.id, name: flow.name });
    }

    try {
      figmaPage.flowStartingPoints = startingPoints;
      flowStartingPointsCreated += startingPoints.length;
    } catch (error: any) {
      warnings.push(`Could not restore prototype flow starting points on page "${pageIR.name}": ${error.message || error}`);
    }
  }

  // Bind imported design tokens to the rendered nodes after the complete
  // shape tree has been created and its Penpot IDs have been mapped.
  const tokenBindingsApplied = designSystemImport
    ? await applyImportedDesignTokens(doc.pages, nodeMap, designSystemImport, warnings)
    : 0;

  // Second pass: Wire Prototyping & Interactions
  if (pendingInteractions.length > 0) {
    onProgress?.(
      totalNodesToRender,
      totalNodesToRender,
      `Connecting ${pendingInteractions.length} prototype interaction(s)...`
    );
    for (const item of pendingInteractions) {
      if ('setReactionsAsync' in item.figmaNode && Array.isArray(item.interactions)) {
        const figmaReactions: Reaction[] = [];
        for (const it of item.interactions) {
          let trigger: Trigger;
          if (it.trigger === 'ON_HOVER') trigger = { type: 'ON_HOVER' };
          else if (it.trigger === 'ON_PRESS') trigger = { type: 'ON_PRESS' };
          else if (it.trigger === 'ON_DRAG') trigger = { type: 'ON_DRAG' };
          else if (it.trigger === 'AFTER_TIMEOUT') trigger = { type: 'AFTER_TIMEOUT', timeout: it.timeout ?? 300 };
          else trigger = { type: 'ON_CLICK' };

          let action: Action | null = null;
          if (it.actionType === 'BACK') {
            action = { type: 'BACK' };
          } else if (it.actionType === 'URL' && it.url) {
            action = { type: 'URL', url: it.url, openInNewTab: true };
          } else if (it.actionType === 'NAVIGATE' || it.actionType === 'OVERLAY') {
            if (!it.destinationId) {
              interactionsSkipped++;
              warnings.push(`Interaction on "${item.figmaNode.name}" has no destination ID.`);
              continue;
            }

            const targetNode = nodeMap.get(it.destinationId);
            if (!targetNode) {
              interactionsSkipped++;
              warnings.push(`Interaction on "${item.figmaNode.name}" points to missing destination "${it.destinationId}".`);
              continue;
            }

            // The Figma Plugin API exposes overlay presentation properties as
            // read-only. Keep the OVERLAY navigation action and let Figma apply
            // its default overlay placement/background behavior.

            const directional = ['PUSH', 'MOVE_IN', 'MOVE_OUT', 'SLIDE_IN', 'SLIDE_OUT']
              .includes(it.transition?.type || '');
            const transition = it.transition
              ? ({
                  type: it.transition.type,
                  easing: { type: it.transition.easing || 'EASE_IN_AND_OUT' },
                  duration: it.transition.duration,
                  ...(it.transition.direction ? { direction: it.transition.direction } : {}),
                  ...(directional ? { matchLayers: it.transition.matchLayers ?? true } : {})
                } as Transition)
              : null;

            action = {
              type: 'NODE',
              destinationId: targetNode.id,
              navigation: it.actionType === 'OVERLAY' ? 'OVERLAY' : 'NAVIGATE',
              transition,
              preserveScrollPosition: it.preserveScroll
            };
          }

          if (action) {
            figmaReactions.push({ trigger, action, actions: [action] });
          } else {
            interactionsSkipped++;
          }
        }

        if (figmaReactions.length > 0) {
          try {
            await (item.figmaNode as any).setReactionsAsync(figmaReactions);
            interactionsConnected += figmaReactions.length;
          } catch (e: any) {
            interactionsSkipped += figmaReactions.length;
            console.warn(`[Penpot Importer] Failed to set reactions on "${item.figmaNode.name}":`, e.message);
            warnings.push(`Interaction error on "${item.figmaNode.name}": ${e.message}`);
          }
        }
      } else {
        interactionsSkipped += item.interactions.length;
        warnings.push(`Cannot attach prototype interactions to "${item.figmaNode.name}" because Figma does not support reactions on this node type.`);
      }
    }
    console.log(`[Penpot Importer] ✓ Connected ${interactionsConnected} prototype interaction(s); skipped ${interactionsSkipped}; restored ${flowStartingPointsCreated} flow starting point(s)`);
  }

  // Zoom into view on the imported nodes
  if (createdTopLevelNodes.length > 0) {
    try {
      figma.currentPage.selection = createdTopLevelNodes;
      figma.viewport.scrollAndZoomIntoView(createdTopLevelNodes);
    } catch (e) {
      console.warn('[Penpot Importer] Could not zoom into view', e);
    }
  }

  return {
    nodesCreated,
    boardsCreated,
    warnings,
    textLogs,
    variablesCreated: designSystemImport?.variablesCreated ?? 0,
    textStylesCreated: designSystemImport?.textStylesCreated ?? 0,
    tokenBindingsApplied,
    interactionsConnected,
    interactionsSkipped,
    flowStartingPointsCreated
  };
}

function countNodes(nodes: IRNode[]): number {
  let count = 0;
  for (const n of nodes) {
    count++;
    if ('children' in n && Array.isArray((n as any).children)) {
      count += countNodes((n as any).children);
    }
  }
  return count;
}

async function renderNodeAsync(
  node: IRNode,
  parentContainer: BaseNode & ChildrenMixin,
  warnings: string[],
  textLogs: string[],
  nodeMap: Map<string, SceneNode>,
  pendingInteractions: { figmaNode: SceneNode; interactions: IRInteraction[] }[]
): Promise<SceneNode | null> {
  let createdNode: SceneNode | null = null;
  switch (node.type) {
    case 'frame':
      createdNode = await renderFrameAsync(node, parentContainer, warnings, textLogs, nodeMap, pendingInteractions);
      break;
    case 'rectangle':
      createdNode = renderRectangle(node);
      break;
    case 'ellipse':
      createdNode = renderEllipse(node);
      break;
    case 'text':
      createdNode = await renderTextAsync(node, warnings, textLogs);
      break;
    case 'path':
      createdNode = renderPath(node, warnings);
      break;
    case 'bool':
      createdNode = await renderBooleanAsync(node, parentContainer, warnings, textLogs, nodeMap, pendingInteractions);
      break;
    case 'svg-raw':
      createdNode = renderRawSvg(node, warnings);
      break;
    case 'group':
      createdNode = await renderGroupAsync(node, parentContainer, warnings, textLogs, nodeMap, pendingInteractions);
      break;
    default:
      warnings.push(`Unsupported node type encountered: ${(node as any).type}`);
      return null;
  }

  if (createdNode && node.id) {
    nodeMap.set(node.id, createdNode);
    if (node.interactions && node.interactions.length > 0) {
      pendingInteractions.push({ figmaNode: createdNode, interactions: node.interactions });
    }
  }

  return createdNode;
}

async function renderFrameAsync(
  ir: IRFrameNode,
  parentContainer: BaseNode & ChildrenMixin,
  warnings: string[],
  textLogs: string[],
  nodeMap: Map<string, SceneNode>,
  pendingInteractions: { figmaNode: SceneNode; interactions: IRInteraction[] }[]
): Promise<FrameNode> {
  const frame = figma.createFrame();
  frame.name = ir.name;
  frame.resize(ir.width, ir.height);
  applyPositionAndRotation(frame, ir);
  frame.visible = ir.visible ?? true;
  frame.locked = ir.locked ?? false;
  frame.opacity = ir.opacity ?? 1;

  applyCornerRadius(frame, ir);
  applyFills(frame, ir.fills);
  applyStrokes(frame, ir.strokes);
  applyEffects(frame, ir.effects);

  const isAutoLayout = ir.layoutMode && ir.layoutMode !== 'NONE';
  if (isAutoLayout) {
    frame.layoutMode = ir.layoutMode!;
    frame.layoutWrap = ir.layoutWrap || 'NO_WRAP';
    frame.primaryAxisAlignItems = ir.primaryAxisAlignItems || 'MIN';
    frame.counterAxisAlignItems = ir.counterAxisAlignItems || 'MIN';
    frame.itemSpacing = ir.itemSpacing || 0;
    if (frame.layoutWrap === 'WRAP' && ir.counterAxisSpacing !== undefined) {
      frame.counterAxisSpacing = ir.counterAxisSpacing;
    }
    frame.paddingTop = ir.paddingTop || 0;
    frame.paddingRight = ir.paddingRight || 0;
    frame.paddingBottom = ir.paddingBottom || 0;
    frame.paddingLeft = ir.paddingLeft || 0;
    frame.primaryAxisSizingMode = ir.primaryAxisSizingMode || 'FIXED';
    frame.counterAxisSizingMode = ir.counterAxisSizingMode || 'FIXED';
  }

  for (const childIR of ir.children) {
    const childNode = await renderNodeAsync(childIR, frame, warnings, textLogs, nodeMap, pendingInteractions);
    if (childNode) {
      frame.appendChild(childNode);
      if (isAutoLayout) {
        if ('layoutPositioning' in childNode && childIR.layoutPositioning === 'ABSOLUTE') {
          childNode.layoutPositioning = 'ABSOLUTE';
          applyPositionAndRotation(childNode as any, childIR);
        } else {
          if ('layoutAlign' in childNode && childIR.layoutAlign) {
            childNode.layoutAlign = childIR.layoutAlign;
          }
          if ('layoutGrow' in childNode && typeof childIR.layoutGrow === 'number') {
            childNode.layoutGrow = childIR.layoutGrow;
          }
        }
      }
    }
  }

  // Re-apply Auto Layout configuration after children are appended. Figma can
  // normalize frame layout values while inserting children, especially when
  // an absolute background rectangle and an in-flow text layer are mixed.
  // Keeping the final padding on the parent frame prevents input and sidebar
  // labels from collapsing against the left/right edges during import.
  if (isAutoLayout) {
    frame.layoutMode = ir.layoutMode!;
    frame.layoutWrap = ir.layoutWrap || 'NO_WRAP';
    frame.primaryAxisAlignItems = ir.primaryAxisAlignItems || 'MIN';
    frame.counterAxisAlignItems = ir.counterAxisAlignItems || 'MIN';
    frame.itemSpacing = ir.itemSpacing || 0;
    if (frame.layoutWrap === 'WRAP' && ir.counterAxisSpacing !== undefined) {
      frame.counterAxisSpacing = ir.counterAxisSpacing;
    }
    frame.paddingTop = ir.paddingTop || 0;
    frame.paddingRight = ir.paddingRight || 0;
    frame.paddingBottom = ir.paddingBottom || 0;
    frame.paddingLeft = ir.paddingLeft || 0;
    frame.primaryAxisSizingMode = ir.primaryAxisSizingMode || 'FIXED';
    frame.counterAxisSizingMode = ir.counterAxisSizingMode || 'FIXED';
  }

  return frame;
}

function renderRectangle(ir: IRRectangleNode): RectangleNode {
  const rect = figma.createRectangle();
  rect.name = ir.name;
  rect.resize(ir.width, ir.height);
  applyPositionAndRotation(rect, ir);
  rect.visible = ir.visible ?? true;
  rect.locked = ir.locked ?? false;
  rect.opacity = ir.opacity ?? 1;

  applyCornerRadius(rect, ir);
  applyFills(rect, ir.fills);
  applyStrokes(rect, ir.strokes);
  applyEffects(rect, ir.effects);

  return rect;
}

function renderEllipse(ir: IREllipseNode): EllipseNode {
  const ellipse = figma.createEllipse();
  ellipse.name = ir.name;
  ellipse.resize(ir.width, ir.height);
  applyPositionAndRotation(ellipse, ir);
  ellipse.visible = ir.visible ?? true;
  ellipse.locked = ir.locked ?? false;
  ellipse.opacity = ir.opacity ?? 1;

  applyFills(ellipse, ir.fills);
  applyStrokes(ellipse, ir.strokes);
  applyEffects(ellipse, ir.effects);

  return ellipse;
}

async function renderTextAsync(
  ir: IRTextNode,
  warnings: string[],
  textLogs: string[]
): Promise<TextNode> {
  const text = figma.createText();
  text.name = ir.name;
  text.visible = ir.visible ?? true;
  text.locked = ir.locked ?? false;
  text.opacity = ir.opacity ?? 1;

  const fontCandidates = getFigmaFontCandidates(ir.fontFamily, ir.fontWeight, ir.fontStyle);
  let loadedFont: FontName | null = null;

  for (const candidate of fontCandidates) {
    try {
      await figma.loadFontAsync(candidate);
      loadedFont = candidate;
      break;
    } catch {
      // Try next candidate
    }
  }

  if (!loadedFont) {
    try {
      const defaultFont: FontName = { family: 'Inter', style: 'Regular' };
      await figma.loadFontAsync(defaultFont);
      loadedFont = defaultFont;
    } catch (e) {
      console.error('[Penpot Text Critical] Even Inter Regular failed to load!', e);
    }
  }

  const logEntry = `[Text "${ir.characters || '(empty)'}"] Font requested: "${ir.fontFamily}" (${ir.fontWeight}) -> Font loaded: "${loadedFont?.family} ${loadedFont?.style}"`;
  console.log(`[Penpot Importer] ${logEntry}`);
  textLogs.push(logEntry);

  if (loadedFont) {
    // 1. Set fontName FIRST
    text.fontName = loadedFont;

    // 2. Set characters
    const chars = ir.characters ?? '';
    text.characters = chars;

    // 3. Set typography attributes
    if (ir.fontSize && ir.fontSize > 0) {
      text.fontSize = ir.fontSize;
    }

    text.textAlignHorizontal = ir.textAlignHorizontal || 'LEFT';
    text.textAlignVertical = ir.textAlignVertical || 'TOP';
    if (ir.textCase) text.textCase = ir.textCase;
    if (ir.textDecoration) text.textDecoration = ir.textDecoration;

    // 4. Set sizing mode
    if (ir.textAutoResize === 'WIDTH_AND_HEIGHT') {
      text.textAutoResize = 'WIDTH_AND_HEIGHT';
    } else if (ir.textAutoResize === 'HEIGHT') {
      text.resize(ir.width, Math.max(1, ir.height));
      text.textAutoResize = 'HEIGHT';
    } else {
      text.resize(ir.width, Math.max(1, ir.height));
      text.textAutoResize = 'NONE';
    }

    // 5. Line height & letter spacing in pixels
    if (ir.lineHeight && ir.lineHeight > 0) {
      text.lineHeight = { value: Math.round(ir.lineHeight * 10) / 10, unit: 'PIXELS' };
    }
    if (ir.letterSpacing && ir.letterSpacing !== 0) {
      text.letterSpacing = { value: ir.letterSpacing, unit: 'PIXELS' };
    }
  } else {
    warnings.push(`Could not load any font for text layer "${ir.name}".`);
  }

  // 6. Set position and center rotation
  applyPositionAndRotation(text, ir);

  // 7. Styling
  applyFills(text, ir.fills);
  applyStrokes(text, ir.strokes);
  applyEffects(text, ir.effects);

  return text;
}

function renderPath(
  ir: IRPathNode,
  warnings: string[]
): SceneNode {
  const vector = figma.createVector();
  vector.name = ir.name;
  if (ir.pathData && ir.pathData.trim().length > 0) {
    try {
      vector.vectorPaths = [
        {
          windingRule: ir.windingRule === 'evenodd' ? 'EVENODD' : 'NONZERO',
          data: ir.pathData
        }
      ];
      console.log(`[Penpot Importer] ✓ Set vectorPath for "${ir.name}" (${ir.pathData.length} chars)`);
    } catch (err: any) {
      console.warn(`[Penpot Importer] ⚠️ Failed to set vectorPaths on "${ir.name}":`, err.message);
      warnings.push(`Vector path syntax warning on "${ir.name}": ${err.message}`);
    }
  } else {
    vector.resize(Math.max(0.01, ir.width), Math.max(0.01, ir.height));
  }

  applyPositionAndRotation(vector, ir);
  vector.visible = ir.visible ?? true;
  vector.locked = ir.locked ?? false;
  vector.opacity = ir.opacity ?? 1;

  applyFills(vector, ir.fills);
  applyStrokes(vector, ir.strokes);
  applyEffects(vector, ir.effects);

  // Safety: If an icon vector path has neither fills nor strokes, default to dark fill so it is not invisible!
  const fillsEmpty = !Array.isArray(vector.fills) || vector.fills.length === 0;
  const strokesEmpty = !Array.isArray(vector.strokes) || vector.strokes.length === 0;
  if (fillsEmpty && strokesEmpty) {
    vector.fills = [{
      type: 'SOLID',
      color: { r: 0.1, g: 0.1, b: 0.1 },
      opacity: 1
    }];
  }

  return vector;
}

async function renderBooleanAsync(
  ir: IRBooleanNode,
  parentContainer: BaseNode & ChildrenMixin,
  warnings: string[],
  textLogs: string[],
  nodeMap: Map<string, SceneNode>,
  pendingInteractions: { figmaNode: SceneNode; interactions: IRInteraction[] }[]
): Promise<SceneNode | null> {
  const renderedChildren: SceneNode[] = [];

  for (const childIR of ir.children) {
    const childNode = await renderNodeAsync(childIR, parentContainer, warnings, textLogs, nodeMap, pendingInteractions);
    if (childNode) {
      renderedChildren.push(childNode);
    }
  }

  if (renderedChildren.length === 0) {
    return null;
  }

  try {
    let boolOpNode: BooleanOperationNode;
    switch (ir.boolType) {
      case 'difference':
        boolOpNode = figma.subtract(renderedChildren, parentContainer);
        break;
      case 'intersection':
        boolOpNode = figma.intersect(renderedChildren, parentContainer);
        break;
      case 'exclude':
        boolOpNode = figma.exclude(renderedChildren, parentContainer);
        break;
      case 'union':
      default:
        boolOpNode = figma.union(renderedChildren, parentContainer);
        break;
    }

    boolOpNode.name = ir.name;
    boolOpNode.visible = ir.visible ?? true;
    boolOpNode.locked = ir.locked ?? false;
    boolOpNode.opacity = ir.opacity ?? 1;

    applyPositionAndRotation(boolOpNode, ir);
    applyFills(boolOpNode, ir.fills);
    applyStrokes(boolOpNode, ir.strokes);
    applyEffects(boolOpNode, ir.effects);

    return boolOpNode;
  } catch (err: any) {
    console.warn(`[Penpot Importer] Boolean operation "${ir.boolType}" failed for "${ir.name}":`, err.message);
    warnings.push(`Boolean operation "${ir.boolType}" on "${ir.name}" fell back to group: ${err.message}`);
    const group = figma.group(renderedChildren, parentContainer);
    group.name = ir.name;
    applyPositionAndRotation(group, ir);
    applyEffects(group, ir.effects);
    return group;
  }
}

function renderRawSvg(
  ir: IRRawSvgNode,
  warnings: string[]
): SceneNode | null {
  if (!ir.svgContent || ir.svgContent.trim().length === 0) {
    return null;
  }

  try {
    const node = figma.createNodeFromSvg(ir.svgContent);
    node.name = ir.name;
    node.x = ir.x;
    node.y = ir.y;
    node.visible = ir.visible ?? true;
    node.locked = ir.locked ?? false;
    node.opacity = ir.opacity ?? 1;
    return node;
  } catch (err: any) {
    console.warn(`[Penpot Importer] ⚠️ Failed to create node from raw SVG for "${ir.name}":`, err.message);
    warnings.push(`Raw SVG import error on "${ir.name}": ${err.message}`);
    return null;
  }
}

async function renderGroupAsync(
  ir: IRGroupNode,
  parentContainer: BaseNode & ChildrenMixin,
  warnings: string[],
  textLogs: string[],
  nodeMap: Map<string, SceneNode>,
  pendingInteractions: { figmaNode: SceneNode; interactions: IRInteraction[] }[]
): Promise<GroupNode | null> {
  const renderedChildren: SceneNode[] = [];

  for (const childIR of ir.children) {
    const childNode = await renderNodeAsync(childIR, parentContainer, warnings, textLogs, nodeMap, pendingInteractions);
    if (childNode) {
      renderedChildren.push(childNode);
    }
  }

  if (renderedChildren.length === 0) {
    return null;
  }

  const group = figma.group(renderedChildren, parentContainer);
  group.name = ir.name;
  group.visible = ir.visible ?? true;
  group.locked = ir.locked ?? false;
  group.opacity = ir.opacity ?? 1;
  applyEffects(group, ir.effects);

  return group;
}

function applyPositionAndRotation(
  node: LayoutMixin & DimensionAndPositionMixin,
  ir: { x: number; y: number; width: number; height: number; rotation?: number }
): void {
  const rotationDeg = ir.rotation || 0;

  if (Math.abs(rotationDeg) < 0.001) {
    node.x = ir.x;
    node.y = ir.y;
    return;
  }

  // Penpot rotates clockwise around center (x + w/2, y + h/2)
  // In Figma: rotationDeg in degrees.
  const rad = (rotationDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const cx = ir.x + ir.width / 2;
  const cy = ir.y + ir.height / 2;

  // Compute tx, ty such that local center (w/2, h/2) maps to parent center (cx, cy):
  // cx = a*(w/2) + c*(h/2) + tx  =>  tx = cx - (cos*w/2 - sin*h/2)
  // cy = b*(w/2) + d*(h/2) + ty  =>  ty = cy - (sin*w/2 + cos*h/2)
  const a = cos;
  const c = -sin;
  const b = sin;
  const d = cos;

  const tx = cx - (cos * (ir.width / 2) - sin * (ir.height / 2));
  const ty = cy - (sin * (ir.width / 2) + cos * (ir.height / 2));

  try {
    node.relativeTransform = [
      [a, c, tx],
      [b, d, ty]
    ];
  } catch (e) {
    console.warn(`[Penpot Importer] Failed to set relativeTransform for "${(node as any).name}":`, e);
    node.x = ir.x;
    node.y = ir.y;
    node.rotation = rotationDeg;
  }
}

function applyCornerRadius(
  figmaNode: CornerMixin | RectangleCornerMixin,
  ir: { cornerRadius?: { topLeft: number; topRight: number; bottomRight: number; bottomLeft: number } }
): void {
  if (!ir.cornerRadius) return;
  const { topLeft, topRight, bottomRight, bottomLeft } = ir.cornerRadius;

  if (topLeft === topRight && topRight === bottomRight && bottomRight === bottomLeft) {
    if ('cornerRadius' in figmaNode && typeof topLeft === 'number') {
      figmaNode.cornerRadius = topLeft;
    }
  } else {
    if ('topLeftRadius' in figmaNode) {
      figmaNode.topLeftRadius = topLeft;
      figmaNode.topRightRadius = topRight;
      figmaNode.bottomRightRadius = bottomRight;
      figmaNode.bottomLeftRadius = bottomLeft;
    }
  }
}

function base64ToUint8Array(base64: string): Uint8Array {
  const cleanBase64 = base64.includes(',') ? base64.split(',')[1] : base64;
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const lookup = new Uint8Array(256);
  for (let i = 0; i < chars.length; i++) {
    lookup[chars.charCodeAt(i)] = i;
  }

  const len = cleanBase64.length;
  let byteLen = Math.floor((len * 3) / 4);
  if (cleanBase64.endsWith('==')) byteLen -= 2;
  else if (cleanBase64.endsWith('=')) byteLen -= 1;
  const bytes = new Uint8Array(byteLen);

  let p = 0;
  for (let i = 0; i < len; i += 4) {
    const enc1 = lookup[cleanBase64.charCodeAt(i)];
    const enc2 = lookup[cleanBase64.charCodeAt(i + 1)];
    const enc3 = lookup[cleanBase64.charCodeAt(i + 2)];
    const enc4 = lookup[cleanBase64.charCodeAt(i + 3)];

    bytes[p++] = (enc1 << 2) | (enc2 >> 4);
    if (p < byteLen) bytes[p++] = ((enc2 & 15) << 4) | (enc3 >> 2);
    if (p < byteLen) bytes[p++] = ((enc3 & 3) << 6) | (enc4 & 63);
  }

  return bytes;
}

function calculateLinearGradientTransform(
  startX: number,
  startY: number,
  endX: number,
  endY: number
): Transform {
  const dx = endX - startX;
  const dy = endY - startY;
  const a = dx;
  const b = dy;
  const c = -dy;
  const d = dx;
  const tx = startX + 0.5 * dy;
  const ty = startY - 0.5 * dx;
  return [
    [a, c, tx],
    [b, d, ty]
  ];
}

function calculateRadialGradientTransform(
  startX: number,
  startY: number,
  endX: number,
  endY: number
): Transform {
  const dx = endX - startX;
  const dy = endY - startY;
  const a = 2 * dx;
  const b = 2 * dy;
  const c = -2 * dy;
  const d = 2 * dx;
  const tx = startX - dx + dy;
  const ty = startY - dy - dx;
  return [
    [a, c, tx],
    [b, d, ty]
  ];
}

function applyFills(figmaNode: MinimalFillsMixin, fills: IRFill[]): void {
  if (!fills || fills.length === 0) {
    return;
  }

  const paints: Paint[] = [];
  for (const f of fills) {
    if (f.visible === false) continue;

    if (f.type === 'solid') {
      paints.push({
        type: 'SOLID',
        color: {
          r: f.color.r,
          g: f.color.g,
          b: f.color.b
        },
        opacity: f.color.a
      });
    } else if (f.type === 'gradient-linear') {
      const gradientTransform = calculateLinearGradientTransform(
        f.startX,
        f.startY,
        f.endX,
        f.endY
      );
      const gradientStops = (f.stops && f.stops.length > 0)
        ? f.stops.map(s => ({
            position: s.position,
            color: { r: s.color.r, g: s.color.g, b: s.color.b, a: s.color.a }
          }))
        : [
            { position: 0, color: { r: 0, g: 0, b: 0, a: 1 } },
            { position: 1, color: { r: 1, g: 1, b: 1, a: 1 } }
          ];

      paints.push({
        type: 'GRADIENT_LINEAR',
        gradientTransform,
        gradientStops,
        opacity: f.opacity ?? 1
      });
    } else if (f.type === 'gradient-radial') {
      const gradientTransform = calculateRadialGradientTransform(
        f.startX,
        f.startY,
        f.endX,
        f.endY
      );
      const gradientStops = (f.stops && f.stops.length > 0)
        ? f.stops.map(s => ({
            position: s.position,
            color: { r: s.color.r, g: s.color.g, b: s.color.b, a: s.color.a }
          }))
        : [
            { position: 0, color: { r: 0, g: 0, b: 0, a: 1 } },
            { position: 1, color: { r: 1, g: 1, b: 1, a: 1 } }
          ];

      paints.push({
        type: 'GRADIENT_RADIAL',
        gradientTransform,
        gradientStops,
        opacity: f.opacity ?? 1
      });
    } else if (f.type === 'image') {
      const asset = currentMediaAssets[f.imageId || ''] || (f.dataUri ? { name: 'image', type: 'image/png', base64: f.dataUri } : null);
      if (asset && asset.base64) {
        try {
          let imageHash = imageHashCache.get(asset.base64);
          if (!imageHash) {
            const bytes = base64ToUint8Array(asset.base64);
            const image = figma.createImage(bytes);
            imageHash = image.hash;
            imageHashCache.set(asset.base64, imageHash);
          }
          paints.push({
            type: 'IMAGE',
            scaleMode: f.scaleMode || 'FILL',
            imageHash,
            opacity: f.opacity ?? 1
          });
        } catch (err: any) {
          console.warn(`[Penpot Importer] Failed to create image paint for "${f.imageId}":`, err.message);
          paints.push({
            type: 'SOLID',
            color: { r: 0.9, g: 0.9, b: 0.9 },
            opacity: f.opacity ?? 1
          });
        }
      } else {
        // Subtle placeholder if image asset is not loaded in ZIP
        paints.push({
          type: 'SOLID',
          color: { r: 0.88, g: 0.88, b: 0.88 },
          opacity: f.opacity ?? 1
        });
      }
    }
  }

  if (paints.length > 0) {
    try {
      figmaNode.fills = paints;
    } catch (err: any) {
      console.warn(`[Penpot Importer] Failed to set fills on node:`, err.message);
    }
  }
}

function applyStrokes(
  figmaNode: MinimalStrokesMixin,
  strokes: IRStroke[]
): void {
  if (!strokes || strokes.length === 0) {
    return;
  }

  const paints: Paint[] = [];
  for (const s of strokes) {
    paints.push({
      type: 'SOLID',
      color: {
        r: s.color.r,
        g: s.color.g,
        b: s.color.b
      },
      opacity: s.color.a
    });
  }

  if (paints.length > 0) {
    figmaNode.strokes = paints;
    figmaNode.strokeWeight = strokes[0].width;
    figmaNode.strokeAlign = strokes[0].alignment;
  }
}

function applyEffects(
  figmaNode: BlendMixin,
  effects?: IREffect[]
): void {
  if (!effects || effects.length === 0) {
    return;
  }

  const figmaEffects: Effect[] = [];

  for (const eff of effects) {
    if (eff.visible === false) continue;

    if (eff.type === 'DROP_SHADOW') {
      figmaEffects.push({
        type: 'DROP_SHADOW',
        color: { r: eff.color.r, g: eff.color.g, b: eff.color.b, a: eff.color.a },
        offset: { x: eff.offset.x, y: eff.offset.y },
        radius: eff.radius,
        spread: eff.spread ?? 0,
        visible: true,
        blendMode: 'NORMAL'
      });
    } else if (eff.type === 'INNER_SHADOW') {
      figmaEffects.push({
        type: 'INNER_SHADOW',
        color: { r: eff.color.r, g: eff.color.g, b: eff.color.b, a: eff.color.a },
        offset: { x: eff.offset.x, y: eff.offset.y },
        radius: eff.radius,
        spread: eff.spread ?? 0,
        visible: true,
        blendMode: 'NORMAL'
      });
    } else if (eff.type === 'LAYER_BLUR') {
      figmaEffects.push({
        type: 'LAYER_BLUR',
        radius: eff.radius,
        visible: true,
        blurType: 'NORMAL'
      });
    } else if (eff.type === 'BACKGROUND_BLUR') {
      figmaEffects.push({
        type: 'BACKGROUND_BLUR',
        radius: eff.radius,
        visible: true,
        blurType: 'NORMAL'
      });
    }
  }

  if (figmaEffects.length > 0) {
    try {
      figmaNode.effects = figmaEffects;
    } catch {
      // In Figma, some node types or frame configurations reject spread.
      // Retry without spread if the initial assignment fails.
      try {
        const fallbackEffects = figmaEffects.map(ef => {
          if (ef.type === 'DROP_SHADOW' || ef.type === 'INNER_SHADOW') {
            const { spread, ...rest } = ef;
            return rest as Effect;
          }
          return ef;
        });
        figmaNode.effects = fallbackEffects;
      } catch (fallbackErr: any) {
        console.warn(`[Penpot Importer] Failed to apply effects on node:`, fallbackErr.message);
      }
    }
  }
}
