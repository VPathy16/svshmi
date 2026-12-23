import React from 'react';
import {
  Download,
  FolderOutput,
  Moon,
  Redo2,
  ShieldCheck,
  Sun,
  Undo2,
  Upload,
  FileJson,
  Car,
} from 'lucide-react';
import { GB } from '../lib/generator';
import type { GeneratedProject, SvsSpec } from '../types/spec';

interface TopBarProps {
  spec: SvsSpec;
  gen: GeneratedProject;
  readinessScore: number;
  theme: 'dark' | 'light';
  canUndo: boolean;
  canRedo: boolean;
  toast: string;
  onUndo: () => void;
  onRedo: () => void;
  onApplyPreset: (presetId: string) => void;
  onImportSpec: () => void;
  onExportSpec: () => void;
  onToggleTheme: () => void;
  onOpenReadiness: () => void;
  onExportFolder: () => void;
  onDownloadZip: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  spec,
  gen,
  readinessScore,
  theme,
  canUndo,
  canRedo,
  toast,
  onUndo,
  onRedo,
  onApplyPreset,
  onImportSpec,
  onExportSpec,
  onToggleTheme,
  onOpenReadiness,
  onExportFolder,
  onDownloadZip,
}) => {
  const errors = gen.issues.filter((i) => i.level === 'error').length;
  const warns = gen.issues.length - errors;
  const level = errors > 0 ? 'error' : warns > 0 ? 'warn' : 'ok';
  const isDesktop = !!window.svsDesktop?.isElectron;

  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-mark" aria-hidden="true">
          <Car size={16} />
        </div>
        <h1 className="brand-title">SVS HMI Studio</h1>
        <span className="brand-ver">v{GB.VERSION}</span>
      </div>

      <span className="top-sep" />

      <div className="proj-meta">
        <span className="proj-name" title={gen.resolved.name}>
          {gen.resolved.name}
        </span>
        <span className="proj-dim">
          {spec.project.width} &times; {spec.project.height}
        </span>
      </div>

      <select
        className="preset-select"
        aria-label="Load vehicle preset"
        defaultValue=""
        onChange={(e) => {
          if (e.target.value) {
            onApplyPreset(e.target.value);
            e.target.value = '';
          }
        }}
      >
        <option value="" disabled>
          Load preset...
        </option>
        {GB.PRESETS.map((p) => (
          <option key={p.id} value={p.id}>
            {p.label}
          </option>
        ))}
      </select>

      <div className="btn-group">
        <button
          type="button"
          className="btn icon-only"
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
        >
          <Undo2 size={15} />
        </button>
        <button
          type="button"
          className="btn icon-only"
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo (Ctrl+Y)"
          aria-label="Redo"
        >
          <Redo2 size={15} />
        </button>
      </div>

      <div className="btn-group">
        <button type="button" className="btn small" onClick={onImportSpec} title="Import .spec.json">
          <Upload size={13} />
          <span>Import</span>
        </button>
        <button type="button" className="btn small" onClick={onExportSpec} title="Save .spec.json">
          <FileJson size={13} />
          <span>Spec</span>
        </button>
      </div>

      <span className="grow" />

      {toast && (
        <span className="toast" role="status" aria-live="polite">
          {toast}
        </span>
      )}

      <button
        type="button"
        className="readiness-pill"
        data-level={level}
        onClick={onOpenReadiness}
        title="Open Production Readiness & Build Console"
      >
        <span className="dot" />
        <ShieldCheck size={13} />
        <span>
          {errors > 0
            ? `${errors} error${errors > 1 ? 's' : ''}`
            : `Ready ${readinessScore}%`}
        </span>
      </button>

      <button
        type="button"
        className="btn icon-only"
        onClick={onToggleTheme}
        title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
        aria-label="Toggle theme"
      >
        {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
      </button>

      <button
        type="button"
        className="btn"
        onClick={onExportFolder}
        disabled={errors > 0}
        title={isDesktop ? 'Write Godot project directly to a local folder' : 'Export project folder to disk'}
      >
        <FolderOutput size={14} />
        <span>Export Folder</span>
      </button>

      <button
        type="button"
        className="btn primary"
        onClick={onDownloadZip}
        disabled={errors > 0}
        title="Download complete Godot 4 project as .zip"
      >
        <Download size={14} />
        <span>Download .zip</span>
      </button>
    </header>
  );
};
