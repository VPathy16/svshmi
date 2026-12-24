import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Inspector } from './components/Inspector';
import { NavRail, STUDIO_SECTIONS } from './components/NavRail';
import { PreviewPane, type SimScenario } from './components/PreviewPane';
import { TopBar } from './components/TopBar';
import { WorkbenchPane } from './components/WorkbenchPane';
import {
  downloadProjectZip,
  exportProjectToFolder,
  exportSpecJson,
  type AttachmentBlobs,
} from './lib/exportProject';
import { computeReadiness, GB, generateSorted } from './lib/generator';
import { CAM_LABEL, CAMS } from './lib/hmiRenderer';
import type {
  BuildLogChunk,
  BuildStepKind,
  CameraId,
  DetectedTools,
  FeatureId,
  GearState,
  HmiModeName,
  OverlayOptions,
  PreviewUiState,
  SectionId,
  SimState,
  SvsSpec,
} from './types/spec';

const STORAGE_SPEC_KEY = 'svs-hmi-studio.spec.v5.4';
const STORAGE_THEME_KEY = 'svs-hmi-studio.theme';
const MAX_HISTORY = 40;

function loadInitialSpec(): SvsSpec {
  try {
    const raw = localStorage.getItem(STORAGE_SPEC_KEY);
    if (raw) return GB.normalizeSpec(JSON.parse(raw));
  } catch {
    // ignore storage errors
  }
  return GB.defaultSpec();
}

