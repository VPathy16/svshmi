import React, { useEffect, useRef, useState } from 'react';
import { Activity, Camera, Film, Grid3x3, Pause, Play, Radio, Scan, Video, X } from 'lucide-react';
import {
  applyHilPacketToSim,
  HilRelayClient,
  simToHilPayload,
  type HilRelayStatus,
} from '../lib/hilRelay';
import {
  buildHmiDom,
  CAM_LABEL,
  captureStageSnapshot,
  clearLiveVideo,
  getLiveVideoInfo,
  hasAnyLiveVideo,
  paintHmiDom,
  setLiveVideoFile,
  setLiveWebcam,
  setPreviewReadyCallback,
} from '../lib/hmiRenderer';
import type {
  GearState,
  GeneratedProject,
  OverlayOptions,
  PreviewUiState,
  SimState,
  SvsSpec,
  TurnIndicatorState,
} from '../types/spec';

export interface SimScenario {
  id: string;
  label: string;
  apply: (prev: SimState) => SimState;
}

export const SIM_SCENARIOS: SimScenario[] = [
  {
    id: 'reverse_bay',
    label: 'Reverse Bay Exit',
    apply: (s) => ({ ...s, playing: false, gear: 'REVERSE', speed: 4, steering: -195, indicator: 'OFF', faults: [false, false, false, false], staleSignals: false, early: false, reverseHoldRemaining: 0, speedLocked: false }),
  },
  {
    id: 'parallel_park',
    label: 'Parallel Park Curb',
    apply: (s) => ({ ...s, playing: false, gear: 'DRIVE', speed: 6, steering: 280, indicator: 'RIGHT', faults: [false, false, false, false], staleSignals: false, early: false, reverseHoldRemaining: 0, speedLocked: false }),
  },
  {
    id: 'highway_lockout',
    label: 'Highway Speed Lockout',
    apply: (s) => ({ ...s, playing: false, gear: 'DRIVE', speed: 42, steering: 0, indicator: 'OFF', faults: [false, false, false, false], staleSignals: false, early: false, reverseHoldRemaining: 0, speedLocked: true }),
  },
  {
    id: 'rear_cam_fault',
    label: 'Rear Camera Fault in R',
    apply: (s) => ({ ...s, playing: false, gear: 'REVERSE', speed: 3, steering: -80, indicator: 'OFF', faults: [false, true, false, false], staleSignals: false, early: false, reverseHoldRemaining: 0, speedLocked: false }),
  },
  {
    id: 'bus_stale',
    label: 'Vehicle Bus Timeout (Stale)',
    apply: (s) => ({ ...s, playing: false, gear: 'DRIVE', speed: 8, steering: 40, indicator: 'OFF', faults: [false, false, false, false], staleSignals: true, early: false, reverseHoldRemaining: 0, speedLocked: false }),
  },
  {
    id: 'early_rvc',
    label: 'Early Boot RVC Stage',
    apply: (s) => ({ ...s, playing: false, gear: 'REVERSE', speed: 0, steering: 0, indicator: 'OFF', faults: [false, false, false, false], staleSignals: false, early: true, reverseHoldRemaining: 0, speedLocked: false }),
  },
  {
    id: 'blind_spot',
    label: 'Blind Spot Overtake',
    apply: (s) => ({ ...s, playing: false, gear: 'DRIVE', speed: 10, steering: -35, indicator: 'LEFT', faults: [false, false, false, false], staleSignals: false, early: false, reverseHoldRemaining: 0, speedLocked: false }),
  },
];

interface PreviewPaneProps {
  spec: SvsSpec;
  gen: GeneratedProject;
  sim: SimState;
  ui: PreviewUiState;
  overlays: OverlayOptions;
  heightPct: number;
  onToggleOverlay: (key: keyof OverlayOptions) => void;
  onSimChange: (updater: (prev: SimState) => SimState) => void;
  onSetGear: (gear: GearState) => void;
  onTogglePlay: () => void;
  onApplyScenario: (scenario: SimScenario) => void;
  onHmiClick: (dataset: DOMStringMap) => void;
  onHmiBrightness: (val: number) => void;
  onOrbitDrag: (yaw: number, elevation: number, commit: boolean) => void;
  onOrbitZoom: (factor: number) => void;
  onToast: (msg: string) => void;
}

