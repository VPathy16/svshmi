/* Guided Builder generator: spec in, Godot 4 project files out.
 * Runs unchanged in the browser (window.GB) and in Node (module.exports). */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GB = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const VERSION = '5.0.0';
  const GODOT_MIN = '4.8';
  /* The C# side: the .NET build of Godot this was verified with, and what its SDK asks for. */
  const DOTNET = { sdk: '4.8.0', framework: 'net10.0' };

  /* ------------------------------------------------------------------ catalog */

  const FEATURES = [
    { id: 'view_2d', title: '2D view', short: '2D', kind: 'view', node: 'View2D' },
    { id: 'view_3d', title: '3D view', short: '3D', kind: 'view', node: 'View3D' },
    { id: 'around_mirror', title: 'Around view mirror', short: 'AVM', kind: 'overlay', node: 'AroundMirror' },
    { id: 'blind_mirror', title: 'Blind view mirror', short: 'BVM', kind: 'overlay', node: 'BlindMirror' },
    { id: 'settings', title: 'Settings', short: 'Settings', kind: 'view', node: 'Settings' },
  ];

  const CATALOG = [
    {
      id: 'vehicle', cls: 'VehicleSignals', file: 'VehicleSignals.cs', title: 'Vehicle',
      doc: 'Vehicle motion and driver input as one typed data class.',
      signals: [
        { id: 'speed', type: 'float', unit: 'km/h', min: 0, max: 300, step: 0.1, def: 0, doc: 'Vehicle speed.', source: 'VHAL PERF_VEHICLE_SPEED (m/s, convert at the source)' },
        { id: 'gear', type: 'enum', enumName: 'Gear', values: ['PARK', 'REVERSE', 'NEUTRAL', 'DRIVE'], def: 'PARK', doc: 'Selected gear.', source: 'VHAL GEAR_SELECTION' },
        { id: 'steering_angle', type: 'float', unit: 'deg', min: -540, max: 540, step: 0.5, def: 0, doc: 'Steering wheel angle. Positive turns left.', source: 'VHAL PERF_STEERING_ANGLE' },
        { id: 'turn_indicator', type: 'enum', enumName: 'TurnIndicator', values: ['OFF', 'LEFT', 'RIGHT'], def: 'OFF', doc: 'Turn indicator state.', source: 'VHAL TURN_SIGNAL_STATE' },
      ],
    },
    {
      id: 'camera', cls: 'CameraSignals', file: 'CameraSignals.cs', title: 'Cameras',
      doc: 'Per-camera state and video frames as one typed data class.',
      index: { name: 'Cam', values: ['FRONT', 'REAR', 'LEFT', 'RIGHT'], doc: 'The four surround cameras.' },
      signals: [
        { id: 'fault', type: 'bool', array: true, def: false, doc: 'True while the camera delivers no valid image.', source: 'camera service health callback' },
        { id: 'feed', type: 'texture', array: true, doc: 'Latest video frame. An ExternalTexture bound to a HardwareBuffer on Android.', source: 'camera service HardwareBuffer' },
        { id: 'early_rvc', type: 'bool', def: false, doc: 'True while the early rear view camera stage is active. The display then shows the rear camera and nothing else.', source: 'early camera service, from boot until the HMI takes over' },
      ],
    },
    {
      id: 'body', cls: 'BodySignals', file: 'BodySignals.cs', title: 'Body',
      doc: 'Body state as one typed data class.',
      index: { name: 'Door', values: ['FRONT_LEFT', 'FRONT_RIGHT', 'REAR_LEFT', 'REAR_RIGHT'], doc: 'The four doors.' },
      signals: [
        { id: 'door_open', type: 'bool', array: true, def: false, doc: 'True while the door is open.', source: 'VHAL DOOR_POS (greater than 0)' },
      ],
    },
    {
      id: 'sensor', cls: 'SensorSignals', file: 'SensorSignals.cs', title: 'Sensors',
      doc: 'Parking sensor and corner radar readings as one typed data class.',
      signals: [
        { id: 'ultrasonic_distance', type: 'float', unit: 'm', min: 0, max: 5, array: true, count: 12, def: 2.55, doc: 'Distance to the nearest obstacle. Sensors 0 to 5 run left to right on the front bumper, 6 to 11 on the rear.', source: 'park assist ECU' },
        { id: 'cross_traffic_distance', type: 'float', unit: 'm', min: 0, max: 99, array: true, count: 4, def: 99, doc: 'Distance to the nearest crossing traffic on each side: 0 front, 1 rear, 2 left, 3 right. 99 means clear.', source: 'corner radars: rear and front cross traffic alert' },
      ],
    },
  ];

  const RESOLUTIONS = [[1920, 720], [1920, 1080], [2560, 1440], [1280, 480], [1920, 1200], [3840, 1080]];

  const BRIDGE_PLATFORMS = [
    { id: 'android_vhal', label: 'Android Automotive (VHAL + EVS)', desc: 'Binds CarPropertyManager VHAL telemetry and Android HardwareBuffer / EVS camera frames.' },
    { id: 'linux_someip', label: 'Linux IVI (SOME/IP + V4L2)', desc: 'Binds CommonAPI / vsomeip service events and Linux V4L2 / GStreamer DMABuf streams.' },
    { id: 'linux_can', label: 'Linux Embedded (SocketCAN)', desc: 'Decodes CAN / CAN-FD vehicle bus frames into SignalHub via a background reader thread.' },
    { id: 'custom', label: 'Custom Platform Bridge', desc: 'Clean C# IPlatformBridge contract ready for proprietary middleware.' },
  ];

  /* Palettes as 0..1 RGB, shared by the generated theme and the builder preview. */
  const THEMES = {
    night: {
      bg: [0.0, 0.0, 0.0], surface: [0.043, 0.049, 0.062], raised: [0.078, 0.088, 0.112], line: [0.145, 0.160, 0.192],
      text: [0.96, 0.97, 0.985], dim: [0.56, 0.60, 0.67], accent: [0.23, 0.51, 0.98], active: [0.07, 0.14, 0.28],
      edge: [1, 1, 1], edgeAlpha: 0.085, world: [0.03, 0.035, 0.045], shadow: 0, paint: [0.85, 0.87, 0.90],
      car: { b1: '#c5ccd4', b2: '#f2f4f7', edge: '#8f98a3', roof: '#dbe0e6', g1: '#10151a', g2: '#232b35', crease: '#aab2bc' },
    },
    day: {
      bg: [0.906, 0.918, 0.937], surface: [0.965, 0.971, 0.98], raised: [1, 1, 1], line: [0.82, 0.842, 0.872],
      text: [0.075, 0.09, 0.11], dim: [0.36, 0.4, 0.45], accent: [0.11, 0.4, 0.98], active: [0.11, 0.4, 0.98],
      edge: [0, 0, 0], edgeAlpha: 0.07, world: [0.83, 0.85, 0.88], shadow: 0.1, paint: [0.17, 0.19, 0.22],
      car: { b1: '#22262d', b2: '#3d434d', edge: '#14171b', roof: '#2b3039', g1: '#0a0d11', g2: '#1b222b', crease: '#4a515c' },
    },
  };
  const hex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');

  /* Default pinhole camera model shared by the mock frames, guidelines, bowl projection and preview. */
  const CAMERA = { aspect: 16 / 9, height: 0.9, pitch: 22, fov: 130, sideHeight: 1.0, sidePitch: 30, sideAhead: 0.2, outset: 0.06, sideOutset: 0.1 };

  function defaultCalibration() {
    return {
      runtimeOverride: true,
      front: { height: 0.9, pitch: 22, fov: 130, outset: 0.06, ahead: 0.0, distortion: 0.0 },
      rear: { height: 0.9, pitch: 22, fov: 130, outset: 0.06, ahead: 0.0, distortion: 0.0 },
      left: { height: 1.0, pitch: 30, fov: 130, outset: 0.1, ahead: 0.2, distortion: 0.0 },
      right: { height: 1.0, pitch: 30, fov: 130, outset: 0.1, ahead: 0.2, distortion: 0.0 },
    };
  }

  const lineIcon = (body, size = 96, stroke = 1.85) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${body}</svg>\n`;
  const icon = (body) => lineIcon(body);
  const COG = '<circle cx="12" cy="12" r="3.2" fill="#ffffff" fill-opacity="0.18"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1.08-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1.08 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>';
  const GLYPH = {
    // 2D Camera / Top-down viewport brackets around a crisp SUV capsule
    car_front: '<path d="M4 7.5V5.5A1.5 1.5 0 0 1 5.5 4h2M16.5 4h2A1.5 1.5 0 0 1 20 5.5v2M20 16.5v2a1.5 1.5 0 0 1-1.5 1.5h-2M7.5 20h-2A1.5 1.5 0 0 1 4 18.5v-2"/><rect x="8.6" y="6.6" width="6.8" height="10.8" rx="2.6" fill="#ffffff" fill-opacity="0.16"/><path d="M9.6 10.2h4.8M9.8 14.4h4.4M7.4 10.6h1.2M15.4 10.6h1.2"/>',
    // 3D 360° Orbital Surround View: sleek orbit arc + crisp 3D vehicle prism
    cube: '<path d="M4.2 15.2c-1.1 1-1.6 2-1.1 3 1 1.9 5.2 2.9 9.9 2.6 4.7-.3 8.1-2 7.9-3.9-.1-.9-.9-1.7-2.2-2.2"/><path d="M10.5 19.3l2.2 1.5-1.8 1.6"/><path d="M12 3.2l6.4 3.4v6.2L12 16.2l-6.4-3.4V6.6L12 3.2z" fill="#ffffff" fill-opacity="0.16"/><path d="M5.6 6.6L12 10l6.4-3.4M12 10v6.2"/>',
    // Around View Mirror (AVM): sleek panoramic rearview mirror housing + wide rear lens
    around: '<path d="M12 4.5v2.3"/><rect x="3.2" y="6.8" width="17.6" height="9.4" rx="4.2" fill="#ffffff" fill-opacity="0.16"/><circle cx="12" cy="11.5" r="2.3"/><path d="M6.8 19.6c1.5-.9 3.3-1.3 5.2-1.3s3.7.4 5.2 1.3"/>',
    // Blind-Spot View Monitor (BVM): automotive side wing mirror + curved radar waves
    mirror: '<path d="M3.5 12.6h3.2M6.7 8.4h5.4a4.2 4.2 0 0 1 4.2 4.2v1.2a3.8 3.8 0 0 1-3.8 3.8H8.6a1.9 1.9 0 0 1-1.9-1.9V8.4z" fill="#ffffff" fill-opacity="0.16"/><path d="M18.4 9.6a4.4 4.4 0 0 1 0 5.8"/><path d="M20.6 7.4a7.4 7.4 0 0 1 0 10.2"/>',
    // Automotive wide-angle camera module icon
    video: '<rect x="3.2" y="6.8" width="12.2" height="10.4" rx="2.8" fill="#ffffff" fill-opacity="0.16"/><circle cx="9.3" cy="12" r="2.1"/><path d="M15.4 10.4l5.2-2.8v8.8l-5.2-2.8z"/>',
    chevron: '<path d="M6.5 9.5l5.5 5.5 5.5-5.5"/>',
    tune: '<path d="M4 7h6.5M15.5 7H20M4 12h2.5M11.5 12H20M4 17h8.5M17.5 17H20"/><circle cx="13" cy="7" r="2.2" fill="#ffffff" fill-opacity="0.22"/><circle cx="9" cy="12" r="2.2" fill="#ffffff" fill-opacity="0.22"/><circle cx="15" cy="17" r="2.2" fill="#ffffff" fill-opacity="0.22"/>',
    alert: '<path d="M12 3.5L2.8 19.5h18.4L12 3.5z" fill="#ffffff" fill-opacity="0.16"/><path d="M12 9.5v4.5"/><circle cx="12" cy="16.8" r="0.7" fill="#ffffff"/>',
  };
  const ICONS = {
    view_2d: icon(GLYPH.car_front), view_3d: icon(GLYPH.cube), around_mirror: icon(GLYPH.around), blind_mirror: icon(GLYPH.mirror), settings: icon(COG),
    car_front: icon(GLYPH.car_front), video: icon(GLYPH.video), tune: icon(GLYPH.tune), alert: icon(GLYPH.alert),
  };
  /** Small theme pictures, drawn at their own pixel size: the switch, the menu dot and the selector chevron. */
  function themeArt(p, unit) {
    const u = (v) => Math.max(1, Math.round(v * unit));
    const toggle = (on) => `<svg xmlns="http://www.w3.org/2000/svg" width="${u(52)}" height="${u(30)}" viewBox="0 0 52 30"><rect x="1" y="1" width="50" height="28" rx="14" fill="${hex(on ? p.accent : p.line)}"/><circle cx="${on ? 37 : 15}" cy="15" r="10.5" fill="${on ? '#ffffff' : hex(p.dim)}"/></svg>\n`;
    const dot = (on) => `<svg xmlns="http://www.w3.org/2000/svg" width="${u(18)}" height="${u(18)}" viewBox="0 0 18 18"><circle cx="9" cy="9" r="4.2" fill="${hex(p.accent)}" fill-opacity="${on ? 1 : 0}"/></svg>\n`;
    const knob = `<svg xmlns="http://www.w3.org/2000/svg" width="${u(26)}" height="${u(26)}" viewBox="0 0 26 26"><circle cx="13" cy="13" r="11.5" fill="#000000" fill-opacity="0.22"/><circle cx="13" cy="13" r="10.5" fill="#ffffff"/></svg>\n`;
    return { switch_on: toggle(true), switch_off: toggle(false), dot_on: dot(true), dot_off: dot(false), chevron: lineIcon(GLYPH.chevron, u(20), 2.2), knob };
  }

  function carTopSvg(appearance) {
    const c = (THEMES[appearance] || THEMES.night).car;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="920" viewBox="0 0 200 460">
<defs>
<linearGradient id="body" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${c.b1}"/><stop offset="0.5" stop-color="${c.b2}"/><stop offset="1" stop-color="${c.b1}"/></linearGradient>
<linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.g2}"/><stop offset="1" stop-color="${c.g1}"/></linearGradient>
</defs>
<rect x="6" y="72" width="16" height="70" rx="7" fill="#0c0e11"/><rect x="178" y="72" width="16" height="70" rx="7" fill="#0c0e11"/>
<rect x="6" y="318" width="16" height="70" rx="7" fill="#0c0e11"/><rect x="178" y="318" width="16" height="70" rx="7" fill="#0c0e11"/>
<path d="M100 8C142 8 168 17 177 42C185 78 187 122 187 170L187 328C187 378 184 410 174 432C162 448 136 452 100 452C64 452 38 448 26 432C16 410 13 378 13 328L13 170C13 122 15 78 23 42C32 17 58 8 100 8Z" fill="url(#body)" stroke="${c.edge}" stroke-width="1.5"/>
<path d="M50 34C72 25 128 25 150 34M58 132C82 122 118 122 142 132" fill="none" stroke="${c.crease}" stroke-width="1.2" stroke-linecap="round"/>
<path d="M22 164L6 171C1 173 2 182 8 182L22 179Z" fill="${c.b1}" stroke="${c.edge}" stroke-width="1"/><path d="M178 164L194 171C199 173 198 182 192 182L178 179Z" fill="${c.b1}" stroke="${c.edge}" stroke-width="1"/>
<path d="M39 152C60 132 140 132 161 152L151 196C120 187 80 187 49 196Z" fill="url(#glass)"/>
<path d="M51 203C80 196 120 196 149 203L149 318C120 325 80 325 51 318Z" fill="${c.roof}"/>
<path d="M51 325C82 332 118 332 149 325L159 372C136 388 64 388 41 372Z" fill="url(#glass)"/>
<path d="M32 166L43 200L43 318L34 358C28 298 28 224 32 166Z" fill="url(#glass)"/><path d="M168 166L157 200L157 318L166 358C172 298 172 224 168 166Z" fill="url(#glass)"/>
<path d="M30 36C40 24 56 17 71 15L67 27C55 29 43 35 35 45Z" fill="#f2f6fb"/><path d="M170 36C160 24 144 17 129 15L133 27C145 29 157 35 165 45Z" fill="#f2f6fb"/>
<path d="M30 428C44 440 60 445 75 446L71 436C59 434 45 430 35 421Z" fill="#e0454a"/><path d="M170 428C156 440 140 445 125 446L129 436C141 434 155 430 165 421Z" fill="#e0454a"/>
</svg>
`;
  }

  function defaultSpec() {
    return {
      generator: VERSION,
      project: { name: 'SurroundView_Demo', width: 1920, height: 720, packageId: 'com.oem.svshmi', version: '1.0.0', buildNumber: 1 },
      vehicle: { length: 4.6, width: 1.9, wheelbase: 2.9 },
      layout: {
        iconBar: 'left', appearance: 'night',
        features: { view_2d: true, view_3d: true, around_mirror: true, blind_mirror: true, settings: true },
      },
      view2d: { defaultCamera: 'front', viewWidth: 1176, viewHeight: 688, staticGuidelines: true, dynamicGuidelines: true, distanceLabels: true, topViewGuidelines: true, quickSettings: false },
      view3d: { carpetWidth: 3.4, carpetLength: 5.6, bowlRadius: 4.8, bowlHeight: 2.6, yaw: -28, elevation: 34, guidelines: true, pinchZoom: true },
      mirrors: { aroundPosition: 'top', aroundTrigger: 'reverse' },
      calibration: defaultCalibration(),
      hwbuffer: {
        enabled: true,
        backend: 'dual_hal',
        pixelFormat: 'NV12',
        frameWidth: 1280,
        frameHeight: 800,
        targetFps: 30,
        zeroCopyExternalTexture: true,
        exportCAbi: true,
        queuePolicy: 'latest_drop_old',
        autoDisableMock: true,
      },
      behavior: { openOnReverse: true, closeAboveSpeed: true, closeSpeed: 15, closeHysteresis: 3, reverseHoldSec: 4, earlyRvc: true, earlyRvcFit: 'fill' },
      safety: {
        signalWatchdog: true, signalTimeoutMs: 1000,
        frameWatchdog: true, frameTimeoutMs: 500,
        degradedBanner: true, clampInputs: true, threadSafeQueue: true,
      },
      bridge: { platform: 'android_vhal', cameraPipeline: 'auto', diagnosticsHud: true },
      deploy: {
        targets: { android_automotive: true, linux_ivi: true, windows: false, macos: false },
        androidMinSdk: 30, androidTargetSdk: 34, androidArch: 'arm64-v8a', linuxArch: 'x86_64', renderer: 'gl_compatibility',
      },
      signals: {
        'vehicle.speed': true, 'vehicle.gear': true, 'vehicle.steering_angle': true, 'vehicle.turn_indicator': true,
        'camera.fault': true, 'camera.feed': true, 'camera.early_rvc': true, 'body.door_open': false, 'sensor.ultrasonic_distance': true, 'sensor.cross_traffic_distance': true,
      },
      packs: { view_2d: true, view_3d: true, around_mirror: true, blind_mirror: true, settings: false },
      attachments: { view_2d: [], view_3d: [], around_mirror: [], blind_mirror: [], settings: [] },
    };
  }

  /** Deep-merges partial or v4 specs into a complete v5 spec so older specs remain valid. */
  function normalizeSpec(input) {
    const base = defaultSpec();
    const deep = (dst, src) => {
      if (!src || typeof src !== 'object') return dst;
      Object.keys(dst).forEach((k) => {
        if (Array.isArray(dst[k])) {
          if (Array.isArray(src[k])) dst[k] = src[k].map((x) => (x && typeof x === 'object' ? { ...x } : x));
        } else if (dst[k] && typeof dst[k] === 'object') {
          deep(dst[k], src[k]);
        } else if (src[k] !== undefined && typeof src[k] === typeof dst[k]) {
          dst[k] = src[k];
        }
      });
      return dst;
    };
    return deep(base, input);
  }

  const PRESETS = [
    {
      id: 'aaos_evs_2d', label: 'AAOS EVS 2D + Mirrors (1920\u00D7720)', desc: 'Zero-copy AHardwareBuffer C++ API, 2D feeds, AVM/BVM, Early RVC',
      build: () => defaultSpec(),
    },
    {
      id: 'linux_dmabuf_ivi', label: 'Linux IVI DMA-BUF (1920\u00D71080)', desc: 'Linux V4L2/GStreamer DMA-BUF C++ bridge, SOME/IP, 60 FPS',
      build: () => {
        const s = defaultSpec();
        s.project = { ...s.project, name: 'SurroundView_LinuxIVI', width: 1920, height: 1080, packageId: 'com.oem.svs.ivi' };
        s.view2d = { ...s.view2d, viewWidth: 1440, viewHeight: 1080 };
        s.hwbuffer = { ...s.hwbuffer, backend: 'linux_dmabuf', pixelFormat: 'NV12', frameWidth: 1920, frameHeight: 1080, targetFps: 60 };
        s.bridge.platform = 'linux_someip';
        s.bridge.cameraPipeline = 'linux_v4l2';
        s.deploy.targets.android_automotive = false;
        s.deploy.targets.linux_ivi = true;
        return s;
      },
    },
    {
      id: 'compact_ivi', label: 'Compact Cluster (1280\u00D7480)', desc: 'Compact head unit, top dock, 2D + Mirrors + C++ HardwareBuffer',
      build: () => {
        const s = defaultSpec();
        s.project = { ...s.project, name: 'SurroundView_Compact', width: 1280, height: 480, packageId: 'com.oem.svs.compact' };
        s.layout.iconBar = 'top';
        s.view2d = { ...s.view2d, viewWidth: 860, viewHeight: 480 };
        s.hwbuffer = { ...s.hwbuffer, frameWidth: 1280, frameHeight: 720 };
        s.bridge.platform = 'linux_can';
        return s;
      },
    },
    {
      id: 'safety_rvc', label: 'Safety-Minimal RVC (1920\u00D7720)', desc: 'Strict FMVSS-style Rear Camera + EarlyRVC + AHardwareBuffer C++ API',
      build: () => {
        const s = defaultSpec();
        s.project = { ...s.project, name: 'SafetyRVC_Core', width: 1920, height: 720, packageId: 'com.oem.rvc.safety' };
        s.layout.features = { view_2d: true, view_3d: false, around_mirror: false, blind_mirror: false, settings: true };
        s.view2d.defaultCamera = 'rear';
        s.hwbuffer = { ...s.hwbuffer, backend: 'android_ahwb', pixelFormat: 'NV12', targetFps: 60 };
        s.behavior = { ...s.behavior, openOnReverse: true, closeAboveSpeed: true, closeSpeed: 12, closeHysteresis: 2, reverseHoldSec: 6, earlyRvc: true, earlyRvcFit: 'whole' };
        s.safety = { signalWatchdog: true, signalTimeoutMs: 500, frameWatchdog: true, frameTimeoutMs: 300, degradedBanner: true, clampInputs: true, threadSafeQueue: true };
        s.signals['sensor.cross_traffic_distance'] = false;
        return s;
      },
    },
  ];

  /* ------------------------------------------------------------------ resolve */

  function safeName(name) {
    const s = String(name || '').replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 48);
    return s || 'untitled_project';
  }

  /** A name the C# project and its assembly can carry: letters, digits and underscores, not starting with a digit. */
  function assemblyName(name) {
    const s = safeName(name).replace(/[^A-Za-z0-9_]/g, '_');
    return /^[0-9]/.test(s) ? '_' + s : s;
  }

  /**
   * Where everything sits on the display, in pixels. The camera view keeps its exact pixel size, top left,
   * unless the display is too small for it. The vehicle panel takes the rest of the width. The dock floats
   * over one edge of the view, or takes the band above or below it when the view leaves one.
   */
  function layout(spec) {
    const W = spec.project.width, H = spec.project.height; const u = (v) => Math.max(1, Math.round(v * H / 720));
    const vw = Math.max(320, Math.round(Number(spec.view2d.viewWidth) || 1280)), vh = Math.max(180, Math.round(Number(spec.view2d.viewHeight) || 720));
    const margin = u(16); const gutter = u(12); const pos = spec.layout.iconBar; const vertical = pos === 'left' || pos === 'right';
    const sideW = Math.max(u(420), Math.min(u(588), Math.round(W * 0.306)));
    const innerH = H - 2 * margin;
    const dockW = u(100);
    const dockH = u(82);
    const side = { x: W - margin - sideW, y: margin, w: sideW, h: innerH };
    const mainW = side.x - margin - gutter;
    let stage, dock;
    if (vertical) {
      const stageW = Math.max(u(360), mainW - dockW - gutter);
      if (pos === 'left') {
        dock = { x: margin, y: margin, w: dockW, h: innerH };
        stage = { x: dock.x + dock.w + gutter, y: margin, w: stageW, h: innerH };
      } else {
        stage = { x: margin, y: margin, w: stageW, h: innerH };
        dock = { x: stage.x + stage.w + gutter, y: margin, w: dockW, h: innerH };
      }
    } else {
      const stageH = Math.max(u(220), innerH - dockH - gutter);
      if (pos === 'top') {
        dock = { x: margin, y: margin, w: mainW, h: dockH };
        stage = { x: margin, y: dock.y + dock.h + gutter, w: mainW, h: stageH };
      } else {
        stage = { x: margin, y: margin, w: mainW, h: stageH };
        dock = { x: margin, y: stage.y + stage.h + gutter, w: mainW, h: dockH };
      }
    }
    const safe = { left: 0, top: 0, right: 0, bottom: 0 };
    const scale = Math.min(1, stage.w / vw, stage.h / vh);
    return {
      view: { w: vw, h: vh }, stage, side,
      dock, safe, floating: false, vertical, scale, spare: 0, margin,
    };
  }

  /** Works out what the spec implies: enabled features, the signals they force on, safety/calibration/hwbuffer/deploy, and problems. */
  function resolve(rawSpec) {
    const spec = normalizeSpec(rawSpec);
    const on = (id) => !!spec.layout.features[id];
    const features = FEATURES.filter((f) => on(f.id));
    const anyCamera = on('view_2d') || on('view_3d') || on('around_mirror') || on('blind_mirror');
    const reasons = {};
    const need = (key, why) => { (reasons[key] = reasons[key] || []).push(why); };
    if (on('view_2d')) { need('camera.feed', '2D view'); need('camera.fault', '2D view'); }
    if (on('view_3d')) { need('camera.feed', '3D view'); need('camera.fault', '3D view'); }
    if (on('around_mirror')) { need('camera.feed', 'Around view mirror'); need('camera.fault', 'Around view mirror'); }
    if (on('blind_mirror')) { need('camera.feed', 'Blind view mirror'); need('camera.fault', 'Blind view mirror'); need('vehicle.turn_indicator', 'Blind view mirror'); }
    if (on('view_2d') && spec.view2d.dynamicGuidelines) need('vehicle.steering_angle', 'Dynamic guidelines');
    if (features.length && spec.view2d.topViewGuidelines) need('vehicle.steering_angle', 'Top view guideline');
    if (on('view_3d') && spec.view3d.guidelines) need('vehicle.steering_angle', '3D guideline');
    if (on('around_mirror') && spec.mirrors.aroundTrigger === 'reverse') need('vehicle.gear', 'Around view mirror trigger');
    const b = spec.behavior || {};
    const closeSpeed = Math.max(1, Math.min(60, Number(b.closeSpeed) || 15));
    const closeHysteresis = Math.max(0, Math.min(closeSpeed - 1, Number(b.closeHysteresis ?? 3)));
    const reverseHoldSec = Math.max(0, Math.min(15, Number(b.reverseHoldSec ?? 4)));
    const behavior = {
      openOnReverse: features.length > 0 && b.openOnReverse !== false,
      closeAboveSpeed: features.length > 0 && b.closeAboveSpeed !== false,
      closeSpeed,
      closeHysteresis,
      reopenSpeed: Math.max(0, closeSpeed - closeHysteresis),
      reverseHoldSec: (features.length > 0 && b.openOnReverse !== false) ? reverseHoldSec : 0,
      fill: b.earlyRvcFit !== 'whole',
    };
    const early = anyCamera && b.earlyRvc !== false;
    if (behavior.openOnReverse) need('vehicle.gear', 'Open and close');
    if (behavior.closeAboveSpeed) { need('vehicle.speed', 'Open and close'); need('vehicle.gear', 'Open and close'); }
    if (early) { need('camera.early_rvc', 'Early rear camera'); need('camera.feed', 'Early rear camera'); need('camera.fault', 'Early rear camera'); }

    // the early rear camera signal only exists with its feature
    const has = (key) => !!reasons[key] || (!!spec.signals[key] && (key !== 'camera.early_rvc' || early));
    const groups = CATALOG.map((g) => ({ ...g, signals: g.signals.filter((s) => has(g.id + '.' + s.id)) })).filter((g) => g.signals.length);
    const flags = [];
    if (on('view_2d') && spec.view2d.staticGuidelines) flags.push({ id: 'static_guidelines', label: 'Static guidelines' });
    if (on('view_2d') && spec.view2d.dynamicGuidelines) flags.push({ id: 'dynamic_guidelines', label: 'Dynamic guidelines' });
    if (features.length && spec.view2d.topViewGuidelines) flags.push({ id: 'top_view_guidelines', label: 'Top view guideline' });
    if (on('view_3d') && spec.view3d.guidelines) flags.push({ id: 'guidelines_3d', label: '3D guideline' });

    const safety = {
      signalWatchdog: spec.safety.signalWatchdog !== false,
      signalTimeoutMs: Math.max(200, Math.min(10000, Math.round(Number(spec.safety.signalTimeoutMs) || 1000))),
      frameWatchdog: anyCamera && spec.safety.frameWatchdog !== false,
      frameTimeoutMs: Math.max(100, Math.min(5000, Math.round(Number(spec.safety.frameTimeoutMs) || 500))),
      degradedBanner: spec.safety.degradedBanner !== false,
      clampInputs: spec.safety.clampInputs !== false,
      threadSafeQueue: spec.safety.threadSafeQueue !== false,
    };

    const bridge = {
      platform: spec.bridge.platform || 'android_vhal',
      cameraPipeline: spec.bridge.cameraPipeline || 'auto',
      diagnosticsHud: spec.bridge.diagnosticsHud !== false,
    };

    const hb = spec.hwbuffer || {};
    const hwbuffer = {
      enabled: anyCamera && hb.enabled !== false,
      backend: hb.backend || 'dual_hal',
      pixelFormat: hb.pixelFormat || 'NV12',
      frameWidth: Math.max(320, Math.min(3840, Math.round(Number(hb.frameWidth) || 1280))),
      frameHeight: Math.max(240, Math.min(2160, Math.round(Number(hb.frameHeight) || 800))),
      targetFps: Math.max(15, Math.min(120, Math.round(Number(hb.targetFps) || 30))),
      zeroCopyExternalTexture: hb.zeroCopyExternalTexture !== false,
      exportCAbi: hb.exportCAbi !== false,
      queuePolicy: hb.queuePolicy || 'latest_drop_old',
      autoDisableMock: hb.autoDisableMock !== false,
    };

    const deploy = {
      targets: { ...spec.deploy.targets },
      androidMinSdk: Math.max(24, Math.min(35, Math.round(Number(spec.deploy.androidMinSdk) || 30))),
      androidTargetSdk: Math.max(28, Math.min(36, Math.round(Number(spec.deploy.androidTargetSdk) || 34))),
      androidArch: spec.deploy.androidArch || 'arm64-v8a',
      linuxArch: spec.deploy.linuxArch || 'x86_64',
      renderer: spec.deploy.renderer || 'gl_compatibility',
      packageId: String(spec.project.packageId || 'com.oem.svshmi').trim(),
      version: String(spec.project.version || '1.0.0').trim(),
      buildNumber: Math.max(1, Math.round(Number(spec.project.buildNumber) || 1)),
    };

    const calibration = {
      runtimeOverride: spec.calibration.runtimeOverride !== false,
      front: { ...defaultCalibration().front, ...spec.calibration.front },
      rear: { ...defaultCalibration().rear, ...spec.calibration.rear },
      left: { ...defaultCalibration().left, ...spec.calibration.left },
      right: { ...defaultCalibration().right, ...spec.calibration.right },
    };

    const issues = [];
    if (!String(spec.project.name || '').trim()) issues.push({ level: 'error', text: 'Give the project a name.' });
    if (!features.length) issues.push({ level: 'error', text: 'Turn on at least one element button.' });
    if (deploy.targets.android_automotive && !/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/i.test(deploy.packageId)) {
      issues.push({ level: 'error', text: 'Android package ID must be reverse-DNS (e.g. com.oem.svshmi).' });
    }
    if (!/^\d+\.\d+\.\d+/.test(deploy.version)) {
      issues.push({ level: 'warn', text: 'Use semantic versioning (e.g. 1.0.0) for deployment releases.' });
    }
    if (features.length && !features.some((f) => f.kind === 'view')) issues.push({ level: 'warn', text: 'No main view is on, so the screen stays empty until a mirror opens.' });
    const half = Math.hypot(spec.view3d.carpetWidth, spec.view3d.carpetLength) / 2;
    if (on('view_3d') && half > spec.view3d.bowlRadius) issues.push({ level: 'warn', text: 'The carpet corners reach past the flat bowl floor. Raise the bowl radius or shrink the carpet.' });
    if (on('view_3d') && (spec.view3d.carpetWidth < spec.vehicle.width || spec.view3d.carpetLength < spec.vehicle.length)) issues.push({ level: 'warn', text: 'The carpet is smaller than the vehicle.' });
    const enabledTargets = Object.values(deploy.targets).filter(Boolean).length;
    if (enabledTargets === 0) issues.push({ level: 'warn', text: 'No deployment export target is selected in Export & Deploy.' });
    if (!safety.signalWatchdog || !safety.frameWatchdog) issues.push({ level: 'warn', text: 'One or more safety watchdogs are disabled. Enable signal and frame watchdogs for production targets.' });
    ['front', 'rear', 'left', 'right'].forEach((cam) => {
      const c = calibration[cam];
      if (c.fov < 60 || c.fov > 185) issues.push({ level: 'warn', text: `${cam} camera FOV (${c.fov}\u00B0) is outside standard automotive range (60\u00B0\u2013185\u00B0).` });
    });

    const lay = layout(spec);
    if (features.length && lay.scale < 1) issues.push({ level: 'warn', text: `The camera view does not fit the display at ${lay.view.w} x ${lay.view.h}. It is shown at ${Math.round(lay.scale * 100)} %.` });
    else if (features.length && lay.spare > 0) issues.push({ level: 'warn', text: `The camera view leaves ${lay.spare} px of the display height unused. Raise its height to fill it.` });

    // Around View Mirror sits symmetrically centered at the top/bottom of the clean camera stage
    const bandLeft = 0.25;

    return {
      spec,
      layout: lay, aroundBand: { left: bandLeft, right: 0.75 },
      name: safeName(spec.project.name), assembly: assemblyName(spec.project.name), on, has, features, anyCamera, reasons, groups, flags, issues,
      behavior, safety, bridge, hwbuffer, deploy, calibration,
      early, quick: on('view_2d') && spec.view2d.quickSettings !== false, hasSettings: flags.length > 0 || anyCamera,
      views: features.filter((f) => f.kind === 'view'), overlays: features.filter((f) => f.kind === 'overlay'),
      unit: spec.project.height / 720, palette: THEMES[spec.layout.appearance] || THEMES.night,
      viewAspect: Math.max(1, Math.min(3, (Number(spec.view2d.viewWidth) || 1280) / (Number(spec.view2d.viewHeight) || 720))),
    };
  }

  /* ------------------------------------------------------------------ helpers */

  const num = (v, d = 3) => {
    const s = String(Math.round(Number(v) * 10 ** d) / 10 ** d);
    return /[.e]/.test(s) ? s : s + '.0';
  };
  /** GDScript source: authored with 4-space indents, emitted with tabs. */
  const gd = (s) => s.replace(/^\n+/, '').replace(/^(?: {4})+/gm, (m) => '\t'.repeat(m.length / 4)).replace(/[ \t]+$/gm, '').replace(/\n{4,}/g, '\n\n\n').replace(/\n*$/, '\n');
  const block = (...parts) => parts.flat(Infinity).filter((p) => p !== false && p !== null && p !== undefined).join('\n');
  const upper = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toUpperCase();
  const px = (r, v) => Math.max(1, Math.round(v * r.unit));
  const col = (c, a = 1) => `Color(${c.map((v) => num(v)).map((s) => s.replace(/\.0$/, '')).join(', ')}, ${num(a).replace(/\.0$/, '')})`;

  const pascal = (s) => String(s).toLowerCase().split('_').map((w) => w.slice(0, 1).toUpperCase() + w.slice(1)).join('');
  const camel = (s) => { const p = pascal(s); return p.slice(0, 1).toLowerCase() + p.slice(1); };
  /** C# source: authored with 4-space indents, emitted as it is. */
  const cs = (s) => s.replace(/^\n+/, '').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').replace(/\n*$/, '\n');
  const xml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  function csType(sig) { return sig.type === 'enum' ? sig.enumName : sig.type === 'texture' ? 'Texture2D' : sig.type; }
  function csDefault(sig) {
    if (sig.type === 'float') return num(sig.def) + 'f';
    if (sig.type === 'bool') return sig.def ? 'true' : 'false';
    if (sig.type === 'enum') return sig.enumName + '.' + pascal(sig.def);
    return 'null';
  }
  const csCount = (group, sig) => (sig.count ? pascal(sig.id) : group.index.name) + 'Count';
  const usesIndex = (group) => !!group.index && group.signals.some((s) => s.array && !s.count);

  /** Shared signal quality enum for automotive freshness and fault tracking. */
  function signalQuality() {
    return cs(`
/// <summary>
/// Signal validity state shared by every signal group and SignalHub watchdog.
/// Same order as SignalEnums.SignalQuality in GDScript.
/// </summary>
public enum SignalQuality
{
    Valid = 0,
    Stale = 1,
    Fault = 2,
    NotAvailable = 3,
}
`);
  }

  /** One signal group as a C# data class. Property and signal names are the catalog ids in PascalCase. */
  function signalClass(group, r) {
    const sigs = group.signals; const prop = pascal(group.id); const clamp = r.safety.clampInputs;
    const enums = [];
    if (usesIndex(group)) enums.push(block(
      `/// <summary>${xml(group.index.doc)} Same order as SignalEnums.${group.index.name} in GDScript.</summary>`,
      `public enum ${group.index.name} { ${group.index.values.map(pascal).join(', ')} }`,
      '',
    ));
    sigs.filter((s) => s.type === 'enum').forEach((s) => enums.push(block(
      `/// <summary>${xml(s.doc)} Same order as SignalEnums.${s.enumName} in GDScript.</summary>`,
      `public enum ${s.enumName} { ${s.values.map(pascal).join(', ')} }`,
      '',
    )));

    const consts = [];
    if (usesIndex(group)) consts.push(`    public const int ${group.index.name}Count = ${group.index.values.length};`);
    sigs.filter((s) => s.count).forEach((s) => consts.push(`    public const int ${pascal(s.id)}Count = ${s.count};`));

    const decl = [
      '    [Signal] public delegate void QualityChangedEventHandler(SignalQuality quality);',
      ...sigs.map((s) => s.array
        ? `    [Signal] public delegate void ${pascal(s.id)}ChangedEventHandler(${s.count ? 'int' : group.index.name} index, ${csType(s)} value);`
        : `    [Signal] public delegate void ${pascal(s.id)}ChangedEventHandler(${csType(s)} value);`),
    ];

    const fields = [
      '    private SignalQuality _quality = SignalQuality.Valid;',
      '    private ulong _lastUpdatedMsec = 0;',
      ...sigs.map((s) => s.array
        ? `    private readonly ${csType(s)}[] _${camel(s.id)} = new ${csType(s)}[${csCount(group, s)}];`
        : `    private ${csType(s)} _${camel(s.id)} = ${csDefault(s)};`),
    ];
    const fills = sigs.filter((s) => s.array && ((s.type === 'float' && Number(s.def) !== 0) || (s.type === 'bool' && s.def)));
    const ctor = block(
      '',
      `    public ${group.cls}()`,
      '    {',
      '        _lastUpdatedMsec = Time.GetTicksMsec();',
      fills.map((s) => `        System.Array.Fill(_${camel(s.id)}, ${csDefault(s)});`),
      '    }',
    );

    const qualityMembers = block(
      '',
      '    /// <summary>Freshness and fault state of this signal group.</summary>',
      '    public SignalQuality Quality',
      '    {',
      '        get => _quality;',
      '        set',
      '        {',
      '            if (_quality == value) return;',
      '            _quality = value;',
      '            EmitSignal(SignalName.QualityChanged, (int)value);',
      '            EmitChanged();',
      '        }',
      '    }',
      '',
      '    /// <summary>Engine monotonic timestamp (ms) of the last write or heartbeat.</summary>',
      '    public ulong LastUpdatedMsec => _lastUpdatedMsec;',
      '',
      '    /// <summary>Refreshes the watchdog timestamp without changing signal values.</summary>',
      '    public void Touch()',
      '    {',
      '        _lastUpdatedMsec = Time.GetTicksMsec();',
      '        if (_quality == SignalQuality.Stale) Quality = SignalQuality.Valid;',
      '    }',
    );

    const docs = (s) => block(
      `    /// <summary>${xml(s.doc)}${s.unit ? ' Unit: ' + s.unit + '.' : ''}</summary>`,
      `    /// <remarks>Source: ${xml(s.source)}.</remarks>`,
    );
    const scalars = sigs.filter((s) => !s.array).map((s) => {
      const f = '_' + camel(s.id); const name = pascal(s.id);
      const same = s.type === 'float' ? `Mathf.IsEqualApprox(${f}, value)` : `${f} == value`;
      const hint = s.type === 'float' ? `[Export(PropertyHint.Range, "${s.min},${s.max},${s.step},suffix:${s.unit === 'deg' ? '\u00B0' : s.unit}")]` : '[Export]';
      const guard = clamp && s.type === 'float'
        ? `            if (float.IsNaN(value) || float.IsInfinity(value)) return;\n            value = Mathf.Clamp(value, ${num(s.min)}f, ${num(s.max)}f);`
        : false;
      return block(
        '',
        docs(s),
        `    ${hint}`,
        `    public ${csType(s)} ${name}`,
        '    {',
        `        get => ${f};`,
        '        set',
        '        {',
        guard,
        '            Touch();',
        `            if (${same}) return;`,
        `            ${f} = value;`,
        `            EmitSignal(SignalName.${name}Changed, ${s.type === 'enum' ? '(int)value' : 'value'});`,
        '            EmitChanged();',
        '        }',
        '    }',
      );
    });
    const arrays = sigs.filter((s) => s.array).map((s) => {
      const f = '_' + camel(s.id); const name = pascal(s.id); const it = s.count ? 'int' : group.index.name; const at = s.count ? 'index' : '(int)index';
      const same = s.type === 'float' ? `Mathf.IsEqualApprox(${f}[${at}], value)` : `${f}[${at}] == value`;
      const guard = clamp && s.type === 'float' && s.min !== undefined && s.max !== undefined
        ? `        if (float.IsNaN(value) || float.IsInfinity(value)) return;\n        value = Mathf.Clamp(value, ${num(s.min)}f, ${num(s.max)}f);`
        : false;
      return block(
        '',
        docs(s),
        `    public ${csType(s)} Get${name}(${it} index)`,
        '    {',
        `        int i = ${at};`,
        `        if (i < 0 || i >= ${f}.Length) return ${csDefault(s)};`,
        `        return ${f}[i];`,
        '    }',
        '',
        `    public void Set${name}(${it} index, ${csType(s)} value)`,
        '    {',
        `        int i = ${at};`,
        `        if (i < 0 || i >= ${f}.Length) return;`,
        guard,
        '        Touch();',
        `        if (${same.replace(`[${at}]`, '[i]')}) return;`,
        `        ${f}[i] = value;`,
        `        EmitSignal(SignalName.${name}Changed, i, value);`,
        '        EmitChanged();',
        '    }',
      );
    });

    return cs(block(
      'using Godot;',
      '',
      enums,
      '/// <summary>',
      `/// ${xml(group.doc)}`,
      '/// </summary>',
      '/// <remarks>',
      `/// Generated by Guided Builder ${VERSION} from ${r.name}.spec.json.`,
      `/// One shared instance lives on the SignalHub autoload: SignalHub.Instance.${prop} in C#,`,
      `/// SignalHub.${prop} in GDScript. Features read values and connect to the Changed signals.`,
      '/// Only signal sources write: the mock player or a platform bridge.',
      '/// </remarks>',
      '[GlobalClass]',
      `public partial class ${group.cls} : Resource`,
      '{',
      consts, consts.length ? '' : false,
      decl,
      '',
      fields,
      ctor,
      qualityMembers,
      scalars,
      arrays,
      '}',
    ));
  }

  /** Enum values and array sizes of the C# classes, mirrored for the GDScript features. */
  function signalEnums(r) {
    const lines = [
      '## Signal validity state. Same order as the C# enum SignalQuality.',
      'enum SignalQuality { VALID, STALE, FAULT, NOT_AVAILABLE }',
      '',
      '## Automotive HMI operational state machine.',
      'enum HmiMode { STANDBY, OPEN, REVERSE_HOLD, EARLY_RVC, DEGRADED }',
      '',
    ];
    r.groups.forEach((g) => {
      if (usesIndex(g)) lines.push(`## ${g.index.doc} Same order as the C# enum ${g.index.name}.`, `enum ${g.index.name} { ${g.index.values.join(', ')} }`, `const ${upper(g.index.name)}_COUNT := ${g.index.values.length}`, '');
      g.signals.filter((s) => s.type === 'enum').forEach((s) => lines.push(`## ${s.doc} Same order as the C# enum ${s.enumName}.`, `enum ${s.enumName} { ${s.values.join(', ')} }`, ''));
      g.signals.filter((s) => s.count).forEach((s) => lines.push(`## Size of ${g.cls}.${pascal(s.id)}.`, `const ${s.id.toUpperCase()}_COUNT := ${s.count}`, ''));
    });
    return gd(block(
      'class_name SignalEnums',
      'extends Object',
      '## Names for the enum values and array sizes of the C# signal classes.',
      '##',
      '## GDScript cannot see C# enums or constants, so the generator writes this',
      '## mirror from the same catalog as the classes in this folder. A signal class',
      '## hands an enum to GDScript as its number; these names read it back.',
      '## Change both together.',
      '',
      lines,
    ));
  }

  function signalHub(r) {
    const sf = r.safety;
    const hasCamFault = r.has('camera.fault');
    const hasVehicle = r.groups.some((g) => g.id === 'vehicle');
    return cs(block(
      'using System;',
      sf.threadSafeQueue && 'using System.Collections.Concurrent;',
      'using System.Collections.Generic;',
      'using Godot;',
      '',
      '/// <summary>',
      '/// Autoload "SignalHub": the single source of truth for vehicle telemetry, camera feeds,',
      '/// signal freshness watchdogs, thread-safe native ingestion, and diagnostic fault logs.',
      '/// </summary>',
      '/// <remarks>',
      '/// Features never communicate with each other; they read and listen here.',
      `/// C#: SignalHub.Instance.${pascal(r.groups[0] ? r.groups[0].id : 'vehicle')}. GDScript: SignalHub.${pascal(r.groups[0] ? r.groups[0].id : 'vehicle')}.`,
      '/// </remarks>',
      'public partial class SignalHub : Node',
      '{',
      '    /// <summary>The autoload itself, for C# callers.</summary>',
      '    public static SignalHub Instance { get; private set; }',
      '',
      `    public const ulong SignalTimeoutMs = ${sf.signalTimeoutMs};`,
      '    public const int MaxFaultHistory = 32;',
      '',
      '    [Signal] public delegate void SystemDegradedChangedEventHandler(bool degraded, string reason);',
      '    [Signal] public delegate void FaultRecordedEventHandler(string code, string message);',
      '',
      r.groups.map((g) => `    public ${g.cls} ${pascal(g.id)} { get; private set; } = new();`),
      '',
      sf.threadSafeQueue && '    private readonly ConcurrentQueue<Action> _pendingUpdates = new();',
      '    private readonly Queue<string> _faultLog = new();',
      '    private bool _systemDegraded = false;',
      '    private string _degradedReason = string.Empty;',
      '    private bool _watchdogEnabled = ' + (sf.signalWatchdog ? 'true' : 'false') + ';',
      '',
      '    /// <summary>True when a critical vehicle signal is stale or an active camera reports a fault.</summary>',
      '    public bool SystemDegraded => _systemDegraded;',
      '',
      '    /// <summary>Human-readable summary of the active safety degradation, or empty when nominal.</summary>',
      '    public string DegradedReason => _degradedReason;',
      '',
      '    /// <summary>Enable or disable the signal freshness watchdog at runtime.</summary>',
      '    public bool WatchdogEnabled { get => _watchdogEnabled; set => _watchdogEnabled = value; }',
      '',
      '    public override void _EnterTree()',
      '    {',
      '        Instance = this;',
      '    }',
      '',
      '    public override void _Ready()',
      '    {',
      hasCamFault && '        Camera.FaultChanged += (_, _) => EvaluateHealth();',
      r.groups.map((g) => `        ${pascal(g.id)}.QualityChanged += (_) => EvaluateHealth();`),
      '    }',
      '',
      '    public override void _Process(double delta)',
      '    {',
      sf.threadSafeQueue && block(
        '        int budget = 128;',
        '        while (budget-- > 0 && _pendingUpdates.TryDequeue(out var update))',
        '        {',
        '            update();',
        '        }',
      ),
      '        if (_watchdogEnabled)',
      '        {',
      '            ulong now = Time.GetTicksMsec();',
      hasVehicle && block(
        '            if (now - Vehicle.LastUpdatedMsec > SignalTimeoutMs)',
        '            {',
        '                if (Vehicle.Quality != SignalQuality.Stale)',
        '                {',
        '                    Vehicle.Quality = SignalQuality.Stale;',
        '                    RecordFault("SIG_STALE_VEH", "Vehicle telemetry timeout exceeded");',
        '                }',
        '            }',
      ),
      '        }',
      '    }',
      '',
      sf.threadSafeQueue && block(
        '    /// <summary>Thread-safe entry point for VHAL, SOME/IP, or CAN reader threads.</summary>',
        '    public void Post(Action update)',
        '    {',
        '        if (update != null) _pendingUpdates.Enqueue(update);',
        '    }',
        '',
      ),
      '    /// <summary>Appends a timestamped entry to the bounded diagnostic ring buffer.</summary>',
      '    public void RecordFault(string code, string message)',
      '    {',
      '        string entry = $"[{Time.GetTicksMsec()}ms] {code}: {message}";',
      '        if (_faultLog.Count >= MaxFaultHistory) _faultLog.Dequeue();',
      '        _faultLog.Enqueue(entry);',
      '        EmitSignal(SignalName.FaultRecorded, code, message);',
      '    }',
      '',
      '    /// <summary>Returns the recent diagnostic fault history for the engineering HUD.</summary>',
      '    public string[] GetFaultHistory()',
      '    {',
      '        var arr = new string[_faultLog.Count];',
      '        _faultLog.CopyTo(arr, 0);',
      '        return arr;',
      '    }',
      '',
      '    public void EvaluateHealth()',
      '    {',
      '        var reasons = new List<string>();',
      hasVehicle && '        if (Vehicle.Quality == SignalQuality.Stale) reasons.Add("Vehicle bus timeout");',
      hasVehicle && '        if (Vehicle.Quality == SignalQuality.Fault) reasons.Add("Vehicle signal fault");',
      hasCamFault && block(
        '        for (int i = 0; i < CameraSignals.CamCount; i++)',
        '        {',
        '            if (Camera.GetFault((Cam)i)) reasons.Add($"{(Cam)i} camera unavailable");',
        '        }',
      ),
      '        bool degraded = reasons.Count > 0;',
      '        string summary = degraded ? string.Join(" \u2022 ", reasons) : string.Empty;',
      '        if (_systemDegraded == degraded && _degradedReason == summary) return;',
      '        _systemDegraded = degraded;',
      '        _degradedReason = summary;',
      '        EmitSignal(SignalName.SystemDegradedChanged, degraded, summary);',
      '    }',
      '}',
    ));
  }

  /** Production C# platform bridge contract tailored to the selected automotive middleware. */
  function platformBridge(r) {
    const plat = r.bridge.platform;
    const platMeta = BRIDGE_PLATFORMS.find((p) => p.id === plat) || BRIDGE_PLATFORMS[0];
    const post = r.safety.threadSafeQueue;
    const h = r.has;
    const sampleBody = [
      h('vehicle.speed') && '            hub.Vehicle.Speed = speedKmh;',
      h('vehicle.gear') && '            hub.Vehicle.Gear = gear;',
      h('vehicle.steering_angle') && '            hub.Vehicle.SteeringAngle = steeringDeg;',
    ].filter(Boolean);
    const wrap = (lines) => post
      ? block('        hub.Post(() =>', '        {', lines, '        });')
      : lines.map((l) => l.replace(/^    /, '')).join('\n');

    const transportNotes = {
      android_vhal: 'Wire Android CarPropertyManager (PERF_VEHICLE_SPEED, GEAR_SELECTION, PERF_STEERING_ANGLE, TURN_SIGNAL_STATE) via a Godot Android Plugin calling PushVehicleTelemetry().',
      linux_someip: 'Wire vsomeip / CommonAPI service callbacks from your Linux IVI native library (.so via P/Invoke or GDExtension) into PushVehicleTelemetry().',
      linux_can: 'Decode SocketCAN frames (e.g. can0) on a dedicated background Task and marshal decoded values via PushVehicleTelemetry().',
      custom: 'Implement StartTransport() and StopTransport() to connect your target middleware into SignalHub.',
    }[plat] || '';

    return cs(block(
      'using System;',
      'using Godot;',
      '',
      '/// <summary>',
      `/// Contract for a production vehicle telemetry bridge (${xml(platMeta.label)}).`,
      '/// </summary>',
      'public interface IPlatformBridge',
      '{',
      '    bool IsBridgeConnected { get; }',
      '    bool ConnectBridge();',
      '    void DisconnectBridge();',
      '}',
      '',
      '/// <summary>',
      `/// Production bridge adapter for ${xml(platMeta.label)}.`,
      '/// </summary>',
      '/// <remarks>',
      `/// ${xml(transportNotes)}`,
      '/// Attach this node to your boot scene or register it as an autoload once target bindings are wired.',
      '/// </remarks>',
      'public partial class PlatformBridge : Node, IPlatformBridge',
      '{',
      '    [Signal] public delegate void ConnectionChangedEventHandler(bool connected);',
      '',
      `    public const string TargetPlatform = "${plat}";`,
      '',
      '    public bool IsBridgeConnected { get; private set; }',
      '',
      '    public bool ConnectBridge()',
      '    {',
      '        if (IsBridgeConnected) return true;',
      '        if (!StartTransport()) return false;',
      '        IsBridgeConnected = true;',
      '        // Disable desktop MockPlayer once real target telemetry is active.',
      '        var mock = GetNodeOrNull<Node>("/root/MockPlayer");',
      '        mock?.Set("enabled", false);',
      '        EmitSignal(SignalName.ConnectionChanged, true);',
      '        return true;',
      '    }',
      '',
      '    public void DisconnectBridge()',
      '    {',
      '        if (!IsBridgeConnected) return;',
      '        StopTransport();',
      '        IsBridgeConnected = false;',
      '        EmitSignal(SignalName.ConnectionChanged, false);',
      '    }',
      '',
      '    /// <summary>Override or bind native transport initialization here.</summary>',
      '    protected virtual bool StartTransport() => false;',
      '',
      '    /// <summary>Override to release native sockets, VHAL listeners, or CAN handles.</summary>',
      '    protected virtual void StopTransport() { }',
      '',
      (h('vehicle.speed') || h('vehicle.gear') || h('vehicle.steering_angle')) && block(
        '    /// <summary>Thread-safe telemetry push from native middleware callbacks.</summary>',
        `    public void PushVehicleTelemetry(${[h('vehicle.speed') && 'float speedKmh', h('vehicle.gear') && 'Gear gear', h('vehicle.steering_angle') && 'float steeringDeg'].filter(Boolean).join(', ')})`,
        '    {',
        '        var hub = SignalHub.Instance;',
        '        if (hub == null) return;',
        wrap(sampleBody),
        '    }',
        '',
      ),
      h('camera.fault') && block(
        '    /// <summary>Thread-safe camera health callback from EVS / V4L2 camera daemon.</summary>',
        '    public void PushCameraFault(Cam cam, bool faulted, string reason = "")',
        '    {',
        '        var hub = SignalHub.Instance;',
        '        if (hub == null) return;',
        wrap([
          '            hub.Camera.SetFault(cam, faulted);',
          '            if (faulted) hub.RecordFault($"CAM_FAULT_{(int)cam}", string.IsNullOrEmpty(reason) ? $"{cam} camera fault" : reason);',
        ]),
        '    }',
        '',
      ),
      h('camera.early_rvc') && block(
        '    /// <summary>Updates Early RVC boot handoff state from the early camera service.</summary>',
        '    public void PushEarlyRvc(bool active)',
        '    {',
        '        var hub = SignalHub.Instance;',
        '        if (hub == null) return;',
        wrap(['            hub.Camera.EarlyRvc = active;']),
        '    }',
      ),
      '}',
    ));
  }

  /** The C# project file. The Godot editor builds it on Play; "dotnet build" does the same from a shell. */
  function csproj(r) {
    return block(
      `<Project Sdk="Godot.NET.Sdk/${DOTNET.sdk}">`,
      '  <PropertyGroup>',
      `    <TargetFramework>${DOTNET.framework}</TargetFramework>`,
      '    <EnableDynamicLoading>true</EnableDynamicLoading>',
      `    <RootNamespace>${r.assembly}</RootNamespace>`,
      '  </PropertyGroup>',
      '</Project>',
      '',
    );
  }

  /** The solution file the Godot editor looks for beside the project file. */
  function solution(r) {
    // a stable project id made from the name, so regenerating does not churn the file
    let h1 = 0x811c9dc5, h2 = 0x01000193;
    for (const ch of r.assembly) { h1 = Math.imul(h1 ^ ch.charCodeAt(0), 0x01000193) >>> 0; h2 = Math.imul(h2 + ch.charCodeAt(0), 0x85ebca6b) >>> 0; }
    const hx = (v, n) => v.toString(16).toUpperCase().padStart(8, '0').slice(0, n);
    const id = `{${hx(h1, 8)}-${hx(h2, 4)}-4${hx(h2 >>> 4, 3)}-A${hx(h1 >>> 8, 3)}-${hx(h2, 8)}${hx(h1, 4)}}`;
    const configs = ['Debug', 'ExportDebug', 'ExportRelease'];
    return block(
      'Microsoft Visual Studio Solution File, Format Version 12.00',
      '# Visual Studio 2012',
      `Project("{FAE04EC0-301F-11D3-BF4B-00C04F79EFBC}") = "${r.assembly}", "${r.assembly}.csproj", "${id}"`,
      'EndProject',
      'Global',
      '\tGlobalSection(SolutionConfigurationPlatforms) = preSolution',
      configs.map((c) => `\t\t${c}|Any CPU = ${c}|Any CPU`),
      '\tEndGlobalSection',
      '\tGlobalSection(ProjectConfigurationPlatforms) = postSolution',
      configs.map((c) => [`\t\t${id}.${c}|Any CPU.ActiveCfg = ${c}|Any CPU`, `\t\t${id}.${c}|Any CPU.Build.0 = ${c}|Any CPU`]),
      '\tEndGlobalSection',
      'EndGlobal',
      '',
    );
  }

  function viewSettings(r) {
    const toggle = (f) => block(
      `@export var ${f.id} := true:`,
      '    set(value):',
      `        if ${f.id} == value:`,
      '            return',
      `        ${f.id} = value`,
      '        emit_changed()',
      '',
    );
    return gd(block(
      'class_name ViewSettings',
      'extends Resource',
      '## What the driver can change at runtime. Saved to user://.',
      '##',
      '## Features read these values and redraw on the changed signal.',
      '',
      'const SAVE_PATH := "user://view_settings.tres"',
      r.anyCamera && 'const BRIGHTNESS_MIN := 0.6',
      r.anyCamera && 'const BRIGHTNESS_MAX := 1.4',
      '',
      r.flags.map(toggle),
      r.anyCamera && block(
        '## Brightness of every camera image. 1 shows it as delivered.',
        '@export_range(0.6, 1.4, 0.05) var camera_brightness := 1.0:',
        '    set(value):',
        '        value = clampf(value, BRIGHTNESS_MIN, BRIGHTNESS_MAX)',
        '        if is_equal_approx(camera_brightness, value):',
        '            return',
        '        camera_brightness = value',
        '        emit_changed()',
        '',
      ),
      '',
      'static func load_or_default() -> ViewSettings:',
      '    if ResourceLoader.exists(SAVE_PATH):',
      '        var saved := ResourceLoader.load(SAVE_PATH) as ViewSettings',
      '        if saved != null:',
      '            return saved',
      '    return ViewSettings.new()',
      '',
      '',
      'func save() -> void:',
      '    var error := ResourceSaver.save(self, SAVE_PATH)',
      '    if error != OK:',
      '        push_warning("Could not save view settings: %s" % error_string(error))',
    ));
  }

  /** Autoload that holds what the HMI decides for itself: HmiMode state machine, speed hysteresis, reverse hold, panel state and settings. */
  function viewState(spec, r) {
    const b = r.behavior; const rule = b.openOnReverse || b.closeAboveSpeed;
    const hold = b.reverseHoldSec > 0;
    const diag = r.bridge.diagnosticsHud;
    return gd(block(
      'extends Node',
      '## Autoload "ViewState": automotive HMI lifecycle state machine.',
      '##',
      '## Manages open/standby state, speed lockout with hysteresis, reverse-exit',
      '## hold timer, early RVC priority, degraded safety status, and runtime settings.',
      '',
      '## The surround view opened or closed.',
      'signal open_changed(value: bool)',
      '## Operational HMI mode changed (SignalEnums.HmiMode).',
      'signal mode_changed(mode: int)',
      '## Asks the shell to bring a view to the front, by feature id.',
      'signal view_requested(id: StringName)',
      hold && '## Remaining seconds in reverse-exit hold (0.0 when inactive).',
      hold && 'signal hold_changed(remaining_sec: float)',
      diag && '## Toggles the engineering diagnostics HUD.',
      diag && 'signal diagnostics_toggled(visible: bool)',
      '',
      b.closeAboveSpeed && '## Speed lockout threshold and hysteresis band (prevents flicker around threshold).',
      b.closeAboveSpeed && `const CLOSE_SPEED_KMH := ${num(b.closeSpeed)}`,
      b.closeAboveSpeed && `const REOPEN_SPEED_KMH := ${num(b.reopenSpeed)}`,
      hold && '## Seconds to hold the camera view open after shifting out of reverse at low speed.',
      hold && `const REVERSE_HOLD_SEC := ${num(b.reverseHoldSec)}`,
      (b.closeAboveSpeed || hold) && '',
      '## What the shared vehicle panel offers and what was picked on it.',
      'var panel := PanelState.new()',
      r.hasSettings && 'var settings: ViewSettings = ViewSettings.load_or_default()',
      'var mode: int = SignalEnums.HmiMode.STANDBY',
      'var degraded := false',
      'var degraded_reason := ""',
      hold && 'var reverse_hold_remaining := 0.0',
      diag && 'var diagnostics_visible := false',
      b.closeAboveSpeed && 'var _speed_locked := false',
      '',
      b.openOnReverse ? '## True while the surround view is on the display. It starts closed and opens in reverse gear.'
        : '## True while the surround view is on the display.',
      `var open := ${b.openOnReverse ? 'false' : 'true'}:`,
      '    set(value):',
      '        if open == value:',
      '            return',
      '        open = value',
      '        open_changed.emit(value)',
      '        _update_mode()',
      '',
      '',
      'func _ready() -> void:',
      (b.openOnReverse || b.closeAboveSpeed) && '    SignalHub.Vehicle.GearChanged.connect(_on_gear_changed)',
      b.closeAboveSpeed && '    SignalHub.Vehicle.SpeedChanged.connect(_on_speed_changed)',
      r.early && '    SignalHub.Camera.EarlyRvcChanged.connect(_on_early_rvc_changed)',
      '    SignalHub.SystemDegradedChanged.connect(_on_degraded_changed)',
      '    degraded = SignalHub.SystemDegraded',
      '    degraded_reason = SignalHub.DegradedReason',
      hold && '    set_process(false)',
      '    _update_mode()',
      hold && block(
        '',
        '',
        'func _process(delta: float) -> void:',
        '    if reverse_hold_remaining <= 0.0:',
        '        set_process(false)',
        '        return',
        '    reverse_hold_remaining = maxf(0.0, reverse_hold_remaining - delta)',
        '    hold_changed.emit(reverse_hold_remaining)',
        '    if reverse_hold_remaining <= 0.0:',
        '        set_process(false)',
        '        if not _reversing():',
        '            open = false',
        '        _update_mode()',
      ),
      '',
      '',
      '## False while the vehicle is speed-locked (with hysteresis) for manual open.',
      'func can_open() -> bool:',
      b.closeAboveSpeed ? '    return _reversing() or not _speed_locked' : '    return true',
      '',
      '',
      '## Opens the view, from a hard key or the standby button. Returns false when refused.',
      'func open_view() -> bool:',
      '    if not can_open():',
      '        return false',
      hold && '    _cancel_hold()',
      '    open = true',
      '    return true',
      '',
      '',
      'func close_view() -> void:',
      hold && '    _cancel_hold()',
      '    open = false',
      diag && block(
        '',
        '',
        'func toggle_diagnostics() -> void:',
        '    diagnostics_visible = not diagnostics_visible',
        '    diagnostics_toggled.emit(diagnostics_visible)',
      ),
      hold && block(
        '',
        '',
        'func _cancel_hold() -> void:',
        '    if reverse_hold_remaining > 0.0:',
        '        reverse_hold_remaining = 0.0',
        '        set_process(false)',
        '        hold_changed.emit(0.0)',
      ),
      '',
      '',
      'func _update_mode() -> void:',
      '    var next: int = SignalEnums.HmiMode.STANDBY',
      r.early && '    if SignalHub.Camera.EarlyRvc:',
      r.early && '        next = SignalEnums.HmiMode.EARLY_RVC',
      r.early ? '    elif open:' : '    if open:',
      '        if degraded:',
      '            next = SignalEnums.HmiMode.DEGRADED',
      hold && '        elif reverse_hold_remaining > 0.0:',
      hold && '            next = SignalEnums.HmiMode.REVERSE_HOLD',
      '        else:',
      '            next = SignalEnums.HmiMode.OPEN',
      '    if next != mode:',
      '        mode = next',
      '        mode_changed.emit(mode)',
      r.early && block(
        '',
        '',
        'func _on_early_rvc_changed(_value: bool) -> void:',
        '    _update_mode()',
      ),
      '',
      '',
      'func _on_degraded_changed(is_degraded: bool, reason: String) -> void:',
      '    var prev_mode := mode',
      '    var reason_changed := degraded_reason != reason',
      '    degraded = is_degraded',
      '    degraded_reason = reason',
      '    _update_mode()',
      '    if reason_changed and mode == prev_mode:',
      '        mode_changed.emit(mode)',
      rule && block(
        '',
        '',
        'func _reversing() -> bool:',
        '    return SignalHub.Vehicle.Gear == SignalEnums.Gear.REVERSE',
        '',
        '',
        b.openOnReverse ? '## Reverse gear opens the view' + (r.on('view_2d') ? ' on the rear camera.' : '.') : '## Leaving reverse above the closing speed closes the view.',
        'func _on_gear_changed(value: SignalEnums.Gear) -> void:',
        b.openOnReverse && block(
          '    if value == SignalEnums.Gear.REVERSE:',
          hold && '        _cancel_hold()',
          '        open = true',
          r.on('view_2d') && '        panel.camera = SignalEnums.Cam.REAR',
          r.on('view_2d') && '        view_requested.emit(&"view_2d")',
        ),
        b.openOnReverse && hold && block(
          `    elif open and ${b.closeAboveSpeed ? 'not _speed_locked and ' : ''}value != SignalEnums.Gear.PARK:`,
          '        reverse_hold_remaining = REVERSE_HOLD_SEC',
          '        set_process(true)',
          '        hold_changed.emit(reverse_hold_remaining)',
          '        _update_mode()',
        ),
        b.closeAboveSpeed && block(
          (b.openOnReverse ? '    elif _speed_locked:' : '    if value != SignalEnums.Gear.REVERSE and _speed_locked:'),
          hold && '        _cancel_hold()',
          '        open = false',
        ),
      ),
      b.closeAboveSpeed && block(
        '',
        '',
        '## Driving off closes the view with speed hysteresis. It stays open in reverse.',
        'func _on_speed_changed(value: float) -> void:',
        '    if value > CLOSE_SPEED_KMH:',
        '        _speed_locked = true',
        '    elif value <= REOPEN_SPEED_KMH:',
        '        _speed_locked = false',
        '    if _speed_locked and not _reversing():',
        hold && '        _cancel_hold()',
        '        open = false',
      ),
    ));
  }

  function panelState() {
    return gd(`
class_name PanelState
extends Resource
## What the shared vehicle panel offers around the car and what was picked on it.
##
## The view in front says which buttons it wants. The panel reports taps here.
## Neither knows the other: both only talk to this object on ViewState.

signal buttons_changed(value: Buttons)
signal camera_changed(value: int)
signal angle_changed(value: int)
## A view angle button was tapped. Sent every time, also for the angle already chosen.
signal angle_picked(value: int)

enum Buttons { NONE, CAMERAS, ANGLES }

## View angles around the car: 0 is the front, then clockwise in 45 degree steps.
const ANGLE_COUNT := 8

## Buttons the view in front asks for: one per camera, one per view angle, or none.
var buttons := Buttons.NONE:
    set(value):
        if buttons == value:
            return
        buttons = value
        buttons_changed.emit(value)

## Camera shown in the 2D view, in SignalEnums.Cam order.
var camera := 0:
    set(value):
        if camera == value:
            return
        camera = value
        camera_changed.emit(value)

## View angle the 3D view sits at, or -1 once it has been dragged away from it.
var angle := -1:
    set(value):
        if angle == value:
            return
        angle = value
        angle_changed.emit(value)


## Called by the panel when a view angle button is tapped.
func pick_angle(value: int) -> void:
    angle = value
    angle_picked.emit(value)
`);
  }

  function mockPlayer(r) {
    const h = r.has;
    const feed = h('camera.feed'); const gear = h('vehicle.gear'); const speed = h('vehicle.speed'); const early = h('camera.early_rvc');
    const hasVehicle = r.groups.some((g) => g.id === 'vehicle');
    return gd(block(
      'extends Node',
      '## Autoload "MockPlayer": drives SignalHub with a looping timeline' + (feed ? ' and' : ''),
      (feed ? '## rendered camera frames, so every feature scene runs on a desk.' : '## so every feature scene runs on a desk.'),
      '##',
      (gear && speed) && block(
        '## The loop is one short trip: ten seconds reversing out of a bay' + (early ? ', the first' : ','),
        early ? '## of them on the early rear camera, twenty seconds creeping forward, then' : '## twenty seconds creeping forward, then driving off, which closes the view.',
        early && '## driving off, which closes the view.',
        '##',
      ),
      '## Set MockPlayer.enabled = false once a real source writes to SignalHub.',
      '',
      'const LOOP_SECONDS := 36.0',
      (gear || speed) && 'const REVERSE_UNTIL := 10.0',
      (gear || speed) && 'const DRIVE_OFF_FROM := 30.0',
      early && 'const EARLY_RVC_UNTIL := 2.5',
      feed && block(
        '## One frame per camera, rendered from a parking scene with the camera model',
        `## the guideline overlay assumes: 1280 x 720, ${CAMERA.height} m high, pitched ${CAMERA.pitch} degrees down, ${CAMERA.fov} degrees wide.`,
        'const FEEDS := [',
        '    "res://common/mock/feeds/front.jpg",',
        '    "res://common/mock/feeds/rear.jpg",',
        '    "res://common/mock/feeds/left.jpg",',
        '    "res://common/mock/feeds/right.jpg",',
        ']',
      ),
      '',
      'var enabled := true:',
      '    set(value):',
      '        enabled = value',
      '        set_process(enabled)',
      '',
      'var _time := 0.0',
      '',
      '',
      'func _ready() -> void:',
      feed && '    for cam in SignalEnums.CAM_COUNT:',
      feed && '        if ResourceLoader.exists(FEEDS[cam]):',
      feed && '            SignalHub.Camera.SetFeed(cam, load(FEEDS[cam]) as Texture2D)',
      '    set_process(enabled)',
      '',
      '',
      'func _process(delta: float) -> void:',
      '    _time = fmod(_time + delta, LOOP_SECONDS)',
      hasVehicle && '    SignalHub.Vehicle.Touch()',
      (gear || speed) && '    var reversing := _time < REVERSE_UNTIL',
      early && '    SignalHub.Camera.EarlyRvc = _time < EARLY_RVC_UNTIL',
      gear && '    SignalHub.Vehicle.Gear = SignalEnums.Gear.REVERSE if reversing else SignalEnums.Gear.DRIVE',
      speed && block(
        '    if reversing:',
        '        SignalHub.Vehicle.Speed = 3.0',
        '    elif _time < DRIVE_OFF_FROM:',
        '        SignalHub.Vehicle.Speed = snappedf(6.0 + 5.0 * sin(_time * 0.8), 0.1)',
        '    else:',
        '        SignalHub.Vehicle.Speed = snappedf(6.0 + (_time - DRIVE_OFF_FROM) * 3.2, 0.1)',
      ),
      h('vehicle.steering_angle') && '    SignalHub.Vehicle.SteeringAngle = snappedf(260.0 * sin(_time * TAU / 8.0), 0.5)',
      h('vehicle.turn_indicator') && block(
        '    if _time >= 12.0 and _time < 15.0:',
        '        SignalHub.Vehicle.TurnIndicator = SignalEnums.TurnIndicator.LEFT',
        '    elif _time >= 22.0 and _time < 25.0:',
        '        SignalHub.Vehicle.TurnIndicator = SignalEnums.TurnIndicator.RIGHT',
        '    else:',
        '        SignalHub.Vehicle.TurnIndicator = SignalEnums.TurnIndicator.OFF',
      ),
      h('camera.fault') && '    SignalHub.Camera.SetFault(SignalEnums.Cam.LEFT, _time >= 17.5 and _time < 19.5)',
      feed && r.safety.frameWatchdog && block(
        '    var pipeline := get_node_or_null("/root/CameraPipeline")',
        '    if pipeline != null and pipeline.has_method(&"notify_frame"):',
        '        for cam in SignalEnums.CAM_COUNT:',
        '            if not SignalHub.Camera.GetFault(cam):',
        '                pipeline.call(&"notify_frame", cam)',
      ),
      h('body.door_open') && '    SignalHub.Body.SetDoorOpen(SignalEnums.Door.FRONT_LEFT, _time >= 27.0 and _time < 29.5)',
      h('sensor.ultrasonic_distance') && block(
        '    for index in SignalEnums.ULTRASONIC_DISTANCE_COUNT:',
        '        SignalHub.Sensor.SetUltrasonicDistance(index, snappedf(1.0 + 0.8 * sin(_time * 0.9 + index * 0.55), 0.05))',
      ),
      h('sensor.cross_traffic_distance') && block(
        '    # traffic sweeps in towards each side in turn: 21 m away down to 1 m',
        '    for side in SignalEnums.CROSS_TRAFFIC_DISTANCE_COUNT:',
        '        SignalHub.Sensor.SetCrossTrafficDistance(side, snappedf(maxf(1.0, 11.0 + 10.0 * sin(_time * TAU / 12.0 + side * 1.6)), 0.5))',
      ),
    ));
  }

  function androidCameraSource() {
    return gd(`
class_name AndroidCameraSource
extends Node
## Zero-copy camera frames on Android Automotive (EVS / HardwareBuffer).
##
## Binds one ExternalTexture per camera to SignalHub.Camera. An Android plugin
## that receives HardwareBuffer frames from the camera service passes each
## buffer id to push_buffer(). Off Android the class reports false from
## attach() and changes nothing, so the mock player keeps supplying frames.

@export var frame_size := Vector2(1280.0, 800.0)

var _textures: Array[Texture2D] = []


## Creates the textures and puts them on the hub. Call once, after the plugin is up.
func attach() -> bool:
    if not ClassDB.class_exists(&"ExternalTexture") or not ClassDB.can_instantiate(&"ExternalTexture"):
        return false
    if OS.get_name() != "Android":
        return false
    for cam in SignalEnums.CAM_COUNT:
        var texture: Texture2D = ClassDB.instantiate(&"ExternalTexture")
        texture.set(&"size", frame_size)
        _textures.append(texture)
        SignalHub.Camera.SetFeed(cam, texture)
    MockPlayer.enabled = false
    return true


## Shows the HardwareBuffer with this id on the camera's texture.
func push_buffer(cam: SignalEnums.Cam, external_buffer_id: int) -> void:
    if cam < _textures.size():
        _textures[cam].call(&"set_external_buffer_id", external_buffer_id)
        var pipeline := get_node_or_null("/root/CameraPipeline")
        if pipeline != null and pipeline.has_method(&"notify_frame"):
            pipeline.call(&"notify_frame", cam)


## OpenGL texture id for plugins that render through a SurfaceTexture instead.
func get_texture_id(cam: SignalEnums.Cam) -> int:
    if cam >= _textures.size():
        return 0
    return _textures[cam].call(&"get_external_texture_id")
`);
  }

  function cameraCalibrationJson(r) {
    const c = r.calibration;
    const payload = {
      schema: 'svs.calibration.v1',
      aspect: CAMERA.aspect,
      cameras: {
        front: { height_m: c.front.height, pitch_deg: c.front.pitch, fov_deg: c.front.fov, outset_m: c.front.outset, ahead_m: c.front.ahead || 0, k1: c.front.distortion || 0 },
        rear: { height_m: c.rear.height, pitch_deg: c.rear.pitch, fov_deg: c.rear.fov, outset_m: c.rear.outset, ahead_m: c.rear.ahead || 0, k1: c.rear.distortion || 0 },
        left: { height_m: c.left.height, pitch_deg: c.left.pitch, fov_deg: c.left.fov, outset_m: c.left.outset, ahead_m: c.left.ahead || 0.2, k1: c.left.distortion || 0 },
        right: { height_m: c.right.height, pitch_deg: c.right.pitch, fov_deg: c.right.fov, outset_m: c.right.outset, ahead_m: c.right.ahead || 0.2, k1: c.right.distortion || 0 },
      },
    };
    return JSON.stringify(payload, null, 2) + '\n';
  }

  function cameraCalibrationGd(r) {
    const c = r.calibration;
    const entry = (cam) => `{ "height_m": ${num(cam.height)}, "pitch_deg": ${num(cam.pitch)}, "fov_deg": ${num(cam.fov)}, "outset_m": ${num(cam.outset)}, "ahead_m": ${num(cam.ahead || 0)}, "k1": ${num(cam.distortion || 0)} }`;
    return gd(block(
      'class_name CameraCalibration',
      'extends RefCounted',
      '## Per-camera extrinsic and intrinsic calibration profile.',
      '##',
      '## Defaults are baked from the builder spec. On target hardware, drop a',
      '## calibrated JSON file at user://camera_calibration.json to override',
      '## mounting and lens distortion at boot without rebuilding the binary.',
      '',
      'const BUNDLED_PATH := "res://common/camera/calibration.json"',
      'const OVERRIDE_PATH := "user://camera_calibration.json"',
      `const ALLOW_OVERRIDE := ${c.runtimeOverride ? 'true' : 'false'}`,
      `const ASPECT := ${num(CAMERA.aspect, 4)}`,
      '',
      'static var _cache: Dictionary = {}',
      '',
      '',
      'static func defaults() -> Dictionary:',
      '    return {',
      `        "front": ${entry(c.front)},`,
      `        "rear": ${entry(c.rear)},`,
      `        "left": ${entry(c.left)},`,
      `        "right": ${entry(c.right)},`,
      '    }',
      '',
      '',
      'static func get_camera(cam: int) -> Dictionary:',
      '    if _cache.is_empty():',
      '        reload()',
      '    const KEYS := ["front", "rear", "left", "right"]',
      '    var key: String = KEYS[clampi(cam, 0, 3)]',
      '    return _cache.get(key, defaults()[key])',
      '',
      '',
      'static func reload() -> void:',
      '    _cache = defaults()',
      '    _merge_file(BUNDLED_PATH)',
      '    if ALLOW_OVERRIDE:',
      '        _merge_file(OVERRIDE_PATH)',
      '',
      '',
      'static func _merge_file(path: String) -> void:',
      '    if not FileAccess.file_exists(path):',
      '        return',
      '    var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(path))',
      '    if typeof(parsed) != TYPE_DICTIONARY:',
      '        return',
      '    var cams: Variant = (parsed as Dictionary).get("cameras", {})',
      '    if typeof(cams) != TYPE_DICTIONARY:',
      '        return',
      '    for key: String in ["front", "rear", "left", "right"]:',
      '        if (cams as Dictionary).has(key) and typeof((cams as Dictionary)[key]) == TYPE_DICTIONARY:',
      '            _cache[key].merge((cams as Dictionary)[key], true)',
    ));
  }

  function cameraPipeline(r) {
    const sf = r.safety;
    const hb = r.hwbuffer;
    const pipe = r.bridge.cameraPipeline;
    return gd(block(
      'extends Node',
      '## Autoload "CameraPipeline": unified HardwareBuffer camera pipeline & frame-freeze watchdog.',
      '##',
      '## Priority order:',
      '## 1. Native C++ GDExtension HardwareBufferCameraServer (AHardwareBuffer* / DMA-BUF / CPU frames pushed by any C++ class).',
      '## 2. AndroidCameraSource (ExternalTexture plugin fallback).',
      '## 3. MockPlayer (desk simulation until first real HardwareBuffer frame lands).',
      '',
      'signal backend_changed(backend_name: String)',
      '',
      `const PREFERRED_PIPELINE := "${pipe}"`,
      `const FRAME_WATCHDOG_ENABLED := ${sf.frameWatchdog ? 'true' : 'false'}`,
      `const FRAME_TIMEOUT_MS := ${sf.frameTimeoutMs}`,
      `const DEFAULT_FRAME_SIZE := Vector2i(${hb.frameWidth}, ${hb.frameHeight})`,
      `const AUTO_DISABLE_MOCK := ${hb.autoDisableMock ? 'true' : 'false'}`,
      '',
      'var active_backend := "mock"',
      'var _hwbuffer_server: Node',
      'var _android: AndroidCameraSource',
      'var _last_frame_ms: Array[int] = [0, 0, 0, 0]',
      'var _frame_counts: Array[int] = [0, 0, 0, 0]',
      'var _fps: Array[float] = [0.0, 0.0, 0.0, 0.0]',
      'var _fps_accum := 0.0',
      'var _watchdog_tripped: Array[bool] = [false, false, false, false]',
      'var _real_frame_received := false',
      '',
      '',
      'func _ready() -> void:',
      '    var now := Time.get_ticks_msec()',
      '    for i in SignalEnums.CAM_COUNT:',
      '        _last_frame_ms[i] = now',
      '    _select_backend()',
      '',
      '',
      'func _select_backend() -> void:',
      '    if PREFERRED_PIPELINE != "mock_only" and ClassDB.class_exists(&"HardwareBufferCameraServer") and ClassDB.can_instantiate(&"HardwareBufferCameraServer"):',
      '        _hwbuffer_server = ClassDB.instantiate(&"HardwareBufferCameraServer")',
      '        add_child(_hwbuffer_server)',
      '        _hwbuffer_server.call(&"configure", DEFAULT_FRAME_SIZE.x, DEFAULT_FRAME_SIZE.y)',
      '        if _hwbuffer_server.has_signal(&"frame_presented"):',
      '            _hwbuffer_server.connect(&"frame_presented", _on_hwbuffer_frame)',
      '        if _hwbuffer_server.has_signal(&"camera_fault_changed"):',
      '            _hwbuffer_server.connect(&"camera_fault_changed", _on_hwbuffer_fault)',
      '        if _hwbuffer_server.call(&"attach_to_hub"):',
      '            active_backend = "cpp_hwbuffer"',
      '            backend_changed.emit(active_backend)',
      '            return',
      '    if PREFERRED_PIPELINE != "mock_only" and (PREFERRED_PIPELINE == "android_evs" or OS.get_name() == "Android"):',
      '        _android = AndroidCameraSource.new()',
      '        add_child(_android)',
      '        if _android.attach():',
      '            active_backend = "android_evs"',
      '            backend_changed.emit(active_backend)',
      '            return',
      '    active_backend = "mock"',
      '    backend_changed.emit(active_backend)',
      '',
      '',
      'func _on_hwbuffer_frame(cam: int, texture: Texture2D) -> void:',
      '    if not _real_frame_received and AUTO_DISABLE_MOCK:',
      '        _real_frame_received = true',
      '        MockPlayer.enabled = false',
      '    if texture != null:',
      '        SignalHub.Camera.SetFeed(cam, texture)',
      '    notify_frame(cam)',
      '',
      '',
      'func _on_hwbuffer_fault(cam: int, faulted: bool, reason: String) -> void:',
      '    SignalHub.Camera.SetFault(cam, faulted)',
      '    if faulted:',
      '        SignalHub.RecordFault("HWBUF_FAULT_%d" % cam, reason if not reason.is_empty() else "HardwareBuffer camera fault")',
      '',
      '',
      '## Called by any camera backend (C++ HardwareBuffer, EVS, V4L2, MockPlayer) whenever a fresh frame lands.',
      'func notify_frame(cam: int) -> void:',
      '    if cam < 0 or cam >= SignalEnums.CAM_COUNT:',
      '        return',
      '    _last_frame_ms[cam] = Time.get_ticks_msec()',
      '    _frame_counts[cam] += 1',
      '    if _watchdog_tripped[cam]:',
      '        _watchdog_tripped[cam] = false',
      '        SignalHub.Camera.SetFault(cam, false)',
      '',
      '',
      'func get_camera_fps(cam: int) -> float:',
      '    if cam < 0 or cam >= _fps.size():',
      '        return 0.0',
      '    return _fps[cam]',
      '',
      '',
      'func _process(delta: float) -> void:',
      '    _fps_accum += delta',
      '    if _fps_accum >= 1.0:',
      '        for cam in SignalEnums.CAM_COUNT:',
      '            _fps[cam] = float(_frame_counts[cam]) / _fps_accum',
      '            _frame_counts[cam] = 0',
      '        _fps_accum = 0.0',
      '    if not FRAME_WATCHDOG_ENABLED or active_backend == "mock":',
      '        return',
      '    var now := Time.get_ticks_msec()',
      '    for cam in SignalEnums.CAM_COUNT:',
      '        if now - _last_frame_ms[cam] > FRAME_TIMEOUT_MS and not SignalHub.Camera.GetFault(cam):',
      '            _watchdog_tripped[cam] = true',
      '            SignalHub.Camera.SetFault(cam, true)',
      '            SignalHub.RecordFault("CAM_FREEZE_%d" % cam, "Frame stream timeout (>%d ms)" % FRAME_TIMEOUT_MS)',
    ));
  }

  /* ------------------------------------------------------------------ native C++ HardwareBuffer API */

  function hwbufferApiHeader(r) {
    const hb = r.hwbuffer;
    return `#pragma once
/**
 * svs_camera_buffer_api.h — Public C++17 & C ABI HardwareBuffer Video Feed API
 * Generated by SVS HMI Studio ${VERSION} for ${r.name}
 *
 * ANY external C++ class (Android Automotive EVS, Camera2 NDK AImageReader,
 * Linux V4L2 / GStreamer DMA-BUF, QNX Screen, or custom C++ Camera HAL) can
 * #include this header and push zero-copy HardwareBuffers directly into Godot's
 * Surround View HMI from any background capture thread.
 *
 * Default stream profile: ${hb.frameWidth}x${hb.frameHeight} ${hb.pixelFormat} @ ${hb.targetFps} FPS (${hb.backend})
 */

#include <cstddef>
#include <cstdint>
#include <string>
#include <vector>

#if defined(_WIN32)
  #if defined(SVS_HWBUFFER_EXPORTS)
    #define SVS_API __declspec(dllexport)
  #else
    #define SVS_API __declspec(dllimport)
  #endif
#else
  #define SVS_API __attribute__((visibility("default")))
#endif

namespace svs {

enum class CameraId : int32_t {
    Front = 0,
    Rear  = 1,
    Left  = 2,
    Right = 3,
    Count = 4
};

enum class BufferKind : int32_t {
    None                  = 0,
    AndroidHardwareBuffer = 1, // Zero-copy Android AHardwareBuffer* (EVS / Camera2 NDK)
    LinuxDmaBuf           = 2, // Zero-copy Linux DMA-BUF file descriptor (V4L2 / GStreamer)
    CpuPixels             = 3  // Mapped CPU frame fallback (RGBA8 / RGB8 / NV12 / YUYV)
};

enum class PixelFormat : int32_t {
    RGBA8888 = 0,
    RGBX8888 = 1,
    NV12     = 2,
    YUYV     = 3,
    RGB888   = 4
};

struct FrameDescriptor {
    CameraId cam = CameraId::Front;
    BufferKind kind = BufferKind::None;
    PixelFormat format = PixelFormat::${hb.pixelFormat};
    uint32_t width = ${hb.frameWidth};
    uint32_t height = ${hb.frameHeight};
    uint32_t stride = 0;
    uint64_t timestamp_ns = 0;
    uint64_t sequence = 0;
    void* ahwb_handle = nullptr; // Android AHardwareBuffer* (owned ref while in slot)
    int dmabuf_fd = -1;          // Dup'd Linux DMA-BUF fd (owned while in slot)
    uint32_t drm_fourcc = 0;     // e.g. DRM_FORMAT_NV12 / DRM_FORMAT_ABGR8888
    std::vector<uint8_t> cpu_bytes;
};

struct CameraStats {
    uint64_t frames_pushed = 0;
    uint64_t frames_consumed = 0;
    uint64_t frames_dropped = 0;
    uint64_t last_timestamp_ns = 0;
    uint32_t width = 0;
    uint32_t height = 0;
    BufferKind active_kind = BufferKind::None;
    bool faulted = false;
    std::string fault_reason;
};

/**
 * Thread-safe singleton hub callable by ANY C++ class on ANY thread.
 * Uses latest-frame overwrite semantics (drop-old) so real-time camera capture
 * threads never block on Godot's render loop and display latency stays minimal.
 */
class SVS_API CameraBufferHub {
public:
    static CameraBufferHub& instance();

    /**
     * Zero-copy Android AHardwareBuffer* ingestion (EVS / Camera2 NDK / MediaCodec).
     * Acquires a reference via AHardwareBuffer_acquire() on Android and releases
     * any superseded buffer automatically. Safe to call from any C++ thread.
     */
    bool push_hardware_buffer(
        CameraId cam,
        void* ahardware_buffer,
        uint32_t width,
        uint32_t height,
        PixelFormat format = PixelFormat::${hb.pixelFormat},
        uint64_t timestamp_ns = 0
    );

    /**
     * Zero-copy Linux DMA-BUF file descriptor ingestion (V4L2 / GStreamer / Wayland).
     * Duplicates dmabuf_fd internally so the caller can immediately recycle its fd.
     */
    bool push_dmabuf(
        CameraId cam,
        int dmabuf_fd,
        uint32_t width,
        uint32_t height,
        uint32_t stride,
        uint32_t drm_fourcc,
        PixelFormat format = PixelFormat::${hb.pixelFormat},
        uint64_t timestamp_ns = 0
    );

    /**
     * Mapped CPU pixel buffer ingestion (desktop bench, OpenCV, FFmpeg, or fallback).
     * Reuses slot memory capacity to avoid steady-state heap allocations.
     */
    bool push_cpu_frame(
        CameraId cam,
        const uint8_t* data,
        size_t size_bytes,
        uint32_t width,
        uint32_t height,
        uint32_t stride,
        PixelFormat format = PixelFormat::RGBA8888,
        uint64_t timestamp_ns = 0
    );

    /** Reports or clears a hardware camera fault from any C++ thread. */
    void set_camera_fault(CameraId cam, bool faulted, const char* reason = "");

    /** Consumes the latest pending frame for Godot's render thread. Returns false if unchanged. */
    bool consume_latest(CameraId cam, FrameDescriptor& out_frame);

    /** Consumes fault state change if dirty. */
    bool consume_fault_update(CameraId cam, bool& out_faulted, std::string& out_reason);

    /** Releases native buffer ownership (AHardwareBuffer_release / close(dmabuf_fd)). */
    void release_frame(FrameDescriptor& frame);

    /** Registers/queries Godot's OpenGL ExternalTexture id for EGL/SurfaceTexture producers. */
    void set_gl_texture_id(CameraId cam, uint32_t gl_tex_id);
    uint32_t get_gl_texture_id(CameraId cam) const;

    CameraStats get_stats(CameraId cam) const;
    void reset();

private:
    CameraBufferHub();
    ~CameraBufferHub();
    CameraBufferHub(const CameraBufferHub&) = delete;
    CameraBufferHub& operator=(const CameraBufferHub&) = delete;

    struct Impl;
    Impl* _impl;
};

} // namespace svs
${hb.exportCAbi ? `
#ifdef __cplusplus
extern "C" {
#endif

/** Plain C ABI exports for JNI, dlopen(), C HAL daemons, or Rust/C callers. */
SVS_API int svs_push_ahardware_buffer(
    int32_t cam_id,
    void* ahardware_buffer,
    uint32_t width,
    uint32_t height,
    int32_t pixel_format,
    uint64_t timestamp_ns
);

SVS_API int svs_push_dmabuf(
    int32_t cam_id,
    int dmabuf_fd,
    uint32_t width,
    uint32_t height,
    uint32_t stride,
    uint32_t drm_fourcc,
    int32_t pixel_format,
    uint64_t timestamp_ns
);

SVS_API int svs_push_cpu_frame(
    int32_t cam_id,
    const uint8_t* data,
    size_t size_bytes,
    uint32_t width,
    uint32_t height,
    uint32_t stride,
    int32_t pixel_format,
    uint64_t timestamp_ns
);

SVS_API void svs_set_camera_fault(int32_t cam_id, int faulted, const char* reason);
SVS_API uint32_t svs_get_gl_texture_id(int32_t cam_id);

#ifdef __cplusplus
}
#endif
` : ''}
`;
  }

  function hwbufferHubCpp(r) {
    const hb = r.hwbuffer;
    return `#include "svs_camera_buffer_api.h"

#include <array>
#include <atomic>
#include <cstring>
#include <mutex>

#if defined(__ANDROID__)
  #include <android/hardware_buffer.h>
#endif

#if !defined(_WIN32)
  #include <unistd.h>
#endif

namespace svs {

namespace {

constexpr size_t kCamCount = static_cast<size_t>(CameraId::Count);

inline bool valid_cam(CameraId cam) {
    const int32_t idx = static_cast<int32_t>(cam);
    return idx >= 0 && idx < static_cast<int32_t>(CameraId::Count);
}

inline void release_native_handle(FrameDescriptor& frame) {
#if defined(__ANDROID__)
    if (frame.kind == BufferKind::AndroidHardwareBuffer && frame.ahwb_handle != nullptr) {
        AHardwareBuffer_release(reinterpret_cast<AHardwareBuffer*>(frame.ahwb_handle));
    }
#endif
    frame.ahwb_handle = nullptr;

#if !defined(_WIN32)
    if (frame.kind == BufferKind::LinuxDmaBuf && frame.dmabuf_fd >= 0) {
        ::close(frame.dmabuf_fd);
    }
#endif
    frame.dmabuf_fd = -1;
    frame.kind = BufferKind::None;
}

struct CameraSlot {
    mutable std::mutex mutex;
    FrameDescriptor pending;
    bool has_pending = false;
    uint64_t next_sequence = 1;
    CameraStats stats;
    bool fault_dirty = false;
    std::atomic<uint32_t> gl_tex_id{0};
};

} // namespace

struct CameraBufferHub::Impl {
    std::array<CameraSlot, kCamCount> slots;
};

CameraBufferHub& CameraBufferHub::instance() {
    static CameraBufferHub hub;
    return hub;
}

CameraBufferHub::CameraBufferHub() : _impl(new Impl()) {}

CameraBufferHub::~CameraBufferHub() {
    reset();
    delete _impl;
    _impl = nullptr;
}

bool CameraBufferHub::push_hardware_buffer(
    CameraId cam,
    void* ahardware_buffer,
    uint32_t width,
    uint32_t height,
    PixelFormat format,
    uint64_t timestamp_ns
) {
    if (!valid_cam(cam) || ahardware_buffer == nullptr || width == 0 || height == 0) {
        return false;
    }

#if defined(__ANDROID__)
    AHardwareBuffer_acquire(reinterpret_cast<AHardwareBuffer*>(ahardware_buffer));
#endif

    CameraSlot& slot = _impl->slots[static_cast<size_t>(cam)];
    std::lock_guard<std::mutex> lock(slot.mutex);

    if (slot.has_pending) {
        release_native_handle(slot.pending);
        slot.stats.frames_dropped++;
    }

    slot.pending.cam = cam;
    slot.pending.kind = BufferKind::AndroidHardwareBuffer;
    slot.pending.format = format;
    slot.pending.width = width;
    slot.pending.height = height;
    slot.pending.stride = width;
    slot.pending.timestamp_ns = timestamp_ns;
    slot.pending.sequence = slot.next_sequence++;
    slot.pending.ahwb_handle = ahardware_buffer;
    slot.pending.dmabuf_fd = -1;
    slot.pending.drm_fourcc = 0;
    slot.has_pending = true;

    slot.stats.frames_pushed++;
    slot.stats.last_timestamp_ns = timestamp_ns;
    slot.stats.width = width;
    slot.stats.height = height;
    slot.stats.active_kind = BufferKind::AndroidHardwareBuffer;
    return true;
}

bool CameraBufferHub::push_dmabuf(
    CameraId cam,
    int dmabuf_fd,
    uint32_t width,
    uint32_t height,
    uint32_t stride,
    uint32_t drm_fourcc,
    PixelFormat format,
    uint64_t timestamp_ns
) {
    if (!valid_cam(cam) || dmabuf_fd < 0 || width == 0 || height == 0) {
        return false;
    }

    int owned_fd = dmabuf_fd;
#if !defined(_WIN32)
    owned_fd = ::dup(dmabuf_fd);
    if (owned_fd < 0) {
        return false;
    }
#endif

    CameraSlot& slot = _impl->slots[static_cast<size_t>(cam)];
    std::lock_guard<std::mutex> lock(slot.mutex);

    if (slot.has_pending) {
        release_native_handle(slot.pending);
        slot.stats.frames_dropped++;
    }

    slot.pending.cam = cam;
    slot.pending.kind = BufferKind::LinuxDmaBuf;
    slot.pending.format = format;
    slot.pending.width = width;
    slot.pending.height = height;
    slot.pending.stride = stride > 0 ? stride : width;
    slot.pending.timestamp_ns = timestamp_ns;
    slot.pending.sequence = slot.next_sequence++;
    slot.pending.ahwb_handle = nullptr;
    slot.pending.dmabuf_fd = owned_fd;
    slot.pending.drm_fourcc = drm_fourcc;
    slot.has_pending = true;

    slot.stats.frames_pushed++;
    slot.stats.last_timestamp_ns = timestamp_ns;
    slot.stats.width = width;
    slot.stats.height = height;
    slot.stats.active_kind = BufferKind::LinuxDmaBuf;
    return true;
}

bool CameraBufferHub::push_cpu_frame(
    CameraId cam,
    const uint8_t* data,
    size_t size_bytes,
    uint32_t width,
    uint32_t height,
    uint32_t stride,
    PixelFormat format,
    uint64_t timestamp_ns
) {
    if (!valid_cam(cam) || data == nullptr || size_bytes == 0 || width == 0 || height == 0) {
        return false;
    }

    CameraSlot& slot = _impl->slots[static_cast<size_t>(cam)];
    std::lock_guard<std::mutex> lock(slot.mutex);

    if (slot.has_pending) {
        release_native_handle(slot.pending);
        slot.stats.frames_dropped++;
    }

    slot.pending.cam = cam;
    slot.pending.kind = BufferKind::CpuPixels;
    slot.pending.format = format;
    slot.pending.width = width;
    slot.pending.height = height;
    slot.pending.stride = stride > 0 ? stride : width;
    slot.pending.timestamp_ns = timestamp_ns;
    slot.pending.sequence = slot.next_sequence++;
    slot.pending.ahwb_handle = nullptr;
    slot.pending.dmabuf_fd = -1;
    slot.pending.drm_fourcc = 0;
    slot.pending.cpu_bytes.resize(size_bytes);
    std::memcpy(slot.pending.cpu_bytes.data(), data, size_bytes);
    slot.has_pending = true;

    slot.stats.frames_pushed++;
    slot.stats.last_timestamp_ns = timestamp_ns;
    slot.stats.width = width;
    slot.stats.height = height;
    slot.stats.active_kind = BufferKind::CpuPixels;
    return true;
}

void CameraBufferHub::set_camera_fault(CameraId cam, bool faulted, const char* reason) {
    if (!valid_cam(cam)) return;
    CameraSlot& slot = _impl->slots[static_cast<size_t>(cam)];
    std::lock_guard<std::mutex> lock(slot.mutex);
    const std::string next_reason = reason ? reason : "";
    if (slot.stats.faulted == faulted && slot.stats.fault_reason == next_reason) return;
    slot.stats.faulted = faulted;
    slot.stats.fault_reason = next_reason;
    slot.fault_dirty = true;
}

bool CameraBufferHub::consume_latest(CameraId cam, FrameDescriptor& out_frame) {
    if (!valid_cam(cam)) return false;
    CameraSlot& slot = _impl->slots[static_cast<size_t>(cam)];
    std::lock_guard<std::mutex> lock(slot.mutex);
    if (!slot.has_pending) return false;

    release_native_handle(out_frame);
    out_frame.cam = slot.pending.cam;
    out_frame.kind = slot.pending.kind;
    out_frame.format = slot.pending.format;
    out_frame.width = slot.pending.width;
    out_frame.height = slot.pending.height;
    out_frame.stride = slot.pending.stride;
    out_frame.timestamp_ns = slot.pending.timestamp_ns;
    out_frame.sequence = slot.pending.sequence;
    out_frame.ahwb_handle = slot.pending.ahwb_handle;
    out_frame.dmabuf_fd = slot.pending.dmabuf_fd;
    out_frame.drm_fourcc = slot.pending.drm_fourcc;
    if (slot.pending.kind == BufferKind::CpuPixels) {
        out_frame.cpu_bytes.swap(slot.pending.cpu_bytes);
    }

    slot.pending.ahwb_handle = nullptr;
    slot.pending.dmabuf_fd = -1;
    slot.pending.kind = BufferKind::None;
    slot.has_pending = false;
    slot.stats.frames_consumed++;
    return true;
}

bool CameraBufferHub::consume_fault_update(CameraId cam, bool& out_faulted, std::string& out_reason) {
    if (!valid_cam(cam)) return false;
    CameraSlot& slot = _impl->slots[static_cast<size_t>(cam)];
    std::lock_guard<std::mutex> lock(slot.mutex);
    if (!slot.fault_dirty) return false;
    out_faulted = slot.stats.faulted;
    out_reason = slot.stats.fault_reason;
    slot.fault_dirty = false;
    return true;
}

void CameraBufferHub::release_frame(FrameDescriptor& frame) {
    release_native_handle(frame);
}

void CameraBufferHub::set_gl_texture_id(CameraId cam, uint32_t gl_tex_id) {
    if (!valid_cam(cam)) return;
    _impl->slots[static_cast<size_t>(cam)].gl_tex_id.store(gl_tex_id, std::memory_order_release);
}

uint32_t CameraBufferHub::get_gl_texture_id(CameraId cam) const {
    if (!valid_cam(cam)) return 0;
    return _impl->slots[static_cast<size_t>(cam)].gl_tex_id.load(std::memory_order_acquire);
}

CameraStats CameraBufferHub::get_stats(CameraId cam) const {
    if (!valid_cam(cam)) return CameraStats{};
    const CameraSlot& slot = _impl->slots[static_cast<size_t>(cam)];
    std::lock_guard<std::mutex> lock(slot.mutex);
    return slot.stats;
}

void CameraBufferHub::reset() {
    for (auto& slot : _impl->slots) {
        std::lock_guard<std::mutex> lock(slot.mutex);
        release_native_handle(slot.pending);
        slot.pending.cpu_bytes.clear();
        slot.has_pending = false;
        slot.stats = CameraStats{};
        slot.fault_dirty = false;
        slot.gl_tex_id.store(0, std::memory_order_release);
    }
}

} // namespace svs
${hb.exportCAbi ? `
extern "C" {

int svs_push_ahardware_buffer(
    int32_t cam_id,
    void* ahardware_buffer,
    uint32_t width,
    uint32_t height,
    int32_t pixel_format,
    uint64_t timestamp_ns
) {
    return svs::CameraBufferHub::instance().push_hardware_buffer(
        static_cast<svs::CameraId>(cam_id),
        ahardware_buffer,
        width,
        height,
        static_cast<svs::PixelFormat>(pixel_format),
        timestamp_ns
    ) ? 1 : 0;
}

int svs_push_dmabuf(
    int32_t cam_id,
    int dmabuf_fd,
    uint32_t width,
    uint32_t height,
    uint32_t stride,
    uint32_t drm_fourcc,
    int32_t pixel_format,
    uint64_t timestamp_ns
) {
    return svs::CameraBufferHub::instance().push_dmabuf(
        static_cast<svs::CameraId>(cam_id),
        dmabuf_fd,
        width,
        height,
        stride,
        drm_fourcc,
        static_cast<svs::PixelFormat>(pixel_format),
        timestamp_ns
    ) ? 1 : 0;
}

int svs_push_cpu_frame(
    int32_t cam_id,
    const uint8_t* data,
    size_t size_bytes,
    uint32_t width,
    uint32_t height,
    uint32_t stride,
    int32_t pixel_format,
    uint64_t timestamp_ns
) {
    return svs::CameraBufferHub::instance().push_cpu_frame(
        static_cast<svs::CameraId>(cam_id),
        data,
        size_bytes,
        width,
        height,
        stride,
        static_cast<svs::PixelFormat>(pixel_format),
        timestamp_ns
    ) ? 1 : 0;
}

void svs_set_camera_fault(int32_t cam_id, int faulted, const char* reason) {
    svs::CameraBufferHub::instance().set_camera_fault(
        static_cast<svs::CameraId>(cam_id),
        faulted != 0,
        reason
    );
}

uint32_t svs_get_gl_texture_id(int32_t cam_id) {
    return svs::CameraBufferHub::instance().get_gl_texture_id(static_cast<svs::CameraId>(cam_id));
}

} // extern "C"
` : ''}
`;
  }

  function hwbufferServerHeader() {
    return `#pragma once

#include <array>
#include <godot_cpp/classes/external_texture.hpp>
#include <godot_cpp/classes/image.hpp>
#include <godot_cpp/classes/image_texture.hpp>
#include <godot_cpp/classes/node.hpp>
#include "svs_camera_buffer_api.h"

namespace godot {

/**
 * HardwareBufferCameraServer — Godot 4 GDExtension Node.
 *
 * Drains svs::CameraBufferHub on Godot's render thread each frame and binds
 * zero-copy ExternalTextures (Android AHardwareBuffer / Linux DMA-BUF EGLImage)
 * or reusable ImageTextures (CPU fallback) directly to SignalHub.Camera.
 */
class HardwareBufferCameraServer : public Node {
    GDCLASS(HardwareBufferCameraServer, Node)

public:
    HardwareBufferCameraServer() = default;
    ~HardwareBufferCameraServer() override;

    void configure(int width, int height);
    bool attach_to_hub();
    uint64_t get_frames_presented(int cam_index) const;
    uint64_t get_frames_dropped(int cam_index) const;

    void _process(double delta) override;

protected:
    static void _bind_methods();

private:
    static constexpr int kCamCount = 4;
    int _width = 1280;
    int _height = 800;
    bool _attached = false;

    std::array<Ref<ExternalTexture>, kCamCount> _ext_textures;
    std::array<Ref<ImageTexture>, kCamCount> _cpu_textures;
    std::array<svs::FrameDescriptor, kCamCount> _active_frames;

    void _present_frame(int cam_idx, svs::FrameDescriptor& next_frame);
};

} // namespace godot
`;
  }

  function hwbufferServerCpp(r) {
    const hb = r.hwbuffer;
    return `#include "hwbuffer_camera_server.h"

#include <godot_cpp/classes/os.hpp>
#include <godot_cpp/core/class_db.hpp>
#include <godot_cpp/variant/packed_byte_array.hpp>

namespace godot {

HardwareBufferCameraServer::~HardwareBufferCameraServer() {
    auto& hub = svs::CameraBufferHub::instance();
    for (int i = 0; i < kCamCount; ++i) {
        hub.release_frame(_active_frames[i]);
    }
}

void HardwareBufferCameraServer::_bind_methods() {
    ClassDB::bind_method(D_METHOD("configure", "width", "height"), &HardwareBufferCameraServer::configure);
    ClassDB::bind_method(D_METHOD("attach_to_hub"), &HardwareBufferCameraServer::attach_to_hub);
    ClassDB::bind_method(D_METHOD("get_frames_presented", "cam_index"), &HardwareBufferCameraServer::get_frames_presented);
    ClassDB::bind_method(D_METHOD("get_frames_dropped", "cam_index"), &HardwareBufferCameraServer::get_frames_dropped);

    ADD_SIGNAL(MethodInfo("frame_presented",
        PropertyInfo(Variant::INT, "cam"),
        PropertyInfo(Variant::OBJECT, "texture", PROPERTY_HINT_RESOURCE_TYPE, "Texture2D")));
    ADD_SIGNAL(MethodInfo("camera_fault_changed",
        PropertyInfo(Variant::INT, "cam"),
        PropertyInfo(Variant::BOOL, "faulted"),
        PropertyInfo(Variant::STRING, "reason")));
}

void HardwareBufferCameraServer::configure(int width, int height) {
    if (width > 0) _width = width;
    if (height > 0) _height = height;
}

bool HardwareBufferCameraServer::attach_to_hub() {
    if (_attached) return true;
    auto& hub = svs::CameraBufferHub::instance();

    for (int i = 0; i < kCamCount; ++i) {
        if (${hb.zeroCopyExternalTexture ? 'true' : 'false'}) {
            Ref<ExternalTexture> ext;
            ext.instantiate();
            ext->set_size(Vector2(static_cast<float>(_width), static_cast<float>(_height)));
            _ext_textures[i] = ext;
            hub.set_gl_texture_id(static_cast<svs::CameraId>(i), static_cast<uint32_t>(ext->get_external_texture_id()));
        }
    }

    _attached = true;
    set_process(true);
    return true;
}

void HardwareBufferCameraServer::_process(double /*delta*/) {
    if (!_attached) return;
    auto& hub = svs::CameraBufferHub::instance();

    for (int i = 0; i < kCamCount; ++i) {
        const auto cam = static_cast<svs::CameraId>(i);

        bool faulted = false;
        std::string reason;
        if (hub.consume_fault_update(cam, faulted, reason)) {
            emit_signal("camera_fault_changed", i, faulted, String::utf8(reason.c_str()));
        }

        svs::FrameDescriptor incoming;
        if (hub.consume_latest(cam, incoming)) {
            _present_frame(i, incoming);
        }
    }
}

void HardwareBufferCameraServer::_present_frame(int cam_idx, svs::FrameDescriptor& next_frame) {
    auto& hub = svs::CameraBufferHub::instance();

    if (next_frame.kind == svs::BufferKind::AndroidHardwareBuffer && _ext_textures[cam_idx].is_valid()) {
        auto& ext = _ext_textures[cam_idx];
        ext->set_size(Vector2(static_cast<float>(next_frame.width), static_cast<float>(next_frame.height)));
        ext->set_external_buffer_id(reinterpret_cast<uint64_t>(next_frame.ahwb_handle));

        // Release previously presented AHardwareBuffer only after GPU points to the new handle.
        hub.release_frame(_active_frames[cam_idx]);
        _active_frames[cam_idx] = std::move(next_frame);
        emit_signal("frame_presented", cam_idx, ext);
        return;
    }

    if (next_frame.kind == svs::BufferKind::LinuxDmaBuf && _ext_textures[cam_idx].is_valid()) {
        // On Linux IVI GLES3/EGL, external EGLImage/DMA-BUF producers bind onto
        // svs_get_gl_texture_id(cam_idx) or import dmabuf_fd via eglCreateImageKHR.
        auto& ext = _ext_textures[cam_idx];
        ext->set_size(Vector2(static_cast<float>(next_frame.width), static_cast<float>(next_frame.height)));
        hub.release_frame(_active_frames[cam_idx]);
        _active_frames[cam_idx] = std::move(next_frame);
        emit_signal("frame_presented", cam_idx, ext);
        return;
    }

    if (next_frame.kind == svs::BufferKind::CpuPixels && !next_frame.cpu_bytes.empty()) {
        const Image::Format fmt = next_frame.format == svs::PixelFormat::RGB888
            ? Image::FORMAT_RGB8
            : Image::FORMAT_RGBA8;
        PackedByteArray bytes;
        bytes.resize(static_cast<int64_t>(next_frame.cpu_bytes.size()));
        std::memcpy(bytes.ptrw(), next_frame.cpu_bytes.data(), next_frame.cpu_bytes.size());

        Ref<Image> img = Image::create_from_data(
            static_cast<int>(next_frame.width),
            static_cast<int>(next_frame.height),
            false,
            fmt,
            bytes
        );

        if (img.is_valid()) {
            if (_cpu_textures[cam_idx].is_null() ||
                _cpu_textures[cam_idx]->get_width() != static_cast<int>(next_frame.width) ||
                _cpu_textures[cam_idx]->get_height() != static_cast<int>(next_frame.height)) {
                _cpu_textures[cam_idx] = ImageTexture::create_from_image(img);
            } else {
                _cpu_textures[cam_idx]->update(img);
            }
            emit_signal("frame_presented", cam_idx, _cpu_textures[cam_idx]);
        }
    }
}

uint64_t HardwareBufferCameraServer::get_frames_presented(int cam_index) const {
    return svs::CameraBufferHub::instance().get_stats(static_cast<svs::CameraId>(cam_index)).frames_consumed;
}

uint64_t HardwareBufferCameraServer::get_frames_dropped(int cam_index) const {
    return svs::CameraBufferHub::instance().get_stats(static_cast<svs::CameraId>(cam_index)).frames_dropped;
}

} // namespace godot
`;
  }

  function hwbufferRegisterTypesCpp() {
    return `#include <gdextension_interface.h>
#include <godot_cpp/core/class_db.hpp>
#include <godot_cpp/core/defs.hpp>
#include <godot_cpp/godot.hpp>

#include "hwbuffer_camera_server.h"

using namespace godot;

void initialize_svs_hwbuffer_module(ModuleInitializationLevel p_level) {
    if (p_level != MODULE_INITIALIZATION_LEVEL_SCENE) return;
    ClassDB::register_class<HardwareBufferCameraServer>();
}

void uninitialize_svs_hwbuffer_module(ModuleInitializationLevel p_level) {
    if (p_level != MODULE_INITIALIZATION_LEVEL_SCENE) return;
    svs::CameraBufferHub::instance().reset();
}

extern "C" {

GDExtensionBool GDE_EXPORT svs_hwbuffer_library_init(
    GDExtensionInterfaceGetProcAddress p_get_proc_address,
    const GDExtensionClassLibraryPtr p_library,
    GDExtensionInitialization* r_initialization
) {
    GDExtensionBinding::InitObject init_obj(p_get_proc_address, p_library, r_initialization);
    init_obj.register_initializer(initialize_svs_hwbuffer_module);
    init_obj.register_terminator(uninitialize_svs_hwbuffer_module);
    init_obj.set_minimum_library_initialization_level(MODULE_INITIALIZATION_LEVEL_SCENE);
    return init_obj.init();
}

} // extern "C"
`;
  }

  function hwbufferSampleCallerCpp(r) {
    const hb = r.hwbuffer;
    return `/**
 * sample_cpp_caller.cpp — Example showing ANY external C++ class pushing real
 * HardwareBuffer / DMA-BUF / raw video frames into the Godot Surround View HMI.
 *
 * Compile & run standalone on desktop Linux/macOS/Windows:
 *   cmake -S native/hwbuffer_camera -B build_native && cmake --build build_native
 *   ./build_native/svs_cpp_caller_demo
 */

#include "svs_camera_buffer_api.h"

#include <atomic>
#include <chrono>
#include <cstdint>
#include <iostream>
#include <thread>
#include <vector>

class VehicleCameraHalConsumer {
public:
    // Called from Android EVS / Camera2 NDK AImageReader callback thread:
    void on_android_hardware_buffer(svs::CameraId cam, void* ahwb_ptr, uint32_t w, uint32_t h, uint64_t ts_ns) {
        svs::CameraBufferHub::instance().push_hardware_buffer(
            cam, ahwb_ptr, w, h, svs::PixelFormat::${hb.pixelFormat}, ts_ns
        );
    }

    // Called from Linux V4L2 / GStreamer DMA-BUF capture thread:
    void on_linux_dmabuf_frame(svs::CameraId cam, int dmabuf_fd, uint32_t w, uint32_t h, uint32_t stride, uint32_t fourcc, uint64_t ts_ns) {
        svs::CameraBufferHub::instance().push_dmabuf(
            cam, dmabuf_fd, w, h, stride, fourcc, svs::PixelFormat::${hb.pixelFormat}, ts_ns
        );
    }

    // Called from desktop V4L2/OpenCV/FFmpeg test harness:
    void on_cpu_rgba_frame(svs::CameraId cam, const std::vector<uint8_t>& rgba, uint32_t w, uint32_t h, uint64_t ts_ns) {
        svs::CameraBufferHub::instance().push_cpu_frame(
            cam, rgba.data(), rgba.size(), w, h, w * 4, svs::PixelFormat::RGBA8888, ts_ns
        );
    }

    void on_camera_error(svs::CameraId cam, const char* detail) {
        svs::CameraBufferHub::instance().set_camera_fault(cam, true, detail);
    }
};

int main() {
    auto& hub = svs::CameraBufferHub::instance();
    VehicleCameraHalConsumer hal;

    // 1. Push a simulated Android AHardwareBuffer* pointer from a background C++ thread.
    int dummy_ahwb_token = 42;
    std::thread producer([&]() {
        hal.on_android_hardware_buffer(svs::CameraId::Rear, &dummy_ahwb_token, ${hb.frameWidth}, ${hb.frameHeight}, 1000000ULL);

        // 2. Push a real RGBA CPU frame on Front camera.
        std::vector<uint8_t> rgba(16 * 16 * 4, 0x80);
        hal.on_cpu_rgba_frame(svs::CameraId::Front, rgba, 16, 16, 2000000ULL);
    });
    producer.join();

    // 3. Verify Godot render-thread consumption.
    svs::FrameDescriptor rear_frame;
    const bool got_rear = hub.consume_latest(svs::CameraId::Rear, rear_frame);
    svs::FrameDescriptor front_frame;
    const bool got_front = hub.consume_latest(svs::CameraId::Front, front_frame);

    const auto rear_stats = hub.get_stats(svs::CameraId::Rear);
    std::cout << "Rear consumed=" << got_rear
              << " size=" << rear_frame.width << "x" << rear_frame.height
              << " pushed=" << rear_stats.frames_pushed
              << " Front consumed=" << got_front
              << " bytes=" << front_frame.cpu_bytes.size() << std::endl;

    hub.release_frame(rear_frame);
    hub.release_frame(front_frame);
    return (got_rear && got_front && rear_frame.width == ${hb.frameWidth}) ? 0 : 1;
}
`;
  }

  function hwbufferCMake(r) {
    return `cmake_minimum_required(VERSION 3.16)
project(${r.assembly}_hwbuffer LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_POSITION_INDEPENDENT_CODE ON)

# 1. Standalone C++17 HardwareBuffer Core Library (zero Godot dependency).
#    Link ANY C++ vehicle HAL, EVS daemon, or V4L2 service against svs_hwbuffer_core.
add_library(svs_hwbuffer_core SHARED
    src/camera_buffer_hub.cpp
)
target_include_directories(svs_hwbuffer_core PUBLIC
    \${CMAKE_CURRENT_SOURCE_DIR}/include
)
target_compile_definitions(svs_hwbuffer_core PRIVATE SVS_HWBUFFER_EXPORTS)
if(MSVC)
    target_compile_options(svs_hwbuffer_core PRIVATE /W4)
else()
    target_compile_options(svs_hwbuffer_core PRIVATE -Wall -Wextra -Werror)
endif()

if(ANDROID)
    target_link_libraries(svs_hwbuffer_core PRIVATE android log)
endif()

# Standalone C++ caller verification executable
add_executable(svs_cpp_caller_demo examples/sample_cpp_caller.cpp)
target_link_libraries(svs_cpp_caller_demo PRIVATE svs_hwbuffer_core)
if(UNIX AND NOT ANDROID)
    find_package(Threads REQUIRED)
    target_link_libraries(svs_cpp_caller_demo PRIVATE Threads::Threads)
endif()

# 2. Optional Godot 4 GDExtension target (pass -DGODOT_CPP_DIR=/path/to/godot-cpp).
set(GODOT_CPP_DIR "" CACHE PATH "Path to godot-cpp checkout matching Godot ${GODOT_MIN}")
if(GODOT_CPP_DIR AND EXISTS "\${GODOT_CPP_DIR}/CMakeLists.txt")
    add_subdirectory("\${GODOT_CPP_DIR}" godot-cpp EXCLUDE_FROM_ALL)
    add_library(svs_hwbuffer_gdext SHARED
        src/hwbuffer_camera_server.cpp
        src/register_types.cpp
    )
    target_link_libraries(svs_hwbuffer_gdext PRIVATE svs_hwbuffer_core godot::cpp)
    set_target_properties(svs_hwbuffer_gdext PROPERTIES
        LIBRARY_OUTPUT_DIRECTORY "\${CMAKE_CURRENT_SOURCE_DIR}/bin"
        RUNTIME_OUTPUT_DIRECTORY "\${CMAKE_CURRENT_SOURCE_DIR}/bin"
    )
endif()
`;
  }

  function hwbufferGdExtension() {
    return `[configuration]

entry_symbol = "svs_hwbuffer_library_init"
compatibility_minimum = "${GODOT_MIN}"
reloadable = true

[libraries]

android.debug.arm64 = "res://native/hwbuffer_camera/bin/libsvs_hwbuffer_gdext.android.arm64.so"
android.release.arm64 = "res://native/hwbuffer_camera/bin/libsvs_hwbuffer_gdext.android.arm64.so"
linux.debug.x86_64 = "res://native/hwbuffer_camera/bin/libsvs_hwbuffer_gdext.so"
linux.release.x86_64 = "res://native/hwbuffer_camera/bin/libsvs_hwbuffer_gdext.so"
linux.debug.arm64 = "res://native/hwbuffer_camera/bin/libsvs_hwbuffer_gdext.arm64.so"
linux.release.arm64 = "res://native/hwbuffer_camera/bin/libsvs_hwbuffer_gdext.arm64.so"
windows.debug.x86_64 = "res://native/hwbuffer_camera/bin/svs_hwbuffer_gdext.dll"
windows.release.x86_64 = "res://native/hwbuffer_camera/bin/svs_hwbuffer_gdext.dll"
macos.debug = "res://native/hwbuffer_camera/bin/libsvs_hwbuffer_gdext.dylib"
macos.release = "res://native/hwbuffer_camera/bin/libsvs_hwbuffer_gdext.dylib"
`;
  }

  /* ------------------------------------------------------------------ common */

  function cameraView() {
    return gd(`
class_name CameraView
extends Control
## Draws one camera feed from SignalHub.Camera, filling the control, with an
## automotive high-contrast fault state and runtime brightness control.
##
## The feed is whatever Texture2D the source put on the hub: a rendered frame
## from the mock player on a desk, an ExternalTexture on Android, or a Linux
## V4L2/DMABuf texture. Put inside a rounded panel with clip_children.

const NAMES := ["Front", "Rear", "Left", "Right"]

## Camera shown by this view.
@export var cam: SignalEnums.Cam = SignalEnums.Cam.FRONT:
    set(value):
        cam = value
        queue_redraw()

## Flip the image left to right, as a mirror shows it.
@export var mirrored := false:
    set(value):
        mirrored = value
        queue_redraw()

## Which part of the frame stays in view when it is cropped: 0 keeps the left or top, 1 the right or bottom.
@export var focus := Vector2(0.5, 0.5):
    set(value):
        focus = value
        queue_redraw()


func _ready() -> void:
    SignalHub.Camera.FeedChanged.connect(_on_camera_changed)
    SignalHub.Camera.FaultChanged.connect(_on_camera_changed)
    ViewState.settings.changed.connect(queue_redraw)
    resized.connect(queue_redraw)


func _on_camera_changed(index: int, _value: Variant) -> void:
    if index == cam:
        queue_redraw()


func _draw() -> void:
    var area := Rect2(Vector2.ZERO, size)
    draw_rect(area, Color(0.05, 0.06, 0.075))
    var texture: Texture2D = SignalHub.Camera.GetFeed(cam)
    if SignalHub.Camera.GetFault(cam):
        _draw_fault_card("%s camera unavailable" % NAMES[cam], "Check surroundings directly", Color(0.95, 0.34, 0.32))
    elif texture == null:
        _draw_fault_card("%s camera: no video signal" % NAMES[cam], "Waiting for camera stream", Color(0.9, 0.68, 0.24))
    else:
        _draw_cover(texture, area)


func _draw_cover(texture: Texture2D, area: Rect2) -> void:
    var texture_size := texture.get_size()
    if texture_size.x <= 0.0 or texture_size.y <= 0.0:
        return
    var zoom := maxf(area.size.x / texture_size.x, area.size.y / texture_size.y)
    var source_size := area.size / zoom
    var source := Rect2((texture_size - source_size) * focus, source_size)
    if mirrored:
        draw_set_transform(Vector2(area.size.x, 0.0), 0.0, Vector2(-1.0, 1.0))
    var level: float = ViewState.settings.camera_brightness
    draw_texture_rect_region(texture, area, source, Color(level, level, level))
    draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)


func _draw_fault_card(title: String, subtitle: String, accent: Color) -> void:
    var font := get_theme_default_font()
    var title_size := maxi(13, mini(get_theme_default_font_size(), int(size.y * 0.14)))
    var sub_size := maxi(11, int(title_size * 0.72))
    var t_dim := font.get_string_size(title, HORIZONTAL_ALIGNMENT_LEFT, -1, title_size)
    if t_dim.x > size.x * 0.9:
        return
    var center := size * 0.5
    var tri_r := clampf(size.y * 0.07, 10.0, 22.0)
    if size.y >= 110.0:
        var top_y := center.y - title_size * 1.4
        var pts := PackedVector2Array([
            Vector2(center.x, top_y - tri_r),
            Vector2(center.x - tri_r * 1.05, top_y + tri_r * 0.8),
            Vector2(center.x + tri_r * 1.05, top_y + tri_r * 0.8),
        ])
        draw_colored_polygon(pts, Color(accent, 0.2))
        draw_polyline(PackedVector2Array([pts[0], pts[1], pts[2], pts[0]]), accent, 2.0, true)
    var t_origin := Vector2(center.x - t_dim.x * 0.5, center.y + font.get_ascent(title_size) * 0.35)
    draw_string(font, t_origin, title, HORIZONTAL_ALIGNMENT_LEFT, -1, title_size, Color(0.97, 0.95, 0.95))
    if size.y >= 110.0:
        var s_dim := font.get_string_size(subtitle, HORIZONTAL_ALIGNMENT_LEFT, -1, sub_size)
        if s_dim.x <= size.x * 0.9:
            var s_origin := Vector2(center.x - s_dim.x * 0.5, t_origin.y + sub_size * 1.45)
            draw_string(font, s_origin, subtitle, HORIZONTAL_ALIGNMENT_LEFT, -1, sub_size, Color(0.68, 0.73, 0.8))
`);
  }

  function guidelineOverlay(spec, r) {
    const stat = spec.view2d.staticGuidelines; const dyn = spec.view2d.dynamicGuidelines;
    const front = r.calibration.front;
    const labels = spec.view2d.distanceLabels !== false;
    return gd(block(
      'class_name GuidelineOverlay',
      'extends Control',
      '## Calibrated parking guidelines drawn over a camera view.',
      '##',
      '## Ground points are projected through the active camera calibration profile',
      '## (CameraCalibration) with safe depth clamping and optional distance labels.',
      '',
      '@export_group("Vehicle")',
      `@export var track_width_m := ${num(spec.vehicle.width)}`,
      `@export var wheelbase_m := ${num(spec.vehicle.wheelbase)}`,
      '@export var steering_ratio := 15.0',
      '@export_group("Camera")',
      `@export var camera_height_m := ${num(front.height)}`,
      `@export var camera_pitch_deg := ${num(front.pitch)}`,
      `@export var horizontal_fov_deg := ${num(front.fov)}`,
      '@export var active_cam: SignalEnums.Cam = SignalEnums.Cam.FRONT:',
      '    set(value):',
      '        active_cam = value',
      '        _sync_calibration()',
      '        queue_redraw()',
      '@export_group("Range")',
      '@export var near_m := 0.5',
      '@export var far_m := 3.0',
      '## Writes the distance beside each cross bar.',
      `@export var show_distance_labels := ${labels ? 'true' : 'false'}`,
      '',
      'const RED := Color(1.0, 0.33, 0.33)',
      'const AMBER := Color(1.0, 0.78, 0.28)',
      'const GREEN := Color(0.3, 0.86, 0.56)',
      `const PATH := ${col(THEMES.night.accent)}`,
      '',
      '',
      'func _ready() -> void:',
      '    mouse_filter = Control.MOUSE_FILTER_IGNORE',
      '    _sync_calibration()',
      '    resized.connect(queue_redraw)',
      '    ViewState.settings.changed.connect(queue_redraw)',
      dyn && '    SignalHub.Vehicle.SteeringAngleChanged.connect(_on_steering_changed)',
      '',
      '',
      'func _sync_calibration() -> void:',
      '    var cal := CameraCalibration.get_camera(active_cam)',
      '    camera_height_m = float(cal.get("height_m", camera_height_m))',
      '    camera_pitch_deg = float(cal.get("pitch_deg", camera_pitch_deg))',
      '    horizontal_fov_deg = float(cal.get("fov_deg", horizontal_fov_deg))',
      dyn && block(
        '',
        '',
        'func _on_steering_changed(_value: float) -> void:',
        '    queue_redraw()',
      ),
      '',
      '',
      '## Ground point in metres (x to the right, y ahead of the camera) to view pixels.',
      '## Guards against near-zero depth to prevent inverted projections under extreme pitch.',
      'func project(ground: Vector2) -> Vector2:',
      '    var pitch := deg_to_rad(camera_pitch_deg)',
      `    var cover := maxf(size.x, size.y * ${num(CAMERA.aspect, 4)})`,
      '    var focal := cover * 0.5 / tan(deg_to_rad(clampf(horizontal_fov_deg, 40.0, 175.0)) * 0.5)',
      '    var depth := maxf(0.05, ground.y * cos(pitch) + camera_height_m * sin(pitch))',
      '    var down := camera_height_m * cos(pitch) - ground.y * sin(pitch)',
      '    return Vector2(size.x * 0.5 + focal * ground.x / depth, size.y * 0.5 + focal * down / depth)',
      '',
      '',
      'func _draw() -> void:',
      '    var settings: ViewSettings = ViewState.settings',
      stat && '    if settings.static_guidelines:',
      stat && '        _draw_static()',
      dyn && '    if settings.dynamic_guidelines:',
      dyn && '        _draw_dynamic()',
      (!stat && !dyn) && '    pass',
      '',
      '',
      'func _stroke(from: Vector2, to: Vector2, color: Color, width: float) -> void:',
      '    draw_line(from, to, color, width, true)',
      '    draw_circle(from, width * 0.5, color)',
      '    draw_circle(to, width * 0.5, color)',
      stat && block(
        '',
        '',
        '## Vehicle width as two rails, banded by distance, with a labelled bar at each metre.',
        'func _draw_static() -> void:',
        '    var half := track_width_m * 0.5',
        '    var width := maxf(3.0, size.y * 0.009)',
        '    var font := get_theme_default_font()',
        '    var font_size := maxi(12, int(size.y * 0.034))',
        '    var bands := [[near_m, 1.0, RED], [1.0, 2.0, AMBER], [2.0, far_m, GREEN]]',
        '    for band: Array in bands:',
        '        for side: float in [-1.0, 1.0]:',
        '            _stroke(project(Vector2(side * half, band[0])), project(Vector2(side * half, band[1])), band[2], width)',
        '        var left := project(Vector2(-half, band[1]))',
        '        var right := project(Vector2(half, band[1]))',
        '        draw_dashed_line(left, right, Color(1.0, 1.0, 1.0, 0.85), width * 0.45, width * 1.8)',
        '        if show_distance_labels:',
        '            var label := "%d m" % int(band[1])',
        '            draw_string_outline(font, right + Vector2(width * 2.0, font_size * 0.35), label, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size, 4, Color(0.0, 0.0, 0.0, 0.55))',
        '            draw_string(font, right + Vector2(width * 2.0, font_size * 0.35), label, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size, Color.WHITE)',
      ),
      dyn && block(
        '',
        '',
        '## Predicted path of both vehicle edges for the current steering angle, fading with distance.',
        'func _draw_dynamic() -> void:',
        '    var wheel_angle := deg_to_rad(SignalHub.Vehicle.SteeringAngle / steering_ratio)',
        '    var half := track_width_m * 0.5',
        '    var width := maxf(2.0, size.y * 0.007)',
        '    for side: float in [-1.0, 1.0]:',
        '        var previous := project(_path_point(wheel_angle, side * half, near_m))',
        '        for step in range(1, 25):',
        '            var point := project(_path_point(wheel_angle, side * half, near_m + (far_m - near_m) * step / 24.0))',
        '            draw_line(previous, point, Color(PATH, lerpf(1.0, 0.2, step / 24.0)), width, true)',
        '            previous = point',
        '',
        '',
        'func _path_point(wheel_angle: float, offset: float, travelled: float) -> Vector2:',
        '    if absf(wheel_angle) < 0.004:',
        '        return Vector2(offset, travelled)',
        '    var radius := wheelbase_m / tan(wheel_angle)',
        '    var swept := travelled / radius',
        '    return Vector2(-radius + (radius + offset) * cos(swept), (radius + offset) * sin(swept))',
      ),
    ));
  }

  function carTopView(spec, r) {
    const h = r.has; const p = r.palette;
    const steer = h('vehicle.steering_angle'); const gear = h('vehicle.gear'); const fault = h('camera.fault');
    const doors = h('body.door_open'); const sonic = h('sensor.ultrasonic_distance'); const traffic = h('sensor.cross_traffic_distance');
    const arcs = sonic || traffic; const path = spec.view2d.topViewGuidelines && steer;
    return gd(block(
      'class_name CarTopView',
      'extends Control',
      '## The car seen from above, to scale in metres' + (arcs ? ', with sensor arcs on all four' : '.'),
      arcs && ('## sides' + (path ? ', the field of view of the selected camera and the predicted path.' : ' and the field of view of the selected camera.')),
      fault && '## The side of a camera with a fault stays blank.',
      '',
      path && 'enum Path { NONE, AHEAD, BEHIND, BY_GEAR }',
      path && '',
      `const ACCENT := ${col(p.accent)}`,
      `const TRACK := ${col(p.line)}`,
      path && `const PATH_COLOR := ${col(THEMES.night.accent)}`,
      '## Metres from the body to the ring the view angle buttons sit on.',
      'const RING_M := 1.72',
      arcs && block(
        '## Band colours, nearest first: red, amber, then green while far.',
        'const LEVELS: Array[Color] = [Color(1.0, 0.33, 0.33), Color(1.0, 0.76, 0.26), Color(0.3, 0.86, 0.56), Color(0.3, 0.86, 0.56)]',
        '## Metres from the body to the middle of each band, nearest first.',
        'const BAND_DISTANCES: Array[float] = [0.4, 0.68, 0.96, 1.24]',
        'const BAND_WIDTH_M := 0.17',
        '## Half the angle the bands span on each side, in radians.',
        'const ARC_HALF_ANGLE := 0.96',
        'const GLOW_WIDTHS: Array[float] = [3.0, 1.9, 1.0]',
        'const GLOW_ALPHAS: Array[float] = [0.1, 0.2, 1.0]',
      ),
      sonic && '## A parking sensor lights the first band whose limit its obstacle is inside, in metres.',
      sonic && 'const PARKING_LIMITS_M: Array[float] = [0.55, 0.85, 1.15, 1.5]',
      traffic && '## Crossing traffic lights the first band whose limit it is inside, in metres.',
      traffic && 'const TRAFFIC_LIMITS_M: Array[float] = [3.0, 6.0, 10.0, 15.0]',
      '',
      '## Top-view artwork of the car, nose up (transparent PNG or SVG).',
      '@export var car_texture: Texture2D',
      '## Optional stitched 2D Bird-Eye View (BEV) surround camera feed behind the vehicle.',
      '@export var bev_texture: Texture2D',
      `@export var car_length_m := ${num(spec.vehicle.length)}`,
      `@export var car_width_m := ${num(spec.vehicle.width)}`,
      path && `@export var wheelbase_m := ${num(spec.vehicle.wheelbase)}`,
      path && '@export var steering_ratio := 15.0',
      '## Metres of ground shown around the car on each side.',
      '@export var margin_m := 2.1',
      '## Camera whose field of view is highlighted (0 front, 1 rear, 2 left, 3 right), or -1 for none.',
      '@export var active_camera := -1:',
      '    set(value):',
      '        active_camera = value',
      '        queue_redraw()',
      path && block(
        '## Where the predicted path is drawn. It bends with the steering angle.',
        '@export var path := Path.NONE:',
        '    set(value):',
        '        path = value',
        '        queue_redraw()',
      ),
      '',
      '',
      'func _ready() -> void:',
      '    resized.connect(queue_redraw)',
      path && '    ViewState.settings.changed.connect(queue_redraw)',
      path && '    SignalHub.Vehicle.SteeringAngleChanged.connect(_redraw_on_value)',
      (path && gear) && '    SignalHub.Vehicle.GearChanged.connect(_redraw_on_value)',
      fault && '    SignalHub.Camera.FaultChanged.connect(_redraw_on_indexed)',
      doors && '    SignalHub.Body.DoorOpenChanged.connect(_redraw_on_indexed)',
      sonic && '    SignalHub.Sensor.UltrasonicDistanceChanged.connect(_redraw_on_indexed)',
      traffic && '    SignalHub.Sensor.CrossTrafficDistanceChanged.connect(_redraw_on_indexed)',
      path && block('', '', 'func _redraw_on_value(_value: Variant) -> void:', '    queue_redraw()'),
      (fault || doors || arcs) && block('', '', 'func _redraw_on_indexed(_index: int, _value: Variant) -> void:', '    queue_redraw()'),
      '',
      '',
      '## Pixels per metre that fit the car and its margin into this control.',
      'func scale_px() -> float:',
      '    return minf(size.x / (car_width_m + margin_m * 2.0), size.y / (car_length_m + margin_m * 2.0))',
      '',
      '',
      '## Car coordinates in metres (x to the right, y towards the rear) to pixels.',
      'func to_px(point_m: Vector2) -> Vector2:',
      '    return size * 0.5 + point_m * scale_px()',
      '',
      '',
      '## Where the button for one view angle sits, in pixels: 0 is ahead of the nose,',
      '## then clockwise in 45 degree steps. The sides sit beyond the arcs, the',
      '## corners in the gaps between them.',
      'func ring_point(index: int) -> Vector2:',
      '    var half := Vector2(car_width_m, car_length_m) * 0.5',
      '    var side := half + Vector2(RING_M, RING_M)',
      '    var corner := half + Vector2(0.75, 0.45)',
      '    var points: Array[Vector2] = [',
      '        Vector2(0.0, -side.y), Vector2(corner.x, -corner.y), Vector2(side.x, 0.0), Vector2(corner.x, corner.y),',
      '        Vector2(0.0, side.y), Vector2(-corner.x, corner.y), Vector2(-side.x, 0.0), Vector2(-corner.x, -corner.y),',
      '    ]',
      '    return to_px(points[index])',
      '',
      '',
      'func _draw() -> void:',
      '    var unit := scale_px()',
      '    var half := Vector2(car_width_m, car_length_m) * 0.5',
      '    if bev_texture != null:',
      '        var tex_size := bev_texture.get_size()',
      '        if tex_size.x > 0.0 and tex_size.y > 0.0:',
      '            var zoom := maxf(size.x / tex_size.x, size.y / tex_size.y)',
      '            var src_size := size / zoom',
      '            var src := Rect2((tex_size - src_size) * 0.5, src_size)',
      '            draw_texture_rect_region(bev_texture, Rect2(Vector2.ZERO, size), src)',
      `            draw_rect(Rect2(Vector2.ZERO, size), Color(0.04, 0.05, 0.07, ${spec.layout.appearance === 'day' ? '0.18' : '0.32'}))`,
      fault && '    _draw_fault_sectors(half)',
      fault ? '    if active_camera >= 0 and not SignalHub.Camera.GetFault(active_camera):' : '    if active_camera >= 0:',
      '        _draw_field_of_view(half)',
      arcs && '    _draw_arcs(half)',
      path && block(
        '    if path != Path.NONE and ViewState.settings.top_view_guidelines:',
        '        _draw_path(half)',
      ),
      '    if car_texture != null:',
      '        var tex_sz := car_texture.get_size()',
      '        var draw_h := half.y * 2.18 * unit',
      '        var draw_w := draw_h * (tex_sz.x / maxf(1.0, tex_sz.y)) if tex_sz.y > 0.0 else half.x * 2.2 * unit',
      '        var car_rect := Rect2(size * 0.5 - Vector2(draw_w, draw_h) * 0.5, Vector2(draw_w, draw_h))',
      '        draw_texture_rect(car_texture, Rect2(car_rect.position + Vector2(0.0, 5.0), car_rect.size), false, Color(0.0, 0.0, 0.0, 0.52))',
      '        draw_texture_rect(car_texture, car_rect, false)',
      doors && '    _draw_doors(half)',
      fault && block(
        '',
        '',
        '## Blacks out the stitched top-view ground sector for any camera reporting a fault.',
        'func _draw_fault_sectors(half: Vector2) -> void:',
        '    var fl := to_px(Vector2(-half.x, -half.y))',
        '    var fr := to_px(Vector2(half.x, -half.y))',
        '    var rr := to_px(Vector2(half.x, half.y))',
        '    var rl := to_px(Vector2(-half.x, half.y))',
        '    var tl := Vector2(0.0, 0.0)',
        '    var tr := Vector2(size.x, 0.0)',
        '    var br := Vector2(size.x, size.y)',
        '    var bl := Vector2(0.0, size.y)',
        '    var polys: Array[PackedVector2Array] = [',
        '        PackedVector2Array([tl, tr, fr, fl]),',
        '        PackedVector2Array([rl, rr, br, bl]),',
        '        PackedVector2Array([tl, fl, rl, bl]),',
        '        PackedVector2Array([fr, tr, br, rr]),',
        '    ]',
        '    var seams: Array = [',
        '        [fl, tl, fr, tr],',
        '        [rl, bl, rr, br],',
        '        [fl, tl, rl, bl],',
        '        [fr, tr, rr, br],',
        '    ]',
        '    var labels: Array[String] = ["FRONT FAULT", "REAR FAULT", "LEFT FAULT", "RIGHT FAULT"]',
        '    var label_pts: Array[Vector2] = [',
        '        Vector2(size.x * 0.5, fl.y * 0.64),',
        '        Vector2(size.x * 0.5, rr.y + (size.y - rr.y) * 0.36),',
        '        Vector2(fl.x * 0.48, size.y * 0.5 + 66.0),',
        '        Vector2(fr.x + (size.x - fr.x) * 0.52, size.y * 0.5 + 66.0),',
        '    ]',
        '    var font := get_theme_default_font()',
        '    var fsize := maxi(11, int(size.x * 0.023))',
        '    for side in 4:',
        '        if not SignalHub.Camera.GetFault(side):',
        '            continue',
        '        draw_colored_polygon(polys[side], Color(0.015, 0.018, 0.024, 0.97))',
        '        var s: Array = seams[side]',
        '        draw_line(s[0], s[1], Color(0.95, 0.28, 0.26, 0.90), 2.0, true)',
        '        draw_line(s[2], s[3], Color(0.95, 0.28, 0.26, 0.90), 2.0, true)',
        '        draw_line(s[0], s[2], Color(0.95, 0.28, 0.26, 0.72), 2.0, true)',
        '        var c := label_pts[side]',
        '        var tri_r := 8.5',
        '        var tri_y := c.y - fsize * 1.65',
        '        var tri := PackedVector2Array([Vector2(c.x, tri_y - tri_r), Vector2(c.x - tri_r * 1.12, tri_y + tri_r * 0.85), Vector2(c.x + tri_r * 1.12, tri_y + tri_r * 0.85)])',
        '        draw_colored_polygon(tri, Color(0.95, 0.28, 0.26, 0.24))',
        '        draw_polyline(PackedVector2Array([tri[0], tri[1], tri[2], tri[0]]), Color(0.98, 0.36, 0.34, 0.96), 1.8, true)',
        '        var txt := labels[side]',
        '        var dim := font.get_string_size(txt, HORIZONTAL_ALIGNMENT_LEFT, -1, fsize)',
        '        draw_string(font, Vector2(c.x - dim.x * 0.5, c.y + fsize * 0.35), txt, HORIZONTAL_ALIGNMENT_LEFT, -1, fsize, Color(0.98, 0.78, 0.76, 0.96))',
      ),
      '',
      '',
      '## A soft fan from the camera position, fading out with distance.',
      'func _draw_field_of_view(half: Vector2) -> void:',
      '    var origins: Array[Vector2] = [Vector2(0.0, -half.y), Vector2(0.0, half.y), Vector2(-half.x, -0.2), Vector2(half.x, -0.2)]',
      '    var facings: Array[float] = [-PI * 0.5, PI * 0.5, PI, 0.0]',
      '    var origin := origins[active_camera]',
      '    var facing := facings[active_camera]',
      '    var points := PackedVector2Array([to_px(origin)])',
      '    var colors := PackedColorArray([Color(ACCENT, 0.34)])',
      '    for step in 17:',
      '        var angle := facing - 1.0 + 2.0 * step / 16.0',
      '        points.append(to_px(origin + Vector2(cos(angle), sin(angle)) * margin_m))',
      '        colors.append(Color(ACCENT, 0.0))',
      '    draw_polygon(points, colors)',
      path && block(
        '',
        '',
        '## Predicted path of both vehicle edges for the current steering angle.',
        'func _draw_path(half: Vector2) -> void:',
        '    var behind := path == Path.BEHIND',
        gear && '    if path == Path.BY_GEAR:',
        gear && '        behind = SignalHub.Vehicle.Gear == SignalEnums.Gear.REVERSE',
        fault && '    if SignalHub.Camera.GetFault(1 if behind else 0):',
        fault && '        return',
        '    var wheel_angle := deg_to_rad(SignalHub.Vehicle.SteeringAngle / steering_ratio)',
        '    var direction := 1.0 if behind else -1.0',
        '    for side: float in [-1.0, 1.0]:',
        '        var points := PackedVector2Array()',
        '        for step in 15:',
        '            var travelled := margin_m * 0.8 * step / 14.0',
        '            var local := Vector2(side * half.x, travelled)',
        '            if absf(wheel_angle) >= 0.004:',
        '                var radius := wheelbase_m / tan(wheel_angle)',
        '                var swept := travelled / radius',
        '                local = Vector2(-radius + (radius + side * half.x) * cos(swept), (radius + side * half.x) * sin(swept))',
        '            points.append(to_px(Vector2(local.x, direction * (half.y + local.y))))',
        '        for step in points.size() - 1:',
        '            var fade := 1.0 - 0.8 * step / (points.size() - 1)',
        '            draw_line(points[step], points[step + 1], Color(PATH_COLOR, fade), 3.0, true)',
      ),
      doors && block(
        '',
        '',
        '## An open door swings out from its hinge.',
        'func _draw_doors(half: Vector2) -> void:',
        '    var hinges: Array[Vector2] = [Vector2(-half.x, -half.y * 0.2), Vector2(half.x, -half.y * 0.2), Vector2(-half.x, half.y * 0.25), Vector2(half.x, half.y * 0.25)]',
        '    for door in SignalEnums.DOOR_COUNT:',
        '        if not SignalHub.Body.GetDoorOpen(door):',
        '            continue',
        '        var hinge := hinges[door]',
        '        var tip := hinge + Vector2(signf(hinge.x) * 0.62, 0.5)',
        '        draw_line(to_px(hinge), to_px(tip), Color(1.0, 0.33, 0.33, 0.25), 12.0, true)',
        '        draw_line(to_px(hinge), to_px(tip), Color(1.0, 0.33, 0.33), 5.0, true)',
      ),
      arcs && block(
        '',
        '',
        '## Four bands on every side of the car: front, rear, left, right.',
        traffic && '## Crossing traffic lights a whole band: green while far, then amber, then red.',
        sonic && '## A parking sensor lights its own slice of a band on the front or rear.',
        'func _draw_arcs(half: Vector2) -> void:',
        '    var unit := scale_px()',
        '    var centres: Array[Vector2] = [Vector2(0.0, 0.25 - half.y), Vector2(0.0, half.y - 0.25), Vector2(0.25 - half.x, 0.0), Vector2(half.x - 0.25, 0.0)]',
        '    var facings: Array[float] = [-PI * 0.5, PI * 0.5, PI, 0.0]',
        '    for side in 4:',
        fault && '        if SignalHub.Camera.GetFault(side):',
        fault && '            continue',
        '        var centre := to_px(centres[side])',
        '        var from := facings[side] - ARC_HALF_ANGLE',
        '        var to := facings[side] + ARC_HALF_ANGLE',
        '        for band in BAND_DISTANCES.size():',
        '            draw_arc(centre, (0.25 + BAND_DISTANCES[band]) * unit, from, to, 40, TRACK, BAND_WIDTH_M * unit, true)',
        traffic && '        _light(centre, _band_within(TRAFFIC_LIMITS_M, SignalHub.Sensor.GetCrossTrafficDistance(side)), from, to)',
        sonic && block(
          '        if side < 2:',
          '            var per_bumper := SignalEnums.ULTRASONIC_DISTANCE_COUNT / 2',
          '            var slice := ARC_HALF_ANGLE * 2.0 / per_bumper',
          '            # sensors run left to right on both bumpers, so the rear arc is walked the other way',
          '            var turn := 1.0 if side == 0 else -1.0',
          '            for slot in per_bumper:',
          '                var start := facings[side] + (slot * slice - ARC_HALF_ANGLE) * turn',
          '                _light(centre, _band_within(PARKING_LIMITS_M, SignalHub.Sensor.GetUltrasonicDistance(side * per_bumper + slot)), start, start + slice * turn)',
        ),
        '',
        '',
        '## Lights part of one band, with a glow. A band of -1 lights nothing.',
        'func _light(centre: Vector2, band: int, from: float, to: float) -> void:',
        '    if band < 0:',
        '        return',
        '    var unit := scale_px()',
        '    for pass_index in GLOW_WIDTHS.size():',
        '        draw_arc(centre, (0.25 + BAND_DISTANCES[band]) * unit, from, to, 24, Color(LEVELS[band], GLOW_ALPHAS[pass_index]), BAND_WIDTH_M * unit * GLOW_WIDTHS[pass_index], true)',
        '',
        '',
        '## Index of the first band whose limit the distance is inside, or -1 beyond the last.',
        'func _band_within(limits: Array[float], distance_m: float) -> int:',
        '    for band in limits.size():',
        '        if distance_m < limits[band]:',
        '            return band',
        '    return -1',
      ),
    ));
  }

  function vehiclePanelScript(spec, r) {
    const fault = r.has('camera.fault'); const path = spec.view2d.topViewGuidelines && r.has('vehicle.steering_angle');
    return gd(block(
      'extends PanelContainer',
      '## The vehicle panel every view shares: the car from above with its sensor',
      '## arcs, and round buttons around it. The view in front decides, through',
      '## ViewState.panel, whether they pick a camera, a view angle, or stay hidden.',
      '',
      '## Camera behind every second button, clockwise from the front: front, right, rear, left.',
      'const SIDE_CAMERAS: Array[int] = [0, 3, 1, 2]',
      'const SIDES: Array[String] = ["front", "front right", "right", "rear right", "rear", "rear left", "left", "front left"]',
      fault && 'const FAULT_TINT := Color(1.0, 0.42, 0.42)',
      '',
      '@onready var _top_view: CarTopView = %TopView',
      '@onready var _buttons: Array[Button] = [',
      '    %Angle0 as Button, %Angle1 as Button, %Angle2 as Button, %Angle3 as Button,',
      '    %Angle4 as Button, %Angle5 as Button, %Angle6 as Button, %Angle7 as Button,',
      ']',
      '',
      '',
      'func _ready() -> void:',
      '    for index in _buttons.size():',
      '        _buttons[index].pressed.connect(_on_button_pressed.bind(index))',
      '    _top_view.resized.connect(_place_buttons)',
      '    ViewState.panel.buttons_changed.connect(_on_state_changed)',
      '    ViewState.panel.camera_changed.connect(_on_state_changed)',
      '    ViewState.panel.angle_changed.connect(_on_state_changed)',
      fault && '    SignalHub.Camera.FaultChanged.connect(_on_fault_changed)',
      '    _place_buttons()',
      '    _refresh()',
      '',
      '',
      'func _on_button_pressed(index: int) -> void:',
      '    if ViewState.panel.buttons == PanelState.Buttons.CAMERAS:',
      '        ViewState.panel.camera = SIDE_CAMERAS[index / 2]',
      '    elif ViewState.panel.buttons == PanelState.Buttons.ANGLES:',
      '        ViewState.panel.pick_angle(index)',
      '    _refresh()',
      '',
      '',
      'func _on_state_changed(_value: int) -> void:',
      '    _refresh()',
      fault && block('', '', 'func _on_fault_changed(_index: int, _value: bool) -> void:', '    _refresh()'),
      '',
      '',
      '## Puts every button on the ring around the car.',
      'func _place_buttons() -> void:',
      '    for index in _buttons.size():',
      '        _buttons[index].position = _top_view.position + _top_view.ring_point(index) - _buttons[index].size * 0.5',
      '',
      '',
      '## Four camera buttons for the 2D view, eight view angle buttons for the 3D view.',
      'func _refresh() -> void:',
      '    var state: PanelState = ViewState.panel',
      '    var cameras := state.buttons == PanelState.Buttons.CAMERAS',
      '    var angles := state.buttons == PanelState.Buttons.ANGLES',
      '    for index in _buttons.size():',
      '        var button := _buttons[index]',
      '        var cam := SIDE_CAMERAS[index / 2]',
      '        button.visible = angles or (cameras and index % 2 == 0)',
      '        button.set_pressed_no_signal(index == state.angle if angles else cam == state.camera)',
      '        button.tooltip_text = "View from the %s" % SIDES[index] if angles else "%s camera" % SIDES[index].capitalize()',
      fault && '        button.self_modulate = FAULT_TINT if cameras and SignalHub.Camera.GetFault(cam) else Color.WHITE',
      '    _top_view.active_camera = state.camera if cameras else -1',
      path && block(
        '    # the predicted path shows ahead with the front camera, behind with the rear',
        '    # camera, follows the gear in the 3D view, and is off otherwise',
        '    if angles:',
        '        _top_view.path = CarTopView.Path.BY_GEAR',
        '    elif cameras and state.camera == 0:',
        '        _top_view.path = CarTopView.Path.AHEAD',
        '    elif cameras and state.camera == 1:',
        '        _top_view.path = CarTopView.Path.BEHIND',
        '    else:',
        '        _top_view.path = CarTopView.Path.NONE',
      ),
    ));
  }

  function vehiclePanelScene(spec, r) {
    const e = [
      S.script('res://common/car/vehicle_panel.gd'),
      S.script('res://common/car/car_top_view.gd'),
      S.tex('res://common/car/car_top_suv.png'),
      S.tex('res://common/icons/video.svg'),
      ...(r.anyCamera ? [S.tex('res://common/mock/feeds/bev_top.jpg')] : []),
    ];
    const size = px(r, 44);
    const sub = [
      { type: 'StyleBoxFlat', id: 'StyleBoxFlat_bev_pill', props: [`content_margin_left = ${px(r, 10)}.0`, `content_margin_top = ${px(r, 4)}.0`, `content_margin_right = ${px(r, 10)}.0`, `content_margin_bottom = ${px(r, 4)}.0`, 'bg_color = Color(0.04, 0.055, 0.08, 0.78)', 'border_width_left = 1', 'border_width_top = 1', 'border_width_right = 1', 'border_width_bottom = 1', 'border_color = Color(1.0, 1.0, 1.0, 0.14)', `corner_radius_top_left = ${px(r, 10)}`, `corner_radius_top_right = ${px(r, 10)}`, `corner_radius_bottom_right = ${px(r, 10)}`, `corner_radius_bottom_left = ${px(r, 10)}`] },
    ];
    const button = (index) => ({ name: 'Angle' + index, type: 'Button', parent: 'Body', props: ['unique_name_in_owner = true', 'visible = false', `custom_minimum_size = Vector2(${size}, ${size})`, 'layout_mode = 0', `offset_right = ${size}.0`, `offset_bottom = ${size}.0`, 'theme_type_variation = &"PanelIcon"', 'toggle_mode = true', `icon = ${ext(e, 'res://common/icons/video.svg')}`, 'icon_alignment = 1'] });
    return tscn(e, sub, [
      { name: 'VehiclePanel', type: 'PanelContainer', props: ['clip_children = 2', 'theme_type_variation = &"Card"', `script = ${ext(e, e[0].path)}`] },
      { name: 'Body', type: 'Control', parent: '.', props: ['layout_mode = 2'] },
      { name: 'TopView', type: 'Control', parent: 'Body', props: ['unique_name_in_owner = true', 'clip_contents = true', 'layout_mode = 1', ...FULL, 'mouse_filter = 2', `script = ${ext(e, e[1].path)}`, `car_texture = ${ext(e, e[2].path)}`, ...(r.anyCamera ? [`bev_texture = ${ext(e, 'res://common/mock/feeds/bev_top.jpg')}`] : [])] },
      { name: 'BevTag', type: 'PanelContainer', parent: 'Body', props: ['layout_mode = 0', `offset_left = ${px(r, 12)}.0`, `offset_top = ${px(r, 12)}.0`, 'mouse_filter = 2', 'theme_override_styles/panel = SubResource("StyleBoxFlat_bev_pill")'] },
      { name: 'BevTagLabel', type: 'Label', parent: 'Body/BevTag', props: ['layout_mode = 2', `theme_override_font_sizes/font_size = ${px(r, 12)}`, 'theme_override_colors/font_color = Color(0.86, 0.90, 0.96, 0.92)', 'text = "360° TOP VIEW"'] },
      ...[0, 1, 2, 3, 4, 5, 6, 7].map(button),
    ]);
  }

  function bowlMeshBuilder() {
    return gd(`
class_name BowlMeshBuilder
extends RefCounted
## Builds the surround view bowl: a flat floor that curves up into a wall.
##
## The mesh carries positions only. bowl_projection.gdshader works out, for
## every point of the surface, which cameras see it and what they see there.


## Radii and height in metres. Y is up, -Z is the front of the car.
static func build(floor_radius: float, rim_radius: float, height: float, rings := 28, segments := 72) -> ArrayMesh:
    var surface := SurfaceTool.new()
    surface.begin(Mesh.PRIMITIVE_TRIANGLES)
    for ring in rings + 1:
        for segment in segments + 1:
            surface.add_vertex(_point(TAU * segment / segments, float(ring) / rings, floor_radius, rim_radius, height))
    var row := segments + 1
    for ring in rings:
        for segment in segments:
            var corner := ring * row + segment
            surface.add_index(corner)
            surface.add_index(corner + row)
            surface.add_index(corner + 1)
            surface.add_index(corner + 1)
            surface.add_index(corner + row)
            surface.add_index(corner + row + 1)
    return surface.commit()


## Half of the rings cover the flat floor, the rest climb the wall on a parabola.
static func _point(angle: float, outward: float, floor_radius: float, rim_radius: float, height: float) -> Vector3:
    var radius := floor_radius * minf(outward * 2.0, 1.0)
    var lift := 0.0
    if outward > 0.5:
        var climb := (outward - 0.5) * 2.0
        radius = lerpf(floor_radius, rim_radius, climb)
        lift = height * climb * climb
    return Vector3(cos(angle) * radius, lift, sin(angle) * radius)
`);
  }

  function bowlShader() {
    return gd(`
shader_type spatial;
render_mode unshaded, cull_back;
// Projects the four camera feeds onto the bowl with per-camera radial distortion.
//
// Every fragment is a point in car space (metres, Y up, -Z to the front). Each
// camera that sees the point contributes its pixel, weighted so that frames
// blend where they overlap. The rim fades into the background.

uniform sampler2D feed_front : source_color, filter_linear, repeat_disable;
uniform sampler2D feed_rear : source_color, filter_linear, repeat_disable;
uniform sampler2D feed_left : source_color, filter_linear, repeat_disable;
uniform sampler2D feed_right : source_color, filter_linear, repeat_disable;
// Pose of each camera, in SignalEnums.Cam order.
uniform vec3 cam_origin[4];
uniform vec3 cam_right[4];
uniform vec3 cam_up[4];
uniform vec3 cam_forward[4];
// Tangent of half the horizontal and half the vertical field of view.
uniform vec2 cam_lens[4];
// Per-camera radial distortion coefficient k1 (0 = pinhole).
uniform float cam_distortion[4];
// 0 leaves a camera out: no frame yet, or a fault.
uniform float cam_live[4];
// Half the width and half the length of the car, in metres.
uniform vec2 car_half = vec2(0.95, 2.3);
uniform vec3 blind_color : source_color = vec3(0.07, 0.08, 0.1);
uniform vec3 fade_color : source_color = vec3(0.04, 0.05, 0.07);
uniform float fade_from = 0.9;
uniform float fade_to = 2.6;
// Brightness of the camera images, from the settings.
uniform float brightness = 1.0;

varying vec3 car_point;


void vertex() {
    car_point = VERTEX;
}


vec4 tap(sampler2D feed, int cam, vec3 point) {
    vec3 ray = point - cam_origin[cam];
    float depth = dot(ray, cam_forward[cam]);
    if (depth <= 0.05) {
        return vec4(0.0);
    }
    vec2 plane = vec2(dot(ray, cam_right[cam]), dot(ray, cam_up[cam])) / (depth * cam_lens[cam]);
    float r2 = dot(plane, plane);
    plane *= 1.0 + cam_distortion[cam] * min(r2, 2.5);
    float inside = min(1.0 - abs(plane.x), 1.0 - abs(plane.y));
    // Feather the frame edge. Just outside the frame the edge pixels carry on at
    // a very low weight, which closes the gaps between cameras that do not overlap.
    float weight = smoothstep(0.0, 0.12, inside) + 0.003 * smoothstep(-0.7, 0.0, inside);
    // Prefer the camera that looks straight at the point.
    weight *= cam_live[cam] * depth / length(ray);
    if (weight <= 0.0) {
        return vec4(0.0);
    }
    return vec4(texture(feed, clamp(plane, -1.0, 1.0) * vec2(0.5, -0.5) + 0.5).rgb, 1.0) * weight;
}


// The camera whose quarter a point lies in. The quarters meet on the diagonals
// through the corners of the car.
int quarter(vec3 point) {
    float ahead = -point.z - car_half.y;
    float behind = point.z - car_half.y;
    float beside = abs(point.x) - car_half.x;
    if (ahead >= beside && ahead >= behind) {
        return 0;
    }
    if (behind >= beside) {
        return 1;
    }
    return point.x < 0.0 ? 2 : 3;
}


void fragment() {
    vec4 sum = tap(feed_front, 0, car_point) + tap(feed_rear, 1, car_point) + tap(feed_left, 2, car_point) + tap(feed_right, 3, car_point);
    vec3 color = sum.a > 0.0 ? sum.rgb / sum.a * brightness : blind_color;
    // a camera that is out blanks its whole quarter of the bowl
    if (cam_live[quarter(car_point)] < 0.5) {
        color = blind_color;
    }
    ALBEDO = mix(color, fade_color, smoothstep(fade_from, fade_to, car_point.y));
}
`);
  }

  function cameraRig() {
    return gd(`
class_name CameraRig
extends RefCounted
## Where the four cameras sit on the car and how each one looks out.
##
## Reads per-camera extrinsics and intrinsics from CameraCalibration (which
## supports runtime overrides via user://camera_calibration.json).

const FOV_DEG := ${num(CAMERA.fov)}


## Pose of one camera (SignalEnums.Cam order). The camera looks along -Z of the returned transform.
static func mount(cam: int, car_length_m: float, car_width_m: float) -> Transform3D:
    var half_length := car_length_m * 0.5
    var half_width := car_width_m * 0.5
    var cal := CameraCalibration.get_camera(cam)
    var h := float(cal.get("height_m", ${num(CAMERA.height)}))
    var pitch := float(cal.get("pitch_deg", ${num(CAMERA.pitch)}))
    var outset := float(cal.get("outset_m", ${num(CAMERA.outset)}))
    var ahead := float(cal.get("ahead_m", ${num(CAMERA.sideAhead)}))
    match cam:
        SignalEnums.Cam.FRONT:
            return _pose(Vector3(0.0, h, -half_length - outset), 0.0, pitch)
        SignalEnums.Cam.REAR:
            return _pose(Vector3(0.0, h, half_length + outset), 180.0, pitch)
        SignalEnums.Cam.LEFT:
            return _pose(Vector3(-half_width - outset, h, -ahead), 90.0, pitch)
        _:
            return _pose(Vector3(half_width + outset, h, -ahead), -90.0, pitch)


static func fov_deg(cam: int) -> float:
    return float(CameraCalibration.get_camera(cam).get("fov_deg", FOV_DEG))


static func distortion(cam: int) -> float:
    return float(CameraCalibration.get_camera(cam).get("k1", 0.0))


static func _pose(origin: Vector3, yaw_deg: float, pitch_deg: float) -> Transform3D:
    return Transform3D(Basis.from_euler(Vector3(deg_to_rad(-pitch_deg), deg_to_rad(yaw_deg), 0.0)), origin)
`);
  }

  function carMeshBuilder() {
    return gd(`
class_name CarMeshBuilder
extends RefCounted
## Builds a smooth car body by lofting cross-sections along the vehicle length.
##
## One surface, coloured per vertex: paint, glass and lamps. Use a material with
## vertex colours as albedo. Swap this for the real vehicle model when one is
## available; the scenes only need a mesh.

const GLASS := Color(0.07, 0.085, 0.1)
const HEADLAMP := Color(0.96, 0.97, 1.0)
const TAILLAMP := Color(0.72, 0.07, 0.07)
const STATIONS := 36


## Length, width and height in metres. Y is up, -Z is the front of the car.
static func build(length: float, width: float, paint: Color, height := 1.44) -> ArrayMesh:
    var rings: Array[PackedVector3Array] = []
    for station in STATIONS + 1:
        rings.append(_ring(float(station) / STATIONS, length, width, height))
    var surface := SurfaceTool.new()
    surface.begin(Mesh.PRIMITIVE_TRIANGLES)
    surface.set_smooth_group(0)
    var count := rings[0].size()
    for station in STATIONS:
        var t := (station + 0.5) / STATIONS
        for point in count - 1:
            surface.set_color(_colour(t, point, count, paint))
            var a := rings[station][point]
            var b := rings[station][point + 1]
            var c := rings[station + 1][point + 1]
            var d := rings[station + 1][point]
            for corner: Vector3 in [a, b, c, a, c, d]:
                surface.add_vertex(corner)
    for end: int in [0, STATIONS]:
        var ring := rings[end]
        var centre := Vector3.ZERO
        for corner in ring:
            centre += corner
        centre /= ring.size()
        surface.set_color(paint)
        for point in count - 1:
            var first := ring[point]
            var second := ring[point + 1]
            for corner: Vector3 in ([centre, second, first] if end == 0 else [centre, first, second]):
                surface.add_vertex(corner)
    surface.generate_normals()
    return surface.commit()


## Cross-section at t (0 front, 1 rear), from the left sill over the roof to the right sill.
static func _ring(t: float, length: float, width: float, height: float) -> PackedVector3Array:
    var z := (t - 0.5) * length
    var from_end := minf(t, 1.0 - t)
    var ease := sqrt(1.0 - pow(1.0 - minf(from_end / 0.07, 1.0), 2.0))
    var half := width * 0.5 * (1.0 - 0.12 * pow(absf(2.0 * t - 1.0), 3.0)) * lerpf(0.62, 1.0, ease)
    var sill := 0.2 + 0.1 * pow(absf(2.0 * t - 1.0), 6.0)
    var belt := lerpf(0.7, 0.93, smoothstep(0.0, 0.3, t)) if t < 0.5 else lerpf(0.96, 0.86, smoothstep(0.86, 1.0, t))
    var middle := (sill + belt) * 0.5
    sill = lerpf(middle - 0.12, sill, ease)
    belt = lerpf(middle + 0.14, belt, ease)
    var cabin := smoothstep(0.25, 0.41, t) * (1.0 - smoothstep(0.66, 0.9, t))
    var roof := lerpf(belt + 0.03, height, cabin)
    var roof_half := lerpf(half * 0.78, half * 0.7, cabin)
    var ring := PackedVector3Array()
    var left := [
        Vector2(-half * 0.84, sill), Vector2(-half, sill + 0.16), Vector2(-half, lerpf(sill + 0.16, belt, 0.7)),
        Vector2(-half * 0.96, belt), Vector2(-roof_half, roof), Vector2(-roof_half * 0.5, roof + 0.035 * cabin + 0.012),
    ]
    for point: Vector2 in left:
        ring.append(Vector3(point.x, point.y, z))
    ring.append(Vector3(0.0, roof + 0.045 * cabin + 0.018, z))
    for index in range(left.size() - 1, -1, -1):
        var point: Vector2 = left[index]
        ring.append(Vector3(-point.x, point.y, z))
    return ring


static func _colour(t: float, point: int, count: int, paint: Color) -> Color:
    var mirrored := mini(point, count - 2 - point)
    if mirrored == 3 and t > 0.3 and t < 0.86:
        return GLASS
    if mirrored >= 4 and ((t > 0.27 and t < 0.41) or (t > 0.68 and t < 0.88)):
        return GLASS
    if mirrored == 2 and t < 0.05:
        return HEADLAMP
    if mirrored == 2 and t > 0.95:
        return TAILLAMP
    return paint
`);
  }

  /* ------------------------------------------------------------------ scenes */

  const FULL = ['anchors_preset = 15', 'anchor_right = 1.0', 'anchor_bottom = 1.0', 'grow_horizontal = 2', 'grow_vertical = 2'];

  /** Writes a .tscn. ext: [{type, path}], sub: [{type, id, props}], nodes: [{name, type, parent, props}] or [{name, parent, instance, props}] */
  function tscn(ext, sub, nodes) {
    const out = [`[gd_scene load_steps=${ext.length + sub.length + 1} format=3]`, ''];
    ext.forEach((e, i) => out.push(`[ext_resource type="${e.type}" path="${e.path}" id="${i + 1}"]`));
    if (ext.length) out.push('');
    sub.forEach((s) => { out.push(`[sub_resource type="${s.type}" id="${s.id}"]`, ...s.props, ''); });
    nodes.forEach((n) => {
      const head = n.instance ? `[node name="${n.name}" parent="${n.parent}" instance=${n.instance}]` : `[node name="${n.name}" type="${n.type}"${n.parent ? ` parent="${n.parent}"` : ''}]`;
      out.push(head, ...(n.props || []).flat(Infinity).filter(Boolean), '');
    });
    return out.join('\n').replace(/\n+$/, '\n');
  }
  const ext = (list, path) => `ExtResource("${list.findIndex((e) => e.path === path) + 1}")`;
  const S = { script: (p) => ({ type: 'Script', path: p }), tex: (p) => ({ type: 'Texture2D', path: p }), scene: (p) => ({ type: 'PackedScene', path: p }) };
  const CAMERA_VIEW = 'res://common/camera/camera_view.gd';

  /** Godot Transform3D literal from YXZ euler degrees and an origin. */
  function xform(rx, ry, rz, x, y, z) {
    const [a, b, c] = [rx, ry, rz].map((d) => d * Math.PI / 180);
    const [sx, cx, sy, cy, sz, cz] = [Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b), Math.sin(c), Math.cos(c)];
    const m = [
      cy * cz + sy * sx * sz, cz * sy * sx - cy * sz, cx * sy,
      cx * sz, cx * cz, -sx,
      cy * sx * sz - cz * sy, cy * cz * sx + sy * sz, cy * cx,
    ].map((v) => num(v, 5).replace(/^-0\.0$/, '0.0').replace(/\.0$/, ''));
    return `Transform3D(${m.join(', ')}, ${num(x).replace(/\.0$/, '')}, ${num(y).replace(/\.0$/, '')}, ${num(z).replace(/\.0$/, '')})`;
  }

  /* reusable node groups */
  const margins = (v) => [`theme_override_constants/margin_left = ${v}`, `theme_override_constants/margin_top = ${v}`, `theme_override_constants/margin_right = ${v}`, `theme_override_constants/margin_bottom = ${v}`];
  /** A glass pill with one label, pinned to a corner of its parent. corner: tl | tr | bl */
  function pill(r, parent, name, text, corner, labelProps) {
    const g = px(r, 16);
    const at = corner === 'tr' ? ['anchors_preset = 1', 'anchor_left = 1.0', 'anchor_right = 1.0', `offset_left = ${-g}.0`, `offset_top = ${g}.0`, `offset_right = ${-g}.0`, `offset_bottom = ${g}.0`, 'grow_horizontal = 0']
      : corner === 'bl' ? ['anchors_preset = 2', 'anchor_top = 1.0', 'anchor_bottom = 1.0', `offset_left = ${g}.0`, `offset_top = ${-g}.0`, `offset_right = ${g}.0`, `offset_bottom = ${-g}.0`, 'grow_vertical = 0']
        : ['anchors_preset = 0', `offset_left = ${g}.0`, `offset_top = ${g}.0`, `offset_right = ${g}.0`, `offset_bottom = ${g}.0`];
    return [
      { name, type: 'PanelContainer', parent, props: ['layout_mode = 1', ...at, 'mouse_filter = 2', 'theme_type_variation = &"GlassPill"'] },
      { name: 'Label', type: 'Label', parent: `${parent}/${name}`, props: ['layout_mode = 2', 'theme_type_variation = &"PillLabel"', `text = "${text}"`, ...(labelProps || [])] },
    ];
  }

  /** A margin container the shell narrows to keep a view's own buttons clear of its floating dock, with a plain control inside. */
  const safeArea = (parent) => [
    { name: 'Safe', type: 'MarginContainer', parent, props: ['unique_name_in_owner = true', 'layout_mode = 1', ...FULL, 'mouse_filter = 2'] },
    { name: 'Chrome', type: 'Control', parent: (parent === '.' ? '' : parent + '/') + 'Safe', props: ['layout_mode = 2', 'mouse_filter = 2'] },
  ];
  const SAFE_FN = [
    '',
    '',
    '## Called by the shell: the room its floating dock takes from each edge of this',
    '## view, in pixels. The buttons and labels of the view stay inside it.',
    'func set_safe_margins(left: int, top: int, right: int, bottom: int) -> void:',
    '    _safe.add_theme_constant_override(&"margin_left", left)',
    '    _safe.add_theme_constant_override(&"margin_top", top)',
    '    _safe.add_theme_constant_override(&"margin_right", right)',
    '    _safe.add_theme_constant_override(&"margin_bottom", bottom)',
  ];

  /* 2D view */

  function view2dScript(spec, r) {
    const h = r.has; const guides = spec.view2d.staticGuidelines || spec.view2d.dynamicGuidelines;
    const gear = h('vehicle.gear'); const sonic = h('sensor.ultrasonic_distance');
    const w = Math.round(Number(spec.view2d.viewWidth) || 1280), hgt = Math.round(Number(spec.view2d.viewHeight) || 720);
    return gd(block(
      'extends Control',
      `## 2D view: the selected camera in a clean full-bleed viewport (${w} x ${hgt} reference).`,
      '## Pick a camera with the four camera buttons around the car on the shared vehicle panel;',
      '## display settings live in the dedicated Settings tab on the left dock.' + (guides ? ' The front and rear' : ''),
      guides && '## cameras carry dynamic/static guidelines; the side cameras do not.',
      sonic && '## A pill on the top-right gives the nearest obstacle while one is in range.',
      '',
      `@export var default_camera: SignalEnums.Cam = SignalEnums.Cam.${spec.view2d.defaultCamera.toUpperCase()}`,
      '## Reference pixel size of the camera view.',
      `@export var view_size := Vector2i(${w}, ${hgt})`,
      '',
      '@onready var _frame: Control = %Frame',
      '@onready var _safe: MarginContainer = %Safe',
      '@onready var _camera_view: CameraView = %CameraView',
      guides && '@onready var _guidelines: GuidelineOverlay = %Guidelines',
      sonic && '@onready var _nearest_pill: Control = %NearestPill',
      sonic && '@onready var _nearest: Label = %Nearest',
      '',
      '',
      'func _ready() -> void:',
      '    ViewState.panel.camera_changed.connect(_on_panel_camera_changed)',
      '    visibility_changed.connect(_claim_panel)',
      gear ? '    select_camera(SignalEnums.Cam.REAR if SignalHub.Vehicle.Gear == SignalEnums.Gear.REVERSE else default_camera)' : '    select_camera(default_camera)',
      '    _claim_panel()',
      gear && '    SignalHub.Vehicle.GearChanged.connect(_on_gear_changed)',
      guides && '    SignalHub.Camera.FaultChanged.connect(_on_camera_fault_changed)',
      sonic && '    SignalHub.Sensor.UltrasonicDistanceChanged.connect(_on_distance_changed)',
      sonic && '    _refresh_nearest()',
      '',
      '',
      '## Shows this camera in the view and marks it on the vehicle panel.',
      'func select_camera(cam: SignalEnums.Cam) -> void:',
      '    _camera_view.cam = cam',
      guides && '    _guidelines.active_cam = cam',
      guides && '    _refresh_guidelines_visibility()',
      '    ViewState.panel.camera = cam',
      ...(guides ? [
        '',
        '',
        'func _on_camera_fault_changed(index: int, _faulted: bool) -> void:',
        '    if index == _camera_view.cam:',
        '        _refresh_guidelines_visibility()',
        '',
        '',
        'func _refresh_guidelines_visibility() -> void:',
        '    var cam := _camera_view.cam',
        '    _guidelines.visible = (cam == SignalEnums.Cam.FRONT or cam == SignalEnums.Cam.REAR) and not SignalHub.Camera.GetFault(cam)',
      ] : []),
      '',
      '',
      '## Asks the shared vehicle panel for the four camera buttons while this view is in front.',
      'func _claim_panel() -> void:',
      '    if is_visible_in_tree():',
      '        ViewState.panel.buttons = PanelState.Buttons.CAMERAS',
      SAFE_FN,
      '',
      '',
      'func _on_panel_camera_changed(value: int) -> void:',
      '    if value != _camera_view.cam:',
      '        select_camera(value as SignalEnums.Cam)',
      gear && block(
        '',
        '',
        '## Reverse gear brings up the rear camera; leaving reverse returns to the front.',
        'func _on_gear_changed(value: SignalEnums.Gear) -> void:',
        '    select_camera(SignalEnums.Cam.REAR if value == SignalEnums.Gear.REVERSE else SignalEnums.Cam.FRONT)',
      ),
      sonic && block(
        '',
        '',
        'func _on_distance_changed(_index: int, _value: float) -> void:',
        '    _refresh_nearest()',
        '',
        '',
        'func _refresh_nearest() -> void:',
        '    var nearest := INF',
        '    for index in SignalEnums.ULTRASONIC_DISTANCE_COUNT:',
        '        nearest = minf(nearest, SignalHub.Sensor.GetUltrasonicDistance(index))',
        '    _nearest_pill.visible = nearest <= 1.5',
        '    _nearest.text = "Obstacle  %.1f m" % nearest',
      ),
    ));
  }

  function view2dScene(spec, r) {
    const guides = spec.view2d.staticGuidelines || spec.view2d.dynamicGuidelines; const sonic = r.has('sensor.ultrasonic_distance');
    const e = [
      S.script('res://features/view_2d/view_2d.gd'), S.script(CAMERA_VIEW),
      guides && S.script('res://common/guidelines/guideline_overlay.gd'),
    ].filter(Boolean);
    const area = 'Frame/FeedArea'; const feed = area + '/FeedCard'; const chrome = area + '/Safe/Chrome'; const hudH = px(r, 42);
    return tscn(e, [], [
      { name: 'View2D', type: 'Control', props: ['layout_mode = 3', ...FULL, `script = ${ext(e, 'res://features/view_2d/view_2d.gd')}`] },
      { name: 'Frame', type: 'Control', parent: '.', props: ['unique_name_in_owner = true', 'layout_mode = 1', ...FULL] },
      { name: 'FeedArea', type: 'Control', parent: 'Frame', props: ['layout_mode = 1', ...FULL] },
      { name: 'FeedCard', type: 'Panel', parent: area, props: ['clip_children = 2', 'layout_mode = 1', ...FULL, 'mouse_filter = 2', 'theme_type_variation = &"Mask"'] },
      { name: 'CameraView', type: 'Control', parent: feed, props: ['unique_name_in_owner = true', 'layout_mode = 1', ...FULL, 'mouse_filter = 2', `script = ${ext(e, CAMERA_VIEW)}`] },
      guides && { name: 'Guidelines', type: 'Control', parent: feed, props: ['unique_name_in_owner = true', 'layout_mode = 1', ...FULL, 'mouse_filter = 2', `script = ${ext(e, 'res://common/guidelines/guideline_overlay.gd')}`] },
      { name: 'Edge', type: 'Panel', parent: area, props: ['layout_mode = 1', ...FULL, 'mouse_filter = 2', 'theme_type_variation = &"Edge"'] },
      ...safeArea(area),
      ...(sonic ? pill(r, chrome, 'NearestPill', 'Obstacle 0.3 m', 'tr', ['unique_name_in_owner = true']).map((n, i) => (i === 0 ? { ...n, props: ['unique_name_in_owner = true', `custom_minimum_size = Vector2(0, ${hudH})`, ...n.props] } : { ...n, name: 'Nearest' })) : []),
    ].filter(Boolean));
  }

  /* 3D view */

  function view3dScript(spec, r) {
    const v = spec.view3d; const guides = v.guidelines; const p = r.palette; const gear = r.has('vehicle.gear');
    const pinch = v.pinchZoom !== false;
    return gd(block(
      'extends Control',
      '## 3D view: the car on its carpet inside a bowl that the four camera feeds',
      '## are projected onto. Drag to orbit, pinch or scroll to zoom, or tap one of',
      '## the eight view angles on the shared vehicle panel.',
      guides && '## The guideline on the bowl floor follows the steering angle.',
      '',
      'const PROJECTION := preload("res://common/bowl/bowl_projection.gdshader")',
      'const FEEDS: Array[StringName] = [&"feed_front", &"feed_rear", &"feed_left", &"feed_right"]',
      '## Seconds a tapped view angle takes to arrive.',
      'const SNAP_SECONDS := 0.35',
      '',
      '@export_group("Bowl")',
      `@export var floor_radius_m := ${num(v.bowlRadius)}`,
      `@export var rim_radius_m := ${num(v.bowlRadius * 1.5)}`,
      `@export var bowl_height_m := ${num(v.bowlHeight)}`,
      '## The rim of the bowl fades into this colour. Match the world background.',
      `@export var fade_color := ${col(p.world)}`,
      '@export_group("Orbit")',
      `@export var yaw_deg := ${num(v.yaw)}`,
      `@export_range(12.0, 85.0) var elevation_deg := ${num(v.elevation)}`,
      '## Elevation every tapped view angle returns to.',
      `@export_range(12.0, 85.0) var angle_elevation_deg := ${num(v.elevation)}`,
      `@export var distance_m := ${num(v.bowlRadius * 2.4)}`,
      `@export var min_distance_m := ${num(Math.max(4.5, v.bowlRadius * 1.35))}`,
      `@export var max_distance_m := ${num(v.bowlRadius * 3.8)}`,
      '@export_group("Car")',
      `@export var car_length_m := ${num(spec.vehicle.length)}`,
      `@export var car_width_m := ${num(spec.vehicle.width)}`,
      `@export var paint := ${col(p.paint).replace(', 1)', ')')}`,
      guides && block(
        '@export_group("Guideline")',
        `@export var wheelbase_m := ${num(spec.vehicle.wheelbase)}`,
        '@export var steering_ratio := 15.0',
        `@export var guideline_length_m := ${num(Math.max(1.2, Math.min(2.1, v.bowlRadius - spec.vehicle.length * 0.5 - 0.35)))}`,
        `@export var guideline_color := ${col(THEMES.night.accent)}`,
      ),
      '',
      '@onready var _pivot: Node3D = %Pivot',
      '@onready var _camera: Camera3D = %Camera',
      '@onready var _bowl: MeshInstance3D = %Bowl',
      '@onready var _car_root: Node3D = %Car',
      '@onready var _car_body: MeshInstance3D = %Body',
      '@onready var _safe: MarginContainer = %Safe',
      guides && '@onready var _guideline: MeshInstance3D = %Guidelines3D',
      '',
      'const CAR_GLB_PATH := "res://common/car/car_suv.glb"',
      '',
      'var _material := ShaderMaterial.new()',
      'var _snap: Tween',
      'var _cameras_dirty := false',
      guides && 'var _guide_dirty := false',
      guides && 'var _guide_mesh := ImmediateMesh.new()',
      guides && 'var _guide_material := StandardMaterial3D.new()',
      '',
      '',
      'func _ready() -> void:',
      '    _material.shader = PROJECTION',
      '    _material.set_shader_parameter(&"fade_color", fade_color)',
      '    _material.set_shader_parameter(&"fade_from", bowl_height_m * 0.3)',
      '    _material.set_shader_parameter(&"fade_to", bowl_height_m)',
      '    _material.set_shader_parameter(&"car_half", Vector2(car_width_m, car_length_m) * 0.5)',
      '    _bowl.mesh = BowlMeshBuilder.build(floor_radius_m, rim_radius_m, bowl_height_m)',
      '    _bowl.material_override = _material',
      '    if not _setup_car_model():',
      '        _car_body.mesh = CarMeshBuilder.build(car_length_m, car_width_m, paint)',
      '    _apply_cameras()',
      '    SignalHub.Camera.FeedChanged.connect(_on_camera_changed)',
      '    SignalHub.Camera.FaultChanged.connect(_on_camera_changed)',
      guides && block(
        '    _guide_material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED',
        '    _guide_material.cull_mode = BaseMaterial3D.CULL_DISABLED',
        '    _guide_material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA',
        '    _guide_material.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED',
        '    _guide_material.vertex_color_use_as_albedo = true',
        '    _guide_material.render_priority = 2',
        '    _guide_material.albedo_color = Color(1, 1, 1, 1)',
        '    _guideline.mesh = _guide_mesh',
        '    _build_guideline()',
        '    SignalHub.Vehicle.SteeringAngleChanged.connect(_on_drive_changed)',
        gear && '    SignalHub.Vehicle.GearChanged.connect(_on_drive_changed)',
      ),
      '    ViewState.settings.changed.connect(_on_settings_changed)',
      '    _on_settings_changed()',
      '    ViewState.panel.angle_picked.connect(_on_angle_picked)',
      '    visibility_changed.connect(_claim_panel)',
      '    _claim_panel()',
      '    _apply_orbit()',
      '',
      '',
      '## Batch shader uniform and guideline mesh rebuilds once per frame to avoid GPU churn.',
      'func _process(_delta: float) -> void:',
      '    if _cameras_dirty:',
      '        _cameras_dirty = false',
      '        _apply_cameras()',
      guides && '    if _guide_dirty:',
      guides && '        _guide_dirty = false',
      guides && '        _build_guideline()',
      '',
      '',
      'func _gui_input(event: InputEvent) -> void:',
      '    if event is InputEventMouseMotion and (event.button_mask & MOUSE_BUTTON_MASK_LEFT) != 0:',
      '        _orbit_by(event.relative)',
      '    elif event is InputEventScreenDrag:',
      '        _orbit_by(event.relative)',
      pinch && block(
        '    elif event is InputEventMagnifyGesture:',
        '        distance_m = clampf(distance_m / maxf(0.1, event.factor), min_distance_m, max_distance_m)',
        '        _apply_orbit()',
        '    elif event is InputEventMouseButton and event.pressed:',
        '        if event.button_index == MOUSE_BUTTON_WHEEL_UP:',
        '            distance_m = clampf(distance_m * 0.92, min_distance_m, max_distance_m)',
        '            _apply_orbit()',
        '        elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN:',
        '            distance_m = clampf(distance_m * 1.08, min_distance_m, max_distance_m)',
        '            _apply_orbit()',
      ),
      '',
      '',
      'func _orbit_by(relative: Vector2) -> void:',
      '    if _snap != null:',
      '        _snap.kill()',
      '    yaw_deg = wrapf(yaw_deg - relative.x * 0.3, -180.0, 180.0)',
      '    elevation_deg = clampf(elevation_deg + relative.y * 0.2, 12.0, 85.0)',
      '    ViewState.panel.angle = -1',
      '    _apply_orbit()',
      '',
      '',
      '## Asks the shared vehicle panel for the eight view angle buttons while this view is in front.',
      'func _claim_panel() -> void:',
      '    if is_visible_in_tree():',
      '        ViewState.panel.buttons = PanelState.Buttons.ANGLES',
      SAFE_FN,
      '',
      '',
      '## Swings to one of the eight view angles, from wherever the view was dragged',
      '## to. Angle 0 looks at the car from the front, then clockwise in 45 degree steps.',
      'func _on_angle_picked(index: int) -> void:',
      '    if _snap != null:',
      '        _snap.kill()',
      '    # turn the short way round',
      '    var turn := wrapf(180.0 - index * 360.0 / PanelState.ANGLE_COUNT - yaw_deg, -180.0, 180.0)',
      '    _snap = create_tween().set_parallel().set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)',
      '    _snap.tween_method(_set_yaw, yaw_deg, yaw_deg + turn, SNAP_SECONDS)',
      '    _snap.tween_method(_set_elevation, elevation_deg, angle_elevation_deg, SNAP_SECONDS)',
      '',
      '',
      'func _set_yaw(value: float) -> void:',
      '    yaw_deg = wrapf(value, -180.0, 180.0)',
      '    _apply_orbit()',
      '',
      '',
      'func _set_elevation(value: float) -> void:',
      '    elevation_deg = value',
      '    _apply_orbit()',
      '',
      '',
      'func _apply_orbit() -> void:',
      '    _pivot.rotation_degrees = Vector3(-elevation_deg, yaw_deg, 0.0)',
      '    _camera.position = Vector3(0.0, 0.0, distance_m)',
      '',
      '',
      'func _on_camera_changed(_index: int, _value: Variant) -> void:',
      '    _cameras_dirty = true',
      '',
      '',
      '## Hands the projection every calibrated camera pose, lens, distortion and frame.',
      'func _apply_cameras() -> void:',
      '    var origins := PackedVector3Array()',
      '    var rights := PackedVector3Array()',
      '    var ups := PackedVector3Array()',
      '    var forwards := PackedVector3Array()',
      '    var lenses := PackedVector2Array()',
      '    var distortions := PackedFloat32Array()',
      '    var live := PackedFloat32Array()',
      '    for cam in SignalEnums.CAM_COUNT:',
      '        var mount := CameraRig.mount(cam, car_length_m, car_width_m)',
      '        var feed: Texture2D = SignalHub.Camera.GetFeed(cam)',
      '        var tan_x := tan(deg_to_rad(clampf(CameraRig.fov_deg(cam), 40.0, 175.0) * 0.5))',
      `        var aspect := ${num(CAMERA.aspect, 4)}`,
      '        if feed != null and feed.get_height() > 0:',
      '            aspect = float(feed.get_width()) / feed.get_height()',
      '        origins.append(mount.origin)',
      '        rights.append(mount.basis.x)',
      '        ups.append(mount.basis.y)',
      '        forwards.append(-mount.basis.z)',
      '        lenses.append(Vector2(tan_x, tan_x / aspect))',
      '        distortions.append(CameraRig.distortion(cam))',
      '        live.append(0.0 if feed == null or SignalHub.Camera.GetFault(cam) else 1.0)',
      '        _material.set_shader_parameter(FEEDS[cam], feed)',
      '    _material.set_shader_parameter(&"cam_origin", origins)',
      '    _material.set_shader_parameter(&"cam_right", rights)',
      '    _material.set_shader_parameter(&"cam_up", ups)',
      '    _material.set_shader_parameter(&"cam_forward", forwards)',
      '    _material.set_shader_parameter(&"cam_lens", lenses)',
      '    _material.set_shader_parameter(&"cam_distortion", distortions)',
      '    _material.set_shader_parameter(&"cam_live", live)',
      '',
      '',
      'func _on_settings_changed() -> void:',
      '    _material.set_shader_parameter(&"brightness", ViewState.settings.camera_brightness)',
      guides && '    _guideline.visible = ViewState.settings.guidelines_3d',
      guides && block(
        '',
        '',
        'func _on_drive_changed(_value: Variant) -> void:',
        '    _guide_dirty = true',
        '',
        '',
        '## Draws TWO distinct layers on the flat 3D bowl floor (never climbing the curved rim):',
        '##  1. Static distance guidelines: straight Red / Amber / Green parallel rails + dashed rungs.',
        '##  2. Dynamic trajectory corridor: curved electric-blue Ackermann steering path + swept ribbon.',
        'func _build_guideline() -> void:',
        '    var wheel_angle := deg_to_rad(SignalHub.Vehicle.SteeringAngle / steering_ratio)',
        gear ? '    var direction := 1.0 if SignalHub.Vehicle.Gear == SignalEnums.Gear.REVERSE else -1.0' : '    var direction := -1.0',
        '    var half := car_width_m * 0.5',
        '    var bumper := car_length_m * 0.5 + 0.08',
        '    var max_flat := maxf(0.8, floor_radius_m - bumper - 0.12)',
        '    var reach := minf(guideline_length_m, max_flat)',
        '    var y_static := 0.032',
        '    var y_dyn := 0.044',
        '    var steps := 28',
        '    _guide_mesh.clear_surfaces()',
        '    _guide_mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLES, _guide_material)',
        '    # --- 1. STRAIGHT STATIC DISTANCE GUIDELINES (Red / Amber / Green, strictly flat & parallel) ---',
        '    var d1 := reach * 0.34',
        '    var d2 := reach * 0.67',
        '    var d3 := reach',
        '    var bands := [[0.0, d1, Color(0.96, 0.30, 0.28, 0.94)], [d1, d2, Color(0.98, 0.74, 0.22, 0.94)], [d2, d3, Color(0.28, 0.86, 0.56, 0.94)]]',
        '    for band in bands:',
        '        var a_z := direction * (bumper + float(band[0]))',
        '        var b_z := direction * (bumper + float(band[1]))',
        '        var col: Color = band[2]',
        '        _add_strip_colored(Vector3(-half, y_static, a_z), Vector3(-half, y_static, b_z), 0.095, col)',
        '        _add_strip_colored(Vector3(half, y_static, a_z), Vector3(half, y_static, b_z), 0.095, col)',
        '        _add_dashed_rung(Vector3(-half, y_static, b_z), Vector3(half, y_static, b_z), 0.045, Color(1.0, 1.0, 1.0, 0.78))',
        '    # --- 2. DYNAMIC CURVED STEERING CORRIDOR (Electric Blue, flat ground plane) ---',
        '    var left_pts: Array[Vector3] = []',
        '    var right_pts: Array[Vector3] = []',
        '    for step in range(steps + 1):',
        '        var dist := reach * float(step) / float(steps)',
        '        var pl := _path_point(wheel_angle, -half, dist)',
        '        var pr := _path_point(wheel_angle, half, dist)',
        '        left_pts.append(Vector3(pl.x, y_dyn, direction * (bumper + pl.y)))',
        '        right_pts.append(Vector3(pr.x, y_dyn, direction * (bumper + pr.y)))',
        '    # Translucent swept vehicle-corridor fill ribbon',
        '    for step in range(steps):',
        '        var t0 := float(step) / float(steps)',
        '        var t1 := float(step + 1) / float(steps)',
        '        var c0 := Color(guideline_color.r, guideline_color.g, guideline_color.b, lerpf(0.24, 0.06, t0))',
        '        var c1 := Color(guideline_color.r, guideline_color.g, guideline_color.b, lerpf(0.24, 0.06, t1))',
        '        _add_colored_quad(left_pts[step], right_pts[step], right_pts[step + 1], left_pts[step + 1], c0, c0, c1, c1)',
        '    # Bold curved electric-blue dynamic steering rails + far arc bar',
        '    var dyn_col := Color(guideline_color.r, guideline_color.g, guideline_color.b, 0.96)',
        '    for step in range(steps):',
        '        _add_strip_colored(left_pts[step], left_pts[step + 1], 0.08, dyn_col)',
        '        _add_strip_colored(right_pts[step], right_pts[step + 1], 0.08, dyn_col)',
        '    _add_strip_colored(left_pts[steps], right_pts[steps], 0.06, Color(guideline_color.r, guideline_color.g, guideline_color.b, 0.85))',
        '    _guide_mesh.surface_end()',
        '',
        '',
        '## Ackermann trajectory point (ISO 8855 sign, matching 2D & 360° Top View).',
        'func _path_point(wheel_angle: float, offset: float, travelled: float) -> Vector2:',
        '    if absf(wheel_angle) < 0.004:',
        '        return Vector2(offset, travelled)',
        '    var radius := wheelbase_m / tan(wheel_angle)',
        '    var swept := travelled / radius',
        '    return Vector2(-radius + (radius + offset) * cos(swept), (radius + offset) * sin(swept))',
        '',
        '',
        'func _add_dashed_rung(a: Vector3, b: Vector3, width: float, col: Color) -> void:',
        '    var dashes := 7',
        '    for i in range(dashes):',
        '        var t0 := float(i) / float(dashes)',
        '        var t1 := (float(i) + 0.56) / float(dashes)',
        '        _add_strip_colored(a.lerp(b, t0), a.lerp(b, t1), width, col)',
        '',
        '',
        'func _add_strip_colored(from: Vector3, to: Vector3, width: float, col: Color) -> void:',
        '    var delta := to - from',
        '    var across := Vector3(-delta.z, 0.0, delta.x)',
        '    if across.length_squared() < 0.000001:',
        '        return',
        '    across = across.normalized() * width * 0.5',
        '    _add_colored_quad(from - across, from + across, to + across, to - across, col, col, col, col)',
        '',
        '',
        'func _add_colored_quad(a: Vector3, b: Vector3, c: Vector3, d: Vector3, ca: Color, cb: Color, cc: Color, cd: Color) -> void:',
        '    _guide_mesh.surface_set_color(ca)',
        '    _guide_mesh.surface_add_vertex(a)',
        '    _guide_mesh.surface_set_color(cb)',
        '    _guide_mesh.surface_add_vertex(b)',
        '    _guide_mesh.surface_set_color(cc)',
        '    _guide_mesh.surface_add_vertex(c)',
        '    _guide_mesh.surface_set_color(ca)',
        '    _guide_mesh.surface_add_vertex(a)',
        '    _guide_mesh.surface_set_color(cc)',
        '    _guide_mesh.surface_add_vertex(c)',
        '    _guide_mesh.surface_set_color(cd)',
        '    _guide_mesh.surface_add_vertex(d)',
      ),
      '',
      '',
      '## Loads the production 3D SUV glTF/GLB model, aligns its front to -Z, fits it to',
      '## car_width_m x car_length_m, and rests its wheels flush on y = 0.',
      'func _setup_car_model() -> bool:',
      '    var model: Node3D = null',
      '    if ResourceLoader.exists(CAR_GLB_PATH):',
      '        var packed := load(CAR_GLB_PATH) as PackedScene',
      '        if packed != null:',
      '            model = packed.instantiate() as Node3D',
      '    if model == null:',
      '        var abs_path := ProjectSettings.globalize_path(CAR_GLB_PATH)',
      '        if FileAccess.file_exists(abs_path):',
      '            var doc := GLTFDocument.new()',
      '            var state := GLTFState.new()',
      '            if doc.append_from_file(abs_path, state) == OK:',
      '                model = doc.generate_scene(state) as Node3D',
      '    if model == null:',
      '        return false',
      '    for child in _car_root.get_children():',
      '        if child is Node3D:',
      '            (child as Node3D).visible = false',
      '    var holder := Node3D.new()',
      '    holder.name = &"CarModel"',
      '    model.rotation.y = PI',
      '    holder.add_child(model)',
      '    _car_root.add_child(holder)',
      '    var bounds := _merged_aabb(model)',
      '    if bounds.size.x > 0.01 and bounds.size.z > 0.01:',
      '        var sx := car_width_m / bounds.size.x',
      '        var sz := car_length_m / bounds.size.z',
      '        var sy := (sx + sz) * 0.5',
      '        holder.scale = Vector3(sx, sy, sz)',
      '        var center := bounds.position + bounds.size * 0.5',
      '        holder.position = Vector3(center.x * sx, -bounds.position.y * sy, center.z * sz)',
      '    return true',
      '',
      '',
      'func _merged_aabb(node: Node) -> AABB:',
      '    var has_box := false',
      '    var total := AABB()',
      '    if node is MeshInstance3D:',
      '        var mi := node as MeshInstance3D',
      '        if mi.mesh != null:',
      '            total = mi.mesh.get_aabb()',
      '            has_box = true',
      '    for child in node.get_children():',
      '        var child_box := _merged_aabb(child)',
      '        if child_box.size != Vector3.ZERO:',
      '            total = child_box if not has_box else total.merge(child_box)',
      '            has_box = true',
      '    return total',
    ));
  }

  function view3dScene(spec, r) {
    const v = spec.view3d; const car = spec.vehicle; const guides = v.guidelines; const p = r.palette;
    const e = [S.script('res://features/view_3d/view_3d.gd')];
    const sub = [
      { type: 'Environment', id: 'Environment_world', props: ['background_mode = 1', `background_color = ${col(p.world)}`, 'ambient_light_source = 2', 'ambient_light_color = Color(0.92, 0.96, 1, 1)', 'ambient_light_energy = 0.45', 'tonemap_mode = 2'] },
      { type: 'StandardMaterial3D', id: 'Material_paint', props: ['vertex_color_use_as_albedo = true', 'metallic = 0.5', 'roughness = 0.34'] },
      { type: 'StandardMaterial3D', id: 'Material_tyre', props: ['albedo_color = Color(0.05, 0.05, 0.06, 1)', 'roughness = 0.9'] },
      { type: 'StandardMaterial3D', id: 'Material_carpet', props: ['transparency = 1', 'shading_mode = 0', 'albedo_color = Color(0.025, 0.03, 0.04, 0.9)'] },
      { type: 'CylinderMesh', id: 'Mesh_wheel', props: ['material = SubResource("Material_tyre")', 'top_radius = 0.34', 'bottom_radius = 0.34', 'height = 0.24', 'radial_segments = 24'] },
      { type: 'PlaneMesh', id: 'Mesh_carpet', props: ['material = SubResource("Material_carpet")', `size = Vector2(${num(car.width * 1.06)}, ${num(car.length * 1.04)})`] },
    ];
    const world = 'Card/ViewportContainer/Viewport/World';
    const wx = car.width / 2 - 0.13; const wz = car.wheelbase / 2;
    const wheel = (name, x, z) => ({ name, type: 'MeshInstance3D', parent: world + '/Car', props: [`transform = ${xform(0, 0, 90, x, 0.34, z)}`, 'mesh = SubResource("Mesh_wheel")'] });
    return tscn(e, sub, [
      { name: 'View3D', type: 'Control', props: ['layout_mode = 3', ...FULL, `script = ${ext(e, 'res://features/view_3d/view_3d.gd')}`] },
      { name: 'Card', type: 'Panel', parent: '.', props: ['clip_children = 2', 'layout_mode = 1', ...FULL, 'mouse_filter = 2', 'theme_type_variation = &"Mask"'] },
      { name: 'ViewportContainer', type: 'SubViewportContainer', parent: 'Card', props: ['layout_mode = 1', ...FULL, 'mouse_filter = 2', 'stretch = true'] },
      { name: 'Viewport', type: 'SubViewport', parent: 'Card/ViewportContainer', props: ['own_world_3d = true', 'handle_input_locally = false', 'msaa_3d = 2', 'size = Vector2i(1280, 720)', 'render_target_update_mode = 4'] },
      { name: 'World', type: 'Node3D', parent: 'Card/ViewportContainer/Viewport' },
      { name: 'Environment', type: 'WorldEnvironment', parent: world, props: ['environment = SubResource("Environment_world")'] },
      { name: 'Sun', type: 'DirectionalLight3D', parent: world, props: [`transform = ${xform(-48, 38, 0, 0, 7, 0)}`, 'light_energy = 0.92', 'shadow_enabled = true'] },
      { name: 'RimLight', type: 'DirectionalLight3D', parent: world, props: [`transform = ${xform(-32, -142, 0, 0, 5, 0)}`, 'light_color = Color(0.76, 0.88, 1, 1)', 'light_energy = 0.42'] },
      { name: 'Bowl', type: 'MeshInstance3D', parent: world, props: ['unique_name_in_owner = true'] },
      { name: 'Carpet', type: 'MeshInstance3D', parent: world, props: [`transform = ${xform(0, 0, 0, 0, 0.015, 0)}`, 'mesh = SubResource("Mesh_carpet")'] },
      guides && { name: 'Guidelines3D', type: 'MeshInstance3D', parent: world, props: ['unique_name_in_owner = true'] },
      { name: 'Car', type: 'Node3D', parent: world, props: ['unique_name_in_owner = true'] },
      { name: 'Body', type: 'MeshInstance3D', parent: world + '/Car', props: ['unique_name_in_owner = true', 'material_override = SubResource("Material_paint")'] },
      wheel('WheelFrontLeft', -wx, -wz), wheel('WheelFrontRight', wx, -wz), wheel('WheelRearLeft', -wx, wz), wheel('WheelRearRight', wx, wz),
      { name: 'Pivot', type: 'Node3D', parent: world, props: ['unique_name_in_owner = true', `transform = ${xform(0, 0, 0, 0, 0.6, 0)}`] },
      { name: 'Camera', type: 'Camera3D', parent: world + '/Pivot', props: ['unique_name_in_owner = true', `transform = ${xform(0, 0, 0, 0, 0, v.bowlRadius * 2.4)}`, 'current = true', 'fov = 42.0'] },
      { name: 'Edge', type: 'Panel', parent: '.', props: ['layout_mode = 1', ...FULL, 'mouse_filter = 2', 'theme_type_variation = &"Edge"'] },
      ...safeArea('.'),
      ...pill(r, 'Safe/Chrome', 'HintPill', 'Drag to orbit', 'bl'),
    ].filter(Boolean));
  }

  /* mirrors */

  function aroundScript(spec) {
    const t = spec.mirrors.aroundTrigger;
    return gd(block(
      'extends Control',
      '## Around view mirror: a band with the rear feed, flipped like a mirror. It',
      '## floats over the middle of one edge of the view, where a mirror would hang.',
      t === 'reverse' ? '## Opens on reverse gear, or when the shell pins it with set_active().' : t === 'always' ? '## Always shown.' : '## Opens when the shell pins it with set_active().',
      '',
      'var _pinned := false',
      '',
      '',
      'func _ready() -> void:',
      '    mouse_filter = Control.MOUSE_FILTER_IGNORE',
      t === 'reverse' && '    SignalHub.Vehicle.GearChanged.connect(_on_gear_changed)',
      '    _refresh()',
      '',
      '',
      '## Called by the shell when its button is toggled.',
      'func set_active(active: bool) -> void:',
      '    _pinned = active',
      '    _refresh()',
      t === 'reverse' && block('', '', 'func _on_gear_changed(_value: SignalEnums.Gear) -> void:', '    _refresh()'),
      '',
      '',
      'func _refresh() -> void:',
      t === 'reverse' ? '    visible = _pinned or SignalHub.Vehicle.Gear == SignalEnums.Gear.REVERSE'
        : t === 'always' ? '    visible = true' : '    visible = _pinned',
    ));
  }

  function aroundScene(spec, r) {
    const e = [S.script('res://features/around_mirror/around_mirror.gd'), S.script(CAMERA_VIEW)];
    const g = px(r, 16); const top = spec.mirrors.aroundPosition === 'top';
    const band = r.aroundBand;
    const at = top ? [`anchor_left = ${band.left}`, `anchor_right = ${band.right}`, 'anchor_bottom = 0.24', `offset_top = ${g}.0`, `offset_bottom = ${g}.0`]
      : [`anchor_left = ${band.left}`, 'anchor_top = 0.76', `anchor_right = ${band.right}`, 'anchor_bottom = 1.0', `offset_top = ${-g}.0`, `offset_bottom = ${-g}.0`];
    return tscn(e, [], [
      { name: 'AroundMirror', type: 'Control', props: ['layout_mode = 3', ...FULL, 'mouse_filter = 2', `script = ${ext(e, e[0].path)}`] },
      { name: 'Band', type: 'Panel', parent: '.', props: ['clip_children = 2', 'layout_mode = 1', 'anchors_preset = -1', ...at, 'grow_horizontal = 2', 'grow_vertical = 2', 'mouse_filter = 2', 'theme_type_variation = &"Mask"'] },
      { name: 'CameraView', type: 'Control', parent: 'Band', props: ['layout_mode = 1', ...FULL, 'mouse_filter = 2', `script = ${ext(e, e[1].path)}`, 'cam = 1', 'mirrored = true', 'focus = Vector2(0.5, 0.3)'] },
      { name: 'Frame', type: 'Panel', parent: 'Band', props: ['layout_mode = 1', ...FULL, 'mouse_filter = 2', 'theme_type_variation = &"Edge"'] },
      ...pill(r, 'Band', 'TitlePill', 'Around view mirror', 'tl'),
    ]);
  }

  function blindScript() {
    return gd(`
extends Control
## Blind view mirror: a window with the side camera of the active turn indicator.
## Opens with the indicator, or when the shell pins it with set_active().

@onready var _window: Control = %Window
@onready var _camera_view: CameraView = %CameraView
@onready var _title: Label = %Title

var _pinned := false
var _right := false


func _ready() -> void:
    mouse_filter = Control.MOUSE_FILTER_IGNORE
    SignalHub.Vehicle.TurnIndicatorChanged.connect(_on_indicator_changed)
    _on_indicator_changed(SignalHub.Vehicle.TurnIndicator)


## Called by the shell when its button is toggled.
func set_active(active: bool) -> void:
    _pinned = active
    _refresh()


func _on_indicator_changed(value: SignalEnums.TurnIndicator) -> void:
    if value != SignalEnums.TurnIndicator.OFF:
        _right = value == SignalEnums.TurnIndicator.RIGHT
    _refresh()


func _refresh() -> void:
    visible = _pinned or SignalHub.Vehicle.TurnIndicator != SignalEnums.TurnIndicator.OFF
    _window.anchor_left = 0.64 if _right else 0.02
    _window.anchor_right = 0.98 if _right else 0.36
    _camera_view.cam = SignalEnums.Cam.RIGHT if _right else SignalEnums.Cam.LEFT
    _title.text = "Right blind spot" if _right else "Left blind spot"
`);
  }

  function blindScene(r) {
    const e = [S.script('res://features/blind_mirror/blind_mirror.gd'), S.script(CAMERA_VIEW)];
    return tscn(e, [], [
      { name: 'BlindMirror', type: 'Control', props: ['layout_mode = 3', ...FULL, 'mouse_filter = 2', `script = ${ext(e, e[0].path)}`] },
      { name: 'Window', type: 'Panel', parent: '.', props: ['unique_name_in_owner = true', 'clip_children = 2', 'layout_mode = 1', 'anchors_preset = -1', 'anchor_left = 0.02', 'anchor_top = 0.32', 'anchor_right = 0.36', 'anchor_bottom = 0.84', 'grow_horizontal = 2', 'grow_vertical = 2', 'mouse_filter = 2', 'theme_type_variation = &"Mask"'] },
      { name: 'CameraView', type: 'Control', parent: 'Window', props: ['unique_name_in_owner = true', 'layout_mode = 1', ...FULL, 'mouse_filter = 2', `script = ${ext(e, e[1].path)}`, 'cam = 2', 'focus = Vector2(0.5, 0.3)'] },
      { name: 'Frame', type: 'Panel', parent: 'Window', props: ['layout_mode = 1', ...FULL, 'mouse_filter = 2', 'theme_type_variation = &"Frame"'] },
      ...pill(r, 'Window', 'TitlePill', 'Left blind spot', 'tl', ['unique_name_in_owner = true']).map((n, i) => (i === 1 ? { ...n, name: 'Title' } : n)),
    ]);
  }

  /* settings */

  function settingsScript(r) {
    const flags = r.flags.length > 0; const bright = r.anyCamera;
    return gd(block(
      'extends Control',
      '## Settings: runtime switches' + (bright ? ' and the camera brightness.' : '.') + ' Each check button carries the name',
      '## of the ViewSettings flag it edits in its "flag" metadata.',
      '',
      flags && '@onready var _list: VBoxContainer = %List',
      bright && '@onready var _brightness: HSlider = %Brightness',
      '@onready var _mock: CheckButton = %MockData',
      '@onready var _safe: MarginContainer = %Safe',
      '',
      '',
      'func _ready() -> void:',
      flags && block(
        '    for button in _flag_buttons():',
        '        var flag: StringName = button.get_meta(&"flag")',
        '        button.toggled.connect(_on_flag_toggled.bind(flag))',
      ),
      bright && block(
        '    _brightness.min_value = ViewSettings.BRIGHTNESS_MIN',
        '    _brightness.max_value = ViewSettings.BRIGHTNESS_MAX',
        '    _brightness.value_changed.connect(_on_brightness_changed)',
        '    _brightness.drag_ended.connect(_on_brightness_drag_ended)',
      ),
      r.hasSettings && '    ViewState.settings.changed.connect(_refresh)',
      r.hasSettings && '    _refresh()',
      '    _mock.set_pressed_no_signal(MockPlayer.enabled)',
      '    _mock.toggled.connect(_on_mock_toggled)',
      '    visibility_changed.connect(_claim_panel)',
      '    _claim_panel()',
      '',
      '',
      '## The shared vehicle panel shows no buttons while the settings are in front.',
      'func _claim_panel() -> void:',
      '    if is_visible_in_tree():',
      '        ViewState.panel.buttons = PanelState.Buttons.NONE',
      SAFE_FN,
      flags && block(
        '',
        '',
        'func _flag_buttons() -> Array[CheckButton]:',
        '    var buttons: Array[CheckButton] = []',
        '    for child in _list.get_children():',
        '        if child is CheckButton and child.has_meta(&"flag"):',
        '            buttons.append(child as CheckButton)',
        '    return buttons',
      ),
      r.hasSettings && block(
        '',
        '',
        '## Shows what the settings hold, also after they were changed elsewhere.',
        'func _refresh() -> void:',
        flags && '    for button in _flag_buttons():',
        flags && '        button.set_pressed_no_signal(ViewState.settings.get(button.get_meta(&"flag")))',
        bright && '    _brightness.set_value_no_signal(ViewState.settings.camera_brightness)',
      ),
      flags && block(
        '',
        '',
        'func _on_flag_toggled(pressed: bool, flag: StringName) -> void:',
        '    ViewState.settings.set(flag, pressed)',
        '    ViewState.settings.save()',
      ),
      bright && block(
        '',
        '',
        'func _on_brightness_changed(value: float) -> void:',
        '    ViewState.settings.camera_brightness = value',
        '',
        '',
        'func _on_brightness_drag_ended(_value_changed: bool) -> void:',
        '    ViewState.settings.save()',
      ),
      '',
      '',
      'func _on_mock_toggled(pressed: bool) -> void:',
      '    MockPlayer.enabled = pressed',
    ));
  }

  function settingsScene(r) {
    const e = [S.script('res://features/settings/settings.gd')];
    const chrome = 'Safe/Chrome'; const list = chrome + '/Card/Margin/List';
    const check = (name, text, flag) => ({ name, type: 'CheckButton', parent: list, props: [name === 'MockData' && 'unique_name_in_owner = true', 'layout_mode = 2', `text = "${text}"`, flag && `metadata/flag = &"${flag}"`] });
    return tscn(e, [], [
      { name: 'Settings', type: 'Control', props: ['layout_mode = 3', ...FULL, `script = ${ext(e, e[0].path)}`] },
      ...safeArea('.'),
      { name: 'Card', type: 'PanelContainer', parent: chrome, props: ['layout_mode = 1', 'anchors_preset = -1', 'anchor_left = 0.22', 'anchor_right = 0.78', 'anchor_bottom = 1.0', `offset_top = ${px(r, 16)}.0`, `offset_bottom = ${-px(r, 16)}.0`, 'grow_horizontal = 2', 'grow_vertical = 2', 'theme_type_variation = &"Card"'] },
      { name: 'Margin', type: 'MarginContainer', parent: chrome + '/Card', props: ['layout_mode = 2', ...margins(px(r, 28))] },
      { name: 'List', type: 'VBoxContainer', parent: chrome + '/Card/Margin', props: ['unique_name_in_owner = true', 'layout_mode = 2', `theme_override_constants/separation = ${px(r, 10)}`] },
      { name: 'Title', type: 'Label', parent: list, props: ['layout_mode = 2', 'theme_type_variation = &"Title"', 'text = "Settings"'] },
      ...r.flags.map((f) => check(f.id.split('_').map((w) => w[0].toUpperCase() + w.slice(1)).join(''), f.label, f.id)),
      r.anyCamera && { name: 'BrightnessRow', type: 'HBoxContainer', parent: list, props: ['layout_mode = 2', `theme_override_constants/separation = ${px(r, 18)}`] },
      r.anyCamera && { name: 'Lead', type: 'Control', parent: list + '/BrightnessRow', props: [`custom_minimum_size = Vector2(${px(r, 2)}, 0)`, 'layout_mode = 2'] },
      r.anyCamera && { name: 'Label', type: 'Label', parent: list + '/BrightnessRow', props: ['layout_mode = 2', 'size_flags_horizontal = 3', 'text = "Camera brightness"'] },
      r.anyCamera && { name: 'Brightness', type: 'HSlider', parent: list + '/BrightnessRow', props: ['unique_name_in_owner = true', `custom_minimum_size = Vector2(${px(r, 260)}, ${px(r, 48)})`, 'layout_mode = 2', 'size_flags_vertical = 4', 'tooltip_text = "Camera brightness"', 'min_value = 0.6', 'max_value = 1.4', 'step = 0.05', 'value = 1.0'] },
      r.anyCamera && { name: 'Trail', type: 'Control', parent: list + '/BrightnessRow', props: [`custom_minimum_size = Vector2(${px(r, 6)}, 0)`, 'layout_mode = 2'] },
      check('MockData', 'Mock data'),
    ].filter(Boolean));
  }

  /* early rear camera */

  function earlyRvcScript(r) {
    return gd(block(
      'extends Control',
      '## Early rear camera: while SignalHub.Camera.EarlyRvc is true, the rear camera',
      r.behavior.fill ? '## fills the whole display and nothing else is drawn: no dock, no vehicle' : '## is shown whole on the display and nothing else is drawn: no dock, no vehicle',
      '## panel, no top view, no guidelines.',
      '##',
      '## The scene shows and hides itself. The shell puts it above everything else',
      '## and hides the rest while it is up, so no button below it can be reached.',
      '',
      '',
      'func _ready() -> void:',
      '    SignalHub.Camera.EarlyRvcChanged.connect(_on_early_rvc_changed)',
      '    _on_early_rvc_changed(SignalHub.Camera.EarlyRvc)',
      '',
      '',
      'func _on_early_rvc_changed(value: bool) -> void:',
      '    visible = value',
    ));
  }

  function earlyRvcScene(r) {
    const e = [S.script('res://features/early_rvc/early_rvc.gd'), S.script(CAMERA_VIEW)];
    const fill = r.behavior.fill;
    return tscn(e, [], [
      { name: 'EarlyRvc', type: 'Control', props: ['layout_mode = 3', ...FULL, `script = ${ext(e, e[0].path)}`] },
      { name: 'Background', type: 'ColorRect', parent: '.', props: ['layout_mode = 1', ...FULL, 'mouse_filter = 2', 'color = Color(0, 0, 0, 1)'] },
      // filling a wider display crops the image, mostly from the top, so the ground behind the bumper stays in view
      fill && { name: 'CameraView', type: 'Control', parent: '.', props: ['layout_mode = 1', ...FULL, 'mouse_filter = 2', `script = ${ext(e, CAMERA_VIEW)}`, 'cam = 1', 'focus = Vector2(0.5, 0.75)'] },
      !fill && { name: 'Frame', type: 'AspectRatioContainer', parent: '.', props: ['layout_mode = 1', ...FULL, 'mouse_filter = 2', `ratio = ${num(CAMERA.aspect, 4)}`] },
      !fill && { name: 'CameraView', type: 'Control', parent: 'Frame', props: ['layout_mode = 2', 'mouse_filter = 2', `script = ${ext(e, CAMERA_VIEW)}`, 'cam = 1'] },
    ].filter(Boolean));
  }

  /* shell */

  function diagnosticsHudScript(r) {
    return gd(block(
      'extends PanelContainer',
      '## Engineering Diagnostics HUD (toggle with F12 or ViewState.toggle_diagnostics()).',
      '##',
      '## Displays live FPS, frame time, HMI state machine mode, camera pipeline health,',
      '## signal freshness, and recent fault ring-buffer entries.',
      '',
      'const MODE_NAMES := ["STANDBY", "OPEN", "REVERSE_HOLD", "EARLY_RVC", "DEGRADED"]',
      '',
      '@onready var _body: Label = %DiagBody',
      '',
      'var _accum := 0.0',
      '',
      '',
      'func _ready() -> void:',
      '    visible = ViewState.diagnostics_visible',
      '    ViewState.diagnostics_toggled.connect(func(v: bool) -> void: visible = v)',
      '',
      '',
      'func _process(delta: float) -> void:',
      '    if not visible:',
      '        return',
      '    _accum += delta',
      '    if _accum < 0.25:',
      '        return',
      '    _accum = 0.0',
      '    var fps := Engine.get_frames_per_second()',
      '    var frame_ms := (1000.0 / maxf(1.0, float(fps)))',
      '    var mode_name: String = MODE_NAMES[clampi(ViewState.mode, 0, MODE_NAMES.size() - 1)]',
      '    var lines: PackedStringArray = [',
      '        "SVS HMI DIAGNOSTICS  |  FPS: %d (%.1f ms)" % [fps, frame_ms],',
      '        "Mode: %s  |  Degraded: %s" % [mode_name, "YES" if ViewState.degraded else "NO"],',
      r.anyCamera && '        "Pipeline: %s" % (CameraPipeline.active_backend if has_node("/root/CameraPipeline") else "n/a"),',
      '    ]',
      '    if ViewState.degraded and not ViewState.degraded_reason.is_empty():',
      '        lines.append("Alert: %s" % ViewState.degraded_reason)',
      '    var history: PackedStringArray = SignalHub.GetFaultHistory()',
      '    if history.size() > 0:',
      '        lines.append("Recent Faults (%d):" % history.size())',
      '        var start := maxi(0, history.size() - 4)',
      '        for i in range(start, history.size()):',
      '            lines.append("  " + history[i])',
      '    _body.text = "\\n".join(lines)',
    ));
  }

  function diagnosticsHudScene(r) {
    const e = [S.script('res://common/diagnostics/diagnostics_hud.gd')];
    const pad = px(r, 14);
    const sub = [
      { type: 'StyleBoxFlat', id: 'StyleBoxFlat_diag', props: [`content_margin_left = ${pad}.0`, `content_margin_top = ${px(r, 10)}.0`, `content_margin_right = ${pad}.0`, `content_margin_bottom = ${px(r, 10)}.0`, 'bg_color = Color(0.03, 0.05, 0.08, 0.88)', 'border_width_left = 1', 'border_width_top = 1', 'border_width_right = 1', 'border_width_bottom = 1', 'border_color = Color(0.28, 0.56, 0.92, 0.55)', `corner_radius_top_left = ${px(r, 12)}`, `corner_radius_top_right = ${px(r, 12)}`, `corner_radius_bottom_right = ${px(r, 12)}`, `corner_radius_bottom_left = ${px(r, 12)}`] },
    ];
    return tscn(e, sub, [
      { name: 'DiagnosticsHud', type: 'PanelContainer', props: ['visible = false', 'layout_mode = 1', 'anchors_preset = 3', 'anchor_left = 1.0', 'anchor_top = 1.0', 'anchor_right = 1.0', 'anchor_bottom = 1.0', `offset_left = ${-px(r, 460)}.0`, `offset_top = ${-px(r, 200)}.0`, `offset_right = ${-px(r, 16)}.0`, `offset_bottom = ${-px(r, 16)}.0`, 'grow_horizontal = 0', 'grow_vertical = 0', 'mouse_filter = 2', 'theme_override_styles/panel = SubResource("StyleBoxFlat_diag")', `script = ${ext(e, e[0].path)}`] },
      { name: 'DiagBody', type: 'Label', parent: '.', props: ['unique_name_in_owner = true', 'layout_mode = 2', `theme_override_font_sizes/font_size = ${px(r, 14)}`, 'theme_override_colors/font_color = Color(0.84, 0.92, 1.0, 1.0)', 'text = "SVS HMI DIAGNOSTICS"'] },
    ]);
  }

  function shellScript(spec, r) {
    const dict = (list) => list.length ? block('{', list.map((f) => `    &"${f.id}": "res://features/${f.id}/${f.id}.tscn",`), '}') : '{}';
    const speed = r.has('vehicle.speed'); const gear = r.has('vehicle.gear'); const b = r.behavior;
    const banner = r.safety.degradedBanner;
    const hold = b.reverseHoldSec > 0;
    const diag = r.bridge.diagnosticsHud;
    return gd(block(
      'extends Control',
      '## Shell: the view area, the vehicle panel beside it, which every view shares,',
      '## the status bar above that panel, safety degraded banner, and the dock.',
      '##',
      '## ViewState drives the lifecycle state machine (STANDBY / OPEN / REVERSE_HOLD /',
      '## EARLY_RVC / DEGRADED). Features are addressed by scene path only so each can',
      '## ship in its own .pck pack without modifying this shell.',
      '',
      `const VIEWS := ${dict(r.views)}`,
      `const OVERLAYS := ${dict(r.overlays)}`,
      `const START_VIEW := &"${r.views.length ? r.views[0].id : ''}"`,
      'const PACK_DIR := "packs"',
      'const FADE_SECONDS := 0.18',
      '## Room the dock takes from each edge of the view area, in pixels: left, top,',
      '## right, bottom. Views keep their own buttons and labels inside it.',
      `const SAFE_MARGINS: Array[int] = [${r.layout.safe.left}, ${r.layout.safe.top}, ${r.layout.safe.right}, ${r.layout.safe.bottom}]`,
      gear && 'const GEARS := ["P", "R", "N", "D"]',
      r.early && '## The early rear camera, which covers the whole display while its signal is up.',
      r.early && 'const EARLY_RVC := "res://features/early_rvc/early_rvc.tscn"',
      diag && 'const DIAG_HUD := "res://common/diagnostics/diagnostics_hud.tscn"',
      '',
      '@onready var _stage: Control = %Stage',
      '@onready var _side: Control = %Side',
      '@onready var _dock: Control = %Dock',
      '@onready var _standby: Control = %Standby',
      '@onready var _open_button: Button = %OpenButton',
      '@onready var _view_host: Control = %ViewHost',
      '@onready var _overlay_host: Control = %OverlayHost',
      '@onready var _icons: BoxContainer = %Icons',
      '@onready var _clock: Label = %Clock',
      '@onready var _clock_timer: Timer = %ClockTimer',
      speed && '@onready var _speed: Label = %Speed',
      gear && '@onready var _gear: Label = %Gear',
      gear && '@onready var _gear_chip: PanelContainer = %GearChip',
      r.has('camera.fault') && '@onready var _cam_health: Label = %CamHealth',
      r.has('camera.fault') && '@onready var _cam_health_chip: PanelContainer = %CamHealthChip',
      banner && '@onready var _safety_banner: Control = %SafetyBanner',
      banner && '@onready var _safety_label: Label = %SafetyLabel',
      hold && '@onready var _hold_pill: Control = %HoldPill',
      hold && '@onready var _hold_label: Label = %HoldLabel',
      '',
      'var _views := {}',
      'var _overlays := {}',
      r.early && 'var _early: Control',
      '',
      '',
      'func _ready() -> void:',
      '    _load_feature_packs()',
      '    for id: StringName in OVERLAYS:',
      '        var overlay := _instantiate(OVERLAYS[id])',
      '        if overlay != null:',
      '            _overlay_host.add_child(overlay)',
      '            _overlays[id] = overlay',
      '    for button in _dock_buttons():',
      '        var id: StringName = button.get_meta(&"feature")',
      '        if VIEWS.has(id):',
      '            button.disabled = not ResourceLoader.exists(VIEWS[id])',
      '            button.pressed.connect(show_view.bind(id))',
      '        elif _overlays.has(id):',
      '            var overlay: Control = _overlays[id]',
      '            button.set_pressed_no_signal(overlay.visible)',
      '            button.toggled.connect(_on_overlay_toggled.bind(id))',
      '            overlay.visibility_changed.connect(_on_overlay_visibility_changed.bind(button, overlay))',
      '        else:',
      '            button.disabled = true',
      '    if VIEWS.has(START_VIEW):',
      '        show_view(START_VIEW)',
      '    _clock_timer.timeout.connect(_refresh_clock)',
      '    _refresh_clock()',
      speed && '    SignalHub.Vehicle.SpeedChanged.connect(_on_speed_changed)',
      speed && '    _on_speed_changed(SignalHub.Vehicle.Speed)',
      gear && '    SignalHub.Vehicle.GearChanged.connect(_on_gear_changed)',
      gear && '    _on_gear_changed(SignalHub.Vehicle.Gear)',
      r.has('camera.fault') && '    SignalHub.Camera.FaultChanged.connect(_on_camera_fault_changed)',
      r.has('camera.fault') && '    _refresh_cam_health()',
      r.early && block(
        '    if ResourceLoader.exists(EARLY_RVC):',
        '        _early = _instantiate(EARLY_RVC)',
        '        if _early != null:',
        '            add_child(_early)',
        '            _early.visibility_changed.connect(_refresh_layers)',
      ),
      diag && block(
        '    if ResourceLoader.exists(DIAG_HUD):',
        '        var hud_scene := load(DIAG_HUD) as PackedScene',
        '        if hud_scene != null:',
        '            var hud := hud_scene.instantiate() as Control',
        '            if hud != null:',
        '                add_child(hud)',
      ),
      '    _open_button.pressed.connect(ViewState.open_view)',
      '    ViewState.open_changed.connect(_on_open_changed)',
      '    ViewState.mode_changed.connect(_on_mode_changed)',
      '    ViewState.view_requested.connect(show_view)',
      hold && '    ViewState.hold_changed.connect(_on_hold_changed)',
      '    _refresh_layers()',
      banner && '    _refresh_safety_banner()',
      r.has('camera.fault') && block(
        '',
        '',
        'func _on_camera_fault_changed(_index: int, _faulted: bool) -> void:',
        '    _refresh_cam_health()',
        '',
        '',
        'func _refresh_cam_health() -> void:',
        '    var ok := 0',
        '    for i in SignalEnums.CAM_COUNT:',
        '        if not SignalHub.Camera.GetFault(i):',
        '            ok += 1',
        '    var box := _cam_health_chip.get_theme_stylebox(&"panel").duplicate() as StyleBoxFlat',
        '    if ok == SignalEnums.CAM_COUNT:',
        '        _cam_health.text = "●  4/4 CAM"',
        '        _cam_health.add_theme_color_override(&"font_color", Color(0.32, 0.90, 0.58))',
        '        if box != null:',
        '            box.bg_color = Color(0.06, 0.19, 0.12, 0.94)',
        '            box.border_color = Color(0.20, 0.78, 0.46, 0.50)',
        '            _cam_health_chip.add_theme_stylebox_override(&"panel", box)',
        '    else:',
        '        _cam_health.text = "▲  %d/%d FAULT" % [ok, SignalEnums.CAM_COUNT]',
        '        _cam_health.add_theme_color_override(&"font_color", Color(1.0, 0.44, 0.42))',
        '        if box != null:',
        '            box.bg_color = Color(0.28, 0.06, 0.08, 0.94)',
        '            box.border_color = Color(0.96, 0.30, 0.28, 0.72)',
        '            _cam_health_chip.add_theme_stylebox_override(&"panel", box)',
      ),
      diag && block(
        '',
        '',
        'func _unhandled_key_input(event: InputEvent) -> void:',
        '    if event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_F12:',
        '        ViewState.toggle_diagnostics()',
      ),
      '',
      '',
      r.early ? '## Shows the open view, the standby screen, or nothing but the early rear camera.' : '## Shows the open view or the standby screen.',
      'func _refresh_layers() -> void:',
      r.early ? '    var early: bool = _early != null and _early.visible' : false,
      r.early ? '    var shown: bool = ViewState.open and not early' : '    var shown: bool = ViewState.open',
      '    _stage.visible = shown',
      '    _side.visible = shown',
      '    _dock.visible = shown',
      r.early ? '    _standby.visible = not ViewState.open and not early' : '    _standby.visible = not ViewState.open',
      '    _open_button.disabled = not ViewState.can_open()',
      banner && '    _refresh_safety_banner()',
      '',
      '',
      'func _on_open_changed(_value: bool) -> void:',
      '    _refresh_layers()',
      '',
      '',
      'func _on_mode_changed(_mode: int) -> void:',
      banner ? '    _refresh_safety_banner()' : '    pass',
      banner && block(
        '',
        '',
        'func _refresh_safety_banner() -> void:',
        '    var show_banner: bool = ViewState.degraded and _stage.visible',
        '    _safety_banner.visible = show_banner',
        '    if show_banner:',
        '        _safety_label.text = "DEGRADED: %s  \u2014  Check surroundings directly" % ViewState.degraded_reason',
      ),
      hold && block(
        '',
        '',
        'func _on_hold_changed(remaining_sec: float) -> void:',
        '    _hold_pill.visible = remaining_sec > 0.05 and _stage.visible',
        '    if _hold_pill.visible:',
        '        _hold_label.text = "Hold  %.1fs" % remaining_sec',
      ),
      '',
      '',
      '## The buttons of the dock that stand for a feature.',
      'func _dock_buttons() -> Array[Button]:',
      '    var buttons: Array[Button] = []',
      '    for node in _icons.get_children():',
      '        if node is Button and node.has_meta(&"feature"):',
      '            buttons.append(node as Button)',
      '    return buttons',
      '',
      '',
      'func _refresh_clock() -> void:',
      '    var now := Time.get_time_dict_from_system()',
      '    var hour: int = now.hour % 12',
      '    _clock.text = "%d:%02d" % [12 if hour == 0 else hour, now.minute]',
      speed && block('', '', 'func _on_speed_changed(value: float) -> void:', '    _speed.text = "%d km/h" % roundi(value)', b.closeAboveSpeed && '    _open_button.disabled = not ViewState.can_open()'),
      gear && block(
        '',
        '',
        'func _on_gear_changed(value: SignalEnums.Gear) -> void:',
        '    _gear.text = GEARS[value]',
        '    if value == SignalEnums.Gear.REVERSE:',
        '        var rbox := StyleBoxFlat.new()',
        '        rbox.bg_color = Color(0.76, 0.14, 0.16, 1.0)',
        `        rbox.set_corner_radius_all(${px(r, 9)})`,
        '        _gear_chip.add_theme_stylebox_override(&"panel", rbox)',
        '        _gear.add_theme_color_override(&"font_color", Color(1, 1, 1, 1))',
        '    else:',
        '        _gear_chip.remove_theme_stylebox_override(&"panel")',
        '        _gear.remove_theme_color_override(&"font_color")',
        b.closeAboveSpeed && '    _open_button.disabled = not ViewState.can_open()',
      ),
      '',
      '',
      '## Shows one view and hides the others. Views are created on first use and fade in.',
      'func show_view(id: StringName) -> void:',
      '    if not VIEWS.has(id):',
      '        return',
      '    if not _views.has(id):',
      '        var created := _instantiate(VIEWS[id])',
      '        if created == null:',
      '            return',
      '        created.visible = false',
      '        _view_host.add_child(created)',
      '        if created.has_method(&"set_safe_margins"):',
      '            created.callv(&"set_safe_margins", SAFE_MARGINS)',
      '        _views[id] = created',
      '    for key: StringName in _views:',
      '        var view: Control = _views[key]',
      '        if key == id and not view.visible:',
      '            view.modulate.a = 0.0',
      '            view.visible = true',
      '            create_tween().tween_property(view, ^"modulate:a", 1.0, FADE_SECONDS)',
      '        elif key != id:',
      '            view.visible = false',
      '    for button in _dock_buttons():',
      '        var feature: StringName = button.get_meta(&"feature")',
      '        if VIEWS.has(feature):',
      '            button.set_pressed_no_signal(feature == id)',
      '',
      '',
      'func _on_overlay_toggled(pressed: bool, id: StringName) -> void:',
      '    var overlay: Control = _overlays[id]',
      '    if overlay.has_method(&"set_active"):',
      '        overlay.call(&"set_active", pressed)',
      '',
      '',
      'func _on_overlay_visibility_changed(button: Button, overlay: Control) -> void:',
      '    button.set_pressed_no_signal(overlay.visible)',
      '',
      '',
      'func _instantiate(path: String) -> Control:',
      '    if not ResourceLoader.exists(path):',
      '        push_warning("Feature scene missing: %s" % path)',
      '        return null',
      '    var scene := load(path) as PackedScene',
      '    if scene == null:',
      '        return null',
      '    var node := scene.instantiate() as Control',
      '    if node != null:',
      '        node.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)',
      '    return node',
      '',
      '',
      '## Loads every feature pack found in the "packs" folder beside the executable.',
      'func _load_feature_packs() -> void:',
      '    var dir := OS.get_executable_path().get_base_dir().path_join(PACK_DIR)',
      '    if not DirAccess.dir_exists_absolute(dir):',
      '        return',
      '    for file in DirAccess.get_files_at(dir):',
      '        if file.get_extension() == "pck" and not ProjectSettings.load_resource_pack(dir.path_join(file)):',
      '            push_warning("Could not load feature pack: %s" % file)',
    ));
  }

  function shellScene(spec, r) {
    const e = [S.script('res://shell/main.gd'), S.scene('res://common/car/vehicle_panel.tscn'), S.tex('res://common/icons/video.svg'), ...r.features.map((f) => S.tex(`res://common/icons/${f.id}.svg`))];
    const b = r.behavior;
    const banner = r.safety.degradedBanner;
    const hold = b.reverseHoldSec > 0;
    const hint = b.openOnReverse && b.closeAboveSpeed ? `It opens in reverse gear and closes above ${b.closeSpeed} km/h.`
      : b.openOnReverse ? 'It opens in reverse gear.' : b.closeAboveSpeed ? `It closes above ${b.closeSpeed} km/h.` : 'Open it with the button below.';
    const lay = r.layout; const vertical = lay.vertical; const p = r.palette;
    const speed = r.has('vehicle.speed'); const gear = r.has('vehicle.gear');
    // every block gets its exact rectangle on the display — strictly aligned 16px outer frame
    const at = (b) => ['layout_mode = 0', `offset_left = ${b.x}.0`, `offset_top = ${b.y}.0`, `offset_right = ${b.x + b.w}.0`, `offset_bottom = ${b.y + b.h}.0`];
    const button = (f) => ({ name: f.node + 'Button', type: 'Button', parent: 'Dock/Icons', props: [`custom_minimum_size = Vector2(${px(r, 84)}, ${px(r, 82)})`, 'layout_mode = 2', `tooltip_text = "${f.title}"`, `theme_type_variation = &"${f.kind === 'overlay' ? 'DockToggle' : 'DockButton'}"`, 'toggle_mode = true', `text = "${f.short}"`, `icon = ${ext(e, `res://common/icons/${f.id}.svg`)}`, 'icon_alignment = 1', 'vertical_icon_alignment = 0', `metadata/feature = &"${f.id}"`] });
    const settings = r.features.find((f) => f.id === 'settings');
    const side = lay.side;
    const sub = [
      { type: 'StyleBoxFlat', id: 'StyleBoxFlat_status', props: [`content_margin_left = ${px(r, 16)}.0`, `content_margin_top = ${px(r, 6)}.0`, `content_margin_right = ${px(r, 12)}.0`, `content_margin_bottom = ${px(r, 6)}.0`, `bg_color = ${col(p.surface)}`, 'border_width_left = 1', 'border_width_top = 1', 'border_width_right = 1', 'border_width_bottom = 1', `border_color = ${col(p.edge, p.edgeAlpha)}`, `corner_radius_top_left = ${px(r, 14)}`, `corner_radius_top_right = ${px(r, 14)}`, `corner_radius_bottom_right = ${px(r, 14)}`, `corner_radius_bottom_left = ${px(r, 14)}`] },
      { type: 'StyleBoxFlat', id: 'StyleBoxFlat_cam_pill', props: [`content_margin_left = ${px(r, 10)}.0`, `content_margin_top = ${px(r, 4)}.0`, `content_margin_right = ${px(r, 10)}.0`, `content_margin_bottom = ${px(r, 4)}.0`, 'bg_color = Color(0.08, 0.22, 0.14, 0.92)', 'border_width_left = 1', 'border_width_top = 1', 'border_width_right = 1', 'border_width_bottom = 1', 'border_color = Color(0.22, 0.72, 0.44, 0.45)', `corner_radius_top_left = ${px(r, 10)}`, `corner_radius_top_right = ${px(r, 10)}`, `corner_radius_bottom_right = ${px(r, 10)}`, `corner_radius_bottom_left = ${px(r, 10)}`] },
    ];
    if (banner) {
      sub.push({ type: 'StyleBoxFlat', id: 'StyleBoxFlat_safety', props: [`content_margin_left = ${px(r, 16)}.0`, `content_margin_top = ${px(r, 8)}.0`, `content_margin_right = ${px(r, 16)}.0`, `content_margin_bottom = ${px(r, 8)}.0`, 'bg_color = Color(0.68, 0.11, 0.12, 0.94)', 'border_width_left = 1', 'border_width_top = 1', 'border_width_right = 1', 'border_width_bottom = 1', 'border_color = Color(1.0, 0.36, 0.34, 0.75)', `corner_radius_top_left = ${px(r, 12)}`, `corner_radius_top_right = ${px(r, 12)}`, `corner_radius_bottom_right = ${px(r, 12)}`, `corner_radius_bottom_left = ${px(r, 12)}`] });
    }
    if (hold) {
      sub.push({ type: 'StyleBoxFlat', id: 'StyleBoxFlat_hold', props: [`content_margin_left = ${px(r, 12)}.0`, `content_margin_top = ${px(r, 6)}.0`, `content_margin_right = ${px(r, 12)}.0`, `content_margin_bottom = ${px(r, 6)}.0`, 'bg_color = Color(0.05, 0.10, 0.20, 0.88)', 'border_width_left = 1', 'border_width_top = 1', 'border_width_right = 1', 'border_width_bottom = 1', 'border_color = Color(0.23, 0.51, 0.98, 0.65)', `corner_radius_top_left = ${px(r, 12)}`, `corner_radius_top_right = ${px(r, 12)}`, `corner_radius_bottom_right = ${px(r, 12)}`, `corner_radius_bottom_left = ${px(r, 12)}`] });
    }
    return tscn(e, sub, [
      { name: 'Main', type: 'Control', props: ['layout_mode = 3', ...FULL, `script = ${ext(e, e[0].path)}`] },
      { name: 'Background', type: 'ColorRect', parent: '.', props: ['layout_mode = 1', ...FULL, `color = ${col(p.bg)}`] },
      { name: 'ClockTimer', type: 'Timer', parent: '.', props: ['unique_name_in_owner = true', 'autostart = true'] },
      // Column 2: main camera stage card (strictly flush top/bottom with Dock & Side)
      { name: 'Stage', type: 'Control', parent: '.', props: ['unique_name_in_owner = true', ...at(lay.stage)] },
      { name: 'ViewHost', type: 'Control', parent: 'Stage', props: ['unique_name_in_owner = true', 'layout_mode = 1', ...FULL] },
      { name: 'OverlayHost', type: 'Control', parent: 'Stage', props: ['unique_name_in_owner = true', 'layout_mode = 1', ...FULL.slice(0, 3), `offset_left = ${lay.safe.left}.0`, `offset_top = ${lay.safe.top}.0`, `offset_right = ${-lay.safe.right}.0`, `offset_bottom = ${-lay.safe.bottom}.0`, ...FULL.slice(3), 'mouse_filter = 2'] },
      // high-contrast safety degraded banner anchored cleanly inside Stage bottom margins
      banner && { name: 'SafetyBanner', type: 'PanelContainer', parent: 'Stage', props: ['unique_name_in_owner = true', 'visible = false', 'layout_mode = 1', 'anchors_preset = 12', 'anchor_top = 1.0', 'anchor_right = 1.0', 'anchor_bottom = 1.0', `offset_left = ${px(r, 16)}.0`, `offset_top = ${-px(r, 58)}.0`, `offset_right = ${-px(r, 16)}.0`, `offset_bottom = ${-px(r, 16)}.0`, 'grow_horizontal = 2', 'grow_vertical = 0', 'mouse_filter = 2', 'theme_override_styles/panel = SubResource("StyleBoxFlat_safety")'] },
      banner && { name: 'SafetyLabel', type: 'Label', parent: 'Stage/SafetyBanner', props: ['unique_name_in_owner = true', 'layout_mode = 2', 'size_flags_horizontal = 3', 'theme_override_colors/font_color = Color(1, 1, 1, 1)', 'text = "DEGRADED: Check surroundings directly"', 'horizontal_alignment = 1', 'text_overrun_behavior = 3'] },
      hold && { name: 'HoldPill', type: 'PanelContainer', parent: 'Stage', props: ['unique_name_in_owner = true', 'visible = false', 'layout_mode = 1', 'anchors_preset = 1', 'anchor_left = 1.0', 'anchor_right = 1.0', `offset_left = ${-px(r, 148)}.0`, `offset_top = ${px(r, 66)}.0`, `offset_right = ${-px(r, 16)}.0`, `offset_bottom = ${px(r, 102)}.0`, 'grow_horizontal = 0', 'mouse_filter = 2', 'theme_override_styles/panel = SubResource("StyleBoxFlat_hold")'] },
      hold && { name: 'HoldLabel', type: 'Label', parent: 'Stage/HoldPill', props: ['unique_name_in_owner = true', 'layout_mode = 2', 'theme_type_variation = &"PillLabel"', 'theme_override_colors/font_color = Color(0.86, 0.94, 1, 1)', 'text = "Hold  4.0s"', 'horizontal_alignment = 1'] },
      // Column 3: matte carbon telemetry header card + 360° stitched top-view vehicle panel
      { name: 'Side', type: 'VBoxContainer', parent: '.', props: ['unique_name_in_owner = true', ...at(side), `theme_override_constants/separation = ${px(r, 12)}`] },
      { name: 'StatusCard', type: 'PanelContainer', parent: 'Side', props: [`custom_minimum_size = Vector2(0, ${px(r, 48)})`, 'layout_mode = 2', 'theme_override_styles/panel = SubResource("StyleBoxFlat_status")'] },
      { name: 'StatusBar', type: 'HBoxContainer', parent: 'Side/StatusCard', props: ['layout_mode = 2', `theme_override_constants/separation = ${px(r, 12)}`] },
      { name: 'Clock', type: 'Label', parent: 'Side/StatusCard/StatusBar', props: ['unique_name_in_owner = true', 'layout_mode = 2', 'size_flags_horizontal = 3', 'theme_type_variation = &"Clock"', 'text = "7:15"', 'vertical_alignment = 1'] },
      r.has('camera.fault') && { name: 'CamHealthChip', type: 'PanelContainer', parent: 'Side/StatusCard/StatusBar', props: ['unique_name_in_owner = true', 'layout_mode = 2', 'size_flags_vertical = 4', 'theme_override_styles/panel = SubResource("StyleBoxFlat_cam_pill")'] },
      r.has('camera.fault') && { name: 'CamHealth', type: 'Label', parent: 'Side/StatusCard/StatusBar/CamHealthChip', props: ['unique_name_in_owner = true', 'layout_mode = 2', `theme_override_font_sizes/font_size = ${px(r, 13)}`, 'text = "●  4/4 CAM"', 'vertical_alignment = 1'] },
      speed && { name: 'Speed', type: 'Label', parent: 'Side/StatusCard/StatusBar', props: ['unique_name_in_owner = true', 'layout_mode = 2', 'theme_type_variation = &"Status"', 'text = "0 km/h"', 'vertical_alignment = 1'] },
      gear && { name: 'GearChip', type: 'PanelContainer', parent: 'Side/StatusCard/StatusBar', props: ['unique_name_in_owner = true', `custom_minimum_size = Vector2(${px(r, 34)}, ${px(r, 30)})`, 'layout_mode = 2', 'size_flags_vertical = 4', 'theme_type_variation = &"Chip"'] },
      gear && { name: 'Gear', type: 'Label', parent: 'Side/StatusCard/StatusBar/GearChip', props: ['unique_name_in_owner = true', 'layout_mode = 2', 'theme_type_variation = &"ChipText"', 'text = "P"', 'horizontal_alignment = 1', 'vertical_alignment = 1'] },
      { name: 'VehiclePanel', parent: 'Side', instance: ext(e, 'res://common/car/vehicle_panel.tscn'), props: ['layout_mode = 2', 'size_flags_vertical = 3'] },
      // Column 1: dedicated sleek Tesla vertical dock rail
      { name: 'Dock', type: 'PanelContainer', parent: '.', props: ['unique_name_in_owner = true', ...at(lay.dock), 'theme_type_variation = &"Dock"'] },
      { name: 'Icons', type: 'BoxContainer', parent: 'Dock', props: ['unique_name_in_owner = true', 'layout_mode = 2', `theme_override_constants/separation = ${px(r, 8)}`, `vertical = ${vertical}`] },
      ...r.features.filter((f) => f !== settings).map(button),
      settings && { name: 'Spacer', type: 'Control', parent: 'Dock/Icons', props: ['layout_mode = 2', vertical ? 'size_flags_vertical = 3' : 'size_flags_horizontal = 3', 'mouse_filter = 2'] },
      settings && { name: 'Divider', type: 'ColorRect', parent: 'Dock/Icons', props: [`custom_minimum_size = Vector2(${vertical ? 0 : px(r, 1)}, ${vertical ? px(r, 1) : 0})`, 'layout_mode = 2', 'mouse_filter = 2', `color = ${col(p.line)}`] },
      settings && button(settings),
      // what is left on the display while the surround view is closed
      { name: 'Standby', type: 'CenterContainer', parent: '.', props: ['unique_name_in_owner = true', 'visible = false', 'layout_mode = 1', ...FULL] },
      { name: 'Column', type: 'VBoxContainer', parent: 'Standby', props: ['layout_mode = 2', `theme_override_constants/separation = ${px(r, 12)}`] },
      { name: 'Icon', type: 'TextureRect', parent: 'Standby/Column', props: [`modulate = ${col(p.dim)}`, `custom_minimum_size = Vector2(${px(r, 60)}, ${px(r, 60)})`, 'layout_mode = 2', 'size_flags_horizontal = 4', `texture = ${ext(e, 'res://common/icons/video.svg')}`, 'expand_mode = 1', 'stretch_mode = 5'] },
      { name: 'Title', type: 'Label', parent: 'Standby/Column', props: ['layout_mode = 2', 'theme_type_variation = &"Title"', 'text = "Surround view is closed"', 'horizontal_alignment = 1'] },
      { name: 'Hint', type: 'Label', parent: 'Standby/Column', props: ['layout_mode = 2', 'theme_type_variation = &"Dim"', `text = "${hint}"`, 'horizontal_alignment = 1'] },
      { name: 'Gap', type: 'Control', parent: 'Standby/Column', props: [`custom_minimum_size = Vector2(0, ${px(r, 8)})`, 'layout_mode = 2'] },
      { name: 'OpenButton', type: 'Button', parent: 'Standby/Column', props: ['unique_name_in_owner = true', 'layout_mode = 2', 'size_flags_horizontal = 4', 'text = "Open camera view"'] },
    ].filter(Boolean));
  }

  /* ------------------------------------------------------------------ project files */

  function projectGodot(spec, r) {
    const renderer = r.deploy.renderer || 'gl_compatibility';
    const featureTag = renderer === 'mobile' ? 'Mobile' : renderer === 'forward_plus' ? 'Forward Plus' : 'GL Compatibility';
    return block(
      '; Engine configuration file.',
      "; It's best edited using the editor UI and not directly,",
      '; since the parameters that go here are not all obvious.',
      ';',
      '; Format:',
      ';   [section] ; section goes between []',
      ';   param=value ; assign values to parameters',
      '',
      'config_version=5',
      '',
      '[application]',
      '',
      `config/name="${r.name}"`,
      `config/version="${r.deploy.version}"`,
      `config/description="Production surround view HMI (${r.deploy.packageId}) generated by SVS HMI Studio ${VERSION}."`,
      'run/main_scene="res://shell/main.tscn"',
      `config/features=PackedStringArray("${GODOT_MIN}", "C#", "${featureTag}")`,
      'config/icon="res://icon.svg"',
      '',
      '[autoload]',
      '',
      'HmiTheme="*res://common/theme/theme_fonts.gd"',
      'SignalHub="*res://common/signals/SignalHub.cs"',
      r.anyCamera && 'CameraPipeline="*res://common/camera/camera_pipeline.gd"',
      'ViewState="*res://common/state/view_state.gd"',
      'MockPlayer="*res://common/mock/mock_player.gd"',
      '',
      '[display]',
      '',
      `window/size/viewport_width=${spec.project.width}`,
      `window/size/viewport_height=${spec.project.height}`,
      'window/stretch/mode="canvas_items"',
      'window/stretch/aspect="keep"',
      '',
      '[dotnet]',
      '',
      `project/assembly_name="${r.assembly}"`,
      '',
      '[gui]',
      '',
      'theme/custom="res://common/theme/hmi_theme.tres"',
      `theme/default_theme_scale=${num(1.5 * r.unit, 2)}`,
      '',
      '[rendering]',
      '',
      `renderer/rendering_method="${renderer}"`,
      `renderer/rendering_method.mobile="${renderer}"`,
      `environment/defaults/default_clear_color=${col(r.palette.bg)}`,
      '',
    );
  }

  function themeTres(spec, r) {
    const p = r.palette; const u = (v) => px(r, v);
    const subs = [];
    const flat = (id, o) => subs.push({ type: 'StyleBoxFlat', id, props: [
      o.margin && [`content_margin_left = ${o.margin[0]}.0`, `content_margin_top = ${o.margin[1]}.0`, `content_margin_right = ${o.margin[2] === undefined ? o.margin[0] : o.margin[2]}.0`, `content_margin_bottom = ${o.margin[1]}.0`],
      `bg_color = ${col(o.bg || [0, 0, 0], o.alpha === undefined ? 1 : o.alpha)}`,
      o.center === false && 'draw_center = false',
      o.border && [`border_width_left = ${o.border}`, `border_width_top = ${o.border}`, `border_width_right = ${o.border}`, `border_width_bottom = ${o.border}`, `border_color = ${col(o.borderColor, o.borderAlpha === undefined ? 1 : o.borderAlpha)}`],
      o.radius && [`corner_radius_top_left = ${o.radius}`, `corner_radius_top_right = ${o.radius}`, `corner_radius_bottom_right = ${o.radius}`, `corner_radius_bottom_left = ${o.radius}`],
      o.shadow && [`shadow_color = ${col(o.shadowColor || [0, 0, 0], o.shadow[0])}`, `shadow_size = ${o.shadow[1]}`, `shadow_offset = Vector2(0, ${o.shadow[2]})`],
    ].flat(Infinity).filter(Boolean) });
    const black = [0.02, 0.025, 0.035]; const white = [1, 1, 1];
    const edge = { border: u(1), borderColor: p.edge, borderAlpha: p.edgeAlpha };
    const lift = p.shadow ? { shadow: [p.shadow, u(14), u(5)] } : {};
    flat('Box_button', { bg: p.raised, ...edge, radius: u(12), margin: [u(16), u(10)] });
    flat('Box_button_hover', { bg: p.line, ...edge, radius: u(12), margin: [u(16), u(10)] });
    flat('Box_button_pressed', { bg: p.accent, radius: u(12), margin: [u(16), u(10)] });
    flat('Box_card', { bg: p.surface, ...edge, radius: u(16), ...lift });
    flat('Box_dock', { bg: p.surface, alpha: 1, ...edge, radius: u(16), margin: [u(8), u(10)], ...lift });
    flat('Box_dock_idle', { bg: p.raised, alpha: 0, radius: u(12) });
    flat('Box_dock_hover', { bg: p.raised, alpha: 0.72, radius: u(12) });
    // Tesla active dock tile: crisp 3px electric-blue left accent bar + subtle dark-blue fill, zero blurry glow
    subs.push({
      type: 'StyleBoxFlat', id: 'Box_dock_pressed', props: [
        `bg_color = ${col(p.active, 0.92)}`,
        `border_width_left = ${u(3)}`,
        'border_width_top = 0',
        'border_width_right = 0',
        'border_width_bottom = 0',
        `border_color = ${col(p.accent, 1.0)}`,
        `corner_radius_top_left = ${u(4)}`,
        `corner_radius_top_right = ${u(12)}`,
        `corner_radius_bottom_right = ${u(12)}`,
        `corner_radius_bottom_left = ${u(4)}`,
      ],
    });
    flat('Box_dock_on', { bg: p.raised, border: u(1), borderColor: p.accent, borderAlpha: 0.55, radius: u(12) });
    flat('Box_glass', { bg: black, alpha: 0.78, border: u(1), borderColor: white, borderAlpha: 0.12, radius: u(12), margin: [u(14), u(6)] });
    flat('Box_select', { bg: black, alpha: 0.78, border: u(1), borderColor: white, borderAlpha: 0.12, radius: u(12), margin: [u(44), u(6), u(14)] });
    flat('Box_select_hover', { bg: black, alpha: 0.9, border: u(1), borderColor: white, borderAlpha: 0.22, radius: u(12), margin: [u(44), u(6), u(14)] });
    flat('Box_popup', { bg: p.surface, ...edge, radius: u(14), margin: [u(8), u(8)], shadow: [0.45, u(16), u(6)] });
    flat('Box_popup_hover', { bg: p.accent, alpha: 0.22, radius: u(10) });
    flat('Box_icon', { bg: black, alpha: 0.78, border: u(1), borderColor: white, borderAlpha: 0.16, radius: u(22) });
    flat('Box_icon_hover', { bg: p.raised, border: u(1), borderColor: white, borderAlpha: 0.28, radius: u(22) });
    flat('Box_icon_pressed', { bg: p.accent, border: u(1), borderColor: white, borderAlpha: 0.35, radius: u(22) });
    flat('Box_chip', { bg: p.raised, border: u(1), borderColor: white, borderAlpha: 0.18, radius: u(8), margin: [u(8), u(2)] });
    flat('Box_mask', { bg: black, radius: u(16) });
    flat('Box_edge', { center: false, border: u(1), borderColor: white, borderAlpha: 0.09, radius: u(16) });
    flat('Box_frame', { center: false, border: u(2), borderColor: p.accent, radius: u(16) });
    // controls that sit on the camera image are sleek matte dark glass in both themes
    flat('Box_tool', { bg: black, alpha: 0.78, border: u(1), borderColor: white, borderAlpha: 0.12, radius: u(12), margin: [u(10), u(8)] });
    flat('Box_tool_hover', { bg: black, alpha: 0.9, border: u(1), borderColor: white, borderAlpha: 0.22, radius: u(12), margin: [u(10), u(8)] });
    flat('Box_tool_pressed', { bg: p.accent, radius: u(12), margin: [u(10), u(8)] });
    flat('Box_glass_card', { bg: black, alpha: 0.88, border: u(1), borderColor: white, borderAlpha: 0.12, radius: u(16), margin: [u(20), u(14)], shadow: [0.35, u(14), u(5)] });
    flat('Box_track', { bg: p.dim, alpha: 0.38, radius: u(3), margin: [0, u(3)] });
    flat('Box_track_glass', { bg: white, alpha: 0.26, radius: u(3), margin: [0, u(3)] });
    flat('Box_track_fill', { bg: p.accent, radius: u(3), margin: [0, u(3)] });
    subs.push({ type: 'StyleBoxEmpty', id: 'Box_none', props: [] });
    const out = [`[gd_resource type="Theme" load_steps=${subs.length + 1} format=3]`, ''];
    subs.forEach((s) => out.push(`[sub_resource type="${s.type}" id="${s.id}"]`, ...s.props, ''));
    const fs = Math.round(spec.project.height / 30);
    const sr = (id) => `SubResource("${id}")`;
    const states = (type, normal, hover, pressed) => [
      `${type}/styles/normal = ${sr(normal)}`, `${type}/styles/hover = ${sr(hover)}`, `${type}/styles/pressed = ${sr(pressed)}`,
      `${type}/styles/hover_pressed = ${sr(pressed)}`, `${type}/styles/disabled = ${sr(normal)}`, `${type}/styles/focus = ${sr('Box_none')}`,
    ];
    const ink = (type, normal, hover, pressed) => ['font', 'icon'].flatMap((k) => [
      `${type}/colors/${k}_${k === 'font' ? 'color' : 'normal_color'} = ${col(normal)}`, `${type}/colors/${k}_hover_color = ${col(hover)}`, `${type}/colors/${k}_focus_color = ${col(normal)}`,
      `${type}/colors/${k}_pressed_color = ${col(pressed)}`, `${type}/colors/${k}_hover_pressed_color = ${col(pressed)}`, `${type}/colors/${k}_disabled_color = ${col(normal, 0.4)}`,
    ]);
    out.push(
      '[resource]',
      `default_font_size = ${fs}`,
      ...ink('Button', p.text, p.text, white), ...states('Button', 'Box_button', 'Box_button_hover', 'Box_button_pressed'),
      'CameraSelect/base_type = &"OptionButton"',
      ...ink('CameraSelect', white, white, white), ...states('CameraSelect', 'Box_select', 'Box_select_hover', 'Box_select_hover'),
      `CameraSelect/constants/arrow_margin = ${u(14)}`, `CameraSelect/constants/h_separation = ${u(8)}`, `CameraSelect/font_sizes/font_size = ${Math.round(fs * 0.78)}`,
      'Card/base_type = &"PanelContainer"', `Card/styles/panel = ${sr('Box_card')}`,
      ...ink('CheckButton', p.text, p.text, p.text), ...states('CheckButton', 'Box_button', 'Box_button_hover', 'Box_button'),
      `CheckButton/styles/hover_pressed = ${sr('Box_button_hover')}`, `CheckButton/constants/h_separation = ${u(12)}`,
      'Chip/base_type = &"PanelContainer"', `Chip/styles/panel = ${sr('Box_chip')}`,
      'ChipText/base_type = &"Label"', `ChipText/colors/font_color = ${col(p.text)}`, `ChipText/font_sizes/font_size = ${Math.round(fs * 0.76)}`,
      'Clock/base_type = &"Label"', `Clock/colors/font_color = ${col(p.text)}`, `Clock/font_sizes/font_size = ${Math.round(fs * 0.96)}`,
      'Dim/base_type = &"Label"', `Dim/colors/font_color = ${col(p.dim)}`, `Dim/font_sizes/font_size = ${Math.round(fs * 0.74)}`,
      'Dock/base_type = &"PanelContainer"', `Dock/styles/panel = ${sr('Box_dock')}`,
      'DockButton/base_type = &"Button"',
      ...ink('DockButton', p.dim, p.text, white), ...states('DockButton', 'Box_dock_idle', 'Box_dock_hover', 'Box_dock_pressed'),
      `DockButton/constants/icon_max_width = ${u(28)}`, `DockButton/constants/h_separation = ${u(4)}`, `DockButton/font_sizes/font_size = ${Math.round(fs * 0.62)}`,
      'DockToggle/base_type = &"DockButton"',
      ...['font', 'icon'].flatMap((k) => [`DockToggle/colors/${k}_pressed_color = ${col(p.accent)}`, `DockToggle/colors/${k}_hover_pressed_color = ${col(p.accent)}`]),
      `DockToggle/styles/pressed = ${sr('Box_dock_on')}`, `DockToggle/styles/hover_pressed = ${sr('Box_dock_on')}`,
      'Edge/base_type = &"Panel"', `Edge/styles/panel = ${sr('Box_edge')}`,
      'Frame/base_type = &"Panel"', `Frame/styles/panel = ${sr('Box_frame')}`,
      'GlassCard/base_type = &"PanelContainer"', `GlassCard/styles/panel = ${sr('Box_glass_card')}`,
      'GlassIcon/base_type = &"Button"',
      ...ink('GlassIcon', white, white, white), ...states('GlassIcon', 'Box_tool', 'Box_tool_hover', 'Box_tool_pressed'),
      `GlassIcon/constants/icon_max_width = ${u(20)}`,
      'GlassPill/base_type = &"PanelContainer"', `GlassPill/styles/panel = ${sr('Box_glass')}`,
      'GlassSlider/base_type = &"HSlider"', `GlassSlider/styles/slider = ${sr('Box_track_glass')}`,
      'GlassSwitch/base_type = &"CheckButton"',
      ...ink('GlassSwitch', white, white, white), ...states('GlassSwitch', 'Box_none', 'Box_none', 'Box_none'),
      `GlassSwitch/font_sizes/font_size = ${Math.round(fs * 0.78)}`,
      `HSlider/styles/slider = ${sr('Box_track')}`, `HSlider/styles/grabber_area = ${sr('Box_track_fill')}`, `HSlider/styles/grabber_area_highlight = ${sr('Box_track_fill')}`,
      `Label/colors/font_color = ${col(p.text)}`,
      'Mask/base_type = &"Panel"', `Mask/styles/panel = ${sr('Box_mask')}`,
      'PanelIcon/base_type = &"Button"',
      ...ink('PanelIcon', p.text, white, white), ...states('PanelIcon', 'Box_icon', 'Box_icon_hover', 'Box_icon_pressed'),
      `PanelIcon/constants/icon_max_width = ${u(20)}`,
      'PillLabel/base_type = &"Label"', 'PillLabel/colors/font_color = Color(1, 1, 1, 1)', `PillLabel/font_sizes/font_size = ${Math.round(fs * 0.76)}`,
      `PopupMenu/colors/font_color = ${col(p.text)}`, `PopupMenu/colors/font_hover_color = ${col(p.text)}`,
      `PopupMenu/constants/v_separation = ${u(14)}`, `PopupMenu/constants/h_separation = ${u(8)}`, `PopupMenu/constants/item_start_padding = ${u(8)}`, `PopupMenu/constants/item_end_padding = ${u(20)}`,
      `PopupMenu/font_sizes/font_size = ${Math.round(fs * 0.82)}`, `PopupMenu/styles/panel = ${sr('Box_popup')}`, `PopupMenu/styles/hover = ${sr('Box_popup_hover')}`,
      'Status/base_type = &"Label"', `Status/colors/font_color = ${col(p.text)}`, `Status/font_sizes/font_size = ${Math.round(fs * 0.82)}`,
      'Title/base_type = &"Label"', `Title/colors/font_color = ${col(p.text)}`, `Title/font_sizes/font_size = ${Math.round(fs * 1.02)}`,
      '',
    );
    return out.join('\n');
  }

  function themeFonts() {
    return gd(`
extends Node
## Autoload "HmiTheme": puts the bundled typeface and the theme pictures on the
## project theme at start-up.
##
## They are applied here instead of being referenced from the theme file, so a
## fresh checkout opens cleanly before the engine has imported them.

const REGULAR := "res://common/theme/fonts/manrope-500.woff2"
const BOLD := "res://common/theme/fonts/manrope-700.woff2"
const BOLD_TYPES: Array[StringName] = [&"Title", &"Clock", &"ChipText"]
const ART := "res://common/theme/art/"
## Theme icon name, the control type it belongs to, and the picture.
const ICONS := [
    [&"checked", &"CheckButton", "switch_on.svg"],
    [&"checked_disabled", &"CheckButton", "switch_on.svg"],
    [&"checked_mirrored", &"CheckButton", "switch_on.svg"],
    [&"unchecked", &"CheckButton", "switch_off.svg"],
    [&"unchecked_disabled", &"CheckButton", "switch_off.svg"],
    [&"unchecked_mirrored", &"CheckButton", "switch_off.svg"],
    [&"radio_checked", &"PopupMenu", "dot_on.svg"],
    [&"radio_unchecked", &"PopupMenu", "dot_off.svg"],
    [&"arrow", &"OptionButton", "chevron.svg"],
    [&"grabber", &"HSlider", "knob.svg"],
    [&"grabber_highlight", &"HSlider", "knob.svg"],
    [&"grabber_disabled", &"HSlider", "knob.svg"],
]


func _ready() -> void:
    var theme := ThemeDB.get_project_theme()
    if theme == null:
        return
    if ResourceLoader.exists(REGULAR):
        theme.default_font = load(REGULAR) as Font
    if ResourceLoader.exists(BOLD):
        for type in BOLD_TYPES:
            theme.set_font(&"font", type, load(BOLD) as Font)
    for entry: Array in ICONS:
        var path: String = ART + entry[2]
        if ResourceLoader.exists(path):
            theme.set_icon(entry[0], entry[1], load(path) as Texture2D)
`);
  }

  function exportPacksTool(spec, r) {
    const list = r.features.filter((f) => spec.packs[f.id]).map((f) => `"${f.id}"`).join(', ');
    return gd(`
extends SceneTree
## Packs each listed feature folder into its own .pck:
##
##   godot --headless --path . --script tools/export_feature_packs.gd
##
## Output: build/packs/<feature>.pck. Ship the packs in a "packs" folder beside
## the executable; the shell loads every pack it finds there.

const FEATURES := [${list}]
const OUT_DIR := "res://build/packs"


func _init() -> void:
    var failed := false
    DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(OUT_DIR))
    for feature: String in FEATURES:
        var files := _collect("res://features/%s" % feature)
        var target := ProjectSettings.globalize_path("%s/%s.pck" % [OUT_DIR, feature])
        var packer := PCKPacker.new()
        if packer.pck_start(target) != OK:
            printerr("Could not start %s" % target)
            failed = true
            continue
        for file in files:
            packer.add_file(file, file)
        if packer.flush() != OK:
            printerr("Could not write %s" % target)
            failed = true
            continue
        print("%s: %d files -> %s" % [feature, files.size(), target])
    quit(1 if failed else 0)


func _collect(dir: String) -> PackedStringArray:
    var found := PackedStringArray()
    for file in DirAccess.get_files_at(dir):
        if not file.ends_with(".import"):
            found.append(dir.path_join(file))
    for child in DirAccess.get_directories_at(dir):
        found.append_array(_collect(dir.path_join(child)))
    return found
`);
  }

  function checkDependenciesTool() {
    return gd(`
extends SceneTree
## Fails when a feature reaches into another feature or into the shell:
##
##   godot --headless --path . --script tools/check_dependencies.gd
##
## A feature may reference its own folder and res://common only. Run this in CI.

const TEXT_TYPES := ["gd", "cs", "tscn", "tres", "gdshader"]


func _init() -> void:
    var violations := 0
    var features := DirAccess.get_directories_at("res://features")
    for feature in features:
        for file in _collect("res://features/%s" % feature):
            if not TEXT_TYPES.has(file.get_extension()):
                continue
            var text := FileAccess.get_file_as_string(file)
            for other in features:
                if other != feature and text.contains("res://features/%s/" % other):
                    printerr("%s references feature %s" % [file, other])
                    violations += 1
            if text.contains("res://shell/"):
                printerr("%s references the shell" % file)
                violations += 1
    print("Dependency check: %d violation(s) across %d feature(s)" % [violations, features.size()])
    quit(1 if violations > 0 else 0)


func _collect(dir: String) -> PackedStringArray:
    var found := PackedStringArray()
    for file in DirAccess.get_files_at(dir):
        found.append(dir.path_join(file))
    for child in DirAccess.get_directories_at(dir):
        found.append_array(_collect(dir.path_join(child)))
    return found
`);
  }

  function readme(spec, r) {
    const b = r.behavior;
    const feat = r.features.map((f) => `| ${f.title} | \`features/${f.id}/${f.id}.tscn\` | ${spec.packs[f.id] ? 'yes' : 'no'} |`).concat(r.early ? ['| Early rear camera | `features/early_rvc/early_rvc.tscn` | no, it has to be there from the start |'] : []).join('\n');
    const sigs = r.groups.map((g) => `| \`${g.cls}\` | \`common/signals/${g.file}\` | \`SignalHub.${pascal(g.id)}\` | ${g.signals.map((s) => '`' + pascal(s.id) + '`').join(', ')} |`).join('\n');
    const docs = r.features.filter((f) => (spec.attachments[f.id] || []).length).map((f) => `- ${f.title}: ${spec.attachments[f.id].map((a) => '`docs/' + f.id + '/' + a.name + '`').join(', ')}`).join('\n');
    const has = r.has; const g0 = r.groups[0];
    const sample = [
      has('vehicle.speed') && 'SignalHub.Vehicle.SpeedChanged.connect(_on_speed_changed)',
      has('vehicle.gear') && 'var reversing: bool = SignalHub.Vehicle.Gear == SignalEnums.Gear.REVERSE',
      has('camera.fault') && 'var faulted: bool = SignalHub.Camera.GetFault(SignalEnums.Cam.REAR)',
    ].filter(Boolean).join('\n');
    const bridge = [
      has('vehicle.speed') && 'SignalHub.Instance.Vehicle.Speed = 12.5f;',
      has('vehicle.gear') && 'SignalHub.Instance.Vehicle.Gear = Gear.Reverse;',
      has('camera.fault') && 'SignalHub.Instance.Camera.SetFault(Cam.Left, true);',
    ].filter(Boolean).join('\n');
    const rules = [
      b.openOnReverse && `- Reverse gear opens the view${r.on('view_2d') ? ' on the rear camera' : ''}.`,
      b.closeAboveSpeed && `- Above ${b.closeSpeed} km/h the view closes, unless the vehicle is in reverse. It cannot be opened by hand above that speed.`,
      '- `ViewState.open_view()` and `ViewState.close_view()` open and close it from a hard key or a platform bridge. `ViewState.open_changed` tells the bridge when to show and hide the window.',
      '- Closed, the shell shows a standby screen with one button.',
    ].filter(Boolean).join('\n');
    return `# ${r.name}

Surround view HMI for a ${spec.project.width} x ${spec.project.height} display, generated by Guided Builder ${VERSION}.
The spec that produced it is \`${r.name}.spec.json\`.

## Run it

The signal data is C#, so the project needs the .NET build of Godot ${GODOT_MIN} and the .NET SDK it asks for (${DOTNET.framework.replace('net', '.NET ')}).
Open the folder in that editor and press Play: the editor builds \`${r.assembly}.csproj\` first. From a shell:

\`\`\`sh
dotnet build                    # builds the signal classes
godot --path .                  # runs the shell
\`\`\`

For another Godot version, set \`Godot.NET.Sdk/${DOTNET.sdk}\` and \`TargetFramework\` in \`${r.assembly}.csproj\` to what that version asks for. This project was checked with ${GODOT_MIN} only.

## Layout

| Folder | Holds |
| --- | --- |
| \`common/signals\` | One C# data class per signal group, the C# \`SignalHub\` autoload that owns the instances, and \`signal_enums.gd\`, which names the C# enum values for GDScript |
| \`common/state\` | \`ViewState\` autoload: open or closed, the state of the shared vehicle panel, the settings |
| \`common/mock\` | \`MockPlayer\` autoload: a looping timeline${r.anyCamera ? ' and four rendered camera frames' : ''} |
| \`common/theme\` | The ${spec.layout.appearance} theme and the Manrope typeface (SIL Open Font License, see \`fonts/OFL.txt\`) |
| \`common/\` (rest) | Shared drawing code and artwork: camera view and camera rig, guidelines, the vehicle panel with the car top view, bowl mesh and projection shader, car mesh, icons |
| \`features/\` | One folder per feature: a scene and its script |
| \`shell/\` | The main scene: the view area at the exact camera view size, the vehicle panel every view shares, the status bar, the dock and the standby screen |
${r.anyCamera && r.hwbuffer.enabled ? '| `native/hwbuffer_camera/` | C++17 `svs::CameraBufferHub` library (`svs_camera_buffer_api.h`), `extern "C"` C ABI, Godot 4 GDExtension `HardwareBufferCameraServer`, CMake build, and multi-threaded C++ caller demo |\n' : ''}| \`tools/\` | Headless scripts: feature packs and the dependency check |
| \`docs/\` | Requirement files attached in the builder, ignored by the engine |

## Signals

Every incoming value is a property on a C# data class with a \`Changed\` signal. Scenes and their scripts stay in GDScript and read the classes through \`SignalHub\`.

| Class | File | On the hub | Signals |
| --- | --- | --- | --- |
${sigs}

From GDScript:

\`\`\`gdscript
${sample}
\`\`\`

From C#, for example in a platform bridge:

\`\`\`csharp
${bridge}
\`\`\`

GDScript cannot see C# enums or constants. \`common/signals/signal_enums.gd\` is written from the same catalog and names them: \`SignalEnums.Gear.REVERSE\` is \`Gear.Reverse\`. Change both together.

Only sources write. \`MockPlayer\` is the source on a desk. On the target, write from your platform bridge and set \`MockPlayer.enabled = false\`.${r.anyCamera ? ' For real video frames from any C++ class, push Android `AHardwareBuffer*`, Linux `DMA-BUF fd`, or raw frames into `svs::CameraBufferHub::instance()` (see below).' : ''}
${r.anyCamera && r.hwbuffer.enabled ? `
## Real Video Feed via C++ HardwareBuffer

Any C++ class (Android Automotive EVS / Camera2 NDK, Linux V4L2 / GStreamer, or a custom HAL daemon) can stream live camera frames into this HMI from any thread without depending on Godot headers:

\`\`\`cpp
#include "svs_camera_buffer_api.h"

// Thread-safe zero-copy Android AHardwareBuffer* submission:
svs::CameraBufferHub::instance().push_hardware_buffer(
    svs::CameraId::Rear, ahwb_ptr, width, height,
    svs::PixelFormat::${r.hwbuffer.pixelFormat}, timestamp_ns);

// Thread-safe Linux DMA-BUF fd submission (dup'd internally):
svs::CameraBufferHub::instance().push_dmabuf(
    svs::CameraId::Front, dmabuf_fd, width, height, stride_bytes, drm_fourcc,
    svs::PixelFormat::${r.hwbuffer.pixelFormat}, timestamp_ns);
\`\`\`

### Build the C++17 Library & Sample Caller

\`\`\`sh
cmake -S native/hwbuffer_camera -B native/hwbuffer_camera/build -DCMAKE_BUILD_TYPE=Release
cmake --build native/hwbuffer_camera/build --parallel
./native/hwbuffer_camera/build/svs_cpp_caller_demo

# Optional: also build the Godot 4 GDExtension shared library
cmake -S native/hwbuffer_camera -B native/hwbuffer_camera/build -DGODOT_CPP_DIR=/path/to/godot-cpp
cmake --build native/hwbuffer_camera/build --parallel
\`\`\`

- **Public Header**: \`native/hwbuffer_camera/include/svs_camera_buffer_api.h\` (C++17 \`svs::CameraBufferHub\` + \`extern "C"\` C ABI)
- **GDExtension Server**: \`native/hwbuffer_camera/src/hwbuffer_camera_server.cpp\` (binds \`ExternalTexture\` zero-copy or \`ImageTexture\` CPU fallback directly to \`CameraPipeline\`)
- **Backend**: \`${r.hwbuffer.backend}\` | **Format**: \`${r.hwbuffer.pixelFormat}\` | **Capture**: \`${r.hwbuffer.frameWidth}x${r.hwbuffer.frameHeight} @ ${r.hwbuffer.targetFps} FPS\`
` : ''}
## Opening and closing

${rules}
${r.early ? `
## Early rear camera

While \`SignalHub.Camera.EarlyRvc\` is true, \`features/early_rvc\` covers the display with the rear camera and the shell hides everything else: dock, status bar, vehicle panel, top view, guidelines. ${b.fill ? 'The image fills the display. On a display wider than the camera image this crops it, mostly from the top, so the ground behind the bumper stays in view. Choose "Whole image" in the builder to show all of it with black sides instead.' : 'The whole image is shown, with black beside it on a display wider than the camera image.'}
` : ''}${r.hasSettings ? `
## Settings

\`ViewSettings\` holds what the driver changes at runtime and is saved to \`user://view_settings.tres\`.${r.quick ? ' The tune button beside the camera selector in the 2D view opens the quick settings: ' + ((spec.view2d.staticGuidelines || spec.view2d.dynamicGuidelines) ? 'guidelines on or off, and the camera brightness.' : 'the camera brightness.') : ''}${r.on('settings') ? ' The settings view has every switch.' : ''}${r.anyCamera ? ' The brightness applies to every camera image' + (r.on('view_3d') ? ', the bowl included.' : '.') : ''}
` : ''}
## Features

| Feature | Scene | Own pack |
| --- | --- | --- |
${feat}

A feature may reference its own folder and \`common/\`, nothing else. Each scene runs alone with F6, because the autoloads supply the data.

\`\`\`sh
godot --headless --path . --script tools/check_dependencies.gd     # fails on a cross-feature reference
godot --headless --path . --script tools/export_feature_packs.gd   # writes build/packs/<feature>.pck
\`\`\`

The shell loads every pack it finds in a \`packs\` folder beside the executable. Packs hold scenes and GDScript only; the C# signal classes are built into the main assembly.

## Production Safety, Calibration & Deployment

- **Safety Watchdogs**: Signal freshness timeout is \`${r.safety.signalTimeoutMs} ms\` (${r.safety.signalWatchdog ? 'enabled' : 'disabled'}); camera frame-freeze watchdog is \`${r.safety.frameTimeoutMs} ms\` (${r.safety.frameWatchdog ? 'enabled' : 'disabled'}).
- **Speed Hysteresis & Reverse Hold**: Closes above \`${b.closeSpeed} km/h\`, re-enables at \`${b.reopenSpeed} km/h\`, reverse-exit hold \`${b.reverseHoldSec} s\`.
- **Per-Camera Calibration**: Bundled in \`common/camera/calibration.json\`.${r.calibration.runtimeOverride ? ' Drop a calibrated JSON file at `user://camera_calibration.json` on target hardware to override without rebuilding.' : ''}
- **Platform Bridge**: \`common/signals/PlatformBridge.cs\` provides the thread-safe \`IPlatformBridge\` adapter scaffold for \`${r.bridge.platform}\`.
${r.bridge.diagnosticsHud ? '- **Diagnostics HUD**: Press `F12` or call `ViewState.toggle_diagnostics()` for live FPS, HMI mode, pipeline status, and fault history.\n' : ''}
### Build, Verify & Export

\`\`\`sh
export GODOT=/path/to/Godot_v${GODOT_MIN}-stable_mono_linux.x86_64
bash tools/build_and_export.sh
\`\`\`

This compiles the C# assembly, enforces feature isolation (\`tools/check_dependencies.gd\`), exports feature packs (\`build/packs/*.pck\`), and exports every target preset configured in \`export_presets.cfg\`.
${docs ? '\n## Attached requirements\n\n' + docs + '\n' : ''}`;
  }

  /** Generates valid Godot 4 export_presets.cfg for every enabled deployment target. */
  function exportPresetsCfg(spec, r) {
    const d = r.deploy;
    const sections = [];
    let idx = 0;

    if (d.targets.android_automotive) {
      sections.push(block(
        `[preset.${idx}]`,
        '',
        'name="Android Automotive"',
        'platform="Android"',
        'runnable=true',
        'dedicated_server=false',
        'custom_features="automotive,aaos"',
        'export_filter="all_resources"',
        'include_filter="*.json"',
        'exclude_filter="docs/*,tools/*,native/hwbuffer_camera/build/*"',
        `export_path="build/android/${r.name}-${d.version}.apk"`,
        'encryption_include_filters=""',
        'encryption_exclude_filters=""',
        'encrypt_pck=false',
        'encrypt_directory=false',
        '',
        `[preset.${idx}.options]`,
        '',
        'custom_template/use_gradle_build=true',
        `architectures/arm64-v8a=${d.androidArch === 'arm64-v8a' || d.androidArch === 'universal'}`,
        `architectures/x86_64=${d.androidArch === 'x86_64' || d.androidArch === 'universal'}`,
        `version/code=${d.buildNumber}`,
        `version/name="${d.version}"`,
        `package/unique_name="${d.packageId}"`,
        `package/name="${r.name}"`,
        `gradle_build/min_sdk=${d.androidMinSdk}`,
        `gradle_build/target_sdk=${d.androidTargetSdk}`,
        'screen/immersive_mode=true',
        'screen/support_large=true',
        'screen/support_xlarge=true',
        'permissions/camera=true',
        '',
      ));
      idx++;
    }

    if (d.targets.linux_ivi) {
      sections.push(block(
        `[preset.${idx}]`,
        '',
        'name="Linux IVI"',
        'platform="Linux"',
        'runnable=true',
        'dedicated_server=false',
        'custom_features="automotive,ivi"',
        'export_filter="all_resources"',
        'include_filter="*.json"',
        'exclude_filter="docs/*,tools/*,native/hwbuffer_camera/build/*"',
        `export_path="build/linux/${r.name}.${d.linuxArch}"`,
        'encrypt_pck=false',
        'encrypt_directory=false',
        '',
        `[preset.${idx}.options]`,
        '',
        `binary_format/architecture="${d.linuxArch}"`,
        'binary_format/embed_pck=false',
        'texture_format/s3tc_bptc=true',
        'texture_format/etc2_astc=true',
        '',
      ));
      idx++;
    }

    if (d.targets.windows) {
      sections.push(block(
        `[preset.${idx}]`,
        '',
        'name="Windows Desktop"',
        'platform="Windows Desktop"',
        'runnable=true',
        'dedicated_server=false',
        'custom_features="desktop"',
        'export_filter="all_resources"',
        'include_filter="*.json"',
        'exclude_filter="docs/*,tools/*,native/hwbuffer_camera/build/*"',
        `export_path="build/windows/${r.name}.exe"`,
        'encrypt_pck=false',
        'encrypt_directory=false',
        '',
        `[preset.${idx}.options]`,
        '',
        'binary_format/architecture="x86_64"',
        `application/file_version="${d.version}.${d.buildNumber}"`,
        `application/product_version="${d.version}.${d.buildNumber}"`,
        `application/product_name="${r.name}"`,
        '',
      ));
      idx++;
    }

    if (d.targets.macos) {
      sections.push(block(
        `[preset.${idx}]`,
        '',
        'name="macOS Desktop"',
        'platform="macOS"',
        'runnable=true',
        'dedicated_server=false',
        'custom_features="desktop"',
        'export_filter="all_resources"',
        'include_filter="*.json"',
        'exclude_filter="docs/*,tools/*,native/hwbuffer_camera/build/*"',
        `export_path="build/macos/${r.name}.zip"`,
        'encrypt_pck=false',
        'encrypt_directory=false',
        '',
        `[preset.${idx}.options]`,
        '',
        'binary_format/architecture="universal"',
        `application/bundle_identifier="${d.packageId}"`,
        `application/short_version="${d.version}"`,
        `application/version="${d.buildNumber}"`,
        '',
      ));
      idx++;
    }

    return sections.length ? sections.join('\n') : '; No export targets selected in SVS HMI Studio.\n';
  }

  /** One-command build, verify, pack, and target export script for engineering CI/desktop. */
  function buildAndExportSh(spec, r) {
    const d = r.deploy;
    const hwOn = r.anyCamera && r.hwbuffer.enabled;
    const exports = [];
    if (d.targets.android_automotive) exports.push(`mkdir -p build/android && "$GODOT_BIN" --headless --path . --export-release "Android Automotive" "build/android/${r.name}-${d.version}.apk"`);
    if (d.targets.linux_ivi) exports.push(`mkdir -p build/linux && "$GODOT_BIN" --headless --path . --export-release "Linux IVI" "build/linux/${r.name}.${d.linuxArch}"`);
    if (d.targets.windows) exports.push(`mkdir -p build/windows && "$GODOT_BIN" --headless --path . --export-release "Windows Desktop" "build/windows/${r.name}.exe"`);
    if (d.targets.macos) exports.push(`mkdir -p build/macos && "$GODOT_BIN" --headless --path . --export-release "macOS Desktop" "build/macos/${r.name}.zip"`);
    const lines = [
      '#!/usr/bin/env bash',
      'set -euo pipefail',
      '',
      `# Production build, verification, and export pipeline for ${r.name} (${d.version})`,
      'GODOT_BIN="${GODOT:-godot}"',
      '',
    ];
    const total = hwOn ? 5 : 4;
    let step = 1;
    if (hwOn) {
      lines.push(
        `echo "[${step}/${total}] Building C++17 HardwareBuffer camera library..."`,
        'if command -v cmake >/dev/null 2>&1; then',
        '  CMAKE_ARGS=(-DCMAKE_BUILD_TYPE=Release)',
        '  if [ -n "${GODOT_CPP_DIR:-}" ]; then CMAKE_ARGS+=(-DGODOT_CPP_DIR="$GODOT_CPP_DIR"); fi',
        '  cmake -S native/hwbuffer_camera -B native/hwbuffer_camera/build "${CMAKE_ARGS[@]}"',
        '  cmake --build native/hwbuffer_camera/build --parallel',
        'else',
        '  echo "cmake not found; skipping native/hwbuffer_camera build."',
        'fi',
        '',
      );
      step++;
    }
    lines.push(
      `echo "[${step++}/${total}] Building C# signal & bridge assembly..."`,
      'dotnet build -c ExportRelease -nologo',
      '',
      `echo "[${step++}/${total}] Verifying feature dependency isolation..."`,
      '"$GODOT_BIN" --headless --path . --script tools/check_dependencies.gd',
      '',
      `echo "[${step++}/${total}] Exporting modular feature packs (.pck)..."`,
      '"$GODOT_BIN" --headless --path . --script tools/export_feature_packs.gd',
      '',
      `echo "[${step++}/${total}] Exporting configured deployment targets..."`,
      exports.length ? exports.join('\n') : 'echo "No export presets enabled in export_presets.cfg."',
      '',
      'echo "Done. Artifacts written under build/"',
      '',
    );
    return block(...lines);
  }

  function deploymentManifest(spec, r) {
    const d = r.deploy;
    return JSON.stringify({
      schema: 'svs.deployment.v1',
      generator: VERSION,
      godotVersion: GODOT_MIN,
      dotnetFramework: DOTNET.framework,
      project: {
        name: r.name,
        assembly: r.assembly,
        packageId: d.packageId,
        version: d.version,
        buildNumber: d.buildNumber,
        resolution: `${spec.project.width}x${spec.project.height}`,
        renderer: d.renderer,
      },
      features: r.features.map((f) => ({ id: f.id, scene: `res://features/${f.id}/${f.id}.tscn`, ownPack: !!spec.packs[f.id] })),
      earlyRvc: r.early,
      hwbuffer: r.hwbuffer,
      signals: r.groups.map((g) => ({ class: g.cls, count: g.signals.length, names: g.signals.map((s) => pascal(s.id)) })),
      safety: r.safety,
      lifecycle: r.behavior,
      bridge: r.bridge,
      targets: Object.entries(d.targets).filter(([, on]) => on).map(([k]) => k),
    }, null, 2) + '\n';
  }

  const ICON = '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="#0e1318"/><ellipse cx="64" cy="70" rx="46" ry="22" fill="none" stroke="#3b78f5" stroke-width="5"/><ellipse cx="64" cy="56" rx="54" ry="27" fill="none" stroke="#2b4f96" stroke-width="3"/><rect x="50" y="42" width="28" height="52" rx="10" fill="#d5dbe1"/><rect x="54" y="54" width="20" height="11" rx="3" fill="#1c2127"/><rect x="54" y="76" width="20" height="8" rx="3" fill="#1c2127"/></svg>\n';

  /* ------------------------------------------------------------------ generate */

  function generate(rawSpec) {
    const r = resolve(rawSpec);
    const spec = r.spec;
    const files = [];
    const add = (path, content, note) => files.push({ path, content, note });
    /** A binary file shipped beside the builder and copied into the project as it is. */
    const copy = (path, asset, note) => files.push({ path, asset, note });
    const on = r.on;

    add('project.godot', projectGodot(spec, r), 'Project settings: resolution, autoloads, renderer');
    add(`${r.name}.spec.json`, JSON.stringify({ ...spec, generator: VERSION }, null, 2) + '\n', 'The spec this project was generated from');
    add('README.md', readme(spec, r), 'Structure, signals, safety, calibration, how to run and export');
    add('icon.svg', ICON, 'Project icon');
    add('.gitignore', '.godot/\nbuild/android/\nbuild/linux/\nbuild/windows/\nbuild/macos/\nbuild/packs/\nnative/hwbuffer_camera/build/\n*.pck\n', 'Keeps engine caches and build outputs out of version control');
    add(`${r.assembly}.csproj`, csproj(r), 'C# project: the signal data classes and platform bridge are built from it');
    add(`${r.assembly}.sln`, solution(r), 'C# solution the editor opens');
    add('export_presets.cfg', exportPresetsCfg(spec, r), 'Godot 4 export presets for configured target platforms');
    add('deploy/deployment_manifest.json', deploymentManifest(spec, r), 'Deployment bill of materials: features, signals, safety and targets');

    add('common/signals/SignalQuality.cs', signalQuality(), 'SignalQuality enum: Valid, Stale, Fault, NotAvailable');
    r.groups.forEach((g) => add(`common/signals/${g.file}`, signalClass(g, r), `${g.cls}: ${g.signals.map((s) => s.id).join(', ')}`));
    add('common/signals/SignalHub.cs', signalHub(r), 'C# autoload: thread-safe queue, signal watchdog, health state and fault ring buffer');
    add('common/signals/PlatformBridge.cs', platformBridge(r), `IPlatformBridge + PlatformBridge adapter for ${r.bridge.platform}`);
    add('common/signals/signal_enums.gd', signalEnums(r), 'SignalEnums: C# enum values, SignalQuality, HmiMode, and array sizes');
    add('common/state/view_state.gd', viewState(spec, r), 'Autoload: HmiMode state machine, speed hysteresis, reverse hold, panel state');
    if (r.hasSettings) add('common/settings/view_settings.gd', viewSettings(r), 'ViewSettings: runtime switches and camera brightness, saved to user://');
    add('common/state/panel_state.gd', panelState(), 'PanelState: what the shared vehicle panel offers and what was picked');
    add('common/mock/mock_player.gd', mockPlayer(r), 'Autoload that plays mock values into SignalHub');
    add('common/car/car_top_view.gd', carTopView(spec, r), 'CarTopView: stitched 2D BEV + Pearl White SUV + ultrasonic & cross-traffic arcs');
    add('common/car/car_top.svg', carTopSvg(spec.layout.appearance), 'Fallback vector top-view car artwork');
    copy('common/car/car_top_suv.png', 'vehicle/car_top_suv.png', 'Production Pearl White SUV top-view sprite (transparent PNG)');
    add('common/car/vehicle_panel.tscn', vehiclePanelScene(spec, r), 'The vehicle panel every view shares');
    add('common/car/vehicle_panel.gd', vehiclePanelScript(spec, r), 'Camera and view angle buttons around the car');
    add('common/icons/video.svg', ICONS.video, 'Camera icon');
    if (r.quick) add('common/icons/tune.svg', ICONS.tune, 'Quick settings icon');
    add('common/theme/hmi_theme.tres', themeTres(spec, r), `The ${spec.layout.appearance} theme, sized for the display`);
    add('common/theme/theme_fonts.gd', themeFonts(), 'Autoload that applies the bundled typeface and theme pictures');
    const art = themeArt(r.palette, r.unit);
    add('common/theme/art/switch_on.svg', art.switch_on, 'Switch, on');
    add('common/theme/art/switch_off.svg', art.switch_off, 'Switch, off');
    add('common/theme/art/dot_on.svg', art.dot_on, 'Menu mark for the chosen item');
    add('common/theme/art/dot_off.svg', art.dot_off, 'Menu mark, empty');
    add('common/theme/art/chevron.svg', art.chevron, 'Selector arrow');
    add('common/theme/art/knob.svg', art.knob, 'Slider knob');
    copy('common/theme/fonts/manrope-500.woff2', 'fonts/manrope-500.woff2', 'Manrope Medium');
    copy('common/theme/fonts/manrope-700.woff2', 'fonts/manrope-700.woff2', 'Manrope Bold');
    copy('common/theme/fonts/OFL.txt', 'fonts/OFL.txt', 'Typeface licence');
    r.features.forEach((f) => add(`common/icons/${f.id}.svg`, ICONS[f.id], `${f.title} icon`));
    if (r.bridge.diagnosticsHud) {
      add('common/diagnostics/diagnostics_hud.gd', diagnosticsHudScript(r), 'Diagnostics HUD: live FPS, HmiMode, pipeline health and fault log');
      add('common/diagnostics/diagnostics_hud.tscn', diagnosticsHudScene(r), 'Diagnostics HUD overlay scene (F12)');
    }
    if (r.anyCamera) {
      add('common/camera/calibration.json', cameraCalibrationJson(r), 'Per-camera extrinsics, FOV and radial distortion calibration profile');
      add('common/camera/camera_calibration.gd', cameraCalibrationGd(r), 'CameraCalibration: loads bundled + optional user:// runtime calibration override');
      add('common/camera/camera_pipeline.gd', cameraPipeline(r), 'CameraPipeline autoload: HardwareBuffer server selector + frame-freeze watchdog');
      add('common/camera/camera_view.gd', cameraView(), 'CameraView: draws one feed with automotive fault card and brightness');
      add('common/camera/android_camera_source.gd', androidCameraSource(), 'AndroidCameraSource: HardwareBuffer frames through ExternalTexture');
      ['front', 'rear', 'left', 'right'].forEach((c) => copy(`common/mock/feeds/${c}.jpg`, `feeds/${c}.jpg`, `Production ${c} camera frame`));
      copy('common/mock/feeds/bev_top.jpg', 'feeds/bev_top.jpg', 'Production stitched 2D Bird-Eye View (BEV) surround feed');
      if (r.hwbuffer.enabled) {
        add('native/hwbuffer_camera/include/svs_camera_buffer_api.h', hwbufferApiHeader(r), 'Public C++17 svs::CameraBufferHub & extern "C" ABI for any C++ caller');
        add('native/hwbuffer_camera/src/camera_buffer_hub.cpp', hwbufferHubCpp(r), 'Thread-safe latest-frame HardwareBuffer / DMA-BUF / CPU ring hub');
        add('native/hwbuffer_camera/src/hwbuffer_camera_server.h', hwbufferServerHeader(), 'Godot 4 GDExtension HardwareBufferCameraServer header');
        add('native/hwbuffer_camera/src/hwbuffer_camera_server.cpp', hwbufferServerCpp(r), 'Zero-copy ExternalTexture + CPU ImageTexture bridge to SignalHub');
        add('native/hwbuffer_camera/src/register_types.cpp', hwbufferRegisterTypesCpp(), 'GDExtension module registration entry point');
        add('native/hwbuffer_camera/examples/sample_cpp_caller.cpp', hwbufferSampleCallerCpp(r), 'Standalone multi-threaded C++ caller demo (push_hardware_buffer / push_dmabuf / push_cpu_frame)');
        add('native/hwbuffer_camera/CMakeLists.txt', hwbufferCMake(r), 'CMake build: svs_hwbuffer_core shared library, demo binary, and optional GDExtension');
        add('native/hwbuffer_camera/svs_hwbuffer.gdextension', hwbufferGdExtension(), 'Godot 4 GDExtension library manifest');
        add('native/hwbuffer_camera/build/.gdignore', '', 'Keeps Godot from scanning native CMake build output');
      }
    }
    if (on('view_2d')) {
      if (spec.view2d.staticGuidelines || spec.view2d.dynamicGuidelines) add('common/guidelines/guideline_overlay.gd', guidelineOverlay(spec, r), 'GuidelineOverlay: calibrated static and steering-driven guidelines');
      add('features/view_2d/view_2d.tscn', view2dScene(spec, r), '2D view scene');
      add('features/view_2d/view_2d.gd', view2dScript(spec, r), '2D view logic');
    }
    if (on('view_3d')) {
      add('common/camera/camera_rig.gd', cameraRig(), 'CameraRig: calibrated camera poses, FOV and radial distortion');
      add('common/bowl/bowl_mesh_builder.gd', bowlMeshBuilder(), 'BowlMeshBuilder: procedural bowl');
      add('common/bowl/bowl_projection.gdshader', bowlShader(), 'Projects the four feeds onto the bowl with radial distortion compensation');
      add('common/car/car_mesh_builder.gd', carMeshBuilder(), 'CarMeshBuilder: fallback procedural car body');
      copy('common/car/car_suv.glb', 'vehicle/car_suv.glb', 'Production 3D Pearl White Electric SUV (CC0 1.0, glTF 2.0 PBR)');
      add('features/view_3d/view_3d.tscn', view3dScene(spec, r), '3D view scene');
      add('features/view_3d/view_3d.gd', view3dScript(spec, r), '3D view logic');
    }
    if (on('around_mirror')) {
      add('features/around_mirror/around_mirror.tscn', aroundScene(spec, r), 'Around view mirror scene');
      add('features/around_mirror/around_mirror.gd', aroundScript(spec), 'Around view mirror logic');
    }
    if (on('blind_mirror')) {
      add('features/blind_mirror/blind_mirror.tscn', blindScene(r), 'Blind view mirror scene');
      add('features/blind_mirror/blind_mirror.gd', blindScript(), 'Blind view mirror logic');
    }
    if (r.early) {
      add('features/early_rvc/early_rvc.tscn', earlyRvcScene(r), 'Early rear camera scene: the rear camera alone, over the whole display');
      add('features/early_rvc/early_rvc.gd', earlyRvcScript(r), 'Early rear camera logic');
    }
    if (on('settings')) {
      add('features/settings/settings.tscn', settingsScene(r), 'Settings scene');
      add('features/settings/settings.gd', settingsScript(r), 'Settings logic');
    }
    add('shell/main.tscn', shellScene(spec, r), 'Main scene: stage, safety banner, reverse hold, vehicle panel, dock');
    add('shell/main.gd', shellScript(spec, r), 'Loads features by path, switches views, manages safety layers and F12 HUD');
    add('tools/export_feature_packs.gd', exportPacksTool(spec, r), 'Headless: one .pck per feature');
    add('tools/check_dependencies.gd', checkDependenciesTool(), 'Headless: fails on cross-feature references');
    add('tools/build_and_export.sh', buildAndExportSh(spec, r), 'One-command C# build, dependency check, pack export and target export');
    add('build/.gdignore', '', 'Keeps the engine from importing build output');
    add('docs/.gdignore', '', 'Keeps the engine from importing requirement files');
    r.features.forEach((f) => (spec.attachments[f.id] || []).forEach((a) => files.push({ path: `docs/${f.id}/${a.name}`, attachment: true, feature: f.id, name: a.name, note: `Requirement attached to ${f.title}` })));

    return { files, resolved: r, issues: r.issues };
  }

  return {
    VERSION, GODOT_MIN, DOTNET, FEATURES, CATALOG, RESOLUTIONS, BRIDGE_PLATFORMS, PRESETS, THEMES, CAMERA, ICONS, GLYPH, COG,
    hex, carTopSvg, themeArt, defaultCalibration, defaultSpec, normalizeSpec, layout, resolve, generate, safeName,
  };
});
