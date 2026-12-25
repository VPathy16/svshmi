import React, { useRef, useState } from 'react';
import { Box, Copy, FileCode2, FolderOutput, RotateCcw, Upload } from 'lucide-react';
import { csKey, GB, pascal } from '../lib/generator';
import {
  clearCustomVehicleGlb,
  getCustomVehicleGlbMeta,
  loadCustomVehicleGlb,
  type CustomVehicleGlbMeta,
} from '../lib/hmiRenderer';
import { VisualCalibrationPad } from './VisualCalibrationPad';
import type {
  BridgePlatform,
  CameraId,
  CameraPipelineMode,
  FeatureId,
  GeneratedProject,
  HwBufferBackend,
  HwBufferPixelFormat,
  HwBufferQueuePolicy,
  RendererMethod,
  SectionId,
  SvsSpec,
} from '../types/spec';

interface InspectorProps {
  section: SectionId;
  spec: SvsSpec;
  gen: GeneratedProject;
  onUpdateSpec: (updater: (draft: SvsSpec) => void) => void;
  onSelectFile: (path: string) => void;
  onAttachFiles: (featureId: FeatureId, files: FileList) => void;
  onDetachFile: (featureId: FeatureId, index: number) => void;
  onSyncOrbit: (yaw?: number, elevation?: number) => void;
  onDefaultCamChange: (cam: CameraId) => void;
  onExportFolder: () => void;
  onToast?: (msg: string) => void;
}

const SwitchRow: React.FC<{
  label: string;
  hint?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
}> = ({ label, hint, checked, disabled, onChange }) => (
  <div className="row">
    <span className="row-label">
      {label}
      {hint && <small>{hint}</small>}
    </span>
    <button
      type="button"
      className="sw"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
    />
  </div>
);

const SegRow: React.FC<{
  label: string;
  hint?: string;
  value: string;
  options: Array<[string, string]>;
  onChange: (val: string) => void;
}> = ({ label, hint, value, options, onChange }) => (
  <div className="row stack">
    <span className="row-label">
      {label}
      {hint && <small>{hint}</small>}
    </span>
    <div className="seg" role="group" aria-label={label}>
      {options.map(([v, l]) => (
        <button
          key={v}
          type="button"
          aria-pressed={String(v) === String(value)}
          onClick={() => onChange(v)}
        >
          {l}
        </button>
      ))}
    </div>
  </div>
);

const NumRow: React.FC<{
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  slider?: boolean;
  onChange: (val: number) => void;
}> = ({ label, hint, value, min, max, step, unit, slider, onChange }) => {
  const clamp = (raw: number) => {
    if (!Number.isFinite(raw)) return value;
    return Math.min(max, Math.max(min, raw));
  };
  return (
    <div className="row stack">
      <span className="row-label">
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <span className={slider ? 'slide-wrap' : undefined}>
        {slider && (
          <input
            type="range"
            aria-label={label}
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(e) => onChange(clamp(parseFloat(e.target.value)))}
          />
        )}
        <span className="num-box">
          <input
            type="number"
            aria-label={label}
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(e) => {
              const parsed = parseFloat(e.target.value);
              if (Number.isFinite(parsed)) onChange(clamp(parsed));
            }}
          />
          <span className="unit">{unit}</span>
        </span>
      </span>
    </div>
  );
};

