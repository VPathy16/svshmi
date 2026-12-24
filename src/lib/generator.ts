import '../../builder/generator.js';
import type {
  FeatureDef,
  GeneratedFile,
  GeneratedProject,
  ResolvedSpec,
  SignalGroupDef,
  SvsSpec,
} from '../types/spec';

export interface GeneratorApi {
  VERSION: string;
  GODOT_MIN: string;
  DOTNET: { sdk: string; framework: string };
  FEATURES: FeatureDef[];
  CATALOG: SignalGroupDef[];
  RESOLUTIONS: [number, number][];
  BRIDGE_PLATFORMS: Array<{ id: string; label: string; desc: string }>;
  PRESETS: Array<{ id: string; label: string; desc: string; build: () => SvsSpec }>;
  THEMES: Record<string, ResolvedSpec['palette']>;
  CAMERA: {
    aspect: number;
    height: number;
    pitch: number;
    fov: number;
    sideHeight: number;
    sidePitch: number;
    sideAhead: number;
    outset: number;
    sideOutset: number;
  };
  ICONS: Record<string, string>;
  GLYPH: Record<string, string>;
  hex: (c: number[]) => string;
  carTopSvg: (appearance: string) => string;
  themeArt: (p: ResolvedSpec['palette'], unit: number) => Record<string, string>;
  defaultCalibration: () => SvsSpec['calibration'];
  defaultSpec: () => SvsSpec;
  normalizeSpec: (input: unknown) => SvsSpec;
  resolve: (spec: SvsSpec) => ResolvedSpec;
  generate: (spec: SvsSpec) => GeneratedProject;
  safeName: (name: string) => string;
  buildTraceabilityEntries?: (
    spec: SvsSpec,
    r: ResolvedSpec
  ) => Array<{ reqId: string; aspice: string; title: string; verification: string[] }>;
}

export const GB: GeneratorApi = (globalThis as unknown as { GB: GeneratorApi }).GB;

let assetsLoadPromise: Promise<Record<string, string>> | null = null;
const assetListeners = new Set<() => void>();

export function getBundledAssets(): Record<string, string> {
  return (typeof window !== 'undefined' && window.GB_ASSETS) || {};
}

export function ensureBundledAssetsLoaded(): Promise<Record<string, string>> {
  if (typeof window !== 'undefined' && window.GB_ASSETS && Object.keys(window.GB_ASSETS).length > 0) {
    return Promise.resolve(window.GB_ASSETS);
  }
  if (!assetsLoadPromise) {
    assetsLoadPromise = import('./assetsArchive').then(() => {
      const loaded = getBundledAssets();
      assetListeners.forEach((cb) => cb());
      return loaded;
    });
  }
  return assetsLoadPromise;
}

export function onBundledAssetsLoaded(cb: () => void): () => void {
  if (typeof window !== 'undefined' && window.GB_ASSETS && Object.keys(window.GB_ASSETS).length > 0) {
    cb();
    return () => {};
  }
  assetListeners.add(cb);
  void ensureBundledAssetsLoaded();
  return () => {
    assetListeners.delete(cb);
  };
}

if (typeof window !== 'undefined') {
  void ensureBundledAssetsLoaded();
}

export function pathOrder(a: GeneratedFile, b: GeneratedFile): number {
  const x = a.path.split('/');
  const y = b.path.split('/');
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    if (x[i] === y[i]) continue;
    const xDir = i < x.length - 1;
    const yDir = i < y.length - 1;
    if (xDir !== yDir) return xDir ? -1 : 1;
    return x[i] < y[i] ? -1 : 1;
  }
  return x.length - y.length;
}

export function generateSorted(spec: SvsSpec): GeneratedProject {
  const gen = GB.generate(spec);
  gen.files.sort(pathOrder);
  return gen;
}

export function pascal(name: string): string {
  return name
    .split('_')
    .map((w) => w.slice(0, 1).toUpperCase() + w.slice(1))
    .join('');
}

export function csKey(key: string): string {
  return key.split('.').map(pascal).join('.');
}

export interface ReadinessCheck {
  id: string;
  label: string;
  pass: boolean;
  detail: string;
}

export function computeReadiness(gen: GeneratedProject): { score: number; checks: ReadinessCheck[] } {
  const r = gen.resolved;
  const errors = gen.issues.filter((i) => i.level === 'error').length;
  const targets = Object.values(r.deploy.targets).filter(Boolean).length;
  const paths = new Set(gen.files.map((f) => f.path));
  const hasAutoVerify =
    paths.has('tools/RunVerificationSuite.cs') &&
    paths.has('deploy/traceability_matrix.md') &&
    paths.has('tools/deliver.sh');
  const reqCount = GB.buildTraceabilityEntries ? GB.buildTraceabilityEntries(r.spec, r).length : 0;

  const checks: ReadinessCheck[] = [
    {
      id: 'valid_spec',
      label: 'Zero blocking validation errors',
      pass: errors === 0,
      detail: errors === 0 ? 'All required identifiers and layouts valid' : `${errors} blocking issue(s) to resolve`,
    },
    {
      id: 'watchdogs',
      label: 'Signal & camera freeze watchdogs',
      pass: r.safety.signalWatchdog && (!r.anyCamera || r.safety.frameWatchdog),
      detail: `Bus ${r.safety.signalTimeoutMs} ms / Frame ${r.safety.frameTimeoutMs} ms`,
    },
    {
      id: 'thread_safe',
      label: 'Thread-safe native bridge queue & input clamping',
      pass: r.safety.threadSafeQueue && r.safety.clampInputs,
      detail: r.safety.threadSafeQueue ? 'ConcurrentQueue marshaling + NaN/range guards' : 'Direct main-thread writes',
    },
    {
      id: 'safety_ux',
      label: 'Degraded mode banner & speed hysteresis',
      pass: r.safety.degradedBanner && (!r.behavior.closeAboveSpeed || r.behavior.closeHysteresis > 0),
      detail: `Close ${r.behavior.closeSpeed} km/h / Re-open ${r.behavior.reopenSpeed} km/h`,
    },
    {
      id: 'calibration',
      label: 'Per-camera runtime calibration override',
      pass: !r.anyCamera || r.calibration.runtimeOverride,
      detail: r.calibration.runtimeOverride ? 'user://camera_calibration.json enabled' : 'Baked defaults only',
    },
    {
      id: 'hwbuffer_cpp',
      label: 'C++17 HardwareBuffer zero-copy camera API',
      pass: !r.anyCamera || (r.hwbuffer.enabled && r.hwbuffer.zeroCopyExternalTexture),
      detail: r.hwbuffer.enabled
        ? `${r.hwbuffer.backend} • ${r.hwbuffer.pixelFormat} ${r.hwbuffer.frameWidth}x${r.hwbuffer.frameHeight} @ ${r.hwbuffer.targetFps} FPS`
        : 'HardwareBuffer C++ library disabled',
    },
    {
      id: 'automated_verification',
      label: 'Automated JUnit verification & ASPICE traceability',
      pass: hasAutoVerify,
      detail: hasAutoVerify
        ? `${reqCount} SWE.1–SWE.6 reqs traced • JUnit XML • tools/deliver.sh`
        : 'Verification suite missing',
    },
    {
      id: 'deploy_targets',
      label: 'Export preset configured',
      pass: targets > 0,
      detail: targets > 0 ? `${targets} target preset(s) in export_presets.cfg` : 'Select at least one target platform',
    },
  ];

  const passed = checks.filter((c) => c.pass).length;
  return { score: Math.round((passed / checks.length) * 100), checks };
}
