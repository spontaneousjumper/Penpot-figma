import React, { useState, useRef } from 'react';
import { parsePenpotZip } from '../utils/penpotZip';
import type { PenpotParsedFile } from '../types';

interface FileUploadTabProps {
  onFileParsed: (file: PenpotParsedFile) => void;
  onError: (err: string) => void;
}

export const FileUploadTab: React.FC<FileUploadTabProps> = ({ onFileParsed, onError }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = async (file: File) => {
    if (!file.name.endsWith('.penpot') && !file.name.endsWith('.zip')) {
      onError('Please select a valid .penpot or .zip file exported from Penpot.');
      return;
    }

    try {
      setIsLoading(true);
      setLoadingStatus(`Reading ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)...`);
      const buffer = await file.arrayBuffer();

      setLoadingStatus('Unpacking and analyzing Penpot design layers...');
      const parsed = await parsePenpotZip(buffer);

      if (parsed.pages.length === 0) {
        throw new Error('No valid pages found in this Penpot archive.');
      }

      onFileParsed(parsed);
    } catch (err: any) {
      console.error(err);
      onError(`Failed to parse file: ${err.message || err}`);
    } finally {
      setIsLoading(false);
      setLoadingStatus('');
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  return (
    <div className="tab-pane">
      <div
        className={`dropzone ${isDragging ? 'drag-over' : ''} ${isLoading ? 'loading' : ''}`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => !isLoading && fileInputRef.current?.click()}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept=".penpot,.zip"
          style={{ display: 'none' }}
        />
        {isLoading ? (
          <div className="loading-container">
            <div className="spinner"></div>
            <p className="loading-text">{loadingStatus}</p>
          </div>
        ) : (
          <div className="dropzone-content">
            <div className="upload-icon">📦</div>
            <h3 className="dropzone-title">Drop your .penpot file here</h3>
            <p className="dropzone-subtitle">or click to browse your computer</p>
            <div className="badge-pill">Supports .penpot and .zip files</div>
          </div>
        )}
      </div>

      <div className="info-box">
        <span className="info-icon">💡</span>
        <div className="info-text">
          <strong>How to get a Penpot file:</strong> In Penpot, open your project, click the file menu (hamburger icon) at the top left, and choose <strong>Export (.penpot)</strong>.
        </div>
      </div>
    </div>
  );
};