function loadInitialTheme(): 'dark' | 'light' {
  try {
    const saved = localStorage.getItem(STORAGE_THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore
  }
  return 'dark';
}

function cloneSpec(s: SvsSpec): SvsSpec {
  return JSON.parse(JSON.stringify(s)) as SvsSpec;
}

export const App: React.FC = () => {
  const [spec, setSpec] = useState<SvsSpec>(loadInitialSpec);
  const [history, setHistory] = useState<SvsSpec[]>([]);
  const [future, setFuture] = useState<SvsSpec[]>([]);
  const [theme, setTheme] = useState<'dark' | 'light'>(loadInitialTheme);
  const [section, setSection] = useState<SectionId>('hwbuffer');
  const [selectedFile, setSelectedFile] = useState<string>('native/hwbuffer_camera/include/svs_camera_buffer_api.h');
  const [activeTab, setActiveTab] = useState<'code' | 'console'>('code');
  const [previewHeightPct, setPreviewHeightPct] = useState<number>(58);
  const [toast, setToast] = useState<string>('');
  const toastTimerRef = useRef<number>(0);

  const [overlays, setOverlays] = useState<OverlayOptions>({
    showSafeAreas: false,
    showPixelGrid: false,
    showDiagHud: false,
  });

  const [sim, setSim] = useState<SimState>({
    speed: 10,
    steering: 140,
    gear: 'DRIVE',
    indicator: 'OFF',
    faults: [false, false, false, false],
    staleSignals: false,
    doorOpen: false,
    early: false,
    t: 10,
    playing: false,
    reverseHoldRemaining: 0,
    speedLocked: false,
  });

  const [uiState, setUiState] = useState({
    view: 'view_2d',
    cam: 0,
    angle: -1,
    pins: { around_mirror: false, blind_mirror: false },
    blindRight: false,
    flags: {} as Record<string, boolean>,
    orbit: { yaw: -28, elevation: 34, zoom: 1 },
    open: true,
    quick: false,
    brightness: 1,
  });

  const blobsRef = useRef<AttachmentBlobs>({});
  const prevFilesRef = useRef<Map<string, string>>(new Map());
  const [prevFileSnapshot, setPrevFileSnapshot] = useState<Map<string, string>>(() => new Map());
  const [changedPaths, setChangedPaths] = useState<Set<string>>(() => new Set());

  // Desktop Electron build runner state
  const [tools, setTools] = useState<DetectedTools | null>(null);
  const [godotBinary, setGodotBinary] = useState<string>('');
  const [exportedDir, setExportedDir] = useState<string>('');
  const [buildLogs, setBuildLogs] = useState<BuildLogChunk[]>([]);
  const [runningStep, setRunningStep] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const centerRef = useRef<HTMLDivElement>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 5000);
  }, []);

  // Theme sync
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Persist spec
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SPEC_KEY, JSON.stringify(spec));
    } catch {
      // ignore
    }
  }, [spec]);

  // Detect Electron tools & subscribe to build logs
  useEffect(() => {
    const desktop = window.svsDesktop;
    if (!desktop?.isElectron) return;
    desktop.detectTools().then(setTools).catch(() => {});
    const off = desktop.onBuildLog((chunk) => {
      setBuildLogs((prev) => [...prev, chunk]);
    });
    return off;
  }, []);

  // Generate project whenever spec changes
  const gen = useMemo(() => generateSorted(spec), [spec]);
  const readiness = useMemo(() => computeReadiness(gen), [gen]);

  // Track changed files & snapshot previous file contents for Diff view
  useEffect(() => {
    const prev = prevFilesRef.current;
    if (prev.size > 0) {
      const changed = new Set<string>();
      for (const f of gen.files) {
        if (!f.asset && !f.attachment && prev.get(f.path) !== (f.content ?? '')) {
          changed.add(f.path);
        }
      }
      if (changed.size > 0) {
        setPrevFileSnapshot(new Map(prev));
        setChangedPaths(changed);
      }
    }
    const nextMap = new Map<string, string>();
    for (const f of gen.files) {
      if (!f.asset && !f.attachment) nextMap.set(f.path, f.content ?? '');
    }
    prevFilesRef.current = nextMap;
  }, [gen]);

  // Keep selectedFile valid
  useEffect(() => {
    if (!gen.files.some((f) => f.path === selectedFile)) {
      const fallback = gen.files.find((f) => f.path === 'project.godot') || gen.files[0];
      if (fallback) setSelectedFile(fallback.path);
    }
  }, [gen.files, selectedFile]);

  // Derive full HMI UI state (matches ViewState.cs + SignalHub health)
  const derivedUi: PreviewUiState = useMemo(() => {
    const r = gen.resolved;
    const view = r.views.some((v) => v.id === uiState.view)
      ? uiState.view
      : r.views[0]?.id || '';
    const blindRight = sim.indicator !== 'OFF' ? sim.indicator === 'RIGHT' : uiState.blindRight;
    const trig = spec.mirrors.aroundTrigger;
    const visible = {
      around_mirror:
        r.on('around_mirror') &&
        (trig === 'always' || uiState.pins.around_mirror || (trig === 'reverse' && sim.gear === 'REVERSE')),
      blind_mirror: r.on('blind_mirror') && (uiState.pins.blind_mirror || sim.indicator !== 'OFF'),
    };

    const b = r.behavior;
    const reversing = sim.gear === 'REVERSE';
    const speedLocked = b.closeAboveSpeed && !reversing && (sim.speedLocked || sim.speed > b.closeSpeed);
    const open = speedLocked ? false : uiState.open;
    const canOpen = !speedLocked;
    const earlyOn = r.early && sim.early;

    const reasons: string[] = [];
    if (sim.staleSignals) reasons.push('Vehicle bus timeout');
    sim.faults.forEach((f, idx) => {
      if (f) reasons.push(`${CAM_LABEL[idx]} camera unavailable`);
    });
    const degraded = reasons.length > 0;
    const degradedReason = reasons.join(' \u2022 ');

    let mode: HmiModeName = 'STANDBY';
    if (earlyOn) mode = 'EARLY_RVC';
    else if (open) {
      if (degraded) mode = 'DEGRADED';
      else if (sim.reverseHoldRemaining > 0.05) mode = 'REVERSE_HOLD';
      else mode = 'OPEN';
    }

    return {
      ...uiState,
      view,
      blindRight,
      visible,
      open,
      canOpen,
      quick: view === 'view_2d' && r.quick ? uiState.quick : false,
      mode,
      degraded,
      degradedReason,
    };
  }, [gen.resolved, spec.mirrors.aroundTrigger, sim, uiState]);

  // Mutation helper with Undo/Redo
  const updateSpec = useCallback((updater: (draft: SvsSpec) => void) => {
    setSpec((current) => {
      const next = cloneSpec(current);
      updater(next);
      setHistory((h) => [...h.slice(-(MAX_HISTORY - 1)), current]);
      setFuture([]);
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const previous = h[h.length - 1];
      setSpec((curr) => {
        setFuture((f) => [curr, ...f]);
        return previous;
      });
      showToast('Undid last change');
      return h.slice(0, -1);
    });
  }, [showToast]);

  const handleRedo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setSpec((curr) => {
        setHistory((h) => [...h, curr]);
        return next;
      });
      showToast('Redid change');
      return f.slice(1);
    });
  }, [showToast]);

  const handleExportSpec = useCallback(async () => {
    const out = await exportSpecJson(spec, gen.resolved.name);
    if (out) showToast(`Saved ${out}`);
  }, [spec, gen.resolved.name, showToast]);

  // Global keyboard shortcuts (Ctrl+Z, Ctrl+Y, Ctrl+S)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey)) {
        e.preventDefault();
        handleRedo();
      } else if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        void handleExportSpec();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleUndo, handleRedo, handleExportSpec]);

  // Gear change handler mirroring ViewState.cs (open on reverse + reverse-exit hold countdown)
  const handleSetGear = useCallback(
    (nextGear: GearState) => {
      const r = gen.resolved;
      setSim((prev) => {
        let hold = prev.reverseHoldRemaining;
        if (nextGear === 'REVERSE') {
          hold = 0;
        } else if (
          prev.gear === 'REVERSE' &&
          r.behavior.openOnReverse &&
          r.behavior.reverseHoldSec > 0 &&
          nextGear !== 'PARK' &&
          !prev.speedLocked
        ) {
          hold = r.behavior.reverseHoldSec;
        } else if (nextGear === 'PARK') {
          hold = 0;
        }
        return { ...prev, gear: nextGear, reverseHoldRemaining: hold };
      });
      if (nextGear === 'REVERSE' && r.behavior.openOnReverse) {
        setUiState((u) => ({
          ...u,
          open: true,
          cam: r.on('view_2d') ? 1 : u.cam,
          view: r.on('view_2d') ? 'view_2d' : u.view,
        }));
      } else if (nextGear !== 'REVERSE' && r.has('vehicle.gear') && r.on('view_2d')) {
        setUiState((u) => ({ ...u, cam: 0 }));
      }
    },
    [gen.resolved]
  );

  // Playback loop + reverse-exit hold timer
  useEffect(() => {
    if (!sim.playing && sim.reverseHoldRemaining <= 0) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const r = gen.resolved;

      setSim((prev) => {
        if (prev.playing) {
          const t = (prev.t + dt) % 36;
          const rev = t < 10;
          const nextGear: GearState = rev ? 'REVERSE' : 'DRIVE';
          const speed = Math.round((rev ? 3 : t < 30 ? 6 + 5 * Math.sin(t * 0.8) : 6 + (t - 30) * 3.2) * 10) / 10;
          let locked = prev.speedLocked;
          if (speed > r.behavior.closeSpeed) locked = true;
          else if (speed <= r.behavior.reopenSpeed) locked = false;

          if (nextGear !== prev.gear && nextGear === 'REVERSE' && r.behavior.openOnReverse) {
            setUiState((u) => ({ ...u, open: true, cam: 1, view: r.on('view_2d') ? 'view_2d' : u.view }));
          } else if (nextGear !== prev.gear && nextGear !== 'REVERSE') {
            setUiState((u) => ({ ...u, cam: 0 }));
          }

          return {
            ...prev,
            t,
            early: r.early && t < 2.5,
            speed,
            speedLocked: locked,
            gear: nextGear,
            steering: Math.round((260 * Math.sin((t * Math.PI) / 4)) / 5) * 5,
            indicator: t >= 12 && t < 15 ? 'LEFT' : t >= 22 && t < 25 ? 'RIGHT' : 'OFF',
            faults: [false, false, t >= 17.5 && t < 19.5, false],
            reverseHoldRemaining: 0,
          };
        }

        if (prev.reverseHoldRemaining > 0) {
          const rem = Math.max(0, prev.reverseHoldRemaining - dt);
          if (rem === 0 && prev.gear !== 'REVERSE') {
            setUiState((u) => ({ ...u, open: false }));
          }
          return { ...prev, reverseHoldRemaining: rem };
        }
        return prev;
      });

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [sim.playing, sim.reverseHoldRemaining > 0, gen.resolved]);

  const handleSelectSection = (id: SectionId) => {
    setSection(id);
    const r = gen.resolved;
    setUiState((u) => ({
      ...u,
      view: id === 'view2d' && r.on('view_2d') ? 'view_2d' : id === 'view3d' && r.on('view_3d') ? 'view_3d' : u.view,
      pins: { around_mirror: id === 'mirrors', blind_mirror: id === 'mirrors' },
    }));
    const sec = STUDIO_SECTIONS.find((s) => s.id === id);
    if (sec && gen.files.some((f) => f.path === sec.defaultFile)) {
      setSelectedFile(sec.defaultFile);
    }
  };

  const handleApplyPreset = (presetId: string) => {
    const preset = GB.PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setHistory((h) => [...h.slice(-(MAX_HISTORY - 1)), spec]);
    setFuture([]);
    const next = preset.build();
    setSpec(next);
    setUiState((u) => ({ ...u, orbit: { yaw: next.view3d.yaw, elevation: next.view3d.elevation, zoom: 1 } }));
    showToast(`Loaded preset: ${preset.label}`);
  };

  const handleImportSpec = async () => {
    if (window.svsDesktop?.isElectron) {
      const opened = await window.svsDesktop.openSpec();
      if (!opened) return;
      try {
        const parsed = GB.normalizeSpec(JSON.parse(opened.content));
        setHistory((h) => [...h.slice(-(MAX_HISTORY - 1)), spec]);
        setSpec(parsed);
        showToast(`Imported ${opened.filePath.split(/[\\/]/).pop()}`);
      } catch {
        showToast('Invalid JSON in spec file.');
      }
      return;
    }
    fileInputRef.current?.click();
  };

  const handleExportFolder = async () => {
    if (gen.issues.some((i) => i.level === 'error')) {
      showToast('Resolve validation errors before exporting.');
      return;
    }
    try {
      const res = await exportProjectToFolder(gen, blobsRef.current);
      if (res) {
        setExportedDir(res.targetRoot);
        showToast(`Exported ${res.written} files to ${res.targetRoot}`);
      } else {
        showToast('Direct folder export requires Desktop mode or Chromium. Use Download .zip instead.');
      }
    } catch (err) {
      showToast(`Export cancelled or failed: ${(err as Error).message}`);
    }
  };

  const handleDownloadZip = async () => {
    if (gen.issues.some((i) => i.level === 'error')) {
      showToast('Resolve validation errors before downloading.');
      return;
    }
    const name = await downloadProjectZip(gen, blobsRef.current);
    showToast(`Downloaded ${name}`);
  };

  const handleRunBuildStep = async (step: BuildStepKind) => {
    if (!window.svsDesktop?.isElectron || !exportedDir) return;
    const runId = String(Date.now());
    setRunningStep(step);
    setActiveTab('console');
    const res = await window.svsDesktop.runBuildStep({
      runId,
      cwd: exportedDir,
      step,
      godotBinary: godotBinary || undefined,
    });
    setBuildLogs((prev) => [
      ...prev,
      { runId, stream: res.code === 0 ? 'meta' : 'stderr', text: `\n[exit ${res.code}]\n\n` },
    ]);
    setRunningStep(null);
    showToast(res.code === 0 ? `${step} succeeded` : `${step} exited with code ${res.code}`);
  };

  const handleHmiClick = (d: DOMStringMap) => {
    if (d.hmi) {
      const f = GB.FEATURES.find((x) => x.id === d.hmi);
      if (!f) return;
      if (f.kind === 'view') {
        setUiState((u) => ({ ...u, view: f.id, quick: false }));
      } else {
        const key = f.id as 'around_mirror' | 'blind_mirror';
        const nextPin = !derivedUi.visible[key];
        setUiState((u) => ({ ...u, pins: { ...u.pins, [key]: nextPin } }));
        if (!nextPin && key === 'blind_mirror') {
          setSim((s) => ({ ...s, indicator: 'OFF' }));
        }
      }
      return;
    }
    if (d.cam !== undefined) {
      setUiState((u) => ({ ...u, cam: Number(d.cam) }));
      return;
    }
    if (d.hmiQuick === 'toggle') {
      setUiState((u) => ({ ...u, quick: !u.quick }));
      return;
    }
    if (d.hmiQuick === 'guides') {
      setUiState((u) => {
        const on = u.flags.static_guidelines !== false || u.flags.dynamic_guidelines !== false;
        return { ...u, flags: { ...u.flags, static_guidelines: !on, dynamic_guidelines: !on } };
      });
      return;
    }
    if (d.hmiOpen) {
      if (derivedUi.canOpen) setUiState((u) => ({ ...u, open: true }));
      return;
    }
    if (d.angle !== undefined) {
      const idx = Number(d.angle);
      const targetYaw = ((((180 - idx * 45) + 180) % 360) + 360) % 360 - 180;
      setUiState((u) => ({
        ...u,
        angle: idx,
        orbit: { ...u.orbit, yaw: targetYaw, elevation: spec.view3d.elevation },
      }));
      return;
    }
    if (d.hmiFlag) {
      if (d.hmiFlag === 'mock') {
        setSim((s) => ({ ...s, playing: !s.playing }));
      } else {
        const key = d.hmiFlag;
        const flagDef = gen.resolved.flags.find((fl) => fl.id === key);
        const defaultOn = flagDef ? flagDef.def !== false : true;
        setUiState((u) => {
          const currentOn = key in u.flags ? !!u.flags[key] : defaultOn;
          return { ...u, flags: { ...u.flags, [key]: !currentOn } };
        });
      }
    }
  };

  // Draggable horizontal splitter between Preview and Workbench
  const startSplitterDrag = (e: React.MouseEvent) => {
    e.preventDefault();
    const container = centerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const onMove = (ev: MouseEvent) => {
      const pct = ((ev.clientY - rect.top) / rect.height) * 100;
      setPreviewHeightPct(Math.max(30, Math.min(78, pct)));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <div className="studio">
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          try {
            const text = await file.text();
            const parsed = GB.normalizeSpec(JSON.parse(text));
            setHistory((h) => [...h.slice(-(MAX_HISTORY - 1)), spec]);
            setSpec(parsed);
            showToast(`Imported ${file.name}`);
          } catch {
            showToast('Invalid .spec.json file.');
          }
          e.target.value = '';
        }}
      />

      <TopBar
        spec={spec}
        gen={gen}
        readinessScore={readiness.score}
        theme={theme}
        canUndo={history.length > 0}
        canRedo={future.length > 0}
        toast={toast}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onApplyPreset={handleApplyPreset}
        onImportSpec={handleImportSpec}
        onExportSpec={handleExportSpec}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onOpenReadiness={() => setActiveTab('console')}
        onExportFolder={handleExportFolder}
        onDownloadZip={handleDownloadZip}
      />

      <div className="workspace">
        <NavRail section={section} spec={spec} gen={gen} onSelectSection={handleSelectSection} />

        <div className="center-col" ref={centerRef}>
          <PreviewPane
            spec={spec}
            gen={gen}
            sim={sim}
            ui={derivedUi}
            overlays={overlays}
            heightPct={previewHeightPct}
            onToggleOverlay={(key) => setOverlays((o) => ({ ...o, [key]: !o[key] }))}
            onSimChange={setSim}
            onSetGear={handleSetGear}
            onTogglePlay={() => setSim((s) => ({ ...s, playing: !s.playing }))}
            onApplyScenario={(scenario: SimScenario) => {
              const next = scenario.apply(sim);
              setSim(next);
              setUiState((u) => ({
                ...u,
                open: !next.speedLocked,
                cam: next.gear === 'REVERSE' ? 1 : u.cam,
                view: next.gear === 'REVERSE' && gen.resolved.on('view_2d') ? 'view_2d' : u.view,
              }));
              showToast(`Scenario: ${scenario.label}`);
            }}
            onHmiClick={handleHmiClick}
            onHmiBrightness={(brightness) => setUiState((u) => ({ ...u, brightness }))}
            onOrbitDrag={(yaw, elevation, commit) => {
              setUiState((u) => ({ ...u, angle: -1, orbit: { ...u.orbit, yaw, elevation } }));
              if (commit) {
                updateSpec((d) => {
                  d.view3d.yaw = yaw;
                  d.view3d.elevation = elevation;
                });
              }
            }}
            onOrbitZoom={(factor) =>
              setUiState((u) => ({
                ...u,
                orbit: { ...u.orbit, zoom: Math.max(0.55, Math.min(1.5, u.orbit.zoom * factor)) },
              }))
            }
            onToast={showToast}
          />

          <div
            className="splitter-h"
            role="separator"
            aria-orientation="horizontal"
            aria-label="Resize preview and code panels"
            onMouseDown={startSplitterDrag}
          />

          <WorkbenchPane
            gen={gen}
            prevFileContents={prevFileSnapshot}
            changedPaths={changedPaths}
            selectedFile={selectedFile}
            activeTab={activeTab}
            readinessChecks={readiness.checks}
            tools={tools}
            godotBinary={godotBinary}
            exportedDir={exportedDir}
            buildLogs={buildLogs}
            runningStep={runningStep}
            onTabChange={setActiveTab}
            onSelectFile={setSelectedFile}
            onPickGodot={async () => {
              const bin = await window.svsDesktop?.pickGodotBinary();
              if (bin) {
                setGodotBinary(bin);
                const probe = await window.svsDesktop?.detectTools(bin);
                if (probe) setTools(probe);
              }
            }}
            onExportFolder={handleExportFolder}
            onOpenExported={() => {
              if (exportedDir) void window.svsDesktop?.openPath(exportedDir);
            }}
            onRunBuildStep={handleRunBuildStep}
            onToast={showToast}
          />
        </div>

        <Inspector
          section={section}
          spec={spec}
          gen={gen}
          onUpdateSpec={updateSpec}
          onSelectFile={(path) => {
            setSelectedFile(path);
            setActiveTab('code');
          }}
          onAttachFiles={(featureId: FeatureId, files: FileList) => {
            blobsRef.current[featureId] = blobsRef.current[featureId] || {};
            const added: Array<{ name: string; size: number }> = [];
            Array.from(files).forEach((file) => {
              const name = file.name.replace(/[^\w.\- ()]/g, '_').slice(0, 80) || 'file';
              blobsRef.current[featureId][name] = file;
              added.push({ name, size: file.size });
            });
            updateSpec((d) => {
              added.forEach((a) => {
                if (!d.attachments[featureId].some((x) => x.name === a.name)) {
                  d.attachments[featureId].push(a);
                }
              });
            });
          }}
          onDetachFile={(featureId: FeatureId, index: number) => {
            updateSpec((d) => {
              const removed = d.attachments[featureId].splice(index, 1)[0];
              if (removed && blobsRef.current[featureId]) {
                delete blobsRef.current[featureId][removed.name];
              }
            });
          }}
          onSyncOrbit={(yaw, elevation) =>
            setUiState((u) => ({
              ...u,
              orbit: {
                ...u.orbit,
                yaw: yaw !== undefined ? yaw : u.orbit.yaw,
                elevation: elevation !== undefined ? elevation : u.orbit.elevation,
              },
            }))
          }
          onDefaultCamChange={(cam: CameraId) =>
            setUiState((u) => ({ ...u, cam: CAMS.indexOf(cam) }))
          }
          onExportFolder={handleExportFolder}
          onToast={showToast}
        />
      </div>
    </div>
  );
};

export default App;
