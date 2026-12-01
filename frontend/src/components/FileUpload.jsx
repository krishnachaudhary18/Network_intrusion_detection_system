/**
 * Polaris NIDS — FileUpload Component
 * Drag-and-drop CSV upload zone with progress indicator.
 */

import React, { useState, useRef, useCallback } from 'react';
import { Upload, FileText, X } from 'lucide-react';

export default function FileUpload({ onFileSelect, isLoading, progress }) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const inputRef = useRef(null);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file && file.name.endsWith('.csv')) {
      setSelectedFile(file);
      onFileSelect?.(file);
    }
  }, [onFileSelect]);

  const handleClick = () => {
    inputRef.current?.click();
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      onFileSelect?.(file);
    }
  };

  const clearFile = (e) => {
    e.stopPropagation();
    setSelectedFile(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div
      className={`upload-zone ${isDragOver ? 'drag-over' : ''}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={handleClick}
      id="csv-upload-zone"
    >
      <input
        ref={inputRef}
        type="file"
        accept=".csv"
        onChange={handleFileChange}
        style={{ display: 'none' }}
        id="csv-file-input"
      />

      {isLoading ? (
        <>
          <div className="loading-spinner" style={{ margin: '0 auto var(--space-4)' }} />
          <div className="upload-zone-title">Analyzing traffic data...</div>
          {progress > 0 && (
            <div style={{ maxWidth: '300px', margin: '0 auto', marginTop: 'var(--space-4)' }}>
              <div className="progress-bar">
                <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
              </div>
              <div className="upload-zone-subtitle" style={{ marginTop: 'var(--space-2)' }}>
                {progress}% uploaded
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          <Upload className="upload-zone-icon" size={48} />
          <div className="upload-zone-title">
            {selectedFile ? 'File ready — Click "Run Detection" below' : 'Drop CSV file here or click to browse'}
          </div>
          <div className="upload-zone-subtitle">
            Supports NSL-KDD format (41 features) — with or without headers
          </div>

          {selectedFile && (
            <div className="upload-zone-file" onClick={clearFile}>
              <FileText size={16} />
              <span>{selectedFile.name}</span>
              <span style={{ color: 'var(--text-muted)' }}>({formatSize(selectedFile.size)})</span>
              <X size={14} style={{ cursor: 'pointer', color: 'var(--color-attack)' }} />
            </div>
          )}
        </>
      )}
    </div>
  );
}