export const Inspector: React.FC<InspectorProps> = ({
  section,
  spec,
  gen,
  onUpdateSpec,
  onSelectFile,
  onAttachFiles,
  onDetachFile,
  onSyncOrbit,
  onDefaultCamChange,
  onExportFolder,
  onToast,
}) => {
  const [calCam, setCalCam] = useState<CameraId>('front');
  const [customGlb, setCustomGlb] = useState<CustomVehicleGlbMeta | null>(() => getCustomVehicleGlbMeta());
  const glbInputRef = useRef<HTMLInputElement | null>(null);
  const r = gen.resolved;
  const hw = r.hwbuffer;

  const handleGlbUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const meta = await loadCustomVehicleGlb(file);
      setCustomGlb(meta);
      onToast?.(`Loaded custom 3D vehicle: ${meta.fileName} (${meta.triangleCount.toLocaleString()} tris)`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not parse .glb file';
      onToast?.(`GLB Import Error: ${msg}`);
    }
  };

  const handleGlbReset = () => {
    clearCustomVehicleGlb();
    setCustomGlb(null);
    onToast?.('Restored bundled 2024 Highland 3D vehicle');
  };

  const renderCustomGlbCard = () => (
    <div className="insp-group">
      <h3>3D Vehicle Mesh (.glb Importer)</h3>
      <input
        ref={glbInputRef}
        type="file"
        accept=".glb,model/gltf-binary"
        style={{ display: 'none' }}
        onChange={handleGlbUpload}
      />
      <div className="row">
        <span className="row-label">
          {customGlb ? customGlb.fileName : 'Bundled Highland Sedan (.glb)'}
          <small>
            {customGlb
              ? `${(customGlb.byteLength / 1024).toFixed(1)} KB · ${customGlb.meshCount} meshes · ${customGlb.triangleCount.toLocaleString()} tris · ${
                  customGlb.wheelNodes.length === 4 ? '4/4 steerable wheels' : 'auto-scaled chassis'
                }`
              : 'glTF 2.0 PBR clearcoat + steerable wheel_fl..rr nodes (bundled in export)'}
          </small>
        </span>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <button
            type="button"
            className="btn small"
            data-testid="import-glb-btn"
            onClick={() => glbInputRef.current?.click()}
            title="Import custom binary glTF 2.0 (.glb) vehicle mesh"
          >
            <Upload size={12} />
            <span>Import .glb</span>
          </button>
          {customGlb && (
            <button
              type="button"
              className="btn small"
              onClick={handleGlbReset}
              title="Restore default bundled 3D vehicle"
            >
              <RotateCcw size={12} />
            </button>
          )}
        </div>
      </div>
      {customGlb && (
        <div className="row">
          <span className="row-label">
            <small>
              Native bounds: {customGlb.nativeSizeM[0]} × {customGlb.nativeSizeM[1]} × {customGlb.nativeSizeM[2]} m
              &rarr; auto-fitted to {spec.vehicle.length.toFixed(2)} m &amp; exported as <code>common/car/car_suv.glb</code>
            </small>
          </span>
          <span className="badge plain">
            <Box size={11} style={{ marginRight: 4 }} />
            Custom GLB
          </span>
        </div>
      )}
    </div>
  );

  const cppSnippet =
    hw.backend === 'linux_dmabuf'
      ? `#include "svs_camera_buffer_api.h"\n\n// Any C++ class / V4L2 / GStreamer thread:\nsvs::CameraBufferHub::instance().push_dmabuf(\n    svs::CameraId::Rear, dmabuf_fd,\n    ${hw.frameWidth}, ${hw.frameHeight}, stride_bytes, drm_fourcc,\n    svs::PixelFormat::${hw.pixelFormat}, pts_ns);`
      : `#include "svs_camera_buffer_api.h"\n\n// Any C++ class / AAOS EVS / Camera2 NDK thread:\nsvs::CameraBufferHub::instance().push_hardware_buffer(\n    svs::CameraId::Rear, ahwb_ptr,\n    ${hw.frameWidth}, ${hw.frameHeight},\n    svs::PixelFormat::${hw.pixelFormat}, pts_ns);`;

  const featureReads = (id: FeatureId): string[] => {
    const cam = ['camera.feed', 'camera.fault'];
    const opt = (...keys: string[]) => keys.filter((k) => r.has(k));
    if (id === 'view_2d')
      return [...cam, ...opt('vehicle.speed', 'vehicle.gear', 'vehicle.steering_angle', 'body.door_open', 'sensor.ultrasonic_distance')];
    if (id === 'view_3d') return cam;
    if (id === 'around_mirror') return [...cam, ...(spec.mirrors.aroundTrigger === 'reverse' ? ['vehicle.gear'] : [])];
    if (id === 'blind_mirror') return [...cam, 'vehicle.turn_indicator'];
    return [];
  };

  const renderIssues = () =>
    gen.issues.length > 0 ? (
      <ul className="issues-list">
        {gen.issues.map((issue, idx) => (
          <li key={idx} data-level={issue.level}>
            <span>{issue.text}</span>
          </li>
        ))}
      </ul>
    ) : null;

  return (
    <aside className="inspector" aria-label="Configuration inspector">
      {section === 'hwbuffer' && (
        <>
          <div className="insp-head">
            <h2>HardwareBuffer C++ Pipeline</h2>
            <p>
              Zero-copy C++17 video ingestion library (<code>svs::CameraBufferHub</code> + <code>extern "C"</code> ABI)
              callable from any external C++ class on any thread, bridged into 2D camera feeds via Godot 4 GDExtension.
            </p>
          </div>
          {renderIssues()}

          <div className="insp-group">
            <h3>Native Ingestion Library</h3>
            <SwitchRow
              label="Generate C++17 HardwareBuffer library"
              hint="Emits native/hwbuffer_camera/ with CMake, shared lib, GDExtension & demo"
              checked={spec.hwbuffer.enabled}
              onChange={(v) => onUpdateSpec((d) => { d.hwbuffer.enabled = v; })}
            />
            {spec.hwbuffer.enabled && (
              <>
                <SegRow
                  label="Target Buffer HAL"
                  hint="Android AHardwareBuffer* (EVS/Camera2), Linux DMA-BUF fd, or both"
                  value={spec.hwbuffer.backend}
                  options={[
                    ['dual_hal', 'Dual HAL'],
                    ['android_ahwb', 'Android AHWB'],
                    ['linux_dmabuf', 'Linux DMA-BUF'],
                  ]}
                  onChange={(v) => onUpdateSpec((d) => { d.hwbuffer.backend = v as HwBufferBackend; })}
                />
                <SegRow
                  label="Pixel Format"
                  hint="Native buffer layout passed by the camera HAL"
                  value={spec.hwbuffer.pixelFormat}
                  options={[
                    ['NV12', 'NV12'],
                    ['RGBA8888', 'RGBA8888'],
                    ['RGBX8888', 'RGBX8888'],
                    ['YUYV', 'YUYV'],
                  ]}
                  onChange={(v) => onUpdateSpec((d) => { d.hwbuffer.pixelFormat = v as HwBufferPixelFormat; })}
                />
                <div className="row stack">
                  <label className="row-label" htmlFor="hwb-res">Camera capture resolution</label>
                  <select
                    id="hwb-res"
                    className="sel-input"
                    value={`${spec.hwbuffer.frameWidth}x${spec.hwbuffer.frameHeight}`}
                    onChange={(e) => {
                      const [w, h] = e.target.value.split('x').map(Number);
                      onUpdateSpec((d) => {
                        d.hwbuffer.frameWidth = w;
                        d.hwbuffer.frameHeight = h;
                      });
                    }}
                  >
                    <option value="1280x800">1280 × 800 (Automotive 1MP)</option>
                    <option value="1280x720">1280 × 720 (720p HD)</option>
                    <option value="1920x1080">1920 × 1080 (1080p Full HD)</option>
                    <option value="1920x1200">1920 × 1200 (2.3MP GMSL2)</option>
                  </select>
                </div>
                <SegRow
                  label="Target Frame Rate"
                  value={String(spec.hwbuffer.targetFps)}
                  options={[
                    ['30', '30 FPS'],
                    ['60', '60 FPS'],
                  ]}
                  onChange={(v) => onUpdateSpec((d) => { d.hwbuffer.targetFps = Number(v); })}
                />
                <SegRow
                  label="Queue Drop Policy"
                  hint="Latest-frame drops stale frames to keep rear-view latency minimal"
                  value={spec.hwbuffer.queuePolicy}
                  options={[
                    ['latest_drop_old', 'Latest (Zero-Lag)'],
                    ['fifo_2', '2-Deep FIFO'],
                  ]}
                  onChange={(v) => onUpdateSpec((d) => { d.hwbuffer.queuePolicy = v as HwBufferQueuePolicy; })}
                />
                <SwitchRow
                  label="Zero-copy ExternalTexture"
                  hint="Bind EGL/Vulkan external texture directly; auto-fallback to CPU ImageTexture"
                  checked={spec.hwbuffer.zeroCopyExternalTexture}
                  onChange={(v) => onUpdateSpec((d) => { d.hwbuffer.zeroCopyExternalTexture = v; })}
                />
                <SwitchRow
                  label='Export extern "C" C ABI'
                  hint="Allows dlopen/dlsym, Rust FFI, JNI, or C# P/Invoke callers"
                  checked={spec.hwbuffer.exportCAbi}
                  onChange={(v) => onUpdateSpec((d) => { d.hwbuffer.exportCAbi = v; })}
                />
                <SwitchRow
                  label="Auto-disable MockPlayer on live frame"
                  hint="CameraPipeline stops mock stills immediately on first C++ frame"
                  checked={spec.hwbuffer.autoDisableMock}
                  onChange={(v) => onUpdateSpec((d) => { d.hwbuffer.autoDisableMock = v; })}
                />
              </>
            )}
          </div>

          {spec.hwbuffer.enabled && (
            <>
              <div className="insp-group">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                  <h3 style={{ margin: 0 }}>C++ Caller Integration</h3>
                  <button
                    type="button"
                    className="btn small"
                    onClick={() => {
                      navigator.clipboard?.writeText(cppSnippet).catch(() => {});
                      onToast?.('Copied C++ HardwareBuffer snippet');
                    }}
                  >
                    <Copy size={12} />
                    <span>Copy C++</span>
                  </button>
                </div>
                <pre className="cpp-snippet">{cppSnippet}</pre>
              </div>

              <div className="insp-group">
                <h3>Generated C++ Sources</h3>
                <div className="file-link-list">
                  {[
                    ['native/hwbuffer_camera/include/svs_camera_buffer_api.h', 'Public C++17 & C ABI Header'],
                    ['native/hwbuffer_camera/include/svs_v4l2_capture.h', 'Linux V4L2 VIDIOC_EXPBUF Zero-Copy DMA-BUF Driver'],
                    ['native/hwbuffer_camera/include/svs_socketcan_bridge.h', 'Linux SocketCAN (can0) + Intel/Motorola DBC Decoder'],
                    ['native/hwbuffer_camera/include/svs_aaos_evs_adapter.h', 'Android AAOS EVS AHardwareBuffer C++/JNI Adapter'],
                    ['native/hwbuffer_camera/examples/svs_target_bringup_daemon.cpp', 'Turnkey SoC V4L2 + SocketCAN Bring-Up Daemon'],
                    ['native/hwbuffer_camera/src/camera_buffer_hub.cpp', 'Thread-Safe HardwareBuffer Hub'],
                    ['native/hwbuffer_camera/src/hwbuffer_camera_server.cpp', 'Godot GDExtension ExternalTexture Bridge'],
                    ['native/hwbuffer_camera/CMakeLists.txt', 'CMake Build (Shared Lib + CTest + GDExtension)'],
                  ].map(([path, desc]) => (
                    <button
                      key={path}
                      type="button"
                      className="file-link-btn"
                      onClick={() => onSelectFile(path)}
                    >
                      <FileCode2 size={14} />
                      <span>
                        <strong>{path.split('/').pop()}</strong>
                        <small>{desc}</small>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </>
      )}

      {section === 'project' && (
        <>
          <div className="insp-head">
            <h2>Project &amp; Vehicle</h2>
            <p>Project identity, semantic release versioning, physical vehicle geometry, and custom 3D glTF (.glb) mesh import.</p>
          </div>
          {renderIssues()}
          <div className="insp-group">
            <h3>Identity</h3>
            <div className="row stack">
              <label className="row-label" htmlFor="p-name">Project name</label>
              <input
                id="p-name"
                className="txt-input"
                type="text"
                maxLength={48}
                value={spec.project.name}
                onChange={(e) => onUpdateSpec((d) => { d.project.name = e.target.value; })}
              />
            </div>
            <div className="row stack">
              <label className="row-label" htmlFor="p-pkg">Package / Bundle ID<small>Reverse-DNS ID for AAOS APK &amp; macOS</small></label>
              <input
                id="p-pkg"
                className="txt-input"
                type="text"
                maxLength={80}
                value={spec.project.packageId}
                onChange={(e) => onUpdateSpec((d) => { d.project.packageId = e.target.value; })}
              />
            </div>
            <div className="row stack">
              <label className="row-label" htmlFor="p-ver">Release version</label>
              <input
                id="p-ver"
                className="txt-input"
                type="text"
                maxLength={24}
                value={spec.project.version}
                onChange={(e) => onUpdateSpec((d) => { d.project.version = e.target.value; })}
              />
            </div>
            <NumRow
              label="Build number"
              value={spec.project.buildNumber}
              min={1}
              max={99999}
              step={1}
              unit="#"
              onChange={(v) => onUpdateSpec((d) => { d.project.buildNumber = Math.round(v); })}
            />
            <div className="row">
              <span className="row-label">Engine target<small>.NET build for typed C# signals &amp; C++ GDExtension</small></span>
              <span className="badge plain">Godot {GB.GODOT_MIN} .NET</span>
            </div>
          </div>

          <div className="insp-group">
            <h3>Vehicle Dimensions</h3>
            <NumRow
              label="Length"
              value={spec.vehicle.length}
              min={3}
              max={6.5}
              step={0.05}
              unit="m"
              slider
              onChange={(v) => onUpdateSpec((d) => { d.vehicle.length = v; })}
            />
            <NumRow
              label="Width"
              value={spec.vehicle.width}
              min={1.4}
              max={2.5}
              step={0.05}
              unit="m"
              slider
              onChange={(v) => onUpdateSpec((d) => { d.vehicle.width = v; })}
            />
            <NumRow
              label="Wheelbase"
              hint="Sets Ackermann turn radius for dynamic guidelines"
              value={spec.vehicle.wheelbase}
              min={2}
              max={4.2}
              step={0.05}
              unit="m"
              slider
              onChange={(v) => onUpdateSpec((d) => { d.vehicle.wheelbase = v; })}
            />
          </div>

          {renderCustomGlbCard()}
        </>
      )}

      {section === 'layout' && (
        <>
          <div className="insp-head">
            <h2>Layout &amp; Theme</h2>
            <p>Select HMI features, dock placement, display resolution, and cockpit Day/Night visual theme.</p>
          </div>
          {renderIssues()}
          <div className="insp-group">
            <h3>HMI Feature Buttons</h3>
            {GB.FEATURES.map((f) => (
              <SwitchRow
                key={f.id}
                label={f.title}
                hint={
                  f.id === 'view_3d'
                    ? 'Optional synthetic 3D bowl (disabled by default for 2D HardwareBuffer feeds)'
                    : f.kind === 'view'
                      ? 'Primary full-stage view'
                      : 'Floating overlay window'
                }
                checked={spec.layout.features[f.id]}
                onChange={(v) => onUpdateSpec((d) => { d.layout.features[f.id] = v; })}
              />
            ))}
          </div>
          <div className="insp-group">
            <h3>Dock &amp; Theme</h3>
            <SegRow
              label="Dock position"
              value={spec.layout.iconBar}
              options={[['left', 'Left'], ['right', 'Right'], ['top', 'Top'], ['bottom', 'Bottom']]}
              onChange={(v) => onUpdateSpec((d) => { d.layout.iconBar = v as SvsSpec['layout']['iconBar']; })}
            />
            <SegRow
              label="Cockpit theme"
              hint="Palette, car artwork, and theme controls follow this"
              value={spec.layout.appearance}
              options={[['night', 'Night'], ['day', 'Day']]}
              onChange={(v) => onUpdateSpec((d) => { d.layout.appearance = v as SvsSpec['layout']['appearance']; })}
            />
          </div>
          <div className="insp-group">
            <h3>Display Resolution</h3>
            <div className="row stack">
              <label className="row-label" htmlFor="p-res">Target IVI display</label>
              <select
                id="p-res"
                className="sel-input"
                value={`${spec.project.width}x${spec.project.height}`}
                onChange={(e) => {
                  const [w, h] = e.target.value.split('x').map(Number);
                  onUpdateSpec((d) => {
                    d.project.width = w;
                    d.project.height = h;
                  });
                }}
              >
                {GB.RESOLUTIONS.map(([w, h]) => (
                  <option key={`${w}x${h}`} value={`${w}x${h}`}>
                    {w} &times; {h}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </>
      )}

      {section === 'view2d' && (
        <>
          <div className="insp-head">
            <h2>2D Camera View</h2>
            <p>Full-resolution single camera feed with calibrated static/dynamic guidelines and obstacle distance overlays.</p>
          </div>
          {renderIssues()}
          {!r.on('view_2d') ? (
            <div className="insp-group">
              <h3>2D View Disabled</h3>
              <p className="insp-sub">Turn on 2D View to generate its scene, scripts, and guidelines.</p>
              <SwitchRow
                label="Enable 2D View"
                checked={false}
                onChange={(v) => onUpdateSpec((d) => { d.layout.features.view_2d = v; })}
              />
            </div>
          ) : (
            <>
              <div className="insp-group">
                <h3>Camera &amp; Stage Size</h3>
                <SegRow
                  label="Default camera"
                  value={spec.view2d.defaultCamera}
                  options={[['front', 'Front'], ['rear', 'Rear'], ['left', 'Left'], ['right', 'Right']]}
                  onChange={(v) => {
                    const cam = v as CameraId;
                    onUpdateSpec((d) => { d.view2d.defaultCamera = cam; });
                    onDefaultCamChange(cam);
                  }}
                />
                <NumRow
                  label="View width"
                  value={spec.view2d.viewWidth}
                  min={640}
                  max={3840}
                  step={16}
                  unit="px"
                  onChange={(v) => onUpdateSpec((d) => { d.view2d.viewWidth = v; })}
                />
                <NumRow
                  label="View height"
                  hint="Exact display pixels reserved for the camera stage"
                  value={spec.view2d.viewHeight}
                  min={360}
                  max={2160}
                  step={8}
                  unit="px"
                  onChange={(v) => onUpdateSpec((d) => { d.view2d.viewHeight = v; })}
                />
              </div>
              <div className="insp-group">
                <h3>Calibrated Guidelines</h3>
                <SwitchRow
                  label="Static distance rails"
                  hint="1 m (red), 2 m (amber), 3 m (green) ground bars"
                  checked={spec.view2d.staticGuidelines}
                  onChange={(v) => onUpdateSpec((d) => { d.view2d.staticGuidelines = v; })}
                />
                <SwitchRow
                  label="Distance labels (1m / 2m / 3m)"
                  hint="High-contrast outlined distance ticks beside crossbars"
                  checked={spec.view2d.distanceLabels}
                  disabled={!spec.view2d.staticGuidelines}
                  onChange={(v) => onUpdateSpec((d) => { d.view2d.distanceLabels = v; })}
                />
                <SwitchRow
                  label="Dynamic steering path"
                  hint="Ackermann trajectory curve. Requires Vehicle.SteeringAngle"
                  checked={spec.view2d.dynamicGuidelines}
                  onChange={(v) => onUpdateSpec((d) => { d.view2d.dynamicGuidelines = v; })}
                />
                <SwitchRow
                  label="Top-view predicted path"
                  hint="Projected ahead/behind car on the shared vehicle panel"
                  checked={spec.view2d.topViewGuidelines}
                  onChange={(v) => onUpdateSpec((d) => { d.view2d.topViewGuidelines = v; })}
                />
              </div>
              <div className="insp-group">
                <h3>Quick Settings Popover</h3>
                <SwitchRow
                  label="Show tune button on feed"
                  hint="Driver toggles guidelines & camera brightness in-place"
                  checked={spec.view2d.quickSettings}
                  onChange={(v) => onUpdateSpec((d) => { d.view2d.quickSettings = v; })}
                />
              </div>
            </>
          )}
        </>
      )}

      {section === 'view3d' && (
        <>
          <div className="insp-head">
            <h2>3D Bowl View</h2>
            <p>Four-camera shader projection onto a procedural surround bowl. Drag the live 3D preview to set the default orbit.</p>
          </div>
          {renderIssues()}
          {!r.on('view_3d') ? (
            <div className="insp-group">
              <h3>3D View Disabled</h3>
              <p className="insp-sub">Turn on 3D View to generate the bowl shader, mesh builders, and 3D scene.</p>
              <SwitchRow
                label="Enable 3D View"
                checked={false}
                onChange={(v) => onUpdateSpec((d) => { d.layout.features.view_3d = v; })}
              />
            </div>
          ) : (
            <>
              {renderCustomGlbCard()}
              <div className="insp-group">
                <h3>Bowl &amp; Carpet Geometry</h3>
                <NumRow
                  label="Carpet width"
                  value={spec.view3d.carpetWidth}
                  min={2}
                  max={6}
                  step={0.1}
                  unit="m"
                  slider
                  onChange={(v) => onUpdateSpec((d) => { d.view3d.carpetWidth = v; })}
                />
                <NumRow
                  label="Carpet length"
                  value={spec.view3d.carpetLength}
                  min={4}
                  max={9}
                  step={0.1}
                  unit="m"
                  slider
                  onChange={(v) => onUpdateSpec((d) => { d.view3d.carpetLength = v; })}
                />
                <NumRow
                  label="Bowl floor radius"
                  value={spec.view3d.bowlRadius}
                  min={2.5}
                  max={7}
                  step={0.1}
                  unit="m"
                  slider
                  onChange={(v) => onUpdateSpec((d) => { d.view3d.bowlRadius = v; })}
                />
                <NumRow
                  label="Bowl wall height"
                  value={spec.view3d.bowlHeight}
                  min={1}
                  max={5}
                  step={0.1}
                  unit="m"
                  slider
                  onChange={(v) => onUpdateSpec((d) => { d.view3d.bowlHeight = v; })}
                />
              </div>
              <div className="insp-group">
                <h3>Orbit Camera &amp; Interaction</h3>
                <NumRow
                  label="Starting yaw"
                  value={spec.view3d.yaw}
                  min={-180}
                  max={180}
                  step={1}
                  unit="°"
                  slider
                  onChange={(v) => {
                    onUpdateSpec((d) => { d.view3d.yaw = v; });
                    onSyncOrbit(v, undefined);
                  }}
                />
                <NumRow
                  label="Starting elevation"
                  value={spec.view3d.elevation}
                  min={12}
                  max={85}
                  step={1}
                  unit="°"
                  slider
                  onChange={(v) => {
                    onUpdateSpec((d) => { d.view3d.elevation = v; });
                    onSyncOrbit(undefined, v);
                  }}
                />
                <SwitchRow
                  label="Pinch & wheel zoom"
                  hint="Supports touch magnify gestures & scroll wheel zoom"
                  checked={spec.view3d.pinchZoom}
                  onChange={(v) => onUpdateSpec((d) => { d.view3d.pinchZoom = v; })}
                />
                <SwitchRow
                  label="3D bowl floor guideline"
                  hint="Batched ImmediateMesh trajectory on the bowl floor"
                  checked={spec.view3d.guidelines}
                  onChange={(v) => onUpdateSpec((d) => { d.view3d.guidelines = v; })}
                />
              </div>
            </>
          )}
        </>
      )}

      {section === 'mirrors' && (
        <>
          <div className="insp-head">
            <h2>Mirror Overlays</h2>
            <p>Configure floating Around View Mirror (rear band) and turn-signal triggered Blind View Mirror windows.</p>
          </div>
          {renderIssues()}
          <div className="insp-group">
            <h3>Around View Mirror (AVM)</h3>
            <SwitchRow
              label="Generate AVM overlay"
              checked={r.on('around_mirror')}
              onChange={(v) => onUpdateSpec((d) => { d.layout.features.around_mirror = v; })}
            />
            {r.on('around_mirror') && (
              <>
                <SegRow
                  label="Dock edge"
                  value={spec.mirrors.aroundPosition}
                  options={[['top', 'Top'], ['bottom', 'Bottom']]}
                  onChange={(v) => onUpdateSpec((d) => { d.mirrors.aroundPosition = v as SvsSpec['mirrors']['aroundPosition']; })}
                />
                <SegRow
                  label="Trigger rule"
                  hint={spec.mirrors.aroundTrigger === 'reverse' ? 'Requires Vehicle.Gear' : undefined}
                  value={spec.mirrors.aroundTrigger}
                  options={[['reverse', 'Reverse'], ['button', 'Button'], ['always', 'Always']]}
                  onChange={(v) => onUpdateSpec((d) => { d.mirrors.aroundTrigger = v as SvsSpec['mirrors']['aroundTrigger']; })}
                />
              </>
            )}
          </div>
          <div className="insp-group">
            <h3>Blind View Mirror (BVM)</h3>
            <SwitchRow
              label="Generate BVM overlay"
              hint="Opens side camera on active left/right turn indicator"
              checked={r.on('blind_mirror')}
              onChange={(v) => onUpdateSpec((d) => { d.layout.features.blind_mirror = v; })}
            />
          </div>
        </>
      )}

      {section === 'calibration' && (
        <>
          <div className="insp-head">
            <h2>Camera Calibration</h2>
            <p>Per-camera 6-DoF extrinsics (height, pitch, roll, yaw), FOV, and radial lens polynomial (k1, k2). Applied live to 2D dewarp, guidelines, and 3D bowl projection.</p>
          </div>
          {renderIssues()}
          <div className="insp-group">
            <h3>Runtime Override</h3>
            <SwitchRow
              label="Allow user:// runtime JSON"
              hint="Loads user://camera_calibration.json at boot for end-of-line factory calibration without recompiling"
              checked={spec.calibration.runtimeOverride}
              onChange={(v) => onUpdateSpec((d) => { d.calibration.runtimeOverride = v; })}
            />
            <button
              type="button"
              className="code-link"
              onClick={() => onSelectFile('common/camera/calibration.json')}
            >
              common/camera/calibration.json
            </button>
          </div>
          <div className="insp-group">
            <h3>
              Visual &amp; 6-DoF Optics
              <button
                type="button"
                className="btn small"
                style={{ marginLeft: 'auto' }}
                onClick={() => onUpdateSpec((d) => { d.calibration = GB.defaultCalibration(); })}
                title="Reset all four cameras to default mock calibration"
              >
                <RotateCcw size={12} />
                <span>Reset</span>
              </button>
            </h3>
            <SegRow
              label="Select camera"
              value={calCam}
              options={[['front', 'Front'], ['rear', 'Rear'], ['left', 'Left'], ['right', 'Right']]}
              onChange={(v) => setCalCam(v as CameraId)}
            />
            <VisualCalibrationPad
              cam={calCam}
              cal={spec.calibration[calCam]}
              vehicleWidthM={spec.vehicle.width}
              onApplySolved={(solved) => {
                onUpdateSpec((d) => {
                  const entry = d.calibration[calCam];
                  entry.pitch = solved.pitch;
                  entry.fov = solved.fov;
                  entry.roll = solved.roll;
                  entry.yawOffset = solved.yawOffset;
                  entry.distortion = solved.distortion;
                });
                onToast?.(
                  `Solved ${calCam.toUpperCase()} 6-DoF calibration (pitch ${solved.pitch}°, FOV ${solved.fov}°, RMSE ${solved.rmsePx}px)`
                );
              }}
            />
            <NumRow
              label="Mount height"
              value={spec.calibration[calCam].height}
              min={0.3}
              max={2.2}
              step={0.02}
              unit="m"
              slider
              onChange={(v) => onUpdateSpec((d) => { d.calibration[calCam].height = v; })}
            />
            <NumRow
              label="Downward pitch"
              value={spec.calibration[calCam].pitch}
              min={5}
              max={65}
              step={0.5}
              unit="°"
              slider
              onChange={(v) => onUpdateSpec((d) => { d.calibration[calCam].pitch = v; })}
            />
            <NumRow
              label="Horizon roll"
              hint="Compensates tilted trunk/grille/mirror camera bracket"
              value={spec.calibration[calCam].roll ?? 0}
              min={-15}
              max={15}
              step={0.25}
              unit="°"
              slider
              onChange={(v) => onUpdateSpec((d) => { d.calibration[calCam].roll = v; })}
            />
            <NumRow
              label="Yaw offset"
              hint="Fine azimuth trim relative to nominal vehicle axis"
              value={spec.calibration[calCam].yawOffset ?? 0}
              min={-20}
              max={20}
              step={0.25}
              unit="°"
              slider
              onChange={(v) => onUpdateSpec((d) => { d.calibration[calCam].yawOffset = v; })}
            />
            <NumRow
              label="Horizontal FOV"
              value={spec.calibration[calCam].fov}
              min={60}
              max={185}
              step={1}
              unit="°"
              slider
              onChange={(v) => onUpdateSpec((d) => { d.calibration[calCam].fov = v; })}
            />
            <NumRow
              label="Bumper / mirror outset"
              value={spec.calibration[calCam].outset}
              min={0}
              max={0.4}
              step={0.01}
              unit="m"
              slider
              onChange={(v) => onUpdateSpec((d) => { d.calibration[calCam].outset = v; })}
            />
            <NumRow
              label="Radial distortion (k1)"
              hint="0 = ideal pinhole; negative = barrel/fisheye undistortion"
              value={spec.calibration[calCam].distortion}
              min={-0.35}
              max={0.35}
              step={0.01}
              unit="k1"
              slider
              onChange={(v) => onUpdateSpec((d) => { d.calibration[calCam].distortion = v; })}
            />
            <NumRow
              label="4th-order radial (k2)"
              hint="Kannala-Brandt higher-order wide-angle edge curvature"
              value={spec.calibration[calCam].k2 ?? 0}
              min={-0.2}
              max={0.2}
              step={0.005}
              unit="k2"
              slider
              onChange={(v) => onUpdateSpec((d) => { d.calibration[calCam].k2 = v; })}
            />
          </div>
        </>
      )}

      {section === 'safety' && (
        <>
          <div className="insp-head">
            <h2>Safety &amp; Lifecycle</h2>
            <p>Automotive HMI state machine rules, speed lockout hysteresis, reverse-exit hold, and real-time fault watchdogs.</p>
          </div>
          {renderIssues()}
          <div className="insp-group">
            <h3>Activation &amp; Hysteresis</h3>
            <SwitchRow
              label="Auto-open in Reverse gear"
              hint="Switches to rear camera and cancels standby"
              checked={spec.behavior.openOnReverse}
              onChange={(v) => onUpdateSpec((d) => { d.behavior.openOnReverse = v; })}
            />
            {spec.behavior.openOnReverse && (
              <NumRow
                label="Reverse-exit hold timer"
                hint="Keeps view open briefly when shifting R → D/N at low speed (0 disables)"
                value={spec.behavior.reverseHoldSec}
                min={0}
                max={12}
                step={0.5}
                unit="s"
                slider
                onChange={(v) => onUpdateSpec((d) => { d.behavior.reverseHoldSec = v; })}
              />
            )}
            <SwitchRow
              label="Close above speed threshold"
              hint="Always stays open in Reverse gear"
              checked={spec.behavior.closeAboveSpeed}
              onChange={(v) => onUpdateSpec((d) => { d.behavior.closeAboveSpeed = v; })}
            />
            {spec.behavior.closeAboveSpeed && (
              <>
                <NumRow
                  label="Closing speed"
                  value={spec.behavior.closeSpeed}
                  min={5}
                  max={60}
                  step={1}
                  unit="km/h"
                  slider
                  onChange={(v) => onUpdateSpec((d) => { d.behavior.closeSpeed = v; })}
                />
                <NumRow
                  label="Re-open hysteresis"
                  hint={`Re-enables manual open at \u2264 ${r.behavior.reopenSpeed} km/h to prevent jitter`}
                  value={spec.behavior.closeHysteresis}
                  min={0}
                  max={Math.max(0, spec.behavior.closeSpeed - 1)}
                  step={1}
                  unit="km/h"
                  slider
                  onChange={(v) => onUpdateSpec((d) => { d.behavior.closeHysteresis = v; })}
                />
              </>
            )}
          </div>

          <div className="insp-group">
            <h3>Early Boot Rear Camera (Early RVC)</h3>
            <SwitchRow
              label="Generate Early RVC layer"
              hint="Full-screen rear feed during boot before HMI takes over"
              checked={spec.behavior.earlyRvc}
              disabled={!r.anyCamera}
              onChange={(v) => onUpdateSpec((d) => { d.behavior.earlyRvc = v; })}
            />
            {r.early && (
              <SegRow
                label="Display fit"
                value={spec.behavior.earlyRvcFit}
                options={[['fill', 'Fill display'], ['whole', 'Whole 16:9']]}
                onChange={(v) => onUpdateSpec((d) => { d.behavior.earlyRvcFit = v as SvsSpec['behavior']['earlyRvcFit']; })}
              />
            )}
          </div>

          <div className="insp-group">
            <h3>Safety Watchdogs &amp; Resilience</h3>
            <SwitchRow
              label="Vehicle signal freshness watchdog"
              hint="Marks Vehicle signals Stale & triggers degraded state on bus timeout"
              checked={spec.safety.signalWatchdog}
              onChange={(v) => onUpdateSpec((d) => { d.safety.signalWatchdog = v; })}
            />
            {spec.safety.signalWatchdog && (
              <NumRow
                label="Signal timeout"
                value={spec.safety.signalTimeoutMs}
                min={200}
                max={5000}
                step={100}
                unit="ms"
                slider
                onChange={(v) => onUpdateSpec((d) => { d.safety.signalTimeoutMs = v; })}
              />
            )}
            <SwitchRow
              label="Camera frame-freeze watchdog"
              hint="Faults a camera automatically if its video stream stops advancing"
              checked={spec.safety.frameWatchdog}
              onChange={(v) => onUpdateSpec((d) => { d.safety.frameWatchdog = v; })}
            />
            {spec.safety.frameWatchdog && (
              <NumRow
                label="Frame freeze timeout"
                value={spec.safety.frameTimeoutMs}
                min={100}
                max={3000}
                step={50}
                unit="ms"
                slider
                onChange={(v) => onUpdateSpec((d) => { d.safety.frameTimeoutMs = v; })}
              />
            )}
            <SwitchRow
              label="High-contrast degraded banner"
              hint="Alerts driver when any active camera or vehicle bus degrades"
              checked={spec.safety.degradedBanner}
              onChange={(v) => onUpdateSpec((d) => { d.safety.degradedBanner = v; })}
            />
            <SwitchRow
              label="NaN / range input clamping"
              hint="Rejects NaN/Inf and clamps physical limits in C# setters"
              checked={spec.safety.clampInputs}
              onChange={(v) => onUpdateSpec((d) => { d.safety.clampInputs = v; })}
            />
            <SwitchRow
              label="Thread-safe ConcurrentQueue"
              hint="Enables SignalHub.Post() from native VHAL / SOME/IP / CAN threads"
              checked={spec.safety.threadSafeQueue}
              onChange={(v) => onUpdateSpec((d) => { d.safety.threadSafeQueue = v; })}
            />
          </div>
        </>
      )}

      {section === 'signals' && (
        <>
          <div className="insp-head">
            <h2>Signals &amp; Platform Bridge</h2>
            <p>Configure the C# vehicle middleware bridge, camera pipeline backend, diagnostics HUD, and typed signal classes.</p>
          </div>
          {renderIssues()}
          <div className="insp-group">
            <h3>Platform Middleware Bridge</h3>
            <div className="row stack">
              <label className="row-label" htmlFor="b-plat">Vehicle bus / IPC adapter</label>
              <select
                id="b-plat"
                className="sel-input"
                value={spec.bridge.platform}
                onChange={(e) => onUpdateSpec((d) => { d.bridge.platform = e.target.value as BridgePlatform; })}
              >
                {GB.BRIDGE_PLATFORMS.map((bp) => (
                  <option key={bp.id} value={bp.id}>{bp.label}</option>
                ))}
              </select>
            </div>
            <p className="insp-sub">
              {GB.BRIDGE_PLATFORMS.find((p) => p.id === spec.bridge.platform)?.desc}
            </p>
            <div className="row stack">
              <label className="row-label" htmlFor="b-pipe">Camera video pipeline</label>
              <select
                id="b-pipe"
                className="sel-input"
                value={spec.bridge.cameraPipeline}
                onChange={(e) => onUpdateSpec((d) => { d.bridge.cameraPipeline = e.target.value as CameraPipelineMode; })}
              >
                <option value="auto">Auto (Android EVS on target, Mock on desk)</option>
                <option value="android_evs">Android Automotive EVS (HardwareBuffer)</option>
                <option value="linux_v4l2">Linux IVI (V4L2 / GStreamer DMABuf)</option>
                <option value="mock_only">Mock Player Only (Bench / QA)</option>
              </select>
            </div>
            <SwitchRow
              label="Engineering Diagnostics HUD (F12)"
              hint="Live FPS, HmiMode, pipeline backend, and fault history ring buffer"
              checked={spec.bridge.diagnosticsHud}
              onChange={(v) => onUpdateSpec((d) => { d.bridge.diagnosticsHud = v; })}
            />
            <button
              type="button"
              className="code-link"
              onClick={() => onSelectFile('common/signals/PlatformBridge.cs')}
            >
              common/signals/PlatformBridge.cs
            </button>
          </div>

          {GB.CATALOG.map((g) => {
            const active = r.groups.find((x) => x.id === g.id);
            const file = `common/signals/${g.file}`;
            return (
              <div className="insp-group" key={g.id}>
                <h3>
                  <code>{g.cls}</code>
                  <span className="count">{active ? `${active.signals.length}/${g.signals.length}` : 'off'}</span>
                </h3>
                {active ? (
                  <button type="button" className="code-link" onClick={() => onSelectFile(file)}>
                    {file}
                  </button>
                ) : (
                  <p className="insp-sub">No signal enabled in this group.</p>
                )}
                {g.signals.map((s) => {
                  const key = `${g.id}.${s.id}`;
                  const why = r.reasons[key];
                  const typeStr = s.type === 'enum' ? `enum ${s.enumName}` : s.type === 'texture' ? 'Texture2D' : s.type;
                  const many = s.array ? ` \u00D7 ${s.count || g.index?.values.length}` : '';
                  return (
                    <div className="sig-row" key={key}>
                      <button
                        type="button"
                        className="sw"
                        role="switch"
                        aria-checked={r.has(key)}
                        aria-label={key}
                        disabled={!!why}
                        onClick={() => onUpdateSpec((d) => { d.signals[key] = !d.signals[key]; })}
                      />
                      <span className="sig-name">
                        {pascal(s.id)}
                        {why && <span className="badge">Required by {[...new Set(why)].slice(0, 2).join(', ')}</span>}
                      </span>
                      <span className="sig-meta">
                        {typeStr}{many}{s.unit ? `, ${s.unit}` : ''}. {s.doc} Source: {s.source}.
                      </span>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </>
      )}

      {section === 'features' && (
        <>
          <div className="insp-head">
            <h2>Features &amp; Modular Packs</h2>
            <p>Every feature is isolated to its own folder and common/, verified by CheckDependencies.cs, and exportable as a standalone .pck.</p>
          </div>
          {renderIssues()}
          {GB.FEATURES.map((f) => {
            if (!r.on(f.id)) {
              return (
                <div className="insp-group" key={f.id}>
                  <h3>{f.title}<span className="count">off</span></h3>
                  <p className="insp-sub">Disabled in Layout &amp; Theme.</p>
                </div>
              );
            }
            const scene = `features/${f.id}/${f.id}.tscn`;
            const reads = featureReads(f.id);
            const docs = spec.attachments[f.id] || [];
            return (
              <div className="insp-group" key={f.id}>
                <h3>{f.title}<span className="count">{f.kind}</span></h3>
                <button type="button" className="code-link" onClick={() => onSelectFile(scene)}>
                  {scene}
                </button>
                <p className="insp-sub" style={{ marginTop: 8 }}>Signal contract</p>
                <div className="chips">
                  {reads.length > 0 ? (
                    reads.map((k) => <span key={k} className="badge plain">{csKey(k)}</span>)
                  ) : (
                    <span className="insp-sub">No vehicle signals</span>
                  )}
                </div>
                <SwitchRow
                  label="Own export .pck pack"
                  hint={`build/packs/${f.id}.pck`}
                  checked={spec.packs[f.id]}
                  onChange={(v) => onUpdateSpec((d) => { d.packs[f.id] = v; })}
                />
                <div className="attach-bar">
                  {docs.map((doc, idx) => (
                    <span className="doc-chip" key={doc.name}>
                      <span>{doc.name}</span>
                      <button type="button" aria-label={`Remove ${doc.name}`} onClick={() => onDetachFile(f.id, idx)}>
                        &times;
                      </button>
                    </span>
                  ))}
                  <label className="file-upload-btn">
                    + Attach PRD / Spec
                    <input
                      type="file"
                      multiple
                      onChange={(e) => {
                        if (e.target.files?.length) onAttachFiles(f.id, e.target.files);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
              </div>
            );
          })}
        </>
      )}

      {section === 'deploy' && (
        <>
          <div className="insp-head">
            <h2>Export &amp; Deployment</h2>
            <p>Configure Godot 4 export presets (export_presets.cfg), graphics backend, and one-command CI build scripts.</p>
          </div>
          {renderIssues()}
          <div className="insp-group">
            <h3>Target Platforms</h3>
            <SwitchRow
              label="Android Automotive (AAOS)"
              hint={`build/android/${r.name}-${r.deploy.version}.apk`}
              checked={spec.deploy.targets.android_automotive}
              onChange={(v) => onUpdateSpec((d) => { d.deploy.targets.android_automotive = v; })}
            />
            <SwitchRow
              label="Linux IVI (Head Unit)"
              hint={`build/linux/${r.name}.${spec.deploy.linuxArch}`}
              checked={spec.deploy.targets.linux_ivi}
              onChange={(v) => onUpdateSpec((d) => { d.deploy.targets.linux_ivi = v; })}
            />
            <SwitchRow
              label="Windows Desktop (Bench)"
              hint={`build/windows/${r.name}.exe`}
              checked={spec.deploy.targets.windows}
              onChange={(v) => onUpdateSpec((d) => { d.deploy.targets.windows = v; })}
            />
            <SwitchRow
              label="macOS Desktop (Bench)"
              hint={`build/macos/${r.name}.zip`}
              checked={spec.deploy.targets.macos}
              onChange={(v) => onUpdateSpec((d) => { d.deploy.targets.macos = v; })}
            />
          </div>

          <div className="insp-group">
            <h3>Graphics &amp; Architecture</h3>
            <div className="row stack">
              <label className="row-label" htmlFor="d-rend">Godot renderer</label>
              <select
                id="d-rend"
                className="sel-input"
                value={spec.deploy.renderer}
                onChange={(e) => onUpdateSpec((d) => { d.deploy.renderer = e.target.value as RendererMethod; })}
              >
                <option value="gl_compatibility">GL Compatibility (GLES3 — Automotive Recommended)</option>
                <option value="mobile">Vulkan Mobile (Modern SoCs)</option>
                <option value="forward_plus">Vulkan Forward+ (High-End IVI)</option>
              </select>
            </div>
            {spec.deploy.targets.android_automotive && (
              <>
                <SegRow
                  label="Android ABI"
                  value={spec.deploy.androidArch}
                  options={[['arm64-v8a', 'ARM64'], ['x86_64', 'x86_64'], ['universal', 'Both']]}
                  onChange={(v) => onUpdateSpec((d) => { d.deploy.androidArch = v as SvsSpec['deploy']['androidArch']; })}
                />
                <NumRow
                  label="Android Min SDK"
                  value={spec.deploy.androidMinSdk}
                  min={24}
                  max={35}
                  step={1}
                  unit="API"
                  onChange={(v) => onUpdateSpec((d) => { d.deploy.androidMinSdk = Math.round(v); })}
                />
                <NumRow
                  label="Android Target SDK"
                  value={spec.deploy.androidTargetSdk}
                  min={28}
                  max={36}
                  step={1}
                  unit="API"
                  onChange={(v) => onUpdateSpec((d) => { d.deploy.androidTargetSdk = Math.round(v); })}
                />
              </>
            )}
            {spec.deploy.targets.linux_ivi && (
              <SegRow
                label="Linux IVI Arch"
                value={spec.deploy.linuxArch}
                options={[['x86_64', 'x86_64'], ['arm64', 'ARM64']]}
                onChange={(v) => onUpdateSpec((d) => { d.deploy.linuxArch = v as SvsSpec['deploy']['linuxArch']; })}
              />
            )}
          </div>

          <div className="insp-group">
            <h3>Verification, Traceability &amp; Delivery Artifacts</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
              <button type="button" className="code-link" onClick={() => onSelectFile('deploy/traceability_matrix.md')}>
                deploy/traceability_matrix.md
              </button>
              <button type="button" className="code-link" onClick={() => onSelectFile('tools/RunVerificationSuite.cs')}>
                tools/RunVerificationSuite.cs
              </button>
              <button type="button" className="code-link" onClick={() => onSelectFile('tools/deliver.sh')}>
                tools/deliver.sh
              </button>
              <button type="button" className="code-link" onClick={() => onSelectFile('.github/workflows/svs_delivery.yml')}>
                .github/workflows/svs_delivery.yml
              </button>
              <button type="button" className="code-link" onClick={() => onSelectFile('export_presets.cfg')}>
                export_presets.cfg
              </button>
              <button type="button" className="code-link" onClick={() => onSelectFile('tools/build_and_export.sh')}>
                tools/build_and_export.sh
              </button>
              <button type="button" className="code-link" onClick={() => onSelectFile('deploy/deployment_manifest.json')}>
                deploy/deployment_manifest.json
              </button>
            </div>
            <button
              type="button"
              className="btn primary"
              style={{ width: '100%' }}
              onClick={onExportFolder}
              disabled={gen.issues.some((i) => i.level === 'error')}
            >
              <FolderOutput size={15} />
              <span>Export Ready-to-Build Project Folder</span>
            </button>
          </div>
        </>
      )}
    </aside>
  );
};
