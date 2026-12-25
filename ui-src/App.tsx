import React, { useState, useEffect } from 'react';
import { FileUploadTab } from './components/FileUploadTab';
import { ApiImportTab } from './components/ApiImportTab';
import { PreflightStats } from './components/PreflightStats';
import type { PenpotParsedFile, SandboxMessage } from './types';
import './styles.css';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'upload' | 'api'>('upload');
  const [parsedFile, setParsedFile] = useState<PenpotParsedFile | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importSuccess, setImportSuccess] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [importResult, setImportResult] = useState<{
    variablesCreated: number;
    textStylesCreated: number;
    tokenBindingsApplied: number;
    interactionsConnected: number;
    interactionsSkipped: number;
    flowStartingPointsCreated: number;
  } | undefined>();
  const [importProgress, setImportProgress] = useState<{ current: number; total: number; message: string } | undefined>();

  useEffect(() => {
    // Notify plugin sandbox that UI is mounted
    parent.postMessage({ pluginMessage: { type: 'UI_READY' } }, '*');

    const handleMessage = (event: MessageEvent) => {
      const msg: SandboxMessage = event.data?.pluginMessage;
      if (!msg) return;

      if (msg.type === 'IMPORT_PROGRESS') {
        setImportProgress({
          current: msg.current,
          total: msg.total,
          message: msg.message
        });
      } else if (msg.type === 'IMPORT_COMPLETE') {
        setIsImporting(false);
        setImportSuccess(true);
        setWarnings(msg.warnings || []);
        setImportResult({
          variablesCreated: msg.variablesCreated,
          textStylesCreated: msg.textStylesCreated,
          tokenBindingsApplied: msg.tokenBindingsApplied,
          interactionsConnected: msg.interactionsConnected,
          interactionsSkipped: msg.interactionsSkipped,
          flowStartingPointsCreated: msg.flowStartingPointsCreated
        });
        setImportProgress(undefined);
      } else if (msg.type === 'IMPORT_ERROR') {
        setIsImporting(false);
        setImportSuccess(false);
        setImportProgress(undefined);
        setErrorMessage(msg.error);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const handleFileParsed = (file: PenpotParsedFile) => {
    setErrorMessage(null);
    setImportSuccess(false);
    setWarnings([]);
    setImportResult(undefined);
    setParsedFile(file);
  };

  const handleReset = () => {
    setParsedFile(null);
    setErrorMessage(null);
    setIsImporting(false);
    setImportSuccess(false);
    setWarnings([]);
    setImportResult(undefined);
    setImportProgress(undefined);
  };

  const handleStartImport = () => {
    if (!parsedFile) return;
    setIsImporting(true);
    setImportSuccess(false);
    setErrorMessage(null);

    // Send the parsed document tree to the Figma plugin sandbox
    parent.postMessage(
      {
        pluginMessage: {
          type: 'START_IMPORT',
          fileData: parsedFile
        }
      },
      '*'
    );
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="header-left">
          <span className="app-logo">🎨</span>
          <h1 className="app-title">Penpot → Figma</h1>
          <span className="app-badge">v0.1</span>
        </div>
      </header>

      {errorMessage && (
        <div className="error-banner">
          <span>{errorMessage}</span>
          <button className="close-btn" onClick={() => setErrorMessage(null)}>✕</button>
        </div>
      )}

      {parsedFile ? (
        <PreflightStats
          file={parsedFile}
          onImport={handleStartImport}
          onReset={handleReset}
          isImporting={isImporting}
          importProgress={importProgress}
          importSuccess={importSuccess}
          warnings={warnings}
          importResult={importResult}
        />
      ) : (
        <>
          <nav className="tab-navigation">
            <button
              className={`tab-btn ${activeTab === 'upload' ? 'active' : ''}`}
              onClick={() => { setActiveTab('upload'); setErrorMessage(null); }}
            >
              📁 Upload .penpot File
            </button>
            <button
              className={`tab-btn ${activeTab === 'api' ? 'active' : ''}`}
              onClick={() => { setActiveTab('api'); setErrorMessage(null); }}
            >
              🌐 Connect via API
            </button>
          </nav>

          {activeTab === 'upload' ? (
            <FileUploadTab
              onFileParsed={handleFileParsed}
              onError={setErrorMessage}
            />
          ) : (
            <ApiImportTab
              onFileParsed={handleFileParsed}
              onError={setErrorMessage}
            />
          )}
        </>
      )}
    </div>
  );
};
