export type IconBarPosition = 'left' | 'right' | 'top' | 'bottom';
export type AppearanceMode = 'night' | 'day';
export type CameraId = 'front' | 'rear' | 'left' | 'right';
export type AroundTrigger = 'reverse' | 'button' | 'always';
export type AroundPosition = 'top' | 'bottom';
export type EarlyRvcFit = 'fill' | 'whole';
export type GearState = 'PARK' | 'REVERSE' | 'NEUTRAL' | 'DRIVE';
export type TurnIndicatorState = 'OFF' | 'LEFT' | 'RIGHT';
export type BridgePlatform = 'android_vhal' | 'linux_someip' | 'linux_can' | 'custom';
export type CameraPipelineMode = 'auto' | 'android_evs' | 'linux_v4l2' | 'mock_only';
export type RendererMethod = 'gl_compatibility' | 'mobile' | 'forward_plus';
export type HwBufferBackend = 'dual_hal' | 'android_ahwb' | 'linux_dmabuf';
export type HwBufferPixelFormat = 'NV12' | 'RGBA8888' | 'RGBX8888' | 'YUYV';
export type HwBufferQueuePolicy = 'latest_drop_old' | 'fifo_2';
export type LiveVideoSourceKind = 'mock' | 'file' | 'webcam';

export type FeatureId = 'view_2d' | 'view_3d' | 'around_mirror' | 'blind_mirror' | 'settings';

export type SectionId =
  | 'project'
  | 'hwbuffer'
  | 'layout'
  | 'view2d'
  | 'view3d'
  | 'mirrors'
  | 'calibration'
  | 'safety'
  | 'signals'
  | 'features'
  | 'deploy';

export type HmiModeName = 'STANDBY' | 'OPEN' | 'REVERSE_HOLD' | 'EARLY_RVC' | 'DEGRADED';

export interface CameraCalEntry {
  height: number;
  pitch: number;
  fov: number;
  outset: number;
  ahead: number;
  distortion: number;
  k2?: number;
  roll?: number;
  yawOffset?: number;
  principalX?: number;
  principalY?: number;
}

export interface AttachmentMeta {
  name: string;
  size?: number;
}

export interface SvsSpec {
  generator: string;
  project: {
    name: string;
    width: number;
    height: number;
    packageId: string;
    version: string;
    buildNumber: number;
  };
  vehicle: {
    length: number;
    width: number;
    wheelbase: number;
  };
  layout: {
    iconBar: IconBarPosition;
    appearance: AppearanceMode;
    features: Record<FeatureId, boolean>;
  };
  view2d: {
    defaultCamera: CameraId;
    viewWidth: number;
    viewHeight: number;
    staticGuidelines: boolean;
    dynamicGuidelines: boolean;
    distanceLabels: boolean;
    topViewGuidelines: boolean;
    quickSettings: boolean;
  };
  view3d: {
    carpetWidth: number;
    carpetLength: number;
    bowlRadius: number;
    bowlHeight: number;
    yaw: number;
    elevation: number;
    guidelines: boolean;
    pinchZoom: boolean;
  };
  mirrors: {
    aroundPosition: AroundPosition;
    aroundTrigger: AroundTrigger;
  };
  calibration: {
    runtimeOverride: boolean;
    front: CameraCalEntry;
    rear: CameraCalEntry;
    left: CameraCalEntry;
    right: CameraCalEntry;
  };
  behavior: {
    openOnReverse: boolean;
    closeAboveSpeed: boolean;
    closeSpeed: number;
    closeHysteresis: number;
    reverseHoldSec: number;
    earlyRvc: boolean;
    earlyRvcFit: EarlyRvcFit;
  };
  safety: {
    signalWatchdog: boolean;
    signalTimeoutMs: number;
    frameWatchdog: boolean;
    frameTimeoutMs: number;
    degradedBanner: boolean;
    clampInputs: boolean;
    threadSafeQueue: boolean;
  };
  bridge: {
    platform: BridgePlatform;
    cameraPipeline: CameraPipelineMode;
    diagnosticsHud: boolean;
  };
  hwbuffer: {
    enabled: boolean;
    backend: HwBufferBackend;
    pixelFormat: HwBufferPixelFormat;
    frameWidth: number;
    frameHeight: number;
    targetFps: number;
    zeroCopyExternalTexture: boolean;
    exportCAbi: boolean;
    queuePolicy: HwBufferQueuePolicy;
    autoDisableMock: boolean;
  };
  deploy: {
    targets: {
      android_automotive: boolean;
      linux_ivi: boolean;
      windows: boolean;
      macos: boolean;
    };
    androidMinSdk: number;
    androidTargetSdk: number;
    androidArch: 'arm64-v8a' | 'x86_64' | 'universal';
    linuxArch: 'x86_64' | 'arm64';
    renderer: RendererMethod;
  };
  signals: Record<string, boolean>;
  packs: Record<FeatureId, boolean>;
  attachments: Record<FeatureId, AttachmentMeta[]>;
}

export interface GeneratorIssue {
  level: 'error' | 'warn';
  text: string;
}

export interface GeneratedFile {
  path: string;
  content?: string;
  asset?: string;
  attachment?: boolean;
  feature?: FeatureId;
  name?: string;
  note?: string;
}

export interface FeatureDef {
  id: FeatureId;
  title: string;
  short: string;
  kind: 'view' | 'overlay';
  node: string;
}