export const PreviewPane: React.FC<PreviewPaneProps> = ({
  spec,
  gen,
  sim,
  ui,
  overlays,
  heightPct,
  onToggleOverlay,
  onSimChange,
  onSetGear,
  onTogglePlay,
  onApplyScenario,
  onHmiClick,
  onHmiBrightness,
  onOrbitDrag,
  onOrbitZoom,
  onToast,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const [scalePct, setScalePct] = useState(100);
  const [liveTick, setLiveTick] = useState(0);
  const [hilStatus, setHilStatus] = useState<HilRelayStatus>({
    active: false,
    connected: false,
    transport: 'idle',
    targetPort: 45770,
    listenPort: 45771,
    txCount: 0,
    rxCount: 0,
  });
  const hilClientRef = useRef<HilRelayClient | null>(null);
  const suppressHilTxRef = useRef<number>(0);
  const dragRef = useRef<{ x: number; y: number; yaw: number; elevation: number } | null>(null);

  const r = gen.resolved;
  const activeCamInfo = getLiveVideoInfo(ui.cam);

  useEffect(() => {
    const client = new HilRelayClient(
      (st) => setHilStatus(st),
      (pkt) => {
        suppressHilTxRef.current = performance.now() + 80;
        onSimChange((prev) => applyHilPacketToSim(prev, pkt));
      }
    );
    hilClientRef.current = client;
    return () => {
      void client.stop();
      hilClientRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!hilStatus.active || !hilClientRef.current) return;
    if (performance.now() < suppressHilTxRef.current) return;
    hilClientRef.current.sendTelemetry(simToHilPayload(sim));
  }, [
    hilStatus.active,
    sim.speed,
    sim.steering,
    sim.gear,
    sim.indicator,
    sim.doorOpen,
    sim.early,
    sim.faults,
  ]);

  const layoutScreen = () => {
    const body = stageRef.current;
    const frame = frameRef.current;
    const wrap = wrapRef.current;
    const screen = screenRef.current;
    if (!body || !frame || !wrap || !screen) return;

    const W = spec.project.width;
    const H = spec.project.height;
    const cs = getComputedStyle(body);
    const availW = body.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const availH = body.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const k = Math.max(0.05, Math.min(availW / W, availH / H));
    const w = Math.floor(W * k);
    const h = Math.floor(H * k);

    frame.style.width = `${w}px`;
    wrap.style.width = `${w}px`;
    wrap.style.height = `${h}px`;
    screen.style.width = `${W}px`;
    screen.style.height = `${H}px`;
    screen.style.transform = `scale(${w / W})`;
    setScalePct(Math.round((w / W) * 100));
  };

  // Rebuild DOM when structural HMI props change
  useEffect(() => {
    const screen = screenRef.current;
    if (!screen) return;
    layoutScreen();
    buildHmiDom(screen, spec, r, ui, overlays);
    paintHmiDom(screen, spec, r, ui, sim);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    spec,
    ui.view,
    overlays.showSafeAreas,
    overlays.showPixelGrid,
    overlays.showDiagHud,
    heightPct,
  ]);

  // Repaint on every simulator or UI interaction change
  useEffect(() => {
    const screen = screenRef.current;
    if (!screen) return;
    paintHmiDom(screen, spec, r, ui, sim);
  }, [spec, r, ui, sim, liveTick]);

  // Continuous repaint loop while any real video file or webcam stream is active
  useEffect(() => {
    if (!hasAnyLiveVideo()) return;
    let raf = 0;
    const pump = () => {
      if (screenRef.current) paintHmiDom(screenRef.current, spec, r, ui, sim);
      raf = requestAnimationFrame(pump);
    };
    raf = requestAnimationFrame(pump);
    return () => cancelAnimationFrame(raf);
  }, [spec, r, ui, sim, liveTick]);

  // Re-layout on container resize & asset image loads
  useEffect(() => {
    const body = stageRef.current;
    if (!body) return;
    const obs = new ResizeObserver(() => {
      layoutScreen();
      if (screenRef.current) paintHmiDom(screenRef.current, spec, r, ui, sim);
    });
    obs.observe(body);
    setPreviewReadyCallback(() => {
      if (screenRef.current) paintHmiDom(screenRef.current, spec, r, ui, sim);
    });
    return () => {
      obs.disconnect();
      setPreviewReadyCallback(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec, r, ui, sim]);

  const handleScreenClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = (e.target as HTMLElement).closest<HTMLElement>('button, [data-hmi], [data-cam], [data-angle]');
    if (!target) return;
    onHmiClick(target.dataset);
  };

  const handleScreenInput = (e: React.FormEvent<HTMLDivElement>) => {
    const t = e.target as HTMLInputElement;
    if ('hmiBrightness' in t.dataset) {
      onHmiBrightness(Number(t.value));
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = (e.target as HTMLElement).closest?.('.hmi-3d');
    if (!el) return;
    dragRef.current = { x: e.clientX, y: e.clientY, yaw: ui.orbit.yaw, elevation: ui.orbit.elevation };
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // optional
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const yaw = ((((dragRef.current.yaw - (e.clientX - dragRef.current.x) * 0.45) + 180) % 360) + 360) % 360 - 180;
    const elevation = Math.max(12, Math.min(85, dragRef.current.elevation + (e.clientY - dragRef.current.y) * 0.3));
    onOrbitDrag(yaw, elevation, false);
  };

  const handlePointerUp = () => {
    if (!dragRef.current) return;
    dragRef.current = null;
    onOrbitDrag(Math.round(ui.orbit.yaw), Math.round(ui.orbit.elevation), true);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!spec.view3d.pinchZoom) return;
    if (!(e.target as HTMLElement).closest?.('.hmi-3d')) return;
    e.preventDefault();
    onOrbitZoom(e.deltaY < 0 ? 0.92 : 1.08);
  };

  const viewDesc = () => {
    if (r.early && sim.early) return 'Early RVC — full-screen rear camera';
    if (!ui.open) return 'Standby screen';
    const f = r.features.find((x) => x.id === ui.view);
    const base = f ? f.title : 'No main view';
    if (ui.view !== 'view_2d') return base;
    const srcTag = activeCamInfo.kind === 'mock' ? 'Mock' : activeCamInfo.kind === 'webcam' ? 'Live Webcam' : activeCamInfo.label;
    return `${base} • ${CAM_LABEL[ui.cam]} (${srcTag})`;
  };

  const h = r.has;

  return (
    <section className="preview-pane" style={{ height: `${heightPct}%` }} aria-label="Live HMI preview">
      <input
        ref={videoInputRef}
        type="file"
        accept="video/*"
        hidden
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          try {
            const name = await setLiveVideoFile(ui.cam, file);
            setLiveTick((n) => n + 1);
            onToast(`Loaded live video "${name}" on ${CAM_LABEL[ui.cam]} camera`);
          } catch (err) {
            onToast((err as Error).message || 'Failed to load video file');
          }
          e.target.value = '';
        }}
      />

      <div className="pane-head">
        <h2>Live Preview</h2>
        <span className="mode-badge" data-mode={ui.mode}>{ui.mode}</span>
        {r.hwbuffer.enabled && (
          <span className="hwbuf-badge" title={`Generated C++17 HardwareBuffer pipeline (${r.hwbuffer.backend})`}>
            HWBuf • {r.hwbuffer.pixelFormat} {r.hwbuffer.frameWidth}×{r.hwbuffer.frameHeight}
          </span>
        )}
        {hilStatus.active && (
          <span
            className="hwbuf-badge"
            data-testid="hil-udp-badge"
            title={`Live UDP Hardware-in-the-Loop Relay (TX -> 127.0.0.1:${hilStatus.targetPort}, RX <- 127.0.0.1:${hilStatus.listenPort})`}
          >
            HIL :{hilStatus.targetPort} • TX {hilStatus.txCount} / RX {hilStatus.rxCount}
          </span>
        )}
        <span className="pane-note" title={viewDesc()}>{viewDesc()}</span>
        <span className="grow" />
        <span className="pane-note" style={{ fontFamily: 'var(--font-mono)', flex: 'none' }}>{scalePct}%</span>
        <div className="btn-group">
          <button
            type="button"
            data-testid="hil-udp-btn"
            className={`btn small ${hilStatus.active ? 'active' : ''}`}
            onClick={async () => {
              const client = hilClientRef.current;
              if (!client) return;
              if (hilStatus.active) {
                await client.stop();
                onToast('Disconnected live UDP/CAN HIL telemetry link');
              } else {
                const ok = await client.start(45771, 45770);
                if (ok) {
                  client.sendTelemetry(simToHilPayload(sim));
                  onToast('Live HIL UDP link active (TX :45770 -> Godot / RX :45771 <- SocketCAN)');
                } else {
                  onToast('HIL UDP relay unavailable in this environment');
                }
              }
            }}
            title="Toggle bidirectional UDP/SocketCAN Hardware-in-the-Loop live link (:45770 TX / :45771 RX)"
          >
            <Radio size={13} />
            <span>HIL UDP</span>
          </button>
          <button
            type="button"
            className={`btn small ${activeCamInfo.kind === 'file' ? 'active' : ''}`}
            onClick={() => videoInputRef.current?.click()}
            title={`Load a real MP4/WebM video file onto the ${CAM_LABEL[ui.cam]} camera feed`}
          >
            <Film size={13} />
            <span>Video</span>
          </button>
          <button
            type="button"
            className={`btn small ${activeCamInfo.kind === 'webcam' ? 'active' : ''}`}
            onClick={async () => {
              if (activeCamInfo.kind === 'webcam') {
                clearLiveVideo(ui.cam);
                setLiveTick((n) => n + 1);
                onToast(`Stopped webcam on ${CAM_LABEL[ui.cam]} camera`);
                return;
              }
              try {
                const label = await setLiveWebcam(ui.cam);
                setLiveTick((n) => n + 1);
                onToast(`Streaming "${label}" on ${CAM_LABEL[ui.cam]} camera`);
              } catch (err) {
                onToast((err as Error).message || 'Webcam unavailable');
              }
            }}
            title={`Stream live webcam onto the ${CAM_LABEL[ui.cam]} camera feed`}
          >
            <Video size={13} />
            <span>Cam</span>
          </button>
          {activeCamInfo.kind !== 'mock' && (
            <button
              type="button"
              className="btn small"
              onClick={() => {
                clearLiveVideo(ui.cam);
                setLiveTick((n) => n + 1);
                onToast(`Restored mock still on ${CAM_LABEL[ui.cam]} camera`);
              }}
              title="Clear live video stream for active camera"
            >
              <X size={13} />
            </button>
          )}
          <button
            type="button"
            className={`btn small ${overlays.showSafeAreas ? 'active' : ''}`}
            onClick={() => onToggleOverlay('showSafeAreas')}
            title="Show dock safe-area margins"
          >
            <Scan size={13} />
            <span>Safe</span>
          </button>
          <button
            type="button"
            className={`btn small ${overlays.showPixelGrid ? 'active' : ''}`}
            onClick={() => onToggleOverlay('showPixelGrid')}
            title="Toggle 80px calibration grid"
          >
            <Grid3x3 size={13} />
            <span>Grid</span>
          </button>
          <button
            type="button"
            className={`btn small ${overlays.showDiagHud ? 'active' : ''}`}
            onClick={() => onToggleOverlay('showDiagHud')}
            title="Toggle F12 Diagnostics HUD overlay"
          >
            <Activity size={13} />
            <span>HUD</span>
          </button>
          <button
            type="button"
            className="btn small"
            onClick={() => {
              if (screenRef.current && captureStageSnapshot(screenRef.current, r.name)) {
                onToast(`Saved ${r.name}_preview.png`);
              } else {
                onToast('Switch to a camera view to capture a frame snapshot.');
              }
            }}
            title="Export live preview canvas as PNG"
          >
            <Camera size={13} />
            <span>PNG</span>
          </button>
        </div>
      </div>

      <div className="viewport-stage" ref={stageRef}>
        <div className="screen-frame" ref={frameRef}>
          <div className="dim-ruler dim-x"><span>{spec.project.width} px</span></div>
          <div className="dim-ruler dim-y"><span>{spec.project.height} px</span></div>
          <div
            className="screen-wrap"
            ref={wrapRef}
            onClick={handleScreenClick}
            onInput={handleScreenInput}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={handleWheel}
          >
            <div className="screen-canvas-host" ref={screenRef} />
          </div>
        </div>
      </div>

      <div className="sim-dock" aria-label="Vehicle signal simulator">
        <div className="sim-row">
          <button
            type="button"
            className={`btn small ${sim.playing ? 'active' : ''}`}
            onClick={onTogglePlay}
          >
            {sim.playing ? <Pause size={12} /> : <Play size={12} />}
            <span>{sim.playing ? 'Pause Trip' : 'Play Trip'}</span>
          </button>

          <select
            className="sel-input"
            style={{ height: 26, fontSize: 12 }}
            aria-label="Run test scenario"
            defaultValue=""
            onChange={(e) => {
              const found = SIM_SCENARIOS.find((s) => s.id === e.target.value);
              if (found) onApplyScenario(found);
              e.target.value = '';
            }}
          >
            <option value="" disabled>Test scenario...</option>
            {SIM_SCENARIOS.map((sc) => (
              <option key={sc.id} value={sc.id}>{sc.label}</option>
            ))}
          </select>

          <div className="sim-ctl" style={{ flex: '1 1 140px' }}>
            <label htmlFor="sim-time">t</label>
            <input
              id="sim-time"
              className="sim-scrubber"
              type="range"
              min={0}
              max={36}
              step={0.1}
              value={sim.t}
              onChange={(e) => {
                const t = Number(e.target.value);
                onSimChange((p) => ({ ...p, t }));
              }}
            />
            <output>{sim.t.toFixed(1)}s</output>
          </div>

          {h('camera.fault') && (
            <div className="sim-ctl">
              <span className="lbl">Cam Fault</span>
              <div className="fault-pills" role="group" aria-label="Inject camera faults">
                {['F', 'R', 'L', 'Ri'].map((tag, i) => (
                  <button
                    key={tag}
                    type="button"
                    className="fault-pill"
                    aria-pressed={sim.faults[i]}
                    title={`Toggle ${CAM_LABEL[i]} camera fault`}
                    onClick={() =>
                      onSimChange((p) => {
                        const next: [boolean, boolean, boolean, boolean] = [...p.faults];
                        next[i] = !next[i];
                        return { ...p, faults: next };
                      })
                    }
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="sim-ctl">
            <button
              type="button"
              className="fault-pill"
              aria-pressed={sim.staleSignals}
              title="Simulate vehicle bus watchdog timeout (SignalQuality.Stale)"
              onClick={() => onSimChange((p) => ({ ...p, staleSignals: !p.staleSignals }))}
            >
              Bus Stale
            </button>
          </div>

          {h('body.door_open') && (
            <div className="sim-ctl">
              <button
                type="button"
                className="fault-pill"
                aria-pressed={sim.doorOpen}
                onClick={() => onSimChange((p) => ({ ...p, doorOpen: !p.doorOpen }))}
              >
                Door Open
              </button>
            </div>
          )}
        </div>

        <div className="sim-row">
          {h('vehicle.gear') && (
            <div className="sim-ctl">
              <span className="lbl">Gear</span>
              <div className="seg" role="group" aria-label="Gear">
                {(['PARK', 'REVERSE', 'NEUTRAL', 'DRIVE'] as GearState[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    style={{ height: 24, padding: '0 8px' }}
                    aria-pressed={sim.gear === g}
                    onClick={() => onSetGear(g)}
                  >
                    {g[0]}
                  </button>
                ))}
              </div>
            </div>
          )}

          {h('vehicle.speed') && (
            <div className="sim-ctl">
              <label htmlFor="sim-spd">Speed</label>
              <input
                id="sim-spd"
                type="range"
                min={0}
                max={60}
                step={1}
                value={sim.speed}
                onChange={(e) => {
                  const speed = Number(e.target.value);
                  onSimChange((p) => {
                    let locked = p.speedLocked;
                    if (speed > r.behavior.closeSpeed) locked = true;
                    else if (speed <= r.behavior.reopenSpeed) locked = false;
                    return { ...p, speed, speedLocked: locked };
                  });
                }}
              />
              <output>{Math.round(sim.speed)} km/h</output>
            </div>
          )}

          {h('vehicle.steering_angle') && (
            <div className="sim-ctl">
              <label htmlFor="sim-str">Steer</label>
              <input
                id="sim-str"
                type="range"
                min={-400}
                max={400}
                step={5}
                value={sim.steering}
                onChange={(e) => onSimChange((p) => ({ ...p, steering: Number(e.target.value) }))}
              />
              <output>{sim.steering}&deg;</output>
            </div>
          )}

          {h('vehicle.turn_indicator') && (
            <div className="sim-ctl">
              <span className="lbl">Turn</span>
              <div className="seg" role="group" aria-label="Turn indicator">
                {(['LEFT', 'OFF', 'RIGHT'] as TurnIndicatorState[]).map((ind) => (
                  <button
                    key={ind}
                    type="button"
                    style={{ height: 24, padding: '0 7px' }}
                    aria-pressed={sim.indicator === ind}
                    onClick={() => onSimChange((p) => ({ ...p, indicator: ind }))}
                  >
                    {ind === 'OFF' ? 'Off' : ind === 'LEFT' ? 'L' : 'R'}
                  </button>
                ))}
              </div>
            </div>
          )}

          {h('camera.early_rvc') && (
            <div className="sim-ctl">
              <span className="lbl">EarlyRvc</span>
              <div className="seg" role="group" aria-label="Early RVC">
                <button
                  type="button"
                  style={{ height: 24, padding: '0 7px' }}
                  aria-pressed={!sim.early}
                  onClick={() => onSimChange((p) => ({ ...p, early: false }))}
                >
                  Off
                </button>
                <button
                  type="button"
                  style={{ height: 24, padding: '0 7px' }}
                  aria-pressed={sim.early}
                  onClick={() => onSimChange((p) => ({ ...p, early: true }))}
                >
                  On
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
