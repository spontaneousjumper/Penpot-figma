import React, { useState } from 'react';
import type { PenpotParsedFile } from '../types';

interface PreflightStatsProps {
  file: PenpotParsedFile;
  onImport: () => void;
  onReset: () => void;
  isImporting: boolean;
  importProgress?: { current: number; total: number; message: string };
  importSuccess?: boolean;
  warnings?: string[];
  importResult?: {
    variablesCreated: number;
    textStylesCreated: number;
    tokenBindingsApplied: number;
    interactionsConnected: number;
    interactionsSkipped: number;
    flowStartingPointsCreated: number;
  };
}

export const PreflightStats: React.FC<PreflightStatsProps> = ({
  file,
  onImport,
  onReset,
  isImporting,
  importProgress,
  importSuccess,
  warnings = [],
  importResult
}) => {
  const { stats } = file;
  const [showAllFonts, setShowAllFonts] = useState(false);

  return (
    <div className="preflight-container">
      <div className="preflight-header">
        <div className="file-badge">
          <span className="file-icon">📄</span>
          <div className="file-details">
            <h2 className="file-name" title={file.name}>{file.name}</h2>
            <span className="file-meta">
              {stats.pageCount} {stats.pageCount === 1 ? 'Page' : 'Pages'} • {stats.boardCount} {stats.boardCount === 1 ? 'Board' : 'Boards'}
            </span>
          </div>
        </div>
        <button className="secondary-btn small-btn" onClick={onReset} disabled={isImporting}>
          {importSuccess ? 'Import Another' : 'Change File'}
        </button>
      </div>

      {importSuccess && (
        <div className="success-banner">
          <div className="success-icon">🎉</div>
          <div className="success-content">
            <h3 className="success-title">Successfully Imported to Figma!</h3>
            <p className="success-desc">
              Created {stats.boardCount} {stats.boardCount === 1 ? 'board' : 'boards'} and {stats.shapeCount} layers.
              {importResult && ` Created ${importResult.variablesCreated} Variables and ${importResult.textStylesCreated} Text Styles; applied ${importResult.tokenBindingsApplied} token bindings; connected ${importResult.interactionsConnected} prototype links; skipped ${importResult.interactionsSkipped}; restored ${importResult.flowStartingPointsCreated} flow starting points.`}
            </p>
          </div>
        </div>
      )}

      {warnings.length > 0 && (
        <div className="warning-callout">
          <div className="callout-header">
            <span>⚠️</span> <strong>Import Notes ({warnings.length}):</strong>
          </div>
          <ul className="warnings-list">
            {warnings.map((w, idx) => (
              <li key={idx}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="stats-section">
        <h4 className="section-title">Design Hierarchy &amp; Layers</h4>
        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-val">{stats.boardCount}</span>
            <span className="stat-label">Boards / Frames</span>
          </div>
          <div className="stat-card">
            <span className="stat-val">{stats.shapeCount}</span>
            <span className="stat-label">Total Layers</span>
          </div>
          <div className="stat-card">
            <span className="stat-val">{stats.rectCount}</span>
            <span className="stat-label">Rectangles</span>
          </div>
          <div className="stat-card">
            <span className="stat-val">{stats.circleCount}</span>
            <span className="stat-label">Ellipses</span>
          </div>
          <div className="stat-card">
            <span className="stat-val">{stats.pathCount}</span>
            <span className="stat-label">Vector Paths</span>
          </div>
          <div className="stat-card">
            <span className="stat-val">{stats.textCount}</span>
            <span className="stat-label">Text Layers</span>
          </div>
          <div className="stat-card">
            <span className="stat-val">{stats.groupCount}</span>
            <span className="stat-label">Groups</span>
          </div>
          <div className="stat-card">
            <span className="stat-val">{stats.imageAssetCount}</span>
            <span className="stat-label">Embedded Images</span>
          </div>
        </div>
      </div>

      <div className="stats-section">
        <h4 className="section-title">Prototype Interactions</h4>
        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-val">{stats.flowCount ?? 0}</span>
            <span className="stat-label">Flow Starting Points</span>
          </div>
          <div className="stat-card">
            <span className="stat-val">{stats.shapeCount ? '—' : 0}</span>
            <span className="stat-label">Connections loaded after render</span>
          </div>
        </div>
      </div>

      <div className="stats-section">
        <h4 className="section-title">Design Tokens &amp; Typography</h4>
        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-val">{stats.designTokenCount ?? 0}</span>
            <span className="stat-label">Design Tokens</span>
          </div>
          <div className="stat-card">
            <span className="stat-val">{stats.tokenSetCount ?? 0}</span>
            <span className="stat-label">Token Sets</span>
          </div>
          <div className="stat-card">
            <span className="stat-val">{stats.themeCount ?? 0}</span>
            <span className="stat-label">Themes</span>
          </div>
          <div className="stat-card">
            <span className="stat-val">{stats.typographyStyleCount ?? 0}</span>
            <span className="stat-label">Typography Styles</span>
          </div>
          <div className="stat-card">
            <span className="stat-val">{stats.shapeTokenBindingCount ?? 0}</span>
            <span className="stat-label">Applied Token References</span>
          </div>
        </div>
      </div>

      <div className="fonts-section">
        <div className="fonts-header">
          <h4 className="section-title">
            Detected Fonts ({stats.distinctFonts.length})
          </h4>
          {stats.distinctFonts.length > 5 && (
            <button
              className="text-link"
              onClick={() => setShowAllFonts(!showAllFonts)}
            >
              {showAllFonts ? 'Show Less' : `Show All (${stats.distinctFonts.length})`}
            </button>
          )}
        </div>

        {stats.distinctFonts.length === 0 ? (
          <p className="empty-notice">No text layers found in this document.</p>
        ) : (
          <div className="font-chips">
            {(showAllFonts ? stats.distinctFonts : stats.distinctFonts.slice(0, 6)).map(font => (
              <span key={font} className="font-chip">
                🔤 {font}
              </span>
            ))}
            {!showAllFonts && stats.distinctFonts.length > 6 && (
              <span className="font-chip more-chip" onClick={() => setShowAllFonts(true)}>
                +{stats.distinctFonts.length - 6} more...
              </span>
            )}
          </div>
        )}
      </div>

      {isImporting && (
        <div className="import-progress-card">
          <div className="progress-header">
            <span className="progress-label">
              {importProgress?.message || 'Importing layers to Figma canvas...'}
            </span>
            {importProgress && importProgress.total > 0 && (
              <span className="progress-pct">
                {Math.round((importProgress.current / importProgress.total) * 100)}%
              </span>
            )}
          </div>
          <div className="progress-track">
            <div
              className="progress-bar"
              style={{
                width: `${importProgress && importProgress.total > 0 ? (importProgress.current / importProgress.total) * 100 : 30}%`
              }}
            ></div>
          </div>
        </div>
      )}

      <div className="action-row">
        {importSuccess ? (
          <button className="primary-btn" onClick={onReset}>
            Import Another File
          </button>
        ) : (
          <button
            className="primary-btn import-btn"
            onClick={onImport}
            disabled={isImporting}
          >
            {isImporting ? (
              <span className="btn-loading">
                <span className="mini-spinner"></span> Importing to Canvas...
              </span>
            ) : (
              `Import ${stats.boardCount} ${stats.boardCount === 1 ? 'Board' : 'Boards'} to Figma Canvas`
            )}
          </button>
        )}
      </div>
    </div>
  );
};
