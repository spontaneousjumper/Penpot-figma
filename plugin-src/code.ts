// Penpot to Figma Importer - Plugin Sandbox Entry Point
import { parsePenpotToIR } from '../src/core/parser';
import { renderIRDocumentToFigma } from '../src/renderer/figmaRenderer';

const BASE_WIDTH = 540;
const BASE_HEIGHT = 580;

figma.showUI(__html__, {
  width: BASE_WIDTH,
  height: BASE_HEIGHT,
  themeColors: true
});

figma.ui.onmessage = async (msg: any) => {
  try {
    if (msg.type === 'UI_READY') {
      console.log('[Penpot Importer] UI is ready.');
      return;
    }

    if (msg.type === 'RESIZE_WINDOW') {
      const { width = BASE_WIDTH, height = BASE_HEIGHT } = msg;
      figma.ui.resize(width, height);
      return;
    }

    if (msg.type === 'START_IMPORT') {
      const { fileData } = msg;
      if (!fileData) {
        throw new Error('No file data received for import.');
      }

      console.log(`[Penpot Importer] Starting import for: "${fileData.name}"`);

      // 1. Transform raw Penpot structure into clean Intermediate Representation
      figma.ui.postMessage({
        type: 'IMPORT_PROGRESS',
        current: 0,
        total: fileData.stats.boardCount || 1,
        message: 'Building intermediate layer tree...'
      });

      const irDocument = parsePenpotToIR(fileData);
      console.log('[Penpot Importer] IR document created successfully with pages:', irDocument.pages.length);

      // 2. Render IR nodes directly onto the Figma canvas
      const result = await renderIRDocumentToFigma(irDocument, (current, total, message) => {
        figma.ui.postMessage({
          type: 'IMPORT_PROGRESS',
          current,
          total,
          message
        });
      });

      console.log('====================================================');
      console.log('[Penpot Importer] IMPORT RESULTS:');
      console.log(` - Boards created: ${result.boardsCreated}`);
      console.log(` - Total layers created: ${result.nodesCreated}`);
      console.log(` - Warnings count: ${result.warnings.length}`);
      console.log(` - Text nodes processed: ${result.textLogs.length}`);
      console.log(` - Variables created: ${result.variablesCreated}`);
      console.log(` - Text styles created: ${result.textStylesCreated}`);
      console.log(` - Token bindings applied: ${result.tokenBindingsApplied}`);
      console.log(` - Prototype interactions connected: ${result.interactionsConnected}`);
      console.log(` - Prototype interactions skipped: ${result.interactionsSkipped}`);
      console.log(` - Flow starting points restored: ${result.flowStartingPointsCreated}`);
      console.log('--- TEXT LAYER LOGS ---');
      result.textLogs.forEach(l => console.log(l));
      console.log('====================================================');

      figma.notify(
        `✓ Imported "${fileData.name}": ${result.boardsCreated} boards, ${result.nodesCreated} layers, ${result.interactionsConnected} prototype links, ${result.flowStartingPointsCreated} flows.`,
        { timeout: 4000 }
      );

      figma.ui.postMessage({
        type: 'IMPORT_COMPLETE',
        stats: fileData.stats,
        warnings: result.warnings,
        variablesCreated: result.variablesCreated,
        textStylesCreated: result.textStylesCreated,
        tokenBindingsApplied: result.tokenBindingsApplied,
        interactionsConnected: result.interactionsConnected,
        interactionsSkipped: result.interactionsSkipped,
        flowStartingPointsCreated: result.flowStartingPointsCreated
      });
    }
  } catch (err: any) {
    console.error('[Penpot Importer Error]', err);
    figma.notify(`Import Error: ${err.message || err}`, { error: true });
    figma.ui.postMessage({
      type: 'IMPORT_ERROR',
      error: err.message || 'An unexpected error occurred during import.'
    });
  }
};
