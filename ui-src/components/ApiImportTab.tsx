import React, { useState } from 'react';
import { fetchPenpotFileFromApi } from '../utils/penpotApi';
import type { PenpotParsedFile } from '../types';

interface ApiImportTabProps {
  onFileParsed: (file: PenpotParsedFile) => void;
  onError: (err: string) => void;
}

export const ApiImportTab: React.FC<ApiImportTabProps> = ({ onFileParsed, onError }) => {
  const [instanceUrl, setInstanceUrl] = useState('https://design.penpot.app');
  const [fileId, setFileId] = useState('');
  const [accessToken, setAccessToken] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleFetch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileId.trim()) {
      onError('Please enter a Penpot File ID or File URL.');
      return;
    }
    if (!accessToken.trim()) {
      onError('Please enter your Penpot Access Token.');
      return;
    }

    try {
      setIsLoading(true);
      const parsed = await fetchPenpotFileFromApi(instanceUrl, fileId, accessToken);
      onFileParsed(parsed);
    } catch (err: any) {
      onError(err.message || 'Failed to fetch from Penpot API');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="tab-pane">
      <form onSubmit={handleFetch} className="api-form">
        <div className="form-group">
          <label className="form-label">Penpot Instance URL</label>
          <input
            type="text"
            className="form-input"
            value={instanceUrl}
            onChange={e => setInstanceUrl(e.target.value)}
            placeholder="https://design.penpot.app"
            disabled={isLoading}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Penpot File ID or Browser URL</label>
          <input
            type="text"
            className="form-input"
            value={fileId}
            onChange={e => setFileId(e.target.value)}
            placeholder="Paste File UUID or full Penpot browser URL"
            disabled={isLoading}
          />
          <small className="form-hint">Paste the full URL from your browser address bar when viewing your file.</small>
        </div>

        <div className="form-group">
          <label className="form-label">Penpot Access Token</label>
          <input
            type="password"
            className="form-input"
            value={accessToken}
            onChange={e => setAccessToken(e.target.value)}
            placeholder="pa-..."
            disabled={isLoading}
          />
          <small className="form-hint">Generated in Penpot via Your Account &gt; Access Tokens.</small>
        </div>

        <div className="warning-callout">
          <div className="callout-header">
            <span>⚠️</span> <strong>Cloudflare &amp; CORS Note:</strong>
          </div>
          <p className="callout-text">
            Calls to <code>design.penpot.app</code> directly from Figma's browser iframe are blocked by Cloudflare bot protection.
            Direct API sync works seamlessly for <strong>self-hosted Penpot</strong> instances or CORS-enabled proxies.
            For cloud Penpot, please use the <strong>Upload .penpot File</strong> tab!
          </p>
        </div>

        <button type="submit" className="primary-btn" disabled={isLoading}>
          {isLoading ? (
            <span className="btn-loading">
              <span className="mini-spinner"></span> Connecting to Penpot...
            </span>
          ) : (
            'Fetch & Inspect Design'
          )}
        </button>
      </form>
    </div>
  );
};