export interface SignalDef {
  id: string;
  type: 'float' | 'bool' | 'enum' | 'texture';
  enumName?: string;
  values?: string[];
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  array?: boolean;
  count?: number;
  def?: unknown;
  doc: string;
  source: string;
}

export interface SignalGroupDef {
  id: string;
  cls: string;
  file: string;
  title: string;
  doc: string;
  index?: { name: string; values: string[]; doc: string };
  signals: SignalDef[];
}

export interface LayoutRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ResolvedSpec {
  spec: SvsSpec;
  layout: {
    view: { w: number; h: number };
    stage: LayoutRect;
    side: LayoutRect;
    dock: LayoutRect;
    safe: { left: number; top: number; right: number; bottom: number };
    floating: boolean;
    vertical: boolean;
    scale: number;
    spare: number;
    margin: number;
  };
  aroundBand: { left: number; right: number };
  name: string;
  assembly: string;
  on: (id: FeatureId) => boolean;
  has: (key: string) => boolean;
  features: FeatureDef[];
  anyCamera: boolean;
  reasons: Record<string, string[]>;
  groups: SignalGroupDef[];
  flags: Array<{ id: string; label: string; def?: boolean }>;
  issues: GeneratorIssue[];
  behavior: {
    openOnReverse: boolean;
    closeAboveSpeed: boolean;
    closeSpeed: number;
    closeHysteresis: number;
    reopenSpeed: number;
    reverseHoldSec: number;
    fill: boolean;
  };
  safety: SvsSpec['safety'];
  bridge: SvsSpec['bridge'];
  hwbuffer: SvsSpec['hwbuffer'];
  deploy: SvsSpec['deploy'] & { packageId: string; version: string; buildNumber: number };
  calibration: SvsSpec['calibration'];
  early: boolean;
  quick: boolean;
  hasSettings: boolean;
  views: FeatureDef[];
  overlays: FeatureDef[];
  unit: number;
  palette: {
    bg: number[];
    surface: number[];
    raised: number[];
    line: number[];
    text: number[];
    dim: number[];
    accent: number[];
    active: number[];
    edge: number[];
    edgeAlpha: number;
    world: number[];
    shadow: number;
    paint: number[];
    car: Record<string, string>;
  };
  viewAspect: number;
}

export interface GeneratedProject {
  files: GeneratedFile[];
  resolved: ResolvedSpec;
  issues: GeneratorIssue[];
}

export interface SimState {
  speed: number;
  steering: number;
  gear: GearState;
  indicator: TurnIndicatorState;
  faults: [boolean, boolean, boolean, boolean];
  staleSignals: boolean;
  doorOpen: boolean;
  early: boolean;
  t: number;
  playing: boolean;
  reverseHoldRemaining: number;
  speedLocked: boolean;
}

export interface PreviewUiState {
  view: string;
  cam: number;
  angle: number;
  pins: { around_mirror: boolean; blind_mirror: boolean };
  blindRight: boolean;
  flags: Record<string, boolean>;
  orbit: { yaw: number; elevation: number; zoom: number };
  visible: { around_mirror: boolean; blind_mirror: boolean };
  open: boolean;
  canOpen: boolean;
  quick: boolean;
  brightness: number;
  mode: HmiModeName;
  degraded: boolean;
  degradedReason: string;
}

export interface OverlayOptions {
  showSafeAreas: boolean;
  showPixelGrid: boolean;
  showDiagHud: boolean;
}

export interface DesktopToolProbe {
  ok: boolean;
  path: string;
  version: string;
}

export interface DetectedTools {
  platform: string;
  arch: string;
  dotnet: DesktopToolProbe;
  godot: DesktopToolProbe;
}

export interface BuildLogChunk {
  runId: string;
  stream: 'meta' | 'stdout' | 'stderr';
  text: string;
}

export type BuildStepKind =
  | 'dotnet_build'
  | 'verify_suite'
  | 'check_deps'
  | 'export_packs'
  | 'deliver_gate'
  | 'full_export';

export interface DesktopBridge {
  isElectron: boolean;
  detectTools: (customGodot?: string) => Promise<DetectedTools>;
  pickDirectory: (title?: string) => Promise<string | null>;
  pickGodotBinary: () => Promise<string | null>;
  exportProject: (payload: {
    rootDir: string;
    projectName: string;
    files: Array<{ path: string; content?: string; base64?: string }>;
  }) => Promise<{ ok: boolean; targetRoot: string; written: number }>;
  saveSpec: (defaultName: string, jsonText: string) => Promise<string | null>;
  openSpec: () => Promise<{ filePath: string; content: string } | null>;
  openPath: (targetPath: string) => Promise<boolean>;
  runBuildStep: (payload: {
    runId: string;
    cwd: string;
    step: BuildStepKind;
    godotBinary?: string;
  }) => Promise<{ code: number; cmdLine: string }>;
  onBuildLog: (listener: (chunk: BuildLogChunk) => void) => () => void;
  hilStart?: (listenPort?: number) => Promise<{ ok: boolean; boundPort: number; error?: string }>;
  hilStop?: () => Promise<boolean>;
  hilSend?: (jsonText: string, targetPort?: number, host?: string) => Promise<{ ok: boolean; bytes: number }>;
  onHilPacket?: (listener: (jsonText: string) => void) => () => void;
}

declare global {
  interface Window {
    svsDesktop?: DesktopBridge;
    GB_ASSETS?: Record<string, string>;
  }
}
