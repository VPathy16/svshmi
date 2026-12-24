import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Code2,
  Copy,
  FileDiff,
  FolderOpen,
  FolderOutput,
  Hammer,
  Play,
  ShieldCheck,
  Terminal,
  AlertTriangle,
} from 'lucide-react';
import { diffLines } from '../lib/diff';
import { getBundledAssets, type ReadinessCheck } from '../lib/generator';
import { highlightLines } from '../lib/syntax';
import type { BuildLogChunk, BuildStepKind, DetectedTools, GeneratedProject } from '../types/spec';

interface WorkbenchPaneProps {
  gen: GeneratedProject;
  prevFileContents: Map<string, string>;
  changedPaths: Set<string>;
  selectedFile: string;
  activeTab: 'code' | 'console';
  readinessChecks: ReadinessCheck[];
  tools: DetectedTools | null;
  godotBinary: string;
  exportedDir: string;
  buildLogs: BuildLogChunk[];
  runningStep: string | null;
  onTabChange: (tab: 'code' | 'console') => void;
  onSelectFile: (path: string) => void;
  onPickGodot: () => void;
  onExportFolder: () => void;
  onOpenExported: () => void;
  onRunBuildStep: (step: BuildStepKind) => void;
  onToast: (msg: string) => void;
}

export const WorkbenchPane: React.FC<WorkbenchPaneProps> = ({
  gen,
  prevFileContents,
  changedPaths,
  selectedFile,
  activeTab,
  readinessChecks,
  tools,
  godotBinary,
  exportedDir,
  buildLogs,
  runningStep,
  onTabChange,
  onSelectFile,
  onPickGodot,
  onExportFolder,
  onOpenExported,
  onRunBuildStep,
  onToast,
}) => {
  const [search, setSearch] = useState('');
  const [diffMode, setDiffMode] = useState(false);

  const filteredFiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return gen.files;
    return gen.files.filter(
      (f) => f.path.toLowerCase().includes(q) || (f.note && f.note.toLowerCase().includes(q))
    );
  }, [gen.files, search]);

  const currentFile = useMemo(
    () => gen.files.find((f) => f.path === selectedFile) || gen.files[0],
    [gen.files, selectedFile]
  );

  const highlighted = useMemo(() => {
    if (!currentFile || currentFile.asset || currentFile.attachment) return [];
    return highlightLines(currentFile.path, currentFile.content || '');
  }, [currentFile]);

  const diffResult = useMemo(() => {
    if (!diffMode || !currentFile || currentFile.asset || currentFile.attachment) return null;
    const before = prevFileContents.get(currentFile.path) ?? '';
    const after = currentFile.content ?? '';
    return diffLines(before, after);
  }, [diffMode, currentFile, prevFileContents]);

  const treeRows = useMemo(() => {
    const rows: Array<{ kind: 'dir'; key: string; label: string; depth: number } | { kind: 'file'; key: string; path: string; name: string; note: string; depth: number; changed: boolean }> = [];
    let prev: string[] = [];
    filteredFiles.forEach((f) => {
      const parts = f.path.split('/');
      const dirs = parts.slice(0, -1);
      let same = 0;
      while (same < dirs.length && same < prev.length && dirs[same] === prev[same]) same++;
      for (let d = same; d < dirs.length; d++) {
        rows.push({ kind: 'dir', key: `${dirs.slice(0, d + 1).join('/')}-${rows.length}`, label: `${dirs[d]}/`, depth: d });
      }
      rows.push({
        kind: 'file',
        key: f.path,
        path: f.path,
        name: parts[parts.length - 1],
        note: f.note || '',
        depth: dirs.length,
        changed: changedPaths.has(f.path),
      });
      prev = dirs;
    });
    return rows;
  }, [filteredFiles, changedPaths]);

  const handleCopy = async () => {
    if (!currentFile || currentFile.asset || currentFile.attachment) return;
    try {
      await navigator.clipboard.writeText(currentFile.content || '');
      onToast(`Copied ${currentFile.path}`);
    } catch {
      onToast('Clipboard access blocked. Select text manually.');
    }
  };

  const assets = getBundledAssets();
  const isDesktop = !!window.svsDesktop?.isElectron;

  return (
    <section className="workbench" aria-label="Generated code and build console">
      <div className="pane-head">
        <div className="tab-strip" role="tablist">
          <button
            type="button"
            role="tab"
            className="tab-btn"
            aria-selected={activeTab === 'code'}
            onClick={() => onTabChange('code')}
          >
            <Code2 size={14} />
            <span>Generated Project</span>
            <span className="tab-count">{gen.files.length}</span>
            {changedPaths.size > 0 && (
              <span className="tab-count changed">{changedPaths.size} mod</span>
            )}
          </button>
          <button
            type="button"
            role="tab"
            className="tab-btn"
            aria-selected={activeTab === 'console'}
            onClick={() => onTabChange('console')}
          >
            <Terminal size={14} />
            <span>Readiness &amp; Build</span>
          </button>
        </div>

        <span className="grow" />

        {activeTab === 'code' && currentFile && !currentFile.asset && !currentFile.attachment && (
          <div className="btn-group">
            <button
              type="button"
              className={`btn small ${diffMode ? 'active' : ''}`}
              onClick={() => setDiffMode((v) => !v)}
              title="Toggle unified diff against previous spec edit"
            >
              <FileDiff size={13} />
              <span>Diff</span>
            </button>
            <button type="button" className="btn small" onClick={handleCopy}>
              <Copy size={13} />
              <span>Copy</span>
            </button>
          </div>
        )}
      </div>

      {activeTab === 'code' ? (
        <div className="code-body">
          <div className="file-sidebar">
            <div className="file-search">
              <input
                type="search"
                placeholder="Filter files..."
                aria-label="Filter generated files"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="file-tree">
              {treeRows.map((row) =>
                row.kind === 'dir' ? (
                  <div
                    key={row.key}
                    className="tree-dir"
                    style={{ paddingLeft: 6 + row.depth * 13 }}
                  >
                    {row.label}
                  </div>
                ) : (
                  <button
                    key={row.key}
                    type="button"
                    className="tree-file"
                    title={row.note}
                    aria-current={row.path === currentFile?.path ? 'true' : undefined}
                    style={{ paddingLeft: 6 + row.depth * 13 }}
                    onClick={() => onSelectFile(row.path)}
                  >
                    <span>{row.name}</span>
                    {row.changed && <span className="tree-dot" title="Modified by recent change" />}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="code-view">
            <div className="code-head">
              <span className="code-path">{currentFile?.path}</span>
              <span className="code-meta">
                {currentFile?.note}
                {currentFile && !currentFile.asset && !currentFile.attachment
                  ? ` \u2022 ${(currentFile.content || '').split('\n').length} lines`
                  : ''}
              </span>
            </div>

            <pre className="code-pre" tabIndex={0} aria-label="Generated file source">
              {currentFile?.attachment ? (
                <div className="code-line">
                  <span className="ln-num">1</span>
                  <span className="ln-tx">Attached document copied into docs/ on export.</span>
                </div>
              ) : currentFile?.asset ? (
                /\.jpg$/i.test(currentFile.path) ? (
                  <img
                    className="asset-preview"
                    alt={currentFile.note || currentFile.path}
                    src={`data:image/jpeg;base64,${assets[currentFile.asset] || ''}`}
                  />
                ) : currentFile.asset.endsWith('.txt') ? (
                  highlightLines(currentFile.path, atob(assets[currentFile.asset] || '')).map((html, i) => (
                    <div className="code-line" key={i}>
                      <span className="ln-num">{i + 1}</span>
                      <span className="ln-tx" dangerouslySetInnerHTML={{ __html: html || ' ' }} />
                    </div>
                  ))
                ) : (
                  <div className="code-line">
                    <span className="ln-num">1</span>
                    <span className="ln-tx">Binary asset bundled offline and copied into the exported project.</span>
                  </div>
                )
              ) : diffMode && diffResult ? (
                diffResult.map((d, i) => (
                  <div
                    key={i}
                    className={`code-line ${d.type === 'add' ? 'diff-add' : d.type === 'del' ? 'diff-del' : ''}`}
                  >
                    <span className="ln-num">{d.newNum ?? d.oldNum ?? ''}</span>
                    <span className="diff-sign">
                      {d.type === 'add' ? '+' : d.type === 'del' ? '-' : ' '}
                    </span>
                    <span className="ln-tx">{d.text || ' '}</span>
                  </div>
                ))
              ) : (
                highlighted.map((html, i) => (
                  <div className="code-line" key={i}>
                    <span className="ln-num">{i + 1}</span>
                    <span className="ln-tx" dangerouslySetInnerHTML={{ __html: html || ' ' }} />
                  </div>
                ))
              )}
            </pre>
          </div>
        </div>
      ) : (
        <div className="console-body">
          <div className="readiness-list">
            {readinessChecks.map((c) => (
              <div key={c.id} className={`check-item ${c.pass ? 'pass' : 'fail'}`}>
                <span style={{ color: c.pass ? 'var(--ok)' : 'var(--warn)', marginTop: 1 }}>
                  {c.pass ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
                </span>
                <div>
                  <div>{c.label}</div>
                  <small>{c.detail}</small>
                </div>
              </div>
            ))}
          </div>

          <div className="terminal-panel">
            <div className="terminal-bar">
              <button type="button" className="btn small primary" onClick={onExportFolder}>
                <FolderOutput size={12} />
                <span>Export Folder</span>
              </button>
              {isDesktop && (
                <>
                  <button
                    type="button"
                    className="btn small"
                    disabled={!exportedDir || !!runningStep}
                    onClick={() => onRunBuildStep('dotnet_build')}
                  >
                    <Hammer size={12} />
                    <span>dotnet build</span>
                  </button>
                  <button
                    type="button"
                    className="btn small"
                    disabled={!exportedDir || !!runningStep}
                    onClick={() => onRunBuildStep('verify_suite')}
                  >
                    <ShieldCheck size={12} />
                    <span>Verify &amp; JUnit</span>
                  </button>
                  <button
                    type="button"
                    className="btn small"
                    disabled={!exportedDir || !!runningStep}
                    onClick={() => onRunBuildStep('check_deps')}
                  >
                    <Play size={12} />
                    <span>Check Deps</span>
                  </button>
                  <button
                    type="button"
                    className="btn small"
                    disabled={!exportedDir || !!runningStep}
                    onClick={() => onRunBuildStep('export_packs')}
                  >
                    <Play size={12} />
                    <span>Export .pck</span>
                  </button>
                  <button
                    type="button"
                    className="btn small"
                    disabled={!exportedDir || !!runningStep}
                    onClick={() => onRunBuildStep('deliver_gate')}
                  >
                    <ShieldCheck size={12} />
                    <span>Auto-Deliver</span>
                  </button>
                  <button
                    type="button"
                    className="btn small"
                    disabled={!exportedDir || !!runningStep}
                    onClick={() => onRunBuildStep('full_export')}
                  >
                    <Play size={12} />
                    <span>Full Export</span>
                  </button>
                  <button type="button" className="btn small" onClick={onPickGodot}>
                    <span>{godotBinary ? 'Godot: Set' : 'Set Godot Binary'}</span>
                  </button>
                  {exportedDir && (
                    <button type="button" className="btn small" onClick={onOpenExported}>
                      <FolderOpen size={12} />
                      <span>Reveal</span>
                    </button>
                  )}
                </>
              )}
              <span className="grow" />
              <span className="pane-note" style={{ fontFamily: 'var(--font-mono)' }}>
                {isDesktop
                  ? `dotnet: ${tools?.dotnet.ok ? tools.dotnet.version : 'missing'} | godot: ${tools?.godot.ok ? tools.godot.version : 'unset'}`
                  : 'Browser mode \u2022 Run "npm run desktop:dev" for local Godot/dotnet runner'}
              </span>
            </div>

            <pre className="terminal-output">
              {buildLogs.length === 0 ? (
                exportedDir
                  ? `Exported project ready at: ${exportedDir}\nUse "Verify & JUnit" or "Auto-Deliver" above to run C++17 CTest, C# -warnaserror, headless Godot JUnit verification, and SHA-256 release packaging.`
                  : `Automated Verification, ASPICE Traceability & Delivery Console\n\n1. Click "Export Folder" (or "Download .zip") to write ${gen.resolved.name}.\n2. Every spec automatically generates:\n   - deploy/traceability_matrix.md     (ASPICE SWE.1–SWE.6 bidirectional matrix)\n   - tools/RunVerificationSuite.cs     (Headless Godot 4.8 C# verification -> JUnit XML)\n   - tools/deliver.sh                  (One-command C++ CTest + C# + Godot JUnit + SHA-256 gate)\n3. Run the full automated delivery gate from any terminal or CI runner:\n   cd ${gen.resolved.name}\n   export GODOT=/path/to/Godot_v4.8-stable_mono_linux.x86_64\n   bash tools/deliver.sh`
              ) : (
                buildLogs.map((chunk, i) => (
                  <span
                    key={i}
                    className={
                      chunk.stream === 'meta' ? 'log-meta' : chunk.stream === 'stderr' ? 'log-err' : undefined
                    }
                  >
                    {chunk.text}
                  </span>
                ))
              )}
            </pre>
          </div>
        </div>
      )}
    </section>
  );
};
