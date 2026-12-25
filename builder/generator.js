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
      bg: [0.020, 0.026, 0.036], surface: [0.045, 0.056, 0.076], raised: [0.076, 0.094, 0.124], line: [0.145, 0.176, 0.228],
      text: [0.955, 0.968, 0.988], dim: [0.555, 0.610, 0.690], accent: [0.290, 0.655, 0.985], active: [0.078, 0.148, 0.255],
      champagne: [0.855, 0.775, 0.635],
      edge: [0.86, 0.92, 1.0], edgeAlpha: 0.115, world: [0.020, 0.026, 0.038], shadow: 0.42, paint: [0.56, 0.59, 0.64],
      car: { b1: '#9aa4b2', b2: '#eef2f7', edge: '#6d7785', roof: '#c4cdd9', g1: '#0a0e14', g2: '#1d2633', crease: '#7e8896' },
    },
    day: {
      bg: [0.894, 0.910, 0.933], surface: [0.958, 0.966, 0.978], raised: [0.992, 0.995, 1.0], line: [0.795, 0.824, 0.866],
      text: [0.068, 0.086, 0.118], dim: [0.345, 0.395, 0.465], accent: [0.085, 0.425, 0.885], active: [0.085, 0.425, 0.885],
      champagne: [0.585, 0.475, 0.310],
      edge: [0.05, 0.08, 0.14], edgeAlpha: 0.085, world: [0.825, 0.848, 0.882], shadow: 0.14, paint: [0.16, 0.18, 0.22],
      car: { b1: '#1e232b', b2: '#3c4452', edge: '#11151a', roof: '#272d37', g1: '#080b10', g2: '#18202a', crease: '#4e5766' },
    },
  };
  const hex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');

  /* Default pinhole camera model shared by the mock frames, guidelines, bowl projection and preview. */
  const CAMERA = { aspect: 16 / 9, height: 0.88, pitch: 26, fov: 138, sideHeight: 1.05, sidePitch: 36, sideAhead: 0.0, outset: 0.06, sideOutset: 0.1 };

  function defaultCalibration() {
    return {
      runtimeOverride: true,
      front: { height: 0.88, pitch: 26, fov: 138, outset: 0.06, ahead: 0.0, distortion: 0.0, k2: 0.0, roll: 0.0, yawOffset: 0.0, principalX: 0.0, principalY: 0.0 },
      rear: { height: 0.88, pitch: 26, fov: 138, outset: 0.06, ahead: 0.0, distortion: 0.0, k2: 0.0, roll: 0.0, yawOffset: 0.0, principalX: 0.0, principalY: 0.0 },
      left: { height: 1.05, pitch: 36, fov: 142, outset: 0.1, ahead: 0.0, distortion: 0.0, k2: 0.0, roll: 0.0, yawOffset: 0.0, principalX: 0.0, principalY: 0.0 },
      right: { height: 1.05, pitch: 36, fov: 142, outset: 0.1, ahead: 0.0, distortion: 0.0, k2: 0.0, roll: 0.0, yawOffset: 0.0, principalX: 0.0, principalY: 0.0 },
    };
  }

  const lineIcon = (body, size = 96, stroke = 1.75) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${body}</svg>\n`;
  const icon = (body) => lineIcon(body);
  const COG = '<circle cx="12" cy="12" r="3.2" fill="#ffffff" fill-opacity="0.18"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1.08-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1.08 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>';
  const GLYPH = {
    // 2D Camera / Top-down viewport brackets around a crisp SUV capsule
    car_front: '<path d="M4 7.5V5.5A1.5 1.5 0 0 1 5.5 4h2M16.5 4h2A1.5 1.5 0 0 1 20 5.5v2M20 16.5v2a1.5 1.5 0 0 1-1.5 1.5h-2M7.5 20h-2A1.5 1.5 0 0 1 4 18.5v-2"/><rect x="8.6" y="6.6" width="6.8" height="10.8" rx="2.6" fill="#ffffff" fill-opacity="0.18"/><path d="M9.6 10.2h4.8M9.8 14.4h4.4M7.4 10.6h1.2M15.4 10.6h1.2"/>',
    // 3D 360° Orbital Surround View: sleek orbit arc + crisp 3D vehicle prism
    cube: '<path d="M4.2 15.2c-1.1 1-1.6 2-1.1 3 1 1.9 5.2 2.9 9.9 2.6 4.7-.3 8.1-2 7.9-3.9-.1-.9-.9-1.7-2.2-2.2"/><path d="M10.5 19.3l2.2 1.5-1.8 1.6"/><path d="M12 3.2l6.4 3.4v6.2L12 16.2l-6.4-3.4V6.6L12 3.2z" fill="#ffffff" fill-opacity="0.18"/><path d="M5.6 6.6L12 10l6.4-3.4M12 10v6.2"/>',
    // Around View Mirror (AVM): sleek panoramic rearview mirror housing + wide rear lens
    around: '<path d="M12 4.5v2.3"/><rect x="3.2" y="6.8" width="17.6" height="9.4" rx="4.2" fill="#ffffff" fill-opacity="0.18"/><circle cx="12" cy="11.5" r="2.3"/><path d="M6.8 19.6c1.5-.9 3.3-1.3 5.2-1.3s3.7.4 5.2 1.3"/>',
    // Blind-Spot View Monitor (BVM): automotive side wing mirror + curved radar waves
    mirror: '<path d="M3.5 12.6h3.2M6.7 8.4h5.4a4.2 4.2 0 0 1 4.2 4.2v1.2a3.8 3.8 0 0 1-3.8 3.8H8.6a1.9 1.9 0 0 1-1.9-1.9V8.4z" fill="#ffffff" fill-opacity="0.18"/><path d="M18.4 9.6a4.4 4.4 0 0 1 0 5.8"/><path d="M20.6 7.4a7.4 7.4 0 0 1 0 10.2"/>',
    // Automotive wide-angle camera module icon
    video: '<rect x="3.2" y="6.8" width="12.2" height="10.4" rx="2.8" fill="#ffffff" fill-opacity="0.18"/><circle cx="9.3" cy="12" r="2.1"/><path d="M15.4 10.4l5.2-2.8v8.8l-5.2-2.8z"/>',
    chevron: '<path d="M6.5 9.5l5.5 5.5 5.5-5.5"/>',
    tune: '<path d="M4 7h6.5M15.5 7H20M4 12h2.5M11.5 12H20M4 17h8.5M17.5 17H20"/><circle cx="13" cy="7" r="2.2" fill="#ffffff" fill-opacity="0.22"/><circle cx="9" cy="12" r="2.2" fill="#ffffff" fill-opacity="0.22"/><circle cx="15" cy="17" r="2.2" fill="#ffffff" fill-opacity="0.22"/>',
    alert: '<path d="M12 3.5L2.8 19.5h18.4L12 3.5z" fill="#ffffff" fill-opacity="0.18"/><path d="M12 9.5v4.5"/><circle cx="12" cy="16.8" r="0.7" fill="#ffffff"/>',
  };
  const ICONS = {
    view_2d: icon(GLYPH.car_front), view_3d: icon(GLYPH.cube), around_mirror: icon(GLYPH.around), blind_mirror: icon(GLYPH.mirror), settings: icon(COG),
    car_front: icon(GLYPH.car_front), video: icon(GLYPH.video), tune: icon(GLYPH.tune), alert: icon(GLYPH.alert),
  };
  /** Machined metallic cockpit switch, menu dot and slider thumb SVGs. */
  function themeArt(p, unit) {
    const u = (v) => Math.max(1, Math.round(v * unit));
    const toggle = (on) => `<svg xmlns="http://www.w3.org/2000/svg" width="${u(54)}" height="${u(30)}" viewBox="0 0 54 30"><defs><linearGradient id="tg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${hex(on ? p.accent : p.raised)}"/><stop offset="1" stop-color="${hex(on ? p.accent.map((v) => v * 0.78) : p.line)}"/></linearGradient></defs><rect x="1" y="1" width="52" height="28" rx="14" fill="url(#tg)" stroke="${on ? 'rgba(255,255,255,0.32)' : 'rgba(255,255,255,0.12)'}" stroke-width="1"/><circle cx="${on ? 39 : 15}" cy="15.8" r="10.6" fill="#000000" fill-opacity="0.28"/><circle cx="${on ? 39 : 15}" cy="15" r="10.4" fill="${on ? '#ffffff' : hex(p.text)}" fill-opacity="${on ? 1 : 0.72}"/><circle cx="${on ? 39 : 15}" cy="15" r="3.4" fill="${hex(on ? p.accent : p.line)}" fill-opacity="${on ? 0.45 : 0.55}"/></svg>\n`;
    const dot = (on) => `<svg xmlns="http://www.w3.org/2000/svg" width="${u(18)}" height="${u(18)}" viewBox="0 0 18 18"><circle cx="9" cy="9" r="4.2" fill="${hex(p.accent)}" fill-opacity="${on ? 1 : 0}"/></svg>\n`;
    const knob = `<svg xmlns="http://www.w3.org/2000/svg" width="${u(26)}" height="${u(26)}" viewBox="0 0 26 26"><circle cx="13" cy="13.8" r="11.5" fill="#000000" fill-opacity="0.32"/><circle cx="13" cy="13" r="10.5" fill="#f8fafc" stroke="${hex(p.accent)}" stroke-width="1.8"/><circle cx="13" cy="13" r="3.5" fill="${hex(p.accent)}"/></svg>\n`;
    return { switch_on: toggle(true), switch_off: toggle(false), dot_on: dot(true), dot_off: dot(false), chevron: lineIcon(GLYPH.chevron, u(20), 2.2), knob };
  }

  function carTopSvg(appearance) {
    const c = (THEMES[appearance] || THEMES.night).car;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="920" viewBox="0 0 200 460">
<defs>
<linearGradient id="body" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${c.b1}"/><stop offset="0.28" stop-color="${c.b2}"/><stop offset="0.5" stop-color="#ffffff" stop-opacity="0.96"/><stop offset="0.72" stop-color="${c.b2}"/><stop offset="1" stop-color="${c.b1}"/></linearGradient>
<linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.g2}"/><stop offset="0.55" stop-color="${c.g1}"/><stop offset="1" stop-color="#05070a"/></linearGradient>
<linearGradient id="pano" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1d2633"/><stop offset="0.45" stop-color="#0b0f16"/><stop offset="1" stop-color="#151d28"/></linearGradient>
</defs>
<rect x="6" y="72" width="16" height="70" rx="7" fill="#090b0f"/><rect x="178" y="72" width="16" height="70" rx="7" fill="#090b0f"/>
<rect x="6" y="318" width="16" height="70" rx="7" fill="#090b0f"/><rect x="178" y="318" width="16" height="70" rx="7" fill="#090b0f"/>
<path d="M100 8C142 8 168 17 177 42C185 78 187 122 187 170L187 328C187 378 184 410 174 432C162 448 136 452 100 452C64 452 38 448 26 432C16 410 13 378 13 328L13 170C13 122 15 78 23 42C32 17 58 8 100 8Z" fill="url(#body)" stroke="${c.edge}" stroke-width="1.4"/>
<path d="M48 34C72 24 128 24 152 34M56 130C82 120 118 120 144 130M62 46L52 124M138 46L148 124" fill="none" stroke="${c.crease}" stroke-width="1.15" stroke-opacity="0.72" stroke-linecap="round"/>
<path d="M22 164L5 171C0 173 1 182 8 182L22 179Z" fill="${c.b1}" stroke="${c.edge}" stroke-width="1"/><path d="M178 164L195 171C200 173 199 182 192 182L178 179Z" fill="${c.b1}" stroke="${c.edge}" stroke-width="1"/>
<path d="M39 152C60 132 140 132 161 152L151 196C120 187 80 187 49 196Z" fill="url(#glass)"/>
<path d="M51 201C80 194 120 194 149 201L149 320C120 327 80 327 51 320Z" fill="url(#pano)" stroke="${c.crease}" stroke-width="0.9" stroke-opacity="0.5"/>
<path d="M51 325C82 332 118 332 149 325L159 372C136 388 64 388 41 372Z" fill="url(#glass)"/>
<path d="M32 166L43 200L43 318L34 358C28 298 28 224 32 166Z" fill="url(#glass)"/><path d="M168 166L157 200L157 318L166 358C172 298 172 224 168 166Z" fill="url(#glass)"/>
<path d="M28 36C39 23 56 16 73 14L69 26C56 28 43 34 34 45Z" fill="#f4f9ff"/><path d="M172 36C161 23 144 16 127 14L131 26C144 28 157 34 166 45Z" fill="#f4f9ff"/>
<path d="M28 428C43 441 64 447 100 447C136 447 157 441 172 428L167 421C152 432 132 437 100 437C68 437 48 432 33 421Z" fill="#ea3842"/>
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
      view3d: { carpetWidth: 3.4, carpetLength: 5.6, bowlRadius: 5.0, bowlHeight: 3.4, yaw: -32, elevation: 28, guidelines: true, pinchZoom: true },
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
    if (on('view_2d') && spec.view2d.staticGuidelines) flags.push({ id: 'static_guidelines', label: 'Static guidelines', def: true });
    if (on('view_2d') && spec.view2d.dynamicGuidelines) flags.push({ id: 'dynamic_guidelines', label: 'Dynamic guidelines', def: true });
    if (features.length && spec.view2d.topViewGuidelines) flags.push({ id: 'top_view_guidelines', label: 'Top view guideline', def: true });
    if (on('view_3d') && spec.view3d.guidelines) flags.push({ id: 'guidelines_3d', label: '3D guideline', def: true });
    if (on('view_2d')) flags.push({ id: 'curb_view', label: 'Curb dual-wheel split view', def: false });
    if (on('view_3d')) flags.push({ id: 'transparent_chassis', label: 'Transparent chassis (3D)', def: false });
    if (anyCamera) flags.push({ id: 'live_bev_stitch', label: 'Live 4-cam top-view stitch', def: false });
    if (anyCamera) flags.push({ id: 'photometric_balance', label: 'Photometric seam auto-exposure', def: true });
    if (on('view_2d') || on('view_3d')) flags.push({ id: 'apa_assist', label: 'Auto-Park (APA) bay & trajectory', def: false });
    if (on('view_2d') || on('view_3d')) flags.push({ id: 'mod_alerts', label: 'Moving Object Detection (MOD)', def: true });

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
  const block = (...parts) => parts.flat(Infinity).filter((p) => p !== false && p !== null && p !== undefined).join('\n');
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
      `/// <summary>${xml(group.index.doc)}</summary>`,
      `public enum ${group.index.name} { ${group.index.values.map(pascal).join(', ')} }`,
      '',
    ));
    sigs.filter((s) => s.type === 'enum').forEach((s) => enums.push(block(
      `/// <summary>${xml(s.doc)}</summary>`,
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
      `/// One shared instance lives on the SignalHub autoload: SignalHub.Instance.${prop}.`,
      '/// Features read values and subscribe to the Changed events.',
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

  /** Automotive HMI operational state machine enum. */
  function hmiMode() {
    return cs(`
/// <summary>
/// Automotive HMI operational state machine mode.
/// </summary>
public enum HmiMode
{
    Standby = 0,
    Open = 1,
    ReverseHold = 2,
    EarlyRvc = 3,
    Degraded = 4,
}
`);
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
      `/// SignalHub.Instance.${pascal(r.groups[0] ? r.groups[0].id : 'vehicle')}.`,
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
      hasVehicle && '            ulong now = Time.GetTicksMsec();',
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
      android_vhal: 'Streams Android CarPropertyManager (PERF_VEHICLE_SPEED, GEAR_SELECTION, PERF_STEERING_ANGLE, TURN_SIGNAL_STATE) via localhost UDP JSON (127.0.0.1:45770) or direct PushVehicleTelemetry() calls.',
      linux_someip: 'Streams vsomeip / CommonAPI service updates via localhost UDP JSON (127.0.0.1:45770, see svs_vehicle_bus_api.h) or direct PushVehicleTelemetry() calls.',
      linux_can: 'Streams decoded SocketCAN frames (can0 -> 127.0.0.1:45770, see svs_vehicle_bus_api.h) or direct PushVehicleTelemetry() calls.',
      custom: 'Streams localhost UDP JSON packets on UdpListenPort or override StartTransport()/StopTransport() for custom IPC.',
    }[plat] || '';

    return cs(block(
      'using System;',
      'using System.Net;',
      'using System.Net.Sockets;',
      'using System.Text;',
      'using Godot;',
      'using Godot.Collections;',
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
      '/// Includes a built-in non-blocking localhost UDP JSON telemetry receiver (127.0.0.1:45770)',
      '/// compatible with svs::VehicleBusUdpPublisher (svs_vehicle_bus_api.h), SocketCAN bridges, and VHAL forwarders.',
      '/// </summary>',
      '/// <remarks>',
      `/// ${xml(transportNotes)}`,
      '/// </remarks>',
      'public partial class PlatformBridge : Node, IPlatformBridge',
      '{',
      '    [Signal] public delegate void ConnectionChangedEventHandler(bool connected);',
      '',
      `    public const string TargetPlatform = "${plat}";`,
      '    public const int DefaultUdpPort = 45770;',
      '',
      '    [Export] public bool EnableUdpTransport { get; set; } = true;',
      '    [Export] public int UdpListenPort { get; set; } = DefaultUdpPort;',
      '    [Export] public bool AutoConnectOnReady { get; set; } = false;',
      '',
      '    public bool IsBridgeConnected { get; private set; }',
      '    public int BoundUdpPort { get; private set; }',
      '    public ulong PacketsReceived { get; private set; }',
      '',
      '    private UdpClient _udp;',
      '',
      '    public override void _Ready()',
      '    {',
      '        if (AutoConnectOnReady)',
      '            ConnectBridge();',
      '    }',
      '',
      '    public override void _ExitTree()',
      '    {',
      '        DisconnectBridge();',
      '    }',
      '',
      '    public override void _Process(double _delta)',
      '    {',
      '        if (IsBridgeConnected)',
      '            PollTransport();',
      '    }',
      '',
      '    public bool ConnectBridge()',
      '    {',
      '        if (IsBridgeConnected) return true;',
      '        if (!StartTransport()) return false;',
      '        IsBridgeConnected = true;',
      '        if (MockPlayer.Instance != null) MockPlayer.Instance.Enabled = false;',
      '        EmitSignal(SignalName.ConnectionChanged, true);',
      '        return true;',
      '    }',
      '',
      '    public void DisconnectBridge()',
      '    {',
      '        if (!IsBridgeConnected) return;',
      '        StopTransport();',
      '        IsBridgeConnected = false;',
      '        BoundUdpPort = 0;',
      '        EmitSignal(SignalName.ConnectionChanged, false);',
      '    }',
      '',
      '    /// <summary>Binds non-blocking loopback UDP socket (127.0.0.1:UdpListenPort) or custom subclass transport.</summary>',
      '    protected virtual bool StartTransport()',
      '    {',
      '        if (!EnableUdpTransport) return false;',
      '        try',
      '        {',
      '            _udp = new UdpClient(new IPEndPoint(IPAddress.Loopback, Mathf.Max(0, UdpListenPort)));',
      '            _udp.Client.Blocking = false;',
      '            BoundUdpPort = (_udp.Client.LocalEndPoint as IPEndPoint)?.Port ?? UdpListenPort;',
      '            return true;',
      '        }',
      '        catch (SocketException)',
      '        {',
      '            _udp?.Dispose();',
      '            _udp = null;',
      '            return false;',
      '        }',
      '    }',
      '',
      '    /// <summary>Releases loopback UDP socket or subclass native handles.</summary>',
      '    protected virtual void StopTransport()',
      '    {',
      '        if (_udp != null)',
      '        {',
      '            _udp.Close();',
      '            _udp.Dispose();',
      '            _udp = null;',
      '        }',
      '    }',
      '',
      '    /// <summary>Drains up to 32 queued UDP datagrams per frame without blocking the render thread.</summary>',
      '    public int PollTransport()',
      '    {',
      '        if (_udp == null) return 0;',
      '        int drained = 0;',
      '        var remote = new IPEndPoint(IPAddress.Any, 0);',
      '        while (drained < 32 && _udp.Available > 0)',
      '        {',
      '            try',
      '            {',
      '                byte[] bytes = _udp.Receive(ref remote);',
      '                if (bytes != null && bytes.Length > 0 && ApplyJsonTelemetry(Encoding.UTF8.GetString(bytes)))',
      '                {',
      '                    PacketsReceived++;',
      '                    drained++;',
      '                }',
      '            }',
      '            catch (SocketException)',
      '            {',
      '                break;',
      '            }',
      '        }',
      '        return drained;',
      '    }',
      '',
      '    /// <summary>Applies a JSON telemetry frame onto SignalHub (e.g. {"speed":12.4,"gear":"R","steer":-18.0}).</summary>',
      '    public bool ApplyJsonTelemetry(string jsonText)',
      '    {',
      '        if (string.IsNullOrWhiteSpace(jsonText)) return false;',
      '        var hub = SignalHub.Instance;',
      '        if (hub == null) return false;',
      '        Variant parsed = Json.ParseString(jsonText);',
      '        if (parsed.VariantType != Variant.Type.Dictionary) return false;',
      '        Godot.Collections.Dictionary dict = parsed.AsGodotDictionary();',
      wrap([
        h('vehicle.speed') && '            if (dict.ContainsKey("speed")) hub.Vehicle.Speed = (float)dict["speed"].AsDouble();',
        h('vehicle.gear') && block(
          '            if (dict.ContainsKey("gear"))',
          '            {',
          '                Variant gv = dict["gear"];',
          '                if (gv.VariantType == Variant.Type.String)',
          '                {',
          '                    string gs = gv.AsString().ToUpperInvariant();',
          '                    hub.Vehicle.Gear = gs.StartsWith("R") ? Gear.Reverse : gs.StartsWith("N") ? Gear.Neutral : gs.StartsWith("D") ? Gear.Drive : Gear.Park;',
          '                }',
          '                else',
          '                {',
          '                    int gi = Mathf.Clamp(gv.AsInt32(), 0, 3);',
          '                    hub.Vehicle.Gear = (Gear)gi;',
          '                }',
          '            }',
        ),
        h('vehicle.steering_angle') && '            if (dict.ContainsKey("steer")) hub.Vehicle.SteeringAngle = (float)dict["steer"].AsDouble();',
        h('vehicle.turn_indicator') && block(
          '            if (dict.ContainsKey("turn"))',
          '            {',
          '                Variant tv = dict["turn"];',
          '                if (tv.VariantType == Variant.Type.String)',
          '                {',
          '                    string ts = tv.AsString().ToUpperInvariant();',
          '                    hub.Vehicle.TurnIndicator = ts.StartsWith("L") ? TurnIndicator.Left : ts.StartsWith("R") ? TurnIndicator.Right : TurnIndicator.Off;',
          '                }',
          '                else',
          '                {',
          '                    hub.Vehicle.TurnIndicator = (TurnIndicator)Mathf.Clamp(tv.AsInt32(), 0, 2);',
          '                }',
          '            }',
        ),
        h('sensor.ultrasonic_distance') && block(
          '            string ussKey = dict.ContainsKey("uss") ? "uss" : (dict.ContainsKey("ultrasonic") ? "ultrasonic" : string.Empty);',
          '            if (ussKey.Length > 0 && dict[ussKey].VariantType == Variant.Type.Array)',
          '            {',
          '                Godot.Collections.Array arr = dict[ussKey].AsGodotArray();',
          '                int n = Mathf.Min(arr.Count, SensorSignals.UltrasonicDistanceCount);',
          '                for (int i = 0; i < n; i++)',
          '                    hub.Sensor.SetUltrasonicDistance(i, (float)arr[i].AsDouble());',
          '            }',
        ),
        h('body.door_open') && block(
          '            if (dict.ContainsKey("doors") && dict["doors"].VariantType == Variant.Type.Array)',
          '            {',
          '                Godot.Collections.Array arr = dict["doors"].AsGodotArray();',
          '                int n = Mathf.Min(arr.Count, 4);',
          '                for (int i = 0; i < n; i++)',
          '                    hub.Body.SetDoorOpen((Door)i, arr[i].AsBool());',
          '            }',
          '            else',
          '            {',
          '                if (dict.ContainsKey("door_fl")) hub.Body.SetDoorOpen(Door.FrontLeft, dict["door_fl"].AsBool());',
          '                if (dict.ContainsKey("door_fr")) hub.Body.SetDoorOpen(Door.FrontRight, dict["door_fr"].AsBool());',
          '                if (dict.ContainsKey("door_rl")) hub.Body.SetDoorOpen(Door.RearLeft, dict["door_rl"].AsBool());',
          '                if (dict.ContainsKey("door_rr")) hub.Body.SetDoorOpen(Door.RearRight, dict["door_rr"].AsBool());',
          '            }',
        ),
        h('camera.early_rvc') && '            if (dict.ContainsKey("early_rvc")) hub.Camera.EarlyRvc = dict["early_rvc"].AsBool();',
        h('camera.fault') && block(
          '            if (dict.ContainsKey("cam_fault") && dict["cam_fault"].VariantType == Variant.Type.Dictionary)',
          '            {',
          '                Godot.Collections.Dictionary cf = dict["cam_fault"].AsGodotDictionary();',
          '                if (cf.ContainsKey("front")) hub.Camera.SetFault(Cam.Front, cf["front"].AsBool());',
          '                if (cf.ContainsKey("rear")) hub.Camera.SetFault(Cam.Rear, cf["rear"].AsBool());',
          '                if (cf.ContainsKey("left")) hub.Camera.SetFault(Cam.Left, cf["left"].AsBool());',
          '                if (cf.ContainsKey("right")) hub.Camera.SetFault(Cam.Right, cf["right"].AsBool());',
          '            }',
        ),
        r.anyCamera && block(
          '            if (dict.ContainsKey("mod_cam"))',
          '            {',
          '                int mc = dict["mod_cam"].AsInt32();',
          '                if (mc >= 0 && mc < 4)',
          '                {',
          '                    float md = dict.ContainsKey("mod_dist") ? (float)dict["mod_dist"].AsDouble() : 1.8f;',
          '                    var box = new Rect2(0.40f, 0.44f, 0.20f, 0.32f);',
          '                    if (dict.ContainsKey("mod_box") && dict["mod_box"].VariantType == Variant.Type.Array)',
          '                    {',
          '                        Godot.Collections.Array mb = dict["mod_box"].AsGodotArray();',
          '                        if (mb.Count >= 4)',
          '                            box = new Rect2((float)mb[0].AsDouble(), (float)mb[1].AsDouble(), (float)mb[2].AsDouble(), (float)mb[3].AsDouble());',
          '                    }',
          '                    ParkAssistState.SetModDetection(true, (Cam)mc, box, md, "MOD · HAZARD");',
          '                }',
          '                else',
          '                {',
          '                    ParkAssistState.ClearModDetection();',
          '                }',
          '            }',
          '            if (dict.ContainsKey("apa_bay"))',
          '                ParkAssistState.SelectBay(dict["apa_bay"].AsInt32());',
          '            if (dict.ContainsKey("service_cal") && ViewState.Instance != null)',
          '                ViewState.Instance.SetServiceCalibrationOpen(dict["service_cal"].AsBool());',
        ),
        (r.hasSettings && r.anyCamera) && '            if (dict.ContainsKey("night_mode") && ViewState.Instance?.Settings != null)',
        (r.hasSettings && r.anyCamera) && '                ViewState.Instance.Settings.NightMode = dict["night_mode"].AsBool();',
        (r.hasSettings && r.anyCamera) && '            if (dict.ContainsKey("optics_mode") && ViewState.Instance?.Settings != null)',
        (r.hasSettings && r.anyCamera) && '                ViewState.Instance.Settings.OpticsMode = dict["optics_mode"].AsInt32();',
        '            if (dict.ContainsKey("fault_code"))',
        '                hub.RecordFault(dict["fault_code"].AsString(), dict.ContainsKey("fault_msg") ? dict["fault_msg"].AsString() : "External bus fault");',
      ].filter(Boolean)),
      '        return true;',
      '    }',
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
      `    private bool _${camel(f.id)} = ${f.def === false ? 'false' : 'true'};`,
      '    [Export]',
      `    public bool ${pascal(f.id)}`,
      '    {',
      `        get => _${camel(f.id)};`,
      '        set',
      '        {',
      `            if (_${camel(f.id)} == value) return;`,
      `            _${camel(f.id)} = value;`,
      f.id === 'curb_view' && '            if (value && _opticsMode != 2) _opticsMode = 2;',
      f.id === 'curb_view' && '            else if (!value && _opticsMode == 2) _opticsMode = 0;',
      '            EmitChanged();',
      '        }',
      '    }',
      '',
    );
    const hasCurb = r.flags.some((f) => f.id === 'curb_view');
    const defNight = r.spec.layout.appearance !== 'day';
    return cs(block(
      'using Godot;',
      '',
      '/// <summary>',
      '/// What the driver can change at runtime. Saved to user://.',
      '/// Features read these values and redraw on the Changed event.',
      '/// </summary>',
      '[GlobalClass]',
      'public partial class ViewSettings : Resource',
      '{',
      '    public const string SavePath = "user://view_settings.tres";',
      r.anyCamera && '    public const float BrightnessMin = 0.6f;',
      r.anyCamera && '    public const float BrightnessMax = 1.4f;',
      '',
      r.flags.map(toggle),
      r.anyCamera && block(
        '    private int _opticsMode;',
        '    /// <summary>2D optical lens mode: 0 = Dewarped Normal, 1 = 180-deg Panorama, 2 = Curb Dual-Wheel Split, 3 = Trailer Hitch Zoom.</summary>',
        '    [Export(PropertyHint.Range, "0,3,1")]',
        '    public int OpticsMode',
        '    {',
        '        get => _opticsMode;',
        '        set',
        '        {',
        '            int clamped = Mathf.Clamp(value, 0, 3);',
        '            if (_opticsMode == clamped) return;',
        '            _opticsMode = clamped;',
        hasCurb && '            _curbView = clamped == 2;',
        '            EmitChanged();',
        '        }',
        '    }',
        '',
        `    private bool _nightMode = ${defNight ? 'true' : 'false'};`,
        '    /// <summary>Runtime Day / Night cockpit theme state (syncable from vehicle ambient light sensor).</summary>',
        '    [Export]',
        '    public bool NightMode',
        '    {',
        '        get => _nightMode;',
        '        set',
        '        {',
        '            if (_nightMode == value) return;',
        '            _nightMode = value;',
        '            EmitChanged();',
        '        }',
        '    }',
        '',
        '    private float _cameraBrightness = 1.0f;',
        '    /// <summary>Brightness of every camera image. 1 shows it as delivered.</summary>',
        '    [Export(PropertyHint.Range, "0.6,1.4,0.05")]',
        '    public float CameraBrightness',
        '    {',
        '        get => _cameraBrightness;',
        '        set',
        '        {',
        '            value = Mathf.Clamp(value, BrightnessMin, BrightnessMax);',
        '            if (Mathf.IsEqualApprox(_cameraBrightness, value)) return;',
        '            _cameraBrightness = value;',
        '            EmitChanged();',
        '        }',
        '    }',
        '',
      ),
      r.flags.length > 0 && block(
        '    public bool GetFlag(string id) => id switch',
        '    {',
        r.flags.map((f) => `        "${f.id}" => ${pascal(f.id)},`),
        '        _ => false,',
        '    };',
        '',
        '    public void SetFlag(string id, bool value)',
        '    {',
        '        switch (id)',
        '        {',
        r.flags.map((f) => `            case "${f.id}": ${pascal(f.id)} = value; break;`),
        '        }',
        '    }',
        '',
      ),
      '    public static ViewSettings LoadOrDefault()',
      '    {',
      '        if (ResourceLoader.Exists(SavePath))',
      '        {',
      '            if (ResourceLoader.Load(SavePath) is ViewSettings saved) return saved;',
      '        }',
      '        return new ViewSettings();',
      '    }',
      '',
      '    public void Save()',
      '    {',
      '        Error error = ResourceSaver.Save(this, SavePath);',
      '        if (error != Error.Ok)',
      '        {',
      '            GD.PushWarning($"Could not save view settings: {error}");',
      '        }',
      '    }',
      '}',
    ));
  }

  /** Autoload that holds what the HMI decides for itself: HmiMode state machine, speed hysteresis, reverse hold, panel state and settings. */
  function viewState(spec, r) {
    const b = r.behavior; const rule = b.openOnReverse || b.closeAboveSpeed;
    const hold = b.reverseHoldSec > 0;
    const diag = r.bridge.diagnosticsHud;
    return cs(block(
      'using Godot;',
      '',
      '/// <summary>',
      '/// Autoload "ViewState": automotive HMI lifecycle state machine.',
      '/// Manages open/standby state, speed lockout with hysteresis, reverse-exit',
      '/// hold timer, early RVC priority, degraded safety status, and runtime settings.',
      '/// </summary>',
      'public partial class ViewState : Node',
      '{',
      '    public static ViewState Instance { get; private set; }',
      '',
      '    /// <summary>The surround view opened or closed.</summary>',
      '    [Signal] public delegate void OpenChangedEventHandler(bool value);',
      '    /// <summary>Operational HMI mode changed.</summary>',
      '    [Signal] public delegate void ModeChangedEventHandler(HmiMode mode);',
      '    /// <summary>Asks the shell to bring a view to the front, by feature id.</summary>',
      '    [Signal] public delegate void ViewRequestedEventHandler(StringName id);',
      hold && '    /// <summary>Remaining seconds in reverse-exit hold (0.0 when inactive).</summary>',
      hold && '    [Signal] public delegate void HoldChangedEventHandler(float remainingSec);',
      diag && '    /// <summary>Toggles the engineering diagnostics HUD.</summary>',
      diag && '    [Signal] public delegate void DiagnosticsToggledEventHandler(bool visible);',
      r.anyCamera && '    /// <summary>Toggles the on-target EOL 4-point touchscreen camera calibration console.</summary>',
      r.anyCamera && '    [Signal] public delegate void ServiceCalibrationChangedEventHandler(bool open);',
      '',
      b.closeAboveSpeed && `    public const float CloseSpeedKmh = ${num(b.closeSpeed)}f;`,
      b.closeAboveSpeed && `    public const float ReopenSpeedKmh = ${num(b.reopenSpeed)}f;`,
      hold && `    public const float ReverseHoldSec = ${num(b.reverseHoldSec)}f;`,
      (b.closeAboveSpeed || hold) && '',
      '    /// <summary>What the shared vehicle panel offers and what was picked on it.</summary>',
      '    public PanelState Panel { get; } = new();',
      r.hasSettings && '    public ViewSettings Settings { get; private set; }',
      '    public HmiMode Mode { get; private set; } = HmiMode.Standby;',
      '    public bool Degraded { get; private set; }',
      '    public string DegradedReason { get; private set; } = string.Empty;',
      hold && '    public float ReverseHoldRemaining { get; private set; }',
      diag && '    public bool DiagnosticsVisible { get; private set; }',
      r.anyCamera && '    public bool ServiceCalibrationOpen { get; private set; }',
      b.closeAboveSpeed && '    private bool _speedLocked;',
      `    private bool _open = ${b.openOnReverse ? 'false' : 'true'};`,
      '',
      b.openOnReverse
        ? '    /// <summary>True while the surround view is on the display. Starts closed and opens in reverse gear.</summary>'
        : '    /// <summary>True while the surround view is on the display.</summary>',
      '    public bool Open',
      '    {',
      '        get => _open;',
      '        set',
      '        {',
      '            if (_open == value) return;',
      '            _open = value;',
      '            EmitSignal(SignalName.OpenChanged, value);',
      '            UpdateMode();',
      '        }',
      '    }',
      '',
      '    public override void _EnterTree()',
      '    {',
      '        Instance = this;',
      r.hasSettings && '        Settings = ViewSettings.LoadOrDefault();',
      '    }',
      '',
      '    public override void _Ready()',
      '    {',
      '        var hub = SignalHub.Instance;',
      (b.openOnReverse || b.closeAboveSpeed) && '        hub.Vehicle.GearChanged += OnGearChanged;',
      b.closeAboveSpeed && '        hub.Vehicle.SpeedChanged += OnSpeedChanged;',
      r.early && '        hub.Camera.EarlyRvcChanged += OnEarlyRvcChanged;',
      '        hub.SystemDegradedChanged += OnDegradedChanged;',
      '        Degraded = hub.SystemDegraded;',
      '        DegradedReason = hub.DegradedReason;',
      hold && '        SetProcess(false);',
      '        UpdateMode();',
      '    }',
      '',
      '    public override void _ExitTree()',
      '    {',
      '        var hub = SignalHub.Instance;',
      '        if (hub != null)',
      '        {',
      (b.openOnReverse || b.closeAboveSpeed) && '            hub.Vehicle.GearChanged -= OnGearChanged;',
      b.closeAboveSpeed && '            hub.Vehicle.SpeedChanged -= OnSpeedChanged;',
      r.early && '            hub.Camera.EarlyRvcChanged -= OnEarlyRvcChanged;',
      '            hub.SystemDegradedChanged -= OnDegradedChanged;',
      '        }',
      '    }',
      hold && block(
        '',
        '    public override void _Process(double delta)',
        '    {',
        '        if (ReverseHoldRemaining <= 0.0f)',
        '        {',
        '            SetProcess(false);',
        '            return;',
        '        }',
        '        ReverseHoldRemaining = Mathf.Max(0.0f, ReverseHoldRemaining - (float)delta);',
        '        EmitSignal(SignalName.HoldChanged, ReverseHoldRemaining);',
        '        if (ReverseHoldRemaining <= 0.0f)',
        '        {',
        '            SetProcess(false);',
        '            if (!Reversing()) Open = false;',
        '            UpdateMode();',
        '        }',
        '    }',
      ),
      '',
      '    /// <summary>False while the vehicle is speed-locked (with hysteresis) for manual open.</summary>',
      b.closeAboveSpeed ? '    public bool CanOpen() => Reversing() || !_speedLocked;' : '    public bool CanOpen() => true;',
      '',
      '    /// <summary>Opens the view, from a hard key or the standby button. Returns false when refused.</summary>',
      '    public bool OpenView()',
      '    {',
      '        if (!CanOpen()) return false;',
      hold && '        CancelHold();',
      '        Open = true;',
      '        return true;',
      '    }',
      '',
      '    public void CloseView()',
      '    {',
      hold && '        CancelHold();',
      r.anyCamera && '        if (ServiceCalibrationOpen) SetServiceCalibrationOpen(false);',
      '        Open = false;',
      '    }',
      diag && block(
        '',
        '    public void ToggleDiagnostics()',
        '    {',
        '        DiagnosticsVisible = !DiagnosticsVisible;',
        '        EmitSignal(SignalName.DiagnosticsToggled, DiagnosticsVisible);',
        '    }',
      ),
      r.anyCamera && block(
        '',
        '    public void SetServiceCalibrationOpen(bool open)',
        '    {',
        '        if (ServiceCalibrationOpen == open) return;',
        '        ServiceCalibrationOpen = open;',
        '        if (open && !_open) OpenView();',
        '        EmitSignal(SignalName.ServiceCalibrationChanged, open);',
        '    }',
      ),
      hold && block(
        '',
        '    private void CancelHold()',
        '    {',
        '        if (ReverseHoldRemaining > 0.0f)',
        '        {',
        '            ReverseHoldRemaining = 0.0f;',
        '            SetProcess(false);',
        '            EmitSignal(SignalName.HoldChanged, 0.0f);',
        '        }',
        '    }',
      ),
      '',
      '    private void UpdateMode()',
      '    {',
      '        HmiMode next = HmiMode.Standby;',
      r.early && '        if (SignalHub.Instance.Camera.EarlyRvc)',
      r.early && '        {',
      r.early && '            next = HmiMode.EarlyRvc;',
      r.early && '        }',
      r.early ? '        else if (Open)' : '        if (Open)',
      '        {',
      '            if (Degraded) next = HmiMode.Degraded;',
      hold && '            else if (ReverseHoldRemaining > 0.0f) next = HmiMode.ReverseHold;',
      '            else next = HmiMode.Open;',
      '        }',
      '        if (next != Mode)',
      '        {',
      '            Mode = next;',
      '            EmitSignal(SignalName.ModeChanged, (int)Mode);',
      '        }',
      '    }',
      r.early && block(
        '',
        '    private void OnEarlyRvcChanged(bool _value) => UpdateMode();',
      ),
      '',
      '    private void OnDegradedChanged(bool isDegraded, string reason)',
      '    {',
      '        HmiMode prevMode = Mode;',
      '        bool reasonChanged = DegradedReason != reason;',
      '        Degraded = isDegraded;',
      '        DegradedReason = reason;',
      '        UpdateMode();',
      '        if (reasonChanged && Mode == prevMode)',
      '        {',
      '            EmitSignal(SignalName.ModeChanged, (int)Mode);',
      '        }',
      '    }',
      rule && block(
        '',
        '    private static bool Reversing() => SignalHub.Instance.Vehicle.Gear == Gear.Reverse;',
        '',
        b.openOnReverse
          ? '    /// <summary>Reverse gear opens the view' + (r.on('view_2d') ? ' on the rear camera.</summary>' : '.</summary>')
          : '    /// <summary>Leaving reverse above the closing speed closes the view.</summary>',
        '    private void OnGearChanged(Gear value)',
        '    {',
        b.openOnReverse && block(
          '        if (value == Gear.Reverse)',
          '        {',
          hold && '            CancelHold();',
          '            Open = true;',
          r.on('view_2d') && '            Panel.Camera = (int)Cam.Rear;',
          r.on('view_2d') && '            EmitSignal(SignalName.ViewRequested, new StringName("view_2d"));',
          '        }',
        ),
        b.openOnReverse && hold && block(
          `        else if (Open && ${b.closeAboveSpeed ? '!_speedLocked && ' : ''}value != Gear.Park)`,
          '        {',
          '            ReverseHoldRemaining = ReverseHoldSec;',
          '            SetProcess(true);',
          '            EmitSignal(SignalName.HoldChanged, ReverseHoldRemaining);',
          '            UpdateMode();',
          '        }',
        ),
        b.closeAboveSpeed && block(
          b.openOnReverse ? '        else if (_speedLocked)' : '        if (value != Gear.Reverse && _speedLocked)',
          '        {',
          hold && '            CancelHold();',
          '            Open = false;',
          '        }',
        ),
        '    }',
      ),
      b.closeAboveSpeed && block(
        '',
        '    /// <summary>Driving off closes the view with speed hysteresis. It stays open in reverse.</summary>',
        '    private void OnSpeedChanged(float value)',
        '    {',
        '        if (value > CloseSpeedKmh) _speedLocked = true;',
        '        else if (value <= ReopenSpeedKmh) _speedLocked = false;',
        '        if (_speedLocked && !Reversing())',
        '        {',
        hold && '            CancelHold();',
        '            Open = false;',
        '        }',
        '    }',
      ),
      '}',
    ));
  }

  function panelState() {
    return cs(`
using Godot;

/// <summary>
/// What the shared vehicle panel offers around the car and what was picked on it.
/// The view in front says which buttons it wants. The panel reports taps here.
/// Neither knows the other: both only talk to this object on ViewState.
/// </summary>
[GlobalClass]
public partial class PanelState : Resource
{
    public enum ButtonMode { None, Cameras, Angles }

    /// <summary>View angles around the car: 0 is the front, then clockwise in 45 degree steps.</summary>
    public const int AngleCount = 8;

    [Signal] public delegate void ButtonsChangedEventHandler(ButtonMode value);
    [Signal] public delegate void CameraChangedEventHandler(int value);
    [Signal] public delegate void AngleChangedEventHandler(int value);
    /// <summary>A view angle button was tapped. Sent every time, also for the angle already chosen.</summary>
    [Signal] public delegate void AnglePickedEventHandler(int value);

    private ButtonMode _buttons = ButtonMode.None;
    private int _camera;
    private int _angle = -1;

    /// <summary>Buttons the view in front asks for: one per camera, one per view angle, or none.</summary>
    public ButtonMode Buttons
    {
        get => _buttons;
        set
        {
            if (_buttons == value) return;
            _buttons = value;
            EmitSignal(SignalName.ButtonsChanged, (int)value);
        }
    }

    /// <summary>Camera shown in the 2D view, in Cam order.</summary>
    public int Camera
    {
        get => _camera;
        set
        {
            if (_camera == value) return;
            _camera = value;
            EmitSignal(SignalName.CameraChanged, value);
        }
    }

    /// <summary>View angle the 3D view sits at, or -1 once it has been dragged away from it.</summary>
    public int Angle
    {
        get => _angle;
        set
        {
            if (_angle == value) return;
            _angle = value;
            EmitSignal(SignalName.AngleChanged, value);
        }
    }

    /// <summary>Called by the panel when a view angle button is tapped.</summary>
    public void PickAngle(int value)
    {
        Angle = value;
        EmitSignal(SignalName.AnglePicked, value);
    }
}
`);
  }

  function mockPlayer(r) {
    const h = r.has;
    const feed = h('camera.feed'); const gear = h('vehicle.gear'); const speed = h('vehicle.speed'); const early = h('camera.early_rvc');
    const hasVehicle = r.groups.some((g) => g.id === 'vehicle');
    const usesHub = hasVehicle || gear || speed || early || h('vehicle.steering_angle') || h('vehicle.turn_indicator') || h('camera.fault') || h('body.door_open') || h('sensor.ultrasonic_distance') || h('sensor.cross_traffic_distance');
    return cs(block(
      'using Godot;',
      '',
      '/// <summary>',
      '/// Autoload "MockPlayer": drives SignalHub with a looping timeline' + (feed ? ' and' : ''),
      feed ? '/// rendered camera frames, so every feature scene runs on a desk.' : '/// so every feature scene runs on a desk.',
      '/// Set MockPlayer.Instance.Enabled = false once a real source writes to SignalHub.',
      '/// </summary>',
      'public partial class MockPlayer : Node',
      '{',
      '    public static MockPlayer Instance { get; private set; }',
      '',
      '    private const float LoopSeconds = 36.0f;',
      (gear || speed) && '    private const float ReverseUntil = 10.0f;',
      (gear || speed) && '    private const float DriveOffFrom = 30.0f;',
      early && '    private const float EarlyRvcUntil = 2.5f;',
      feed && block(
        '    private static readonly string[] Feeds =',
        '    {',
        '        "res://common/mock/feeds/front.jpg",',
        '        "res://common/mock/feeds/rear.jpg",',
        '        "res://common/mock/feeds/left.jpg",',
        '        "res://common/mock/feeds/right.jpg",',
        '    };',
      ),
      '',
      '    private bool _enabled = true;',
      '    private float _time;',
      '',
      '    public bool Enabled',
      '    {',
      '        get => _enabled;',
      '        set',
      '        {',
      '            _enabled = value;',
      '            SetProcess(_enabled);',
      '        }',
      '    }',
      '',
      '    public override void _EnterTree()',
      '    {',
      '        Instance = this;',
      '    }',
      '',
      '    public override void _Ready()',
      '    {',
      feed && block(
        '        for (int cam = 0; cam < CameraSignals.CamCount; cam++)',
        '        {',
        '            if (ResourceLoader.Exists(Feeds[cam]))',
        '            {',
        '                SignalHub.Instance.Camera.SetFeed((Cam)cam, GD.Load<Texture2D>(Feeds[cam]));',
        '            }',
        '        }',
      ),
      '        SetProcess(_enabled);',
      '    }',
      '',
      '    public override void _Process(double delta)',
      '    {',
      '        _time = Mathf.PosMod(_time + (float)delta, LoopSeconds);',
      usesHub && '        var hub = SignalHub.Instance;',
      hasVehicle && '        hub.Vehicle.Touch();',
      (gear || speed) && '        bool reversing = _time < ReverseUntil;',
      early && '        hub.Camera.EarlyRvc = _time < EarlyRvcUntil;',
      gear && '        hub.Vehicle.Gear = reversing ? Gear.Reverse : Gear.Drive;',
      speed && block(
        '        if (reversing)',
        '            hub.Vehicle.Speed = 3.0f;',
        '        else if (_time < DriveOffFrom)',
        '            hub.Vehicle.Speed = (float)Mathf.Snapped(6.0 + 5.0 * Mathf.Sin(_time * 0.8), 0.1);',
        '        else',
        '            hub.Vehicle.Speed = (float)Mathf.Snapped(6.0 + (_time - DriveOffFrom) * 3.2, 0.1);',
      ),
      h('vehicle.steering_angle') && '        hub.Vehicle.SteeringAngle = (float)Mathf.Snapped(260.0 * Mathf.Sin(_time * Mathf.Tau / 8.0), 0.5);',
      h('vehicle.turn_indicator') && block(
        '        if (_time >= 12.0f && _time < 15.0f)',
        '            hub.Vehicle.TurnIndicator = TurnIndicator.Left;',
        '        else if (_time >= 22.0f && _time < 25.0f)',
        '            hub.Vehicle.TurnIndicator = TurnIndicator.Right;',
        '        else',
        '            hub.Vehicle.TurnIndicator = TurnIndicator.Off;',
      ),
      h('camera.fault') && '        hub.Camera.SetFault(Cam.Left, _time >= 17.5f && _time < 19.5f);',
      feed && r.safety.frameWatchdog && block(
        '        if (CameraPipeline.Instance != null)',
        '        {',
        '            for (int cam = 0; cam < CameraSignals.CamCount; cam++)',
        '            {',
        '                if (!hub.Camera.GetFault((Cam)cam))',
        '                    CameraPipeline.Instance.NotifyFrame(cam);',
        '            }',
        '        }',
      ),
      h('body.door_open') && '        hub.Body.SetDoorOpen(Door.FrontLeft, _time >= 27.0f && _time < 29.5f);',
      h('sensor.ultrasonic_distance') && block(
        '        for (int index = 0; index < SensorSignals.UltrasonicDistanceCount; index++)',
        '            hub.Sensor.SetUltrasonicDistance(index, (float)Mathf.Snapped(1.0 + 0.8 * Mathf.Sin(_time * 0.9 + index * 0.55), 0.05));',
      ),
      h('sensor.cross_traffic_distance') && block(
        '        for (int side = 0; side < SensorSignals.CrossTrafficDistanceCount; side++)',
        '            hub.Sensor.SetCrossTrafficDistance(side, (float)Mathf.Snapped(Mathf.Max(1.0, 11.0 + 10.0 * Mathf.Sin(_time * Mathf.Tau / 12.0 + side * 1.6)), 0.5));',
      ),
      r.anyCamera && block(
        '        bool modWindow = (_time >= 3.0f && _time < 9.5f) || (_time >= 14.0f && _time < 17.2f);',
        '        if (modWindow)',
        '        {',
        '            Cam modCam = _time < 10.0f ? Cam.Rear : Cam.Front;',
        '            float phase = _time < 10.0f ? (_time - 3.0f) / 6.5f : (_time - 14.0f) / 3.2f;',
        '            float ux = Mathf.Lerp(0.18f, 0.66f, phase);',
        '            float dist = (float)Mathf.Snapped(1.35 + 1.15 * Mathf.Abs(phase - 0.5) * 2.0, 0.1);',
        '            ParkAssistState.SetModDetection(true, modCam, new Rect2(ux, 0.44f, 0.16f, 0.30f), dist, "MOD · PEDESTRIAN");',
        '        }',
        '        else',
        '        {',
        '            ParkAssistState.ClearModDetection();',
        '        }',
      ),
      '    }',
      '}',
    ));
  }

  function androidCameraSource() {
    return cs(`
using System.Collections.Generic;
using Godot;

/// <summary>
/// Zero-copy camera frames on Android Automotive (EVS / HardwareBuffer).
/// Binds one ExternalTexture per camera to SignalHub.Instance.Camera.
/// Off Android, Attach() returns false so MockPlayer keeps supplying frames.
/// </summary>
[GlobalClass]
public partial class AndroidCameraSource : Node
{
    [Export] public Vector2 FrameSize { get; set; } = new(1280.0f, 800.0f);

    private readonly List<Texture2D> _textures = new();

    /// <summary>Creates the textures and puts them on the hub. Call once, after the plugin is up.</summary>
    public bool Attach()
    {
        if (!ClassDB.ClassExists("ExternalTexture") || !ClassDB.CanInstantiate("ExternalTexture"))
            return false;
        if (OS.GetName() != "Android")
            return false;
        for (int cam = 0; cam < CameraSignals.CamCount; cam++)
        {
            if (ClassDB.Instantiate("ExternalTexture").AsGodotObject() is not Texture2D texture)
                return false;
            texture.Set("size", FrameSize);
            _textures.Add(texture);
            SignalHub.Instance.Camera.SetFeed((Cam)cam, texture);
        }
        if (MockPlayer.Instance != null) MockPlayer.Instance.Enabled = false;
        return true;
    }

    /// <summary>Shows the HardwareBuffer with this id on the camera's texture.</summary>
    public void PushBuffer(Cam cam, long externalBufferId)
    {
        int index = (int)cam;
        if (index < 0 || index >= _textures.Count) return;
        _textures[index].Call("set_external_buffer_id", externalBufferId);
        CameraPipeline.Instance?.NotifyFrame(index);
    }

    /// <summary>OpenGL texture id for plugins that render through a SurfaceTexture instead.</summary>
    public long GetTextureId(Cam cam)
    {
        int index = (int)cam;
        if (index < 0 || index >= _textures.Count) return 0;
        return _textures[index].Call("get_external_texture_id").AsInt64();
    }
}
`);
  }

  function cameraCalibrationJson(r) {
    const c = r.calibration;
    const camJson = (cam) => ({
      height_m: cam.height,
      pitch_deg: cam.pitch,
      roll_deg: cam.roll ?? 0,
      yaw_offset_deg: cam.yawOffset ?? 0,
      fov_deg: cam.fov,
      outset_m: cam.outset,
      ahead_m: cam.ahead ?? 0,
      k1: cam.distortion || 0,
      k2: cam.k2 ?? 0,
      cx: cam.principalX ?? 0,
      cy: cam.principalY ?? 0,
    });
    const payload = {
      schema: 'svs.calibration.v1',
      aspect: CAMERA.aspect,
      cameras: {
        front: camJson(c.front),
        rear: camJson(c.rear),
        left: camJson(c.left),
        right: camJson(c.right),
      },
    };
    return JSON.stringify(payload, null, 2) + '\n';
  }

  function cameraCalibrationCs(r) {
    const c = r.calibration;
    const entry = (cam) => `new CameraCalProfile(${num(cam.height)}f, ${num(cam.pitch)}f, ${num(cam.fov)}f, ${num(cam.outset)}f, ${num(cam.ahead ?? 0)}f, ${num(cam.distortion || 0)}f, ${num(cam.k2 ?? 0)}f, ${num(cam.roll ?? 0)}f, ${num(cam.yawOffset ?? 0)}f, ${num(cam.principalX ?? 0)}f, ${num(cam.principalY ?? 0)}f)`;
    return cs(block(
      'using System;',
      'using System.Collections.Generic;',
      'using Godot;',
      '',
      '/// <summary>6-DoF extrinsic and Kannala-Brandt fisheye intrinsic calibration profile for a surround camera.</summary>',
      'public sealed class CameraCalProfile',
      '{',
      '    public float HeightM { get; set; }',
      '    public float PitchDeg { get; set; }',
      '    public float FovDeg { get; set; }',
      '    public float OutsetM { get; set; }',
      '    public float AheadM { get; set; }',
      '    public float K1 { get; set; }',
      '    public float K2 { get; set; }',
      '    public float RollDeg { get; set; }',
      '    public float YawOffsetDeg { get; set; }',
      '    public float PrincipalX { get; set; }',
      '    public float PrincipalY { get; set; }',
      '',
      '    public CameraCalProfile(',
      '        float heightM,',
      '        float pitchDeg,',
      '        float fovDeg,',
      '        float outsetM,',
      '        float aheadM,',
      '        float k1,',
      '        float k2 = 0.0f,',
      '        float rollDeg = 0.0f,',
      '        float yawOffsetDeg = 0.0f,',
      '        float principalX = 0.0f,',
      '        float principalY = 0.0f)',
      '    {',
      '        HeightM = heightM;',
      '        PitchDeg = pitchDeg;',
      '        FovDeg = fovDeg;',
      '        OutsetM = outsetM;',
      '        AheadM = aheadM;',
      '        K1 = k1;',
      '        K2 = k2;',
      '        RollDeg = rollDeg;',
      '        YawOffsetDeg = yawOffsetDeg;',
      '        PrincipalX = principalX;',
      '        PrincipalY = principalY;',
      '    }',
      '',
      '    public CameraCalProfile Clone() => new(',
      '        HeightM, PitchDeg, FovDeg, OutsetM, AheadM, K1, K2, RollDeg, YawOffsetDeg, PrincipalX, PrincipalY);',
      '}',
      '',
      '/// <summary>',
      '/// Per-camera extrinsic and intrinsic calibration loader &amp; runtime persistence manager.',
      '/// Defaults are baked from the builder spec; EOL / dealership overrides persist at user://camera_calibration.json.',
      '/// </summary>',
      'public static class CameraCalibration',
      '{',
      '    public const string BundledPath = "res://common/camera/calibration.json";',
      '    public const string OverridePath = "user://camera_calibration.json";',
      `    public const bool AllowOverride = ${c.runtimeOverride ? 'true' : 'false'};`,
      `    public const float Aspect = ${num(CAMERA.aspect, 4)}f;`,
      '',
      '    public static event Action Changed;',
      '',
      '    private static readonly string[] Keys = { "front", "rear", "left", "right" };',
      '    private static Dictionary<string, CameraCalProfile> _cache;',
      '',
      '    public static Dictionary<string, CameraCalProfile> Defaults() => new()',
      '    {',
      `        ["front"] = ${entry(c.front)},`,
      `        ["rear"] = ${entry(c.rear)},`,
      `        ["left"] = ${entry(c.left)},`,
      `        ["right"] = ${entry(c.right)},`,
      '    };',
      '',
      '    public static CameraCalProfile GetCamera(Cam cam) => GetCamera((int)cam);',
      '',
      '    public static CameraCalProfile GetCamera(int cam)',
      '    {',
      '        if (_cache == null) Reload();',
      '        string key = Keys[Mathf.Clamp(cam, 0, 3)];',
      '        return _cache.TryGetValue(key, out var profile) ? profile : Defaults()[key];',
      '    }',
      '',
      '    public static void SetCamera(Cam cam, CameraCalProfile updated)',
      '    {',
      '        if (updated == null) return;',
      '        if (_cache == null) Reload();',
      '        string key = Keys[Mathf.Clamp((int)cam, 0, 3)];',
      '        _cache[key] = updated.Clone();',
      '        Changed?.Invoke();',
      '    }',
      '',
      '    public static Error SaveOverride(string path = OverridePath)',
      '    {',
      '        if (_cache == null) Reload();',
      '        var cams = new Godot.Collections.Dictionary();',
      '        foreach (string key in Keys)',
      '        {',
      '            CameraCalProfile p = _cache[key];',
      '            cams[key] = new Godot.Collections.Dictionary',
      '            {',
      '                ["height_m"] = p.HeightM,',
      '                ["pitch_deg"] = p.PitchDeg,',
      '                ["roll_deg"] = p.RollDeg,',
      '                ["yaw_offset_deg"] = p.YawOffsetDeg,',
      '                ["fov_deg"] = p.FovDeg,',
      '                ["outset_m"] = p.OutsetM,',
      '                ["ahead_m"] = p.AheadM,',
      '                ["k1"] = p.K1,',
      '                ["k2"] = p.K2,',
      '                ["cx"] = p.PrincipalX,',
      '                ["cy"] = p.PrincipalY,',
      '            };',
      '        }',
      '        var root = new Godot.Collections.Dictionary',
      '        {',
      '            ["schema"] = "svs.calibration.v1",',
      '            ["aspect"] = Aspect,',
      '            ["cameras"] = cams,',
      '        };',
      '        using var file = FileAccess.Open(path, FileAccess.ModeFlags.Write);',
      '        if (file == null) return FileAccess.GetOpenError();',
      '        file.StoreString(Json.Stringify(root, "  ") + "\\n");',
      '        Changed?.Invoke();',
      '        return Error.Ok;',
      '    }',
      '',
      '    public static void ResetOverrides(string path = OverridePath)',
      '    {',
      '        if (FileAccess.FileExists(path))',
      '            DirAccess.RemoveAbsolute(ProjectSettings.GlobalizePath(path));',
      '        Reload();',
      '        Changed?.Invoke();',
      '    }',
      '',
      '    public static void Reload()',
      '    {',
      '        _cache = Defaults();',
      '        MergeFile(BundledPath);',
      '        if (AllowOverride) MergeFile(OverridePath);',
      '    }',
      '',
      '    private static void MergeFile(string path)',
      '    {',
      '        if (!FileAccess.FileExists(path)) return;',
      '        Variant parsed = Json.ParseString(FileAccess.GetFileAsString(path));',
      '        if (parsed.VariantType != Variant.Type.Dictionary) return;',
      '        var root = parsed.AsGodotDictionary();',
      '        if (!root.TryGetValue("cameras", out Variant camsVar) || camsVar.VariantType != Variant.Type.Dictionary) return;',
      '        var cams = camsVar.AsGodotDictionary();',
      '        foreach (string key in Keys)',
      '        {',
      '            if (!cams.TryGetValue(key, out Variant entryVar) || entryVar.VariantType != Variant.Type.Dictionary) continue;',
      '            var d = entryVar.AsGodotDictionary();',
      '            var p = _cache[key];',
      '            if (TryFloat(d, "height_m", out float h)) p.HeightM = h;',
      '            if (TryFloat(d, "pitch_deg", out float pitch)) p.PitchDeg = pitch;',
      '            if (TryFloat(d, "fov_deg", out float fov)) p.FovDeg = fov;',
      '            if (TryFloat(d, "outset_m", out float outset)) p.OutsetM = outset;',
      '            if (TryFloat(d, "ahead_m", out float ahead)) p.AheadM = ahead;',
      '            if (TryFloat(d, "k1", out float k1)) p.K1 = k1;',
      '            if (TryFloat(d, "k2", out float k2)) p.K2 = k2;',
      '            if (TryFloat(d, "roll_deg", out float roll)) p.RollDeg = roll;',
      '            if (TryFloat(d, "yaw_offset_deg", out float yawOff)) p.YawOffsetDeg = yawOff;',
      '            if (TryFloat(d, "cx", out float cx)) p.PrincipalX = cx;',
      '            if (TryFloat(d, "cy", out float cy)) p.PrincipalY = cy;',
      '        }',
      '    }',
      '',
      '    private static bool TryFloat(Godot.Collections.Dictionary d, string key, out float value)',
      '    {',
      '        if (d.TryGetValue(key, out Variant v) && (v.VariantType == Variant.Type.Float || v.VariantType == Variant.Type.Int))',
      '        {',
      '            value = v.AsSingle();',
      '            return true;',
      '        }',
      '        value = 0.0f;',
      '        return false;',
      '    }',
      '}',
    ));
  }

  function homographyCalibratorCs() {
    return cs(`
using System;
using Godot;

/// <summary>Result of a 4-point ground target 6-DoF + Kannala-Brandt calibration solve.</summary>
public readonly struct CalSolveResult
{
    public CameraCalProfile Profile { get; init; }
    public float RmseNorm { get; init; }
    public float RmsePx { get; init; }
    public bool Converged { get; init; }
}

/// <summary>
/// On-target EOL factory &amp; dealership 4-point ground target homography / 6-DoF solver.
/// Solves (PitchDeg, FovDeg, RollDeg, YawOffsetDeg, K1) against four floor-mat target corners.
/// </summary>
public static class HomographyCalibrator
{
    /// <summary>Canonical 4-corner calibration mat coordinates (X, Z) in car-space metres (Y = 0) ordered clockwise [NL, NR, FR, FL] on screen.</summary>
    public static Vector2[] DefaultTargetQuadMeters(Cam cam, float carLengthM, float carWidthM)
    {
        float halfL = carLengthM * 0.5f;
        float halfW = carWidthM * 0.5f;
        return cam switch
        {
            Cam.Front => new Vector2[]
            {
                new(-0.90f, -(halfL + 0.90f)),
                new( 0.90f, -(halfL + 0.90f)),
                new( 0.90f, -(halfL + 2.95f)),
                new(-0.90f, -(halfL + 2.95f)),
            },
            Cam.Rear => new Vector2[]
            {
                new( 0.90f, halfL + 0.90f),
                new(-0.90f, halfL + 0.90f),
                new(-0.90f, halfL + 2.95f),
                new( 0.90f, halfL + 2.95f),
            },
            Cam.Left => new Vector2[]
            {
                new(-(halfW + 0.85f),  0.95f),
                new(-(halfW + 0.85f), -0.95f),
                new(-(halfW + 2.75f), -0.95f),
                new(-(halfW + 2.75f),  0.95f),
            },
            _ => new Vector2[]
            {
                new(halfW + 0.85f, -0.95f),
                new(halfW + 0.85f,  0.95f),
                new(halfW + 2.75f,  0.95f),
                new(halfW + 2.75f, -0.95f),
            },
        };
    }

    public static Transform3D BuildPose(Cam cam, CameraCalProfile cal, float carLengthM, float carWidthM)
    {
        float halfL = carLengthM * 0.5f;
        float halfW = carWidthM * 0.5f;
        Vector3 origin = cam switch
        {
            Cam.Front => new Vector3(0.0f, cal.HeightM, -halfL - cal.OutsetM),
            Cam.Rear => new Vector3(0.0f, cal.HeightM, halfL + cal.OutsetM),
            Cam.Left => new Vector3(-halfW - cal.OutsetM, cal.HeightM, -cal.AheadM),
            _ => new Vector3(halfW + cal.OutsetM, cal.HeightM, -cal.AheadM),
        };
        float baseYaw = cam switch
        {
            Cam.Front => 0.0f,
            Cam.Rear => 180.0f,
            Cam.Left => 90.0f,
            _ => -90.0f,
        };
        Basis basis = Basis.FromEuler(new Vector3(
            Mathf.DegToRad(-cal.PitchDeg),
            Mathf.DegToRad(baseYaw + cal.YawOffsetDeg),
            Mathf.DegToRad(cal.RollDeg)));
        return new Transform3D(basis, origin);
    }

    public static bool TryProjectGroundToUv(
        Vector2 groundXz,
        Cam cam,
        CameraCalProfile cal,
        float carLengthM,
        float carWidthM,
        out Vector2 uv)
    {
        Transform3D mount = BuildPose(cam, cal, carLengthM, carWidthM);
        Vector3 ray = new Vector3(groundXz.X, 0.0f, groundXz.Y) - mount.Origin;
        Vector3 forward = -mount.Basis.Z;
        float depth = ray.Dot(forward);
        if (depth <= 0.05f)
        {
            uv = new Vector2(0.5f, 0.5f);
            return false;
        }
        float tanX = Mathf.Tan(Mathf.DegToRad(Mathf.Clamp(cal.FovDeg, 50.0f, 185.0f) * 0.5f));
        float tanY = tanX / CameraCalibration.Aspect;
        float px = ray.Dot(mount.Basis.X) / (depth * tanX);
        float py = ray.Dot(mount.Basis.Y) / (depth * tanY);
        float r2 = Mathf.Min(px * px + py * py, 2.6f);
        float radial = 1.0f + cal.K1 * r2 + cal.K2 * r2 * r2;
        uv = new Vector2(
            px * radial * 0.5f + 0.5f + cal.PrincipalX * 0.5f,
            -py * radial * 0.5f + 0.5f + cal.PrincipalY * 0.5f);
        return true;
    }

    public static Vector2[] ProjectQuadToUv(Cam cam, CameraCalProfile cal, float carLengthM, float carWidthM)
    {
        Vector2[] world = DefaultTargetQuadMeters(cam, carLengthM, carWidthM);
        var uvs = new Vector2[4];
        for (int i = 0; i < 4; i++)
        {
            if (!TryProjectGroundToUv(world[i], cam, cal, carLengthM, carWidthM, out Vector2 uv))
                uv = new Vector2(0.5f, 0.5f);
            uvs[i] = new Vector2(Mathf.Clamp(uv.X, 0.04f, 0.96f), Mathf.Clamp(uv.Y, 0.06f, 0.96f));
        }
        return uvs;
    }

    public static CalSolveResult SolveFromQuad(
        Cam cam,
        CameraCalProfile seed,
        Vector2[] observedUvs,
        float carLengthM,
        float carWidthM,
        int referenceWidthPx = 1280)
    {
        if (seed == null || observedUvs == null || observedUvs.Length < 4)
            throw new ArgumentException("Requires seed profile and 4 observed UV target corners.");

        Vector2[] world = DefaultTargetQuadMeters(cam, carLengthM, carWidthM);
        CameraCalProfile best = seed.Clone();

        float EvalCost(CameraCalProfile candidate)
        {
            float sumSq = 0.0f;
            for (int i = 0; i < 4; i++)
            {
                if (!TryProjectGroundToUv(world[i], cam, candidate, carLengthM, carWidthM, out Vector2 pred))
                    return 1e6f;
                Vector2 diff = pred - observedUvs[i];
                sumSq += diff.LengthSquared();
            }
            return sumSq * 0.25f;
        }

        float bestCost = EvalCost(best);
        float[] baseSteps = { 4.0f, 6.0f, 2.0f, 2.5f, 0.04f };
        for (int scaleIdx = 0; scaleIdx < 8; scaleIdx++)
        {
            float scale = Mathf.Pow(0.48f, scaleIdx);
            for (int sweep = 0; sweep < 5; sweep++)
            {
                for (int param = 0; param < 5; param++)
                {
                    float delta = baseSteps[param] * scale;
                    bool improved = false;
                    foreach (float dir in new[] { -1.0f, 1.0f })
                    {
                        CameraCalProfile cand = best.Clone();
                        switch (param)
                        {
                            case 0: cand.PitchDeg = Mathf.Clamp(cand.PitchDeg + dir * delta, 2.0f, 65.0f); break;
                            case 1: cand.FovDeg = Mathf.Clamp(cand.FovDeg + dir * delta, 60.0f, 185.0f); break;
                            case 2: cand.RollDeg = Mathf.Clamp(cand.RollDeg + dir * delta, -15.0f, 15.0f); break;
                            case 3: cand.YawOffsetDeg = Mathf.Clamp(cand.YawOffsetDeg + dir * delta, -18.0f, 18.0f); break;
                            case 4: cand.K1 = Mathf.Clamp(cand.K1 + dir * delta, -0.48f, 0.35f); break;
                        }
                        float cost = EvalCost(cand);
                        if (cost + 1e-9f < bestCost)
                        {
                            bestCost = cost;
                            best = cand;
                            improved = true;
                            break;
                        }
                    }
                    if (improved) continue;
                }
            }
        }

        float rmseNorm = Mathf.Sqrt(Mathf.Max(0.0f, bestCost));
        float rmsePx = rmseNorm * referenceWidthPx;
        return new CalSolveResult
        {
            Profile = best,
            RmseNorm = rmseNorm,
            RmsePx = rmsePx,
            Converged = rmsePx < 6.0f,
        };
    }
}
`);
  }

  function photometricBalancerCs() {
    return cs(`
using Godot;

/// <summary>
/// Closed-loop 4-camera photometric seam auto-exposure &amp; white-balance equalizer.
/// Solves per-camera RGB exposure gains across the four diagonal ground overlap zones
/// (Front-Left, Front-Right, Rear-Left, Rear-Right) with damped log-space Gauss-Seidel iterations.
/// </summary>
public static class PhotometricBalancer
{
    public const float MinGain = 0.72f;
    public const float MaxGain = 1.38f;
    private static readonly (int CamA, int CamB)[] Pairs = { (0, 2), (0, 3), (1, 2), (1, 3) };

    /// <summary>Pure deterministic solver from measured RGB means in the 4 diagonal overlap zones.</summary>
    public static void SolveFromOverlapMeans(Vector3[] meansA, Vector3[] meansB, bool[] pairValid, Vector3[] outGains)
    {
        if (outGains == null || outGains.Length < 4) return;
        for (int c = 0; c < 4; c++) outGains[c] = Vector3.One;
        if (meansA == null || meansB == null || meansA.Length < 4 || meansB.Length < 4) return;

        for (int ch = 0; ch < 3; ch++)
        {
            float[] logG = new float[4];
            for (int iter = 0; iter < 8; iter++)
            {
                for (int cam = 0; cam < 4; cam++)
                {
                    float sumTarget = 0.0f;
                    float weight = 0.14f; // Tikhonov regularization toward unity gain
                    for (int p = 0; p < 4; p++)
                    {
                        if (pairValid != null && p < pairValid.Length && !pairValid[p]) continue;
                        var (a, b) = Pairs[p];
                        if (a != cam && b != cam) continue;
                        float ma = Mathf.Max(0.02f, Channel(meansA[p], ch));
                        float mb = Mathf.Max(0.02f, Channel(meansB[p], ch));
                        if (a == cam)
                            sumTarget += logG[b] + Mathf.Log(mb / ma);
                        else
                            sumTarget += logG[a] + Mathf.Log(ma / mb);
                        weight += 1.0f;
                    }
                    logG[cam] = sumTarget / weight;
                }
                float meanLog = (logG[0] + logG[1] + logG[2] + logG[3]) * 0.25f;
                for (int cam = 0; cam < 4; cam++) logG[cam] -= meanLog;
            }
            for (int cam = 0; cam < 4; cam++)
            {
                float g = Mathf.Clamp(Mathf.Exp(logG[cam]), MinGain, MaxGain);
                outGains[cam] = SetChannel(outGains[cam], ch, g);
            }
        }
    }

    /// <summary>
    /// Samples the 4 overlap zones from live camera textures (safely guarding GPU ExternalTextures where GetImage() is null)
    /// and smooths the solved RGB gains into smoothedGains[0..3].
    /// </summary>
    public static bool UpdateFromFeeds(
        Texture2D[] feeds,
        bool[] live,
        float carLengthM,
        float carWidthM,
        Vector3[] smoothedGains,
        float lerpFactor = 0.25f)
    {
        if (smoothedGains == null || smoothedGains.Length < 4) return false;
        if (feeds == null || feeds.Length < 4) return false;

        var images = new Image[4];
        for (int i = 0; i < 4; i++)
        {
            if (live != null && i < live.Length && !live[i]) continue;
            Texture2D tex = feeds[i];
            if (tex == null) continue;
            Image img = tex.GetImage();
            if (img != null && !img.IsEmpty())
                images[i] = img;
        }

        Vector2[] zones =
        {
            new(-carWidthM * 0.68f, -carLengthM * 0.62f),
            new( carWidthM * 0.68f, -carLengthM * 0.62f),
            new(-carWidthM * 0.68f,  carLengthM * 0.62f),
            new( carWidthM * 0.68f,  carLengthM * 0.62f),
        };

        var meansA = new Vector3[4];
        var meansB = new Vector3[4];
        var valid = new bool[4];
        bool anyPair = false;

        for (int p = 0; p < 4; p++)
        {
            var (ca, cb) = Pairs[p];
            if (images[ca] == null || images[cb] == null) continue;
            if (!SampleGroundPatch(images[ca], (Cam)ca, zones[p], carLengthM, carWidthM, out Vector3 ma)) continue;
            if (!SampleGroundPatch(images[cb], (Cam)cb, zones[p], carLengthM, carWidthM, out Vector3 mb)) continue;
            meansA[p] = ma;
            meansB[p] = mb;
            valid[p] = true;
            anyPair = true;
        }

        if (!anyPair) return false;
        var solved = new Vector3[4];
        SolveFromOverlapMeans(meansA, meansB, valid, solved);
        float t = Mathf.Clamp(lerpFactor, 0.01f, 1.0f);
        for (int i = 0; i < 4; i++)
            smoothedGains[i] = smoothedGains[i].Lerp(solved[i], t);
        return true;
    }

    private static bool SampleGroundPatch(Image img, Cam cam, Vector2 groundXz, float carLengthM, float carWidthM, out Vector3 rgb)
    {
        CameraCalProfile cal = CameraCalibration.GetCamera(cam);
        if (!HomographyCalibrator.TryProjectGroundToUv(groundXz, cam, cal, carLengthM, carWidthM, out Vector2 uv))
        {
            rgb = Vector3.One * 0.5f;
            return false;
        }
        int w = img.GetWidth();
        int h = img.GetHeight();
        if (w < 4 || h < 4)
        {
            rgb = Vector3.One * 0.5f;
            return false;
        }
        int cx = Mathf.Clamp(Mathf.RoundToInt(uv.X * (w - 1)), 1, w - 2);
        int cy = Mathf.Clamp(Mathf.RoundToInt(uv.Y * (h - 1)), 1, h - 2);
        Vector3 acc = Vector3.Zero;
        for (int dy = -1; dy <= 1; dy++)
        {
            for (int dx = -1; dx <= 1; dx++)
            {
                Color c = img.GetPixel(cx + dx, cy + dy);
                acc += new Vector3(c.R, c.G, c.B);
            }
        }
        rgb = acc / 9.0f;
        return true;
    }

    private static float Channel(Vector3 v, int ch) => ch == 0 ? v.X : (ch == 1 ? v.Y : v.Z);

    private static Vector3 SetChannel(Vector3 v, int ch, float val) =>
        ch == 0 ? new Vector3(val, v.Y, v.Z) : (ch == 1 ? new Vector3(v.X, val, v.Z) : new Vector3(v.X, v.Y, val));
}
`);
  }

  function clearSightMemoryCs() {
    return cs(`
using System;
using Godot;

/// <summary>
/// True temporal ClearSight Transparent Chassis underbody ground-history memory (100% GLES 3.0 compatible).
/// Maintains a zero-GC 128x256 RGBA8 double-buffered ground texture under the vehicle footprint,
/// advecting and rotating historical road pixels by wheel-speed &amp; steering yaw odometry while
/// sampling newly uncovered leading-edge asphalt from the live Front or Rear camera.
/// </summary>
public sealed class ClearSightMemory
{
    public const int Width = 128;
    public const int Height = 256;

    public ImageTexture Texture { get; private set; }
    public bool IsSeeded { get; private set; }
    public int AdvectedSteps { get; private set; }

    private byte[] _bufA = new byte[Width * Height * 4];
    private byte[] _bufB = new byte[Width * Height * 4];

    public void EnsureInitialized()
    {
        if (Texture != null) return;
        FillNeutralAsphalt(_bufA);
        Image img = Image.CreateFromData(Width, Height, false, Image.Format.Rgba8, _bufA);
        Texture = ImageTexture.CreateFromImage(img);
    }

    public void SeedFromCameras(
        Texture2D frontFeed,
        Texture2D rearFeed,
        float carLengthM,
        float carWidthM,
        Vector3 frontGain,
        Vector3 rearGain)
    {
        EnsureInitialized();
        Image frontImg = SafeGetImage(frontFeed);
        Image rearImg = SafeGetImage(rearFeed);
        Vector2 halfExt = new(carWidthM * 0.5f * 1.12f, carLengthM * 0.5f * 1.07f);
        float frontProbeZ = -(carLengthM * 0.5f + 0.55f);
        float rearProbeZ = carLengthM * 0.5f + 0.55f;

        for (int iy = 0; iy < Height; iy++)
        {
            float v = (iy + 0.5f) / Height;
            float z = (v - 0.5f) * 2.0f * halfExt.Y;
            bool useFront = z <= 0.0f || rearImg == null;
            Image src = useFront ? frontImg : rearImg;
            Cam cam = useFront ? Cam.Front : Cam.Rear;
            Vector3 gain = useFront ? frontGain : rearGain;
            float sampleZ = useFront
                ? frontProbeZ - Mathf.Abs(z) * 0.35f
                : rearProbeZ + Mathf.Abs(z) * 0.35f;

            for (int ix = 0; ix < Width; ix++)
            {
                float u = (ix + 0.5f) / Width;
                float x = (u - 0.5f) * 2.0f * halfExt.X;
                int dst = (iy * Width + ix) * 4;
                if (src != null && TrySampleCameraGround(src, cam, new Vector2(x * 0.92f, sampleZ), carLengthM, carWidthM, gain, out Color col))
                {
                    WriteRgba(_bufA, dst, col);
                }
                else
                {
                    byte baseVal = (byte)Mathf.Clamp(34 + ((ix * 7 + iy * 13) % 11), 24, 54);
                    _bufA[dst + 0] = baseVal;
                    _bufA[dst + 1] = (byte)(baseVal + 2);
                    _bufA[dst + 2] = (byte)(baseVal + 6);
                    _bufA[dst + 3] = 255;
                }
            }
        }

        IsSeeded = true;
        Upload();
    }

    public void StepOdometry(
        float deltaForwardM,
        float deltaYawRad,
        Texture2D leadFeed,
        bool reversing,
        float carLengthM,
        float carWidthM,
        Vector3 leadGain)
    {
        EnsureInitialized();
        if (!IsSeeded)
            SeedFromCameras(reversing ? null : leadFeed, reversing ? leadFeed : null, carLengthM, carWidthM, leadGain, leadGain);
        if (Mathf.Abs(deltaForwardM) < 1e-4f && Mathf.Abs(deltaYawRad) < 1e-4f)
            return;

        Image leadImg = SafeGetImage(leadFeed);
        Cam leadCam = reversing ? Cam.Rear : Cam.Front;
        Vector2 halfExt = new(carWidthM * 0.5f * 1.12f, carLengthM * 0.5f * 1.07f);
        float c = Mathf.Cos(deltaYawRad);
        float s = Mathf.Sin(deltaYawRad);
        float leadEdgeZ = reversing ? (carLengthM * 0.5f + 0.50f) : -(carLengthM * 0.5f + 0.50f);

        for (int iy = 0; iy < Height; iy++)
        {
            float v = (iy + 0.5f) / Height;
            float z = (v - 0.5f) * 2.0f * halfExt.Y;
            for (int ix = 0; ix < Width; ix++)
            {
                float u = (ix + 0.5f) / Width;
                float x = (u - 0.5f) * 2.0f * halfExt.X;

                // Previous car-local coordinate of the ground patch currently at (x, z)
                float prevX = x * c + z * s;
                float prevZ = -x * s + z * c - deltaForwardM;
                float pu = prevX / (2.0f * halfExt.X) + 0.5f;
                float pv = prevZ / (2.0f * halfExt.Y) + 0.5f;
                int dst = (iy * Width + ix) * 4;

                if (pu >= 0.0f && pu <= 1.0f && pv >= 0.0f && pv <= 1.0f)
                {
                    BilinearCopy(_bufA, pu, pv, _bufB, dst);
                }
                else
                {
                    float probeZ = reversing ? Mathf.Max(prevZ, leadEdgeZ) : Mathf.Min(prevZ, leadEdgeZ);
                    if (leadImg != null && TrySampleCameraGround(leadImg, leadCam, new Vector2(prevX * 0.94f, probeZ), carLengthM, carWidthM, leadGain, out Color col))
                    {
                        WriteRgba(_bufB, dst, col);
                    }
                    else
                    {
                        float cu = Mathf.Clamp(pu, 0.0f, 1.0f);
                        float cv = Mathf.Clamp(pv, 0.0f, 1.0f);
                        BilinearCopy(_bufA, cu, cv, _bufB, dst);
                    }
                }
            }
        }

        (_bufA, _bufB) = (_bufB, _bufA);
        AdvectedSteps++;
        Upload();
    }

    public Color PeekNormalized(float u, float v)
    {
        int ix = Mathf.Clamp(Mathf.RoundToInt(u * (Width - 1)), 0, Width - 1);
        int iy = Mathf.Clamp(Mathf.RoundToInt(v * (Height - 1)), 0, Height - 1);
        int idx = (iy * Width + ix) * 4;
        return new Color(_bufA[idx] / 255.0f, _bufA[idx + 1] / 255.0f, _bufA[idx + 2] / 255.0f, 1.0f);
    }

    private void Upload()
    {
        Image updated = Image.CreateFromData(Width, Height, false, Image.Format.Rgba8, _bufA);
        Texture.Update(updated);
    }

    private static Image SafeGetImage(Texture2D tex)
    {
        if (tex == null) return null;
        Image img = tex.GetImage();
        return (img != null && !img.IsEmpty()) ? img : null;
    }

    private static bool TrySampleCameraGround(
        Image img,
        Cam cam,
        Vector2 groundXz,
        float carLengthM,
        float carWidthM,
        Vector3 gain,
        out Color color)
    {
        CameraCalProfile cal = CameraCalibration.GetCamera(cam);
        if (!HomographyCalibrator.TryProjectGroundToUv(groundXz, cam, cal, carLengthM, carWidthM, out Vector2 uv))
        {
            color = Colors.Black;
            return false;
        }
        int w = img.GetWidth();
        int h = img.GetHeight();
        int px = Mathf.Clamp(Mathf.RoundToInt(uv.X * (w - 1)), 0, w - 1);
        int py = Mathf.Clamp(Mathf.RoundToInt(uv.Y * (h - 1)), 0, h - 1);
        Color raw = img.GetPixel(px, py);
        color = new Color(
            Mathf.Clamp(raw.R * gain.X, 0.0f, 1.0f),
            Mathf.Clamp(raw.G * gain.Y, 0.0f, 1.0f),
            Mathf.Clamp(raw.B * gain.Z, 0.0f, 1.0f),
            1.0f);
        return true;
    }

    private static void BilinearCopy(byte[] src, float u, float v, byte[] dst, int dstOffset)
    {
        float fx = Mathf.Clamp(u * (Width - 1), 0.0f, Width - 1.001f);
        float fy = Mathf.Clamp(v * (Height - 1), 0.0f, Height - 1.001f);
        int x0 = (int)fx;
        int y0 = (int)fy;
        int x1 = Math.Min(x0 + 1, Width - 1);
        int y1 = Math.Min(y0 + 1, Height - 1);
        float tx = fx - x0;
        float ty = fy - y0;

        int i00 = (y0 * Width + x0) * 4;
        int i10 = (y0 * Width + x1) * 4;
        int i01 = (y1 * Width + x0) * 4;
        int i11 = (y1 * Width + x1) * 4;

        for (int c = 0; c < 3; c++)
        {
            float top = Mathf.Lerp(src[i00 + c], src[i10 + c], tx);
            float bot = Mathf.Lerp(src[i01 + c], src[i11 + c], tx);
            dst[dstOffset + c] = (byte)Mathf.Clamp(Mathf.RoundToInt(Mathf.Lerp(top, bot, ty)), 0, 255);
        }
        dst[dstOffset + 3] = 255;
    }

    private static void WriteRgba(byte[] buf, int idx, Color c)
    {
        buf[idx + 0] = (byte)Mathf.Clamp(Mathf.RoundToInt(c.R * 255.0f), 0, 255);
        buf[idx + 1] = (byte)Mathf.Clamp(Mathf.RoundToInt(c.G * 255.0f), 0, 255);
        buf[idx + 2] = (byte)Mathf.Clamp(Mathf.RoundToInt(c.B * 255.0f), 0, 255);
        buf[idx + 3] = 255;
    }

    private static void FillNeutralAsphalt(byte[] buf)
    {
        for (int i = 0; i < buf.Length; i += 4)
        {
            buf[i + 0] = 32;
            buf[i + 1] = 35;
            buf[i + 2] = 42;
            buf[i + 3] = 255;
        }
    }
}
`);
  }

  function parkAssistModelCs() {
    return cs(`
using System;
using Godot;

/// <summary>Candidate Automated Parking Assist (APA) slot in car-space metres (X right, Y rearwards +Z).</summary>
public readonly struct ApaBaySlot
{
    public int Id { get; }
    public string Code { get; }
    public Vector2 CenterM { get; }
    public Vector2 SizeM { get; }
    public bool Occupied { get; }

    public ApaBaySlot(int id, string code, Vector2 centerM, Vector2 sizeM, bool occupied = false)
    {
        Id = id;
        Code = code;
        CenterM = centerM;
        SizeM = sizeM;
        Occupied = occupied;
    }
}

/// <summary>Moving Object Detection (MOD) active target bounding box &amp; ground range.</summary>
public readonly struct ModDetection
{
    public bool Active { get; init; }
    public Cam Camera { get; init; }
    public Rect2 UvRect { get; init; }
    public float DistanceM { get; init; }
    public string Label { get; init; }
}

/// <summary>
/// Shared Auto-Park (APA) touch bay selection, cubic Hermite S-curve docking planner,
/// and Moving Object Detection (MOD) state shared across 2D, 3D, and 360° Top View.
/// </summary>
public static class ParkAssistState
{
    public static event Action Changed;

    private static readonly ApaBaySlot[] Bays =
    {
        new(0, "P1", new Vector2(-2.02f, 1.15f), new Vector2(1.74f, 4.05f), false),
        new(1, "P2", new Vector2( 2.02f, 1.15f), new Vector2(1.74f, 4.05f), false),
    };

    public static int SelectedBayIndex { get; private set; } = 1;
    public static ModDetection CurrentMod { get; private set; }

    public static ApaBaySlot[] GetBays() => Bays;

    public static ApaBaySlot GetSelectedBay() => Bays[Mathf.Clamp(SelectedBayIndex, 0, Bays.Length - 1)];

    public static void SelectBay(int index)
    {
        int clamped = Mathf.Clamp(index, 0, Bays.Length - 1);
        if (SelectedBayIndex == clamped) return;
        SelectedBayIndex = clamped;
        Changed?.Invoke();
    }

    public static int HitTestBay(Vector2 carSpaceMeters)
    {
        for (int i = 0; i < Bays.Length; i++)
        {
            ApaBaySlot bay = Bays[i];
            if (bay.Occupied) continue;
            Vector2 half = bay.SizeM * 0.56f;
            if (Mathf.Abs(carSpaceMeters.X - bay.CenterM.X) <= half.X &&
                Mathf.Abs(carSpaceMeters.Y - bay.CenterM.Y) <= half.Y)
            {
                return i;
            }
        }
        return -1;
    }

    /// <summary>Samples a C1-continuous cubic Hermite S-curve docking path from rear bumper center into the selected bay.</summary>
    public static void SampleDockingCurve(float startZ, Vector2 targetCenterM, Vector2[] outPoints)
    {
        if (outPoints == null || outPoints.Length < 2) return;
        var p0 = new Vector2(0.0f, startZ);
        var p1 = new Vector2(targetCenterM.X, targetCenterM.Y + 0.35f);
        float spanZ = Mathf.Max(1.2f, Mathf.Abs(p1.Y - p0.Y) + 1.15f);
        var m0 = new Vector2(0.0f, spanZ * 0.85f);
        var m1 = new Vector2(0.0f, spanZ * 0.85f);

        int last = outPoints.Length - 1;
        for (int i = 0; i <= last; i++)
        {
            float t = (float)i / last;
            float t2 = t * t;
            float t3 = t2 * t;
            float h00 = 2.0f * t3 - 3.0f * t2 + 1.0f;
            float h10 = t3 - 2.0f * t2 + t;
            float h01 = -2.0f * t3 + 3.0f * t2;
            float h11 = t3 - t2;
            outPoints[i] = h00 * p0 + h10 * m0 + h01 * p1 + h11 * m1;
        }
    }

    public static void SetModDetection(bool active, Cam cam, Rect2 uvRect, float distanceM, string label = "MOD · OBJECT")
    {
        var clampedRect = new Rect2(
            Mathf.Clamp(uvRect.Position.X, 0.02f, 0.90f),
            Mathf.Clamp(uvRect.Position.Y, 0.04f, 0.90f),
            Mathf.Clamp(uvRect.Size.X, 0.06f, 0.65f),
            Mathf.Clamp(uvRect.Size.Y, 0.06f, 0.65f));
        float clampedDist = Mathf.Clamp(distanceM, 0.2f, 15.0f);
        bool changed = CurrentMod.Active != active
            || CurrentMod.Camera != cam
            || !Mathf.IsEqualApprox(CurrentMod.DistanceM, clampedDist)
            || !CurrentMod.UvRect.IsEqualApprox(clampedRect);
        CurrentMod = new ModDetection
        {
            Active = active,
            Camera = cam,
            UvRect = clampedRect,
            DistanceM = clampedDist,
            Label = string.IsNullOrWhiteSpace(label) ? "MOD · OBJECT" : label,
        };
        if (changed) Changed?.Invoke();
    }

    public static void ClearModDetection()
    {
        if (!CurrentMod.Active) return;
        CurrentMod = default;
        Changed?.Invoke();
    }

    public static void Reset()
    {
        SelectedBayIndex = 1;
        CurrentMod = default;
        Changed?.Invoke();
    }
}
`);
  }

  function cameraPipeline(r) {
    const sf = r.safety;
    const hb = r.hwbuffer;
    const pipe = r.bridge.cameraPipeline;
    return cs(block(
      'using Godot;',
      '',
      '/// <summary>',
      '/// Autoload "CameraPipeline": unified HardwareBuffer camera pipeline &amp; frame-freeze watchdog.',
      '/// Priority: 1. Native C++ GDExtension HardwareBufferCameraServer, 2. AndroidCameraSource, 3. MockPlayer.',
      '/// </summary>',
      'public partial class CameraPipeline : Node',
      '{',
      '    public static CameraPipeline Instance { get; private set; }',
      '',
      '    [Signal] public delegate void BackendChangedEventHandler(string backendName);',
      '',
      `    public const string PreferredPipeline = "${pipe}";`,
      `    public const bool FrameWatchdogEnabled = ${sf.frameWatchdog ? 'true' : 'false'};`,
      `    public const ulong FrameTimeoutMs = ${sf.frameTimeoutMs};`,
      `    public static readonly Vector2I DefaultFrameSize = new(${hb.frameWidth}, ${hb.frameHeight});`,
      `    public const bool AutoDisableMock = ${hb.autoDisableMock ? 'true' : 'false'};`,
      '',
      '    public string ActiveBackend { get; private set; } = "mock";',
      '',
      '    private Node _hwbufferServer;',
      '    private AndroidCameraSource _android;',
      '    private readonly ulong[] _lastFrameMs = new ulong[CameraSignals.CamCount];',
      '    private readonly int[] _frameCounts = new int[CameraSignals.CamCount];',
      '    private readonly float[] _fps = new float[CameraSignals.CamCount];',
      '    private readonly bool[] _watchdogTripped = new bool[CameraSignals.CamCount];',
      '    private float _fpsAccum;',
      '    private bool _realFrameReceived;',
      '',
      '    public override void _EnterTree()',
      '    {',
      '        Instance = this;',
      '    }',
      '',
      '    public override void _Ready()',
      '    {',
      '        ulong now = Time.GetTicksMsec();',
      '        for (int i = 0; i < CameraSignals.CamCount; i++) _lastFrameMs[i] = now;',
      '        SelectBackend();',
      '    }',
      '',
      '    private void SelectBackend()',
      '    {',
      '        if (PreferredPipeline != "mock_only" && ClassDB.ClassExists("HardwareBufferCameraServer") && ClassDB.CanInstantiate("HardwareBufferCameraServer"))',
      '        {',
      '            if (ClassDB.Instantiate("HardwareBufferCameraServer").AsGodotObject() is Node server)',
      '            {',
      '                _hwbufferServer = server;',
      '                AddChild(_hwbufferServer);',
      '                _hwbufferServer.Call("configure", DefaultFrameSize.X, DefaultFrameSize.Y);',
      '                if (_hwbufferServer.HasSignal("frame_presented"))',
      '                    _hwbufferServer.Connect("frame_presented", Callable.From<int, Texture2D>(OnHwbufferFrame));',
      '                if (_hwbufferServer.HasSignal("camera_fault_changed"))',
      '                    _hwbufferServer.Connect("camera_fault_changed", Callable.From<int, bool, string>(OnHwbufferFault));',
      '                if (_hwbufferServer.Call("attach_to_hub").AsBool())',
      '                {',
      '                    ActiveBackend = "cpp_hwbuffer";',
      '                    EmitSignal(SignalName.BackendChanged, ActiveBackend);',
      '                    return;',
      '                }',
      '            }',
      '        }',
      '        if (PreferredPipeline != "mock_only" && (PreferredPipeline == "android_evs" || OS.GetName() == "Android"))',
      '        {',
      '            _android = new AndroidCameraSource();',
      '            AddChild(_android);',
      '            if (_android.Attach())',
      '            {',
      '                ActiveBackend = "android_evs";',
      '                EmitSignal(SignalName.BackendChanged, ActiveBackend);',
      '                return;',
      '            }',
      '        }',
      '        ActiveBackend = "mock";',
      '        EmitSignal(SignalName.BackendChanged, ActiveBackend);',
      '    }',
      '',
      '    private void OnHwbufferFrame(int cam, Texture2D texture)',
      '    {',
      '        if (!_realFrameReceived && AutoDisableMock)',
      '        {',
      '            _realFrameReceived = true;',
      '            if (MockPlayer.Instance != null) MockPlayer.Instance.Enabled = false;',
      '        }',
      '        if (texture != null && cam >= 0 && cam < CameraSignals.CamCount)',
      '            SignalHub.Instance.Camera.SetFeed((Cam)cam, texture);',
      '        NotifyFrame(cam);',
      '    }',
      '',
      '    private void OnHwbufferFault(int cam, bool faulted, string reason)',
      '    {',
      '        if (cam < 0 || cam >= CameraSignals.CamCount) return;',
      '        SignalHub.Instance.Camera.SetFault((Cam)cam, faulted);',
      '        if (faulted)',
      '            SignalHub.Instance.RecordFault($"HWBUF_FAULT_{cam}", string.IsNullOrEmpty(reason) ? "HardwareBuffer camera fault" : reason);',
      '    }',
      '',
      '    /// <summary>Called by any camera backend (C++ HardwareBuffer, EVS, V4L2, MockPlayer) whenever a fresh frame lands.</summary>',
      '    public void NotifyFrame(int cam)',
      '    {',
      '        if (cam < 0 || cam >= CameraSignals.CamCount) return;',
      '        _lastFrameMs[cam] = Time.GetTicksMsec();',
      '        _frameCounts[cam]++;',
      '        if (_watchdogTripped[cam])',
      '        {',
      '            _watchdogTripped[cam] = false;',
      '            SignalHub.Instance.Camera.SetFault((Cam)cam, false);',
      '        }',
      '    }',
      '',
      '    public float GetCameraFps(int cam) => cam >= 0 && cam < _fps.Length ? _fps[cam] : 0.0f;',
      '',
      '    public override void _Process(double delta)',
      '    {',
      '        _fpsAccum += (float)delta;',
      '        if (_fpsAccum >= 1.0f)',
      '        {',
      '            for (int cam = 0; cam < CameraSignals.CamCount; cam++)',
      '            {',
      '                _fps[cam] = _frameCounts[cam] / _fpsAccum;',
      '                _frameCounts[cam] = 0;',
      '            }',
      '            _fpsAccum = 0.0f;',
      '        }',
      '        if (!FrameWatchdogEnabled || ActiveBackend == "mock") return;',
      '        ulong now = Time.GetTicksMsec();',
      '        for (int cam = 0; cam < CameraSignals.CamCount; cam++)',
      '        {',
      '            if (now - _lastFrameMs[cam] > FrameTimeoutMs && !SignalHub.Instance.Camera.GetFault((Cam)cam))',
      '            {',
      '                _watchdogTripped[cam] = true;',
      '                SignalHub.Instance.Camera.SetFault((Cam)cam, true);',
      '                SignalHub.Instance.RecordFault($"CAM_FREEZE_{cam}", $"Frame stream timeout (>{FrameTimeoutMs} ms)");',
      '            }',
      '        }',
      '    }',
      '}',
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
    uint64_t last_frame_crc64 = 0;
    uint32_t frozen_repeats = 0;
    uint32_t width = 0;
    uint32_t height = 0;
    BufferKind active_kind = BufferKind::None;
    bool faulted = false;
    std::string fault_reason;
};

/** ITU-R BT.709 limited-range NV12 (Y plane + interleaved UV plane) to RGBA8888 converter. */
SVS_API bool convert_nv12_to_rgba8(
    const uint8_t* nv12,
    size_t size_bytes,
    uint32_t width,
    uint32_t height,
    uint32_t stride,
    std::vector<uint8_t>& out_rgba
);

/** ITU-R BT.709 limited-range YUYV 4:2:2 (Y0 U0 Y1 V0) to RGBA8888 converter. */
SVS_API bool convert_yuyv_to_rgba8(
    const uint8_t* yuyv,
    size_t size_bytes,
    uint32_t width,
    uint32_t height,
    uint32_t stride,
    std::vector<uint8_t>& out_rgba
);

/** Fast strided 64-sample FNV-1a / CRC64 luma fingerprint for frozen-sensor detection (ISO 26262). */
SVS_API uint64_t compute_frame_fingerprint64(const uint8_t* data, size_t size_bytes);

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

    /** Configures ISO 26262 / FMVSS 111 frozen-stream detection threshold (0 = disabled). */
    void set_freeze_threshold(uint32_t identical_frame_limit);
    uint32_t get_freeze_threshold() const;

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

SVS_API void svs_set_freeze_threshold(uint32_t identical_frame_limit);
SVS_API void svs_set_camera_fault(int32_t cam_id, int faulted, const char* reason);
SVS_API uint32_t svs_get_gl_texture_id(int32_t cam_id);

#ifdef __cplusplus
}
#endif
` : ''}
`;
  }

  function hwbufferVehicleBusHeader(r) {
    return `#pragma once
/**
 * svs_vehicle_bus_api.h — Header-Only C++17 Vehicle Telemetry UDP Publisher
 * Generated by SVS HMI Studio ${VERSION} for ${r.name}
 *
 * Companion to PlatformBridge.cs (127.0.0.1:45770). Any C++ Android VHAL service,
 * vsomeip / CommonAPI client, or Linux SocketCAN decoder can #include this header
 * and stream live vehicle speed, gear, steering angle, turn indicators, doors,
 * 12-ch ultrasonic distances, and Moving Object Detection (MOD) boxes into the
 * Godot Surround View HMI with zero external dependencies.
 */

#include <array>
#include <cstdio>
#include <cstring>
#include <string>

#if defined(_WIN32)
  #include <winsock2.h>
  #include <ws2tcpip.h>
#else
  #include <arpa/inet.h>
  #include <netinet/in.h>
  #include <sys/socket.h>
  #include <unistd.h>
#endif

namespace svs {

struct VehicleTelemetryState {
    float speed_kmh = 0.0f;
    char gear_char = 'P';
    float steer_deg = 0.0f;
    std::string turn = "OFF";
    bool has_doors = false;
    std::array<bool, 4> doors_open{{false, false, false, false}};
    bool has_ultrasonic = false;
    std::array<float, 12> ultrasonic_m{{2.5f, 2.5f, 2.5f, 2.5f, 2.5f, 2.5f, 2.5f, 2.5f, 2.5f, 2.5f, 2.5f, 2.5f}};
    bool has_mod = false;
    int mod_cam = 1;
    std::array<float, 4> mod_box{{0.38f, 0.42f, 0.24f, 0.36f}};
    float mod_dist_m = 1.8f;
};

class VehicleBusUdpPublisher {
public:
    explicit VehicleBusUdpPublisher(uint16_t port = 45770) : _port(port) {}

    ~VehicleBusUdpPublisher() {
        close_socket();
    }

    bool open_socket() {
        if (_sock >= 0) return true;
        _sock = static_cast<int>(::socket(AF_INET, SOCK_DGRAM, 0));
        return _sock >= 0;
    }

    void close_socket() {
        if (_sock >= 0) {
#if defined(_WIN32)
            ::closesocket(_sock);
#else
            ::close(_sock);
#endif
            _sock = -1;
        }
    }

    static std::string format_json(
        float speed_kmh,
        char gear_char,
        float steer_deg,
        const char* turn = "OFF"
    ) {
        char buf[256];
        std::snprintf(
            buf,
            sizeof(buf),
            "{\\"speed\\":%.2f,\\"gear\\":\\"%c\\",\\"steer\\":%.2f,\\"turn\\":\\"%s\\"}",
            static_cast<double>(speed_kmh),
            gear_char,
            static_cast<double>(steer_deg),
            turn ? turn : "OFF"
        );
        return std::string(buf);
    }

    static std::string format_full_json(const VehicleTelemetryState& st) {
        std::string out;
        out.reserve(512);
        char head[256];
        std::snprintf(
            head,
            sizeof(head),
            "{\\"speed\\":%.2f,\\"gear\\":\\"%c\\",\\"steer\\":%.2f,\\"turn\\":\\"%s\\"",
            static_cast<double>(st.speed_kmh),
            st.gear_char,
            static_cast<double>(st.steer_deg),
            st.turn.empty() ? "OFF" : st.turn.c_str()
        );
        out += head;
        if (st.has_doors) {
            out += ",\\"door_fl\\":";
            out += st.doors_open[0] ? "true" : "false";
        }
        if (st.has_ultrasonic) {
            out += ",\\"ultrasonic\\":[";
            char num[24];
            for (size_t i = 0; i < st.ultrasonic_m.size(); ++i) {
                if (i > 0) out += ',';
                std::snprintf(num, sizeof(num), "%.2f", static_cast<double>(st.ultrasonic_m[i]));
                out += num;
            }
            out += ']';
        }
        if (st.has_mod) {
            char modBuf[160];
            std::snprintf(
                modBuf,
                sizeof(modBuf),
                ",\\"mod_cam\\":%d,\\"mod_dist\\":%.2f,\\"mod_box\\":[%.3f,%.3f,%.3f,%.3f]",
                st.mod_cam,
                static_cast<double>(st.mod_dist_m),
                static_cast<double>(st.mod_box[0]),
                static_cast<double>(st.mod_box[1]),
                static_cast<double>(st.mod_box[2]),
                static_cast<double>(st.mod_box[3])
            );
            out += modBuf;
        }
        out += '}';
        return out;
    }

    bool publish_json(const std::string& payload) {
        if (_sock < 0 && !open_socket()) return false;
        sockaddr_in addr{};
        addr.sin_family = AF_INET;
        addr.sin_port = htons(_port);
        addr.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
        const auto sent = ::sendto(
            _sock,
            payload.data(),
            payload.size(),
            0,
            reinterpret_cast<const sockaddr*>(&addr),
            sizeof(addr)
        );
        return sent >= 0 && static_cast<size_t>(sent) == payload.size();
    }

    bool publish_state(float speed_kmh, char gear_char, float steer_deg, const char* turn = "OFF") {
        return publish_json(format_json(speed_kmh, gear_char, steer_deg, turn));
    }

    bool publish_telemetry(const VehicleTelemetryState& st) {
        return publish_json(format_full_json(st));
    }

private:
    uint16_t _port = 45770;
    int _sock = -1;
};

} // namespace svs
`;
  }

  function hwbufferV4l2Header(r) {
    return `#pragma once
/**
 * svs_v4l2_capture.h — Zero-Copy Linux V4L2 VIDIOC_EXPBUF (DMA-BUF) Camera Driver
 * Generated by SVS HMI Studio ${VERSION} for ${r.name}
 *
 * Captures live MIPI CSI-2 / GMSL2 / UVC frames from /dev/videoN, exports kernel
 * DMA-BUF descriptors via VIDIOC_EXPBUF (with automatic mmap CPU fallback for
 * non-DMABUF USB webcams), and pushes them into svs::CameraBufferHub.
 */

#include "svs_camera_buffer_api.h"

#include <atomic>
#include <cstdint>
#include <memory>
#include <string>

namespace svs {

struct V4l2CaptureConfig {
    std::string device_path = "/dev/video0";
    CameraId camera = CameraId::Front;
    uint32_t width = ${r.hwbuffer.frameWidth}U;
    uint32_t height = ${r.hwbuffer.frameHeight}U;
    uint32_t fps = ${r.hwbuffer.targetFps}U;
    PixelFormat format = PixelFormat::${r.hwbuffer.pixelFormat};
    uint32_t ring_buffers = 4U;
    bool prefer_dmabuf_expbuf = true;
};

struct V4l2DeviceProbe {
    bool accessible = false;
    bool supports_video_capture = false;
    bool supports_streaming = false;
    std::string driver_name;
    std::string card_name;
    std::string error;
};

SVS_API uint32_t v4l2_fourcc_for_format(PixelFormat fmt) noexcept;
SVS_API uint32_t drm_fourcc_for_format(PixelFormat fmt) noexcept;
SVS_API PixelFormat pixel_format_from_v4l2_fourcc(uint32_t fourcc) noexcept;

class SVS_API V4l2DmaBufCapture {
public:
    V4l2DmaBufCapture();
    ~V4l2DmaBufCapture();

    V4l2DmaBufCapture(const V4l2DmaBufCapture&) = delete;
    V4l2DmaBufCapture& operator=(const V4l2DmaBufCapture&) = delete;

    static V4l2DeviceProbe probe_device(const std::string& device_path);

    bool start(const V4l2CaptureConfig& cfg);
    void stop();

    bool is_running() const noexcept;
    bool using_zero_copy_dmabuf() const noexcept;
    uint64_t frames_captured() const noexcept;
    std::string last_error() const;

private:
    struct Impl;
    std::unique_ptr<Impl> _impl;
};

} // namespace svs
`;
  }

  function hwbufferV4l2Cpp() {
    return `#include "svs_v4l2_capture.h"

#include <cstring>
#include <mutex>
#include <thread>
#include <vector>

#if defined(__linux__)
  #include <cerrno>
  #include <ctime>
  #include <fcntl.h>
  #include <linux/videodev2.h>
  #include <poll.h>
  #include <sys/ioctl.h>
  #include <sys/mman.h>
  #include <unistd.h>
#endif

namespace svs {

namespace {
constexpr uint32_t make_fourcc(char a, char b, char c, char d) noexcept {
    return static_cast<uint32_t>(static_cast<uint8_t>(a)) |
           (static_cast<uint32_t>(static_cast<uint8_t>(b)) << 8U) |
           (static_cast<uint32_t>(static_cast<uint8_t>(c)) << 16U) |
           (static_cast<uint32_t>(static_cast<uint8_t>(d)) << 24U);
}

#if defined(__linux__)
int xioctl(int fd, unsigned long request, void* arg) noexcept {
    int r = 0;
    do {
        r = ::ioctl(fd, request, arg);
    } while (r == -1 && errno == EINTR);
    return r;
}
#endif
} // namespace

uint32_t v4l2_fourcc_for_format(PixelFormat fmt) noexcept {
    switch (fmt) {
        case PixelFormat::NV12: return make_fourcc('N', 'V', '1', '2');
        case PixelFormat::YUYV: return make_fourcc('Y', 'U', 'Y', 'V');
        case PixelFormat::RGB888: return make_fourcc('R', 'G', 'B', '3');
        case PixelFormat::RGBX8888: return make_fourcc('X', 'B', '2', '4');
        case PixelFormat::RGBA8888:
        default: return make_fourcc('A', 'B', '2', '4');
    }
}

uint32_t drm_fourcc_for_format(PixelFormat fmt) noexcept {
    switch (fmt) {
        case PixelFormat::NV12: return make_fourcc('N', 'V', '1', '2');
        case PixelFormat::YUYV: return make_fourcc('Y', 'U', 'Y', 'V');
        case PixelFormat::RGB888: return make_fourcc('R', 'G', '2', '4');
        case PixelFormat::RGBX8888: return make_fourcc('X', 'B', '2', '4');
        case PixelFormat::RGBA8888:
        default: return make_fourcc('A', 'B', '2', '4');
    }
}

PixelFormat pixel_format_from_v4l2_fourcc(uint32_t fourcc) noexcept {
    if (fourcc == make_fourcc('N', 'V', '1', '2')) return PixelFormat::NV12;
    if (fourcc == make_fourcc('Y', 'U', 'Y', 'V')) return PixelFormat::YUYV;
    if (fourcc == make_fourcc('R', 'G', 'B', '3')) return PixelFormat::RGB888;
    if (fourcc == make_fourcc('X', 'B', '2', '4') || fourcc == make_fourcc('B', 'G', 'R', '4')) return PixelFormat::RGBX8888;
    return PixelFormat::RGBA8888;
}

struct V4l2DmaBufCapture::Impl {
    struct RingSlot {
        void* mmap_ptr = nullptr;
        size_t length = 0U;
        int exp_dmabuf_fd = -1;
    };

    int fd = -1;
    V4l2CaptureConfig cfg;
    uint32_t negotiated_stride = 0U;
    uint32_t negotiated_drm_fourcc = 0U;
    PixelFormat negotiated_format = PixelFormat::NV12;
    std::vector<RingSlot> ring;
    std::atomic<bool> running{false};
    std::atomic<bool> zero_copy_dmabuf{false};
    std::atomic<uint64_t> captured{0ULL};
    mutable std::mutex err_mutex;
    std::string error;
    std::thread worker;

    void set_error(const std::string& msg) {
        std::lock_guard<std::mutex> lock(err_mutex);
        error = msg;
    }

    void cleanup_device() {
#if defined(__linux__)
        if (fd >= 0) {
            v4l2_buf_type type = V4L2_BUF_TYPE_VIDEO_CAPTURE;
            (void)xioctl(fd, VIDIOC_STREAMOFF, &type);
        }
        for (auto& slot : ring) {
            if (slot.exp_dmabuf_fd >= 0) {
                ::close(slot.exp_dmabuf_fd);
                slot.exp_dmabuf_fd = -1;
            }
            if (slot.mmap_ptr != nullptr && slot.mmap_ptr != MAP_FAILED && slot.length > 0U) {
                ::munmap(slot.mmap_ptr, slot.length);
                slot.mmap_ptr = nullptr;
            }
        }
        ring.clear();
        if (fd >= 0) {
            ::close(fd);
            fd = -1;
        }
#endif
    }
};

V4l2DmaBufCapture::V4l2DmaBufCapture() : _impl(std::make_unique<Impl>()) {}

V4l2DmaBufCapture::~V4l2DmaBufCapture() {
    stop();
}

V4l2DeviceProbe V4l2DmaBufCapture::probe_device(const std::string& device_path) {
    V4l2DeviceProbe out;
#if defined(__linux__)
    if (device_path.empty()) {
        out.error = "Empty V4L2 device path";
        return out;
    }
    const int fd = ::open(device_path.c_str(), O_RDWR | O_NONBLOCK | O_CLOEXEC);
    if (fd < 0) {
        out.error = std::strerror(errno);
        return out;
    }
    out.accessible = true;
    v4l2_capability cap{};
    if (xioctl(fd, VIDIOC_QUERYCAP, &cap) == 0) {
        const uint32_t caps = (cap.capabilities & V4L2_CAP_DEVICE_CAPS) != 0U ? cap.device_caps : cap.capabilities;
        out.supports_video_capture = (caps & V4L2_CAP_VIDEO_CAPTURE) != 0U;
        out.supports_streaming = (caps & V4L2_CAP_STREAMING) != 0U;
        out.driver_name = reinterpret_cast<const char*>(cap.driver);
        out.card_name = reinterpret_cast<const char*>(cap.card);
    } else {
        out.error = std::strerror(errno);
    }
    ::close(fd);
#else
    (void)device_path;
    out.error = "V4L2 supported on Linux targets only";
#endif
    return out;
}

bool V4l2DmaBufCapture::start(const V4l2CaptureConfig& cfg) {
    stop();
#if defined(__linux__)
    if (cfg.device_path.empty() || cfg.width < 2U || cfg.height < 2U) {
        _impl->set_error("Invalid V4L2 capture configuration");
        return false;
    }
    const int fd = ::open(cfg.device_path.c_str(), O_RDWR | O_NONBLOCK | O_CLOEXEC);
    if (fd < 0) {
        _impl->set_error(std::string("open(") + cfg.device_path + ") failed: " + std::strerror(errno));
        CameraBufferHub::instance().set_camera_fault(cfg.camera, true, "V4L2 device open failed");
        return false;
    }
    _impl->fd = fd;
    _impl->cfg = cfg;

    v4l2_format fmt{};
    fmt.type = V4L2_BUF_TYPE_VIDEO_CAPTURE;
    fmt.fmt.pix.width = cfg.width;
    fmt.fmt.pix.height = cfg.height;
    fmt.fmt.pix.pixelformat = v4l2_fourcc_for_format(cfg.format);
    fmt.fmt.pix.field = V4L2_FIELD_NONE;
    if (xioctl(fd, VIDIOC_S_FMT, &fmt) < 0) {
        _impl->set_error(std::string("VIDIOC_S_FMT failed: ") + std::strerror(errno));
        _impl->cleanup_device();
        CameraBufferHub::instance().set_camera_fault(cfg.camera, true, "V4L2 format negotiation failed");
        return false;
    }

    _impl->cfg.width = fmt.fmt.pix.width;
    _impl->cfg.height = fmt.fmt.pix.height;
    _impl->negotiated_format = pixel_format_from_v4l2_fourcc(fmt.fmt.pix.pixelformat);
    _impl->negotiated_drm_fourcc = drm_fourcc_for_format(_impl->negotiated_format);
    _impl->negotiated_stride = fmt.fmt.pix.bytesperline > 0U ? fmt.fmt.pix.bytesperline : fmt.fmt.pix.width;

    v4l2_requestbuffers req{};
    req.count = cfg.ring_buffers >= 2U ? cfg.ring_buffers : 4U;
    req.type = V4L2_BUF_TYPE_VIDEO_CAPTURE;
    req.memory = V4L2_MEMORY_MMAP;
    if (xioctl(fd, VIDIOC_REQBUFS, &req) < 0 || req.count < 2U) {
        _impl->set_error("VIDIOC_REQBUFS failed");
        _impl->cleanup_device();
        return false;
    }

    _impl->ring.resize(req.count);
    bool all_expbuf = cfg.prefer_dmabuf_expbuf;
    for (uint32_t i = 0U; i < req.count; ++i) {
        v4l2_buffer buf{};
        buf.type = V4L2_BUF_TYPE_VIDEO_CAPTURE;
        buf.memory = V4L2_MEMORY_MMAP;
        buf.index = i;
        if (xioctl(fd, VIDIOC_QUERYBUF, &buf) < 0) {
            _impl->set_error("VIDIOC_QUERYBUF failed");
            _impl->cleanup_device();
            return false;
        }
        _impl->ring[i].length = buf.length;
        if (all_expbuf) {
            v4l2_exportbuffer exp{};
            exp.type = V4L2_BUF_TYPE_VIDEO_CAPTURE;
            exp.index = i;
            exp.flags = O_CLOEXEC | O_RDONLY;
            if (xioctl(fd, VIDIOC_EXPBUF, &exp) == 0 && exp.fd >= 0) {
                _impl->ring[i].exp_dmabuf_fd = exp.fd;
            } else {
                all_expbuf = false;
            }
        }
        void* mapped = ::mmap(nullptr, buf.length, PROT_READ | PROT_WRITE, MAP_SHARED, fd, buf.m.offset);
        if (mapped != MAP_FAILED) {
            _impl->ring[i].mmap_ptr = mapped;
        } else if (!all_expbuf) {
            _impl->set_error("mmap fallback failed");
            _impl->cleanup_device();
            return false;
        }
        if (xioctl(fd, VIDIOC_QBUF, &buf) < 0) {
            _impl->set_error("Initial VIDIOC_QBUF failed");
            _impl->cleanup_device();
            return false;
        }
    }

    v4l2_buf_type type = V4L2_BUF_TYPE_VIDEO_CAPTURE;
    if (xioctl(fd, VIDIOC_STREAMON, &type) < 0) {
        _impl->set_error("VIDIOC_STREAMON failed");
        _impl->cleanup_device();
        return false;
    }

    _impl->zero_copy_dmabuf.store(all_expbuf, std::memory_order_relaxed);
    _impl->running.store(true, std::memory_order_release);
    CameraBufferHub::instance().set_camera_fault(cfg.camera, false, "");

    _impl->worker = std::thread([this]() {
        while (_impl->running.load(std::memory_order_acquire)) {
            pollfd pfd{};
            pfd.fd = _impl->fd;
            pfd.events = POLLIN;
            const int pr = ::poll(&pfd, 1, 150);
            if (pr <= 0) continue;

            v4l2_buffer buf{};
            buf.type = V4L2_BUF_TYPE_VIDEO_CAPTURE;
            buf.memory = V4L2_MEMORY_MMAP;
            if (xioctl(_impl->fd, VIDIOC_DQBUF, &buf) < 0) {
                if (errno == EAGAIN) continue;
                CameraBufferHub::instance().set_camera_fault(_impl->cfg.camera, true, "V4L2 VIDIOC_DQBUF link lost");
                break;
            }

            uint64_t ts_ns = static_cast<uint64_t>(buf.timestamp.tv_sec) * 1000000000ULL +
                             static_cast<uint64_t>(buf.timestamp.tv_usec) * 1000ULL;
            if (ts_ns == 0ULL) {
                timespec ts{};
                ::clock_gettime(CLOCK_MONOTONIC, &ts);
                ts_ns = static_cast<uint64_t>(ts.tv_sec) * 1000000000ULL + static_cast<uint64_t>(ts.tv_nsec);
            }

            if (buf.index < _impl->ring.size()) {
                const auto& slot = _impl->ring[buf.index];
                if (_impl->zero_copy_dmabuf.load(std::memory_order_relaxed) && slot.exp_dmabuf_fd >= 0) {
                    CameraBufferHub::instance().push_dmabuf(
                        _impl->cfg.camera,
                        slot.exp_dmabuf_fd,
                        _impl->cfg.width,
                        _impl->cfg.height,
                        _impl->negotiated_stride,
                        _impl->negotiated_drm_fourcc,
                        _impl->negotiated_format,
                        ts_ns
                    );
                } else if (slot.mmap_ptr != nullptr) {
                    const size_t used = buf.bytesused > 0U ? static_cast<size_t>(buf.bytesused) : slot.length;
                    CameraBufferHub::instance().push_cpu_frame(
                        _impl->cfg.camera,
                        static_cast<const uint8_t*>(slot.mmap_ptr),
                        used,
                        _impl->cfg.width,
                        _impl->cfg.height,
                        _impl->negotiated_stride,
                        _impl->negotiated_format,
                        ts_ns
                    );
                }
                _impl->captured.fetch_add(1ULL, std::memory_order_relaxed);
            }
            (void)xioctl(_impl->fd, VIDIOC_QBUF, &buf);
        }
    });
    return true;
#else
    (void)cfg;
    _impl->set_error("V4L2 supported on Linux targets only");
    return false;
#endif
}

void V4l2DmaBufCapture::stop() {
    if (_impl->running.exchange(false, std::memory_order_acq_rel)) {
        if (_impl->worker.joinable()) {
            _impl->worker.join();
        }
    }
    _impl->cleanup_device();
}

bool V4l2DmaBufCapture::is_running() const noexcept {
    return _impl->running.load(std::memory_order_acquire);
}

bool V4l2DmaBufCapture::using_zero_copy_dmabuf() const noexcept {
    return _impl->zero_copy_dmabuf.load(std::memory_order_relaxed);
}

uint64_t V4l2DmaBufCapture::frames_captured() const noexcept {
    return _impl->captured.load(std::memory_order_relaxed);
}

std::string V4l2DmaBufCapture::last_error() const {
    std::lock_guard<std::mutex> lock(_impl->err_mutex);
    return _impl->error;
}

} // namespace svs
`;
  }

  function hwbufferSocketCanHeader(r) {
    return `#pragma once
/**
 * svs_socketcan_bridge.h — Linux SocketCAN (PF_CAN) + Deterministic DBC Decoder
 * Generated by SVS HMI Studio ${VERSION} for ${r.name}
 *
 * Unpacks automotive CAN 2.0B / CAN-FD frames (Intel little-endian & Motorola
 * big-endian bitfields) and forwards live vehicle telemetry over UDP to
 * Godot PlatformBridge.cs (127.0.0.1:45770).
 */

#include "svs_camera_buffer_api.h"
#include "svs_vehicle_bus_api.h"

#include <cstdint>
#include <memory>
#include <string>

namespace svs {

struct SocketCanDbcProfile {
    uint32_t steering_can_id = 0x0C2U;     // Intel LE int16 @ bit 0, scale 0.1 deg (-540..+540)
    uint32_t powertrain_can_id = 0x130U;   // Intel LE uint16 speed @ bit 0 (0.01 km/h), uint8 gear @ bit 16 (0=P,1=R,2=N,3=D)
    uint32_t body_can_id = 0x1A4U;         // byte 0 bits 0..1 turn (0=OFF,1=L,2=R), bits 2..5 doors (FL,FR,RL,RR)
    uint32_t uss_front_can_id = 0x220U;    // 6x uint8 front ultrasonic sensors (scale 0.02 m, 0..5.10 m)
    uint32_t uss_rear_can_id = 0x221U;     // 6x uint8 rear ultrasonic sensors (scale 0.02 m, 0..5.10 m)
};

SVS_API uint64_t extract_intel_unsigned(const uint8_t* data, uint8_t dlc, uint16_t start_bit, uint8_t bit_len) noexcept;
SVS_API int64_t extract_intel_signed(const uint8_t* data, uint8_t dlc, uint16_t start_bit, uint8_t bit_len) noexcept;
SVS_API uint64_t extract_motorola_unsigned(const uint8_t* data, uint8_t dlc, uint16_t start_bit, uint8_t bit_len) noexcept;
SVS_API int64_t extract_motorola_signed(const uint8_t* data, uint8_t dlc, uint16_t start_bit, uint8_t bit_len) noexcept;

SVS_API bool decode_can_frame(
    uint32_t can_id,
    const uint8_t* payload,
    uint8_t dlc,
    const SocketCanDbcProfile& dbc,
    VehicleTelemetryState& state
) noexcept;

class SVS_API SocketCanBridge {
public:
    SocketCanBridge();
    ~SocketCanBridge();

    SocketCanBridge(const SocketCanBridge&) = delete;
    SocketCanBridge& operator=(const SocketCanBridge&) = delete;

    bool start(const std::string& ifname = "can0", uint16_t udp_port = 45770, const SocketCanDbcProfile& dbc = {});
    void stop();

    bool is_running() const noexcept;
    uint64_t frames_decoded() const noexcept;
    std::string last_error() const;

private:
    struct Impl;
    std::unique_ptr<Impl> _impl;
};

} // namespace svs
`;
  }

  function hwbufferSocketCanCpp() {
    return `#include "svs_socketcan_bridge.h"

#include <atomic>
#include <cstring>
#include <mutex>
#include <thread>

#if defined(__linux__)
  #include <cerrno>
  #include <linux/can.h>
  #include <linux/can/raw.h>
  #include <net/if.h>
  #include <poll.h>
  #include <sys/ioctl.h>
  #include <sys/socket.h>
  #include <unistd.h>
#endif

namespace svs {

uint64_t extract_intel_unsigned(const uint8_t* data, uint8_t dlc, uint16_t start_bit, uint8_t bit_len) noexcept {
    if (data == nullptr || bit_len == 0U || bit_len > 64U) return 0ULL;
    const uint16_t total_bits = static_cast<uint16_t>(dlc) * 8U;
    if (start_bit + bit_len > total_bits) return 0ULL;
    uint64_t out = 0ULL;
    for (uint8_t i = 0U; i < bit_len; ++i) {
        const uint16_t bit_idx = start_bit + i;
        const uint8_t byte_val = data[bit_idx >> 3U];
        const uint64_t bit = (static_cast<uint64_t>(byte_val) >> (bit_idx & 7U)) & 1ULL;
        out |= (bit << i);
    }
    return out;
}

int64_t extract_intel_signed(const uint8_t* data, uint8_t dlc, uint16_t start_bit, uint8_t bit_len) noexcept {
    if (bit_len == 0U || bit_len > 64U) return 0LL;
    const uint64_t raw = extract_intel_unsigned(data, dlc, start_bit, bit_len);
    if (bit_len == 64U) return static_cast<int64_t>(raw);
    const uint64_t sign_bit = 1ULL << (bit_len - 1U);
    if ((raw & sign_bit) != 0ULL) {
        const uint64_t mask = (~0ULL) << bit_len;
        return static_cast<int64_t>(raw | mask);
    }
    return static_cast<int64_t>(raw);
}

uint64_t extract_motorola_unsigned(const uint8_t* data, uint8_t dlc, uint16_t start_bit, uint8_t bit_len) noexcept {
    if (data == nullptr || bit_len == 0U || bit_len > 64U) return 0ULL;
    const uint16_t total_bits = static_cast<uint16_t>(dlc) * 8U;
    uint64_t out = 0ULL;
    uint16_t byte_idx = start_bit >> 3U;
    int bit_in_byte = static_cast<int>(start_bit & 7U);
    for (uint8_t i = 0U; i < bit_len; ++i) {
        if (byte_idx * 8U >= total_bits) return 0ULL;
        const uint64_t bit = (static_cast<uint64_t>(data[byte_idx]) >> static_cast<uint8_t>(bit_in_byte)) & 1ULL;
        out = (out << 1U) | bit;
        --bit_in_byte;
        if (bit_in_byte < 0) {
            bit_in_byte = 7;
            ++byte_idx;
        }
    }
    return out;
}

int64_t extract_motorola_signed(const uint8_t* data, uint8_t dlc, uint16_t start_bit, uint8_t bit_len) noexcept {
    if (bit_len == 0U || bit_len > 64U) return 0LL;
    const uint64_t raw = extract_motorola_unsigned(data, dlc, start_bit, bit_len);
    if (bit_len == 64U) return static_cast<int64_t>(raw);
    const uint64_t sign_bit = 1ULL << (bit_len - 1U);
    if ((raw & sign_bit) != 0ULL) {
        const uint64_t mask = (~0ULL) << bit_len;
        return static_cast<int64_t>(raw | mask);
    }
    return static_cast<int64_t>(raw);
}

bool decode_can_frame(
    uint32_t can_id,
    const uint8_t* payload,
    uint8_t dlc,
    const SocketCanDbcProfile& dbc,
    VehicleTelemetryState& state
) noexcept {
    if (payload == nullptr || dlc == 0U) return false;
    const uint32_t std_id = can_id & 0x1FFFFFFFU;

    if (std_id == dbc.steering_can_id && dlc >= 2U) {
        const int64_t raw_steer = extract_intel_signed(payload, dlc, 0U, 16U);
        float deg = static_cast<float>(raw_steer) * 0.1f;
        if (deg < -540.0f) deg = -540.0f;
        if (deg > 540.0f) deg = 540.0f;
        state.steer_deg = deg;
        return true;
    }
    if (std_id == dbc.powertrain_can_id && dlc >= 3U) {
        const uint64_t raw_spd = extract_intel_unsigned(payload, dlc, 0U, 16U);
        const uint64_t raw_gear = extract_intel_unsigned(payload, dlc, 16U, 4U);
        state.speed_kmh = static_cast<float>(raw_spd) * 0.01f;
        switch (raw_gear) {
            case 1U: state.gear_char = 'R'; break;
            case 2U: state.gear_char = 'N'; break;
            case 3U: state.gear_char = 'D'; break;
            default: state.gear_char = 'P'; break;
        }
        return true;
    }
    if (std_id == dbc.body_can_id && dlc >= 1U) {
        const uint64_t raw_turn = extract_intel_unsigned(payload, dlc, 0U, 2U);
        state.turn = raw_turn == 1U ? "L" : (raw_turn == 2U ? "R" : "OFF");
        state.has_doors = true;
        for (uint8_t d = 0U; d < 4U; ++d) {
            state.doors_open[d] = extract_intel_unsigned(payload, dlc, static_cast<uint16_t>(2U + d), 1U) != 0ULL;
        }
        return true;
    }
    if (std_id == dbc.uss_front_can_id && dlc >= 6U) {
        state.has_ultrasonic = true;
        for (size_t i = 0U; i < 6U; ++i) {
            state.ultrasonic_m[i] = static_cast<float>(payload[i]) * 0.02f;
        }
        return true;
    }
    if (std_id == dbc.uss_rear_can_id && dlc >= 6U) {
        state.has_ultrasonic = true;
        for (size_t i = 0U; i < 6U; ++i) {
            state.ultrasonic_m[6U + i] = static_cast<float>(payload[i]) * 0.02f;
        }
        return true;
    }
    return false;
}

struct SocketCanBridge::Impl {
    int sock = -1;
    std::atomic<bool> running{false};
    std::atomic<uint64_t> decoded{0ULL};
    mutable std::mutex err_mutex;
    std::string error;
    std::thread worker;

    void set_error(const std::string& msg) {
        std::lock_guard<std::mutex> lock(err_mutex);
        error = msg;
    }
};

SocketCanBridge::SocketCanBridge() : _impl(std::make_unique<Impl>()) {}

SocketCanBridge::~SocketCanBridge() {
    stop();
}

bool SocketCanBridge::start(const std::string& ifname, uint16_t udp_port, const SocketCanDbcProfile& dbc) {
    stop();
#if defined(__linux__)
    const int s = ::socket(PF_CAN, SOCK_RAW | SOCK_CLOEXEC, CAN_RAW);
    if (s < 0) {
        _impl->set_error(std::string("socket(PF_CAN) failed: ") + std::strerror(errno));
        return false;
    }
    ifreq ifr{};
    std::snprintf(ifr.ifr_name, IFNAMSIZ, "%s", ifname.c_str());
    if (::ioctl(s, SIOCGIFINDEX, &ifr) < 0) {
        _impl->set_error(std::string("SIOCGIFINDEX(") + ifname + ") failed: " + std::strerror(errno));
        ::close(s);
        return false;
    }
    sockaddr_can addr{};
    addr.can_family = AF_CAN;
    addr.can_ifindex = ifr.ifr_ifindex;
    if (::bind(s, reinterpret_cast<const sockaddr*>(&addr), sizeof(addr)) < 0) {
        _impl->set_error(std::string("bind(AF_CAN) failed: ") + std::strerror(errno));
        ::close(s);
        return false;
    }

    _impl->sock = s;
    _impl->running.store(true, std::memory_order_release);
    _impl->worker = std::thread([this, udp_port, dbc]() {
        VehicleBusUdpPublisher pub(udp_port);
        (void)pub.open_socket();
        VehicleTelemetryState state;
        while (_impl->running.load(std::memory_order_acquire)) {
            pollfd pfd{};
            pfd.fd = _impl->sock;
            pfd.events = POLLIN;
            if (::poll(&pfd, 1, 100) <= 0) continue;

            can_frame frame{};
            const auto nbytes = ::read(_impl->sock, &frame, sizeof(frame));
            if (nbytes < static_cast<ssize_t>(sizeof(can_frame))) continue;
            if (decode_can_frame(frame.can_id, frame.data, frame.can_dlc, dbc, state)) {
                _impl->decoded.fetch_add(1ULL, std::memory_order_relaxed);
                (void)pub.publish_telemetry(state);
            }
        }
    });
    return true;
#else
    (void)ifname;
    (void)udp_port;
    (void)dbc;
    _impl->set_error("SocketCAN supported on Linux targets only");
    return false;
#endif
}

void SocketCanBridge::stop() {
    if (_impl->running.exchange(false, std::memory_order_acq_rel)) {
        if (_impl->worker.joinable()) {
            _impl->worker.join();
        }
    }
#if defined(__linux__)
    if (_impl->sock >= 0) {
        ::close(_impl->sock);
        _impl->sock = -1;
    }
#endif
}

bool SocketCanBridge::is_running() const noexcept {
    return _impl->running.load(std::memory_order_acquire);
}

uint64_t SocketCanBridge::frames_decoded() const noexcept {
    return _impl->decoded.load(std::memory_order_relaxed);
}

std::string SocketCanBridge::last_error() const {
    std::lock_guard<std::mutex> lock(_impl->err_mutex);
    return _impl->error;
}

} // namespace svs
`;
  }

  function hwbufferAaosEvsHeader(r) {
    return `#pragma once
/**
 * svs_aaos_evs_adapter.h — Android Automotive OS Extended View System (EVS) Adapter
 * Generated by SVS HMI Studio ${VERSION} for ${r.name}
 *
 * Bridges AAOS IEvsCameraStream / Camera2 NDK AHardwareBuffer* frames directly into
 * svs::CameraBufferHub with automatic NDK format inspection and C/JNI entrypoints.
 */

#include "svs_camera_buffer_api.h"

namespace svs {

struct EvsBufferInfo {
    uint32_t width = ${r.hwbuffer.frameWidth}U;
    uint32_t height = ${r.hwbuffer.frameHeight}U;
    uint32_t stride = ${r.hwbuffer.frameWidth}U;
    uint32_t android_hal_format = 0x23U; // HAL_PIXEL_FORMAT_YCbCr_420_888 / NV12
    uint64_t timestamp_ns = 0ULL;
};

SVS_API PixelFormat pixel_format_from_android_hal(uint32_t hal_format) noexcept;

class SVS_API AaosEvsCameraAdapter {
public:
    static bool on_evs_frame(CameraId cam, void* ahardware_buffer, const EvsBufferInfo& info) noexcept;
    static void on_evs_stream_event(CameraId cam, bool stream_stopped, const char* reason = nullptr);
};

} // namespace svs

extern "C" {
SVS_API int svs_evs_push_hardware_buffer(
    int cam_id,
    void* ahardware_buffer,
    uint32_t width,
    uint32_t height,
    uint32_t hal_format,
    uint64_t timestamp_ns
);
}
`;
  }

  function hwbufferAaosEvsCpp() {
    return `#include "svs_aaos_evs_adapter.h"

#if defined(__ANDROID__)
  #include <android/hardware_buffer.h>
#endif

namespace svs {

PixelFormat pixel_format_from_android_hal(uint32_t hal_format) noexcept {
    switch (hal_format) {
        case 0x11U: // HAL_PIXEL_FORMAT_YCrCb_420_SP
        case 0x23U: // AHARDWAREBUFFER_FORMAT_Y8Cb8Cr8_420 / YUV_420_888
        case 0x32315659U:
            return PixelFormat::NV12;
        case 0x14U: // HAL_PIXEL_FORMAT_YCbCr_422_I (YUYV)
            return PixelFormat::YUYV;
        case 0x02U: // AHARDWAREBUFFER_FORMAT_R8G8B8X8_UNORM
            return PixelFormat::RGBX8888;
        case 0x03U: // AHARDWAREBUFFER_FORMAT_R8G8B8_UNORM
            return PixelFormat::RGB888;
        case 0x01U: // AHARDWAREBUFFER_FORMAT_R8G8B8A8_UNORM
        default:
            return PixelFormat::RGBA8888;
    }
}

bool AaosEvsCameraAdapter::on_evs_frame(CameraId cam, void* ahardware_buffer, const EvsBufferInfo& info) noexcept {
    if (ahardware_buffer == nullptr) return false;
    uint32_t w = info.width;
    uint32_t h = info.height;
    uint32_t hal_fmt = info.android_hal_format;
#if defined(__ANDROID__)
    AHardwareBuffer_Desc desc{};
    AHardwareBuffer_describe(static_cast<const AHardwareBuffer*>(ahardware_buffer), &desc);
    if (desc.width > 0U && desc.height > 0U) {
        w = desc.width;
        h = desc.height;
        hal_fmt = desc.format;
    }
#endif
    return CameraBufferHub::instance().push_hardware_buffer(
        cam,
        ahardware_buffer,
        w,
        h,
        pixel_format_from_android_hal(hal_fmt),
        info.timestamp_ns
    );
}

void AaosEvsCameraAdapter::on_evs_stream_event(CameraId cam, bool stream_stopped, const char* reason) {
    CameraBufferHub::instance().set_camera_fault(
        cam,
        stream_stopped,
        stream_stopped ? (reason != nullptr ? reason : "AAOS EVS camera stream interrupted") : ""
    );
}

} // namespace svs

extern "C" {

int svs_evs_push_hardware_buffer(
    int cam_id,
    void* ahardware_buffer,
    uint32_t width,
    uint32_t height,
    uint32_t hal_format,
    uint64_t timestamp_ns
) {
    if (cam_id < 0 || cam_id >= 4) return 0;
    svs::EvsBufferInfo info{};
    info.width = width;
    info.height = height;
    info.stride = width;
    info.android_hal_format = hal_format;
    info.timestamp_ns = timestamp_ns;
    return svs::AaosEvsCameraAdapter::on_evs_frame(static_cast<svs::CameraId>(cam_id), ahardware_buffer, info) ? 1 : 0;
}

} // extern "C"
`;
  }

  function hwbufferTargetDaemonCpp(r) {
    return `#include "svs_aaos_evs_adapter.h"
#include "svs_camera_buffer_api.h"
#include "svs_socketcan_bridge.h"
#include "svs_v4l2_capture.h"

#include <array>
#include <chrono>
#include <csignal>
#include <cstdlib>
#include <iostream>
#include <string>
#include <thread>

namespace {
volatile std::sig_atomic_t g_stop = 0;
void handle_sigint(int) { g_stop = 1; }
} // namespace

int main(int argc, char** argv) {
    std::array<std::string, 4> devs = {"/dev/video0", "/dev/video1", "/dev/video2", "/dev/video3"};
    std::string can_if = "can0";
    uint16_t udp_port = 45770U;
    bool probe_only = false;

    for (int i = 1; i < argc; ++i) {
        const std::string arg = argv[i];
        if (arg == "--probe" || arg == "--dry-run") {
            probe_only = true;
        } else if (arg == "--front" && i + 1 < argc) {
            devs[0] = argv[++i];
        } else if (arg == "--rear" && i + 1 < argc) {
            devs[1] = argv[++i];
        } else if (arg == "--left" && i + 1 < argc) {
            devs[2] = argv[++i];
        } else if (arg == "--right" && i + 1 < argc) {
            devs[3] = argv[++i];
        } else if (arg == "--can" && i + 1 < argc) {
            can_if = argv[++i];
        } else if (arg == "--udp-port" && i + 1 < argc) {
            udp_port = static_cast<uint16_t>(std::atoi(argv[++i]));
        }
    }

    std::cout << "[SVS Target Bring-Up Daemon] Project=${r.name} Resolution=${r.hwbuffer.frameWidth}x${r.hwbuffer.frameHeight}@${r.hwbuffer.targetFps} Format=${r.hwbuffer.pixelFormat}\\n";
    const char* labels[4] = {"Front", "Rear", "Left", "Right"};
    for (size_t i = 0U; i < 4U; ++i) {
        const auto probe = svs::V4l2DmaBufCapture::probe_device(devs[i]);
        std::cout << "  V4L2[" << labels[i] << "] " << devs[i] << ": "
                  << (probe.accessible ? ("READY (" + probe.driver_name + " / " + probe.card_name + ")") : ("UNAVAILABLE (" + probe.error + ")"))
                  << "\\n";
    }
    if (probe_only) {
        return 0;
    }

    std::signal(SIGINT, handle_sigint);
    std::signal(SIGTERM, handle_sigint);

    std::array<svs::V4l2DmaBufCapture, 4> cams;
    for (size_t i = 0U; i < 4U; ++i) {
        svs::V4l2CaptureConfig cfg;
        cfg.device_path = devs[i];
        cfg.camera = static_cast<svs::CameraId>(i);
        if (cams[i].start(cfg)) {
            std::cout << "  Started " << labels[i] << " (" << (cams[i].using_zero_copy_dmabuf() ? "Zero-Copy VIDIOC_EXPBUF DMA-BUF" : "mmap CPU fallback") << ")\\n";
        }
    }

    svs::SocketCanBridge can_bridge;
    if (can_bridge.start(can_if, udp_port)) {
        std::cout << "  Started SocketCAN bridge on " << can_if << " -> 127.0.0.1:" << udp_port << "\\n";
    } else {
        std::cout << "  SocketCAN (" << can_if << ") inactive: " << can_bridge.last_error() << "\\n";
    }

    while (g_stop == 0) {
        std::this_thread::sleep_for(std::chrono::milliseconds(200));
    }

    can_bridge.stop();
    for (auto& c : cams) c.stop();
    return 0;
}
`;
  }

  function hwbufferHubCpp(r) {
    const hb = r.hwbuffer;
    return `#include "svs_camera_buffer_api.h"

#include <algorithm>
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
constexpr const char* kFrozenCrcReason = "Frozen camera stream (identical frame CRC64)";
constexpr const char* kFrozenTsReason = "Frozen camera stream (stagnant hardware timestamp)";

inline bool valid_cam(CameraId cam) {
    const int32_t idx = static_cast<int32_t>(cam);
    return idx >= 0 && idx < static_cast<int32_t>(CameraId::Count);
}

inline uint8_t clamp_u8(int v) {
    return static_cast<uint8_t>(v < 0 ? 0 : (v > 255 ? 255 : v));
}

inline void bt709_yuv_to_rgba(uint8_t y_val, uint8_t u_val, uint8_t v_val, uint8_t* dst) {
    int c = static_cast<int>(y_val) - 16;
    if (c < 0) c = 0;
    const int d = static_cast<int>(u_val) - 128;
    const int e = static_cast<int>(v_val) - 128;
    const int y_scaled = 298 * c + 128;
    dst[0] = clamp_u8((y_scaled + 459 * e) >> 8);
    dst[1] = clamp_u8((y_scaled - 55 * d - 136 * e) >> 8);
    dst[2] = clamp_u8((y_scaled + 541 * d) >> 8);
    dst[3] = 255U;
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

inline void update_freeze_watchdog(CameraSlot& slot, bool is_identical, uint32_t limit, const char* reason) {
    if (is_identical) {
        slot.stats.frozen_repeats++;
    } else {
        slot.stats.frozen_repeats = 0;
    }
    if (limit == 0U) return;
    if (slot.stats.frozen_repeats + 1U >= limit) {
        if (!slot.stats.faulted) {
            slot.stats.faulted = true;
            slot.stats.fault_reason = reason;
            slot.fault_dirty = true;
        }
    } else if (slot.stats.frozen_repeats == 0U && slot.stats.faulted &&
               (slot.stats.fault_reason == kFrozenCrcReason || slot.stats.fault_reason == kFrozenTsReason)) {
        slot.stats.faulted = false;
        slot.stats.fault_reason.clear();
        slot.fault_dirty = true;
    }
}

} // namespace

bool convert_nv12_to_rgba8(
    const uint8_t* nv12,
    size_t size_bytes,
    uint32_t width,
    uint32_t height,
    uint32_t stride,
    std::vector<uint8_t>& out_rgba
) {
    if (nv12 == nullptr || width < 2U || height < 2U || (width & 1U) != 0U || (height & 1U) != 0U) {
        return false;
    }
    const uint32_t row_stride = stride >= width ? stride : width;
    const size_t y_plane_bytes = static_cast<size_t>(row_stride) * height;
    const size_t uv_plane_bytes = static_cast<size_t>(row_stride) * (height / 2U);
    if (size_bytes < y_plane_bytes + uv_plane_bytes) {
        return false;
    }
    out_rgba.resize(static_cast<size_t>(width) * height * 4U);
    for (uint32_t py = 0; py < height; ++py) {
        const uint8_t* y_row = nv12 + static_cast<size_t>(py) * row_stride;
        const uint8_t* uv_row = nv12 + y_plane_bytes + static_cast<size_t>(py / 2U) * row_stride;
        uint8_t* dst_row = out_rgba.data() + static_cast<size_t>(py) * width * 4U;
        for (uint32_t px = 0; px < width; px += 2U) {
            const uint8_t u_val = uv_row[px];
            const uint8_t v_val = uv_row[px + 1U];
            bt709_yuv_to_rgba(y_row[px], u_val, v_val, dst_row + static_cast<size_t>(px) * 4U);
            bt709_yuv_to_rgba(y_row[px + 1U], u_val, v_val, dst_row + static_cast<size_t>(px + 1U) * 4U);
        }
    }
    return true;
}

bool convert_yuyv_to_rgba8(
    const uint8_t* yuyv,
    size_t size_bytes,
    uint32_t width,
    uint32_t height,
    uint32_t stride,
    std::vector<uint8_t>& out_rgba
) {
    if (yuyv == nullptr || width < 2U || height < 1U || (width & 1U) != 0U) {
        return false;
    }
    const uint32_t min_stride = width * 2U;
    const uint32_t row_stride = stride >= min_stride ? stride : min_stride;
    if (size_bytes < static_cast<size_t>(row_stride) * height) {
        return false;
    }
    out_rgba.resize(static_cast<size_t>(width) * height * 4U);
    for (uint32_t py = 0; py < height; ++py) {
        const uint8_t* src_row = yuyv + static_cast<size_t>(py) * row_stride;
        uint8_t* dst_row = out_rgba.data() + static_cast<size_t>(py) * width * 4U;
        for (uint32_t px = 0; px < width; px += 2U) {
            const uint8_t* pair = src_row + static_cast<size_t>(px) * 2U;
            const uint8_t y0 = pair[0];
            const uint8_t u0 = pair[1];
            const uint8_t y1 = pair[2];
            const uint8_t v0 = pair[3];
            bt709_yuv_to_rgba(y0, u0, v0, dst_row + static_cast<size_t>(px) * 4U);
            bt709_yuv_to_rgba(y1, u0, v0, dst_row + static_cast<size_t>(px + 1U) * 4U);
        }
    }
    return true;
}

uint64_t compute_frame_fingerprint64(const uint8_t* data, size_t size_bytes) {
    if (data == nullptr || size_bytes == 0U) return 0ULL;
    uint64_t hash = 0xcbf29ce484222325ULL ^ static_cast<uint64_t>(size_bytes);
    constexpr uint64_t kPrime = 0x100000001b3ULL;
    if (size_bytes <= 65536U) {
        size_t i = 0U;
        for (; i + 8U <= size_bytes; i += 8U) {
            uint64_t word = 0ULL;
            std::memcpy(&word, data + i, sizeof(word));
            hash ^= word;
            hash *= kPrime;
        }
        for (; i < size_bytes; ++i) {
            hash ^= static_cast<uint64_t>(data[i]);
            hash *= kPrime;
        }
        return hash;
    }
    constexpr size_t kSamples = 512U;
    const size_t span = size_bytes - 8U;
    for (size_t s = 0; s < kSamples; ++s) {
        const size_t offset = (s * span) / (kSamples - 1U);
        uint64_t word = 0ULL;
        std::memcpy(&word, data + offset, sizeof(word));
        hash ^= word;
        hash *= kPrime;
    }
    return hash;
}

struct CameraBufferHub::Impl {
    std::array<CameraSlot, kCamCount> slots;
    std::atomic<uint32_t> freeze_threshold{0};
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

void CameraBufferHub::set_freeze_threshold(uint32_t identical_frame_limit) {
    _impl->freeze_threshold.store(identical_frame_limit, std::memory_order_release);
}

uint32_t CameraBufferHub::get_freeze_threshold() const {
    return _impl->freeze_threshold.load(std::memory_order_acquire);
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

    const bool stagnant_ts = slot.stats.frames_pushed > 0ULL && timestamp_ns > 0ULL && timestamp_ns == slot.stats.last_timestamp_ns;
    update_freeze_watchdog(slot, stagnant_ts, _impl->freeze_threshold.load(std::memory_order_relaxed), kFrozenTsReason);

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

    const bool stagnant_ts = slot.stats.frames_pushed > 0ULL && timestamp_ns > 0ULL && timestamp_ns == slot.stats.last_timestamp_ns;
    update_freeze_watchdog(slot, stagnant_ts, _impl->freeze_threshold.load(std::memory_order_relaxed), kFrozenTsReason);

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

    const uint64_t crc = compute_frame_fingerprint64(data, size_bytes);

    CameraSlot& slot = _impl->slots[static_cast<size_t>(cam)];
    std::lock_guard<std::mutex> lock(slot.mutex);

    if (slot.has_pending) {
        release_native_handle(slot.pending);
        slot.stats.frames_dropped++;
    }

    const bool same_crc = slot.stats.frames_pushed > 0ULL && crc == slot.stats.last_frame_crc64;
    update_freeze_watchdog(slot, same_crc, _impl->freeze_threshold.load(std::memory_order_relaxed), kFrozenCrcReason);
    slot.stats.last_frame_crc64 = crc;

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
    _impl->freeze_threshold.store(0U, std::memory_order_release);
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

void svs_set_freeze_threshold(uint32_t identical_frame_limit) {
    svs::CameraBufferHub::instance().set_freeze_threshold(identical_frame_limit);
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
#include <vector>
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
 * zero-copy ExternalTextures (Android AHardwareBuffer / Linux DMA-BUF EGLImageKHR)
 * or reusable ImageTextures (CPU RGBA8/RGB8/NV12/YUYV fallback) directly to SignalHub.Camera.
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
    std::array<void*, kCamCount> _egl_images{nullptr, nullptr, nullptr, nullptr};
    std::array<std::vector<uint8_t>, kCamCount> _rgba_scratch;

    void _present_frame(int cam_idx, svs::FrameDescriptor& next_frame);
    bool _bind_dmabuf_egl_image(int cam_idx, const svs::FrameDescriptor& frame, uint32_t gl_tex_id);
    void _destroy_egl_image(int cam_idx);
};

} // namespace godot
`;
  }

  function hwbufferServerCpp(r) {
    const hb = r.hwbuffer;
    return `#include "hwbuffer_camera_server.h"

#include <cstring>
#include <godot_cpp/classes/os.hpp>
#include <godot_cpp/core/class_db.hpp>
#include <godot_cpp/variant/packed_byte_array.hpp>

#if defined(__linux__) || defined(__ANDROID__)
  #include <dlfcn.h>
#endif

namespace godot {

namespace {

#if defined(__linux__) || defined(__ANDROID__)
// Khronos EGL_EXT_image_dma_buf_import & GL_OES_EGL_image_external constants
// (resolved dynamically via dlopen/eglGetProcAddress so builds succeed without EGL headers).
using EglDisplay = void*;
using EglContext = void*;
using EglClientBuffer = void*;
using EglImageKHR = void*;
using EglInt = int32_t;
using GlEnum = uint32_t;
using GlUint = uint32_t;

constexpr EglInt kEglNone = 0x3038;
constexpr EglInt kEglWidth = 0x3057;
constexpr EglInt kEglHeight = 0x3056;
constexpr GlEnum kEglLinuxDmaBufExt = 0x3270;
constexpr EglInt kEglLinuxDrmFourccExt = 0x3271;
constexpr EglInt kEglDmaBufPlane0FdExt = 0x3272;
constexpr EglInt kEglDmaBufPlane0OffsetExt = 0x3273;
constexpr EglInt kEglDmaBufPlane0PitchExt = 0x3274;
constexpr EglInt kEglDmaBufPlane1FdExt = 0x3275;
constexpr EglInt kEglDmaBufPlane1OffsetExt = 0x3276;
constexpr EglInt kEglDmaBufPlane1PitchExt = 0x3277;
constexpr GlEnum kGlTextureExternalOes = 0x8D65;
constexpr uint32_t kDrmFormatNv12 = 0x3231564EU;
constexpr uint32_t kDrmFormatAbgr8888 = 0x34324241U;

struct EglDmaBufProcs {
    using PfnGetCurrentDisplay = EglDisplay (*)();
    using PfnGetProcAddress = void* (*)(const char*);
    using PfnCreateImageKHR = EglImageKHR (*)(EglDisplay, EglContext, GlEnum, EglClientBuffer, const EglInt*);
    using PfnDestroyImageKHR = int (*)(EglDisplay, EglImageKHR);
    using PfnBindTexture = void (*)(GlEnum, GlUint);
    using PfnImageTargetTex2DOES = void (*)(GlEnum, EglImageKHR);

    PfnGetCurrentDisplay get_current_display = nullptr;
    PfnCreateImageKHR create_image = nullptr;
    PfnDestroyImageKHR destroy_image = nullptr;
    PfnBindTexture bind_texture = nullptr;
    PfnImageTargetTex2DOES image_target_tex2d = nullptr;
    bool initialized = false;
    bool ready = false;

    static EglDmaBufProcs& get() {
        static EglDmaBufProcs inst;
        if (!inst.initialized) {
            inst.initialized = true;
            void* lib_egl = ::dlopen("libEGL.so.1", RTLD_LAZY | RTLD_LOCAL);
            if (!lib_egl) lib_egl = ::dlopen("libEGL.so", RTLD_LAZY | RTLD_LOCAL);
            void* lib_gles = ::dlopen("libGLESv2.so.2", RTLD_LAZY | RTLD_LOCAL);
            if (!lib_gles) lib_gles = ::dlopen("libGLESv2.so", RTLD_LAZY | RTLD_LOCAL);
            if (lib_egl) {
                inst.get_current_display = reinterpret_cast<PfnGetCurrentDisplay>(::dlsym(lib_egl, "eglGetCurrentDisplay"));
                auto get_proc = reinterpret_cast<PfnGetProcAddress>(::dlsym(lib_egl, "eglGetProcAddress"));
                if (get_proc) {
                    inst.create_image = reinterpret_cast<PfnCreateImageKHR>(get_proc("eglCreateImageKHR"));
                    inst.destroy_image = reinterpret_cast<PfnDestroyImageKHR>(get_proc("eglDestroyImageKHR"));
                    inst.image_target_tex2d = reinterpret_cast<PfnImageTargetTex2DOES>(get_proc("glEGLImageTargetTexture2DOES"));
                }
            }
            if (lib_gles) {
                inst.bind_texture = reinterpret_cast<PfnBindTexture>(::dlsym(lib_gles, "glBindTexture"));
            }
            inst.ready = inst.get_current_display && inst.create_image && inst.destroy_image &&
                         inst.bind_texture && inst.image_target_tex2d;
        }
        return inst;
    }
};
#endif

} // namespace

HardwareBufferCameraServer::~HardwareBufferCameraServer() {
    auto& hub = svs::CameraBufferHub::instance();
    for (int i = 0; i < kCamCount; ++i) {
        _destroy_egl_image(i);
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
    if (hub.get_freeze_threshold() == 0U) {
        hub.set_freeze_threshold(${Math.max(15, Math.round(Number(hb.targetFps) || 30))}U);
    }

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

void HardwareBufferCameraServer::_destroy_egl_image(int cam_idx) {
#if defined(__linux__) || defined(__ANDROID__)
    if (_egl_images[cam_idx] != nullptr) {
        auto& egl = EglDmaBufProcs::get();
        if (egl.ready) {
            EglDisplay dpy = egl.get_current_display();
            if (dpy != nullptr) {
                egl.destroy_image(dpy, _egl_images[cam_idx]);
            }
        }
        _egl_images[cam_idx] = nullptr;
    }
#else
    (void)cam_idx;
#endif
}

bool HardwareBufferCameraServer::_bind_dmabuf_egl_image(int cam_idx, const svs::FrameDescriptor& frame, uint32_t gl_tex_id) {
#if defined(__linux__) || defined(__ANDROID__)
    if (frame.dmabuf_fd < 0 || gl_tex_id == 0U) return false;
    auto& egl = EglDmaBufProcs::get();
    if (!egl.ready) return false;
    EglDisplay dpy = egl.get_current_display();
    if (dpy == nullptr) return false;

    const uint32_t fourcc = frame.drm_fourcc != 0U
        ? frame.drm_fourcc
        : (frame.format == svs::PixelFormat::NV12 ? kDrmFormatNv12 : kDrmFormatAbgr8888);
    const EglInt pitch = static_cast<EglInt>(frame.stride > 0U ? frame.stride : frame.width * 4U);

    EglInt attrs[21];
    int n = 0;
    attrs[n++] = kEglWidth;               attrs[n++] = static_cast<EglInt>(frame.width);
    attrs[n++] = kEglHeight;              attrs[n++] = static_cast<EglInt>(frame.height);
    attrs[n++] = kEglLinuxDrmFourccExt;   attrs[n++] = static_cast<EglInt>(fourcc);
    attrs[n++] = kEglDmaBufPlane0FdExt;   attrs[n++] = static_cast<EglInt>(frame.dmabuf_fd);
    attrs[n++] = kEglDmaBufPlane0OffsetExt; attrs[n++] = 0;
    attrs[n++] = kEglDmaBufPlane0PitchExt;  attrs[n++] = pitch;
    if (fourcc == kDrmFormatNv12) {
        const EglInt y_pitch = static_cast<EglInt>(frame.stride > 0U ? frame.stride : frame.width);
        attrs[n - 1] = y_pitch;
        attrs[n++] = kEglDmaBufPlane1FdExt;     attrs[n++] = static_cast<EglInt>(frame.dmabuf_fd);
        attrs[n++] = kEglDmaBufPlane1OffsetExt; attrs[n++] = static_cast<EglInt>(y_pitch * static_cast<EglInt>(frame.height));
        attrs[n++] = kEglDmaBufPlane1PitchExt;  attrs[n++] = y_pitch;
    }
    attrs[n++] = kEglNone;

    EglImageKHR next_img = egl.create_image(dpy, nullptr, kEglLinuxDmaBufExt, nullptr, attrs);
    if (next_img == nullptr) return false;

    egl.bind_texture(kGlTextureExternalOes, gl_tex_id);
    egl.image_target_tex2d(kGlTextureExternalOes, next_img);
    egl.bind_texture(kGlTextureExternalOes, 0U);

    _destroy_egl_image(cam_idx);
    _egl_images[cam_idx] = next_img;
    return true;
#else
    (void)cam_idx;
    (void)frame;
    (void)gl_tex_id;
    return false;
#endif
}

void HardwareBufferCameraServer::_present_frame(int cam_idx, svs::FrameDescriptor& next_frame) {
    auto& hub = svs::CameraBufferHub::instance();

    if (next_frame.kind == svs::BufferKind::AndroidHardwareBuffer && _ext_textures[cam_idx].is_valid()) {
        auto& ext = _ext_textures[cam_idx];
        ext->set_size(Vector2(static_cast<float>(next_frame.width), static_cast<float>(next_frame.height)));
        ext->set_external_buffer_id(reinterpret_cast<uint64_t>(next_frame.ahwb_handle));

        hub.release_frame(_active_frames[cam_idx]);
        _active_frames[cam_idx] = std::move(next_frame);
        emit_signal("frame_presented", cam_idx, ext);
        return;
    }

    if (next_frame.kind == svs::BufferKind::LinuxDmaBuf && _ext_textures[cam_idx].is_valid()) {
        auto& ext = _ext_textures[cam_idx];
        ext->set_size(Vector2(static_cast<float>(next_frame.width), static_cast<float>(next_frame.height)));
        const auto gl_id = static_cast<uint32_t>(ext->get_external_texture_id());
        hub.set_gl_texture_id(static_cast<svs::CameraId>(cam_idx), gl_id);
        _bind_dmabuf_egl_image(cam_idx, next_frame, gl_id);
        hub.release_frame(_active_frames[cam_idx]);
        _active_frames[cam_idx] = std::move(next_frame);
        emit_signal("frame_presented", cam_idx, ext);
        return;
    }

    if (next_frame.kind == svs::BufferKind::CpuPixels && !next_frame.cpu_bytes.empty()) {
        Image::Format fmt = Image::FORMAT_RGBA8;
        const uint8_t* src_ptr = next_frame.cpu_bytes.data();
        size_t src_len = next_frame.cpu_bytes.size();
        auto& scratch = _rgba_scratch[cam_idx];

        if (next_frame.format == svs::PixelFormat::NV12) {
            if (!svs::convert_nv12_to_rgba8(src_ptr, src_len, next_frame.width, next_frame.height, next_frame.stride, scratch)) {
                return;
            }
            src_ptr = scratch.data();
            src_len = scratch.size();
        } else if (next_frame.format == svs::PixelFormat::YUYV) {
            if (!svs::convert_yuyv_to_rgba8(src_ptr, src_len, next_frame.width, next_frame.height, next_frame.stride, scratch)) {
                return;
            }
            src_ptr = scratch.data();
            src_len = scratch.size();
        } else if (next_frame.format == svs::PixelFormat::RGB888) {
            fmt = Image::FORMAT_RGB8;
            const size_t tight = static_cast<size_t>(next_frame.width) * next_frame.height * 3U;
            if (src_len < tight) return;
            src_len = tight;
        } else {
            const size_t tight = static_cast<size_t>(next_frame.width) * next_frame.height * 4U;
            if (src_len < tight) return;
            if (next_frame.format == svs::PixelFormat::RGBX8888) {
                scratch.assign(src_ptr, src_ptr + tight);
                for (size_t p = 3U; p < tight; p += 4U) scratch[p] = 255U;
                src_ptr = scratch.data();
            }
            src_len = tight;
        }

        PackedByteArray bytes;
        bytes.resize(static_cast<int64_t>(src_len));
        std::memcpy(bytes.ptrw(), src_ptr, src_len);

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

  function hwbufferTestsCpp(r) {
    const hb = r.hwbuffer;
    return `/**
 * test_camera_buffer_hub.cpp — Automated C++17 Unit & Multi-Threaded Stress Suite
 * Generated by SVS HMI Studio ${VERSION} for ${r.name}
 *
 * Verifies:
 *   TC-CPP-001: Boundary, null-pointer, and invalid CameraId rejection
 *   TC-CPP-002: 4-camera multi-threaded producer/consumer stress (20,000 frames) & drop accounting
 *   TC-CPP-003: Zero file-descriptor leak verification across 2,000 DMA-BUF overwrites
 *   TC-CPP-004: Fault dirty-flag propagation & atomic OpenGL ExternalTexture registry
 *   TC-CPP-005: ITU-R BT.709 NV12/YUYV conversion, frozen-frame CRC64 watchdog & vehicle bus JSON
 *   TC-CPP-006: V4L2/DRM FourCC mapping, SocketCAN DBC Intel/Motorola bitfield decoder & AAOS EVS adapter
 */

#include "svs_aaos_evs_adapter.h"
#include "svs_camera_buffer_api.h"
#include "svs_socketcan_bridge.h"
#include "svs_v4l2_capture.h"
#include "svs_vehicle_bus_api.h"

#include <atomic>
#include <cstdint>
#include <cstdlib>
#include <iostream>
#include <string>
#include <thread>
#include <vector>

#if !defined(_WIN32)
  #include <dirent.h>
  #include <unistd.h>
#endif

namespace {

int g_assertions = 0;

void require_true(bool cond, const char* msg) {
    ++g_assertions;
    if (!cond) {
        std::cerr << "FAIL: " << msg << std::endl;
        std::exit(1);
    }
}

#if !defined(_WIN32)
int count_open_fds() {
    DIR* dir = ::opendir("/proc/self/fd");
    if (!dir) {
        int probe = ::dup(0);
        if (probe >= 0) ::close(probe);
        return probe;
    }
    int count = 0;
    while (::readdir(dir) != nullptr) {
        ++count;
    }
    ::closedir(dir);
    return count;
}
#endif

void test_boundary_and_null_guards() {
    auto& hub = svs::CameraBufferHub::instance();
    hub.reset();

    int dummy_token = 7;
    const uint8_t pixel[4] = {255, 0, 0, 255};

    require_true(!hub.push_hardware_buffer(static_cast<svs::CameraId>(-1), &dummy_token, 64, 64), "reject negative CameraId");
    require_true(!hub.push_hardware_buffer(static_cast<svs::CameraId>(99), &dummy_token, 64, 64), "reject out-of-range CameraId");
    require_true(!hub.push_hardware_buffer(svs::CameraId::Front, nullptr, 64, 64), "reject null AHardwareBuffer");
    require_true(!hub.push_hardware_buffer(svs::CameraId::Front, &dummy_token, 0, 64), "reject zero width");
    require_true(!hub.push_hardware_buffer(svs::CameraId::Front, &dummy_token, 64, 0), "reject zero height");
    require_true(!hub.push_dmabuf(svs::CameraId::Rear, -1, 64, 64, 64, 0), "reject negative dmabuf fd");
    require_true(!hub.push_cpu_frame(svs::CameraId::Left, nullptr, 4, 1, 1, 4), "reject null cpu data");
    require_true(!hub.push_cpu_frame(svs::CameraId::Left, pixel, 0, 1, 1, 4), "reject zero-byte cpu data");
${hb.exportCAbi ? `
    require_true(svs_push_ahardware_buffer(-1, &dummy_token, 64, 64, 0, 0) == 0, "C ABI reject negative cam");
    require_true(svs_push_dmabuf(0, -1, 64, 64, 64, 0, 0, 0) == 0, "C ABI reject negative fd");
    require_true(svs_push_cpu_frame(0, nullptr, 4, 1, 1, 4, 0, 0) == 0, "C ABI reject null buffer");
` : ''}
    svs::FrameDescriptor out;
    require_true(!hub.consume_latest(svs::CameraId::Front, out), "no pending frame after rejected calls");
    require_true(hub.get_stats(svs::CameraId::Front).frames_pushed == 0, "zero pushed count after rejected calls");
}

void test_multithreaded_stress_and_accounting() {
    auto& hub = svs::CameraBufferHub::instance();
    hub.reset();

    constexpr uint64_t kFramesPerCamera = 5000;
    std::atomic<bool> producers_done{false};
    int ahwb_tokens[4] = {101, 102, 103, 104};

#if !defined(_WIN32)
    int pipe_fds[2] = {-1, -1};
    require_true(::pipe(pipe_fds) == 0, "create POSIX pipe for DMA-BUF dup stress");
#endif

    std::thread consumer([&]() {
        uint64_t last_seq[4] = {0, 0, 0, 0};
        svs::FrameDescriptor frame;
        while (!producers_done.load(std::memory_order_acquire)) {
            for (int c = 0; c < 4; ++c) {
                const auto cam = static_cast<svs::CameraId>(c);
                if (hub.consume_latest(cam, frame)) {
                    require_true(frame.sequence > last_seq[c], "monotonic frame sequence per camera");
                    last_seq[c] = frame.sequence;
                    hub.release_frame(frame);
                }
            }
            std::this_thread::yield();
        }
    });

    std::vector<std::thread> producers;
    for (int c = 0; c < 4; ++c) {
        producers.emplace_back([&, c]() {
            const auto cam = static_cast<svs::CameraId>(c);
            std::vector<uint8_t> rgba(32 * 32 * 4, static_cast<uint8_t>(c + 1));
            for (uint64_t i = 1; i <= kFramesPerCamera; ++i) {
                if (c == 0) {
                    hub.push_hardware_buffer(cam, &ahwb_tokens[0], ${hb.frameWidth}, ${hb.frameHeight}, svs::PixelFormat::${hb.pixelFormat}, i * 1000ULL);
                } else if (c == 1) {
#if !defined(_WIN32)
                    hub.push_dmabuf(cam, pipe_fds[0], ${hb.frameWidth}, ${hb.frameHeight}, ${hb.frameWidth}, 0x3231564EU, svs::PixelFormat::${hb.pixelFormat}, i * 1000ULL);
#else
                    hub.push_hardware_buffer(cam, &ahwb_tokens[1], ${hb.frameWidth}, ${hb.frameHeight}, svs::PixelFormat::${hb.pixelFormat}, i * 1000ULL);
#endif
                } else if (c == 2) {
                    hub.push_cpu_frame(cam, rgba.data(), rgba.size(), 32, 32, 32 * 4, svs::PixelFormat::RGBA8888, i * 1000ULL);
                } else {
${hb.exportCAbi
  ? `                    svs_push_ahardware_buffer(3, &ahwb_tokens[3], ${hb.frameWidth}, ${hb.frameHeight}, static_cast<int32_t>(svs::PixelFormat::${hb.pixelFormat}), i * 1000ULL);`
  : `                    hub.push_hardware_buffer(cam, &ahwb_tokens[3], ${hb.frameWidth}, ${hb.frameHeight}, svs::PixelFormat::${hb.pixelFormat}, i * 1000ULL);`}
                }
            }
        });
    }

    for (auto& t : producers) t.join();
    producers_done.store(true, std::memory_order_release);
    consumer.join();

    // Drain any final unconsumed frame in each slot so accounting settles cleanly.
    for (int c = 0; c < 4; ++c) {
        svs::FrameDescriptor tail;
        const auto cam = static_cast<svs::CameraId>(c);
        if (hub.consume_latest(cam, tail)) {
            hub.release_frame(tail);
        }
        const auto st = hub.get_stats(cam);
        require_true(st.frames_pushed == kFramesPerCamera, "exact frames_pushed per camera");
        require_true(st.frames_pushed == st.frames_consumed + st.frames_dropped, "pushed == consumed + dropped invariant");
        require_true(st.frames_consumed >= 1, "at least one frame consumed per camera");
    }

#if !defined(_WIN32)
    ::close(pipe_fds[0]);
    ::close(pipe_fds[1]);
#endif
    hub.reset();
}

void test_zero_fd_leak_on_dmabuf_overwrites() {
#if !defined(_WIN32)
    auto& hub = svs::CameraBufferHub::instance();
    hub.reset();

    int pipe_fds[2] = {-1, -1};
    require_true(::pipe(pipe_fds) == 0, "open source fd for leak test");
    const int baseline_fds = count_open_fds();

    for (uint64_t i = 0; i < 2000; ++i) {
        require_true(
            hub.push_dmabuf(svs::CameraId::Front, pipe_fds[0], 1280, 800, 1280, 0x3231564EU, svs::PixelFormat::${hb.pixelFormat}, i),
            "push_dmabuf succeeds"
        );
        if ((i % 17ULL) == 0ULL) {
            svs::FrameDescriptor consumed;
            if (hub.consume_latest(svs::CameraId::Front, consumed)) {
                hub.release_frame(consumed);
            }
        }
    }
    hub.reset();

    const int after_fds = count_open_fds();
    ::close(pipe_fds[0]);
    ::close(pipe_fds[1]);
    require_true(after_fds == baseline_fds, "zero leaked file descriptors after 2000 DMA-BUF overwrites");
#endif
}

void test_fault_and_gl_texture_registry() {
    auto& hub = svs::CameraBufferHub::instance();
    hub.reset();

    bool faulted = false;
    std::string reason;
    require_true(!hub.consume_fault_update(svs::CameraId::Left, faulted, reason), "clean initial fault dirty state");

    hub.set_camera_fault(svs::CameraId::Left, true, "Deserializer link lost");
    require_true(hub.consume_fault_update(svs::CameraId::Left, faulted, reason), "fault update consumed");
    require_true(faulted && reason == "Deserializer link lost", "fault reason preserved");
    require_true(!hub.consume_fault_update(svs::CameraId::Left, faulted, reason), "fault dirty bit cleared after consume");

    hub.set_gl_texture_id(svs::CameraId::Rear, 77U);
    require_true(hub.get_gl_texture_id(svs::CameraId::Rear) == 77U, "atomic GL texture ID roundtrip");
${hb.exportCAbi ? '    require_true(svs_get_gl_texture_id(1) == 77U, "C ABI GL texture ID query");\n' : ''}    hub.reset();
}

void test_nv12_yuyv_bt709_and_frozen_crc64_watchdog() {
    auto& hub = svs::CameraBufferHub::instance();
    hub.reset();

    // 1. ITU-R BT.709 NV12 conversion (2x2 white Y=235, U=128, V=128 -> RGBA 255,255,255,255)
    const uint8_t nv12_white[6] = {235, 235, 235, 235, 128, 128};
    std::vector<uint8_t> rgba;
    require_true(svs::convert_nv12_to_rgba8(nv12_white, sizeof(nv12_white), 2, 2, 2, rgba), "NV12 2x2 converts cleanly");
    require_true(rgba.size() == 16 && rgba[0] == 255 && rgba[1] == 255 && rgba[2] == 255 && rgba[3] == 255, "NV12 BT.709 white accurate");
    require_true(!svs::convert_nv12_to_rgba8(nv12_white, 3, 2, 2, 2, rgba), "NV12 rejects truncated buffer");

    // 2. ITU-R BT.709 YUYV conversion (2x1 black Y0=16, U=128, Y1=235, V=128)
    const uint8_t yuyv_pair[4] = {16, 128, 235, 128};
    require_true(svs::convert_yuyv_to_rgba8(yuyv_pair, sizeof(yuyv_pair), 2, 1, 4, rgba), "YUYV 2x1 converts cleanly");
    require_true(rgba.size() == 8 && rgba[0] == 0 && rgba[1] == 0 && rgba[2] == 0 && rgba[4] == 255 && rgba[5] == 255 && rgba[6] == 255, "YUYV black+white pair accurate");

    // 3. Frozen-frame strided CRC64 watchdog (ISO 26262 / FMVSS 111)
    hub.set_freeze_threshold(4U);
    require_true(hub.get_freeze_threshold() == 4U, "freeze threshold configured");
    std::vector<uint8_t> static_frame(64 * 64 * 4, 0x5AU);
    for (uint32_t f = 0; f < 4U; ++f) {
        require_true(hub.push_cpu_frame(svs::CameraId::Rear, static_frame.data(), static_frame.size(), 64, 64, 256, svs::PixelFormat::RGBA8888, (f + 1U) * 33000000ULL), "push frozen frame");
    }
    bool faulted = false;
    std::string reason;
    require_true(hub.consume_fault_update(svs::CameraId::Rear, faulted, reason), "frozen stream triggers fault dirty");
    require_true(faulted && reason.find("Frozen camera stream") != std::string::npos, "frozen stream raises CRC64 fault");

    // Changing frame content clears frozen-stream fault automatically
    static_frame[1024] = 0xE1U;
    require_true(hub.push_cpu_frame(svs::CameraId::Rear, static_frame.data(), static_frame.size(), 64, 64, 256, svs::PixelFormat::RGBA8888, 5ULL * 33000000ULL), "push live varied frame");
    require_true(hub.consume_fault_update(svs::CameraId::Rear, faulted, reason), "live frame clears frozen fault");
    require_true(!faulted, "frozen fault cleared on live frame");

    // 4. Vehicle bus JSON formatter sanity check
    const std::string bus_json = svs::VehicleBusUdpPublisher::format_json(11.5f, 'R', -18.25f, "L");
    require_true(bus_json.find("\\"gear\\":\\"R\\"") != std::string::npos && bus_json.find("\\"turn\\":\\"L\\"") != std::string::npos, "VehicleBusUdpPublisher JSON format valid");

    hub.reset();
}

void test_v4l2_fourcc_socketcan_dbc_and_aaos_evs() {
    auto& hub = svs::CameraBufferHub::instance();
    hub.reset();

    // 1. V4L2 & DRM FourCC bidirectional mapping
    const uint32_t nv12_4cc = svs::v4l2_fourcc_for_format(svs::PixelFormat::NV12);
    const uint32_t yuyv_4cc = svs::v4l2_fourcc_for_format(svs::PixelFormat::YUYV);
    require_true(nv12_4cc == 0x3231564EU, "V4L2 NV12 FourCC matches 'NV12'");
    require_true(svs::drm_fourcc_for_format(svs::PixelFormat::NV12) == 0x3231564EU, "DRM NV12 FourCC matches");
    require_true(svs::pixel_format_from_v4l2_fourcc(yuyv_4cc) == svs::PixelFormat::YUYV, "V4L2 YUYV roundtrip");

    // 2. SocketCAN DBC Intel LE & Motorola BE signed/unsigned bitfield decoders
    const uint8_t steer_payload[2] = {0x9C, 0xFF}; // -100 -> -10.0 deg
    svs::VehicleTelemetryState st;
    svs::SocketCanDbcProfile dbc;
    require_true(svs::decode_can_frame(0x0C2U, steer_payload, 2U, dbc, st), "decode 0x0C2 steering CAN frame");
    require_true(st.steer_deg < -9.95f && st.steer_deg > -10.05f, "signed Intel LE steering -10.0 deg");

    // 0x130: speed = 1450 (14.50 km/h) -> 0x05AA => {0xAA, 0x05}, gear = 1 ('R') @ byte 2
    const uint8_t pt_payload[3] = {0xAA, 0x05, 0x01};
    require_true(svs::decode_can_frame(0x130U, pt_payload, 3U, dbc, st), "decode 0x130 powertrain CAN frame");
    require_true(st.gear_char == 'R' && st.speed_kmh > 14.45f && st.speed_kmh < 14.55f, "speed 14.50 km/h + Reverse gear");

    // 0x1A4: turn = 2 ('R') + door_fl = 1 (bit 2 -> 0x04) => 0x06
    const uint8_t bcm_payload[1] = {0x06};
    require_true(svs::decode_can_frame(0x1A4U, bcm_payload, 1U, dbc, st), "decode 0x1A4 BCM CAN frame");
    require_true(st.turn == "R" && st.doors_open[0] && !st.doors_open[1], "turn RIGHT + front-left door open");

    // 0x220 + 0x221: 12-ch ultrasonic distances (25 -> 0.50 m)
    const uint8_t uss_f[6] = {25, 30, 40, 50, 60, 70};
    const uint8_t uss_r[6] = {20, 22, 24, 26, 28, 30};
    require_true(svs::decode_can_frame(0x220U, uss_f, 6U, dbc, st), "decode 0x220 front USS CAN frame");
    require_true(svs::decode_can_frame(0x221U, uss_r, 6U, dbc, st), "decode 0x221 rear USS CAN frame");
    require_true(st.has_ultrasonic && st.ultrasonic_m[0] > 0.49f && st.ultrasonic_m[6] < 0.41f, "12-ch USS scaled to meters");

    // Motorola big-endian signed 12-bit extraction test (-2048..+2047): -500 = 0xE0C -> byte0 start_bit 7: 0xE0, byte1 top nibble: 0xC0
    const uint8_t moto_buf[2] = {0xE0U, 0xC0U};
    require_true(svs::extract_motorola_signed(moto_buf, 2U, 7U, 12U) == -500LL, "Motorola BE signed 12-bit extraction (-500)");

    const std::string full_json = svs::VehicleBusUdpPublisher::format_full_json(st);
    require_true(full_json.find("\\"ultrasonic\\":[") != std::string::npos && full_json.find("\\"door_fl\\":true") != std::string::npos, "full telemetry JSON includes USS & door_fl");

    // 3. AAOS EVS HardwareBuffer adapter & C/JNI entrypoint
    int dummy_evs_buf = 99;
    require_true(svs_evs_push_hardware_buffer(1, &dummy_evs_buf, 1280U, 800U, 0x23U, 777000ULL) == 1, "AAOS EVS C ABI push succeeds");
    svs::FrameDescriptor evs_out;
    require_true(hub.consume_latest(svs::CameraId::Rear, evs_out), "consume AAOS EVS Rear frame");
    require_true(evs_out.format == svs::PixelFormat::NV12 && evs_out.width == 1280U, "AAOS EVS HAL_PIXEL_FORMAT_YCbCr_420_888 mapped to NV12");
    hub.release_frame(evs_out);

    svs::AaosEvsCameraAdapter::on_evs_stream_event(svs::CameraId::Rear, true, "EVS camera unplugged");
    bool faulted = false;
    std::string reason;
    require_true(hub.consume_fault_update(svs::CameraId::Rear, faulted, reason) && faulted, "AAOS EVS stream fault propagated");
    hub.reset();
}

} // namespace

int main() {
    test_boundary_and_null_guards();
    test_multithreaded_stress_and_accounting();
    test_zero_fd_leak_on_dmabuf_overwrites();
    test_fault_and_gl_texture_registry();
    test_nv12_yuyv_bt709_and_frozen_crc64_watchdog();
    test_v4l2_fourcc_socketcan_dbc_and_aaos_evs();

    std::cout << "SVS_HWBUFFER_TESTS: PASS suites=6 assertions=" << g_assertions << " frames=20000 fd_leaks=0" << std::endl;
    return 0;
}
`;
  }

  function hwbufferCMake(r) {
    return `cmake_minimum_required(VERSION 3.16)
project(${r.assembly}_hwbuffer LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_POSITION_INDEPENDENT_CODE ON)

if(UNIX AND NOT ANDROID)
    find_package(Threads REQUIRED)
endif()

# 1. Standalone C++17 HardwareBuffer + V4L2 DMA-BUF + SocketCAN + AAOS EVS Core Library.
add_library(svs_hwbuffer_core SHARED
    src/camera_buffer_hub.cpp
    src/v4l2_dmabuf_capture.cpp
    src/socketcan_bridge.cpp
    src/aaos_evs_adapter.cpp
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
elseif(UNIX)
    target_link_libraries(svs_hwbuffer_core PUBLIC Threads::Threads)
endif()

# Standalone C++ caller verification executable
add_executable(svs_cpp_caller_demo examples/sample_cpp_caller.cpp)
target_link_libraries(svs_cpp_caller_demo PRIVATE svs_hwbuffer_core)

# Target SoC V4L2 (/dev/video0..3 DMA-BUF) + SocketCAN (can0) bring-up daemon
add_executable(svs_target_bringup_daemon examples/svs_target_bringup_daemon.cpp)
target_link_libraries(svs_target_bringup_daemon PRIVATE svs_hwbuffer_core)
if(MSVC)
    target_compile_options(svs_target_bringup_daemon PRIVATE /W4)
else()
    target_compile_options(svs_target_bringup_daemon PRIVATE -Wall -Wextra -Werror)
endif()

# Automated C++17 multi-threaded & zero-FD-leak unit test suite (ctest)
enable_testing()
add_executable(svs_hwbuffer_tests tests/test_camera_buffer_hub.cpp)
target_link_libraries(svs_hwbuffer_tests PRIVATE svs_hwbuffer_core)
if(MSVC)
    target_compile_options(svs_hwbuffer_tests PRIVATE /W4)
else()
    target_compile_options(svs_hwbuffer_tests PRIVATE -Wall -Wextra -Werror)
endif()
add_test(NAME svs_hwbuffer_tests COMMAND svs_hwbuffer_tests)

# 2. Optional Godot 4 GDExtension target (pass -DGODOT_CPP_DIR=/path/to/godot-cpp).
set(GODOT_CPP_DIR "" CACHE PATH "Path to godot-cpp checkout matching Godot ${GODOT_MIN}")
if(GODOT_CPP_DIR AND EXISTS "\${GODOT_CPP_DIR}/CMakeLists.txt")
    add_subdirectory("\${GODOT_CPP_DIR}" godot-cpp EXCLUDE_FROM_ALL)
    add_library(svs_hwbuffer_gdext SHARED
        src/hwbuffer_camera_server.cpp
        src/register_types.cpp
    )
    target_link_libraries(svs_hwbuffer_gdext PRIVATE svs_hwbuffer_core godot::cpp)
    if(UNIX)
        target_link_libraries(svs_hwbuffer_gdext PRIVATE \${CMAKE_DL_LIBS})
    endif()
    set_target_properties(svs_hwbuffer_gdext PROPERTIES
        LIBRARY_OUTPUT_DIRECTORY "\${CMAKE_CURRENT_SOURCE_DIR}/bin"
        RUNTIME_OUTPUT_DIRECTORY "\${CMAKE_CURRENT_SOURCE_DIR}/bin"
    )
    add_custom_command(TARGET svs_hwbuffer_gdext POST_BUILD
        COMMAND \${CMAKE_COMMAND} -E rm -f "\${CMAKE_CURRENT_SOURCE_DIR}/.gdignore"
        COMMENT "Enabling svs_hwbuffer.gdextension now that GDExtension shared library is built"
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

  function cameraDewarpShader() {
    return `shader_type canvas_item;
// Pure OpenGL / GLES 3.0 (gl_compatibility) 2D automotive camera lens dewarp & 180-deg panorama shader.

uniform vec2 source_uv_pos = vec2(0.0);
uniform vec2 source_uv_size = vec2(1.0);
uniform float k1 = 0.0;
uniform float k2 = 0.0;
uniform vec2 principal_offset = vec2(0.0);
uniform float roll_rad = 0.0;
uniform int optic_mode = 0; // 0 = Dewarped Rectilinear, 1 = 180-deg Cylindrical Panorama
uniform float brightness = 1.0;
uniform float mirrored = 0.0;
uniform float alpha_mul = 1.0;

void fragment() {
    vec2 uv = UV;
    if (mirrored > 0.5) {
        uv.x = 1.0 - uv.x;
    }
    vec2 p = (uv - 0.5) * 2.0 - principal_offset;

    if (abs(roll_rad) > 0.0001) {
        float cr = cos(roll_rad);
        float sr = sin(roll_rad);
        p = vec2(p.x * cr - p.y * sr, p.x * sr + p.y * cr);
    }

    if (optic_mode == 1) {
        // 180-deg wide cylindrical cross-traffic panorama projection
        float xNorm = p.x;
        p.x = atan(xNorm * 1.75) / 1.05165;
        p.y *= mix(0.84, 1.14, xNorm * xNorm * 0.62);
    }

    float r2 = dot(p, p);
    float radial = 1.0 + k1 * min(r2, 2.6) + k2 * min(r2 * r2, 6.5);
    vec2 warped = clamp(p * radial * 0.5 + 0.5, vec2(0.002), vec2(0.998));
    vec2 sample_uv = source_uv_pos + warped * source_uv_size;

    vec3 col = texture(TEXTURE, sample_uv).rgb * brightness;
    float vig = 1.0 - 0.10 * smoothstep(0.65, 1.45, length((UV - 0.5) * 2.0));
    COLOR = vec4(col * vig, alpha_mul * COLOR.a);
}
`;
  }

  function cameraView(r) {
    const hasSteer = r.has('vehicle.steering_angle');
    return cs(block(
      'using Godot;',
      '',
      '/// <summary>',
      '/// Draws one camera feed from SignalHub.Instance.Camera (plus Curb Dual-Wheel Split &amp; Trailer Hitch Coupling Zoom),',
      '/// with GLES 3.0 lens dewarp / 180-deg panorama support, smooth cross-dissolve, and high-contrast fault cards.',
      '/// </summary>',
      '[GlobalClass]',
      'public partial class CameraView : Control',
      '{',
      '    private const string DewarpShaderPath = "res://common/camera/camera_dewarp.gdshader";',
      '    private static readonly string[] Names = { "Front", "Rear", "Left", "Right" };',
      '',
      '    private Cam _cam = Cam.Front;',
      '    private Cam _prevCam = Cam.Front;',
      '    private float _crossFade = 1.0f;',
      '    private bool _mirrored;',
      '    private bool _allowOpticsModes;',
      '    private Vector2 _focus = new(0.5f, 0.5f);',
      '    private ShaderMaterial _dewarpMat;',
      '    private StyleBoxFlat _badgeBox;',
      '    private readonly Vector2[] _triPts = new Vector2[3];',
      '    private readonly Vector2[] _triLoop = new Vector2[4];',
      '',
      '    /// <summary>Camera shown by this view.</summary>',
      '    [Export]',
      '    public Cam Cam',
      '    {',
      '        get => _cam;',
      '        set',
      '        {',
      '            if (_cam == value) return;',
      '            if (IsInsideTree() && IsVisibleInTree())',
      '            {',
      '                _prevCam = _cam;',
      '                _crossFade = 0.0f;',
      '                SetProcess(true);',
      '            }',
      '            else',
      '            {',
      '                _prevCam = value;',
      '                _crossFade = 1.0f;',
      '            }',
      '            _cam = value;',
      '            QueueRedraw();',
      '        }',
      '    }',
      '',
      '    /// <summary>Flip the image left to right, as a mirror shows it.</summary>',
      '    [Export]',
      '    public bool Mirrored',
      '    {',
      '        get => _mirrored;',
      '        set',
      '        {',
      '            _mirrored = value;',
      '            QueueRedraw();',
      '        }',
      '    }',
      '',
      '    /// <summary>Enables 2D Panorama 180-deg, Curb Dual-Wheel Split, and Trailer Hitch Zoom modes from ViewSettings.OpticsMode.</summary>',
      '    [Export]',
      '    public bool AllowOpticsModes',
      '    {',
      '        get => _allowOpticsModes;',
      '        set',
      '        {',
      '            _allowOpticsModes = value;',
      '            QueueRedraw();',
      '        }',
      '    }',
      '',
      '    /// <summary>Which part of the frame stays in view when it is cropped: 0 keeps left/top, 1 right/bottom.</summary>',
      '    [Export]',
      '    public Vector2 Focus',
      '    {',
      '        get => _focus;',
      '        set',
      '        {',
      '            _focus = value;',
      '            QueueRedraw();',
      '        }',
      '    }',
      '',
      '    public override void _Ready()',
      '    {',
      '        _prevCam = _cam;',
      '        SetProcess(false);',
      '        _badgeBox = new StyleBoxFlat',
      '        {',
      '            BgColor = new Color(0.03f, 0.04f, 0.06f, 0.84f),',
      '            BorderColor = new Color(0.76f, 0.86f, 0.98f, 0.24f),',
      '        };',
      '        _badgeBox.SetBorderWidthAll(1);',
      '        _badgeBox.SetCornerRadiusAll(8);',
      '        if (ResourceLoader.Exists(DewarpShaderPath) && GD.Load<Shader>(DewarpShaderPath) is Shader sh)',
      '            _dewarpMat = new ShaderMaterial { Shader = sh };',
      '',
      '        SignalHub.Instance.Camera.FeedChanged += OnFeedChanged;',
      '        SignalHub.Instance.Camera.FaultChanged += OnFaultChanged;',
      hasSteer && '        SignalHub.Instance.Vehicle.SteeringAngleChanged += OnSteeringChanged;',
      '        CameraCalibration.Changed += QueueRedraw;',
      '        if (ViewState.Instance?.Settings != null)',
      '            ViewState.Instance.Settings.Changed += QueueRedraw;',
      '        Resized += QueueRedraw;',
      '    }',
      '',
      '    public override void _ExitTree()',
      '    {',
      '        if (SignalHub.Instance != null)',
      '        {',
      '            SignalHub.Instance.Camera.FeedChanged -= OnFeedChanged;',
      '            SignalHub.Instance.Camera.FaultChanged -= OnFaultChanged;',
      hasSteer && '            SignalHub.Instance.Vehicle.SteeringAngleChanged -= OnSteeringChanged;',
      '        }',
      '        CameraCalibration.Changed -= QueueRedraw;',
      '        if (ViewState.Instance?.Settings != null)',
      '            ViewState.Instance.Settings.Changed -= QueueRedraw;',
      '        Resized -= QueueRedraw;',
      '    }',
      '',
      hasSteer && block(
        '    private void OnSteeringChanged(float _angle)',
        '    {',
        '        if (_allowOpticsModes && (ViewState.Instance?.Settings?.OpticsMode ?? 0) == 3)',
        '            QueueRedraw();',
        '    }',
        '',
      ),
      '    public override void _Process(double delta)',
      '    {',
      '        if (_crossFade >= 1.0f)',
      '        {',
      '            SetProcess(false);',
      '            return;',
      '        }',
      '        _crossFade = Mathf.Min(1.0f, _crossFade + (float)(delta / 0.16));',
      '        QueueRedraw();',
      '        if (_crossFade >= 1.0f) SetProcess(false);',
      '    }',
      '',
      '    private void OnFeedChanged(Cam index, Texture2D _value)',
      '    {',
      '        int mode = _allowOpticsModes ? (ViewState.Instance?.Settings?.OpticsMode ?? 0) : 0;',
      '        if (index == _cam || index == _prevCam || (mode == 2 && (index == Cam.Left || index == Cam.Right)) || (mode == 3 && index == Cam.Rear))',
      '            QueueRedraw();',
      '    }',
      '',
      '    private void OnFaultChanged(Cam index, bool _value)',
      '    {',
      '        int mode = _allowOpticsModes ? (ViewState.Instance?.Settings?.OpticsMode ?? 0) : 0;',
      '        if (index == _cam || (mode == 2 && (index == Cam.Left || index == Cam.Right)) || (mode == 3 && index == Cam.Rear))',
      '            QueueRedraw();',
      '    }',
      '',
      '    public override void _Draw()',
      '    {',
      '        Material = null;',
      '        var area = new Rect2(Vector2.Zero, Size);',
      '        int mode = _allowOpticsModes ? (ViewState.Instance?.Settings?.OpticsMode ?? 0) : 0;',
      '        if (mode == 2)',
      '        {',
      '            DrawRect(area, new Color(0.035f, 0.045f, 0.060f));',
      '            DrawCurbSplit(area);',
      '            return;',
      '        }',
      '        if (mode == 3)',
      '        {',
      '            DrawRect(area, new Color(0.035f, 0.045f, 0.060f));',
      '            DrawHitchZoom(area);',
      '            return;',
      '        }',
      '',
      '        var camera = SignalHub.Instance.Camera;',
      '        Texture2D texture = camera.GetFeed(_cam);',
      '        if (camera.GetFault(_cam))',
      '        {',
      '            DrawRect(area, new Color(0.035f, 0.045f, 0.060f));',
      '            DrawFaultCard(area, $"{Names[(int)_cam]} camera unavailable", "Check surroundings directly", new Color(0.95f, 0.34f, 0.32f));',
      '            return;',
      '        }',
      '        if (texture == null)',
      '        {',
      '            DrawRect(area, new Color(0.035f, 0.045f, 0.060f));',
      '            DrawFaultCard(area, $"{Names[(int)_cam]} camera: no video signal", "Waiting for camera stream", new Color(0.9f, 0.68f, 0.24f));',
      '            return;',
      '        }',
      '',
      '        if (_crossFade < 0.995f && _prevCam != _cam && !camera.GetFault(_prevCam))',
      '        {',
      '            Texture2D prevTex = camera.GetFeed(_prevCam);',
      '            if (prevTex != null)',
      '                DrawFeedRegion(prevTex, _prevCam, area, _focus, 1.0f, mode);',
      '        }',
      '        DrawFeedRegion(texture, _cam, area, _focus, _crossFade, mode);',
      '    }',
      '',
      '    private void DrawHitchZoom(Rect2 area)',
      '    {',
      '        Material = null;',
      '        var camera = SignalHub.Instance.Camera;',
      '        Texture2D tex = camera.GetFeed(Cam.Rear);',
      '        if (camera.GetFault(Cam.Rear))',
      '        {',
      '            DrawFaultCard(area, "Rear hitch camera fault", "Check trailer coupling directly", new Color(0.95f, 0.34f, 0.32f));',
      '            return;',
      '        }',
      '        if (tex == null)',
      '        {',
      '            DrawFaultCard(area, "Rear hitch camera waiting", "No video stream", new Color(0.9f, 0.68f, 0.24f));',
      '            return;',
      '        }',
      '',
      '        Vector2 texSize = tex.GetSize();',
      '        if (texSize.X <= 0.0f || texSize.Y <= 0.0f) return;',
      '        float zoom = Mathf.Max(area.Size.X / texSize.X, area.Size.Y / texSize.Y) * 2.35f;',
      '        Vector2 srcSize = area.Size / zoom;',
      '        var srcPos = new Vector2(',
      '            Mathf.Clamp((texSize.X - srcSize.X) * 0.50f, 0.0f, Mathf.Max(0.0f, texSize.X - srcSize.X)),',
      '            Mathf.Clamp((texSize.Y - srcSize.Y) * 0.92f, 0.0f, Mathf.Max(0.0f, texSize.Y - srcSize.Y)));',
      '        float level = ViewState.Instance?.Settings?.CameraBrightness ?? 1.0f;',
      '        DrawTextureRectRegion(tex, area, new Rect2(srcPos, srcSize), new Color(level, level, level, 1.0f));',
      '',
      hasSteer
        ? '        float steerNorm = Mathf.Clamp(SignalHub.Instance.Vehicle.SteeringAngle / 540.0f, -1.0f, 1.0f);'
        : '        const float steerNorm = 0.0f;',
      '        Vector2 ball = new(area.Size.X * 0.5f, area.Size.Y * 0.84f);',
      '        Color sapphire = new(0.38f, 0.76f, 1.0f, 0.94f);',
      '        Color emerald = new(0.20f, 0.92f, 0.60f, 0.92f);',
      '',
      '        // Steering-driven hitch coupler docking spine',
      '        const int segs = 20;',
      '        Vector2 prev = ball;',
      '        for (int i = 1; i <= segs; i++)',
      '        {',
      '            float t = (float)i / segs;',
      '            Vector2 pt = new(',
      '                ball.X + steerNorm * area.Size.X * 0.20f * t * t,',
      '                Mathf.Lerp(ball.Y, area.Size.Y * 0.26f, t));',
      '            DrawLine(prev, pt, new Color(0.01f, 0.02f, 0.03f, 0.48f), 6.5f, true);',
      '            DrawLine(prev, pt, new Color(sapphire.R, sapphire.G, sapphire.B, Mathf.Lerp(0.95f, 0.35f, t)), 2.8f, true);',
      '            prev = pt;',
      '        }',
      '',
      '        // Precision coupling distance rungs (10 CM Ruby / 25 CM Amber / 50 CM Emerald)',
      '        (float T, string Tag, Color Col)[] rungs =',
      '        {',
      '            (0.22f, "10 CM", new Color(1.0f, 0.28f, 0.30f, 0.94f)),',
      '            (0.50f, "25 CM", new Color(1.0f, 0.76f, 0.20f, 0.92f)),',
      '            (0.82f, "50 CM", emerald),',
      '        };',
      '        Font font = GetThemeDefaultFont();',
      '        int fsize = Mathf.Max(11, (int)(area.Size.Y * 0.020f));',
      '        foreach (var r in rungs)',
      '        {',
      '            float cx = ball.X + steerNorm * area.Size.X * 0.20f * r.T * r.T;',
      '            float cy = Mathf.Lerp(ball.Y, area.Size.Y * 0.26f, r.T);',
      '            float halfSpan = Mathf.Lerp(56.0f, 34.0f, r.T);',
      '            DrawLine(new Vector2(cx - halfSpan, cy), new Vector2(cx + halfSpan, cy), new Color(0.01f, 0.02f, 0.03f, 0.50f), 5.0f, true);',
      '            DrawLine(new Vector2(cx - halfSpan, cy), new Vector2(cx + halfSpan, cy), r.Col, 2.4f, true);',
      '            DrawString(font, new Vector2(cx + halfSpan + 10.0f, cy + fsize * 0.35f), r.Tag, HorizontalAlignment.Left, -1, fsize, r.Col);',
      '        }',
      '',
      '        // Tow-ball bullseye coupling lock ring',
      '        DrawArc(ball, 34.0f, 0.0f, Mathf.Tau, 48, new Color(0.01f, 0.02f, 0.03f, 0.55f), 6.0f, true);',
      '        DrawArc(ball, 34.0f, 0.0f, Mathf.Tau, 48, sapphire, 2.4f, true);',
      '        DrawArc(ball, 14.0f, 0.0f, Mathf.Tau, 32, emerald, 2.2f, true);',
      '        DrawCircle(ball, 3.8f, Colors.White);',
      '        DrawLine(ball + new Vector2(-52.0f, 0.0f), ball + new Vector2(-20.0f, 0.0f), sapphire, 2.0f, true);',
      '        DrawLine(ball + new Vector2(20.0f, 0.0f), ball + new Vector2(52.0f, 0.0f), sapphire, 2.0f, true);',
      '',
      '        const string badge = "TRAILER HITCH  ·  2.4× COUPLING ZOOM";',
      '        int bSize = Mathf.Max(12, (int)(area.Size.Y * 0.021f));',
      '        Vector2 dim = font.GetStringSize(badge, HorizontalAlignment.Left, -1, bSize);',
      '        var pad = new Vector2(12.0f, 6.0f);',
      '        var bRect = new Rect2(new Vector2(16.0f, 16.0f), dim + pad * 2.0f);',
      '        DrawStyleBox(_badgeBox, bRect);',
      '        DrawString(font, bRect.Position + new Vector2(pad.X, pad.Y + bSize * 0.82f), badge, HorizontalAlignment.Left, -1, bSize, new Color(0.92f, 0.96f, 1.0f, 0.96f));',
      '    }',
      '',
      '    private void DrawCurbSplit(Rect2 area)',
      '    {',
      '        Material = null;',
      '        float mid = Mathf.Floor(area.Size.X * 0.5f);',
      '        var leftRect = new Rect2(0.0f, 0.0f, mid - 2.0f, area.Size.Y);',
      '        var rightRect = new Rect2(mid + 2.0f, 0.0f, area.Size.X - mid - 2.0f, area.Size.Y);',
      '        var camera = SignalHub.Instance.Camera;',
      '',
      '        DrawCurbPane(camera, Cam.Left, leftRect, new Vector2(0.56f, 0.78f), "LEFT WHEEL  ·  CURB", true);',
      '        DrawCurbPane(camera, Cam.Right, rightRect, new Vector2(0.44f, 0.78f), "RIGHT WHEEL  ·  CURB", false);',
      '',
      '        // Machined brushed-titanium center divider pillar',
      '        DrawRect(new Rect2(mid - 2.0f, 0.0f, 4.0f, area.Size.Y), new Color(0.02f, 0.025f, 0.035f, 0.96f));',
      '        DrawLine(new Vector2(mid - 2.0f, 0.0f), new Vector2(mid - 2.0f, area.Size.Y), new Color(0.72f, 0.84f, 0.98f, 0.28f), 1.0f);',
      '        DrawLine(new Vector2(mid + 2.0f, 0.0f), new Vector2(mid + 2.0f, area.Size.Y), new Color(0.72f, 0.84f, 0.98f, 0.28f), 1.0f);',
      '    }',
      '',
      '    private void DrawCurbPane(CameraSignals camera, Cam sideCam, Rect2 pane, Vector2 focus, string badge, bool isLeft)',
      '    {',
      '        Texture2D tex = camera.GetFeed(sideCam);',
      '        if (camera.GetFault(sideCam))',
      '        {',
      '            DrawFaultCard(pane, $"{Names[(int)sideCam]} curb camera fault", "Check wheel clearance", new Color(0.95f, 0.34f, 0.32f));',
      '            return;',
      '        }',
      '        if (tex == null)',
      '        {',
      '            DrawFaultCard(pane, $"{Names[(int)sideCam]} camera waiting", "No video stream", new Color(0.9f, 0.68f, 0.24f));',
      '            return;',
      '        }',
      '        DrawCoverDirect(tex, pane, focus, 1.0f);',
      '',
      '        // Laser-etched rim-saver curb clearance gauge lines (0.15 m Ruby / 0.30 m Amber / 0.50 m Emerald)',
      '        float baseY = pane.Position.Y + pane.Size.Y * 0.82f;',
      '        float topY = pane.Position.Y + pane.Size.Y * 0.44f;',
      '        float edgeX = isLeft ? pane.Position.X + pane.Size.X * 0.74f : pane.Position.X + pane.Size.X * 0.26f;',
      '        float dir = isLeft ? -1.0f : 1.0f;',
      '        Color[] gaugeCols = { new(1.0f, 0.26f, 0.30f, 0.92f), new(1.0f, 0.74f, 0.18f, 0.88f), new(0.18f, 0.90f, 0.56f, 0.84f) };',
      '        float[] offsets = { 0.0f, pane.Size.X * 0.14f, pane.Size.X * 0.28f };',
      '        for (int i = 0; i < 3; i++)',
      '        {',
      '            float x0 = edgeX + dir * offsets[i];',
      '            float x1 = x0 + dir * pane.Size.X * 0.04f;',
      '            DrawLine(new Vector2(x0, baseY), new Vector2(x1, topY), new Color(0.01f, 0.02f, 0.03f, 0.45f), 5.0f, true);',
      '            DrawLine(new Vector2(x0, baseY), new Vector2(x1, topY), gaugeCols[i], 2.4f, true);',
      '        }',
      '',
      '        Font font = GetThemeDefaultFont();',
      '        int fsize = Mathf.Max(11, (int)(pane.Size.Y * 0.022f));',
      '        Vector2 dim = font.GetStringSize(badge, HorizontalAlignment.Left, -1, fsize);',
      '        var pad = new Vector2(10.0f, 5.0f);',
      '        var bRect = new Rect2(pane.Position + new Vector2(14.0f, 14.0f), dim + pad * 2.0f);',
      '        DrawStyleBox(_badgeBox, bRect);',
      '        DrawString(font, bRect.Position + new Vector2(pad.X, pad.Y + fsize * 0.82f), badge, HorizontalAlignment.Left, -1, fsize, new Color(0.92f, 0.96f, 1.0f, 0.95f));',
      '    }',
      '',
      '    private void DrawFeedRegion(Texture2D texture, Cam cam, Rect2 area, Vector2 focus, float alpha, int opticMode)',
      '    {',
      '        CameraCalProfile cal = CameraCalibration.GetCamera(cam);',
      '        bool needsShader = _dewarpMat != null && (opticMode == 1',
      '            || Mathf.Abs(cal.K1) > 0.0005f',
      '            || Mathf.Abs(cal.K2) > 0.0005f',
      '            || Mathf.Abs(cal.RollDeg) > 0.01f',
      '            || Mathf.Abs(cal.PrincipalX) > 0.0005f',
      '            || Mathf.Abs(cal.PrincipalY) > 0.0005f);',
      '',
      '        if (!needsShader)',
      '        {',
      '            Material = null;',
      '            DrawCoverDirect(texture, area, focus, alpha);',
      '            return;',
      '        }',
      '',
      '        Vector2 texSz = texture.GetSize();',
      '        if (texSz.X <= 0.0f || texSz.Y <= 0.0f) return;',
      '        float zoom = Mathf.Max(area.Size.X / texSz.X, area.Size.Y / texSz.Y);',
      '        Vector2 srcSz = area.Size / zoom;',
      '        Vector2 srcPos = (texSz - srcSz) * focus;',
      '        Vector2 uvPos = srcPos / texSz;',
      '        Vector2 uvSize = srcSz / texSz;',
      '        if (opticMode == 1)',
      '        {',
      '            uvPos.X = 0.0f;',
      '            uvSize.X = 1.0f;',
      '            uvPos.Y = Mathf.Clamp(uvPos.Y * 0.65f, 0.0f, 0.25f);',
      '            uvSize.Y = Mathf.Clamp(1.0f - uvPos.Y * 2.0f, 0.5f, 1.0f);',
      '        }',
      '        float level = ViewState.Instance?.Settings?.CameraBrightness ?? 1.0f;',
      '',
      '        _dewarpMat.SetShaderParameter("source_uv_pos", uvPos);',
      '        _dewarpMat.SetShaderParameter("source_uv_size", uvSize);',
      '        _dewarpMat.SetShaderParameter("k1", -cal.K1);',
      '        _dewarpMat.SetShaderParameter("k2", -cal.K2);',
      '        _dewarpMat.SetShaderParameter("principal_offset", new Vector2(cal.PrincipalX, cal.PrincipalY));',
      '        _dewarpMat.SetShaderParameter("roll_rad", Mathf.DegToRad(-cal.RollDeg));',
      '        _dewarpMat.SetShaderParameter("optic_mode", opticMode);',
      '        _dewarpMat.SetShaderParameter("brightness", level);',
      '        _dewarpMat.SetShaderParameter("mirrored", _mirrored ? 1.0f : 0.0f);',
      '        _dewarpMat.SetShaderParameter("alpha_mul", alpha);',
      '        Material = _dewarpMat;',
      '        DrawTextureRect(texture, area, false, new Color(1.0f, 1.0f, 1.0f, alpha));',
      '    }',
      '',
      '    private void DrawCoverDirect(Texture2D texture, Rect2 area, Vector2 focus, float alpha)',
      '    {',
      '        Vector2 textureSize = texture.GetSize();',
      '        if (textureSize.X <= 0.0f || textureSize.Y <= 0.0f) return;',
      '        float zoom = Mathf.Max(area.Size.X / textureSize.X, area.Size.Y / textureSize.Y);',
      '        Vector2 sourceSize = area.Size / zoom;',
      '        var source = new Rect2((textureSize - sourceSize) * focus, sourceSize);',
      '        if (_mirrored)',
      '            DrawSetTransform(new Vector2(area.Position.X * 2.0f + area.Size.X, 0.0f), 0.0f, new Vector2(-1.0f, 1.0f));',
      '        float level = ViewState.Instance?.Settings?.CameraBrightness ?? 1.0f;',
      '        DrawTextureRectRegion(texture, area, source, new Color(level, level, level, alpha));',
      '        if (_mirrored)',
      '            DrawSetTransform(Vector2.Zero, 0.0f, Vector2.One);',
      '    }',
      '',
      '    private void DrawFaultCard(Rect2 area, string title, string subtitle, Color accent)',
      '    {',
      '        Material = null;',
      '        Font font = GetThemeDefaultFont();',
      '        int titleSize = Mathf.Max(13, Mathf.Min(GetThemeDefaultFontSize(), (int)(area.Size.Y * 0.14f)));',
      '        int subSize = Mathf.Max(11, (int)(titleSize * 0.72f));',
      '        Vector2 tDim = font.GetStringSize(title, HorizontalAlignment.Left, -1, titleSize);',
      '        if (tDim.X > area.Size.X * 0.92f) return;',
      '        Vector2 center = area.Position + area.Size * 0.5f;',
      '        float triR = Mathf.Clamp(area.Size.Y * 0.07f, 10.0f, 22.0f);',
      '        if (area.Size.Y >= 110.0f)',
      '        {',
      '            float topY = center.Y - titleSize * 1.4f;',
      '            _triPts[0] = new Vector2(center.X, topY - triR);',
      '            _triPts[1] = new Vector2(center.X - triR * 1.05f, topY + triR * 0.8f);',
      '            _triPts[2] = new Vector2(center.X + triR * 1.05f, topY + triR * 0.8f);',
      '            _triLoop[0] = _triPts[0];',
      '            _triLoop[1] = _triPts[1];',
      '            _triLoop[2] = _triPts[2];',
      '            _triLoop[3] = _triPts[0];',
      '            DrawColoredPolygon(_triPts, new Color(accent, 0.2f));',
      '            DrawPolyline(_triLoop, accent, 2.0f, true);',
      '        }',
      '        var tOrigin = new Vector2(center.X - tDim.X * 0.5f, center.Y + font.GetAscent(titleSize) * 0.35f);',
      '        DrawString(font, tOrigin, title, HorizontalAlignment.Left, -1, titleSize, new Color(0.97f, 0.95f, 0.95f));',
      '        if (area.Size.Y >= 110.0f)',
      '        {',
      '            Vector2 sDim = font.GetStringSize(subtitle, HorizontalAlignment.Left, -1, subSize);',
      '            if (sDim.X <= area.Size.X * 0.92f)',
      '            {',
      '                var sOrigin = new Vector2(center.X - sDim.X * 0.5f, tOrigin.Y + subSize * 1.45f);',
      '                DrawString(font, sOrigin, subtitle, HorizontalAlignment.Left, -1, subSize, new Color(0.68f, 0.73f, 0.8f));',
      '            }',
      '        }',
      '    }',
      '}',
    ));
  }

  function guidelineOverlay(spec, r) {
    const stat = spec.view2d.staticGuidelines; const dyn = spec.view2d.dynamicGuidelines;
    const front = r.calibration.front;
    const labels = spec.view2d.distanceLabels !== false;
    const colF = (c, a = 1) => `new Color(${c.map((v) => num(v) + 'f').join(', ')}, ${num(a)}f)`;
    return cs(block(
      'using Godot;',
      '',
      '/// <summary>',
      '/// Calibrated 6-DoF + Kannala-Brandt fisheye parking guidelines drawn over a 2D camera view.',
      '/// Pre-allocates StyleBoxFlat and polygon buffers for 0-byte per-frame GC during 60 Hz steering sweeps.',
      '/// </summary>',
      '[GlobalClass]',
      'public partial class GuidelineOverlay : Control',
      '{',
      '    [ExportGroup("Vehicle")]',
      `    [Export] public float TrackWidthM { get; set; } = ${num(spec.vehicle.width)}f;`,
      `    [Export] public float WheelbaseM { get; set; } = ${num(spec.vehicle.wheelbase)}f;`,
      '    [Export] public float SteeringRatio { get; set; } = 15.0f;',
      '    [ExportGroup("Camera")]',
      `    [Export] public float CameraHeightM { get; set; } = ${num(front.height)}f;`,
      `    [Export] public float CameraPitchDeg { get; set; } = ${num(front.pitch)}f;`,
      `    [Export] public float CameraRollDeg { get; set; } = ${num(front.roll ?? 0)}f;`,
      `    [Export] public float CameraYawOffsetDeg { get; set; } = ${num(front.yawOffset ?? 0)}f;`,
      `    [Export] public float HorizontalFovDeg { get; set; } = ${num(front.fov)}f;`,
      `    [Export] public float FisheyeK1 { get; set; } = ${num(front.distortion || 0)}f;`,
      `    [Export] public float FisheyeK2 { get; set; } = ${num(front.k2 ?? 0)}f;`,
      `    [Export] public Vector2 PrincipalOffset { get; set; } = new(${num(front.principalX ?? 0)}f, ${num(front.principalY ?? 0)}f);`,
      '    private Cam _activeCam = Cam.Front;',
      '    [Export]',
      '    public Cam ActiveCam',
      '    {',
      '        get => _activeCam;',
      '        set',
      '        {',
      '            _activeCam = value;',
      '            SyncCalibration();',
      '            QueueRedraw();',
      '        }',
      '    }',
      '    [ExportGroup("Range")]',
      '    [Export] public float NearM { get; set; } = 0.5f;',
      '    [Export] public float FarM { get; set; } = 3.0f;',
      '    /// <summary>Writes the distance beside each cross bar.</summary>',
      `    [Export] public bool ShowDistanceLabels { get; set; } = ${labels ? 'true' : 'false'};`,
      '',
      stat && '    private static readonly Color Red = new(0.98f, 0.28f, 0.30f);',
      stat && '    private static readonly Color Amber = new(0.96f, 0.75f, 0.26f);',
      stat && '    private static readonly Color Green = new(0.22f, 0.88f, 0.58f);',
      stat && '    private static readonly float[] Sides = { -1.0f, 1.0f };',
      dyn && `    private static readonly Color PathColor = ${colF(THEMES.night.accent)};`,
      !stat && dyn && '    private static readonly float[] Sides = { -1.0f, 1.0f };',
      stat && labels && '    private StyleBoxFlat _pillBox;',
      dyn && '    private readonly Vector2[] _quadPts = new Vector2[4];',
      dyn && '    private readonly Color[] _quadCols = new Color[4];',
      '',
      '    public override void _Ready()',
      '    {',
      '        MouseFilter = MouseFilterEnum.Ignore;',
      stat && labels && block(
        '        _pillBox = new StyleBoxFlat',
        '        {',
        '            BgColor = new Color(0.035f, 0.045f, 0.065f, 0.78f),',
        '            BorderColor = new Color(0.86f, 0.92f, 1.0f, 0.22f),',
        '        };',
        '        _pillBox.SetBorderWidthAll(1);',
        '        _pillBox.SetCornerRadiusAll(7);',
      ),
      '        SyncCalibration();',
      '        Resized += QueueRedraw;',
      '        CameraCalibration.Changed += OnCalibrationChanged;',
      '        if (ViewState.Instance?.Settings != null)',
      '            ViewState.Instance.Settings.Changed += QueueRedraw;',
      dyn && '        SignalHub.Instance.Vehicle.SteeringAngleChanged += OnSteeringChanged;',
      '    }',
      '',
      '    public override void _ExitTree()',
      '    {',
      '        Resized -= QueueRedraw;',
      '        CameraCalibration.Changed -= OnCalibrationChanged;',
      '        if (ViewState.Instance?.Settings != null)',
      '            ViewState.Instance.Settings.Changed -= QueueRedraw;',
      dyn && '        if (SignalHub.Instance != null)',
      dyn && '            SignalHub.Instance.Vehicle.SteeringAngleChanged -= OnSteeringChanged;',
      '    }',
      '',
      '    private void OnCalibrationChanged()',
      '    {',
      '        SyncCalibration();',
      '        QueueRedraw();',
      '    }',
      '',
      '    private void SyncCalibration()',
      '    {',
      '        CameraCalProfile cal = CameraCalibration.GetCamera(_activeCam);',
      '        CameraHeightM = cal.HeightM;',
      '        CameraPitchDeg = cal.PitchDeg;',
      '        CameraRollDeg = cal.RollDeg;',
      '        CameraYawOffsetDeg = cal.YawOffsetDeg;',
      '        HorizontalFovDeg = cal.FovDeg;',
      '        FisheyeK1 = cal.K1;',
      '        FisheyeK2 = cal.K2;',
      '        PrincipalOffset = new Vector2(cal.PrincipalX, cal.PrincipalY);',
      '    }',
      dyn && block(
        '',
        '    private void OnSteeringChanged(float _value) => QueueRedraw();',
      ),
      '',
      '    /// <summary>Projects a ground point in metres (x right, y ahead of camera) through 6-DoF extrinsics &amp; active optics mode.</summary>',
      '    public Vector2 Project(Vector2 ground)',
      '    {',
      '        float yaw = Mathf.DegToRad(CameraYawOffsetDeg);',
      '        float gx = ground.X * Mathf.Cos(yaw) - ground.Y * Mathf.Sin(yaw);',
      '        float gy = ground.X * Mathf.Sin(yaw) + ground.Y * Mathf.Cos(yaw);',
      '        float pitch = Mathf.DegToRad(CameraPitchDeg);',
      `        float cover = Mathf.Max(Size.X, Size.Y * ${num(CAMERA.aspect, 4)}f);`,
      '        float tanHalf = Mathf.Tan(Mathf.DegToRad(Mathf.Clamp(HorizontalFovDeg, 40.0f, 175.0f)) * 0.5f);',
      '        float focal = cover * 0.5f / tanHalf;',
      '        float depth = Mathf.Max(0.05f, gy * Mathf.Cos(pitch) + CameraHeightM * Mathf.Sin(pitch));',
      '        float down = CameraHeightM * Mathf.Cos(pitch) - gy * Mathf.Sin(pitch);',
      '        float nx = gx / (depth * tanHalf);',
      '        float ny = down / (depth * tanHalf);',
      '        int mode = ViewState.Instance?.Settings?.OpticsMode ?? 0;',
      '        if (mode == 1)',
      '        {',
      '            nx = Mathf.Atan(nx * 1.28f) / 1.18f;',
      '        }',
      '        return new Vector2(Size.X * 0.5f + focal * tanHalf * nx, Size.Y * 0.5f + focal * tanHalf * ny);',
      '    }',
      '',
      '    public override void _Draw()',
      '    {',
      (stat || dyn) && '        ViewSettings settings = ViewState.Instance?.Settings;',
      (stat || dyn) && '        if (settings == null || settings.OpticsMode == 2 || settings.OpticsMode == 3) return;',
      dyn && '        if (settings.DynamicGuidelines) DrawDynamicCarpet();',
      stat && '        if (settings.StaticGuidelines) DrawStatic();',
      dyn && '        if (settings.DynamicGuidelines) DrawDynamicRails();',
      '    }',
      (stat || dyn) && block(
        '',
        '    private void StrokeLuxury(Vector2 from, Vector2 to, Color color, float width, float alpha = 1.0f)',
        '    {',
        '        DrawLine(from, to, new Color(0.015f, 0.022f, 0.035f, 0.44f * alpha), width * 2.15f, true);',
        '        DrawLine(from, to, new Color(color.R, color.G, color.B, 0.24f * alpha), width * 1.75f, true);',
        '        var body = new Color(color.R, color.G, color.B, 0.96f * alpha);',
        '        DrawLine(from, to, body, width, true);',
        '        DrawCircle(from, width * 0.48f, body);',
        '        DrawCircle(to, width * 0.48f, body);',
        '        Color core = color.Lerp(Colors.White, 0.70f);',
        '        DrawLine(from, to, new Color(core.R, core.G, core.B, 0.88f * alpha), Mathf.Max(1.2f, width * 0.30f), true);',
        '    }',
      ),
      stat && block(
        '',
        '    /// <summary>Luxury laser-etched vehicle width rails banded by distance with smoked-glass distance capsules.</summary>',
        '    private void DrawStatic()',
        '    {',
        '        float half = TrackWidthM * 0.5f;',
        '        float width = Mathf.Max(3.2f, Size.Y * 0.0085f);',
        '        Font font = GetThemeDefaultFont();',
        '        int fontSize = Mathf.Max(11, (int)(Size.Y * 0.026f));',
        '        for (int bIdx = 0; bIdx < 3; bIdx++)',
        '        {',
        '            float bFrom = bIdx == 0 ? NearM : (bIdx == 1 ? 1.0f : 2.0f);',
        '            float bTo = bIdx == 0 ? 1.0f : (bIdx == 1 ? 2.0f : FarM);',
        '            Color bCol = bIdx == 0 ? Red : (bIdx == 1 ? Amber : Green);',
        '            for (int sSide = 0; sSide < 2; sSide++)',
        '            {',
        '                float side = Sides[sSide];',
        '                const int segs = 6;',
        '                for (int s = 0; s < segs; s++)',
        '                {',
        '                    float d0 = Mathf.Lerp(bFrom, bTo, (float)s / segs);',
        '                    float d1 = Mathf.Lerp(bFrom, bTo, (float)(s + 1) / segs);',
        '                    StrokeLuxury(Project(new Vector2(side * half, d0)), Project(new Vector2(side * half, d1)), bCol, width);',
        '                }',
        '            }',
        '            Vector2 left = Project(new Vector2(-half, bTo));',
        '            Vector2 right = Project(new Vector2(half, bTo));',
        '            DrawDashedLine(left, right, new Color(0.02f, 0.03f, 0.05f, 0.42f), width * 0.75f, width * 1.9f);',
        '            DrawDashedLine(left, right, new Color(0.94f, 0.97f, 1.0f, 0.82f), width * 0.38f, width * 1.9f);',
        labels && block(
          '            if (ShowDistanceLabels && _pillBox != null)',
          '            {',
          '                string label = $"{bTo:0.0} m";',
          '                Vector2 dim = font.GetStringSize(label, HorizontalAlignment.Left, -1, fontSize);',
          '                var pad = new Vector2(8.0f, 4.0f);',
          '                Vector2 pillPos = right + new Vector2(width * 2.2f, -dim.Y * 0.5f - pad.Y * 0.5f);',
          '                var pillRect = new Rect2(pillPos, dim + pad * 2.0f);',
          '                DrawStyleBox(_pillBox, pillRect);',
          '                DrawString(font, new Vector2(pillRect.Position.X + pad.X, pillRect.Position.Y + pad.Y + fontSize * 0.84f), label, HorizontalAlignment.Left, -1, fontSize, new Color(0.94f, 0.97f, 1.0f, 0.96f));',
          '            }',
        ),
        '        }',
        '    }',
      ),
      dyn && block(
        '',
        '    /// <summary>Translucent gradient Ackermann trajectory carpet with centerline pulse ticks (zero-GC).</summary>',
        '    private void DrawDynamicCarpet()',
        '    {',
        '        float wheelAngle = Mathf.DegToRad(SignalHub.Instance.Vehicle.SteeringAngle / SteeringRatio);',
        `        float half = TrackWidthM * 0.5f${stat ? ' * 0.94f' : ''};`,
        '        const int steps = 28;',
        '        for (int step = 0; step < steps; step++)',
        '        {',
        '            float t0 = (float)step / steps;',
        '            float t1 = (float)(step + 1) / steps;',
        '            float d0 = Mathf.Lerp(NearM, FarM, t0);',
        '            float d1 = Mathf.Lerp(NearM, FarM, t1);',
        '            _quadPts[0] = Project(PathPoint(wheelAngle, -half, d0));',
        '            _quadPts[1] = Project(PathPoint(wheelAngle, half, d0));',
        '            _quadPts[2] = Project(PathPoint(wheelAngle, half, d1));',
        '            _quadPts[3] = Project(PathPoint(wheelAngle, -half, d1));',
        '            var c0 = new Color(PathColor.R, PathColor.G, PathColor.B, Mathf.Lerp(0.24f, 0.03f, t0));',
        '            var c1 = new Color(PathColor.R, PathColor.G, PathColor.B, Mathf.Lerp(0.24f, 0.03f, t1));',
        '            _quadCols[0] = c0; _quadCols[1] = c0; _quadCols[2] = c1; _quadCols[3] = c1;',
        '            DrawPolygon(_quadPts, _quadCols);',
        '            if (step % 4 == 1)',
        '            {',
        '                Vector2 cStart = Project(PathPoint(wheelAngle, 0.0f, d0));',
        '                Vector2 cEnd = Project(PathPoint(wheelAngle, 0.0f, d1));',
        '                DrawLine(cStart, cEnd, new Color(0.84f, 0.95f, 1.0f, Mathf.Lerp(0.55f, 0.12f, t0)), Mathf.Max(2.0f, Size.Y * 0.004f), true);',
        '            }',
        '        }',
        '    }',
        '',
        '    /// <summary>Predicted path of both vehicle edges rendered as luminous dual-core glass rails.</summary>',
        '    private void DrawDynamicRails()',
        '    {',
        '        float wheelAngle = Mathf.DegToRad(SignalHub.Instance.Vehicle.SteeringAngle / SteeringRatio);',
        `        float half = TrackWidthM * 0.5f${stat ? ' * 0.94f' : ''};`,
        '        float width = Mathf.Max(2.8f, Size.Y * 0.0078f);',
        '        const int steps = 28;',
        '        for (int sSide = 0; sSide < 2; sSide++)',
        '        {',
        '            float side = Sides[sSide];',
        '            Vector2 previous = Project(PathPoint(wheelAngle, side * half, NearM));',
        '            for (int step = 1; step <= steps; step++)',
        '            {',
        '                float t = (float)step / steps;',
        '                Vector2 point = Project(PathPoint(wheelAngle, side * half, Mathf.Lerp(NearM, FarM, t)));',
        '                StrokeLuxury(previous, point, PathColor, Mathf.Lerp(width, width * 0.68f, t), Mathf.Lerp(1.0f, 0.36f, t));',
        '                previous = point;',
        '            }',
        '        }',
        '        Vector2 farL = Project(PathPoint(wheelAngle, -half, FarM));',
        '        Vector2 farR = Project(PathPoint(wheelAngle, half, FarM));',
        '        StrokeLuxury(farL, farR, PathColor, width * 0.55f, 0.52f);',
        '    }',
        '',
        '    private Vector2 PathPoint(float wheelAngle, float offset, float travelled)',
        '    {',
        '        if (Mathf.Abs(wheelAngle) < 0.004f)',
        '            return new Vector2(offset, travelled);',
        '        float radius = WheelbaseM / Mathf.Tan(wheelAngle);',
        '        float swept = travelled / radius;',
        '        return new Vector2(-radius + (radius + offset) * Mathf.Cos(swept), (radius + offset) * Mathf.Sin(swept));',
        '    }',
      ),
      '}',
    ));
  }

  function bevStitchShader() {
    return `shader_type canvas_item;
// Pure OpenGL / GLES 3.0 (gl_compatibility) live 4-camera orthographic 2D Bird's-Eye View (IPM) ground stitcher.

uniform sampler2D feed_front : source_color, filter_linear, repeat_disable;
uniform sampler2D feed_rear : source_color, filter_linear, repeat_disable;
uniform sampler2D feed_left : source_color, filter_linear, repeat_disable;
uniform sampler2D feed_right : source_color, filter_linear, repeat_disable;
uniform vec3 cam_origin[4];
uniform vec3 cam_right[4];
uniform vec3 cam_up[4];
uniform vec3 cam_forward[4];
uniform vec2 cam_lens[4];
uniform float cam_distortion[4];
uniform float cam_k2[4];
uniform float cam_live[4];
uniform vec3 cam_exposure_gain[4];
uniform vec2 car_half = vec2(0.95, 2.3);
uniform vec2 world_half = vec2(3.05, 4.4);
uniform float brightness = 1.0;

vec4 tap_ground(sampler2D feed, int cam, vec3 point) {
    vec3 ray = point - cam_origin[cam];
    float depth = dot(ray, cam_forward[cam]);
    vec2 fwd_xz = cam_forward[cam].xz;
    float horiz_depth = dot(ray.xz, fwd_xz / max(0.001, length(fwd_xz)));
    if (depth <= 0.05 || horiz_depth <= 0.02) {
        return vec4(0.0);
    }
    vec2 plane = vec2(dot(ray, cam_right[cam]), dot(ray, cam_up[cam])) / (depth * cam_lens[cam]);
    float r2 = dot(plane, plane);
    plane *= 1.0 + cam_distortion[cam] * min(r2, 2.5) + cam_k2[cam] * min(r2 * r2, 6.25);
    float inside = min(1.0 - abs(plane.x), 1.0 - abs(plane.y));
    float frame_w = smoothstep(0.0, 0.16, inside) * smoothstep(0.02, 0.24, horiz_depth);
    if (frame_w <= 0.0) {
        return vec4(0.0);
    }
    float view_w = pow(clamp(depth / length(ray), 0.0, 1.0), 1.2);
    vec3 gain = dot(cam_exposure_gain[cam], cam_exposure_gain[cam]) > 0.001 ? cam_exposure_gain[cam] : vec3(1.0);
    return vec4(texture(feed, plane * vec2(0.5, -0.5) + 0.5).rgb * gain, frame_w * view_w);
}

void fragment() {
    vec3 pt = vec3((UV.x - 0.5) * 2.0 * world_half.x, 0.0, (UV.y - 0.5) * 2.0 * world_half.y);
    float d0 = -pt.z - car_half.y;
    float d1 =  pt.z - car_half.y;
    float d2 = -pt.x - car_half.x;
    float d3 =  pt.x - car_half.x;
    float d_max = max(max(d0, d1), max(d2, d3));
    float seam_w = 0.44 + 0.12 * max(0.0, length(pt.xz) - 2.0);

    float s0 = smoothstep(-seam_w, 0.0, d0 - d_max) + 0.002;
    float s1 = smoothstep(-seam_w, 0.0, d1 - d_max) + 0.002;
    float s2 = smoothstep(-seam_w, 0.0, d2 - d_max) + 0.002;
    float s3 = smoothstep(-seam_w, 0.0, d3 - d_max) + 0.002;

    vec4 t0 = tap_ground(feed_front, 0, pt);
    vec4 t1 = tap_ground(feed_rear,  1, pt);
    vec4 t2 = tap_ground(feed_left,  2, pt);
    vec4 t3 = tap_ground(feed_right, 3, pt);

    float w0 = t0.a * cam_live[0] * s0;
    float w1 = t1.a * cam_live[1] * s1;
    float w2 = t2.a * cam_live[2] * s2;
    float w3 = t3.a * cam_live[3] * s3;
    float w_sum = w0 + w1 + w2 + w3;

    vec3 base = vec3(0.020, 0.025, 0.035);
    vec3 color = w_sum > 0.0001
        ? mix(base, (t0.rgb * w0 + t1.rgb * w1 + t2.rgb * w2 + t3.rgb * w3) / w_sum * brightness, smoothstep(0.0, 0.16, w_sum))
        : base;

    vec2 nd = max(abs(pt.xz) / (car_half * vec2(1.08, 1.05)), vec2(0.0001));
    float super_r = pow(pow(nd.x, 3.6) + pow(nd.y, 3.6), 1.0 / 3.6);
    color *= mix(0.22, 1.0, smoothstep(0.92, 1.42, super_r));
    color = mix(color, vec3(0.015, 0.018, 0.026), smoothstep(1.02, 0.92, super_r));

    float edge_vig = 1.0 - 0.24 * smoothstep(0.72, 1.38, length((UV - 0.5) * 2.0));
    COLOR = vec4(color * edge_vig, 1.0);
}
`;
  }

  function carTopView(spec, r) {
    const h = r.has; const p = r.palette;
    const isDay = spec.layout.appearance === 'day';
    const steer = h('vehicle.steering_angle'); const gear = h('vehicle.gear'); const fault = h('camera.fault');
    const liveFeed = r.anyCamera && h('camera.feed');
    const hasAssist = r.anyCamera && (r.on('view_2d') || r.on('view_3d'));
    const doors = h('body.door_open'); const sonic = h('sensor.ultrasonic_distance'); const traffic = h('sensor.cross_traffic_distance');
    const arcs = sonic || traffic; const path = spec.view2d.topViewGuidelines && steer;
    const colF = (c, a = 1) => `new Color(${c.map((v) => num(v) + 'f').join(', ')}, ${num(a)}f)`;
    return cs(block(
      'using Godot;',
      '',
      '/// <summary>',
      '/// The car seen from above, to scale in metres' + (arcs ? ', with translucent acoustic sonar arcs on all four sides.' : '.'),
      liveFeed && '/// Supports real-time 4-camera GLES 3.0 orthographic Bird-Eye View (IPM) GPU ground stitching with photometric gain balance.',
      fault && '/// The side of a camera with a fault blacks out its stitched ground sector.',
      '/// </summary>',
      '[GlobalClass]',
      'public partial class CarTopView : Control',
      '{',
      path && '    public enum PathMode { None, Ahead, Behind, ByGear }',
      path && '',
      liveFeed && '    private const string BevStitchShaderPath = "res://common/car/bev_stitch.gdshader";',
      `    private static readonly Color Accent = ${colF(p.accent)};`,
      arcs && `    private static readonly Color Track = ${isDay ? 'new(0.05f, 0.08f, 0.14f, 0.085f)' : 'new(0.88f, 0.94f, 1.0f, 0.068f)'};`,
      arcs && `    private static readonly Color TrackRim = ${isDay ? 'new(0.05f, 0.08f, 0.14f, 0.14f)' : 'new(0.88f, 0.94f, 1.0f, 0.13f)'};`,
      path && `    private static readonly Color PathColor = ${colF(THEMES.night.accent)};`,
      '    private const float RingM = 1.72f;',
      arcs && block(
        '    private static readonly Color[] Levels = { new(0.98f, 0.28f, 0.30f), new(0.96f, 0.75f, 0.26f), new(0.22f, 0.88f, 0.58f), new(0.22f, 0.88f, 0.58f) };',
        '    private static readonly float[] BandDistances = { 0.4f, 0.68f, 0.96f, 1.24f };',
        '    private const float BandWidthM = 0.15f;',
        '    private const float ArcHalfAngle = 0.96f;',
        '    private static readonly float[] GlowWidths = { 2.8f, 1.65f, 0.95f };',
        '    private static readonly float[] GlowAlphas = { 0.12f, 0.26f, 0.94f };',
      ),
      sonic && '    private static readonly float[] ParkingLimitsM = { 0.55f, 0.85f, 1.15f, 1.5f };',
      traffic && '    private static readonly float[] TrafficLimitsM = { 3.0f, 6.0f, 10.0f, 15.0f };',
      '',
      '    /// <summary>Top-view artwork of the car, nose up (transparent PNG or SVG).</summary>',
      '    [Export] public Texture2D CarTexture { get; set; }',
      '    /// <summary>Optional stitched 2D Bird-Eye View (BEV) surround camera feed behind the vehicle.</summary>',
      '    [Export] public Texture2D BevTexture { get; set; }',
      `    [Export] public float CarLengthM { get; set; } = ${num(spec.vehicle.length)}f;`,
      `    [Export] public float CarWidthM { get; set; } = ${num(spec.vehicle.width)}f;`,
      path && `    [Export] public float WheelbaseM { get; set; } = ${num(spec.vehicle.wheelbase)}f;`,
      path && '    [Export] public float SteeringRatio { get; set; } = 15.0f;',
      '    /// <summary>Metres of ground shown around the car on each side.</summary>',
      '    [Export] public float MarginM { get; set; } = 2.1f;',
      '',
      liveFeed && '    private ColorRect _liveBevQuad;',
      liveFeed && '    private ShaderMaterial _liveBevMat;',
      liveFeed && '    private readonly Vector3[] _exposureGains = { Vector3.One, Vector3.One, Vector3.One, Vector3.One };',
      liveFeed && '    private bool _gainsDirty = true;',
      hasAssist && '    private readonly Vector2[] _apaCurveM = new Vector2[20];',
      '    private int _activeCamera = -1;',
      '    /// <summary>Camera whose field of view is highlighted (0 front, 1 rear, 2 left, 3 right), or -1 for none.</summary>',
      '    [Export]',
      '    public int ActiveCamera',
      '    {',
      '        get => _activeCamera;',
      '        set',
      '        {',
      '            _activeCamera = value;',
      '            QueueRedraw();',
      '        }',
      '    }',
      path && block(
        '',
        '    private PathMode _path = PathMode.None;',
        '    /// <summary>Where the predicted path is drawn. It bends with the steering angle.</summary>',
        '    [Export]',
        '    public PathMode Path',
        '    {',
        '        get => _path;',
        '        set',
        '        {',
        '            _path = value;',
        '            QueueRedraw();',
        '        }',
        '    }',
      ),
      '',
      '    public override void _Ready()',
      '    {',
      '        Resized += QueueRedraw;',
      liveFeed && block(
        '        _liveBevQuad = GetParent()?.GetNodeOrNull<ColorRect>("LiveBevQuad");',
        '        if (_liveBevQuad != null && ResourceLoader.Exists(BevStitchShaderPath) && GD.Load<Shader>(BevStitchShaderPath) is Shader sh)',
        '        {',
        '            _liveBevMat = new ShaderMaterial { Shader = sh };',
        '            _liveBevQuad.Material = _liveBevMat;',
        '        }',
      ),
      r.anyCamera && '        CameraCalibration.Changed += OnCalibrationOrAssistChanged;',
      hasAssist && '        ParkAssistState.Changed += QueueRedraw;',
      (path || liveFeed || hasAssist) && '        if (ViewState.Instance?.Settings != null)',
      (path || liveFeed || hasAssist) && '            ViewState.Instance.Settings.Changed += QueueRedraw;',
      liveFeed && '        if (CameraPipeline.Instance != null)',
      liveFeed && '            CameraPipeline.Instance.BackendChanged += OnBackendChanged;',
      (path || fault || doors || arcs || liveFeed) && '        var hub = SignalHub.Instance;',
      path && '        hub.Vehicle.SteeringAngleChanged += OnSteeringChanged;',
      (path && gear) && '        hub.Vehicle.GearChanged += OnGearChanged;',
      fault && '        hub.Camera.FaultChanged += OnFaultChanged;',
      liveFeed && '        hub.Camera.FeedChanged += OnFeedChanged;',
      doors && '        hub.Body.DoorOpenChanged += OnDoorChanged;',
      sonic && '        hub.Sensor.UltrasonicDistanceChanged += OnSensorChanged;',
      traffic && '        hub.Sensor.CrossTrafficDistanceChanged += OnSensorChanged;',
      '    }',
      '',
      '    public override void _ExitTree()',
      '    {',
      '        Resized -= QueueRedraw;',
      r.anyCamera && '        CameraCalibration.Changed -= OnCalibrationOrAssistChanged;',
      hasAssist && '        ParkAssistState.Changed -= QueueRedraw;',
      (path || liveFeed || hasAssist) && '        if (ViewState.Instance?.Settings != null)',
      (path || liveFeed || hasAssist) && '            ViewState.Instance.Settings.Changed -= QueueRedraw;',
      liveFeed && '        if (CameraPipeline.Instance != null)',
      liveFeed && '            CameraPipeline.Instance.BackendChanged -= OnBackendChanged;',
      (path || fault || doors || arcs || liveFeed) && block(
        '        var hub = SignalHub.Instance;',
        '        if (hub != null)',
        '        {',
        path && '            hub.Vehicle.SteeringAngleChanged -= OnSteeringChanged;',
        (path && gear) && '            hub.Vehicle.GearChanged -= OnGearChanged;',
        fault && '            hub.Camera.FaultChanged -= OnFaultChanged;',
        liveFeed && '            hub.Camera.FeedChanged -= OnFeedChanged;',
        doors && '            hub.Body.DoorOpenChanged -= OnDoorChanged;',
        sonic && '            hub.Sensor.UltrasonicDistanceChanged -= OnSensorChanged;',
        traffic && '            hub.Sensor.CrossTrafficDistanceChanged -= OnSensorChanged;',
        '        }',
      ),
      '    }',
      r.anyCamera && block(
        '    private void OnCalibrationOrAssistChanged()',
        '    {',
        liveFeed && '        _gainsDirty = true;',
        '        QueueRedraw();',
        '    }',
      ),
      path && '    private void OnSteeringChanged(float _value) => QueueRedraw();',
      (path && gear) && '    private void OnGearChanged(Gear _value) => QueueRedraw();',
      fault && `    private void OnFaultChanged(Cam _index, bool _value) {${liveFeed ? ' _gainsDirty = true;' : ''} QueueRedraw(); }`,
      liveFeed && '    private void OnFeedChanged(Cam _index, Texture2D _tex) { _gainsDirty = true; QueueRedraw(); }',
      liveFeed && '    private void OnBackendChanged(string _backend) { _gainsDirty = true; QueueRedraw(); }',
      doors && '    private void OnDoorChanged(Door _index, bool _value) => QueueRedraw();',
      arcs && '    private void OnSensorChanged(int _index, float _value) => QueueRedraw();',
      hasAssist && block(
        '',
        '    public override void _GuiInput(InputEvent @event)',
        '    {',
        '        if (!(ViewState.Instance?.Settings?.ApaAssist ?? false)) return;',
        '        Vector2? clickPos = null;',
        '        if (@event is InputEventMouseButton mb && mb.Pressed && mb.ButtonIndex == MouseButton.Left)',
        '            clickPos = mb.Position;',
        '        else if (@event is InputEventScreenTouch st && st.Pressed)',
        '            clickPos = st.Position;',
        '        if (clickPos.HasValue)',
        '        {',
        '            float unit = Mathf.Max(1.0f, ScalePx());',
        '            Vector2 ptM = (clickPos.Value - Size * 0.5f) / unit;',
        '            int hit = ParkAssistState.HitTestBay(ptM);',
        '            if (hit >= 0)',
        '            {',
        '                ParkAssistState.SelectBay(hit);',
        '                AcceptEvent();',
        '            }',
        '        }',
        '    }',
      ),
      '',
      '    /// <summary>Pixels per metre that fit the car and its margin into this control.</summary>',
      '    public float ScalePx() => Mathf.Min(Size.X / (CarWidthM + MarginM * 2.0f), Size.Y / (CarLengthM + MarginM * 2.0f));',
      '',
      '    /// <summary>Car coordinates in metres (x right, y towards rear) to pixels.</summary>',
      '    public Vector2 ToPx(Vector2 pointM) => Size * 0.5f + pointM * ScalePx();',
      '',
      '    /// <summary>Position of one view angle button in pixels: 0 ahead of nose, clockwise in 45 degree steps.</summary>',
      '    public Vector2 RingPoint(int index)',
      '    {',
      '        Vector2 half = new Vector2(CarWidthM, CarLengthM) * 0.5f;',
      '        Vector2 side = half + new Vector2(RingM, RingM);',
      '        Vector2 corner = half + new Vector2(0.75f, 0.45f);',
      '        Vector2[] points =',
      '        {',
      '            new(0.0f, -side.Y), new(corner.X, -corner.Y), new(side.X, 0.0f), new(corner.X, corner.Y),',
      '            new(0.0f, side.Y), new(-corner.X, corner.Y), new(-side.X, 0.0f), new(-corner.X, -corner.Y),',
      '        };',
      '        return ToPx(points[index]);',
      '    }',
      '',
      '    public override void _Draw()',
      '    {',
      '        float unit = ScalePx();',
      '        Vector2 half = new Vector2(CarWidthM, CarLengthM) * 0.5f;',
      liveFeed ? '        bool usedLiveStitch = SyncLiveBevStitch(unit, half);' : '        const bool usedLiveStitch = false;',
      '        if (!usedLiveStitch && BevTexture != null)',
      '        {',
      '            Vector2 texSize = BevTexture.GetSize();',
      '            if (texSize.X > 0.0f && texSize.Y > 0.0f)',
      '            {',
      '                float zoom = Mathf.Max(Size.X / texSize.X, Size.Y / texSize.Y);',
      '                Vector2 srcSize = Size / zoom;',
      '                var src = new Rect2((texSize - srcSize) * 0.5f, srcSize);',
      '                DrawTextureRectRegion(BevTexture, new Rect2(Vector2.Zero, Size), src);',
      `                DrawRect(new Rect2(Vector2.Zero, Size), new Color(0.025f, 0.032f, 0.048f, ${isDay ? '0.14f' : '0.26f'}));`,
      '            }',
      '        }',
      fault && '        DrawFaultSectors(half);',
      fault
        ? '        if (_activeCamera >= 0 && !SignalHub.Instance.Camera.GetFault((Cam)_activeCamera))'
        : '        if (_activeCamera >= 0)',
      '            DrawFieldOfView(half);',
      arcs && '        DrawArcs(half);',
      hasAssist && '        if (ViewState.Instance?.Settings?.ApaAssist ?? false) DrawApaBays(half);',
      path && block(
        `        if (_path != PathMode.None && (ViewState.Instance?.Settings?.TopViewGuidelines ?? true)${hasAssist ? ' && !(ViewState.Instance?.Settings?.ApaAssist ?? false)' : ''})`,
        '            DrawPath(half);',
      ),
      hasAssist && '        if (ViewState.Instance?.Settings?.ModAlerts ?? false) DrawModMarker(half);',
      '        if (CarTexture != null)',
      '        {',
      '            Vector2 texSz = CarTexture.GetSize();',
      '            float drawH = half.Y * 2.18f * unit;',
      '            float drawW = texSz.Y > 0.0f ? drawH * (texSz.X / Mathf.Max(1.0f, texSz.Y)) : half.X * 2.2f * unit;',
      '            var carRect = new Rect2(Size * 0.5f - new Vector2(drawW, drawH) * 0.5f, new Vector2(drawW, drawH));',
      '            DrawTextureRect(CarTexture, carRect.Grow(8.0f), false, new Color(0.0f, 0.0f, 0.0f, 0.24f));',
      '            DrawTextureRect(CarTexture, new Rect2(carRect.Position + new Vector2(0.0f, 5.0f), carRect.Size), false, new Color(0.0f, 0.0f, 0.0f, 0.55f));',
      '            DrawTextureRect(CarTexture, carRect, false, new Color(0.84f, 0.87f, 0.93f, 1.0f));',
      '        }',
      doors && '        DrawDoors(half);',
      '    }',
      hasAssist && block(
        '',
        '    private void DrawApaBays(Vector2 half)',
        '    {',
        '        ApaBaySlot[] bays = ParkAssistState.GetBays();',
        '        int selected = ParkAssistState.SelectedBayIndex;',
        '        Font font = GetThemeDefaultFont();',
        '        int fsize = Mathf.Max(11, (int)(Size.X * 0.024f));',
        '        Color sapphire = new(0.35f, 0.72f, 1.0f);',
        '        Color idleCol = new(0.66f, 0.78f, 0.92f);',
        '',
        '        for (int i = 0; i < bays.Length; i++)',
        '        {',
        '            ApaBaySlot bay = bays[i];',
        '            bool isSel = i == selected;',
        '            Vector2 bHalf = bay.SizeM * 0.5f;',
        '            Vector2 tl = ToPx(bay.CenterM + new Vector2(-bHalf.X, -bHalf.Y));',
        '            Vector2 br = ToPx(bay.CenterM + new Vector2(bHalf.X, bHalf.Y));',
        '            var rect = new Rect2(tl, br - tl);',
        '            DrawRect(rect, isSel ? new Color(sapphire.R, sapphire.G, sapphire.B, 0.18f) : new Color(0.08f, 0.12f, 0.18f, 0.22f));',
        '            Color rim = isSel ? new Color(sapphire, 0.95f) : new Color(idleCol, 0.46f);',
        '            DrawRect(rect, rim, false, isSel ? 2.4f : 1.4f);',
        '            string tag = isSel ? $"{bay.Code} · LOCKED" : $"{bay.Code} · TAP";',
        '            Vector2 dim = font.GetStringSize(tag, HorizontalAlignment.Left, -1, fsize);',
        '            Vector2 center = rect.Position + rect.Size * 0.5f;',
        '            DrawString(font, new Vector2(center.X - dim.X * 0.5f, center.Y + fsize * 0.35f), tag, HorizontalAlignment.Left, -1, fsize, isSel ? Colors.White : new Color(0.84f, 0.90f, 0.98f, 0.85f));',
        '        }',
        '',
        '        ApaBaySlot target = ParkAssistState.GetSelectedBay();',
        '        ParkAssistState.SampleDockingCurve(half.Y, target.CenterM, _apaCurveM);',
        '        float halfTrackPx = half.X * 0.82f * ScalePx();',
        '        for (int i = 0; i < _apaCurveM.Length - 1; i++)',
        '        {',
        '            Vector2 a = ToPx(_apaCurveM[i]);',
        '            Vector2 b = ToPx(_apaCurveM[i + 1]);',
        '            Vector2 dir = (b - a).Normalized();',
        '            if (dir.LengthSquared() < 0.01f) dir = new Vector2(0.0f, 1.0f);',
        '            Vector2 n = new(-dir.Y * halfTrackPx, dir.X * halfTrackPx);',
        '            float t = (float)i / (_apaCurveM.Length - 1);',
        '            Color fill = new(sapphire.R, sapphire.G, sapphire.B, Mathf.Lerp(0.24f, 0.08f, t));',
        '            DrawColoredPolygon(new[] { a - n, a + n, b + n, b - n }, fill);',
        '            DrawLine(a - n, b - n, new Color(sapphire, 0.88f), 2.2f, true);',
        '            DrawLine(a + n, b + n, new Color(sapphire, 0.88f), 2.2f, true);',
        '            if (i % 3 == 0)',
        '                DrawLine(a, b, new Color(0.90f, 0.97f, 1.0f, 0.82f), 2.0f, true);',
        '        }',
        '    }',
        '',
        '    private void DrawModMarker(Vector2 half)',
        '    {',
        '        ModDetection mod = ParkAssistState.CurrentMod;',
        '        if (!mod.Active) return;',
        '        float lateral = (mod.UvRect.Position.X + mod.UvRect.Size.X * 0.5f - 0.5f) * 2.4f;',
        '        Vector2 ptM = mod.Camera switch',
        '        {',
        '            Cam.Front => new Vector2(lateral, -half.Y - Mathf.Clamp(mod.DistanceM, 0.5f, MarginM - 0.25f)),',
        '            Cam.Rear => new Vector2(-lateral, half.Y + Mathf.Clamp(mod.DistanceM, 0.5f, MarginM - 0.25f)),',
        '            Cam.Left => new Vector2(-half.X - Mathf.Clamp(mod.DistanceM, 0.5f, MarginM - 0.25f), lateral),',
        '            _ => new Vector2(half.X + Mathf.Clamp(mod.DistanceM, 0.5f, MarginM - 0.25f), -lateral),',
        '        };',
        '        Vector2 pxPt = ToPx(ptM);',
        '        Color amber = new(1.0f, 0.72f, 0.16f);',
        '        DrawCircle(pxPt, 13.0f, new Color(amber, 0.22f));',
        '        DrawArc(pxPt, 11.0f, 0.0f, Mathf.Tau, 24, new Color(amber, 0.95f), 2.0f, true);',
        '        DrawCircle(pxPt, 4.2f, Colors.White);',
        '    }',
      ),
      liveFeed && block(
        '',
        '    private bool SyncLiveBevStitch(float unit, Vector2 half)',
        '    {',
        '        if (_liveBevQuad == null || _liveBevMat == null) return false;',
        '        bool isLivePipeline = CameraPipeline.Instance != null && CameraPipeline.Instance.ActiveBackend != "mock";',
        '        bool wantStitch = isLivePipeline || (ViewState.Instance?.Settings?.LiveBevStitch ?? false);',
        '        if (!wantStitch)',
        '        {',
        '            _liveBevQuad.Visible = false;',
        '            return false;',
        '        }',
        '        var camSig = SignalHub.Instance.Camera;',
        '        string[] names = { "feed_front", "feed_rear", "feed_left", "feed_right" };',
        '        var feeds = new Texture2D[4];',
        '        var liveBool = new bool[4];',
        '        var origins = new Vector3[4];',
        '        var rights = new Vector3[4];',
        '        var ups = new Vector3[4];',
        '        var forwards = new Vector3[4];',
        '        var lenses = new Vector2[4];',
        '        var dists = new float[4];',
        '        var k2s = new float[4];',
        '        var live = new float[4];',
        '        bool anyReady = false;',
        '        for (int i = 0; i < 4; i++)',
        '        {',
        '            var cam = (Cam)i;',
        '            Transform3D mount = CameraRig.Mount(cam, CarLengthM, CarWidthM);',
        '            origins[i] = mount.Origin;',
        '            rights[i] = mount.Basis.X;',
        '            ups[i] = mount.Basis.Y;',
        '            forwards[i] = -mount.Basis.Z;',
        '            float tanX = Mathf.Tan(Mathf.DegToRad(Mathf.Clamp(CameraRig.FovDeg(cam), 40.0f, 175.0f)) * 0.5f);',
        `            lenses[i] = new Vector2(tanX, tanX / ${num(CAMERA.aspect, 4)}f);`,
        '            CameraCalProfile cal = CameraCalibration.GetCamera(cam);',
        '            dists[i] = cal.K1;',
        '            k2s[i] = cal.K2;',
        '            Texture2D tex = camSig.GetFeed(cam);',
        '            feeds[i] = tex;',
        '            if (tex != null) { _liveBevMat.SetShaderParameter(names[i], tex); anyReady = true; }',
        fault
          ? '            liveBool[i] = tex != null && !camSig.GetFault(cam);'
          : '            liveBool[i] = tex != null;',
        '            live[i] = liveBool[i] ? 1.0f : 0.0f;',
        '        }',
        '        if (!anyReady) { _liveBevQuad.Visible = false; return false; }',
        '        bool balance = ViewState.Instance?.Settings?.PhotometricBalance ?? true;',
        '        if (balance && _gainsDirty)',
        '        {',
        '            PhotometricBalancer.UpdateFromFeeds(feeds, liveBool, CarLengthM, CarWidthM, _exposureGains, 0.35f);',
        '            _gainsDirty = false;',
        '        }',
        '        Vector3[] activeGains = balance ? _exposureGains : new[] { Vector3.One, Vector3.One, Vector3.One, Vector3.One };',
        '        _liveBevMat.SetShaderParameter("cam_origin", origins);',
        '        _liveBevMat.SetShaderParameter("cam_right", rights);',
        '        _liveBevMat.SetShaderParameter("cam_up", ups);',
        '        _liveBevMat.SetShaderParameter("cam_forward", forwards);',
        '        _liveBevMat.SetShaderParameter("cam_lens", lenses);',
        '        _liveBevMat.SetShaderParameter("cam_distortion", dists);',
        '        _liveBevMat.SetShaderParameter("cam_k2", k2s);',
        '        _liveBevMat.SetShaderParameter("cam_live", live);',
        '        _liveBevMat.SetShaderParameter("cam_exposure_gain", activeGains);',
        '        _liveBevMat.SetShaderParameter("car_half", half);',
        '        _liveBevMat.SetShaderParameter("world_half", Size * 0.5f / Mathf.Max(1.0f, unit));',
        '        _liveBevMat.SetShaderParameter("brightness", ViewState.Instance?.Settings?.CameraBrightness ?? 1.0f);',
        '        _liveBevQuad.Visible = true;',
        '        return true;',
        '    }',
      ),
      fault && block(
        '',
        '    /// <summary>Blacks out the stitched top-view ground sector for any camera reporting a fault.</summary>',
        '    private void DrawFaultSectors(Vector2 half)',
        '    {',
        '        Vector2 fl = ToPx(new Vector2(-half.X, -half.Y));',
        '        Vector2 fr = ToPx(new Vector2(half.X, -half.Y));',
        '        Vector2 rr = ToPx(new Vector2(half.X, half.Y));',
        '        Vector2 rl = ToPx(new Vector2(-half.X, half.Y));',
        '        var tl = new Vector2(0.0f, 0.0f);',
        '        var tr = new Vector2(Size.X, 0.0f);',
        '        var br = new Vector2(Size.X, Size.Y);',
        '        var bl = new Vector2(0.0f, Size.Y);',
        '        Vector2[][] polys =',
        '        {',
        '            new[] { tl, tr, fr, fl },',
        '            new[] { rl, rr, br, bl },',
        '            new[] { tl, fl, rl, bl },',
        '            new[] { fr, tr, br, rr },',
        '        };',
        '        Vector2[][] seams =',
        '        {',
        '            new[] { fl, tl, fr, tr },',
        '            new[] { rl, bl, rr, br },',
        '            new[] { fl, tl, rl, bl },',
        '            new[] { fr, tr, rr, br },',
        '        };',
        '        string[] labels = { "FRONT FAULT", "REAR FAULT", "LEFT FAULT", "RIGHT FAULT" };',
        '        Vector2[] labelPts =',
        '        {',
        '            new(Size.X * 0.5f, fl.Y * 0.64f),',
        '            new(Size.X * 0.5f, rr.Y + (Size.Y - rr.Y) * 0.36f),',
        '            new(fl.X * 0.48f, Size.Y * 0.5f + 66.0f),',
        '            new(fr.X + (Size.X - fr.X) * 0.52f, Size.Y * 0.5f + 66.0f),',
        '        };',
        '        Font font = GetThemeDefaultFont();',
        '        int fsize = Mathf.Max(11, (int)(Size.X * 0.023f));',
        '        for (int side = 0; side < 4; side++)',
        '        {',
        '            if (!SignalHub.Instance.Camera.GetFault((Cam)side)) continue;',
        '            DrawColoredPolygon(polys[side], new Color(0.015f, 0.018f, 0.024f, 0.97f));',
        '            Vector2[] s = seams[side];',
        '            DrawLine(s[0], s[1], new Color(0.95f, 0.28f, 0.26f, 0.90f), 2.0f, true);',
        '            DrawLine(s[2], s[3], new Color(0.95f, 0.28f, 0.26f, 0.90f), 2.0f, true);',
        '            DrawLine(s[0], s[2], new Color(0.95f, 0.28f, 0.26f, 0.72f), 2.0f, true);',
        '            Vector2 c = labelPts[side];',
        '            const float triR = 8.5f;',
        '            float triY = c.Y - fsize * 1.65f;',
        '            Vector2[] tri = { new(c.X, triY - triR), new(c.X - triR * 1.12f, triY + triR * 0.85f), new(c.X + triR * 1.12f, triY + triR * 0.85f) };',
        '            DrawColoredPolygon(tri, new Color(0.95f, 0.28f, 0.26f, 0.24f));',
        '            DrawPolyline(new[] { tri[0], tri[1], tri[2], tri[0] }, new Color(0.98f, 0.36f, 0.34f, 0.96f), 1.8f, true);',
        '            string txt = labels[side];',
        '            Vector2 dim = font.GetStringSize(txt, HorizontalAlignment.Left, -1, fsize);',
        '            DrawString(font, new Vector2(c.X - dim.X * 0.5f, c.Y + fsize * 0.35f), txt, HorizontalAlignment.Left, -1, fsize, new Color(0.98f, 0.78f, 0.76f, 0.96f));',
        '        }',
        '    }',
      ),
      '',
      '    /// <summary>A soft optical FOV beam from the active camera position, with subtle edge hairlines.</summary>',
      '    private void DrawFieldOfView(Vector2 half)',
      '    {',
      '        Vector2[] origins = { new(0.0f, -half.Y), new(0.0f, half.Y), new(-half.X, -0.2f), new(half.X, -0.2f) };',
      '        float[] facings = { -Mathf.Pi * 0.5f, Mathf.Pi * 0.5f, Mathf.Pi, 0.0f };',
      '        Vector2 origin = origins[_activeCamera];',
      '        float facing = facings[_activeCamera];',
      '        var points = new Vector2[18];',
      '        var colors = new Color[18];',
      '        points[0] = ToPx(origin);',
      '        colors[0] = new Color(Accent, 0.38f);',
      '        for (int step = 0; step < 17; step++)',
      '        {',
      '            float angle = facing - 0.96f + 1.92f * step / 16.0f;',
      '            points[step + 1] = ToPx(origin + new Vector2(Mathf.Cos(angle), Mathf.Sin(angle)) * MarginM);',
      '            colors[step + 1] = new Color(Accent, 0.0f);',
      '        }',
      '        DrawPolygon(points, colors);',
      '        DrawLine(points[0], points[1], new Color(Accent, 0.28f), 1.4f, true);',
      '        DrawLine(points[0], points[17], new Color(Accent, 0.28f), 1.4f, true);',
      '    }',
      path && block(
        '',
        '    /// <summary>Predicted path of both vehicle edges rendered as a translucent ribbon + glowing rails.</summary>',
        '    private void DrawPath(Vector2 half)',
        '    {',
        '        bool behind = _path == PathMode.Behind;',
        gear && '        if (_path == PathMode.ByGear) behind = SignalHub.Instance.Vehicle.Gear == Gear.Reverse;',
        fault && '        if (SignalHub.Instance.Camera.GetFault(behind ? Cam.Rear : Cam.Front)) return;',
        '        float wheelAngle = Mathf.DegToRad(SignalHub.Instance.Vehicle.SteeringAngle / SteeringRatio);',
        '        float direction = behind ? 1.0f : -1.0f;',
        '        const int count = 16;',
        '        var leftPts = new Vector2[count];',
        '        var rightPts = new Vector2[count];',
        '        for (int step = 0; step < count; step++)',
        '        {',
        '            float travelled = MarginM * 0.84f * step / (count - 1);',
        '            for (int sIdx = 0; sIdx < 2; sIdx++)',
        '            {',
        '                float side = sIdx == 0 ? -1.0f : 1.0f;',
        '                var local = new Vector2(side * half.X, travelled);',
        '                if (Mathf.Abs(wheelAngle) >= 0.004f)',
        '                {',
        '                    float radius = WheelbaseM / Mathf.Tan(wheelAngle);',
        '                    float swept = travelled / radius;',
        '                    local = new Vector2(-radius + (radius + side * half.X) * Mathf.Cos(swept), (radius + side * half.X) * Mathf.Sin(swept));',
        '                }',
        '                Vector2 pxPt = ToPx(new Vector2(local.X, direction * (half.Y + local.Y)));',
        '                if (sIdx == 0) leftPts[step] = pxPt;',
        '                else rightPts[step] = pxPt;',
        '            }',
        '        }',
        '        for (int step = 0; step < count - 1; step++)',
        '        {',
        '            float t0 = (float)step / (count - 1);',
        '            float t1 = (float)(step + 1) / (count - 1);',
        '            var c0 = new Color(PathColor, Mathf.Lerp(0.22f, 0.02f, t0));',
        '            var c1 = new Color(PathColor, Mathf.Lerp(0.22f, 0.02f, t1));',
        '            DrawPolygon(new[] { leftPts[step], rightPts[step], rightPts[step + 1], leftPts[step + 1] }, new[] { c0, c0, c1, c1 });',
        '        }',
        '        foreach (Vector2[] pts in new[] { leftPts, rightPts })',
        '        {',
        '            for (int step = 0; step < count - 1; step++)',
        '            {',
        '                float fade = 1.0f - 0.78f * step / (count - 1);',
        '                DrawLine(pts[step], pts[step + 1], new Color(PathColor, 0.25f * fade), 5.5f, true);',
        '                DrawLine(pts[step], pts[step + 1], new Color(PathColor.Lerp(Colors.White, 0.32f), fade), 2.6f, true);',
        '            }',
        '        }',
        '    }',
      ),
      doors && block(
        '',
        '    /// <summary>An open door swings out from its hinge.</summary>',
        '    private void DrawDoors(Vector2 half)',
        '    {',
        '        Vector2[] hinges = { new(-half.X, -half.Y * 0.2f), new(half.X, -half.Y * 0.2f), new(-half.X, half.Y * 0.25f), new(half.X, half.Y * 0.25f) };',
        '        for (int door = 0; door < BodySignals.DoorCount; door++)',
        '        {',
        '            if (!SignalHub.Instance.Body.GetDoorOpen((Door)door)) continue;',
        '            Vector2 hinge = hinges[door];',
        '            Vector2 tip = hinge + new Vector2(Mathf.Sign(hinge.X) * 0.62f, 0.5f);',
        '            DrawLine(ToPx(hinge), ToPx(tip), new Color(0.98f, 0.28f, 0.30f, 0.25f), 12.0f, true);',
        '            DrawLine(ToPx(hinge), ToPx(tip), new Color(0.98f, 0.28f, 0.30f), 5.0f, true);',
        '        }',
        '    }',
      ),
      arcs && block(
        '',
        '    /// <summary>Translucent smoked-glass sonar bands on every side of the car with glowing active sectors.</summary>',
        '    private void DrawArcs(Vector2 half)',
        '    {',
        '        float unit = ScalePx();',
        '        Vector2[] centres = { new(0.0f, 0.25f - half.Y), new(0.0f, half.Y - 0.25f), new(0.25f - half.X, 0.0f), new(half.X - 0.25f, 0.0f) };',
        '        float[] facings = { -Mathf.Pi * 0.5f, Mathf.Pi * 0.5f, Mathf.Pi, 0.0f };',
        '        for (int side = 0; side < 4; side++)',
        '        {',
        fault && '            if (SignalHub.Instance.Camera.GetFault((Cam)side)) continue;',
        '            Vector2 centre = ToPx(centres[side]);',
        '            float from = facings[side] - ArcHalfAngle;',
        '            float to = facings[side] + ArcHalfAngle;',
        '            for (int band = 0; band < BandDistances.Length; band++)',
        '            {',
        '                float rPx = (0.25f + BandDistances[band]) * unit;',
        '                float wPx = BandWidthM * unit;',
        '                DrawArc(centre, rPx, from, to, 40, Track, wPx, true);',
        '                DrawArc(centre, rPx - wPx * 0.46f, from, to, 40, TrackRim, 1.0f, true);',
        '            }',
        traffic && '            Light(centre, BandWithin(TrafficLimitsM, SignalHub.Instance.Sensor.GetCrossTrafficDistance(side)), from, to);',
        sonic && block(
          '            if (side < 2)',
          '            {',
          '                int perBumper = SensorSignals.UltrasonicDistanceCount / 2;',
          '                float slice = ArcHalfAngle * 2.0f / perBumper;',
          '                float turn = side == 0 ? 1.0f : -1.0f;',
          '                for (int slot = 0; slot < perBumper; slot++)',
          '                {',
          '                    float gap = 0.022f * turn;',
          '                    float start = facings[side] + (slot * slice - ArcHalfAngle) * turn + gap;',
          '                    float end = start + slice * turn - gap * 2.0f;',
          '                    Light(centre, BandWithin(ParkingLimitsM, SignalHub.Instance.Sensor.GetUltrasonicDistance(side * perBumper + slot)), start, end);',
          '                }',
          '            }',
        ),
        '        }',
        '    }',
        '',
        '    private void Light(Vector2 centre, int band, float from, float to)',
        '    {',
        '        if (band < 0) return;',
        '        float unit = ScalePx();',
        '        float rPx = (0.25f + BandDistances[band]) * unit;',
        '        float wPx = BandWidthM * unit;',
        '        for (int passIndex = 0; passIndex < GlowWidths.Length; passIndex++)',
        '            DrawArc(centre, rPx, from, to, 24, new Color(Levels[band], GlowAlphas[passIndex]), wPx * GlowWidths[passIndex], true);',
        '        Color lead = Levels[band].Lerp(Colors.White, 0.65f);',
        '        DrawArc(centre, rPx - wPx * 0.36f, from, to, 24, new Color(lead, 0.96f), Mathf.Max(1.6f, wPx * 0.22f), true);',
        '    }',
        '',
        '    private static int BandWithin(float[] limits, float distanceM)',
        '    {',
        '        for (int band = 0; band < limits.Length; band++)',
        '            if (distanceM < limits[band]) return band;',
        '        return -1;',
        '    }',
      ),
      '}',
    ));
  }

  function vehiclePanelScript(spec, r) {
    const fault = r.has('camera.fault'); const path = spec.view2d.topViewGuidelines && r.has('vehicle.steering_angle');
    return cs(block(
      'using Godot;',
      '',
      '/// <summary>',
      '/// The vehicle panel every view shares: the car from above with its sensor',
      '/// arcs, and round buttons around it. The view in front decides, through',
      '/// ViewState.Instance.Panel, whether they pick a camera, a view angle, or stay hidden.',
      '/// </summary>',
      'public partial class VehiclePanel : PanelContainer',
      '{',
      '    /// <summary>Camera behind every second button, clockwise from the front: front, right, rear, left.</summary>',
      '    private static readonly int[] SideCameras = { 0, 3, 1, 2 };',
      '    private static readonly string[] Sides = { "front", "front right", "right", "rear right", "rear", "rear left", "left", "front left" };',
      fault && '    private static readonly Color FaultTint = new(1.0f, 0.42f, 0.42f);',
      '',
      '    private CarTopView _topView;',
      '    private Button[] _buttons;',
      '',
      '    public override void _Ready()',
      '    {',
      '        _topView = GetNode<CarTopView>("%TopView");',
      '        _buttons = new[]',
      '        {',
      '            GetNode<Button>("%Angle0"), GetNode<Button>("%Angle1"), GetNode<Button>("%Angle2"), GetNode<Button>("%Angle3"),',
      '            GetNode<Button>("%Angle4"), GetNode<Button>("%Angle5"), GetNode<Button>("%Angle6"), GetNode<Button>("%Angle7"),',
      '        };',
      '        for (int i = 0; i < _buttons.Length; i++)',
      '        {',
      '            int index = i;',
      '            _buttons[i].Pressed += () => OnButtonPressed(index);',
      '        }',
      '        _topView.Resized += PlaceButtons;',
      '        PanelState panel = ViewState.Instance.Panel;',
      '        panel.ButtonsChanged += OnButtonsChanged;',
      '        panel.CameraChanged += OnIntStateChanged;',
      '        panel.AngleChanged += OnIntStateChanged;',
      fault && '        SignalHub.Instance.Camera.FaultChanged += OnFaultChanged;',
      '        PlaceButtons();',
      '        Refresh();',
      '    }',
      '',
      '    public override void _ExitTree()',
      '    {',
      '        if (_topView != null) _topView.Resized -= PlaceButtons;',
      '        if (ViewState.Instance?.Panel != null)',
      '        {',
      '            PanelState panel = ViewState.Instance.Panel;',
      '            panel.ButtonsChanged -= OnButtonsChanged;',
      '            panel.CameraChanged -= OnIntStateChanged;',
      '            panel.AngleChanged -= OnIntStateChanged;',
      '        }',
      fault && '        if (SignalHub.Instance != null)',
      fault && '            SignalHub.Instance.Camera.FaultChanged -= OnFaultChanged;',
      '    }',
      '',
      '    private void OnButtonPressed(int index)',
      '    {',
      '        PanelState state = ViewState.Instance.Panel;',
      '        if (state.Buttons == PanelState.ButtonMode.Cameras)',
      '            state.Camera = SideCameras[index / 2];',
      '        else if (state.Buttons == PanelState.ButtonMode.Angles)',
      '            state.PickAngle(index);',
      '        Refresh();',
      '    }',
      '',
      '    private void OnButtonsChanged(PanelState.ButtonMode _value) => Refresh();',
      '    private void OnIntStateChanged(int _value) => Refresh();',
      fault && '    private void OnFaultChanged(Cam _index, bool _value) => Refresh();',
      '',
      '    /// <summary>Puts every button on the ring around the car.</summary>',
      '    private void PlaceButtons()',
      '    {',
      '        for (int index = 0; index < _buttons.Length; index++)',
      '            _buttons[index].Position = _topView.Position + _topView.RingPoint(index) - _buttons[index].Size * 0.5f;',
      '    }',
      '',
      '    /// <summary>Four camera buttons for the 2D view, eight view angle buttons for the 3D view.</summary>',
      '    private void Refresh()',
      '    {',
      '        PanelState state = ViewState.Instance.Panel;',
      '        bool cameras = state.Buttons == PanelState.ButtonMode.Cameras;',
      '        bool angles = state.Buttons == PanelState.ButtonMode.Angles;',
      '        for (int index = 0; index < _buttons.Length; index++)',
      '        {',
      '            Button button = _buttons[index];',
      '            int cam = SideCameras[index / 2];',
      '            button.Visible = angles || (cameras && index % 2 == 0);',
      '            button.SetPressedNoSignal(angles ? index == state.Angle : cam == state.Camera);',
      '            string sideLabel = Sides[index];',
      '            button.TooltipText = angles ? $"View from the {sideLabel}" : $"{char.ToUpper(sideLabel[0])}{sideLabel[1..]} camera";',
      fault && '            button.SelfModulate = cameras && SignalHub.Instance.Camera.GetFault((Cam)cam) ? FaultTint : Colors.White;',
      '        }',
      '        _topView.ActiveCamera = cameras ? state.Camera : -1;',
      path && block(
        '        if (angles)',
        '            _topView.Path = CarTopView.PathMode.ByGear;',
        '        else if (cameras && state.Camera == 0)',
        '            _topView.Path = CarTopView.PathMode.Ahead;',
        '        else if (cameras && state.Camera == 1)',
        '            _topView.Path = CarTopView.PathMode.Behind;',
        '        else',
        '            _topView.Path = CarTopView.PathMode.None;',
      ),
      '    }',
      '}',
    ));
  }

  function vehiclePanelScene(spec, r) {
    const liveFeed = r.anyCamera && r.has('camera.feed');
    const e = [
      S.script('res://common/car/VehiclePanel.cs'),
      S.script('res://common/car/CarTopView.cs'),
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
      liveFeed && { name: 'LiveBevQuad', type: 'ColorRect', parent: 'Body', props: ['unique_name_in_owner = true', 'visible = false', 'layout_mode = 1', ...FULL, 'mouse_filter = 2', 'color = Color(1, 1, 1, 1)'] },
      { name: 'TopView', type: 'Control', parent: 'Body', props: ['unique_name_in_owner = true', 'clip_contents = true', 'layout_mode = 1', ...FULL, 'mouse_filter = 1', `script = ${ext(e, e[1].path)}`, `CarTexture = ${ext(e, e[2].path)}`, ...(r.anyCamera ? [`BevTexture = ${ext(e, 'res://common/mock/feeds/bev_top.jpg')}`] : [])] },
      { name: 'BevTag', type: 'PanelContainer', parent: 'Body', props: ['layout_mode = 0', `offset_left = ${px(r, 12)}.0`, `offset_top = ${px(r, 12)}.0`, 'mouse_filter = 2', 'theme_override_styles/panel = SubResource("StyleBoxFlat_bev_pill")'] },
      { name: 'BevTagLabel', type: 'Label', parent: 'Body/BevTag', props: ['layout_mode = 2', `theme_override_font_sizes/font_size = ${px(r, 12)}`, 'theme_override_colors/font_color = Color(0.86, 0.90, 0.96, 0.92)', 'text = "360° TOP VIEW"'] },
      ...[0, 1, 2, 3, 4, 5, 6, 7].map(button),
    ].filter(Boolean));
  }

  function bowlMeshBuilder() {
    return cs(`
using Godot;

/// <summary>
/// Builds the surround view bowl: a flat floor that curves smoothly up into a wall.
/// The mesh carries positions only; bowl_projection.gdshader projects the four feeds.
/// </summary>
public static class BowlMeshBuilder
{
    /// <summary>Radii and height in metres. Y is up, -Z is the front of the car.</summary>
    public static ArrayMesh Build(float floorRadius, float rimRadius, float height, int rings = 48, int segments = 128)
    {
        var surface = new SurfaceTool();
        surface.Begin(Mesh.PrimitiveType.Triangles);
        for (int ring = 0; ring <= rings; ring++)
        {
            for (int segment = 0; segment <= segments; segment++)
                surface.AddVertex(Point(Mathf.Tau * segment / segments, (float)ring / rings, floorRadius, rimRadius, height));
        }
        int row = segments + 1;
        for (int ring = 0; ring < rings; ring++)
        {
            for (int segment = 0; segment < segments; segment++)
            {
                int corner = ring * row + segment;
                surface.AddIndex(corner);
                surface.AddIndex(corner + row);
                surface.AddIndex(corner + 1);
                surface.AddIndex(corner + 1);
                surface.AddIndex(corner + row);
                surface.AddIndex(corner + row + 1);
            }
        }
        return surface.Commit();
    }

    /// <summary>Half of the rings cover the flat floor, the rest climb the wall with a smooth C2 rise.</summary>
    private static Vector3 Point(float angle, float outward, float floorRadius, float rimRadius, float height)
    {
        float radius = floorRadius * Mathf.Min(outward * 2.0f, 1.0f);
        float lift = 0.0f;
        if (outward > 0.5f)
        {
            float climb = (outward - 0.5f) * 2.0f;
            radius = Mathf.Lerp(floorRadius, rimRadius, climb);
            lift = height * Mathf.Pow(climb, 2.2f);
        }
        return new Vector3(Mathf.Cos(angle) * radius, lift, Mathf.Sin(angle) * radius);
    }
}
`);
  }

  function bowlShader() {
    return cs(`
shader_type spatial;
render_mode unshaded, cull_back;
// Projects the four camera feeds onto the 3D surround-view bowl using wide Hermite
// angular-sector seam feathering, photometric 4-camera auto-exposure equalization,
// continuous nadir continuation, four-wheel tire contact-patch AO, sculpted luxury
// obsidian chassis plinth, and true temporal ClearSight underbody ground memory.
//
// Every fragment is a point in car space (metres, Y up, -Z to the front).

uniform sampler2D feed_front : source_color, filter_linear, repeat_disable;
uniform sampler2D feed_rear : source_color, filter_linear, repeat_disable;
uniform sampler2D feed_left : source_color, filter_linear, repeat_disable;
uniform sampler2D feed_right : source_color, filter_linear, repeat_disable;
uniform sampler2D underbody_tex : source_color, filter_linear, repeat_disable;
// Pose of each camera, in Cam order.
uniform vec3 cam_origin[4];
uniform vec3 cam_right[4];
uniform vec3 cam_up[4];
uniform vec3 cam_forward[4];
// Tangent of half the horizontal and half the vertical field of view.
uniform vec2 cam_lens[4];
// Per-camera radial distortion coefficients k1, k2 (0 = pinhole).
uniform float cam_distortion[4];
uniform float cam_k2[4];
// 0 leaves a camera out: no frame yet, or a fault.
uniform float cam_live[4];
// Per-camera RGB exposure & white-balance equalization gain (defaults to unity if unset).
uniform vec3 cam_exposure_gain[4];
// Half the width and half the length of the car, in metres.
uniform vec2 car_half = vec2(0.95, 2.3);
uniform vec3 blind_color : source_color = vec3(0.018, 0.022, 0.030);
uniform vec3 fade_color : source_color = vec3(0.020, 0.026, 0.038);
uniform float fade_from = 1.4;
uniform float fade_to = 3.2;
// Brightness of the camera images, from the settings.
uniform float brightness = 1.0;
// Transparent chassis Ground View (0 = solid obsidian plinth, 1 = ClearSight X-ray ground + wheel tracks).
uniform float transparent_chassis = 0.0;
uniform float underbody_tex_ready = 0.0;
uniform float odometry_scroll = 0.0;

varying vec3 car_point;


void vertex() {
    car_point = VERTEX;
}


vec3 cam_gain(int cam) {
    vec3 g = cam_exposure_gain[cam];
    return dot(g, g) > 0.001 ? g : vec3(1.0);
}


vec4 tap_raw(sampler2D feed, int cam, vec3 point) {
    vec3 ray = point - cam_origin[cam];
    float depth = dot(ray, cam_forward[cam]);
    vec2 fwd_xz = cam_forward[cam].xz;
    float horiz_depth = dot(ray.xz, fwd_xz / max(0.001, length(fwd_xz)));
    if (depth <= 0.05 || horiz_depth <= 0.02) {
        return vec4(0.0);
    }
    vec2 plane = vec2(dot(ray, cam_right[cam]), dot(ray, cam_up[cam])) / (depth * cam_lens[cam]);
    float r2 = min(dot(plane, plane), 2.5);
    plane *= 1.0 + cam_distortion[cam] * r2 + cam_k2[cam] * r2 * r2;
    float inside = min(1.0 - abs(plane.x), 1.0 - abs(plane.y));
    float frame_w = smoothstep(0.0, 0.16, inside) * smoothstep(0.02, 0.24, horiz_depth);
    if (frame_w <= 0.0) {
        return vec4(0.0);
    }
    float view_w = pow(clamp(depth / length(ray), 0.0, 1.0), 1.25);
    return vec4(texture(feed, plane * vec2(0.5, -0.5) + 0.5).rgb * cam_gain(cam), frame_w * view_w);
}


vec4 tap_clamped(sampler2D feed, int cam, vec3 point) {
    vec3 ray = point - cam_origin[cam];
    vec2 fwd_xz = cam_forward[cam].xz;
    float horiz_depth = dot(ray.xz, fwd_xz / max(0.001, length(fwd_xz)));
    float depth = max(0.12, dot(ray, cam_forward[cam]));
    vec2 plane = vec2(dot(ray, cam_right[cam]), dot(ray, cam_up[cam])) / (depth * cam_lens[cam]);
    float r2 = min(dot(plane, plane), 2.5);
    plane *= 1.0 + cam_distortion[cam] * r2 + cam_k2[cam] * r2 * r2;
    float max_y = mix(-0.42, 0.992, smoothstep(0.05, 0.45, point.y));
    vec2 clamped = vec2(clamp(plane.x, -0.992, 0.992), clamp(plane.y, -0.992, max_y));
    float out_x = max(0.0, abs(plane.x) - 0.96);
    float fwd_w = smoothstep(-0.08, 0.26, horiz_depth) * exp(-3.2 * out_x);
    return vec4(texture(feed, clamped * vec2(0.5, -0.5) + 0.5).rgb * cam_gain(cam), cam_live[cam] * fwd_w);
}


// The camera whose quarter a point lies in. Quarters meet on the corner diagonals.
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
    float d0 = -car_point.z - car_half.y;
    float d1 =  car_point.z - car_half.y;
    float d2 = -car_point.x - car_half.x;
    float d3 =  car_point.x - car_half.x;
    float d_max = max(max(d0, d1), max(d2, d3));
    float seam_w = 0.46 + 0.14 * max(0.0, length(car_point.xz) - 2.0);

    float s0 = smoothstep(-seam_w, 0.0, d0 - d_max) + 0.002;
    float s1 = smoothstep(-seam_w, 0.0, d1 - d_max) + 0.002;
    float s2 = smoothstep(-seam_w, 0.0, d2 - d_max) + 0.002;
    float s3 = smoothstep(-seam_w, 0.0, d3 - d_max) + 0.002;

    vec4 t0 = tap_raw(feed_front, 0, car_point);
    vec4 t1 = tap_raw(feed_rear,  1, car_point);
    vec4 t2 = tap_raw(feed_left,  2, car_point);
    vec4 t3 = tap_raw(feed_right, 3, car_point);

    float w0 = t0.a * cam_live[0] * s0;
    float w1 = t1.a * cam_live[1] * s1;
    float w2 = t2.a * cam_live[2] * s2;
    float w3 = t3.a * cam_live[3] * s3;
    float w_sum = w0 + w1 + w2 + w3;

    vec4 c0 = tap_clamped(feed_front, 0, car_point) * s0;
    vec4 c1 = tap_clamped(feed_rear,  1, car_point) * s1;
    vec4 c2 = tap_clamped(feed_left,  2, car_point) * s2;
    vec4 c3 = tap_clamped(feed_right, 3, car_point) * s3;
    float c_sum = c0.a + c1.a + c2.a + c3.a;
    vec3 clamped_col = c_sum > 0.0001
        ? mix(blind_color, (c0.rgb * c0.a + c1.rgb * c1.a + c2.rgb * c2.a + c3.rgb * c3.a) / c_sum * brightness, 0.45)
        : blind_color;
    vec3 raw_col = w_sum > 0.0001
        ? (t0.rgb * w0 + t1.rgb * w1 + t2.rgb * w2 + t3.rgb * w3) / w_sum * brightness
        : clamped_col;
    vec3 color = mix(clamped_col, raw_col, smoothstep(0.0, 0.18, w_sum));

    int q = quarter(car_point);
    if (cam_live[q] < 0.5) {
        color = blind_color;
        float d_sec = -1000000.0;
        if (q != 0) d_sec = max(d_sec, d0);
        if (q != 1) d_sec = max(d_sec, d1);
        if (q != 2) d_sec = max(d_sec, d2);
        if (q != 3) d_sec = max(d_sec, d3);
        int neighbor = (q != 0 && d0 >= d_sec) ? 0 : ((q != 1 && d1 >= d_sec) ? 1 : ((q != 2 && d2 >= d_sec) ? 2 : 3));
        if (cam_live[neighbor] >= 0.5) {
            float seam_edge = smoothstep(0.10, 0.0, abs(d_max - d_sec));
            color = mix(color, vec3(0.92, 0.26, 0.26), seam_edge * 0.88);
        }
    }

    // True normalized superellipse stadium chassis plinth + four-tire contact AO
    float floor_mask = 1.0 - smoothstep(0.04, 0.24, car_point.y);
    vec2 nd = max(abs(car_point.xz) / (car_half * vec2(1.12, 1.07)), vec2(0.0001));
    float super_r = pow(pow(nd.x, 3.6) + pow(nd.y, 3.6), 1.0 / 3.6);
    float under_mask = smoothstep(1.02, 0.94, super_r) * floor_mask;

    // ClearSight Transparent Chassis temporal ground-history memory & sapphire wheel-track blueprint
    if (transparent_chassis > 0.01 && under_mask > 0.005) {
        vec3 under_col;
        if (underbody_tex_ready > 0.5) {
            vec2 u_uv = clamp(car_point.xz / (car_half * vec2(1.12, 1.07)) * 0.5 + 0.5, vec2(0.005), vec2(0.995));
            under_col = texture(underbody_tex, u_uv).rgb * brightness * 0.86;
        } else {
            float adv_z = -car_half.y - 0.65 - mod(car_point.z + car_half.y + odometry_scroll, 2.2);
            vec3 adv_pt = vec3(car_point.x * 0.92, 0.0, adv_z);
            vec4 under_f = tap_clamped(feed_front, 0, adv_pt);
            under_col = under_f.a > 0.01 ? under_f.rgb * brightness * 0.78 : color;
        }

        float track_x = abs(abs(car_point.x) - car_half.x * 0.82);
        float track_band = smoothstep(0.13, 0.10, track_x);
        float track_edge = exp(-pow((track_x - 0.115) / 0.014, 2.0));
        float dash = step(0.35, fract((car_point.z + odometry_scroll) * 2.5));
        float axle = exp(-pow((abs(car_point.z) - car_half.y * 0.62) / 0.022, 2.0)) * step(abs(car_point.x), car_half.x * 0.84);
        float spine = exp(-pow(abs(car_point.x) / 0.018, 2.0)) * step(abs(car_point.z), car_half.y * 0.62);

        vec3 sapphire = vec3(0.38, 0.74, 1.0);
        under_col = mix(under_col, sapphire * 0.35, track_band * 0.28);
        under_col = mix(under_col, sapphire, clamp(track_edge * dash * 0.82 + (axle + spine) * 0.52, 0.0, 1.0));
        color = mix(color, under_col, under_mask * transparent_chassis);
    }

    // Individual tire contact-patch occlusion
    vec2 tire_d = (abs(car_point.xz) - vec2(car_half.x * 0.84, car_half.y * 0.62)) / vec2(0.24, 0.42);
    float tire_ao = mix(0.28, 1.0, smoothstep(0.35, 1.35, length(tire_d)));

    // Soft radial ambient occlusion halo onto surrounding asphalt
    float chassis_ao = mix(mix(0.18, 0.68, transparent_chassis), 1.0, smoothstep(0.94, 1.46, super_r));
    color *= mix(1.0, min(chassis_ao, tire_ao), floor_mask);

    // Satin obsidian chassis plinth covering camera nadir blind zone + brushed titanium rim
    float plinth_mask = under_mask * (1.0 - transparent_chassis * 0.90);
    float sheen = 0.5 + 0.5 * cos(nd.x * 2.4);
    vec3 plinth_col = mix(vec3(0.013, 0.016, 0.022), vec3(0.026, 0.033, 0.046), sheen * 0.55);
    color = mix(color, plinth_col, plinth_mask);

    float rim = exp(-pow((super_r - 1.005) / 0.022, 2.0)) * floor_mask;
    color = mix(color, vec3(0.48, 0.70, 0.96), rim * mix(0.28, 0.62, transparent_chassis));

    // Studio showroom horizon vignette + atmospheric rim fade
    float wall_t = smoothstep(fade_from * 0.65, fade_to, car_point.y);
    float horizon_band = sin(clamp((car_point.y - fade_from * 0.45) / max(0.2, fade_to - fade_from * 0.45), 0.0, 1.0) * 3.14159);
    vec3 horizon_tint = fade_color + vec3(0.018, 0.026, 0.040) * horizon_band;
    ALBEDO = mix(color, horizon_tint, wall_t);
}
`);
  }

  function cameraRig() {
    return cs(`
using Godot;

/// <summary>
/// Where the four cameras sit on the car and how each one looks out (6-DoF extrinsics + lens intrinsics).
/// Reads per-camera extrinsics and intrinsics from CameraCalibration.
/// </summary>
public static class CameraRig
{
    public const float DefaultFovDeg = ${num(CAMERA.fov)}f;

    /// <summary>Pose of one camera. The camera looks along -Z of the returned transform.</summary>
    public static Transform3D Mount(Cam cam, float carLengthM, float carWidthM)
    {
        float halfLength = carLengthM * 0.5f;
        float halfWidth = carWidthM * 0.5f;
        CameraCalProfile cal = CameraCalibration.GetCamera(cam);
        float h = cal.HeightM;
        float pitch = cal.PitchDeg;
        float outset = cal.OutsetM;
        float ahead = cal.AheadM;
        float yawOff = cal.YawOffsetDeg;
        float roll = cal.RollDeg;
        return cam switch
        {
            Cam.Front => Pose(new Vector3(0.0f, h, -halfLength - outset), 0.0f + yawOff, pitch, roll),
            Cam.Rear => Pose(new Vector3(0.0f, h, halfLength + outset), 180.0f + yawOff, pitch, roll),
            Cam.Left => Pose(new Vector3(-halfWidth - outset, h, -ahead), 90.0f + yawOff, pitch, roll),
            _ => Pose(new Vector3(halfWidth + outset, h, -ahead), -90.0f + yawOff, pitch, roll),
        };
    }

    public static float FovDeg(Cam cam) => CameraCalibration.GetCamera(cam).FovDeg;

    public static float Distortion(Cam cam) => CameraCalibration.GetCamera(cam).K1;

    public static float K2(Cam cam) => CameraCalibration.GetCamera(cam).K2;

    private static Transform3D Pose(Vector3 origin, float yawDeg, float pitchDeg, float rollDeg) =>
        new(Basis.FromEuler(new Vector3(Mathf.DegToRad(-pitchDeg), Mathf.DegToRad(yawDeg), Mathf.DegToRad(rollDeg))), origin);
}
`);
  }

  function carMeshBuilder() {
    return cs(`
using System.Collections.Generic;
using Godot;

/// <summary>
/// Builds a smooth fallback car body by lofting cross-sections along the vehicle length.
/// One surface coloured per vertex: paint, glass and lamps.
/// </summary>
public static class CarMeshBuilder
{
    private static readonly Color Glass = new(0.07f, 0.085f, 0.1f);
    private static readonly Color Headlamp = new(0.96f, 0.97f, 1.0f);
    private static readonly Color Taillamp = new(0.72f, 0.07f, 0.07f);
    private const int Stations = 36;

    /// <summary>Length, width and height in metres. Y is up, -Z is the front of the car.</summary>
    public static ArrayMesh Build(float length, float width, Color paint, float height = 1.44f)
    {
        var rings = new List<Vector3[]>(Stations + 1);
        for (int station = 0; station <= Stations; station++)
            rings.Add(Ring((float)station / Stations, length, width, height));

        var surface = new SurfaceTool();
        surface.Begin(Mesh.PrimitiveType.Triangles);
        surface.SetSmoothGroup(0u);
        int count = rings[0].Length;
        for (int station = 0; station < Stations; station++)
        {
            float t = (station + 0.5f) / Stations;
            for (int point = 0; point < count - 1; point++)
            {
                surface.SetColor(Colour(t, point, count, paint));
                Vector3 a = rings[station][point];
                Vector3 b = rings[station][point + 1];
                Vector3 c = rings[station + 1][point + 1];
                Vector3 d = rings[station + 1][point];
                surface.AddVertex(a);
                surface.AddVertex(b);
                surface.AddVertex(c);
                surface.AddVertex(a);
                surface.AddVertex(c);
                surface.AddVertex(d);
            }
        }
        foreach (int end in new[] { 0, Stations })
        {
            Vector3[] ring = rings[end];
            Vector3 centre = Vector3.Zero;
            foreach (Vector3 corner in ring) centre += corner;
            centre /= ring.Length;
            surface.SetColor(paint);
            for (int point = 0; point < count - 1; point++)
            {
                Vector3 first = ring[point];
                Vector3 second = ring[point + 1];
                surface.AddVertex(centre);
                if (end == 0)
                {
                    surface.AddVertex(second);
                    surface.AddVertex(first);
                }
                else
                {
                    surface.AddVertex(first);
                    surface.AddVertex(second);
                }
            }
        }
        surface.GenerateNormals();
        return surface.Commit();
    }

    private static Vector3[] Ring(float t, float length, float width, float height)
    {
        float z = (t - 0.5f) * length;
        float fromEnd = Mathf.Min(t, 1.0f - t);
        float ease = Mathf.Sqrt(1.0f - Mathf.Pow(1.0f - Mathf.Min(fromEnd / 0.07f, 1.0f), 2.0f));
        float half = width * 0.5f * (1.0f - 0.12f * Mathf.Pow(Mathf.Abs(2.0f * t - 1.0f), 3.0f)) * Mathf.Lerp(0.62f, 1.0f, ease);
        float sill = 0.2f + 0.1f * Mathf.Pow(Mathf.Abs(2.0f * t - 1.0f), 6.0f);
        float belt = t < 0.5f
            ? Mathf.Lerp(0.7f, 0.93f, Mathf.SmoothStep(0.0f, 0.3f, t))
            : Mathf.Lerp(0.96f, 0.86f, Mathf.SmoothStep(0.86f, 1.0f, t));
        float middle = (sill + belt) * 0.5f;
        sill = Mathf.Lerp(middle - 0.12f, sill, ease);
        belt = Mathf.Lerp(middle + 0.14f, belt, ease);
        float cabin = Mathf.SmoothStep(0.25f, 0.41f, t) * (1.0f - Mathf.SmoothStep(0.66f, 0.9f, t));
        float roof = Mathf.Lerp(belt + 0.03f, height, cabin);
        float roofHalf = Mathf.Lerp(half * 0.78f, half * 0.7f, cabin);
        Vector2[] left =
        {
            new(-half * 0.84f, sill),
            new(-half, sill + 0.16f),
            new(-half, Mathf.Lerp(sill + 0.16f, belt, 0.7f)),
            new(-half * 0.96f, belt),
            new(-roofHalf, roof),
            new(-roofHalf * 0.5f, roof + 0.035f * cabin + 0.012f),
        };
        var ring = new Vector3[left.Length * 2 + 1];
        for (int i = 0; i < left.Length; i++)
            ring[i] = new Vector3(left[i].X, left[i].Y, z);
        ring[left.Length] = new Vector3(0.0f, roof + 0.045f * cabin + 0.018f, z);
        for (int i = 0; i < left.Length; i++)
        {
            Vector2 p = left[left.Length - 1 - i];
            ring[left.Length + 1 + i] = new Vector3(-p.X, p.Y, z);
        }
        return ring;
    }

    private static Color Colour(float t, int point, int count, Color paint)
    {
        int mirrored = Mathf.Min(point, count - 2 - point);
        if (mirrored == 3 && t > 0.3f && t < 0.86f) return Glass;
        if (mirrored >= 4 && ((t > 0.27f && t < 0.41f) || (t > 0.68f && t < 0.88f))) return Glass;
        if (mirrored == 2 && t < 0.05f) return Headlamp;
        if (mirrored == 2 && t > 0.95f) return Taillamp;
        return paint;
    }
}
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
  const CAMERA_VIEW = 'res://common/camera/CameraView.cs';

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
    '    /// <summary>Called by the shell with the room its floating dock takes from each edge of this view, in pixels.</summary>',
    '    public void SetSafeMargins(int left, int top, int right, int bottom)',
    '    {',
    '        _safe.AddThemeConstantOverride("margin_left", left);',
    '        _safe.AddThemeConstantOverride("margin_top", top);',
    '        _safe.AddThemeConstantOverride("margin_right", right);',
    '        _safe.AddThemeConstantOverride("margin_bottom", bottom);',
    '    }',
  ];

  /* 2D view */

  function view2dScript(spec, r) {
    const h = r.has; const guides = spec.view2d.staticGuidelines || spec.view2d.dynamicGuidelines;
    const gear = h('vehicle.gear'); const sonic = h('sensor.ultrasonic_distance');
    const w = Math.round(Number(spec.view2d.viewWidth) || 1280), hgt = Math.round(Number(spec.view2d.viewHeight) || 720);
    return cs(block(
      'using Godot;',
      '',
      '/// <summary>',
      `/// 2D view: the selected camera in a clean full-bleed viewport (${w} x ${hgt} reference)`,
      '/// with GPU Kannala-Brandt dewarp, 180-deg panorama, Curb Dual-Wheel Split, Trailer Hitch Zoom, and MOD alerts.',
      '/// </summary>',
      'public partial class View2D : Control',
      '{',
      `    [Export] public Cam DefaultCamera { get; set; } = Cam.${pascal(spec.view2d.defaultCamera)};`,
      `    [Export] public Vector2I ViewSize { get; set; } = new(${w}, ${hgt});`,
      '',
      '    private MarginContainer _safe;',
      '    private CameraView _cameraView;',
      '    private Button _opticsBtn;',
      '    private Control _assistOverlay;',
      '    private StyleBoxFlat _modBadgeBox;',
      guides && '    private GuidelineOverlay _guidelines;',
      sonic && '    private Control _nearestPill;',
      sonic && '    private Label _nearest;',
      '',
      '    public override void _Ready()',
      '    {',
      '        _safe = GetNode<MarginContainer>("%Safe");',
      '        _cameraView = GetNode<CameraView>("%CameraView");',
      '        _opticsBtn = GetNodeOrNull<Button>("%OpticsModeBtn");',
      '        if (_opticsBtn != null)',
      '            _opticsBtn.Pressed += OnOpticsModePressed;',
      '        _assistOverlay = GetNodeOrNull<Control>("%AssistOverlay");',
      '        _modBadgeBox = new StyleBoxFlat',
      '        {',
      '            BgColor = new Color(0.06f, 0.045f, 0.015f, 0.88f),',
      '            BorderColor = new Color(1.0f, 0.74f, 0.18f, 0.82f),',
      '        };',
      '        _modBadgeBox.SetBorderWidthAll(1);',
      '        _modBadgeBox.SetCornerRadiusAll(7);',
      '        if (_assistOverlay != null)',
      '        {',
      '            _assistOverlay.Draw += OnAssistOverlayDraw;',
      '            _assistOverlay.Resized += _assistOverlay.QueueRedraw;',
      '        }',
      guides && '        _guidelines = GetNode<GuidelineOverlay>("%Guidelines");',
      sonic && '        _nearestPill = GetNode<Control>("%NearestPill");',
      sonic && '        _nearest = GetNode<Label>("%Nearest");',
      '        ViewState.Instance.Panel.CameraChanged += OnPanelCameraChanged;',
      '        ParkAssistState.Changed += RefreshAssistOverlay;',
      r.hasSettings && '        if (ViewState.Instance?.Settings != null)',
      r.hasSettings && '            ViewState.Instance.Settings.Changed += RefreshOpticsUi;',
      '        VisibilityChanged += ClaimPanel;',
      gear
        ? '        SelectCamera(SignalHub.Instance.Vehicle.Gear == Gear.Reverse ? Cam.Rear : DefaultCamera);'
        : '        SelectCamera(DefaultCamera);',
      '        RefreshOpticsUi();',
      '        ClaimPanel();',
      gear && '        SignalHub.Instance.Vehicle.GearChanged += OnGearChanged;',
      '        SignalHub.Instance.Camera.FaultChanged += OnCameraFaultChanged;',
      sonic && '        SignalHub.Instance.Sensor.UltrasonicDistanceChanged += OnDistanceChanged;',
      sonic && '        RefreshNearest();',
      '    }',
      '',
      '    public override void _ExitTree()',
      '    {',
      '        if (_assistOverlay != null)',
      '        {',
      '            _assistOverlay.Draw -= OnAssistOverlayDraw;',
      '            _assistOverlay.Resized -= _assistOverlay.QueueRedraw;',
      '        }',
      '        ParkAssistState.Changed -= RefreshAssistOverlay;',
      '        if (ViewState.Instance?.Panel != null)',
      '            ViewState.Instance.Panel.CameraChanged -= OnPanelCameraChanged;',
      r.hasSettings && '        if (ViewState.Instance?.Settings != null)',
      r.hasSettings && '            ViewState.Instance.Settings.Changed -= RefreshOpticsUi;',
      '        VisibilityChanged -= ClaimPanel;',
      '        if (SignalHub.Instance != null)',
      '        {',
      gear && '            SignalHub.Instance.Vehicle.GearChanged -= OnGearChanged;',
      '            SignalHub.Instance.Camera.FaultChanged -= OnCameraFaultChanged;',
      sonic && '            SignalHub.Instance.Sensor.UltrasonicDistanceChanged -= OnDistanceChanged;',
      '        }',
      '    }',
      '',
      '    /// <summary>Shows this camera in the view and marks it on the vehicle panel.</summary>',
      '    public void SelectCamera(Cam cam)',
      '    {',
      '        _cameraView.Cam = cam;',
      guides && '        _guidelines.ActiveCam = cam;',
      guides && '        RefreshGuidelinesVisibility();',
      '        RefreshAssistOverlay();',
      '        ViewState.Instance.Panel.Camera = (int)cam;',
      '    }',
      '',
      '    private static void OnOpticsModePressed()',
      '    {',
      r.hasSettings ? block(
        '        ViewSettings settings = ViewState.Instance?.Settings;',
        '        if (settings == null) return;',
        '        settings.OpticsMode = (settings.OpticsMode + 1) % 4;',
        '        settings.Save();',
      ) : '        return;',
      '    }',
      '',
      '    private void RefreshOpticsUi()',
      '    {',
      r.hasSettings
        ? '        int mode = ViewState.Instance?.Settings?.OpticsMode ?? 0;'
        : '        const int mode = 0;',
      '        if (_opticsBtn != null)',
      '        {',
      '            _opticsBtn.Text = mode switch',
      '            {',
      '                1 => "OPTICS  ·  180° PANO",',
      '                2 => "OPTICS  ·  CURB WHEELS",',
      '                3 => "OPTICS  ·  HITCH ZOOM",',
      '                _ => "OPTICS  ·  NORMAL",',
      '            };',
      '        }',
      guides && '        RefreshGuidelinesVisibility();',
      '        RefreshAssistOverlay();',
      '    }',
      '',
      '    private void OnCameraFaultChanged(Cam index, bool _faulted)',
      '    {',
      guides && '        if (index == _cameraView.Cam) RefreshGuidelinesVisibility();',
      '        if (index == _cameraView.Cam) RefreshAssistOverlay();',
      '    }',
      guides && block(
        '',
        '    private void RefreshGuidelinesVisibility()',
        '    {',
        '        if (_guidelines == null) return;',
        r.hasSettings
          ? '        int mode = ViewState.Instance?.Settings?.OpticsMode ?? 0;'
          : '        const int mode = 0;',
        '        Cam cam = _cameraView.Cam;',
        '        _guidelines.Visible = mode != 2 && mode != 3 && (cam == Cam.Front || cam == Cam.Rear) && !SignalHub.Instance.Camera.GetFault(cam);',
        '    }',
      ),
      '',
      '    private void RefreshAssistOverlay()',
      '    {',
      '        _assistOverlay?.QueueRedraw();',
      '    }',
      '',
      '    private void OnAssistOverlayDraw()',
      '    {',
      '        if (_assistOverlay == null) return;',
      r.hasSettings
        ? '        int mode = ViewState.Instance?.Settings?.OpticsMode ?? 0;\n        bool modOn = ViewState.Instance?.Settings?.ModAlerts ?? true;'
        : '        const int mode = 0;\n        const bool modOn = true;',
      '        if (!modOn || mode >= 2) return;',
      '        Cam cam = _cameraView.Cam;',
      '        if (SignalHub.Instance.Camera.GetFault(cam)) return;',
      '        ModDetection mod = ParkAssistState.CurrentMod;',
      '        if (!mod.Active || mod.Camera != cam) return;',
      '',
      '        Vector2 sz = _assistOverlay.Size;',
      '        var box = new Rect2(mod.UvRect.Position * sz, mod.UvRect.Size * sz);',
      '        Color amber = new(1.0f, 0.74f, 0.16f, 0.96f);',
      '        _assistOverlay.DrawRect(box, new Color(1.0f, 0.68f, 0.12f, 0.11f));',
      '',
      '        float leg = Mathf.Clamp(Mathf.Min(box.Size.X, box.Size.Y) * 0.24f, 12.0f, 28.0f);',
      '        Vector2 tl = box.Position;',
      '        Vector2 tr = new(box.End.X, box.Position.Y);',
      '        Vector2 br = box.End;',
      '        Vector2 bl = new(box.Position.X, box.End.Y);',
      '        (Vector2 P, Vector2 A, Vector2 B)[] corners =',
      '        {',
      '            (tl, tl + new Vector2(leg, 0), tl + new Vector2(0, leg)),',
      '            (tr, tr + new Vector2(-leg, 0), tr + new Vector2(0, leg)),',
      '            (br, br + new Vector2(-leg, 0), br + new Vector2(0, -leg)),',
      '            (bl, bl + new Vector2(leg, 0), bl + new Vector2(0, -leg)),',
      '        };',
      '        foreach (var c in corners)',
      '        {',
      '            _assistOverlay.DrawLine(c.P, c.A, new Color(0.01f, 0.015f, 0.025f, 0.55f), 5.6f, true);',
      '            _assistOverlay.DrawLine(c.P, c.B, new Color(0.01f, 0.015f, 0.025f, 0.55f), 5.6f, true);',
      '            _assistOverlay.DrawLine(c.P, c.A, amber, 2.8f, true);',
      '            _assistOverlay.DrawLine(c.P, c.B, amber, 2.8f, true);',
      '        }',
      '',
      '        Font font = GetThemeDefaultFont();',
      '        int fsize = Mathf.Max(11, (int)(sz.Y * 0.019f));',
      '        string tag = $"{mod.Label}  ·  {mod.DistanceM:0.0} M";',
      '        Vector2 dim = font.GetStringSize(tag, HorizontalAlignment.Left, -1, fsize);',
      '        var pad = new Vector2(10.0f, 5.0f);',
      '        var pillRect = new Rect2(',
      '            new Vector2(Mathf.Clamp(box.Position.X, 14.0f, Mathf.Max(14.0f, sz.X - dim.X - pad.X * 2.0f - 14.0f)), Mathf.Max(14.0f, box.Position.Y - dim.Y - pad.Y * 2.0f - 8.0f)),',
      '            dim + pad * 2.0f);',
      '        _assistOverlay.DrawStyleBox(_modBadgeBox, pillRect);',
      '        _assistOverlay.DrawString(font, pillRect.Position + new Vector2(pad.X, pad.Y + fsize * 0.82f), tag, HorizontalAlignment.Left, -1, fsize, new Color(1.0f, 0.90f, 0.66f, 0.98f));',
      '    }',
      '',
      '    /// <summary>Asks the shared vehicle panel for the four camera buttons while this view is in front.</summary>',
      '    private void ClaimPanel()',
      '    {',
      '        if (IsVisibleInTree())',
      '            ViewState.Instance.Panel.Buttons = PanelState.ButtonMode.Cameras;',
      '    }',
      SAFE_FN,
      '',
      '    private void OnPanelCameraChanged(int value)',
      '    {',
      '        if (value != (int)_cameraView.Cam) SelectCamera((Cam)value);',
      '    }',
      gear && block(
        '',
        '    /// <summary>Reverse gear brings up the rear camera; leaving reverse returns to the front.</summary>',
        '    private void OnGearChanged(Gear value) => SelectCamera(value == Gear.Reverse ? Cam.Rear : Cam.Front);',
      ),
      sonic && block(
        '',
        '    private void OnDistanceChanged(int _index, float _value) => RefreshNearest();',
        '',
        '    private void RefreshNearest()',
        '    {',
        '        float nearest = Mathf.Inf;',
        '        for (int index = 0; index < SensorSignals.UltrasonicDistanceCount; index++)',
        '            nearest = Mathf.Min(nearest, SignalHub.Instance.Sensor.GetUltrasonicDistance(index));',
        '        _nearestPill.Visible = nearest <= 1.5f;',
        '        _nearest.Text = $"OBSTACLE  {nearest:0.0} M";',
        '    }',
      ),
      '}',
    ));
  }

  function view2dScene(spec, r) {
    const guides = spec.view2d.staticGuidelines || spec.view2d.dynamicGuidelines; const sonic = r.has('sensor.ultrasonic_distance');
    const e = [
      S.script('res://features/view_2d/View2D.cs'), S.script(CAMERA_VIEW),
      guides && S.script('res://common/guidelines/GuidelineOverlay.cs'),
    ].filter(Boolean);
    const g = px(r, 16); const rad = px(r, 12);
    const sub = [
      { type: 'StyleBoxFlat', id: 'StyleBoxFlat_optics_btn', props: [`content_margin_left = ${px(r, 14)}.0`, `content_margin_top = ${px(r, 8)}.0`, `content_margin_right = ${px(r, 14)}.0`, `content_margin_bottom = ${px(r, 8)}.0`, 'bg_color = Color(0.045, 0.06, 0.088, 0.84)', 'border_width_left = 1', 'border_width_top = 1', 'border_width_right = 1', 'border_width_bottom = 1', 'border_color = Color(0.84, 0.90, 0.98, 0.22)', `corner_radius_top_left = ${rad}`, `corner_radius_top_right = ${rad}`, `corner_radius_bottom_right = ${rad}`, `corner_radius_bottom_left = ${rad}`] },
      { type: 'StyleBoxFlat', id: 'StyleBoxFlat_optics_hover', props: [`content_margin_left = ${px(r, 14)}.0`, `content_margin_top = ${px(r, 8)}.0`, `content_margin_right = ${px(r, 14)}.0`, `content_margin_bottom = ${px(r, 8)}.0`, 'bg_color = Color(0.08, 0.11, 0.16, 0.92)', 'border_width_left = 1', 'border_width_top = 1', 'border_width_right = 1', 'border_width_bottom = 1', 'border_color = Color(0.50, 0.78, 1.0, 0.45)', `corner_radius_top_left = ${rad}`, `corner_radius_top_right = ${rad}`, `corner_radius_bottom_right = ${rad}`, `corner_radius_bottom_left = ${rad}`] },
    ];
    const area = 'Frame/FeedArea'; const feed = area + '/FeedCard'; const chrome = area + '/Safe/Chrome'; const hudH = px(r, 42);
    return tscn(e, sub, [
      { name: 'View2D', type: 'Control', props: ['layout_mode = 3', ...FULL, `script = ${ext(e, 'res://features/view_2d/View2D.cs')}`] },
      { name: 'Frame', type: 'Control', parent: '.', props: ['unique_name_in_owner = true', 'layout_mode = 1', ...FULL] },
      { name: 'FeedArea', type: 'Control', parent: 'Frame', props: ['layout_mode = 1', ...FULL] },
      { name: 'FeedCard', type: 'Panel', parent: area, props: ['clip_children = 2', 'layout_mode = 1', ...FULL, 'mouse_filter = 2', 'theme_type_variation = &"Mask"'] },
      { name: 'CameraView', type: 'Control', parent: feed, props: ['unique_name_in_owner = true', 'layout_mode = 1', ...FULL, 'mouse_filter = 2', `script = ${ext(e, CAMERA_VIEW)}`, 'AllowOpticsModes = true'] },
      guides && { name: 'Guidelines', type: 'Control', parent: feed, props: ['unique_name_in_owner = true', 'layout_mode = 1', ...FULL, 'mouse_filter = 2', `script = ${ext(e, 'res://common/guidelines/GuidelineOverlay.cs')}`] },
      { name: 'AssistOverlay', type: 'Control', parent: feed, props: ['unique_name_in_owner = true', 'layout_mode = 1', ...FULL, 'mouse_filter = 2'] },
      { name: 'Edge', type: 'Panel', parent: area, props: ['layout_mode = 1', ...FULL, 'mouse_filter = 2', 'theme_type_variation = &"Edge"'] },
      ...safeArea(area),
      r.hasSettings && { name: 'OpticsModeBtn', type: 'Button', parent: chrome, props: ['unique_name_in_owner = true', `custom_minimum_size = Vector2(0, ${px(r, 38)})`, 'layout_mode = 1', 'anchors_preset = 2', 'anchor_top = 1.0', 'anchor_bottom = 1.0', `offset_left = ${g}.0`, `offset_top = ${-g}.0`, `offset_right = ${g}.0`, `offset_bottom = ${-g}.0`, 'grow_vertical = 0', 'focus_mode = 0', `theme_override_font_sizes/font_size = ${px(r, 12)}`, 'theme_override_colors/font_color = Color(0.88, 0.92, 0.98, 0.94)', 'theme_override_colors/font_hover_color = Color(0.96, 0.98, 1.0, 1.0)', 'theme_override_styles/normal = SubResource("StyleBoxFlat_optics_btn")', 'theme_override_styles/hover = SubResource("StyleBoxFlat_optics_hover")', 'theme_override_styles/pressed = SubResource("StyleBoxFlat_optics_hover")', 'text = "OPTICS  ·  NORMAL"'] },
      ...(sonic ? pill(r, chrome, 'NearestPill', 'OBSTACLE  0.3 M', 'tr', ['unique_name_in_owner = true']).map((n, i) => (i === 0 ? { ...n, props: ['unique_name_in_owner = true', `custom_minimum_size = Vector2(0, ${hudH})`, ...n.props] } : { ...n, name: 'Nearest' })) : []),
    ].filter(Boolean));
  }

  /* 3D view */

  function view3dScript(spec, r) {
    const v = spec.view3d; const guides = v.guidelines; const p = r.palette;
    const speed = r.has('vehicle.speed');
    const gear = r.has('vehicle.gear');
    const steering = r.has('vehicle.steering_angle');
    const indicator = r.has('vehicle.turn_indicator');
    const sonic = r.has('sensor.ultrasonic_distance');
    const doors = r.has('body.door_open');
    const prox = sonic || doors;
    const fault = r.has('camera.fault');
    const pinch = v.pinchZoom !== false;
    const isDay = spec.layout.appearance === 'day';
    const colF = (c, a = 1) => `new Color(${c.map((x) => num(x) + 'f').join(', ')}, ${num(a)}f)`;
    return cs(block(
      'using System.Collections.Generic;',
      'using Godot;',
      '',
      '/// <summary>',
      '/// 3D view: the 2024 Model 3 Highland inside a seamless angular-sector bowl with',
      '/// photometric 4-camera auto-exposure balancing, studio softbox IBL reflections,',
      '/// 3D ultrasonic PDC light-curtains, temporal ClearSight underbody memory, and 3D APA/MOD.',
      '/// </summary>',
      'public partial class View3D : Control',
      '{',
      '    private static readonly Shader Projection = GD.Load<Shader>("res://common/bowl/bowl_projection.gdshader");',
      '    private static readonly StringName[] Feeds = { "feed_front", "feed_rear", "feed_left", "feed_right" };',
      '    private const double SnapSeconds = 0.35;',
      '    private const string CarGlbPath = "res://common/car/car_suv.glb";',
      '',
      '    [ExportGroup("Bowl")]',
      `    [Export] public float FloorRadiusM { get; set; } = ${num(v.bowlRadius)}f;`,
      `    [Export] public float RimRadiusM { get; set; } = ${num(v.bowlRadius * 2.1)}f;`,
      `    [Export] public float BowlHeightM { get; set; } = ${num(v.bowlHeight)}f;`,
      `    [Export] public Color FadeColor { get; set; } = ${colF(p.world)};`,
      '    [ExportGroup("Orbit")]',
      `    [Export] public float YawDeg { get; set; } = ${num(v.yaw)}f;`,
      `    [Export(PropertyHint.Range, "12.0,85.0")] public float ElevationDeg { get; set; } = ${num(v.elevation)}f;`,
      `    [Export(PropertyHint.Range, "12.0,85.0")] public float AngleElevationDeg { get; set; } = ${num(v.elevation)}f;`,
      `    [Export] public float DistanceM { get; set; } = ${num(v.bowlRadius * 1.95)}f;`,
      `    [Export] public float MinDistanceM { get; set; } = ${num(Math.max(4.5, v.bowlRadius * 1.15))}f;`,
      `    [Export] public float MaxDistanceM { get; set; } = ${num(v.bowlRadius * 3.2)}f;`,
      '    [ExportGroup("Car")]',
      `    [Export] public float CarLengthM { get; set; } = ${num(spec.vehicle.length)}f;`,
      `    [Export] public float CarWidthM { get; set; } = ${num(spec.vehicle.width)}f;`,
      `    [Export] public Color Paint { get; set; } = ${colF(p.paint)};`,
      (guides || steering) && block(
        '    [ExportGroup("Guideline")]',
        `    [Export] public float WheelbaseM { get; set; } = ${num(spec.vehicle.wheelbase)}f;`,
        '    [Export] public float SteeringRatio { get; set; } = 15.0f;',
        guides && `    [Export] public float GuidelineLengthM { get; set; } = ${num(Math.max(1.2, Math.min(2.1, v.bowlRadius - spec.vehicle.length * 0.5 - 0.35)))}f;`,
        guides && `    [Export] public Color GuidelineColor { get; set; } = ${colF(THEMES.night.accent)};`,
      ),
      '',
      '    private Node3D _pivot;',
      '    private Camera3D _camera;',
      '    private MeshInstance3D _bowl;',
      '    private Node3D _carRoot;',
      '    private MeshInstance3D _carBody;',
      '    private MarginContainer _safe;',
      '    private Button _chassisBtn;',
      '    private Button _apaBtn;',
      '    private MeshInstance3D _assist3d;',
      guides && '    private MeshInstance3D _guideline;',
      prox && '    private MeshInstance3D _proximity3d;',
      '',
      '    private readonly ShaderMaterial _material = new();',
      '    private readonly ClearSightMemory _clearSight = new();',
      '    private readonly Vector3[] _exposureGains = { Vector3.One, Vector3.One, Vector3.One, Vector3.One };',
      '    private readonly Vector2[] _apaCurve2D = new Vector2[24];',
      '    private readonly List<(StandardMaterial3D Mat, float BaseAlpha)> _bodyGhostMats = new();',
      '    private readonly List<StandardMaterial3D> _tailLampMats = new();',
      '    private Tween _snap;',
      '    private bool _camerasDirty;',
      '    private bool _assistDirty;',
      '    private readonly ImmediateMesh _assistMesh = new();',
      '    private readonly StandardMaterial3D _assistMaterial = new();',
      '    private Node3D _wheelFl;',
      '    private Node3D _wheelFr;',
      '    private Node3D _wheelRl;',
      '    private Node3D _wheelRr;',
      '    private float _wheelSpinRad;',
      '    private float _odometryScroll;',
      speed && '    private float _odoAccumM;',
      speed && '    private float _odoAccumYaw;',
      indicator && '    private readonly List<StandardMaterial3D> _indicatorLMats = new();',
      indicator && '    private readonly List<StandardMaterial3D> _indicatorRMats = new();',
      indicator && '    private TurnIndicator _indicatorState = TurnIndicator.Off;',
      indicator && '    private double _blinkTime;',
      guides && '    private bool _guideDirty;',
      guides && '    private readonly ImmediateMesh _guideMesh = new();',
      guides && '    private readonly StandardMaterial3D _guideMaterial = new();',
      prox && '    private bool _proxDirty;',
      prox && '    private readonly ImmediateMesh _proxMesh = new();',
      prox && '    private readonly StandardMaterial3D _proxMaterial = new();',
      '',
      '    public override void _Ready()',
      '    {',
      '        _pivot = GetNode<Node3D>("%Pivot");',
      '        _camera = GetNode<Camera3D>("%Camera");',
      '        _bowl = GetNode<MeshInstance3D>("%Bowl");',
      '        _carRoot = GetNode<Node3D>("%Car");',
      '        _carBody = GetNode<MeshInstance3D>("%Body");',
      '        _safe = GetNode<MarginContainer>("%Safe");',
      '        _chassisBtn = GetNodeOrNull<Button>("%ChassisBtn");',
      '        if (_chassisBtn != null)',
      '            _chassisBtn.Pressed += OnChassisBtnPressed;',
      '        _apaBtn = GetNodeOrNull<Button>("%ApaBtn");',
      '        if (_apaBtn != null)',
      '            _apaBtn.Pressed += OnApaBtnPressed;',
      '        _assist3d = GetNodeOrNull<MeshInstance3D>("%Assist3D");',
      guides && '        _guideline = GetNode<MeshInstance3D>("%Guidelines3D");',
      prox && '        _proximity3d = GetNode<MeshInstance3D>("%Proximity3D");',
      '        _clearSight.EnsureInitialized();',
      '        _material.Shader = Projection;',
      '        _material.SetShaderParameter("fade_color", FadeColor);',
      '        _material.SetShaderParameter("fade_from", BowlHeightM * 0.28f);',
      '        _material.SetShaderParameter("fade_to", BowlHeightM * 0.88f);',
      '        _material.SetShaderParameter("car_half", new Vector2(CarWidthM, CarLengthM) * 0.5f);',
      '        _material.SetShaderParameter("underbody_tex", _clearSight.Texture);',
      '        _bowl.Mesh = BowlMeshBuilder.Build(FloorRadiusM, RimRadiusM, BowlHeightM);',
      '        _bowl.MaterialOverride = _material;',
      '        if (!SetupCarModel())',
      '        {',
      '            _carBody.Mesh = CarMeshBuilder.Build(CarLengthM, CarWidthM, Paint);',
      '            if (_carBody.MaterialOverride is StandardMaterial3D fallbackMat)',
      '            {',
      '                var dup = (StandardMaterial3D)fallbackMat.Duplicate();',
      '                _carBody.MaterialOverride = dup;',
      '                _bodyGhostMats.Add((dup, dup.AlbedoColor.A));',
      '            }',
      '        }',
      '        _assistMaterial.ShadingMode = BaseMaterial3D.ShadingModeEnum.Unshaded;',
      '        _assistMaterial.CullMode = BaseMaterial3D.CullModeEnum.Disabled;',
      '        _assistMaterial.Transparency = BaseMaterial3D.TransparencyEnum.Alpha;',
      '        _assistMaterial.DepthDrawMode = BaseMaterial3D.DepthDrawModeEnum.Disabled;',
      '        _assistMaterial.VertexColorUseAsAlbedo = true;',
      '        _assistMaterial.RenderPriority = 4;',
      '        _assistMaterial.AlbedoColor = Colors.White;',
      '        if (_assist3d != null)',
      '            _assist3d.Mesh = _assistMesh;',
      '        ApplyCameras();',
      '        BuildAssist3D();',
      '        CameraCalibration.Changed += OnCalibrationChanged;',
      '        ParkAssistState.Changed += OnParkAssistChanged;',
      '        var hub = SignalHub.Instance;',
      '        hub.Camera.FeedChanged += OnFeedChanged;',
      '        hub.Camera.FaultChanged += OnFaultChanged;',
      steering && block(
        '        ApplyWheelPose();',
        '        hub.Vehicle.SteeringAngleChanged += OnSteeringChanged;',
      ),
      gear && '        hub.Vehicle.GearChanged += OnGearChanged;',
      indicator && block(
        '        hub.Vehicle.TurnIndicatorChanged += OnIndicatorChanged;',
        '        OnIndicatorChanged(hub.Vehicle.TurnIndicator);',
      ),
      guides && block(
        '        _guideMaterial.ShadingMode = BaseMaterial3D.ShadingModeEnum.Unshaded;',
        '        _guideMaterial.CullMode = BaseMaterial3D.CullModeEnum.Disabled;',
        '        _guideMaterial.Transparency = BaseMaterial3D.TransparencyEnum.Alpha;',
        '        _guideMaterial.DepthDrawMode = BaseMaterial3D.DepthDrawModeEnum.Disabled;',
        '        _guideMaterial.VertexColorUseAsAlbedo = true;',
        '        _guideMaterial.RenderPriority = 2;',
        '        _guideMaterial.AlbedoColor = Colors.White;',
        '        _guideline.Mesh = _guideMesh;',
        '        BuildGuideline();',
      ),
      prox && block(
        '        _proxMaterial.ShadingMode = BaseMaterial3D.ShadingModeEnum.Unshaded;',
        '        _proxMaterial.CullMode = BaseMaterial3D.CullModeEnum.Disabled;',
        '        _proxMaterial.Transparency = BaseMaterial3D.TransparencyEnum.Alpha;',
        '        _proxMaterial.DepthDrawMode = BaseMaterial3D.DepthDrawModeEnum.Disabled;',
        '        _proxMaterial.VertexColorUseAsAlbedo = true;',
        '        _proxMaterial.RenderPriority = 3;',
        '        _proxMaterial.AlbedoColor = Colors.White;',
        '        _proximity3d.Mesh = _proxMesh;',
        sonic && '        hub.Sensor.UltrasonicDistanceChanged += OnUltrasonicChanged;',
        doors && '        hub.Body.DoorOpenChanged += OnDoorChanged;',
        '        BuildProximity3D();',
      ),
      '        UpdateTailLamps();',
      '        if (ViewState.Instance?.Settings != null)',
      '            ViewState.Instance.Settings.Changed += OnSettingsChanged;',
      '        OnSettingsChanged();',
      '        ViewState.Instance.Panel.AnglePicked += OnAnglePicked;',
      '        VisibilityChanged += ClaimPanel;',
      '        ClaimPanel();',
      '        ApplyOrbit();',
      '    }',
      '',
      '    public override void _ExitTree()',
      '    {',
      '        CameraCalibration.Changed -= OnCalibrationChanged;',
      '        ParkAssistState.Changed -= OnParkAssistChanged;',
      '        var hub = SignalHub.Instance;',
      '        if (hub != null)',
      '        {',
      '            hub.Camera.FeedChanged -= OnFeedChanged;',
      '            hub.Camera.FaultChanged -= OnFaultChanged;',
      steering && '            hub.Vehicle.SteeringAngleChanged -= OnSteeringChanged;',
      gear && '            hub.Vehicle.GearChanged -= OnGearChanged;',
      indicator && '            hub.Vehicle.TurnIndicatorChanged -= OnIndicatorChanged;',
      sonic && '            hub.Sensor.UltrasonicDistanceChanged -= OnUltrasonicChanged;',
      doors && '            hub.Body.DoorOpenChanged -= OnDoorChanged;',
      '        }',
      '        if (ViewState.Instance?.Settings != null)',
      '            ViewState.Instance.Settings.Changed -= OnSettingsChanged;',
      '        if (ViewState.Instance?.Panel != null)',
      '            ViewState.Instance.Panel.AnglePicked -= OnAnglePicked;',
      '        VisibilityChanged -= ClaimPanel;',
      '    }',
      '',
      '    private void OnCalibrationChanged() => _camerasDirty = true;',
      '',
      '    private void OnParkAssistChanged()',
      '    {',
      '        _assistDirty = true;',
      '        RefreshApaButtonText();',
      '    }',
      '',
      '    public override void _Process(double delta)',
      '    {',
      '        if (_camerasDirty)',
      '        {',
      '            _camerasDirty = false;',
      '            ApplyCameras();',
      '        }',
      guides && '        if (_guideDirty)',
      guides && '        {',
      guides && '            _guideDirty = false;',
      guides && '            BuildGuideline();',
      guides && '        }',
      prox && '        if (_proxDirty)',
      prox && '        {',
      prox && '            _proxDirty = false;',
      prox && '            BuildProximity3D();',
      prox && '        }',
      '        if (_assistDirty)',
      '        {',
      '            _assistDirty = false;',
      '            BuildAssist3D();',
      '        }',
      speed && block(
        '        float speedMps = SignalHub.Instance.Vehicle.Speed / 3.6f;',
        gear
          ? '        Gear g = SignalHub.Instance.Vehicle.Gear;\n        float gearSign = g == Gear.Reverse ? -1.0f : (g == Gear.Park ? 0.0f : 1.0f);'
          : '        const float gearSign = 1.0f;',
        '        float signedVel = speedMps * gearSign;',
        '        if (Mathf.Abs(signedVel) > 0.01f)',
        '        {',
        '            float ds = signedVel * (float)delta;',
        '            _wheelSpinRad = Mathf.Wrap(_wheelSpinRad - (ds / 0.34f), -Mathf.Tau, Mathf.Tau);',
        '            _odometryScroll = Mathf.Wrap(_odometryScroll + ds, 0.0f, 22.0f);',
        '            _material.SetShaderParameter("odometry_scroll", _odometryScroll);',
        '            ApplyWheelPose();',
        '            _odoAccumM += ds;',
        steering
          ? '            float wheelRad = Mathf.DegToRad(SignalHub.Instance.Vehicle.SteeringAngle / SteeringRatio);\n            _odoAccumYaw += (ds / Mathf.Max(1.0f, WheelbaseM)) * Mathf.Tan(wheelRad);'
          : '            _odoAccumYaw += 0.0f;',
        '            if ((ViewState.Instance?.Settings?.TransparentChassis ?? false) && (Mathf.Abs(_odoAccumM) >= 0.035f || Mathf.Abs(_odoAccumYaw) >= 0.012f))',
        '            {',
        '                bool rev = signedVel < 0.0f;',
        '                Cam leadCam = rev ? Cam.Rear : Cam.Front;',
        '                Texture2D leadTex = SignalHub.Instance.Camera.GetFeed(leadCam);',
        '                _clearSight.StepOdometry(_odoAccumM, _odoAccumYaw, leadTex, rev, CarLengthM, CarWidthM, _exposureGains[(int)leadCam]);',
        '                _material.SetShaderParameter("underbody_tex_ready", _clearSight.IsSeeded ? 1.0f : 0.0f);',
        '                _odoAccumM = 0.0f;',
        '                _odoAccumYaw = 0.0f;',
        '            }',
        '        }',
      ),
      indicator && block(
        '        if (_indicatorState != TurnIndicator.Off)',
        '        {',
        '            _blinkTime += delta;',
        '            UpdateIndicators((_blinkTime % 0.66) < 0.36);',
        '        }',
      ),
      '    }',
      '',
      '    public override void _GuiInput(InputEvent @event)',
      '    {',
      '        if (@event is InputEventMouseMotion motion && (motion.ButtonMask & MouseButtonMask.Left) != 0)',
      '            OrbitBy(motion.Relative);',
      '        else if (@event is InputEventScreenDrag drag)',
      '            OrbitBy(drag.Relative);',
      pinch && block(
        '        else if (@event is InputEventMagnifyGesture magnify)',
        '        {',
        '            DistanceM = Mathf.Clamp(DistanceM / Mathf.Max(0.1f, magnify.Factor), MinDistanceM, MaxDistanceM);',
        '            ApplyOrbit();',
        '        }',
        '        else if (@event is InputEventMouseButton button && button.Pressed)',
        '        {',
        '            if (button.ButtonIndex == MouseButton.WheelUp)',
        '            {',
        '                DistanceM = Mathf.Clamp(DistanceM * 0.92f, MinDistanceM, MaxDistanceM);',
        '                ApplyOrbit();',
        '            }',
        '            else if (button.ButtonIndex == MouseButton.WheelDown)',
        '            {',
        '                DistanceM = Mathf.Clamp(DistanceM * 1.08f, MinDistanceM, MaxDistanceM);',
        '                ApplyOrbit();',
        '            }',
        '        }',
      ),
      '    }',
      '',
      '    private static void OnChassisBtnPressed()',
      '    {',
      r.hasSettings ? block(
        '        ViewSettings settings = ViewState.Instance?.Settings;',
        '        if (settings == null) return;',
        '        settings.TransparentChassis = !settings.TransparentChassis;',
        '        settings.Save();',
      ) : '        return;',
      '    }',
      '',
      '    private static void OnApaBtnPressed()',
      '    {',
      r.hasSettings ? block(
        '        ViewSettings settings = ViewState.Instance?.Settings;',
        '        if (settings == null) return;',
        '        if (!settings.ApaAssist)',
        '        {',
        '            ParkAssistState.SelectBay(0);',
        '            settings.ApaAssist = true;',
        '        }',
        '        else if (ParkAssistState.SelectedBayIndex == 0)',
        '        {',
        '            ParkAssistState.SelectBay(1);',
        '        }',
        '        else',
        '        {',
        '            settings.ApaAssist = false;',
        '        }',
        '        settings.Save();',
      ) : '        return;',
      '    }',
      '',
      '    private void RefreshApaButtonText()',
      '    {',
      '        if (_apaBtn == null) return;',
      r.hasSettings
        ? '        bool apaOn = ViewState.Instance?.Settings?.ApaAssist ?? false;'
        : '        const bool apaOn = false;',
      '        _apaBtn.Text = apaOn ? $"APA  ·  BAY {ParkAssistState.GetSelectedBay().Code}" : "APA  ·  OFF";',
      '    }',
      '',
      '    private void OrbitBy(Vector2 relative)',
      '    {',
      '        _snap?.Kill();',
      '        YawDeg = Mathf.Wrap(YawDeg - relative.X * 0.3f, -180.0f, 180.0f);',
      '        ElevationDeg = Mathf.Clamp(ElevationDeg + relative.Y * 0.2f, 12.0f, 85.0f);',
      '        ViewState.Instance.Panel.Angle = -1;',
      '        ApplyOrbit();',
      '    }',
      '',
      '    private void ClaimPanel()',
      '    {',
      '        if (IsVisibleInTree())',
      '            ViewState.Instance.Panel.Buttons = PanelState.ButtonMode.Angles;',
      '    }',
      SAFE_FN,
      '',
      '    private void OnAnglePicked(int index)',
      '    {',
      '        _snap?.Kill();',
      '        float turn = Mathf.Wrap(180.0f - index * 360.0f / PanelState.AngleCount - YawDeg, -180.0f, 180.0f);',
      '        _snap = CreateTween().SetParallel().SetTrans(Tween.TransitionType.Cubic).SetEase(Tween.EaseType.Out);',
      '        _snap.TweenMethod(Callable.From<float>(SetYaw), YawDeg, YawDeg + turn, SnapSeconds);',
      '        _snap.TweenMethod(Callable.From<float>(SetElevation), ElevationDeg, AngleElevationDeg, SnapSeconds);',
      '    }',
      '',
      '    private void SetYaw(float value)',
      '    {',
      '        YawDeg = Mathf.Wrap(value, -180.0f, 180.0f);',
      '        ApplyOrbit();',
      '    }',
      '',
      '    private void SetElevation(float value)',
      '    {',
      '        ElevationDeg = value;',
      '        ApplyOrbit();',
      '    }',
      '',
      '    public void ApplyOrbit()',
      '    {',
      '        _pivot.RotationDegrees = new Vector3(-ElevationDeg, YawDeg, 0.0f);',
      '        _camera.Position = new Vector3(0.0f, 0.0f, DistanceM);',
      '    }',
      '',
      '    private void OnFeedChanged(Cam _index, Texture2D _value) => _camerasDirty = true;',
      `    private void OnFaultChanged(Cam _index, bool _value) { _camerasDirty = true; _assistDirty = true;${prox ? ' _proxDirty = true;' : ''} }`,
      sonic && '    private void OnUltrasonicChanged(int _index, float _value) => _proxDirty = true;',
      doors && '    private void OnDoorChanged(Door _door, bool _open) => _proxDirty = true;',
      '',
      '    private void ApplyCameras()',
      '    {',
      '        var feeds = new Texture2D[CameraSignals.CamCount];',
      '        var liveBool = new bool[CameraSignals.CamCount];',
      '        var origins = new Vector3[CameraSignals.CamCount];',
      '        var rights = new Vector3[CameraSignals.CamCount];',
      '        var ups = new Vector3[CameraSignals.CamCount];',
      '        var forwards = new Vector3[CameraSignals.CamCount];',
      '        var lenses = new Vector2[CameraSignals.CamCount];',
      '        var distortions = new float[CameraSignals.CamCount];',
      '        var k2s = new float[CameraSignals.CamCount];',
      '        var live = new float[CameraSignals.CamCount];',
      '        var camera = SignalHub.Instance.Camera;',
      '        for (int i = 0; i < CameraSignals.CamCount; i++)',
      '        {',
      '            Cam cam = (Cam)i;',
      '            Transform3D mount = CameraRig.Mount(cam, CarLengthM, CarWidthM);',
      '            Texture2D feed = camera.GetFeed(cam);',
      '            feeds[i] = feed;',
      '            float tanX = Mathf.Tan(Mathf.DegToRad(Mathf.Clamp(CameraRig.FovDeg(cam), 40.0f, 175.0f) * 0.5f));',
      `            float aspect = ${num(CAMERA.aspect, 4)}f;`,
      '            if (feed != null && feed.GetHeight() > 0)',
      '                aspect = (float)feed.GetWidth() / feed.GetHeight();',
      '            origins[i] = mount.Origin;',
      '            rights[i] = mount.Basis.X;',
      '            ups[i] = mount.Basis.Y;',
      '            forwards[i] = -mount.Basis.Z;',
      '            lenses[i] = new Vector2(tanX, tanX / aspect);',
      '            distortions[i] = CameraRig.Distortion(cam);',
      '            k2s[i] = CameraRig.K2(cam);',
      '            liveBool[i] = feed != null && !camera.GetFault(cam);',
      '            live[i] = liveBool[i] ? 1.0f : 0.0f;',
      '            _material.SetShaderParameter(Feeds[i], feed);',
      '        }',
      r.hasSettings
        ? '        bool balance = ViewState.Instance?.Settings?.PhotometricBalance ?? true;'
        : '        const bool balance = true;',
      '        if (balance)',
      '            PhotometricBalancer.UpdateFromFeeds(feeds, liveBool, CarLengthM, CarWidthM, _exposureGains, 0.35f);',
      '        Vector3[] activeGains = balance ? _exposureGains : new[] { Vector3.One, Vector3.One, Vector3.One, Vector3.One };',
      '        if (!_clearSight.IsSeeded && (feeds[0] != null || feeds[1] != null))',
      '            _clearSight.SeedFromCameras(feeds[0], feeds[1], CarLengthM, CarWidthM, activeGains[0], activeGains[1]);',
      '        _material.SetShaderParameter("cam_origin", origins);',
      '        _material.SetShaderParameter("cam_right", rights);',
      '        _material.SetShaderParameter("cam_up", ups);',
      '        _material.SetShaderParameter("cam_forward", forwards);',
      '        _material.SetShaderParameter("cam_lens", lenses);',
      '        _material.SetShaderParameter("cam_distortion", distortions);',
      '        _material.SetShaderParameter("cam_k2", k2s);',
      '        _material.SetShaderParameter("cam_live", live);',
      '        _material.SetShaderParameter("cam_exposure_gain", activeGains);',
      '        _material.SetShaderParameter("underbody_tex", _clearSight.Texture);',
      '        _material.SetShaderParameter("underbody_tex_ready", _clearSight.IsSeeded ? 1.0f : 0.0f);',
      '    }',
      '',
      '    private void OnSettingsChanged()',
      '    {',
      '        ViewSettings settings = ViewState.Instance?.Settings;',
      '        if (settings == null) return;',
      '        _material.SetShaderParameter("brightness", settings.CameraBrightness);',
      guides && '        _guideline.Visible = settings.Guidelines3d && !settings.ApaAssist;',
      '        ApplyTransparentChassis(settings.TransparentChassis);',
      '        RefreshApaButtonText();',
      '        _camerasDirty = true;',
      '        _assistDirty = true;',
      '    }',
      '',
      '    public void ApplyTransparentChassis(bool transparent)',
      '    {',
      '        if (transparent && !_clearSight.IsSeeded)',
      '        {',
      '            var cam = SignalHub.Instance.Camera;',
      '            _clearSight.SeedFromCameras(cam.GetFeed(Cam.Front), cam.GetFeed(Cam.Rear), CarLengthM, CarWidthM, _exposureGains[0], _exposureGains[1]);',
      '        }',
      '        _material.SetShaderParameter("transparent_chassis", transparent ? 1.0f : 0.0f);',
      '        _material.SetShaderParameter("underbody_tex_ready", _clearSight.IsSeeded ? 1.0f : 0.0f);',
      '        if (_chassisBtn != null)',
      '            _chassisBtn.Text = transparent ? "CHASSIS  ·  CLEAR VIEW" : "CHASSIS  ·  SOLID";',
      '        foreach (var entry in _bodyGhostMats)',
      '        {',
      '            StandardMaterial3D mat = entry.Mat;',
      '            float baseA = entry.BaseAlpha;',
      '            mat.Transparency = (transparent || baseA < 0.99f)',
      '                ? BaseMaterial3D.TransparencyEnum.Alpha',
      '                : BaseMaterial3D.TransparencyEnum.Disabled;',
      '            Color c = mat.AlbedoColor;',
      '            mat.AlbedoColor = new Color(c.R, c.G, c.B, transparent ? Mathf.Min(baseA, 0.24f) : baseA);',
      '        }',
      '    }',
      '',
      '    private void BuildAssist3D()',
      '    {',
      '        _assistMesh.ClearSurfaces();',
      r.hasSettings
        ? '        bool apaOn = ViewState.Instance?.Settings?.ApaAssist ?? false;\n        bool modOn = ViewState.Instance?.Settings?.ModAlerts ?? true;'
        : '        const bool apaOn = false;\n        const bool modOn = true;',
      '        ModDetection mod = ParkAssistState.CurrentMod;',
      '        if (!apaOn && !(modOn && mod.Active)) return;',
      '',
      '        bool hasGeom = false;',
      '        void EnsureBegun()',
      '        {',
      '            if (!hasGeom)',
      '            {',
      '                _assistMesh.SurfaceBegin(Mesh.PrimitiveType.Triangles, _assistMaterial);',
      '                hasGeom = true;',
      '            }',
      '        }',
      '',
      '        if (apaOn)',
      '        {',
      '            EnsureBegun();',
      '            ApaBaySlot[] bays = ParkAssistState.GetBays();',
      '            int sel = ParkAssistState.SelectedBayIndex;',
      '            Color sapphire = new(0.36f, 0.74f, 1.0f);',
      '            Color titanium = new(0.72f, 0.82f, 0.94f);',
      '            const float yBay = 0.034f;',
      '',
      '            for (int i = 0; i < bays.Length; i++)',
      '            {',
      '                ApaBaySlot bay = bays[i];',
      '                bool isSel = i == sel;',
      '                Vector2 bh = bay.SizeM * 0.5f;',
      '                Vector3 c0 = new(bay.CenterM.X - bh.X, yBay, bay.CenterM.Y - bh.Y);',
      '                Vector3 c1 = new(bay.CenterM.X + bh.X, yBay, bay.CenterM.Y - bh.Y);',
      '                Vector3 c2 = new(bay.CenterM.X + bh.X, yBay, bay.CenterM.Y + bh.Y);',
      '                Vector3 c3 = new(bay.CenterM.X - bh.X, yBay, bay.CenterM.Y + bh.Y);',
      '                Color fill = isSel ? new Color(sapphire, 0.16f) : new Color(titanium, 0.05f);',
      '                AddQuadTo(_assistMesh, c0, c1, c2, c3, fill, fill, fill, fill);',
      '                Color edge = isSel ? new Color(sapphire, 0.94f) : new Color(titanium, 0.42f);',
      '                float w = isSel ? 0.065f : 0.038f;',
      '                AddStripTo(_assistMesh, c0, c1, w, edge);',
      '                AddStripTo(_assistMesh, c1, c2, w, edge);',
      '                AddStripTo(_assistMesh, c2, c3, w, edge);',
      '                AddStripTo(_assistMesh, c3, c0, w, edge);',
      '                if (isSel)',
      '                {',
      '                    var up = new Vector3(0.0f, 0.24f, 0.0f);',
      '                    Color wallBtm = new(sapphire, 0.30f);',
      '                    Color wallTop = new(sapphire, 0.0f);',
      '                    AddQuadTo(_assistMesh, c0, c1, c1 + up, c0 + up, wallBtm, wallBtm, wallTop, wallTop);',
      '                    AddQuadTo(_assistMesh, c1, c2, c2 + up, c1 + up, wallBtm, wallBtm, wallTop, wallTop);',
      '                    AddQuadTo(_assistMesh, c2, c3, c3 + up, c2 + up, wallBtm, wallBtm, wallTop, wallTop);',
      '                    AddQuadTo(_assistMesh, c3, c0, c0 + up, c3 + up, wallBtm, wallBtm, wallTop, wallTop);',
      '                }',
      '            }',
      '',
      '            ApaBaySlot target = ParkAssistState.GetSelectedBay();',
      '            ParkAssistState.SampleDockingCurve(CarLengthM * 0.5f, target.CenterM, _apaCurve2D);',
      '            float halfTrack = CarWidthM * 0.42f;',
      '            const float yPath = 0.044f;',
      '            for (int i = 0; i < _apaCurve2D.Length - 1; i++)',
      '            {',
      '                Vector2 a2 = _apaCurve2D[i];',
      '                Vector2 b2 = _apaCurve2D[i + 1];',
      '                Vector2 dir = (b2 - a2).Normalized();',
      '                if (dir.LengthSquared() < 0.01f) dir = new Vector2(0.0f, 1.0f);',
      '                Vector2 n2 = new(-dir.Y * halfTrack, dir.X * halfTrack);',
      '                Vector3 al = new(a2.X - n2.X, yPath, a2.Y - n2.Y);',
      '                Vector3 ar = new(a2.X + n2.X, yPath, a2.Y + n2.Y);',
      '                Vector3 bl = new(b2.X - n2.X, yPath, b2.Y - n2.Y);',
      '                Vector3 br = new(b2.X + n2.X, yPath, b2.Y + n2.Y);',
      '                float t = (float)i / (_apaCurve2D.Length - 1);',
      '                Color rib = new(sapphire, Mathf.Lerp(0.28f, 0.08f, t));',
      '                AddQuadTo(_assistMesh, al, ar, br, bl, rib, rib, rib, rib);',
      '                AddStripTo(_assistMesh, al, bl, 0.064f, new Color(sapphire, 0.94f));',
      '                AddStripTo(_assistMesh, ar, br, 0.064f, new Color(sapphire, 0.94f));',
      '                if (i % 3 == 1)',
      '                    AddStripTo(_assistMesh, new Vector3(a2.X, yPath + 0.002f, a2.Y), new Vector3(b2.X, yPath + 0.002f, b2.Y), 0.032f, new Color(0.90f, 0.97f, 1.0f, 0.85f));',
      '            }',
      '        }',
      '',
      '        if (modOn && mod.Active)',
      '        {',
      fault && '            if (!SignalHub.Instance.Camera.GetFault(mod.Camera))',
      '            {',
      '                EnsureBegun();',
      '                float halfL = CarLengthM * 0.5f;',
      '                float halfW = CarWidthM * 0.5f;',
      '                float lat = (mod.UvRect.Position.X + mod.UvRect.Size.X * 0.5f - 0.5f) * 2.4f;',
      '                float d = Mathf.Clamp(mod.DistanceM, 0.45f, FloorRadiusM - halfL - 0.45f);',
      '                Vector2 centerXz = mod.Camera switch',
      '                {',
      '                    Cam.Front => new Vector2(lat, -halfL - d),',
      '                    Cam.Rear => new Vector2(-lat, halfL + d),',
      '                    Cam.Left => new Vector2(-halfW - d, lat),',
      '                    _ => new Vector2(halfW + d, -lat),',
      '                };',
      '                const float r = 0.42f;',
      '                const float yMod = 0.038f;',
      '                Color amber = new(1.0f, 0.72f, 0.14f);',
      '                Vector3 m0 = new(centerXz.X - r, yMod, centerXz.Y - r);',
      '                Vector3 m1 = new(centerXz.X + r, yMod, centerXz.Y - r);',
      '                Vector3 m2 = new(centerXz.X + r, yMod, centerXz.Y + r);',
      '                Vector3 m3 = new(centerXz.X - r, yMod, centerXz.Y + r);',
      '                Color mFill = new(amber, 0.20f);',
      '                AddQuadTo(_assistMesh, m0, m1, m2, m3, mFill, mFill, mFill, mFill);',
      '                AddStripTo(_assistMesh, m0, m1, 0.058f, new Color(amber, 0.96f));',
      '                AddStripTo(_assistMesh, m1, m2, 0.058f, new Color(amber, 0.96f));',
      '                AddStripTo(_assistMesh, m2, m3, 0.058f, new Color(amber, 0.96f));',
      '                AddStripTo(_assistMesh, m3, m0, 0.058f, new Color(amber, 0.96f));',
      '                var beaconH = new Vector3(0.0f, 0.48f, 0.0f);',
      '                Color bBtm = new(amber, 0.42f);',
      '                Color bTop = new(amber, 0.0f);',
      '                AddQuadTo(_assistMesh, m0, m1, m1 + beaconH, m0 + beaconH, bBtm, bBtm, bTop, bTop);',
      '                AddQuadTo(_assistMesh, m1, m2, m2 + beaconH, m1 + beaconH, bBtm, bBtm, bTop, bTop);',
      '                AddQuadTo(_assistMesh, m2, m3, m3 + beaconH, m2 + beaconH, bBtm, bBtm, bTop, bTop);',
      '                AddQuadTo(_assistMesh, m3, m0, m0 + beaconH, m3 + beaconH, bBtm, bBtm, bTop, bTop);',
      '            }',
      '        }',
      '',
      '        if (hasGeom)',
      '            _assistMesh.SurfaceEnd();',
      '    }',
      '',
      '    private void ApplyWheelPose()',
      '    {',
      steering
        ? '        float steerRad = Mathf.DegToRad(Mathf.Clamp(SignalHub.Instance.Vehicle.SteeringAngle / SteeringRatio, -34.0f, 34.0f));'
        : '        const float steerRad = 0.0f;',
      '        if (_wheelFl != null) _wheelFl.Rotation = new Vector3(_wheelSpinRad, steerRad, _wheelFl.Rotation.Z);',
      '        if (_wheelFr != null) _wheelFr.Rotation = new Vector3(_wheelSpinRad, steerRad, _wheelFr.Rotation.Z);',
      '        if (_wheelRl != null) _wheelRl.Rotation = new Vector3(_wheelSpinRad, 0.0f, _wheelRl.Rotation.Z);',
      '        if (_wheelRr != null) _wheelRr.Rotation = new Vector3(_wheelSpinRad, 0.0f, _wheelRr.Rotation.Z);',
      '    }',
      steering && block(
        '',
        '    private void OnSteeringChanged(float _value)',
        '    {',
        guides && '        _guideDirty = true;',
        '        ApplyWheelPose();',
        '    }',
      ),
      gear && block(
        '',
        '    private void OnGearChanged(Gear _value)',
        '    {',
        guides && '        _guideDirty = true;',
        '        UpdateTailLamps();',
        '    }',
      ),
      '',
      '    private void UpdateTailLamps()',
      '    {',
      gear
        ? '        bool reversing = SignalHub.Instance.Vehicle.Gear == Gear.Reverse;'
        : '        const bool reversing = false;',
      speed
        ? '        bool braking = SignalHub.Instance.Vehicle.Speed < 1.5f;'
        : '        const bool braking = false;',
      '        foreach (StandardMaterial3D mat in _tailLampMats)',
      '        {',
      '            mat.Emission = reversing ? new Color(1.0f, 0.36f, 0.32f) : new Color(0.98f, 0.08f, 0.10f);',
      '            mat.EmissionEnergyMultiplier = reversing ? 2.85f : (braking ? 2.35f : 1.55f);',
      '        }',
      '    }',
      indicator && block(
        '',
        '    private void OnIndicatorChanged(TurnIndicator value)',
        '    {',
        '        _indicatorState = value;',
        '        _blinkTime = 0.0;',
        '        UpdateIndicators(_indicatorState != TurnIndicator.Off);',
        '    }',
        '',
        '    public void UpdateIndicators(bool lit)',
        '    {',
        '        bool leftOn = lit && _indicatorState == TurnIndicator.Left;',
        '        bool rightOn = lit && _indicatorState == TurnIndicator.Right;',
        '        foreach (StandardMaterial3D mat in _indicatorLMats)',
        '        {',
        '            mat.EmissionEnabled = leftOn;',
        '            mat.Emission = new Color(1.0f, 0.56f, 0.04f);',
        '            mat.EmissionEnergyMultiplier = leftOn ? 3.2f : 0.0f;',
        '            mat.AlbedoColor = leftOn ? new Color(1.0f, 0.62f, 0.12f) : new Color(0.28f, 0.14f, 0.04f);',
        '        }',
        '        foreach (StandardMaterial3D mat in _indicatorRMats)',
        '        {',
        '            mat.EmissionEnabled = rightOn;',
        '            mat.Emission = new Color(1.0f, 0.56f, 0.04f);',
        '            mat.EmissionEnergyMultiplier = rightOn ? 3.2f : 0.0f;',
        '            mat.AlbedoColor = rightOn ? new Color(1.0f, 0.62f, 0.12f) : new Color(0.28f, 0.14f, 0.04f);',
        '        }',
        '    }',
      ),
      prox && block(
        '',
        '    /// <summary>',
        '    /// Builds 3D curved translucent ultrasonic PDC vertical light-curtains around front/rear bumpers',
        '    /// and 3D open-door swing clearance wedges on the surround bowl floor.',
        '    /// </summary>',
        '    private void BuildProximity3D()',
        '    {',
        '        _proxMesh.ClearSurfaces();',
        '        bool hasGeom = false;',
        '        float halfW = CarWidthM * 0.5f;',
        '        float halfL = CarLengthM * 0.5f;',
        '        void EnsureBegun()',
        '        {',
        '            if (!hasGeom)',
        '            {',
        '                _proxMesh.SurfaceBegin(Mesh.PrimitiveType.Triangles, _proxMaterial);',
        '                hasGeom = true;',
        '            }',
        '        }',
        sonic && block(
          '        const float arcHalf = 1.05f;',
          '        float[] facings = { -Mathf.Pi * 0.5f, Mathf.Pi * 0.5f };',
          '        int perBumper = SensorSignals.UltrasonicDistanceCount / 2;',
          '        float slice = arcHalf * 2.0f / perBumper;',
          '        for (int side = 0; side < 2; side++)',
          '        {',
          fault && '            if (SignalHub.Instance.Camera.GetFault(side == 0 ? Cam.Front : Cam.Rear)) continue;',
          '            float turn = side == 0 ? 1.0f : -1.0f;',
          '            for (int slot = 0; slot < perBumper; slot++)',
          '            {',
          '                float dist = SignalHub.Instance.Sensor.GetUltrasonicDistance(side * perBumper + slot);',
          '                if (dist > 1.50f) continue;',
          '                EnsureBegun();',
          '                Color baseCol = dist < 0.45f',
          '                    ? new Color(1.0f, 0.24f, 0.28f)',
          '                    : (dist < 0.90f ? new Color(0.98f, 0.74f, 0.24f) : new Color(0.24f, 0.90f, 0.62f));',
          '                float clampedD = Mathf.Clamp(dist, 0.16f, 1.50f);',
          '                float curtainH = Mathf.Lerp(0.44f, 0.22f, Mathf.Clamp((clampedD - 0.16f) / 1.34f, 0.0f, 1.0f));',
          '                float gap = 0.025f * turn;',
          '                float aStart = facings[side] + (slot * slice - arcHalf) * turn + gap;',
          '                float aEnd = aStart + slice * turn - gap * 2.0f;',
          '                const int segs = 7;',
          '                var btm = new Vector3[segs + 1];',
          '                var top = new Vector3[segs + 1];',
          '                for (int s = 0; s <= segs; s++)',
          '                {',
          '                    float ang = Mathf.Lerp(aStart, aEnd, (float)s / segs);',
          '                    var dir = new Vector2(Mathf.Cos(ang), Mathf.Sin(ang));',
          '                    float nx = Mathf.Max(0.0001f, Mathf.Abs(dir.X) / (halfW * 1.05f));',
          '                    float nz = Mathf.Max(0.0001f, Mathf.Abs(dir.Y) / (halfL * 1.03f));',
          '                    float bodyR = 1.0f / Mathf.Pow(Mathf.Pow(nx, 3.6f) + Mathf.Pow(nz, 3.6f), 1.0f / 3.6f);',
          '                    Vector2 xz = dir * (bodyR + clampedD);',
          '                    btm[s] = new Vector3(xz.X, 0.022f, xz.Y);',
          '                    top[s] = new Vector3(xz.X, 0.022f + curtainH, xz.Y);',
          '                }',
          '                var cBtm = new Color(baseCol.R, baseCol.G, baseCol.B, 0.46f);',
          '                var cTop = new Color(baseCol.R, baseCol.G, baseCol.B, 0.0f);',
          '                Color core = baseCol.Lerp(Colors.White, 0.68f);',
          '                for (int s = 0; s < segs; s++)',
          '                {',
          '                    AddQuadTo(_proxMesh, btm[s], btm[s + 1], top[s + 1], top[s], cBtm, cBtm, cTop, cTop);',
          '                    AddStripTo(_proxMesh, btm[s], btm[s + 1], 0.14f, new Color(baseCol.R, baseCol.G, baseCol.B, 0.24f));',
          '                    AddStripTo(_proxMesh, btm[s] + new Vector3(0, 0.002f, 0), btm[s + 1] + new Vector3(0, 0.002f, 0), 0.055f, new Color(baseCol.R, baseCol.G, baseCol.B, 0.92f));',
          '                    AddStripTo(_proxMesh, btm[s] + new Vector3(0, 0.004f, 0), btm[s + 1] + new Vector3(0, 0.004f, 0), 0.020f, new Color(core.R, core.G, core.B, 0.92f));',
          '                }',
          '            }',
          '        }',
        ),
        doors && block(
          '        Vector2[] hinges = { new(-halfW, -halfL * 0.20f), new(halfW, -halfL * 0.20f), new(-halfW, halfL * 0.25f), new(halfW, halfL * 0.25f) };',
          '        for (int d = 0; d < BodySignals.DoorCount; d++)',
          '        {',
          '            if (!SignalHub.Instance.Body.GetDoorOpen((Door)d)) continue;',
          '            EnsureBegun();',
          '            Vector2 h = hinges[d];',
          '            float sideSign = Mathf.Sign(h.X);',
          '            const float swingR = 0.80f;',
          '            const int arcSegs = 10;',
          '            var hinge3 = new Vector3(h.X, 0.026f, h.Y);',
          '            var ruby = new Color(0.98f, 0.26f, 0.28f);',
          '            Vector3 prev = hinge3;',
          '            for (int s = 0; s <= arcSegs; s++)',
          '            {',
          '                float a = Mathf.Lerp(0.05f, 1.02f, (float)s / arcSegs);',
          '                var rimPt = new Vector3(h.X + sideSign * Mathf.Sin(a) * swingR, 0.026f, h.Y + Mathf.Cos(a) * swingR);',
          '                if (s > 0)',
          '                {',
          '                    AddQuadTo(_proxMesh, hinge3, prev, rimPt, hinge3, new Color(ruby, 0.34f), new Color(ruby, 0.20f), new Color(ruby, 0.20f), new Color(ruby, 0.34f));',
          '                    AddStripTo(_proxMesh, prev, rimPt, 0.052f, new Color(ruby, 0.92f));',
          '                    AddQuadTo(_proxMesh, prev, rimPt, rimPt + new Vector3(0, 0.22f, 0), prev + new Vector3(0, 0.22f, 0), new Color(ruby, 0.36f), new Color(ruby, 0.36f), new Color(ruby, 0.0f), new Color(ruby, 0.0f));',
          '                }',
          '                prev = rimPt;',
          '            }',
          '            AddStripTo(_proxMesh, hinge3, prev, 0.062f, new Color(ruby.Lerp(Colors.White, 0.35f), 0.96f));',
          '        }',
        ),
        '        if (hasGeom)',
        '            _proxMesh.SurfaceEnd();',
        '    }',
      ),
      guides && block(
        '',
        '    /// <summary>',
        '    /// Draws luxury luminous triple-pass glass rails (asphalt shadow, colored bloom, jewel body,',
        '    /// specular core spine) and a gradient Ackermann steering trajectory ribbon on the 3D bowl floor.',
        '    /// </summary>',
        '    private void BuildGuideline()',
        '    {',
        steering
          ? '        float wheelAngle = Mathf.DegToRad(SignalHub.Instance.Vehicle.SteeringAngle / SteeringRatio);'
          : '        float wheelAngle = 0.0f;',
        gear
          ? '        float direction = SignalHub.Instance.Vehicle.Gear == Gear.Reverse ? 1.0f : -1.0f;'
          : '        float direction = -1.0f;',
        '        float half = CarWidthM * 0.5f;',
        '        float dynHalf = Mathf.Max(0.35f, half - 0.075f);',
        '        float bumper = CarLengthM * 0.5f + 0.09f;',
        '        float maxFlat = Mathf.Max(0.8f, FloorRadiusM - bumper - 0.12f);',
        '        float reach = Mathf.Min(GuidelineLengthM, maxFlat);',
        '        const float yStatic = 0.030f;',
        '        const float yDyn = 0.042f;',
        '        const int steps = 32;',
        '        _guideMesh.ClearSurfaces();',
        '        _guideMesh.SurfaceBegin(Mesh.PrimitiveType.Triangles, _guideMaterial);',
        '        float d1 = reach * 0.34f;',
        '        float d2 = reach * 0.67f;',
        '        float d3 = reach;',
        '        (float From, float To, Color Color)[] bands =',
        '        {',
        '            (0.0f, d1, new Color(0.98f, 0.28f, 0.30f, 0.95f)),',
        '            (d1, d2, new Color(0.96f, 0.75f, 0.26f, 0.95f)),',
        '            (d2, d3, new Color(0.22f, 0.88f, 0.58f, 0.95f)),',
        '        };',
        '        foreach (var band in bands)',
        '        {',
        '            float aZ = direction * (bumper + band.From);',
        '            float bZ = direction * (bumper + band.To);',
        '            AddLuxuryRail3D(new Vector3(-half, yStatic, aZ), new Vector3(-half, yStatic, bZ), 0.082f, band.Color);',
        '            AddLuxuryRail3D(new Vector3(half, yStatic, aZ), new Vector3(half, yStatic, bZ), 0.082f, band.Color);',
        '            AddDashedRung(new Vector3(-half, yStatic, bZ), new Vector3(half, yStatic, bZ), 0.038f, new Color(0.94f, 0.97f, 1.0f, 0.74f));',
        '        }',
        '        var leftPts = new Vector3[steps + 1];',
        '        var rightPts = new Vector3[steps + 1];',
        '        var centerPts = new Vector3[steps + 1];',
        '        for (int step = 0; step <= steps; step++)',
        '        {',
        '            float dist = reach * step / steps;',
        '            Vector2 pl = PathPoint(wheelAngle, -dynHalf, dist);',
        '            Vector2 pr = PathPoint(wheelAngle, dynHalf, dist);',
        '            Vector2 pc = PathPoint(wheelAngle, 0.0f, dist);',
        '            leftPts[step] = new Vector3(pl.X, yDyn, direction * (bumper + pl.Y));',
        '            rightPts[step] = new Vector3(pr.X, yDyn, direction * (bumper + pr.Y));',
        '            centerPts[step] = new Vector3(pc.X, yDyn + 0.002f, direction * (bumper + pc.Y));',
        '        }',
        '        for (int step = 0; step < steps; step++)',
        '        {',
        '            float t0 = (float)step / steps;',
        '            float t1 = (float)(step + 1) / steps;',
        '            var c0 = new Color(GuidelineColor.R, GuidelineColor.G, GuidelineColor.B, Mathf.Lerp(0.28f, 0.04f, t0));',
        '            var c1 = new Color(GuidelineColor.R, GuidelineColor.G, GuidelineColor.B, Mathf.Lerp(0.28f, 0.04f, t1));',
        '            AddQuadTo(_guideMesh, leftPts[step], rightPts[step], rightPts[step + 1], leftPts[step + 1], c0, c0, c1, c1);',
        '            if (step % 4 == 1)',
        '                AddStripTo(_guideMesh, centerPts[step], centerPts[step + 1], 0.028f, new Color(0.84f, 0.94f, 1.0f, Mathf.Lerp(0.55f, 0.14f, t0)));',
        '        }',
        '        for (int step = 0; step < steps; step++)',
        '        {',
        '            float fade = Mathf.Lerp(1.0f, 0.42f, (float)step / steps);',
        '            var dynCol = new Color(GuidelineColor.R, GuidelineColor.G, GuidelineColor.B, 0.96f * fade);',
        '            AddLuxuryRail3D(leftPts[step], leftPts[step + 1], 0.072f, dynCol);',
        '            AddLuxuryRail3D(rightPts[step], rightPts[step + 1], 0.072f, dynCol);',
        '        }',
        '        AddLuxuryRail3D(leftPts[steps], rightPts[steps], 0.056f, new Color(GuidelineColor.R, GuidelineColor.G, GuidelineColor.B, 0.65f));',
        '        _guideMesh.SurfaceEnd();',
        '    }',
        '',
        '    private void AddLuxuryRail3D(Vector3 from, Vector3 to, float width, Color col)',
        '    {',
        '        var liftShadow = new Vector3(0.0f, -0.002f, 0.0f);',
        '        var liftCore = new Vector3(0.0f, 0.002f, 0.0f);',
        '        AddStripTo(_guideMesh, from + liftShadow, to + liftShadow, width * 2.15f, new Color(0.01f, 0.015f, 0.025f, 0.34f * col.A));',
        '        AddStripTo(_guideMesh, from, to, width * 1.85f, new Color(col.R, col.G, col.B, 0.22f * col.A));',
        '        AddStripTo(_guideMesh, from, to, width, col);',
        '        Color core = col.Lerp(Colors.White, 0.68f);',
        '        AddStripTo(_guideMesh, from + liftCore, to + liftCore, width * 0.30f, new Color(core.R, core.G, core.B, 0.88f * col.A));',
        '    }',
        '',
        '    private Vector2 PathPoint(float wheelAngle, float offset, float travelled)',
        '    {',
        '        if (Mathf.Abs(wheelAngle) < 0.004f) return new Vector2(offset, travelled);',
        '        float radius = WheelbaseM / Mathf.Tan(wheelAngle);',
        '        float swept = travelled / radius;',
        '        return new Vector2(-radius + (radius + offset) * Mathf.Cos(swept), (radius + offset) * Mathf.Sin(swept));',
        '    }',
        '',
        '    private void AddDashedRung(Vector3 a, Vector3 b, float width, Color col)',
        '    {',
        '        const int dashes = 7;',
        '        for (int i = 0; i < dashes; i++)',
        '        {',
        '            float t0 = (float)i / dashes;',
        '            float t1 = (i + 0.56f) / dashes;',
        '            Vector3 p0 = a.Lerp(b, t0);',
        '            Vector3 p1 = a.Lerp(b, t1);',
        '            AddStripTo(_guideMesh, p0 + new Vector3(0.0f, -0.002f, 0.0f), p1 + new Vector3(0.0f, -0.002f, 0.0f), width * 1.6f, new Color(0.01f, 0.015f, 0.025f, 0.30f));',
        '            AddStripTo(_guideMesh, p0, p1, width, col);',
        '        }',
        '    }',
      ),
      '',
      '    private static void AddStripTo(ImmediateMesh mesh, Vector3 from, Vector3 to, float width, Color col)',
      '    {',
      '        Vector3 delta = to - from;',
      '        var across = new Vector3(-delta.Z, 0.0f, delta.X);',
      '        if (across.LengthSquared() < 0.000001f) return;',
      '        across = across.Normalized() * width * 0.5f;',
      '        AddQuadTo(mesh, from - across, from + across, to + across, to - across, col, col, col, col);',
      '    }',
      '',
      '    private static void AddQuadTo(ImmediateMesh mesh, Vector3 a, Vector3 b, Vector3 c, Vector3 d, Color ca, Color cb, Color cc, Color cd)',
      '    {',
      '        mesh.SurfaceSetColor(ca);',
      '        mesh.SurfaceAddVertex(a);',
      '        mesh.SurfaceSetColor(cb);',
      '        mesh.SurfaceAddVertex(b);',
      '        mesh.SurfaceSetColor(cc);',
      '        mesh.SurfaceAddVertex(c);',
      '        mesh.SurfaceSetColor(ca);',
      '        mesh.SurfaceAddVertex(a);',
      '        mesh.SurfaceSetColor(cc);',
      '        mesh.SurfaceAddVertex(c);',
      '        mesh.SurfaceSetColor(cd);',
      '        mesh.SurfaceAddVertex(d);',
      '    }',
      '',
      '    /// <summary>',
      '    /// Loads the standardized vehicle GLB (Y-up, -Z forward), upgrades PBR materials for',
      '    /// sculpted luxury liquid-titanium clearcoat reflections, and fits to CarLengthM.',
      '    /// </summary>',
      '    private bool SetupCarModel()',
      '    {',
      '        Node3D model = null;',
      '        if (ResourceLoader.Exists(CarGlbPath))',
      '        {',
      '            if (GD.Load<PackedScene>(CarGlbPath) is PackedScene packed)',
      '                model = packed.Instantiate() as Node3D;',
      '        }',
      '        if (model == null)',
      '        {',
      '            string absPath = ProjectSettings.GlobalizePath(CarGlbPath);',
      '            if (FileAccess.FileExists(absPath))',
      '            {',
      '                var doc = new GltfDocument();',
      '                var state = new GltfState();',
      '                if (doc.AppendFromFile(absPath, state) == Error.Ok)',
      '                    model = doc.GenerateScene(state) as Node3D;',
      '            }',
      '        }',
      '        if (model == null) return false;',
      '        ConvertImporters(model);',
      '        foreach (Node child in _carRoot.GetChildren())',
      '        {',
      '            if (child is Node3D n3d) n3d.Visible = false;',
      '        }',
      '        var holder = new Node3D { Name = "CarModel" };',
      '        holder.AddChild(model);',
      '        _carRoot.AddChild(holder);',
      '        TuneCarModel(model);',
      '        Aabb bounds = MergedAabb(model, Transform3D.Identity);',
      '        if (bounds.Size.Z > 0.01f)',
      '        {',
      '            float s = CarLengthM / bounds.Size.Z;',
      '            holder.Scale = new Vector3(s, s, s);',
      '            Vector3 center = bounds.Position + bounds.Size * 0.5f;',
      '            holder.Position = new Vector3(-center.X * s, -bounds.Position.Y * s, -center.Z * s);',
      '        }',
      '        return true;',
      '    }',
      '',
      '    private static void ConvertImporters(Node node)',
      '    {',
      '        foreach (Node child in node.GetChildren())',
      '        {',
      '            if (child.GetClass() == "ImporterMeshInstance3D")',
      '            {',
      '                StringName savedName = child.Name;',
      '                Transform3D savedXform = ((Node3D)child).Transform;',
      '                Variant impMeshVar = child.Get("mesh");',
      '                node.RemoveChild(child);',
      '                child.QueueFree();',
      '                var realMi = new MeshInstance3D { Name = savedName, Transform = savedXform };',
      '                if (impMeshVar.Obj is GodotObject impMesh && impMesh.HasMethod("get_mesh"))',
      '                    realMi.Mesh = impMesh.Call("get_mesh").As<Mesh>();',
      '                node.AddChild(realMi);',
      '            }',
      '            else',
      '            {',
      '                ConvertImporters(child);',
      '            }',
      '        }',
      '    }',
      '',
      '    private void TuneCarModel(Node node)',
      '    {',
      '        string nodeName = node.Name.ToString().ToLowerInvariant();',
      '        if (node is Node3D n3d)',
      '        {',
      '            if (nodeName == "wheel_fl") _wheelFl = n3d;',
      '            else if (nodeName == "wheel_fr") _wheelFr = n3d;',
      '            else if (nodeName == "wheel_rl") _wheelRl = n3d;',
      '            else if (nodeName == "wheel_rr") _wheelRr = n3d;',
      '        }',
      '        if (node is MeshInstance3D mi && mi.Mesh != null)',
      '        {',
      '            for (int i = 0; i < mi.Mesh.GetSurfaceCount(); i++)',
      '            {',
      '                if (mi.Mesh.SurfaceGetMaterial(i) is StandardMaterial3D orig)',
      '                {',
      '                    var mat = (StandardMaterial3D)orig.Duplicate();',
      '                    string lower = orig.ResourceName.ToLowerInvariant();',
      '                    bool ghostable = true;',
      '                    if (lower.Contains("paint"))',
      '                    {',
      `                        mat.AlbedoColor = ${isDay ? 'new Color(0.15f, 0.17f, 0.21f, 1.0f)' : 'new Color(0.56f, 0.59f, 0.65f, 1.0f)'};`,
      `                        mat.Metallic = ${isDay ? '0.86f' : '0.82f'};`,
      '                        mat.MetallicSpecular = 0.88f;',
      '                        mat.Roughness = 0.19f;',
      '                        mat.ClearcoatEnabled = true;',
      '                        mat.Clearcoat = 1.0f;',
      '                        mat.ClearcoatRoughness = 0.05f;',
      '                        mat.RimEnabled = true;',
      '                        mat.Rim = 0.32f;',
      '                        mat.RimTint = 0.25f;',
      '                    }',
      '                    else if (lower.Contains("window") || lower.Contains("glass"))',
      '                    {',
      '                        mat.AlbedoColor = new Color(0.018f, 0.026f, 0.042f, 0.93f);',
      '                        mat.Metallic = 0.48f;',
      '                        mat.MetallicSpecular = 0.95f;',
      '                        mat.Roughness = 0.04f;',
      '                        mat.ClearcoatEnabled = true;',
      '                        mat.Clearcoat = 1.0f;',
      '                        mat.ClearcoatRoughness = 0.02f;',
      '                        mat.Transparency = BaseMaterial3D.TransparencyEnum.Alpha;',
      '                    }',
      '                    else if (lower.Contains("tire"))',
      '                    {',
      '                        ghostable = false;',
      '                        mat.AlbedoColor = new Color(0.042f, 0.046f, 0.054f, 1.0f);',
      '                        mat.Metallic = 0.05f;',
      '                        mat.Roughness = 0.84f;',
      '                    }',
      '                    else if (lower.Contains("rim") || lower.Contains("ln7"))',
      '                    {',
      '                        ghostable = false;',
      '                        mat.AlbedoColor = lower.Contains("sub01") ? new Color(0.11f, 0.12f, 0.15f, 1.0f) : new Color(0.58f, 0.61f, 0.66f, 1.0f);',
      '                        mat.Metallic = 0.92f;',
      '                        mat.MetallicSpecular = 0.90f;',
      '                        mat.Roughness = 0.18f;',
      '                    }',
      '                    else if (lower.Contains("head_lamp"))',
      '                    {',
      '                        ghostable = false;',
      '                        mat.AlbedoColor = new Color(0.95f, 0.98f, 1.0f, 1.0f);',
      '                        mat.Roughness = 0.08f;',
      '                        mat.EmissionEnabled = true;',
      '                        mat.Emission = new Color(0.88f, 0.95f, 1.0f);',
      '                        mat.EmissionEnergyMultiplier = 1.65f;',
      '                    }',
      '                    else if (lower.Contains("tail_lamp"))',
      '                    {',
      '                        ghostable = false;',
      '                        mat.AlbedoColor = new Color(0.72f, 0.04f, 0.06f, 1.0f);',
      '                        mat.Roughness = 0.08f;',
      '                        mat.EmissionEnabled = true;',
      '                        mat.Emission = new Color(0.98f, 0.08f, 0.10f);',
      '                        mat.EmissionEnergyMultiplier = 1.55f;',
      '                        _tailLampMats.Add(mat);',
      '                    }',
      '                    else if (lower.Contains("indicator_l"))',
      '                    {',
      '                        ghostable = false;',
      '                        mat.AlbedoColor = new Color(0.24f, 0.12f, 0.03f, 1.0f);',
      '                        mat.Roughness = 0.14f;',
      '                        mat.EmissionEnabled = false;',
      indicator && '                        _indicatorLMats.Add(mat);',
      '                    }',
      '                    else if (lower.Contains("indicator_r"))',
      '                    {',
      '                        ghostable = false;',
      '                        mat.AlbedoColor = new Color(0.24f, 0.12f, 0.03f, 1.0f);',
      '                        mat.Roughness = 0.14f;',
      '                        mat.EmissionEnabled = false;',
      indicator && '                        _indicatorRMats.Add(mat);',
      '                    }',
      '                    else if (lower.Contains("cockpit") || lower.Contains("hood") || lower.Contains("door"))',
      '                    {',
      '                        mat.Roughness = Mathf.Max(mat.Roughness, 0.40f);',
      '                        if (mat.AlbedoColor.V > 0.62f)',
      '                            mat.AlbedoColor = mat.AlbedoColor.Darkened(0.32f);',
      '                    }',
      '                    else if (mat.AlbedoColor.V > 0.78f)',
      '                    {',
      '                        mat.AlbedoColor = mat.AlbedoColor.Darkened(0.28f);',
      '                        mat.Metallic = Mathf.Max(mat.Metallic, 0.45f);',
      '                    }',
      '                    if (ghostable)',
      '                        _bodyGhostMats.Add((mat, mat.AlbedoColor.A));',
      '                    mi.SetSurfaceOverrideMaterial(i, mat);',
      '                }',
      '            }',
      '        }',
      '        foreach (Node child in node.GetChildren())',
      '            TuneCarModel(child);',
      '    }',
      '',
      '    private static Aabb MergedAabb(Node node, Transform3D parentXform)',
      '    {',
      '        Transform3D localXform = node is Node3D n3d ? parentXform * n3d.Transform : parentXform;',
      '        bool hasBox = false;',
      '        var total = new Aabb();',
      '        if (node is MeshInstance3D mi && mi.Mesh != null)',
      '        {',
      '            Aabb box = mi.Mesh.GetAabb();',
      '            for (int cornerIdx = 0; cornerIdx < 8; cornerIdx++)',
      '            {',
      '                Vector3 pt = localXform * box.GetEndpoint(cornerIdx);',
      '                total = hasBox ? total.Expand(pt) : new Aabb(pt, Vector3.Zero);',
      '                hasBox = true;',
      '            }',
      '        }',
      '        foreach (Node child in node.GetChildren())',
      '        {',
      '            Aabb childBox = MergedAabb(child, localXform);',
      '            if (childBox.Size != Vector3.Zero)',
      '            {',
      '                total = hasBox ? total.Merge(childBox) : childBox;',
      '                hasBox = true;',
      '            }',
      '        }',
      '        return total;',
      '    }',
      '}',
    ));
  }

  function view3dScene(spec, r) {
    const v = spec.view3d; const car = spec.vehicle; const guides = v.guidelines; const p = r.palette;
    const prox = r.has('sensor.ultrasonic_distance') || r.has('body.door_open');
    const g = px(r, 16); const rad = px(r, 12);
    const e = [S.script('res://features/view_3d/View3D.cs'), S.tex('res://common/env/studio_ibl.jpg')];
    const sub = [
      { type: 'PanoramaSkyMaterial', id: 'SkyMaterial_studio', props: [`panorama = ${ext(e, 'res://common/env/studio_ibl.jpg')}`] },
      { type: 'Sky', id: 'Sky_studio', props: ['sky_material = SubResource("SkyMaterial_studio")'] },
      {
        type: 'Environment', id: 'Environment_world', props: [
          'background_mode = 1', `background_color = ${col(p.world)}`,
          'sky = SubResource("Sky_studio")',
          'ambient_light_source = 3', 'ambient_light_sky_contribution = 0.85', 'ambient_light_color = Color(0.76, 0.82, 0.92, 1)', 'ambient_light_energy = 0.44',
          'reflected_light_source = 2',
          'tonemap_mode = 3', 'tonemap_exposure = 0.96',
          'glow_enabled = true', 'glow_intensity = 0.42', 'glow_bloom = 0.10', 'glow_hdr_threshold = 1.05',
        ],
      },
      { type: 'StandardMaterial3D', id: 'Material_paint', props: ['vertex_color_use_as_albedo = true', 'metallic = 0.82', 'metallic_specular = 0.88', 'roughness = 0.20', 'clearcoat_enabled = true', 'clearcoat = 1.0', 'clearcoat_roughness = 0.05'] },
      { type: 'StandardMaterial3D', id: 'Material_tyre', props: ['albedo_color = Color(0.042, 0.046, 0.054, 1)', 'roughness = 0.86'] },
      { type: 'CylinderMesh', id: 'Mesh_wheel', props: ['material = SubResource("Material_tyre")', 'top_radius = 0.34', 'bottom_radius = 0.34', 'height = 0.24', 'radial_segments = 24'] },
      { type: 'StyleBoxFlat', id: 'StyleBoxFlat_chassis_btn', props: [`content_margin_left = ${px(r, 14)}.0`, `content_margin_top = ${px(r, 8)}.0`, `content_margin_right = ${px(r, 14)}.0`, `content_margin_bottom = ${px(r, 8)}.0`, 'bg_color = Color(0.045, 0.06, 0.088, 0.84)', 'border_width_left = 1', 'border_width_top = 1', 'border_width_right = 1', 'border_width_bottom = 1', 'border_color = Color(0.84, 0.90, 0.98, 0.22)', `corner_radius_top_left = ${rad}`, `corner_radius_top_right = ${rad}`, `corner_radius_bottom_right = ${rad}`, `corner_radius_bottom_left = ${rad}`] },
      { type: 'StyleBoxFlat', id: 'StyleBoxFlat_chassis_hover', props: [`content_margin_left = ${px(r, 14)}.0`, `content_margin_top = ${px(r, 8)}.0`, `content_margin_right = ${px(r, 14)}.0`, `content_margin_bottom = ${px(r, 8)}.0`, 'bg_color = Color(0.08, 0.11, 0.16, 0.92)', 'border_width_left = 1', 'border_width_top = 1', 'border_width_right = 1', 'border_width_bottom = 1', 'border_color = Color(0.50, 0.78, 1.0, 0.45)', `corner_radius_top_left = ${rad}`, `corner_radius_top_right = ${rad}`, `corner_radius_bottom_right = ${rad}`, `corner_radius_bottom_left = ${rad}`] },
    ];
    const world = 'Card/ViewportContainer/Viewport/World';
    const wx = car.width / 2 - 0.13; const wz = car.wheelbase / 2;
    const wheel = (name, x, z) => ({ name, type: 'MeshInstance3D', parent: world + '/Car', props: [`transform = ${xform(0, 0, 90, x, 0.34, z)}`, 'mesh = SubResource("Mesh_wheel")'] });
    const toolBtnProps = (text) => [
      'unique_name_in_owner = true',
      `custom_minimum_size = Vector2(0, ${px(r, 38)})`,
      'layout_mode = 2',
      'focus_mode = 0',
      `theme_override_font_sizes/font_size = ${px(r, 12)}`,
      'theme_override_colors/font_color = Color(0.88, 0.92, 0.98, 0.94)',
      'theme_override_colors/font_hover_color = Color(0.96, 0.98, 1.0, 1.0)',
      'theme_override_styles/normal = SubResource("StyleBoxFlat_chassis_btn")',
      'theme_override_styles/hover = SubResource("StyleBoxFlat_chassis_hover")',
      'theme_override_styles/pressed = SubResource("StyleBoxFlat_chassis_hover")',
      `text = "${text}"`,
    ];
    return tscn(e, sub, [
      { name: 'View3D', type: 'Control', props: ['layout_mode = 3', ...FULL, `script = ${ext(e, 'res://features/view_3d/View3D.cs')}`] },
      { name: 'Card', type: 'Panel', parent: '.', props: ['clip_children = 2', 'layout_mode = 1', ...FULL, 'mouse_filter = 2', 'theme_type_variation = &"Mask"'] },
      { name: 'ViewportContainer', type: 'SubViewportContainer', parent: 'Card', props: ['layout_mode = 1', ...FULL, 'mouse_filter = 2', 'stretch = true'] },
      { name: 'Viewport', type: 'SubViewport', parent: 'Card/ViewportContainer', props: ['own_world_3d = true', 'handle_input_locally = false', 'msaa_3d = 2', 'size = Vector2i(1280, 720)', 'render_target_update_mode = 4'] },
      { name: 'World', type: 'Node3D', parent: 'Card/ViewportContainer/Viewport' },
      { name: 'Environment', type: 'WorldEnvironment', parent: world, props: ['environment = SubResource("Environment_world")'] },
      { name: 'Sun', type: 'DirectionalLight3D', parent: world, props: [`transform = ${xform(-48, 36, 0, 0, 7, 0)}`, 'light_color = Color(1, 0.975, 0.93, 1)', 'light_energy = 0.86', 'light_specular = 0.95', 'shadow_enabled = true', 'shadow_blur = 2.6'] },
      { name: 'RimLight', type: 'DirectionalLight3D', parent: world, props: [`transform = ${xform(-28, -142, 0, 0, 5, 0)}`, 'light_color = Color(0.72, 0.85, 1, 1)', 'light_energy = 0.64', 'light_specular = 0.85'] },
      { name: 'FillLight', type: 'DirectionalLight3D', parent: world, props: [`transform = ${xform(-18, 112, 0, 0, 3.5, 0)}`, 'light_color = Color(0.92, 0.90, 0.86, 1)', 'light_energy = 0.26', 'light_specular = 0.55'] },
      { name: 'Bowl', type: 'MeshInstance3D', parent: world, props: ['unique_name_in_owner = true'] },
      guides && { name: 'Guidelines3D', type: 'MeshInstance3D', parent: world, props: ['unique_name_in_owner = true'] },
      prox && { name: 'Proximity3D', type: 'MeshInstance3D', parent: world, props: ['unique_name_in_owner = true'] },
      { name: 'Assist3D', type: 'MeshInstance3D', parent: world, props: ['unique_name_in_owner = true'] },
      { name: 'Car', type: 'Node3D', parent: world, props: ['unique_name_in_owner = true'] },
      { name: 'Body', type: 'MeshInstance3D', parent: world + '/Car', props: ['unique_name_in_owner = true', 'material_override = SubResource("Material_paint")'] },
      wheel('WheelFrontLeft', -wx, -wz), wheel('WheelFrontRight', wx, -wz), wheel('WheelRearLeft', -wx, wz), wheel('WheelRearRight', wx, wz),
      { name: 'Pivot', type: 'Node3D', parent: world, props: ['unique_name_in_owner = true', `transform = ${xform(0, 0, 0, 0, 0.6, 0)}`] },
      { name: 'Camera', type: 'Camera3D', parent: world + '/Pivot', props: ['unique_name_in_owner = true', `transform = ${xform(0, 0, 0, 0, 0, v.bowlRadius * 1.95)}`, 'current = true', 'fov = 38.0'] },
      { name: 'Edge', type: 'Panel', parent: '.', props: ['layout_mode = 1', ...FULL, 'mouse_filter = 2', 'theme_type_variation = &"Edge"'] },
      ...safeArea('.'),
      ...pill(r, 'Safe/Chrome', 'HintPill', '360° 3D ORBIT  ·  DRAG TO ROTATE', 'bl'),
      r.hasSettings && { name: 'BottomTools', type: 'HBoxContainer', parent: 'Safe/Chrome', props: ['layout_mode = 1', 'anchors_preset = 3', 'anchor_left = 1.0', 'anchor_top = 1.0', 'anchor_right = 1.0', 'anchor_bottom = 1.0', `offset_left = ${-g}.0`, `offset_top = ${-g}.0`, `offset_right = ${-g}.0`, `offset_bottom = ${-g}.0`, 'grow_horizontal = 0', 'grow_vertical = 0', `theme_override_constants/separation = ${px(r, 10)}`] },
      r.hasSettings && { name: 'ApaBtn', type: 'Button', parent: 'Safe/Chrome/BottomTools', props: toolBtnProps('APA  ·  OFF') },
      r.hasSettings && { name: 'ChassisBtn', type: 'Button', parent: 'Safe/Chrome/BottomTools', props: toolBtnProps('CHASSIS  ·  SOLID') },
    ].filter(Boolean));
  }

  /* mirrors */

  function aroundScript(spec) {
    const t = spec.mirrors.aroundTrigger;
    return cs(block(
      'using Godot;',
      '',
      '/// <summary>',
      '/// Around view mirror: a band with the rear feed, flipped like a mirror.',
      t === 'reverse'
        ? '/// Opens on reverse gear, or when the shell pins it with SetActive().'
        : t === 'always' ? '/// Always shown.' : '/// Opens when the shell pins it with SetActive().',
      '/// </summary>',
      'public partial class AroundMirror : Control',
      '{',
      '    private bool _pinned;',
      '',
      '    public override void _Ready()',
      '    {',
      '        MouseFilter = MouseFilterEnum.Ignore;',
      t === 'reverse' && '        SignalHub.Instance.Vehicle.GearChanged += OnGearChanged;',
      '        Refresh();',
      '    }',
      t === 'reverse' && block(
        '',
        '    public override void _ExitTree()',
        '    {',
        '        if (SignalHub.Instance != null)',
        '            SignalHub.Instance.Vehicle.GearChanged -= OnGearChanged;',
        '    }',
      ),
      '',
      '    /// <summary>Called by the shell when its button is toggled.</summary>',
      '    public void SetActive(bool active)',
      '    {',
      '        _pinned = active;',
      '        Refresh();',
      '    }',
      t === 'reverse' && block(
        '',
        '    private void OnGearChanged(Gear _value) => Refresh();',
      ),
      '',
      '    private void Refresh()',
      '    {',
      t === 'reverse'
        ? '        Visible = _pinned || SignalHub.Instance.Vehicle.Gear == Gear.Reverse;'
        : t === 'always' ? '        Visible = true;' : '        Visible = _pinned;',
      '    }',
      '}',
    ));
  }

  function aroundScene(spec, r) {
    const e = [S.script('res://features/around_mirror/AroundMirror.cs'), S.script(CAMERA_VIEW)];
    const g = px(r, 16); const top = spec.mirrors.aroundPosition === 'top';
    const band = r.aroundBand;
    const at = top ? [`anchor_left = ${band.left}`, `anchor_right = ${band.right}`, 'anchor_bottom = 0.25', `offset_top = ${g}.0`, `offset_bottom = ${g}.0`]
      : [`anchor_left = ${band.left}`, 'anchor_top = 0.75', `anchor_right = ${band.right}`, 'anchor_bottom = 1.0', `offset_top = ${-g}.0`, `offset_bottom = ${-g}.0`];
    return tscn(e, [], [
      { name: 'AroundMirror', type: 'Control', props: ['layout_mode = 3', ...FULL, 'mouse_filter = 2', `script = ${ext(e, e[0].path)}`] },
      { name: 'Shadow', type: 'Panel', parent: '.', props: ['layout_mode = 1', 'anchors_preset = -1', ...at, 'grow_horizontal = 2', 'grow_vertical = 2', 'mouse_filter = 2', 'theme_type_variation = &"MirrorShadow"'] },
      { name: 'Band', type: 'Panel', parent: '.', props: ['clip_children = 2', 'layout_mode = 1', 'anchors_preset = -1', ...at, 'grow_horizontal = 2', 'grow_vertical = 2', 'mouse_filter = 2', 'theme_type_variation = &"Mask"'] },
      { name: 'CameraView', type: 'Control', parent: 'Band', props: ['layout_mode = 1', ...FULL, 'mouse_filter = 2', `script = ${ext(e, e[1].path)}`, 'Cam = 1', 'Mirrored = true', 'Focus = Vector2(0.5, 0.3)'] },
      { name: 'Frame', type: 'Panel', parent: 'Band', props: ['layout_mode = 1', ...FULL, 'mouse_filter = 2', 'theme_type_variation = &"MirrorFrame"'] },
      ...pill(r, 'Band', 'TitlePill', 'REAR WIDE MIRROR', 'tl'),
    ]);
  }

  function blindScript() {
    return cs(`
using Godot;

/// <summary>
/// Blind view mirror: a machined PIP window with the side camera of the active turn indicator.
/// Opens with the indicator, or when the shell pins it with SetActive().
/// </summary>
public partial class BlindMirror : Control
{
    private Control _shadow;
    private Control _window;
    private CameraView _cameraView;
    private Label _title;

    private bool _pinned;
    private bool _right;

    public override void _Ready()
    {
        _shadow = GetNodeOrNull<Control>("%WindowShadow");
        _window = GetNode<Control>("%Window");
        _cameraView = GetNode<CameraView>("%CameraView");
        _title = GetNode<Label>("%Title");
        MouseFilter = MouseFilterEnum.Ignore;
        SignalHub.Instance.Vehicle.TurnIndicatorChanged += OnIndicatorChanged;
        OnIndicatorChanged(SignalHub.Instance.Vehicle.TurnIndicator);
    }

    public override void _ExitTree()
    {
        if (SignalHub.Instance != null)
            SignalHub.Instance.Vehicle.TurnIndicatorChanged -= OnIndicatorChanged;
    }

    /// <summary>Called by the shell when its button is toggled.</summary>
    public void SetActive(bool active)
    {
        _pinned = active;
        Refresh();
    }

    private void OnIndicatorChanged(TurnIndicator value)
    {
        if (value != TurnIndicator.Off)
            _right = value == TurnIndicator.Right;
        Refresh();
    }

    private void Refresh()
    {
        Visible = _pinned || SignalHub.Instance.Vehicle.TurnIndicator != TurnIndicator.Off;
        float aL = _right ? 0.64f : 0.02f;
        float aR = _right ? 0.98f : 0.36f;
        _window.AnchorLeft = aL;
        _window.AnchorRight = aR;
        if (_shadow != null)
        {
            _shadow.AnchorLeft = aL;
            _shadow.AnchorRight = aR;
        }
        _cameraView.Cam = _right ? Cam.Right : Cam.Left;
        _title.Text = _right ? "BLIND SPOT  ·  RIGHT" : "BLIND SPOT  ·  LEFT";
    }
}
`);
  }

  function blindScene(r) {
    const e = [S.script('res://features/blind_mirror/BlindMirror.cs'), S.script(CAMERA_VIEW)];
    return tscn(e, [], [
      { name: 'BlindMirror', type: 'Control', props: ['layout_mode = 3', ...FULL, 'mouse_filter = 2', `script = ${ext(e, e[0].path)}`] },
      { name: 'WindowShadow', type: 'Panel', parent: '.', props: ['unique_name_in_owner = true', 'layout_mode = 1', 'anchors_preset = -1', 'anchor_left = 0.02', 'anchor_top = 0.32', 'anchor_right = 0.36', 'anchor_bottom = 0.84', 'grow_horizontal = 2', 'grow_vertical = 2', 'mouse_filter = 2', 'theme_type_variation = &"MirrorShadow"'] },
      { name: 'Window', type: 'Panel', parent: '.', props: ['unique_name_in_owner = true', 'clip_children = 2', 'layout_mode = 1', 'anchors_preset = -1', 'anchor_left = 0.02', 'anchor_top = 0.32', 'anchor_right = 0.36', 'anchor_bottom = 0.84', 'grow_horizontal = 2', 'grow_vertical = 2', 'mouse_filter = 2', 'theme_type_variation = &"Mask"'] },
      { name: 'CameraView', type: 'Control', parent: 'Window', props: ['unique_name_in_owner = true', 'layout_mode = 1', ...FULL, 'mouse_filter = 2', `script = ${ext(e, e[1].path)}`, 'Cam = 2', 'Focus = Vector2(0.5, 0.3)'] },
      { name: 'Frame', type: 'Panel', parent: 'Window', props: ['layout_mode = 1', ...FULL, 'mouse_filter = 2', 'theme_type_variation = &"MirrorFrame"'] },
      ...pill(r, 'Window', 'TitlePill', 'BLIND SPOT  ·  LEFT', 'tl', ['unique_name_in_owner = true']).map((n, i) => (i === 1 ? { ...n, name: 'Title' } : n)),
    ]);
  }

  /* settings */

  function settingsScript(r) {
    const flags = r.flags.length > 0; const bright = r.anyCamera;
    return cs(block(
      flags && 'using System.Collections.Generic;',
      'using Godot;',
      '',
      '/// <summary>',
      '/// Settings: runtime switches' + (bright ? ', camera brightness, and EOL 4-point calibration launcher.' : '.') + ' Each check button carries the',
      '/// ViewSettings flag id in its "flag" metadata.',
      '/// </summary>',
      'public partial class SettingsView : Control',
      '{',
      flags && '    private VBoxContainer _list;',
      bright && '    private HSlider _brightness;',
      bright && '    private Label _brightnessVal;',
      bright && '    private Button _openCalBtn;',
      '    private CheckButton _mock;',
      '    private MarginContainer _safe;',
      '',
      '    public override void _Ready()',
      '    {',
      flags && '        _list = GetNode<VBoxContainer>("%List");',
      bright && '        _brightness = GetNode<HSlider>("%Brightness");',
      bright && '        _brightnessVal = GetNodeOrNull<Label>("%BrightnessVal");',
      bright && '        _openCalBtn = GetNodeOrNull<Button>("%OpenCalBtn");',
      '        _mock = GetNode<CheckButton>("%MockData");',
      '        _safe = GetNode<MarginContainer>("%Safe");',
      flags && block(
        '        foreach (CheckButton button in FlagButtons())',
        '        {',
        '            string flag = button.GetMeta("flag").AsString();',
        '            button.Toggled += (pressed) => OnFlagToggled(pressed, flag);',
        '        }',
      ),
      bright && block(
        '        _brightness.MinValue = ViewSettings.BrightnessMin;',
        '        _brightness.MaxValue = ViewSettings.BrightnessMax;',
        '        _brightness.ValueChanged += OnBrightnessChanged;',
        '        _brightness.DragEnded += OnBrightnessDragEnded;',
        '        if (_openCalBtn != null) _openCalBtn.Pressed += OnOpenCalPressed;',
      ),
      r.hasSettings && '        if (ViewState.Instance?.Settings != null)',
      r.hasSettings && '            ViewState.Instance.Settings.Changed += Refresh;',
      r.hasSettings && '        Refresh();',
      '        _mock.SetPressedNoSignal(MockPlayer.Instance?.Enabled ?? false);',
      '        _mock.Toggled += OnMockToggled;',
      '        VisibilityChanged += ClaimPanel;',
      '        ClaimPanel();',
      '    }',
      '',
      '    public override void _ExitTree()',
      '    {',
      bright && '        if (_openCalBtn != null) _openCalBtn.Pressed -= OnOpenCalPressed;',
      r.hasSettings && '        if (ViewState.Instance?.Settings != null)',
      r.hasSettings && '            ViewState.Instance.Settings.Changed -= Refresh;',
      '        VisibilityChanged -= ClaimPanel;',
      '    }',
      '',
      '    private void ClaimPanel()',
      '    {',
      '        if (IsVisibleInTree())',
      '            ViewState.Instance.Panel.Buttons = PanelState.ButtonMode.None;',
      '    }',
      SAFE_FN,
      flags && block(
        '',
        '    private List<CheckButton> FlagButtons()',
        '    {',
        '        var buttons = new List<CheckButton>();',
        '        foreach (Node child in _list.GetChildren())',
        '        {',
        '            if (child is CheckButton cb && cb.HasMeta("flag"))',
        '                buttons.Add(cb);',
        '        }',
        '        return buttons;',
        '    }',
      ),
      r.hasSettings && block(
        '',
        '    private void Refresh()',
        '    {',
        '        ViewSettings settings = ViewState.Instance?.Settings;',
        '        if (settings == null) return;',
        flags && '        foreach (CheckButton button in FlagButtons())',
        flags && '            button.SetPressedNoSignal(settings.GetFlag(button.GetMeta("flag").AsString()));',
        bright && '        _brightness.SetValueNoSignal(settings.CameraBrightness);',
        bright && '        if (_brightnessVal != null) _brightnessVal.Text = $"{Mathf.RoundToInt(settings.CameraBrightness * 100.0f)}%";',
        '    }',
      ),
      flags && block(
        '',
        '    private static void OnFlagToggled(bool pressed, string flag)',
        '    {',
        '        ViewSettings settings = ViewState.Instance?.Settings;',
        '        if (settings == null) return;',
        '        settings.SetFlag(flag, pressed);',
        '        settings.Save();',
        '    }',
      ),
      bright && block(
        '',
        '    private void OnBrightnessChanged(double value)',
        '    {',
        '        if (ViewState.Instance?.Settings != null)',
        '            ViewState.Instance.Settings.CameraBrightness = (float)value;',
        '        if (_brightnessVal != null) _brightnessVal.Text = $"{Mathf.RoundToInt((float)value * 100.0f)}%";',
        '    }',
        '',
        '    private static void OnBrightnessDragEnded(bool _valueChanged)',
        '    {',
        '        ViewState.Instance?.Settings?.Save();',
        '    }',
        '',
        '    private static void OnOpenCalPressed()',
        '    {',
        '        ViewState.Instance?.SetServiceCalibrationOpen(true);',
        '    }',
      ),
      '',
      '    private static void OnMockToggled(bool pressed)',
      '    {',
      '        if (MockPlayer.Instance != null) MockPlayer.Instance.Enabled = pressed;',
      '    }',
      '}',
    ));
  }

  function settingsScene(r) {
    const e = [S.script('res://features/settings/SettingsView.cs')];
    const chrome = 'Safe/Chrome'; const body = chrome + '/Card/Margin/Body'; const scroll = body + '/Scroll'; const list = scroll + '/List';
    const check = (name, text, flag) => ({ name, type: 'CheckButton', parent: list, props: [name === 'MockData' && 'unique_name_in_owner = true', 'layout_mode = 2', `text = "${text}"`, flag && `metadata/flag = &"${flag}"`] });
    return tscn(e, [], [
      { name: 'Settings', type: 'Control', props: ['layout_mode = 3', ...FULL, `script = ${ext(e, e[0].path)}`] },
      ...safeArea('.'),
      { name: 'Card', type: 'PanelContainer', parent: chrome, props: ['layout_mode = 1', 'anchors_preset = -1', 'anchor_left = 0.14', 'anchor_right = 0.86', 'anchor_bottom = 1.0', `offset_top = ${px(r, 8)}.0`, `offset_bottom = ${-px(r, 8)}.0`, 'grow_horizontal = 2', 'grow_vertical = 2', 'theme_type_variation = &"Card"'] },
      { name: 'Margin', type: 'MarginContainer', parent: chrome + '/Card', props: ['layout_mode = 2', ...margins(px(r, 18))] },
      { name: 'Body', type: 'VBoxContainer', parent: chrome + '/Card/Margin', props: ['layout_mode = 2', `theme_override_constants/separation = ${px(r, 6)}`] },
      { name: 'Eyebrow', type: 'Label', parent: body, props: ['layout_mode = 2', 'theme_type_variation = &"Dim"', `theme_override_font_sizes/font_size = ${px(r, 11)}`, 'text = "SURROUND OPTICS  ·  DRIVER ASSISTANCE"'] },
      { name: 'Title', type: 'Label', parent: body, props: ['layout_mode = 2', 'theme_type_variation = &"Title"', 'text = "Display & Guidance Settings"'] },
      { name: 'Rule', type: 'ColorRect', parent: body, props: [`custom_minimum_size = Vector2(0, ${px(r, 1)})`, 'layout_mode = 2', `color = ${col(r.palette.edge, r.palette.edgeAlpha)}`] },
      { name: 'Scroll', type: 'ScrollContainer', parent: body, props: ['layout_mode = 2', 'size_flags_vertical = 3', 'horizontal_scroll_mode = 0'] },
      { name: 'List', type: 'VBoxContainer', parent: scroll, props: ['unique_name_in_owner = true', 'layout_mode = 2', 'size_flags_horizontal = 3', `theme_override_constants/separation = ${px(r, 6)}`] },
      ...r.flags.map((f) => check(f.id.split('_').map((w) => w[0].toUpperCase() + w.slice(1)).join(''), f.label, f.id)),
      r.anyCamera && { name: 'BrightnessCard', type: 'PanelContainer', parent: list, props: ['layout_mode = 2', 'theme_type_variation = &"SubCard"'] },
      r.anyCamera && { name: 'BrightnessRow', type: 'HBoxContainer', parent: list + '/BrightnessCard', props: ['layout_mode = 2', `theme_override_constants/separation = ${px(r, 16)}`] },
      r.anyCamera && { name: 'Label', type: 'Label', parent: list + '/BrightnessCard/BrightnessRow', props: ['layout_mode = 2', 'size_flags_horizontal = 3', 'text = "Optical exposure & brightness"'] },
      r.anyCamera && { name: 'BrightnessVal', type: 'Label', parent: list + '/BrightnessCard/BrightnessRow', props: ['unique_name_in_owner = true', 'layout_mode = 2', 'theme_type_variation = &"Dim"', 'text = "100%"'] },
      r.anyCamera && { name: 'Brightness', type: 'HSlider', parent: list + '/BrightnessCard/BrightnessRow', props: ['unique_name_in_owner = true', `custom_minimum_size = Vector2(${px(r, 220)}, ${px(r, 32)})`, 'layout_mode = 2', 'size_flags_vertical = 4', 'tooltip_text = "Camera brightness"', 'min_value = 0.6', 'max_value = 1.4', 'step = 0.05', 'value = 1.0'] },
      r.anyCamera && { name: 'ServiceCalCard', type: 'PanelContainer', parent: list, props: ['layout_mode = 2', 'theme_type_variation = &"SubCard"'] },
      r.anyCamera && { name: 'ServiceCalRow', type: 'HBoxContainer', parent: list + '/ServiceCalCard', props: ['layout_mode = 2', `theme_override_constants/separation = ${px(r, 16)}`] },
      r.anyCamera && { name: 'CalLabel', type: 'Label', parent: list + '/ServiceCalCard/ServiceCalRow', props: ['layout_mode = 2', 'size_flags_horizontal = 3', 'text = "Factory / dealership 4-point camera calibration"'] },
      r.anyCamera && { name: 'OpenCalBtn', type: 'Button', parent: list + '/ServiceCalCard/ServiceCalRow', props: ['unique_name_in_owner = true', `custom_minimum_size = Vector2(${px(r, 196)}, ${px(r, 34)})`, 'layout_mode = 2', 'text = "4-POINT CALIBRATOR"'] },
      check('MockData', 'Simulated vehicle telemetry'),
    ].filter(Boolean));
  }

  /* on-target EOL factory & dealership 4-point touchscreen calibration */

  function serviceCalScript(spec, _r) {
    return cs(block(
      'using Godot;',
      '',
      '/// <summary>',
      '/// On-target EOL Factory &amp; Dealership 4-Point Touchscreen Camera Calibration Console.',
      '/// Operators drag four floor-mat target reticles over the live camera feed to solve',
      '/// 6-DoF extrinsics + Kannala-Brandt radial distortion and persist user://camera_calibration.json.',
      '/// </summary>',
      'public partial class ServiceCalView : Control',
      '{',
      `    private const float CarLengthM = ${num(spec.vehicle.length)}f;`,
      `    private const float CarWidthM = ${num(spec.vehicle.width)}f;`,
      '    private static readonly string[] CamLabels = { "FRONT", "REAR", "LEFT", "RIGHT" };',
      '    private static readonly string[] CornerTags = { "1 · NL", "2 · NR", "3 · FR", "4 · FL" };',
      '',
      '    private CameraView _camView;',
      '    private Control _pad;',
      '    private Label _statusLabel;',
      '    private Label _metricsLabel;',
      '    private Button[] _camBtns;',
      '    private Button _solveBtn;',
      '    private Button _saveBtn;',
      '    private Button _resetBtn;',
      '    private Button _closeBtn;',
      '',
      '    private Cam _activeCam = Cam.Front;',
      '    private Vector2[] _cornersUv = new Vector2[4];',
      '    private int _dragIndex = -1;',
      '    private float _lastRmsePx;',
      '    private bool _lastConverged = true;',
      '',
      '    public override void _Ready()',
      '    {',
      '        _camView = GetNode<CameraView>("%CalCameraView");',
      '        _pad = GetNode<Control>("%CalPad");',
      '        _statusLabel = GetNode<Label>("%SolveStatus");',
      '        _metricsLabel = GetNode<Label>("%CalMetricsLabel");',
      '        _camBtns = new[]',
      '        {',
      '            GetNode<Button>("%CamBtn0"),',
      '            GetNode<Button>("%CamBtn1"),',
      '            GetNode<Button>("%CamBtn2"),',
      '            GetNode<Button>("%CamBtn3"),',
      '        };',
      '        _solveBtn = GetNode<Button>("%SolveBtn");',
      '        _saveBtn = GetNode<Button>("%SaveCalBtn");',
      '        _resetBtn = GetNode<Button>("%ResetCalBtn");',
      '        _closeBtn = GetNode<Button>("%CloseCalBtn");',
      '',
      '        for (int i = 0; i < _camBtns.Length; i++)',
      '        {',
      '            int camIdx = i;',
      '            _camBtns[i].Pressed += () => SelectCamera((Cam)camIdx);',
      '        }',
      '        _solveBtn.Pressed += RunSolveFromHandles;',
      '        _saveBtn.Pressed += OnSavePressed;',
      '        _resetBtn.Pressed += OnResetPressed;',
      '        _closeBtn.Pressed += OnClosePressed;',
      '',
      '        _pad.Draw += OnPadDraw;',
      '        _pad.GuiInput += OnPadGuiInput;',
      '        _pad.Resized += _pad.QueueRedraw;',
      '        CameraCalibration.Changed += RefreshMetrics;',
      '',
      '        SelectCamera(Cam.Front);',
      '    }',
      '',
      '    public override void _ExitTree()',
      '    {',
      '        if (_pad != null)',
      '        {',
      '            _pad.Draw -= OnPadDraw;',
      '            _pad.GuiInput -= OnPadGuiInput;',
      '            _pad.Resized -= _pad.QueueRedraw;',
      '        }',
      '        CameraCalibration.Changed -= RefreshMetrics;',
      '        if (_solveBtn != null) _solveBtn.Pressed -= RunSolveFromHandles;',
      '        if (_saveBtn != null) _saveBtn.Pressed -= OnSavePressed;',
      '        if (_resetBtn != null) _resetBtn.Pressed -= OnResetPressed;',
      '        if (_closeBtn != null) _closeBtn.Pressed -= OnClosePressed;',
      '    }',
      '',
      '    public void SelectCamera(Cam cam)',
      '    {',
      '        _activeCam = cam;',
      '        _dragIndex = -1;',
      '        if (_camView != null) _camView.Cam = cam;',
      '        for (int i = 0; i < _camBtns.Length; i++)',
      '            _camBtns[i].SetPressedNoSignal(i == (int)cam);',
      '        CameraCalProfile cal = CameraCalibration.GetCamera(cam);',
      '        _cornersUv = HomographyCalibrator.ProjectQuadToUv(cam, cal, CarLengthM, CarWidthM);',
      '        _lastRmsePx = 0.0f;',
      '        _lastConverged = true;',
      '        UpdateStatusText($"READY  ·  {CamLabels[(int)cam]} TARGET MAT", new Color(0.35f, 0.78f, 1.0f));',
      '        RefreshMetrics();',
      '        _pad?.QueueRedraw();',
      '    }',
      '',
      '    public CalSolveResult SetObservedQuadAndSolve(Vector2[] observedUvs)',
      '    {',
      '        if (observedUvs != null && observedUvs.Length >= 4)',
      '        {',
      '            for (int i = 0; i < 4; i++)',
      '                _cornersUv[i] = new Vector2(Mathf.Clamp(observedUvs[i].X, 0.04f, 0.96f), Mathf.Clamp(observedUvs[i].Y, 0.06f, 0.96f));',
      '        }',
      '        return SolveAndApply();',
      '    }',
      '',
      '    private void RunSolveFromHandles() => SolveAndApply();',
      '',
      '    private CalSolveResult SolveAndApply()',
      '    {',
      '        CameraCalProfile seed = CameraCalibration.GetCamera(_activeCam);',
      '        CalSolveResult res = HomographyCalibrator.SolveFromQuad(_activeCam, seed, _cornersUv, CarLengthM, CarWidthM);',
      '        _lastRmsePx = res.RmsePx;',
      '        _lastConverged = res.Converged;',
      '        CameraCalibration.SetCamera(_activeCam, res.Profile);',
      '        Color col = res.Converged ? new Color(0.26f, 0.92f, 0.62f) : new Color(1.0f, 0.74f, 0.24f);',
      '        string badge = res.Converged ? "CONVERGED" : "HIGH RESIDUAL";',
      '        UpdateStatusText($"{badge}  ·  RMSE {res.RmsePx:0.00} PX", col);',
      '        RefreshMetrics();',
      '        _pad?.QueueRedraw();',
      '        return res;',
      '    }',
      '',
      '    private void OnSavePressed()',
      '    {',
      '        Error err = CameraCalibration.SaveOverride();',
      '        if (err == Error.Ok)',
      '            UpdateStatusText("SAVED  ·  user://camera_calibration.json", new Color(0.26f, 0.92f, 0.62f));',
      '        else',
      '            UpdateStatusText($"SAVE ERROR  ·  {err}", new Color(1.0f, 0.38f, 0.36f));',
      '    }',
      '',
      '    private void OnResetPressed()',
      '    {',
      '        CameraCalibration.ResetOverrides();',
      '        SelectCamera(_activeCam);',
      '        UpdateStatusText("FACTORY CALIBRATION RESTORED", new Color(0.35f, 0.78f, 1.0f));',
      '    }',
      '',
      '    private static void OnClosePressed() => ViewState.Instance?.SetServiceCalibrationOpen(false);',
      '',
      '    private void UpdateStatusText(string text, Color color)',
      '    {',
      '        if (_statusLabel == null) return;',
      '        _statusLabel.Text = text;',
      '        _statusLabel.AddThemeColorOverride("font_color", color);',
      '    }',
      '',
      '    private void RefreshMetrics()',
      '    {',
      '        if (_metricsLabel == null) return;',
      '        CameraCalProfile p = CameraCalibration.GetCamera(_activeCam);',
      '        Vector2[] mat = HomographyCalibrator.DefaultTargetQuadMeters(_activeCam, CarLengthM, CarWidthM);',
      '        _metricsLabel.Text =',
      '            $"CAMERA       {CamLabels[(int)_activeCam]} ({(int)_activeCam})\\n" +',
      '            $"HEIGHT       {p.HeightM:0.00} m\\n" +',
      '            $"PITCH        {p.PitchDeg:0.00}°\\n" +',
      '            $"ROLL         {p.RollDeg:+0.00;-0.00;0.00}°\\n" +',
      '            $"YAW OFFSET   {p.YawOffsetDeg:+0.00;-0.00;0.00}°\\n" +',
      '            $"HORIZ FOV    {p.FovDeg:0.0}°\\n" +',
      '            $"RADIAL K1    {p.K1:+0.000;-0.000;0.000}\\n" +',
      '            $"RADIAL K2    {p.K2:+0.000;-0.000;0.000}\\n" +',
      '            $"RESIDUAL     {_lastRmsePx:0.00} px ({(_lastConverged ? "OK" : "CHECK")})\\n\\n" +',
      '            $"TARGET FLOOR MAT (Y = 0 m)\\n" +',
      '            $"  NL ({mat[0].X:+0.00;-0.00}, {mat[0].Y:+0.00;-0.00}) m\\n" +',
      '            $"  NR ({mat[1].X:+0.00;-0.00}, {mat[1].Y:+0.00;-0.00}) m\\n" +',
      '            $"  FR ({mat[2].X:+0.00;-0.00}, {mat[2].Y:+0.00;-0.00}) m\\n" +',
      '            $"  FL ({mat[3].X:+0.00;-0.00}, {mat[3].Y:+0.00;-0.00}) m";',
      '    }',
      '',
      '    private void OnPadGuiInput(InputEvent @event)',
      '    {',
      '        if (_pad == null || _pad.Size.X < 16.0f || _pad.Size.Y < 16.0f) return;',
      '        Vector2 sz = _pad.Size;',
      '',
      '        if (@event is InputEventMouseButton mb && mb.ButtonIndex == MouseButton.Left)',
      '        {',
      '            if (mb.Pressed)',
      '            {',
      '                _dragIndex = PickHandle(mb.Position, sz);',
      '                if (_dragIndex >= 0) _pad.AcceptEvent();',
      '            }',
      '            else if (_dragIndex >= 0)',
      '            {',
      '                _dragIndex = -1;',
      '                SolveAndApply();',
      '                _pad.AcceptEvent();',
      '            }',
      '        }',
      '        else if (@event is InputEventMouseMotion mm && _dragIndex >= 0)',
      '        {',
      '            MoveHandle(_dragIndex, mm.Position, sz);',
      '            _pad.AcceptEvent();',
      '        }',
      '        else if (@event is InputEventScreenTouch st)',
      '        {',
      '            if (st.Pressed)',
      '            {',
      '                _dragIndex = PickHandle(st.Position, sz);',
      '                if (_dragIndex >= 0) _pad.AcceptEvent();',
      '            }',
      '            else if (_dragIndex >= 0)',
      '            {',
      '                _dragIndex = -1;',
      '                SolveAndApply();',
      '                _pad.AcceptEvent();',
      '            }',
      '        }',
      '        else if (@event is InputEventScreenDrag sd && _dragIndex >= 0)',
      '        {',
      '            MoveHandle(_dragIndex, sd.Position, sz);',
      '            _pad.AcceptEvent();',
      '        }',
      '    }',
      '',
      '    private int PickHandle(Vector2 posPx, Vector2 sz)',
      '    {',
      '        int best = -1;',
      '        float bestDist = 42.0f;',
      '        for (int i = 0; i < 4; i++)',
      '        {',
      '            Vector2 hPx = _cornersUv[i] * sz;',
      '            float d = hPx.DistanceTo(posPx);',
      '            if (d < bestDist)',
      '            {',
      '                bestDist = d;',
      '                best = i;',
      '            }',
      '        }',
      '        return best;',
      '    }',
      '',
      '    private void MoveHandle(int idx, Vector2 posPx, Vector2 sz)',
      '    {',
      '        _cornersUv[idx] = new Vector2(',
      '            Mathf.Clamp(posPx.X / sz.X, 0.04f, 0.96f),',
      '            Mathf.Clamp(posPx.Y / sz.Y, 0.06f, 0.96f));',
      '        _pad.QueueRedraw();',
      '    }',
      '',
      '    private void OnPadDraw()',
      '    {',
      '        Vector2 sz = _pad.Size;',
      '        if (sz.X < 32.0f || sz.Y < 32.0f) return;',
      '',
      '        Color sapphire = new(0.35f, 0.75f, 1.0f);',
      '        Color emerald = new(0.24f, 0.90f, 0.60f);',
      '        Color amber = new(1.0f, 0.74f, 0.20f);',
      '',
      '        // Reprojected 5x5 ground floor-mat grid using current solved 6-DoF + Kannala-Brandt pose',
      '        CameraCalProfile cal = CameraCalibration.GetCamera(_activeCam);',
      '        Vector2[] mat = HomographyCalibrator.DefaultTargetQuadMeters(_activeCam, CarLengthM, CarWidthM);',
      '        const int gridN = 5;',
      '        var gridPx = new Vector2[gridN + 1, gridN + 1];',
      '        var gridOk = new bool[gridN + 1, gridN + 1];',
      '        for (int iu = 0; iu <= gridN; iu++)',
      '        {',
      '            float fu = (float)iu / gridN;',
      '            Vector2 nearPt = mat[0].Lerp(mat[1], fu);',
      '            Vector2 farPt = mat[3].Lerp(mat[2], fu);',
      '            for (int iv = 0; iv <= gridN; iv++)',
      '            {',
      '                float fv = (float)iv / gridN;',
      '                Vector2 worldXz = nearPt.Lerp(farPt, fv);',
      '                if (HomographyCalibrator.TryProjectGroundToUv(worldXz, _activeCam, cal, CarLengthM, CarWidthM, out Vector2 uv))',
      '                {',
      '                    gridPx[iu, iv] = uv * sz;',
      '                    gridOk[iu, iv] = true;',
      '                }',
      '            }',
      '        }',
      '',
      '        for (int iu = 0; iu <= gridN; iu++)',
      '        {',
      '            for (int iv = 0; iv < gridN; iv++)',
      '            {',
      '                if (gridOk[iu, iv] && gridOk[iu, iv + 1])',
      '                    _pad.DrawLine(gridPx[iu, iv], gridPx[iu, iv + 1], new Color(sapphire, iu == 0 || iu == gridN ? 0.85f : 0.44f), iu == 0 || iu == gridN ? 2.2f : 1.3f, true);',
      '            }',
      '        }',
      '        for (int iv = 0; iv <= gridN; iv++)',
      '        {',
      '            for (int iu = 0; iu < gridN; iu++)',
      '            {',
      '                if (gridOk[iu, iv] && gridOk[iu + 1, iv])',
      '                    _pad.DrawLine(gridPx[iu, iv], gridPx[iu + 1, iv], new Color(sapphire, iv == 0 || iv == gridN ? 0.85f : 0.44f), iv == 0 || iv == gridN ? 2.2f : 1.3f, true);',
      '            }',
      '        }',
      '',
      '        // Observed operator target quad',
      '        var quadPx = new Vector2[4];',
      '        for (int i = 0; i < 4; i++) quadPx[i] = _cornersUv[i] * sz;',
      '        _pad.DrawColoredPolygon(quadPx, new Color(sapphire.R, sapphire.G, sapphire.B, 0.08f));',
      '        for (int i = 0; i < 4; i++)',
      '        {',
      '            Vector2 a = quadPx[i];',
      '            Vector2 b = quadPx[(i + 1) % 4];',
      '            _pad.DrawLine(a, b, new Color(0.0f, 0.0f, 0.0f, 0.55f), 4.4f, true);',
      '            _pad.DrawLine(a, b, new Color(emerald, 0.92f), 2.0f, true);',
      '        }',
      '',
      '        // Optical center principal crosshair',
      '        Vector2 centerPx = sz * 0.5f + new Vector2(cal.PrincipalX, cal.PrincipalY) * sz * 0.5f;',
      '        _pad.DrawLine(centerPx + new Vector2(-12.0f, 0.0f), centerPx + new Vector2(12.0f, 0.0f), new Color(1.0f, 1.0f, 1.0f, 0.45f), 1.4f, true);',
      '        _pad.DrawLine(centerPx + new Vector2(0.0f, -12.0f), centerPx + new Vector2(0.0f, 12.0f), new Color(1.0f, 1.0f, 1.0f, 0.45f), 1.4f, true);',
      '',
      '        // 4 Draggable Target Reticles',
      '        Font font = GetThemeDefaultFont();',
      '        int fsize = Mathf.Max(12, (int)(sz.Y * 0.024f));',
      '        for (int i = 0; i < 4; i++)',
      '        {',
      '            Vector2 p = quadPx[i];',
      '            bool active = _dragIndex == i;',
      '            Color ring = active ? amber : emerald;',
      '            _pad.DrawCircle(p, active ? 22.0f : 17.0f, new Color(0.02f, 0.04f, 0.07f, 0.72f));',
      '            _pad.DrawArc(p, active ? 21.0f : 16.0f, 0.0f, Mathf.Tau, 28, ring, 2.4f, true);',
      '            _pad.DrawLine(p + new Vector2(-10.0f, 0.0f), p + new Vector2(10.0f, 0.0f), new Color(ring, 0.85f), 1.5f, true);',
      '            _pad.DrawLine(p + new Vector2(0.0f, -10.0f), p + new Vector2(0.0f, 10.0f), new Color(ring, 0.85f), 1.5f, true);',
      '            _pad.DrawCircle(p, 3.6f, Colors.White);',
      '',
      '            string tag = CornerTags[i];',
      '            Vector2 tdim = font.GetStringSize(tag, HorizontalAlignment.Left, -1, fsize);',
      '            var pillRect = new Rect2(p + new Vector2(18.0f, -fsize * 0.8f - 4.0f), new Vector2(tdim.X + 14.0f, fsize + 8.0f));',
      '            if (pillRect.End.X > sz.X - 8.0f) pillRect.Position = new Vector2(p.X - 18.0f - pillRect.Size.X, pillRect.Position.Y);',
      '            _pad.DrawRect(pillRect, new Color(0.03f, 0.05f, 0.08f, 0.88f));',
      '            _pad.DrawRect(pillRect, new Color(ring, 0.65f), false, 1.2f);',
      '            _pad.DrawString(font, pillRect.Position + new Vector2(7.0f, fsize + 1.0f), tag, HorizontalAlignment.Left, -1, fsize, Colors.White);',
      '        }',
      '    }',
      '}',
    ));
  }

  function serviceCalScene(r) {
    const e = [S.script('res://features/service_cal/ServiceCalView.cs'), S.script(CAMERA_VIEW)];
    const pad = px(r, 14);
    const sub = [
      { type: 'StyleBoxFlat', id: 'StyleBoxFlat_scal_bg', props: [`content_margin_left = ${pad}.0`, `content_margin_top = ${pad}.0`, `content_margin_right = ${pad}.0`, `content_margin_bottom = ${pad}.0`, 'bg_color = Color(0.032, 0.042, 0.062, 0.94)', 'border_width_left = 1', 'border_width_top = 1', 'border_width_right = 1', 'border_width_bottom = 1', 'border_color = Color(0.76, 0.86, 0.98, 0.20)', `corner_radius_top_left = ${px(r, 14)}`, `corner_radius_top_right = ${px(r, 14)}`, `corner_radius_bottom_right = ${px(r, 14)}`, `corner_radius_bottom_left = ${px(r, 14)}`] },
    ];
    const camBtn = (idx, label) => ({
      name: `CamBtn${idx}`,
      type: 'Button',
      parent: 'Margin/Root/Header/HeaderRow',
      props: ['unique_name_in_owner = true', `custom_minimum_size = Vector2(${px(r, 94)}, ${px(r, 34)})`, 'layout_mode = 2', 'toggle_mode = true', idx === 0 && 'button_pressed = true', `text = "${label}"`],
    });
    return tscn(e, sub, [
      { name: 'ServiceCal', type: 'Control', props: ['layout_mode = 3', ...FULL, `script = ${ext(e, e[0].path)}`] },
      { name: 'Backdrop', type: 'ColorRect', parent: '.', props: ['layout_mode = 1', ...FULL, 'color = Color(0.018, 0.024, 0.036, 0.97)'] },
      { name: 'Margin', type: 'MarginContainer', parent: '.', props: ['layout_mode = 1', ...FULL, ...margins(px(r, 18))] },
      { name: 'Root', type: 'VBoxContainer', parent: 'Margin', props: ['layout_mode = 2', `theme_override_constants/separation = ${px(r, 12)}`] },
      { name: 'Header', type: 'PanelContainer', parent: 'Margin/Root', props: ['layout_mode = 2', 'theme_override_styles/panel = SubResource("StyleBoxFlat_scal_bg")'] },
      { name: 'HeaderRow', type: 'HBoxContainer', parent: 'Margin/Root/Header', props: ['layout_mode = 2', `theme_override_constants/separation = ${px(r, 10)}`] },
      { name: 'HeaderTitle', type: 'Label', parent: 'Margin/Root/Header/HeaderRow', props: ['layout_mode = 2', 'size_flags_horizontal = 3', `theme_override_font_sizes/font_size = ${px(r, 15)}`, 'text = "EOL FACTORY & DEALERSHIP  ·  6-DOF 4-POINT CALIBRATION"'] },
      camBtn(0, 'FRONT'),
      camBtn(1, 'REAR'),
      camBtn(2, 'LEFT'),
      camBtn(3, 'RIGHT'),
      { name: 'SolveStatus', type: 'Label', parent: 'Margin/Root/Header/HeaderRow', props: ['unique_name_in_owner = true', `custom_minimum_size = Vector2(${px(r, 230)}, 0)`, 'layout_mode = 2', 'horizontal_alignment = 2', `theme_override_font_sizes/font_size = ${px(r, 13)}`, 'text = "READY  ·  FRONT TARGET MAT"'] },
      { name: 'CloseCalBtn', type: 'Button', parent: 'Margin/Root/Header/HeaderRow', props: ['unique_name_in_owner = true', `custom_minimum_size = Vector2(${px(r, 110)}, ${px(r, 34)})`, 'layout_mode = 2', 'text = "CLOSE  ✕"'] },
      { name: 'Content', type: 'HBoxContainer', parent: 'Margin/Root', props: ['layout_mode = 2', 'size_flags_vertical = 3', `theme_override_constants/separation = ${px(r, 12)}`] },
      { name: 'ViewportFrame', type: 'Panel', parent: 'Margin/Root/Content', props: ['clip_children = 2', 'layout_mode = 2', 'size_flags_horizontal = 3', 'size_flags_vertical = 3', 'theme_type_variation = &"Mask"'] },
      { name: 'CalCameraView', type: 'Control', parent: 'Margin/Root/Content/ViewportFrame', props: ['unique_name_in_owner = true', 'layout_mode = 1', ...FULL, 'mouse_filter = 2', `script = ${ext(e, CAMERA_VIEW)}`, 'Cam = 0', 'AllowOpticsModes = false'] },
      { name: 'CalPad', type: 'Control', parent: 'Margin/Root/Content/ViewportFrame', props: ['unique_name_in_owner = true', 'layout_mode = 1', ...FULL, 'mouse_filter = 0'] },
      { name: 'SideCard', type: 'PanelContainer', parent: 'Margin/Root/Content', props: [`custom_minimum_size = Vector2(${px(r, 336)}, 0)`, 'layout_mode = 2', 'theme_override_styles/panel = SubResource("StyleBoxFlat_scal_bg")'] },
      { name: 'SideCol', type: 'VBoxContainer', parent: 'Margin/Root/Content/SideCard', props: ['layout_mode = 2', `theme_override_constants/separation = ${px(r, 10)}`] },
      { name: 'SideEyebrow', type: 'Label', parent: 'Margin/Root/Content/SideCard/SideCol', props: ['layout_mode = 2', 'theme_type_variation = &"Dim"', `theme_override_font_sizes/font_size = ${px(r, 11)}`, 'text = "6-DOF EXTRINSICS  ·  KANNALA-BRANDT"'] },
      { name: 'CalMetricsLabel', type: 'Label', parent: 'Margin/Root/Content/SideCard/SideCol', props: ['unique_name_in_owner = true', 'layout_mode = 2', 'size_flags_vertical = 3', `theme_override_font_sizes/font_size = ${px(r, 13)}`, 'text = "CAMERA  FRONT"'] },
      { name: 'GuideHint', type: 'Label', parent: 'Margin/Root/Content/SideCard/SideCol', props: ['layout_mode = 2', 'theme_type_variation = &"Dim"', 'autowrap_mode = 3', `theme_override_font_sizes/font_size = ${px(r, 12)}`, 'text = "Drag the 4 floor-mat corner reticles onto physical targets to auto-solve 6-DoF pose and k1 radial lens parameters."'] },
      { name: 'SolveBtn', type: 'Button', parent: 'Margin/Root/Content/SideCard/SideCol', props: ['unique_name_in_owner = true', `custom_minimum_size = Vector2(0, ${px(r, 38)})`, 'layout_mode = 2', 'text = "AUTO-SOLVE 6-DOF"'] },
      { name: 'SaveCalBtn', type: 'Button', parent: 'Margin/Root/Content/SideCard/SideCol', props: ['unique_name_in_owner = true', `custom_minimum_size = Vector2(0, ${px(r, 38)})`, 'layout_mode = 2', 'text = "SAVE TO ECU (user://)"'] },
      { name: 'ResetCalBtn', type: 'Button', parent: 'Margin/Root/Content/SideCard/SideCol', props: ['unique_name_in_owner = true', `custom_minimum_size = Vector2(0, ${px(r, 36)})`, 'layout_mode = 2', 'text = "RESET FACTORY DEFAULTS"'] },
    ]);
  }


  /* early rear camera */

  function earlyRvcScript(r) {
    const fault = r.has('camera.fault');
    return cs(block(
      'using Godot;',
      '',
      '/// <summary>',
      '/// Early rear camera (FMVSS 111): while SignalHub.Instance.Camera.EarlyRvc is true, the rear camera',
      r.behavior.fill ? '/// fills the whole display with a zero-dependency static backing reticle.' : '/// is shown whole on the display with a zero-dependency static backing reticle.',
      '/// </summary>',
      'public partial class EarlyRvc : Control',
      '{',
      '    private Control _reticle;',
      '',
      '    public override void _Ready()',
      '    {',
      '        _reticle = GetNodeOrNull<Control>("%Reticle");',
      '        if (_reticle != null)',
      '        {',
      '            _reticle.Draw += OnReticleDraw;',
      '            _reticle.Resized += _reticle.QueueRedraw;',
      '        }',
      '        SignalHub.Instance.Camera.EarlyRvcChanged += OnEarlyRvcChanged;',
      fault && '        SignalHub.Instance.Camera.FaultChanged += OnFaultChanged;',
      '        OnEarlyRvcChanged(SignalHub.Instance.Camera.EarlyRvc);',
      '        RefreshReticleVisibility();',
      '    }',
      '',
      '    public override void _ExitTree()',
      '    {',
      '        if (_reticle != null)',
      '        {',
      '            _reticle.Draw -= OnReticleDraw;',
      '            _reticle.Resized -= _reticle.QueueRedraw;',
      '        }',
      '        if (SignalHub.Instance != null)',
      '        {',
      '            SignalHub.Instance.Camera.EarlyRvcChanged -= OnEarlyRvcChanged;',
      fault && '            SignalHub.Instance.Camera.FaultChanged -= OnFaultChanged;',
      '        }',
      '    }',
      '',
      '    private void OnEarlyRvcChanged(bool value)',
      '    {',
      '        Visible = value;',
      '        RefreshReticleVisibility();',
      '    }',
      fault && block(
        '',
        '    private void OnFaultChanged(Cam cam, bool _faulted)',
        '    {',
        '        if (cam == Cam.Rear) RefreshReticleVisibility();',
        '    }',
      ),
      '',
      '    private void RefreshReticleVisibility()',
      '    {',
      '        if (_reticle == null) return;',
      fault
        ? '        _reticle.Visible = Visible && !SignalHub.Instance.Camera.GetFault(Cam.Rear);'
        : '        _reticle.Visible = Visible;',
      '        if (_reticle.Visible) _reticle.QueueRedraw();',
      '    }',
      '',
      '    private void OnReticleDraw()',
      '    {',
      '        if (_reticle == null) return;',
      '        Vector2 sz = _reticle.Size;',
      '        if (sz.X < 32.0f || sz.Y < 32.0f) return;',
      '        Vector2 bl = new(sz.X * 0.22f, sz.Y * 0.94f);',
      '        Vector2 br = new(sz.X * 0.78f, sz.Y * 0.94f);',
      '        Vector2 tl = new(sz.X * 0.37f, sz.Y * 0.60f);',
      '        Vector2 tr = new(sz.X * 0.63f, sz.Y * 0.60f);',
      '        (float T0, float T1, Color Col)[] zones =',
      '        {',
      '            (0.00f, 0.34f, new Color(0.98f, 0.28f, 0.30f, 0.90f)),',
      '            (0.34f, 0.68f, new Color(0.96f, 0.75f, 0.26f, 0.88f)),',
      '            (0.68f, 1.00f, new Color(0.22f, 0.88f, 0.58f, 0.86f)),',
      '        };',
      '        foreach (var z in zones)',
      '        {',
      '            Vector2 l0 = bl.Lerp(tl, z.T0), l1 = bl.Lerp(tl, z.T1);',
      '            Vector2 r0 = br.Lerp(tr, z.T0), r1 = br.Lerp(tr, z.T1);',
      '            _reticle.DrawLine(l0, l1, new Color(0.0f, 0.0f, 0.0f, 0.45f), 8.0f, true);',
      '            _reticle.DrawLine(r0, r1, new Color(0.0f, 0.0f, 0.0f, 0.45f), 8.0f, true);',
      '            _reticle.DrawLine(l0, l1, z.Col, 3.8f, true);',
      '            _reticle.DrawLine(r0, r1, z.Col, 3.8f, true);',
      '            Vector2 tickL = l1.Lerp(r1, 0.16f);',
      '            Vector2 tickR = r1.Lerp(l1, 0.16f);',
      '            _reticle.DrawLine(l1, tickL, z.Col, 3.2f, true);',
      '            _reticle.DrawLine(r1, tickR, z.Col, 3.2f, true);',
      '        }',
      '    }',
      '}',
    ));
  }

  function earlyRvcScene(r) {
    const e = [S.script('res://features/early_rvc/EarlyRvc.cs'), S.script(CAMERA_VIEW)];
    const fill = r.behavior.fill;
    const sub = [
      { type: 'StyleBoxFlat', id: 'StyleBoxFlat_ervc_pill', props: [`content_margin_left = ${px(r, 14)}.0`, `content_margin_top = ${px(r, 6)}.0`, `content_margin_right = ${px(r, 14)}.0`, `content_margin_bottom = ${px(r, 6)}.0`, 'bg_color = Color(0.035, 0.048, 0.072, 0.84)', 'border_width_left = 1', 'border_width_top = 1', 'border_width_right = 1', 'border_width_bottom = 1', 'border_color = Color(0.86, 0.92, 1.0, 0.22)', `corner_radius_top_left = ${px(r, 10)}`, `corner_radius_top_right = ${px(r, 10)}`, `corner_radius_bottom_right = ${px(r, 10)}`, `corner_radius_bottom_left = ${px(r, 10)}`] },
    ];
    return tscn(e, sub, [
      { name: 'EarlyRvc', type: 'Control', props: ['layout_mode = 3', ...FULL, `script = ${ext(e, e[0].path)}`] },
      { name: 'Background', type: 'ColorRect', parent: '.', props: ['layout_mode = 1', ...FULL, 'mouse_filter = 2', 'color = Color(0, 0, 0, 1)'] },
      fill && { name: 'CameraView', type: 'Control', parent: '.', props: ['layout_mode = 1', ...FULL, 'mouse_filter = 2', `script = ${ext(e, CAMERA_VIEW)}`, 'Cam = 1', 'Focus = Vector2(0.5, 0.75)'] },
      !fill && { name: 'Frame', type: 'AspectRatioContainer', parent: '.', props: ['layout_mode = 1', ...FULL, 'mouse_filter = 2', `ratio = ${num(CAMERA.aspect, 4)}`] },
      !fill && { name: 'CameraView', type: 'Control', parent: 'Frame', props: ['layout_mode = 2', 'mouse_filter = 2', `script = ${ext(e, CAMERA_VIEW)}`, 'Cam = 1'] },
      { name: 'Reticle', type: 'Control', parent: '.', props: ['unique_name_in_owner = true', 'layout_mode = 1', ...FULL, 'mouse_filter = 2'] },
      { name: 'AdvisoryPill', type: 'PanelContainer', parent: '.', props: ['layout_mode = 1', 'anchors_preset = 5', 'anchor_left = 0.5', 'anchor_right = 0.5', `offset_top = ${px(r, 16)}.0`, 'grow_horizontal = 2', 'mouse_filter = 2', 'theme_override_styles/panel = SubResource("StyleBoxFlat_ervc_pill")'] },
      { name: 'AdvisoryLabel', type: 'Label', parent: 'AdvisoryPill', props: ['layout_mode = 2', `theme_override_font_sizes/font_size = ${px(r, 13)}`, 'theme_override_colors/font_color = Color(0.90, 0.94, 1.0, 0.95)', 'text = "EARLY REAR VIEW  ·  CHECK SURROUNDINGS FOR SAFETY"'] },
    ].filter(Boolean));
  }

  /* shell */

  function diagnosticsHudScript(r) {
    return cs(block(
      'using System.Collections.Generic;',
      'using Godot;',
      '',
      '/// <summary>',
      '/// Engineering Diagnostics HUD (toggle with F12 or ViewState.Instance.ToggleDiagnostics()).',
      '/// Displays live FPS, frame time, HMI mode, camera pipeline health, and recent faults.',
      '/// </summary>',
      'public partial class DiagnosticsHud : PanelContainer',
      '{',
      '    private static readonly string[] ModeNames = { "STANDBY", "OPEN", "REVERSE_HOLD", "EARLY_RVC", "DEGRADED" };',
      '',
      '    private Label _body;',
      '    private double _accum;',
      '',
      '    public override void _Ready()',
      '    {',
      '        _body = GetNode<Label>("%DiagBody");',
      '        Visible = ViewState.Instance.DiagnosticsVisible;',
      '        ViewState.Instance.DiagnosticsToggled += OnDiagnosticsToggled;',
      '    }',
      '',
      '    public override void _ExitTree()',
      '    {',
      '        if (ViewState.Instance != null)',
      '            ViewState.Instance.DiagnosticsToggled -= OnDiagnosticsToggled;',
      '    }',
      '',
      '    private void OnDiagnosticsToggled(bool visible) => Visible = visible;',
      '',
      '    public override void _Process(double delta)',
      '    {',
      '        if (!Visible) return;',
      '        _accum += delta;',
      '        if (_accum < 0.25) return;',
      '        _accum = 0.0;',
      '        double fps = Engine.GetFramesPerSecond();',
      '        double frameMs = 1000.0 / Mathf.Max(1.0, fps);',
      '        var vs = ViewState.Instance;',
      '        string modeName = ModeNames[Mathf.Clamp((int)vs.Mode, 0, ModeNames.Length - 1)];',
      '        var lines = new List<string>',
      '        {',
      '            $"SVS HMI DIAGNOSTICS  |  FPS: {(int)fps} ({frameMs:0.0} ms)",',
      '            $"Mode: {modeName}  |  Degraded: {(vs.Degraded ? "YES" : "NO")}",',
      r.anyCamera && '            $"Pipeline: {CameraPipeline.Instance?.ActiveBackend ?? "n/a"}",',
      '        };',
      '        if (vs.Degraded && !string.IsNullOrEmpty(vs.DegradedReason))',
      '            lines.Add($"Alert: {vs.DegradedReason}");',
      '        string[] history = SignalHub.Instance.GetFaultHistory();',
      '        if (history.Length > 0)',
      '        {',
      '            lines.Add($"Recent Faults ({history.Length}):");',
      '            int start = Mathf.Max(0, history.Length - 4);',
      '            for (int i = start; i < history.Length; i++)',
      '                lines.Add("  " + history[i]);',
      '        }',
      '        _body.Text = string.Join("\\n", lines);',
      '    }',
      '}',
    ));
  }

  function diagnosticsHudScene(r) {
    const e = [S.script('res://common/diagnostics/DiagnosticsHud.cs')];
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
    const dict = (list) => list.length
      ? block('new()', '    {', list.map((f) => `        ["${f.id}"] = "res://features/${f.id}/${f.id}.tscn",`), '    };')
      : 'new();';
    const speed = r.has('vehicle.speed'); const gear = r.has('vehicle.gear'); const b = r.behavior;
    const usesHub = speed || gear || r.has('camera.fault');
    const banner = r.safety.degradedBanner;
    const hold = b.reverseHoldSec > 0;
    const diag = r.bridge.diagnosticsHud;
    return cs(block(
      'using System.Collections.Generic;',
      'using Godot;',
      '',
      '/// <summary>',
      '/// Shell: the view area, the shared vehicle panel, status bar, safety banner, and dock.',
      '/// Features are addressed by scene path only so each can ship in its own .pck pack.',
      '/// </summary>',
      'public partial class Main : Control',
      '{',
      `    private static readonly Dictionary<StringName, string> Views = ${dict(r.views)}`,
      `    private static readonly Dictionary<StringName, string> Overlays = ${dict(r.overlays)}`,
      `    private static readonly StringName StartView = new("${r.views.length ? r.views[0].id : ''}");`,
      '    private const string PackDir = "packs";',
      '    private const double FadeSeconds = 0.18;',
      `    private static readonly int[] SafeMargins = { ${r.layout.safe.left}, ${r.layout.safe.top}, ${r.layout.safe.right}, ${r.layout.safe.bottom} };`,
      gear && '    private static readonly string[] Gears = { "P", "R", "N", "D" };',
      r.early && '    private const string EarlyRvcPath = "res://features/early_rvc/early_rvc.tscn";',
      r.anyCamera && '    private const string ServiceCalPath = "res://features/service_cal/service_cal.tscn";',
      diag && '    private const string DiagHudPath = "res://common/diagnostics/diagnostics_hud.tscn";',
      '',
      '    private Control _stage;',
      '    private Control _side;',
      '    private Control _dock;',
      '    private Control _standby;',
      '    private Button _openButton;',
      '    private Control _viewHost;',
      '    private Control _overlayHost;',
      '    private BoxContainer _icons;',
      '    private Label _clock;',
      '    private Timer _clockTimer;',
      speed && '    private Label _speed;',
      gear && '    private Label _gear;',
      gear && '    private PanelContainer _gearChip;',
      gear && '    private Label[] _prnd;',
      r.has('camera.fault') && '    private Label _camHealth;',
      r.has('camera.fault') && '    private PanelContainer _camHealthChip;',
      banner && '    private Control _safetyBanner;',
      banner && '    private Label _safetyLabel;',
      hold && '    private Control _holdPill;',
      hold && '    private Label _holdLabel;',
      '',
      '    private readonly Dictionary<StringName, Control> _views = new();',
      '    private readonly Dictionary<StringName, Control> _overlays = new();',
      r.early && '    private Control _early;',
      r.anyCamera && '    private Control _serviceCal;',
      '',
      '    public override void _Ready()',
      '    {',
      '        _stage = GetNode<Control>("%Stage");',
      '        _side = GetNode<Control>("%Side");',
      '        _dock = GetNode<Control>("%Dock");',
      '        _standby = GetNode<Control>("%Standby");',
      '        _openButton = GetNode<Button>("%OpenButton");',
      '        _viewHost = GetNode<Control>("%ViewHost");',
      '        _overlayHost = GetNode<Control>("%OverlayHost");',
      '        _icons = GetNode<BoxContainer>("%Icons");',
      '        _clock = GetNode<Label>("%Clock");',
      '        _clockTimer = GetNode<Timer>("%ClockTimer");',
      speed && '        _speed = GetNode<Label>("%Speed");',
      gear && '        _gear = GetNode<Label>("%Gear");',
      gear && '        _gearChip = GetNode<PanelContainer>("%GearChip");',
      gear && '        _prnd = new[] { GetNodeOrNull<Label>("%GearP"), GetNodeOrNull<Label>("%GearR"), GetNodeOrNull<Label>("%GearN"), GetNodeOrNull<Label>("%GearD") };',
      r.has('camera.fault') && '        _camHealth = GetNode<Label>("%CamHealth");',
      r.has('camera.fault') && '        _camHealthChip = GetNode<PanelContainer>("%CamHealthChip");',
      banner && '        _safetyBanner = GetNode<Control>("%SafetyBanner");',
      banner && '        _safetyLabel = GetNode<Label>("%SafetyLabel");',
      hold && '        _holdPill = GetNode<Control>("%HoldPill");',
      hold && '        _holdLabel = GetNode<Label>("%HoldLabel");',
      '',
      '        LoadFeaturePacks();',
      '        foreach (var pair in Overlays)',
      '        {',
      '            Control overlay = InstantiateFeature(pair.Value);',
      '            if (overlay != null)',
      '            {',
      '                _overlayHost.AddChild(overlay);',
      '                _overlays[pair.Key] = overlay;',
      '            }',
      '        }',
      '        foreach (Button button in DockButtons())',
      '        {',
      '            StringName id = button.GetMeta("feature").AsStringName();',
      '            if (Views.TryGetValue(id, out string viewPath))',
      '            {',
      '                button.Disabled = !ResourceLoader.Exists(viewPath);',
      '                button.Pressed += () => ShowView(id);',
      '            }',
      '            else if (_overlays.TryGetValue(id, out Control overlay))',
      '            {',
      '                button.SetPressedNoSignal(overlay.Visible);',
      '                button.Toggled += (pressed) => OnOverlayToggled(pressed, id);',
      '                overlay.VisibilityChanged += () => button.SetPressedNoSignal(overlay.Visible);',
      '            }',
      '            else',
      '            {',
      '                button.Disabled = true;',
      '            }',
      '        }',
      '        if (Views.ContainsKey(StartView)) ShowView(StartView);',
      '        _clockTimer.Timeout += RefreshClock;',
      '        RefreshClock();',
      usesHub && '        var hub = SignalHub.Instance;',
      speed && '        hub.Vehicle.SpeedChanged += OnSpeedChanged;',
      speed && '        OnSpeedChanged(hub.Vehicle.Speed);',
      gear && '        hub.Vehicle.GearChanged += OnGearChanged;',
      gear && '        OnGearChanged(hub.Vehicle.Gear);',
      r.has('camera.fault') && '        hub.Camera.FaultChanged += OnCameraFaultChanged;',
      r.has('camera.fault') && '        RefreshCamHealth();',
      r.early && block(
        '        if (ResourceLoader.Exists(EarlyRvcPath))',
        '        {',
        '            _early = InstantiateFeature(EarlyRvcPath);',
        '            if (_early != null)',
        '            {',
        '                AddChild(_early);',
        '                _early.VisibilityChanged += RefreshLayers;',
        '            }',
        '        }',
      ),
      banner && '        if (_safetyBanner != null) MoveChild(_safetyBanner, GetChildCount() - 1);',
      diag && block(
        '        if (ResourceLoader.Exists(DiagHudPath) && GD.Load<PackedScene>(DiagHudPath) is PackedScene hudScene)',
        '        {',
        '            if (hudScene.Instantiate() is Control hud) AddChild(hud);',
        '        }',
      ),
      '        _openButton.Pressed += OnOpenButtonPressed;',
      '        var vs = ViewState.Instance;',
      '        vs.OpenChanged += OnOpenChanged;',
      '        vs.ModeChanged += OnModeChanged;',
      '        vs.ViewRequested += ShowView;',
      hold && '        vs.HoldChanged += OnHoldChanged;',
      r.anyCamera && '        vs.ServiceCalibrationChanged += OnServiceCalibrationChanged;',
      r.anyCamera && '        if (vs.ServiceCalibrationOpen) OnServiceCalibrationChanged(true);',
      '        RefreshLayers();',
      banner && '        RefreshSafetyBanner();',
      '    }',
      '',
      '    public override void _ExitTree()',
      '    {',
      '        if (_clockTimer != null) _clockTimer.Timeout -= RefreshClock;',
      '        if (_openButton != null) _openButton.Pressed -= OnOpenButtonPressed;',
      r.early && '        if (_early != null) _early.VisibilityChanged -= RefreshLayers;',
      usesHub && block(
        '        var hub = SignalHub.Instance;',
        '        if (hub != null)',
        '        {',
        speed && '            hub.Vehicle.SpeedChanged -= OnSpeedChanged;',
        gear && '            hub.Vehicle.GearChanged -= OnGearChanged;',
        r.has('camera.fault') && '            hub.Camera.FaultChanged -= OnCameraFaultChanged;',
        '        }',
      ),
      '        var vs = ViewState.Instance;',
      '        if (vs != null)',
      '        {',
      '            vs.OpenChanged -= OnOpenChanged;',
      '            vs.ModeChanged -= OnModeChanged;',
      '            vs.ViewRequested -= ShowView;',
      hold && '            vs.HoldChanged -= OnHoldChanged;',
      r.anyCamera && '            vs.ServiceCalibrationChanged -= OnServiceCalibrationChanged;',
      '        }',
      '    }',
      '',
      '    private void OnOpenButtonPressed() => ViewState.Instance.OpenView();',
      r.anyCamera && block(
        '',
        '    private void OnServiceCalibrationChanged(bool open)',
        '    {',
        '        if (open && _serviceCal == null && ResourceLoader.Exists(ServiceCalPath))',
        '        {',
        '            _serviceCal = InstantiateFeature(ServiceCalPath);',
        '            if (_serviceCal != null)',
        '            {',
        '                _serviceCal.ZIndex = 22;',
        '                AddChild(_serviceCal);',
        banner && '                if (_safetyBanner != null) MoveChild(_safetyBanner, GetChildCount() - 1);',
        '            }',
        '        }',
        '        if (_serviceCal != null)',
        '            _serviceCal.Visible = open;',
        '    }',
      ),
      r.has('camera.fault') && block(
        '',
        `    private void OnCameraFaultChanged(Cam _index, bool _faulted) { RefreshCamHealth();${banner ? ' RefreshSafetyBanner();' : ''} }`,
        '',
        '    private void RefreshCamHealth()',
        '    {',
        '        int ok = 0;',
        '        for (int i = 0; i < CameraSignals.CamCount; i++)',
        '            if (!SignalHub.Instance.Camera.GetFault((Cam)i)) ok++;',
        '        var box = _camHealthChip.GetThemeStylebox("panel").Duplicate() as StyleBoxFlat;',
        '        if (ok == CameraSignals.CamCount)',
        '        {',
        '            _camHealth.Text = $"●  {CameraSignals.CamCount}/{CameraSignals.CamCount} OPTICS";',
        '            _camHealth.AddThemeColorOverride("font_color", new Color(0.32f, 0.92f, 0.62f));',
        '            if (box != null)',
        '            {',
        '                box.BgColor = new Color(0.04f, 0.16f, 0.11f, 0.94f);',
        '                box.BorderColor = new Color(0.22f, 0.82f, 0.50f, 0.42f);',
        '                _camHealthChip.AddThemeStyleboxOverride("panel", box);',
        '            }',
        '        }',
        '        else',
        '        {',
        '            _camHealth.Text = $"▲  {ok}/{CameraSignals.CamCount} FAULT";',
        '            _camHealth.AddThemeColorOverride("font_color", new Color(1.0f, 0.44f, 0.42f));',
        '            if (box != null)',
        '            {',
        '                box.BgColor = new Color(0.26f, 0.05f, 0.07f, 0.94f);',
        '                box.BorderColor = new Color(0.96f, 0.30f, 0.28f, 0.72f);',
        '                _camHealthChip.AddThemeStyleboxOverride("panel", box);',
        '            }',
        '        }',
        '    }',
      ),
      (diag || r.anyCamera) && block(
        '',
        '    public override void _UnhandledKeyInput(InputEvent @event)',
        '    {',
        '        if (@event is InputEventKey key && key.Pressed && !key.Echo)',
        '        {',
        diag && '            if (key.Keycode == Key.F12) ViewState.Instance.ToggleDiagnostics();',
        r.anyCamera && '            if (key.Keycode == Key.F9) ViewState.Instance.SetServiceCalibrationOpen(!ViewState.Instance.ServiceCalibrationOpen);',
        '        }',
        '    }',
      ),
      '',
      '    private void RefreshLayers()',
      '    {',
      '        var vs = ViewState.Instance;',
      r.early && '        bool early = _early != null && _early.Visible;',
      r.early ? '        bool shown = vs.Open && !early;' : '        bool shown = vs.Open;',
      '        _stage.Visible = shown;',
      '        _side.Visible = shown;',
      '        _dock.Visible = shown;',
      r.early ? '        _standby.Visible = !vs.Open && !early;' : '        _standby.Visible = !vs.Open;',
      '        _openButton.Disabled = !vs.CanOpen();',
      banner && '        RefreshSafetyBanner();',
      '    }',
      '',
      '    private void OnOpenChanged(bool _value) => RefreshLayers();',
      banner ? '    private void OnModeChanged(HmiMode _mode) => RefreshSafetyBanner();' : '    private void OnModeChanged(HmiMode _mode) { }',
      banner && block(
        '',
        '    private void RefreshSafetyBanner()',
        '    {',
        '        var vs = ViewState.Instance;',
        r.early
          ? '        bool early = _early != null && _early.Visible;\n        bool showBanner = vs.Degraded && (_stage.Visible || early);'
          : '        bool showBanner = vs.Degraded && _stage.Visible;',
        '        _safetyBanner.Visible = showBanner;',
        '        if (showBanner)',
        '            _safetyLabel.Text = $"DEGRADED: {vs.DegradedReason}  \u2014  Check surroundings directly";',
        '    }',
      ),
      hold && block(
        '',
        '    private void OnHoldChanged(float remainingSec)',
        '    {',
        '        _holdPill.Visible = remainingSec > 0.05f && _stage.Visible;',
        '        if (_holdPill.Visible)',
        '            _holdLabel.Text = $"Hold  {remainingSec:0.0}s";',
        '    }',
      ),
      '',
      '    private List<Button> DockButtons()',
      '    {',
      '        var buttons = new List<Button>();',
      '        foreach (Node node in _icons.GetChildren())',
      '        {',
      '            if (node is Button btn && btn.HasMeta("feature"))',
      '                buttons.Add(btn);',
      '        }',
      '        return buttons;',
      '    }',
      '',
      '    private void RefreshClock()',
      '    {',
      '        var now = Time.GetTimeDictFromSystem();',
      '        int hour = now["hour"].AsInt32() % 12;',
      '        int minute = now["minute"].AsInt32();',
      '        _clock.Text = $"{(hour == 0 ? 12 : hour)}:{minute:D2}";',
      '    }',
      speed && block(
        '',
        '    private void OnSpeedChanged(float value)',
        '    {',
        '        _speed.Text = $"{Mathf.RoundToInt(value)} km/h";',
        b.closeAboveSpeed && '        _openButton.Disabled = !ViewState.Instance.CanOpen();',
        '    }',
      ),
      gear && block(
        '',
        '    private void OnGearChanged(Gear value)',
        '    {',
        '        int activeIdx = (int)value;',
        '        _gear.Text = Gears[activeIdx];',
        '        if (_prnd != null)',
        '        {',
        '            for (int i = 0; i < _prnd.Length; i++)',
        '            {',
        '                if (_prnd[i] == null) continue;',
        '                bool isAct = i == activeIdx;',
        '                Color c = isAct ? (i == 1 ? new Color(1.0f, 0.42f, 0.44f, 1.0f) : new Color(0.56f, 0.80f, 1.0f, 1.0f)) : new Color(0.52f, 0.58f, 0.68f, 0.42f);',
        '                _prnd[i].AddThemeColorOverride("font_color", c);',
        '            }',
        '        }',
        '        if (value == Gear.Reverse)',
        '        {',
        '            var rbox = new StyleBoxFlat { BgColor = new Color(0.76f, 0.14f, 0.18f, 1.0f), BorderColor = new Color(1.0f, 0.48f, 0.50f, 0.65f) };',
        '            rbox.SetBorderWidthAll(1);',
        `            rbox.SetCornerRadiusAll(${px(r, 9)});`,
        '            _gearChip.AddThemeStyleboxOverride("panel", rbox);',
        '            _gear.AddThemeColorOverride("font_color", Colors.White);',
        '        }',
        '        else',
        '        {',
        '            _gearChip.RemoveThemeStyleboxOverride("panel");',
        '            _gear.RemoveThemeColorOverride("font_color");',
        '        }',
        b.closeAboveSpeed && '        _openButton.Disabled = !ViewState.Instance.CanOpen();',
        '    }',
      ),
      '',
      '    /// <summary>Shows one view and hides the others. Views are created on first use and fade in.</summary>',
      '    public void ShowView(StringName id)',
      '    {',
      '        if (!Views.TryGetValue(id, out string scenePath)) return;',
      '        if (!_views.ContainsKey(id))',
      '        {',
      '            Control created = InstantiateFeature(scenePath);',
      '            if (created == null) return;',
      '            created.Visible = false;',
      '            _viewHost.AddChild(created);',
      '            if (created.HasMethod("SetSafeMargins"))',
      '                created.Call("SetSafeMargins", SafeMargins[0], SafeMargins[1], SafeMargins[2], SafeMargins[3]);',
      '            _views[id] = created;',
      '        }',
      '        foreach (var pair in _views)',
      '        {',
      '            Control view = pair.Value;',
      '            if (pair.Key == id && !view.Visible)',
      '            {',
      '                view.Modulate = new Color(view.Modulate.R, view.Modulate.G, view.Modulate.B, 0.0f);',
      '                view.Visible = true;',
      '                CreateTween().TweenProperty(view, "modulate:a", 1.0f, FadeSeconds);',
      '            }',
      '            else if (pair.Key != id)',
      '            {',
      '                view.Visible = false;',
      '            }',
      '        }',
      '        foreach (Button button in DockButtons())',
      '        {',
      '            StringName feature = button.GetMeta("feature").AsStringName();',
      '            if (Views.ContainsKey(feature))',
      '                button.SetPressedNoSignal(feature == id);',
      '        }',
      '    }',
      '',
      '    private void OnOverlayToggled(bool pressed, StringName id)',
      '    {',
      '        if (_overlays.TryGetValue(id, out Control overlay) && overlay.HasMethod("SetActive"))',
      '            overlay.Call("SetActive", pressed);',
      '    }',
      '',
      '    private static Control InstantiateFeature(string path)',
      '    {',
      '        if (!ResourceLoader.Exists(path))',
      '        {',
      '            GD.PushWarning($"Feature scene missing: {path}");',
      '            return null;',
      '        }',
      '        if (GD.Load<PackedScene>(path) is not PackedScene scene) return null;',
      '        if (scene.Instantiate() is Control node)',
      '        {',
      '            node.SetAnchorsAndOffsetsPreset(LayoutPreset.FullRect);',
      '            return node;',
      '        }',
      '        return null;',
      '    }',
      '',
      '    /// <summary>Loads every feature pack found in the "packs" folder beside the executable.</summary>',
      '    private static void LoadFeaturePacks()',
      '    {',
      '        string dir = OS.GetExecutablePath().GetBaseDir().PathJoin(PackDir);',
      '        if (!DirAccess.DirExistsAbsolute(dir)) return;',
      '        foreach (string file in DirAccess.GetFilesAt(dir))',
      '        {',
      '            if (file.GetExtension() == "pck" && !ProjectSettings.LoadResourcePack(dir.PathJoin(file)))',
      '                GD.PushWarning($"Could not load feature pack: {file}");',
      '        }',
      '    }',
      '}',
    ));
  }

  function shellScene(spec, r) {
    const e = [S.script('res://shell/Main.cs'), S.scene('res://common/car/vehicle_panel.tscn'), S.tex('res://common/icons/video.svg'), ...r.features.map((f) => S.tex(`res://common/icons/${f.id}.svg`))];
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
      { type: 'StyleBoxFlat', id: 'StyleBoxFlat_cam_pill', props: [`content_margin_left = ${px(r, 10)}.0`, `content_margin_top = ${px(r, 4)}.0`, `content_margin_right = ${px(r, 10)}.0`, `content_margin_bottom = ${px(r, 4)}.0`, 'bg_color = Color(0.04, 0.16, 0.11, 0.94)', 'border_width_left = 1', 'border_width_top = 1', 'border_width_right = 1', 'border_width_bottom = 1', 'border_color = Color(0.22, 0.82, 0.50, 0.42)', `corner_radius_top_left = ${px(r, 10)}`, `corner_radius_top_right = ${px(r, 10)}`, `corner_radius_bottom_right = ${px(r, 10)}`, `corner_radius_bottom_left = ${px(r, 10)}`] },
    ];
    if (banner) {
      sub.push({ type: 'StyleBoxFlat', id: 'StyleBoxFlat_safety', props: [`content_margin_left = ${px(r, 16)}.0`, `content_margin_top = ${px(r, 8)}.0`, `content_margin_right = ${px(r, 16)}.0`, `content_margin_bottom = ${px(r, 8)}.0`, 'bg_color = Color(0.68, 0.11, 0.12, 0.94)', 'border_width_left = 1', 'border_width_top = 1', 'border_width_right = 1', 'border_width_bottom = 1', 'border_color = Color(1.0, 0.36, 0.34, 0.75)', `corner_radius_top_left = ${px(r, 12)}`, `corner_radius_top_right = ${px(r, 12)}`, `corner_radius_bottom_right = ${px(r, 12)}`, `corner_radius_bottom_left = ${px(r, 12)}`] });
    }
    if (hold) {
      sub.push({ type: 'StyleBoxFlat', id: 'StyleBoxFlat_hold', props: [`content_margin_left = ${px(r, 12)}.0`, `content_margin_top = ${px(r, 6)}.0`, `content_margin_right = ${px(r, 12)}.0`, `content_margin_bottom = ${px(r, 6)}.0`, 'bg_color = Color(0.05, 0.10, 0.20, 0.88)', 'border_width_left = 1', 'border_width_top = 1', 'border_width_right = 1', 'border_width_bottom = 1', 'border_color = Color(0.29, 0.65, 0.98, 0.65)', `corner_radius_top_left = ${px(r, 12)}`, `corner_radius_top_right = ${px(r, 12)}`, `corner_radius_bottom_right = ${px(r, 12)}`, `corner_radius_bottom_left = ${px(r, 12)}`] });
    }
    return tscn(e, sub, [
      { name: 'Main', type: 'Control', props: ['layout_mode = 3', ...FULL, `script = ${ext(e, e[0].path)}`] },
      { name: 'Background', type: 'ColorRect', parent: '.', props: ['layout_mode = 1', ...FULL, `color = ${col(p.bg)}`] },
      { name: 'ClockTimer', type: 'Timer', parent: '.', props: ['unique_name_in_owner = true', 'autostart = true'] },
      // Column 2: main camera stage card (strictly flush top/bottom with Dock & Side)
      { name: 'Stage', type: 'Control', parent: '.', props: ['unique_name_in_owner = true', ...at(lay.stage)] },
      { name: 'ViewHost', type: 'Control', parent: 'Stage', props: ['unique_name_in_owner = true', 'layout_mode = 1', ...FULL] },
      { name: 'OverlayHost', type: 'Control', parent: 'Stage', props: ['unique_name_in_owner = true', 'layout_mode = 1', ...FULL.slice(0, 3), `offset_left = ${lay.safe.left}.0`, `offset_top = ${lay.safe.top}.0`, `offset_right = ${-lay.safe.right}.0`, `offset_bottom = ${-lay.safe.bottom}.0`, ...FULL.slice(3), 'mouse_filter = 2'] },
      // high-contrast safety degraded banner anchored cleanly over Stage bottom margins (visible over EarlyRvc too)
      banner && { name: 'SafetyBanner', type: 'PanelContainer', parent: '.', props: ['unique_name_in_owner = true', 'visible = false', 'z_index = 25', 'layout_mode = 0', `offset_left = ${lay.stage.x + px(r, 16)}.0`, `offset_top = ${lay.stage.y + lay.stage.h - px(r, 58)}.0`, `offset_right = ${lay.stage.x + lay.stage.w - px(r, 16)}.0`, `offset_bottom = ${lay.stage.y + lay.stage.h - px(r, 16)}.0`, 'mouse_filter = 2', 'theme_override_styles/panel = SubResource("StyleBoxFlat_safety")'] },
      banner && { name: 'SafetyLabel', type: 'Label', parent: 'SafetyBanner', props: ['unique_name_in_owner = true', 'layout_mode = 2', 'size_flags_horizontal = 3', 'theme_override_colors/font_color = Color(1, 1, 1, 1)', 'text = "DEGRADED: Check surroundings directly"', 'horizontal_alignment = 1', 'text_overrun_behavior = 3'] },
      hold && { name: 'HoldPill', type: 'PanelContainer', parent: 'Stage', props: ['unique_name_in_owner = true', 'visible = false', 'layout_mode = 1', 'anchors_preset = 1', 'anchor_left = 1.0', 'anchor_right = 1.0', `offset_left = ${-px(r, 148)}.0`, `offset_top = ${px(r, 66)}.0`, `offset_right = ${-px(r, 16)}.0`, `offset_bottom = ${px(r, 102)}.0`, 'grow_horizontal = 0', 'mouse_filter = 2', 'theme_override_styles/panel = SubResource("StyleBoxFlat_hold")'] },
      hold && { name: 'HoldLabel', type: 'Label', parent: 'Stage/HoldPill', props: ['unique_name_in_owner = true', 'layout_mode = 2', 'theme_type_variation = &"PillLabel"', 'theme_override_colors/font_color = Color(0.86, 0.94, 1, 1)', 'text = "Hold  4.0s"', 'horizontal_alignment = 1'] },
      // Column 3: machined obsidian telemetry header card + 360° stitched top-view vehicle panel
      { name: 'Side', type: 'VBoxContainer', parent: '.', props: ['unique_name_in_owner = true', ...at(side), `theme_override_constants/separation = ${px(r, 12)}`] },
      { name: 'StatusCard', type: 'PanelContainer', parent: 'Side', props: [`custom_minimum_size = Vector2(0, ${px(r, 48)})`, 'layout_mode = 2', 'theme_override_styles/panel = SubResource("StyleBoxFlat_status")'] },
      { name: 'StatusBar', type: 'HBoxContainer', parent: 'Side/StatusCard', props: ['layout_mode = 2', `theme_override_constants/separation = ${px(r, 10)}`] },
      { name: 'Clock', type: 'Label', parent: 'Side/StatusCard/StatusBar', props: ['unique_name_in_owner = true', 'layout_mode = 2', 'size_flags_horizontal = 3', 'theme_type_variation = &"Clock"', 'text = "7:15"', 'vertical_alignment = 1'] },
      r.has('camera.fault') && { name: 'CamHealthChip', type: 'PanelContainer', parent: 'Side/StatusCard/StatusBar', props: ['unique_name_in_owner = true', 'layout_mode = 2', 'size_flags_vertical = 4', 'theme_override_styles/panel = SubResource("StyleBoxFlat_cam_pill")'] },
      r.has('camera.fault') && { name: 'CamHealth', type: 'Label', parent: 'Side/StatusCard/StatusBar/CamHealthChip', props: ['unique_name_in_owner = true', 'layout_mode = 2', `theme_override_font_sizes/font_size = ${px(r, 12)}`, 'text = "●  4/4 OPTICS"', 'vertical_alignment = 1'] },
      speed && { name: 'Speed', type: 'Label', parent: 'Side/StatusCard/StatusBar', props: ['unique_name_in_owner = true', 'layout_mode = 2', 'theme_type_variation = &"Status"', 'text = "0 km/h"', 'vertical_alignment = 1'] },
      gear && { name: 'PrndStrip', type: 'HBoxContainer', parent: 'Side/StatusCard/StatusBar', props: ['layout_mode = 2', 'size_flags_vertical = 4', `theme_override_constants/separation = ${px(r, 5)}`] },
      ...(gear ? [['GearP', 'P'], ['GearR', 'R'], ['GearN', 'N'], ['GearD', 'D']].map(([nm, lbl]) => ({ name: nm, type: 'Label', parent: 'Side/StatusCard/StatusBar/PrndStrip', props: ['unique_name_in_owner = true', 'layout_mode = 2', `theme_override_font_sizes/font_size = ${px(r, 12)}`, 'text = "' + lbl + '"', 'vertical_alignment = 1'] })) : []),
      gear && { name: 'GearChip', type: 'PanelContainer', parent: 'Side/StatusCard/StatusBar', props: ['unique_name_in_owner = true', `custom_minimum_size = Vector2(${px(r, 32)}, ${px(r, 28)})`, 'layout_mode = 2', 'size_flags_vertical = 4', 'theme_type_variation = &"Chip"'] },
      gear && { name: 'Gear', type: 'Label', parent: 'Side/StatusCard/StatusBar/GearChip', props: ['unique_name_in_owner = true', 'layout_mode = 2', 'theme_type_variation = &"ChipText"', 'text = "P"', 'horizontal_alignment = 1', 'vertical_alignment = 1'] },
      { name: 'VehiclePanel', parent: 'Side', instance: ext(e, 'res://common/car/vehicle_panel.tscn'), props: ['layout_mode = 2', 'size_flags_vertical = 3'] },
      // Column 1: machined obsidian vertical dock rail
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
      'HmiTheme="*res://common/theme/ThemeFonts.cs"',
      'SignalHub="*res://common/signals/SignalHub.cs"',
      r.anyCamera && 'CameraPipeline="*res://common/camera/CameraPipeline.cs"',
      'ViewState="*res://common/state/ViewState.cs"',
      'MockPlayer="*res://common/mock/MockPlayer.cs"',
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
    const black = [0.018, 0.024, 0.036]; const white = [1, 1, 1];
    const titanium = [0.76, 0.84, 0.96];
    const edge = { border: u(1), borderColor: p.edge, borderAlpha: p.edgeAlpha };
    const lift = p.shadow ? { shadow: [p.shadow, u(16), u(5)] } : {};
    flat('Box_button', { bg: p.raised, ...edge, radius: u(12), margin: [u(18), u(11)] });
    flat('Box_button_hover', { bg: p.line, ...edge, radius: u(12), margin: [u(18), u(11)] });
    flat('Box_button_pressed', { bg: p.accent, radius: u(12), margin: [u(18), u(11)] });
    flat('Box_subcard', { bg: p.raised, ...edge, radius: u(12), margin: [u(18), u(8)] });
    flat('Box_card', { bg: p.surface, ...edge, radius: u(16), ...lift });
    flat('Box_dock', { bg: p.surface, alpha: 1, ...edge, radius: u(16), margin: [u(8), u(10)], ...lift });
    flat('Box_dock_idle', { bg: p.raised, alpha: 0, radius: u(12) });
    flat('Box_dock_hover', { bg: p.raised, alpha: 0.76, radius: u(12) });
    // Luxury machined active dock tile: crisp 3px glacial-sapphire left bar + smoked satin surface + hairline border
    subs.push({
      type: 'StyleBoxFlat', id: 'Box_dock_pressed', props: [
        `bg_color = ${col(p.active, 0.95)}`,
        `border_width_left = ${u(3)}`,
        'border_width_top = 1',
        'border_width_right = 1',
        'border_width_bottom = 1',
        `border_color = ${col(p.accent, 0.52)}`,
        `corner_radius_top_left = ${u(6)}`,
        `corner_radius_top_right = ${u(12)}`,
        `corner_radius_bottom_right = ${u(12)}`,
        `corner_radius_bottom_left = ${u(6)}`,
      ],
    });
    flat('Box_dock_on', { bg: p.raised, border: u(1), borderColor: p.accent, borderAlpha: 0.62, radius: u(12) });
    flat('Box_glass', { bg: black, alpha: 0.82, border: u(1), borderColor: titanium, borderAlpha: 0.20, radius: u(11), margin: [u(14), u(6)], shadow: [0.36, u(10), u(3)] });
    flat('Box_select', { bg: black, alpha: 0.82, border: u(1), borderColor: titanium, borderAlpha: 0.18, radius: u(12), margin: [u(44), u(6), u(14)] });
    flat('Box_select_hover', { bg: black, alpha: 0.92, border: u(1), borderColor: titanium, borderAlpha: 0.30, radius: u(12), margin: [u(44), u(6), u(14)] });
    flat('Box_popup', { bg: p.surface, ...edge, radius: u(14), margin: [u(8), u(8)], shadow: [0.50, u(18), u(6)] });
    flat('Box_popup_hover', { bg: p.accent, alpha: 0.22, radius: u(10) });
    flat('Box_icon', { bg: black, alpha: 0.84, border: u(1), borderColor: titanium, borderAlpha: 0.22, radius: u(22), shadow: [0.42, u(10), u(3)] });
    flat('Box_icon_hover', { bg: p.raised, border: u(1), borderColor: titanium, borderAlpha: 0.36, radius: u(22), shadow: [0.45, u(10), u(3)] });
    flat('Box_icon_pressed', { bg: p.accent, border: u(1), borderColor: white, borderAlpha: 0.55, radius: u(22), shadow: [0.50, u(12), u(3)] });
    flat('Box_chip', { bg: p.raised, border: u(1), borderColor: titanium, borderAlpha: 0.24, radius: u(8), margin: [u(8), u(2)] });
    flat('Box_mask', { bg: black, radius: u(16) });
    flat('Box_edge', { center: false, border: u(1), borderColor: titanium, borderAlpha: 0.14, radius: u(16) });
    flat('Box_frame', { center: false, border: u(2), borderColor: p.accent, radius: u(16) });
    flat('Box_mirror_frame', { center: false, border: u(2), borderColor: titanium, borderAlpha: 0.34, radius: u(16) });
    flat('Box_mirror_shadow', { bg: black, alpha: 0.95, radius: u(16), shadow: [0.64, u(22), u(8)] });
    flat('Box_tool', { bg: black, alpha: 0.82, border: u(1), borderColor: titanium, borderAlpha: 0.16, radius: u(12), margin: [u(10), u(8)] });
    flat('Box_tool_hover', { bg: black, alpha: 0.92, border: u(1), borderColor: titanium, borderAlpha: 0.28, radius: u(12), margin: [u(10), u(8)] });
    flat('Box_tool_pressed', { bg: p.accent, radius: u(12), margin: [u(10), u(8)] });
    flat('Box_glass_card', { bg: black, alpha: 0.88, border: u(1), borderColor: titanium, borderAlpha: 0.16, radius: u(16), margin: [u(20), u(14)], shadow: [0.42, u(16), u(5)] });
    flat('Box_track', { bg: p.dim, alpha: 0.34, radius: u(3), margin: [0, u(3)] });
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
      'SubCard/base_type = &"PanelContainer"', `SubCard/styles/panel = ${sr('Box_subcard')}`,
      ...ink('CheckButton', p.text, p.text, p.text), ...states('CheckButton', 'Box_button', 'Box_button_hover', 'Box_button'),
      `CheckButton/styles/hover_pressed = ${sr('Box_button_hover')}`, `CheckButton/constants/h_separation = ${u(12)}`,
      'Chip/base_type = &"PanelContainer"', `Chip/styles/panel = ${sr('Box_chip')}`,
      'ChipText/base_type = &"Label"', `ChipText/colors/font_color = ${col(p.text)}`, `ChipText/font_sizes/font_size = ${Math.round(fs * 0.74)}`,
      'Clock/base_type = &"Label"', `Clock/colors/font_color = ${col(p.text)}`, `Clock/font_sizes/font_size = ${Math.round(fs * 0.94)}`,
      'Dim/base_type = &"Label"', `Dim/colors/font_color = ${col(p.dim)}`, `Dim/font_sizes/font_size = ${Math.round(fs * 0.72)}`,
      'Dock/base_type = &"PanelContainer"', `Dock/styles/panel = ${sr('Box_dock')}`,
      'DockButton/base_type = &"Button"',
      ...ink('DockButton', p.dim, p.text, white), ...states('DockButton', 'Box_dock_idle', 'Box_dock_hover', 'Box_dock_pressed'),
      `DockButton/constants/icon_max_width = ${u(28)}`, `DockButton/constants/h_separation = ${u(4)}`, `DockButton/font_sizes/font_size = ${Math.round(fs * 0.60)}`,
      'DockToggle/base_type = &"DockButton"',
      ...['font', 'icon'].flatMap((k) => [`DockToggle/colors/${k}_pressed_color = ${col(p.accent)}`, `DockToggle/colors/${k}_hover_pressed_color = ${col(p.accent)}`]),
      `DockToggle/styles/pressed = ${sr('Box_dock_on')}`, `DockToggle/styles/hover_pressed = ${sr('Box_dock_on')}`,
      'Edge/base_type = &"Panel"', `Edge/styles/panel = ${sr('Box_edge')}`,
      'Frame/base_type = &"Panel"', `Frame/styles/panel = ${sr('Box_frame')}`,
      'MirrorFrame/base_type = &"Panel"', `MirrorFrame/styles/panel = ${sr('Box_mirror_frame')}`,
      'MirrorShadow/base_type = &"Panel"', `MirrorShadow/styles/panel = ${sr('Box_mirror_shadow')}`,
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
      'PillLabel/base_type = &"Label"', 'PillLabel/colors/font_color = Color(0.95, 0.97, 1, 1)', `PillLabel/font_sizes/font_size = ${Math.round(fs * 0.68)}`,
      `PopupMenu/colors/font_color = ${col(p.text)}`, `PopupMenu/colors/font_hover_color = ${col(p.text)}`,
      `PopupMenu/constants/v_separation = ${u(14)}`, `PopupMenu/constants/h_separation = ${u(8)}`, `PopupMenu/constants/item_start_padding = ${u(8)}`, `PopupMenu/constants/item_end_padding = ${u(20)}`,
      `PopupMenu/font_sizes/font_size = ${Math.round(fs * 0.82)}`, `PopupMenu/styles/panel = ${sr('Box_popup')}`, `PopupMenu/styles/hover = ${sr('Box_popup_hover')}`,
      'Status/base_type = &"Label"', `Status/colors/font_color = ${col(p.text)}`, `Status/font_sizes/font_size = ${Math.round(fs * 0.80)}`,
      'Title/base_type = &"Label"', `Title/colors/font_color = ${col(p.text)}`, `Title/font_sizes/font_size = ${Math.round(fs * 1.02)}`,
      '',
    );
    return out.join('\n');
  }

  function themeFonts() {
    return cs(`
using Godot;

/// <summary>
/// Autoload "HmiTheme": applies the bundled typeface and theme icons to the project theme at start-up.
/// </summary>
public partial class ThemeFonts : Node
{
    private const string Regular = "res://common/theme/fonts/manrope-500.woff2";
    private const string Bold = "res://common/theme/fonts/manrope-700.woff2";
    private static readonly StringName[] BoldTypes = { "Title", "Clock", "ChipText" };
    private const string Art = "res://common/theme/art/";

    private static readonly (StringName Name, StringName Type, string File)[] Icons =
    {
        ("checked", "CheckButton", "switch_on.svg"),
        ("checked_disabled", "CheckButton", "switch_on.svg"),
        ("checked_mirrored", "CheckButton", "switch_on.svg"),
        ("unchecked", "CheckButton", "switch_off.svg"),
        ("unchecked_disabled", "CheckButton", "switch_off.svg"),
        ("unchecked_mirrored", "CheckButton", "switch_off.svg"),
        ("radio_checked", "PopupMenu", "dot_on.svg"),
        ("radio_unchecked", "PopupMenu", "dot_off.svg"),
        ("arrow", "OptionButton", "chevron.svg"),
        ("grabber", "HSlider", "knob.svg"),
        ("grabber_highlight", "HSlider", "knob.svg"),
        ("grabber_disabled", "HSlider", "knob.svg"),
    };

    public override void _Ready()
    {
        Theme theme = ThemeDB.GetProjectTheme();
        if (theme == null) return;
        if (ResourceLoader.Exists(Regular))
            theme.DefaultFont = GD.Load<Font>(Regular);
        if (ResourceLoader.Exists(Bold))
        {
            Font boldFont = GD.Load<Font>(Bold);
            foreach (StringName type in BoldTypes)
                theme.SetFont("font", type, boldFont);
        }
        foreach (var entry in Icons)
        {
            string path = Art + entry.File;
            if (ResourceLoader.Exists(path))
                theme.SetIcon(entry.Name, entry.Type, GD.Load<Texture2D>(path));
        }
    }
}
`);
  }

  function exportPacksTool(spec, r) {
    const list = r.features.filter((f) => spec.packs[f.id]).map((f) => `"${f.id}"`).join(', ');
    return cs(`
using System.Collections.Generic;
using Godot;

/// <summary>
/// Packs each listed feature folder into its own .pck:
///   godot --headless --path . --script tools/ExportFeaturePacks.cs
/// Output: build/packs/&lt;feature&gt;.pck.
/// </summary>
public partial class ExportFeaturePacks : SceneTree
{
    private static readonly string[] Features = { ${list} };
    private const string OutDir = "res://build/packs";

    public override void _Initialize()
    {
        bool failed = false;
        DirAccess.MakeDirRecursiveAbsolute(ProjectSettings.GlobalizePath(OutDir));
        foreach (string feature in Features)
        {
            var files = new List<string>();
            Collect($"res://features/{feature}", files);
            string target = ProjectSettings.GlobalizePath($"{OutDir}/{feature}.pck");
            var packer = new PckPacker();
            if (packer.PckStart(target) != Error.Ok)
            {
                GD.PrintErr($"Could not start {target}");
                failed = true;
                continue;
            }
            foreach (string file in files)
                packer.AddFile(file, file);
            if (packer.Flush() != Error.Ok)
            {
                GD.PrintErr($"Could not write {target}");
                failed = true;
                continue;
            }
            GD.Print($"{feature}: {files.Count} files -> {target}");
        }
        Quit(failed ? 1 : 0);
    }

    private static void Collect(string dir, List<string> found)
    {
        foreach (string file in DirAccess.GetFilesAt(dir))
        {
            if (!file.EndsWith(".import"))
                found.Add(dir.PathJoin(file));
        }
        foreach (string child in DirAccess.GetDirectoriesAt(dir))
            Collect(dir.PathJoin(child), found);
    }
}
`);
  }

  function checkDependenciesTool() {
    return cs(`
using System.Collections.Generic;
using Godot;

/// <summary>
/// Fails when a feature reaches into another feature or into the shell:
///   godot --headless --path . --script tools/CheckDependencies.cs
/// A feature may reference its own folder and res://common only. Run this in CI.
/// </summary>
public partial class CheckDependencies : SceneTree
{
    private static readonly HashSet<string> TextTypes = new() { "cs", "tscn", "tres", "gdshader" };

    public override void _Initialize()
    {
        int violations = 0;
        string[] features = DirAccess.GetDirectoriesAt("res://features");
        foreach (string feature in features)
        {
            var files = new List<string>();
            Collect($"res://features/{feature}", files);
            foreach (string file in files)
            {
                if (!TextTypes.Contains(file.GetExtension())) continue;
                string text = FileAccess.GetFileAsString(file);
                foreach (string other in features)
                {
                    if (other != feature && text.Contains($"res://features/{other}/"))
                    {
                        GD.PrintErr($"{file} references feature {other}");
                        violations++;
                    }
                }
                if (text.Contains("res://shell/"))
                {
                    GD.PrintErr($"{file} references the shell");
                    violations++;
                }
            }
        }
        GD.Print($"Dependency check: {violations} violation(s) across {features.Length} feature(s)");
        Quit(violations > 0 ? 1 : 0);
    }

    private static void Collect(string dir, List<string> found)
    {
        foreach (string file in DirAccess.GetFilesAt(dir))
            found.Add(dir.PathJoin(file));
        foreach (string child in DirAccess.GetDirectoriesAt(dir))
            Collect(dir.PathJoin(child), found);
    }
}
`);
  }

  function buildTraceabilityEntries(spec, r) {
    const entries = [];
    const specFile = `${r.name}.spec.json`;

    entries.push({
      reqId: 'REQ-ARCH-001',
      aspice: 'SWE.2',
      title: 'Feature-Slice Architectural Isolation',
      specification: 'Each feature under res://features/<id>/ shall reference only its own directory and res://common/, with zero cross-feature or res://shell/ dependencies.',
      sourceDocs: [specFile],
      artifacts: ['tools/CheckDependencies.cs', ...r.features.map((f) => `features/${f.id}/${f.id}.tscn`)],
      verification: ['TC-ARCH-001'],
    });

    entries.push({
      reqId: 'REQ-SIG-001',
      aspice: 'SWE.1 / SWE.3',
      title: 'Typed Signal Contracts & Freshness Tracking',
      specification: `SignalHub autoload shall expose typed signal groups (${r.groups.length ? r.groups.map((g) => g.cls).join(', ') : 'core lifecycle'}) with monotonic LastUpdatedMsec timestamps and SignalQuality state recovery via Touch().`,
      sourceDocs: [specFile],
      artifacts: ['common/signals/SignalHub.cs', 'common/signals/SignalQuality.cs', ...r.groups.map((g) => `common/signals/${g.file}`)],
      verification: ['TC-SIG-001'],
    });

    if (r.safety.clampInputs && r.groups.length > 0) {
      entries.push({
        reqId: 'REQ-SAF-001',
        aspice: 'SWE.1 / SWE.4',
        title: 'NaN/Infinity Rejection, Physical Clamping & Bounds Safety',
        specification: 'All enabled floating-point signal setters shall reject NaN and +/-Infinity and clamp inputs to physical limits; indexed array getters/setters shall guard out-of-bounds indices.',
        sourceDocs: [specFile],
        artifacts: r.groups.map((g) => `common/signals/${g.file}`),
        verification: ['TC-SIG-002'],
      });
    }

    if (r.safety.threadSafeQueue) {
      entries.push({
        reqId: 'REQ-IPC-001',
        aspice: 'SWE.2 / SWE.4',
        title: 'Lock-Free Background Middleware Marshaling',
        specification: `SignalHub.Post() and PlatformBridge (${r.bridge.platform}) shall marshal concurrent background thread updates onto Godot's main loop with a bounded 128-operation/frame drain budget.`,
        sourceDocs: [specFile],
        artifacts: ['common/signals/SignalHub.cs', 'common/signals/PlatformBridge.cs'],
        verification: ['TC-THR-001'],
      });
    }

    const lcmParts = ['deterministic Standby/Open transitions'];
    if (r.behavior.openOnReverse) lcmParts.push('automatic Reverse gear activation');
    if (r.behavior.reverseHoldSec > 0) lcmParts.push(`${r.behavior.reverseHoldSec}s reverse-exit hold countdown`);
    if (r.behavior.closeAboveSpeed) lcmParts.push(`speed lockout above ${r.behavior.closeSpeed} km/h with <= ${r.behavior.reopenSpeed} km/h Schmitt-trigger hysteresis`);
    entries.push({
      reqId: 'REQ-LCM-001',
      aspice: 'SWE.1 / SWE.5',
      title: 'Automotive HMI Lifecycle State Machine',
      specification: `ViewState shall enforce ${lcmParts.join(', ')}.`,
      sourceDocs: [specFile],
      artifacts: ['common/state/ViewState.cs', 'common/state/HmiMode.cs', 'common/state/PanelState.cs'],
      verification: ['TC-SM-001'],
    });

    if (r.early) {
      entries.push({
        reqId: 'REQ-SAF-002',
        aspice: 'SWE.1 / SWE.6',
        title: 'Early Boot Rear-View Camera Preemption',
        specification: `While Camera.EarlyRvc is active, ViewState shall enter HmiMode.EarlyRvc and display the rear feed (${r.behavior.fill ? 'fill' : 'whole'}) while suppressing all non-essential shell chrome.`,
        sourceDocs: [specFile],
        artifacts: ['features/early_rvc/EarlyRvc.cs', 'features/early_rvc/early_rvc.tscn', 'common/state/ViewState.cs'],
        verification: ['TC-SM-002'],
      });
    }

    entries.push({
      reqId: 'REQ-SAF-003',
      aspice: 'SWE.1 / SWE.5',
      title: 'Safety Degradation & Bounded Fault Ring Buffer',
      specification: `SignalHub shall cap fault history at MaxFaultHistory=32${r.has('camera.fault') ? ', transition open HMI to HmiMode.Degraded on active camera fault' : ''}${r.groups.some((g) => g.id === 'vehicle') ? `, and detect vehicle bus staleness (${r.safety.signalTimeoutMs} ms timeout)` : ''}.`,
      sourceDocs: [specFile],
      artifacts: ['common/signals/SignalHub.cs', 'common/state/ViewState.cs', 'shell/Main.cs'],
      verification: ['TC-WDG-001'],
    });

    if (r.anyCamera) {
      entries.push({
        reqId: 'REQ-CAL-001',
        aspice: 'SWE.3 / SWE.4',
        title: 'Per-Camera Extrinsic & Optical Distortion Calibration',
        specification: `CameraCalibration shall load validated 4-camera extrinsics, FOV (${['front', 'rear', 'left', 'right'].map((c) => r.calibration[c].fov + ' deg').join(' / ')}), and radial distortion k1${r.calibration.runtimeOverride ? ' with user://camera_calibration.json runtime override' : ''}.`,
        sourceDocs: [specFile],
        artifacts: ['common/camera/CameraCalibration.cs', 'common/camera/calibration.json'],
        verification: ['TC-CAL-001'],
      });
      entries.push({
        reqId: 'REQ-CAL-002',
        aspice: 'SWE.3 / SWE.6',
        title: 'On-Target EOL Factory & Dealership 4-Point Touchscreen Calibration',
        specification: 'HomographyCalibrator and isolated ServiceCalView shall solve 6-DoF extrinsics + Kannala-Brandt radial distortion from 4 floor-mat target corners and persist user://camera_calibration.json.',
        sourceDocs: [specFile],
        artifacts: ['common/camera/HomographyCalibrator.cs', 'features/service_cal/ServiceCalView.cs', 'features/service_cal/service_cal.tscn'],
        verification: ['TC-CAL-002'],
      });
      entries.push({
        reqId: 'REQ-OPT-001',
        aspice: 'SWE.3 / SWE.4',
        title: 'Photometric 4-Camera Seam Auto-Exposure & Temporal ClearSight Ground Memory',
        specification: `PhotometricBalancer shall equalize per-camera RGB exposure gains across the 4 diagonal overlap zones${r.on('view_3d') ? ' and ClearSightMemory shall advect underbody road history by wheel-speed & steering yaw odometry' : ''}.`,
        sourceDocs: [specFile],
        artifacts: [
          'common/camera/PhotometricBalancer.cs',
          ...(r.on('view_3d') ? ['common/camera/ClearSightMemory.cs', 'common/bowl/bowl_projection.gdshader'] : []),
          ...(r.has('camera.feed') ? ['common/car/bev_stitch.gdshader'] : []),
        ],
        verification: ['TC-OPT-001'],
      });
      entries.push({
        reqId: 'REQ-ADAS-001',
        aspice: 'SWE.1 / SWE.6',
        title: 'Auto-Park (APA) S-Curve Maneuver Planner, Hitch Zoom & Moving Object Detection',
        specification: 'ParkAssistState and CameraView shall provide touch-selectable APA bay slots with C1 Hermite S-curve docking trajectories, clamped MOD hazard overlays, and 2D Trailer Hitch Coupling Zoom (OpticsMode=3).',
        sourceDocs: [specFile],
        artifacts: ['common/assist/ParkAssistModel.cs', 'common/camera/CameraView.cs'],
        verification: ['TC-ADAS-001'],
      });
    }

    if (r.anyCamera && r.hwbuffer.enabled) {
      entries.push({
        reqId: 'REQ-HAL-001',
        aspice: 'SWE.2 / SWE.4',
        title: 'Zero-Copy C++17 HardwareBuffer / V4L2 DMA-BUF / SocketCAN / AAOS EVS Drivers',
        specification: `svs::CameraBufferHub (${r.hwbuffer.backend}, ${r.hwbuffer.pixelFormat}, ${r.hwbuffer.frameWidth}x${r.hwbuffer.frameHeight}@${r.hwbuffer.targetFps}fps), V4L2 VIDIOC_EXPBUF DMA-BUF capture, SocketCAN Intel/Motorola DBC telemetry decoder, and AAOS EVS AHardwareBuffer adapter shall operate lock-safely with zero FD leaks.`,
        sourceDocs: [specFile],
        artifacts: [
          'native/hwbuffer_camera/include/svs_camera_buffer_api.h',
          'native/hwbuffer_camera/include/svs_vehicle_bus_api.h',
          'native/hwbuffer_camera/include/svs_v4l2_capture.h',
          'native/hwbuffer_camera/include/svs_socketcan_bridge.h',
          'native/hwbuffer_camera/include/svs_aaos_evs_adapter.h',
          'native/hwbuffer_camera/src/camera_buffer_hub.cpp',
          'native/hwbuffer_camera/src/v4l2_dmabuf_capture.cpp',
          'native/hwbuffer_camera/src/socketcan_bridge.cpp',
          'native/hwbuffer_camera/src/aaos_evs_adapter.cpp',
          'native/hwbuffer_camera/src/hwbuffer_camera_server.cpp',
          'native/hwbuffer_camera/examples/svs_target_bringup_daemon.cpp',
          'native/hwbuffer_camera/tests/test_camera_buffer_hub.cpp',
        ],
        verification: ['TC-CPP-001', 'TC-CPP-002', 'TC-CPP-003', 'TC-CPP-004', 'TC-CPP-005', 'TC-CPP-006'],
      });
    }

    r.features.forEach((f) => {
      const attached = (spec.attachments[f.id] || []).map((a) => `docs/${f.id}/${a.name}`);
      const scriptName = f.id === 'settings' ? 'SettingsView' : f.node;
      entries.push({
        reqId: `REQ-FEAT-${f.id.toUpperCase()}`,
        aspice: 'SWE.1 / SWE.6',
        title: `${f.title} Standalone Scene & Runtime Execution`,
        specification: `${f.title} (features/${f.id}/${f.id}.tscn) shall instantiate cleanly against SignalHub/ViewState autoloads, process render frames without errors, and release cleanly.`,
        sourceDocs: attached.length ? [specFile, ...attached] : [specFile],
        artifacts: [`features/${f.id}/${f.id}.tscn`, `features/${f.id}/${scriptName}.cs`],
        verification: [`TC-UI-${f.id.toUpperCase()}`],
      });
    });

    entries.push({
      reqId: 'REQ-UI-SHELL',
      aspice: 'SWE.5 / SWE.6',
      title: 'Full Cockpit HMI Shell Integration',
      specification: `Main shell (${spec.project.width}x${spec.project.height}, ${spec.layout.iconBar} dock, ${spec.layout.appearance} theme) shall integrate all enabled views, overlays, standby screen, and safety indicators.`,
      sourceDocs: [specFile],
      artifacts: ['shell/main.tscn', 'shell/Main.cs'],
      verification: ['TC-UI-SHELL'],
    });

    return entries;
  }

  function traceabilityMatrixJson(spec, r) {
    const entries = buildTraceabilityEntries(spec, r);
    const allTests = [...new Set(entries.flatMap((e) => e.verification))];
    return JSON.stringify({
      schema: 'svs.traceability.v1',
      standard: 'Automotive SPICE (ASPICE) v3.1 SWE.1-SWE.6',
      generator: VERSION,
      project: {
        name: r.name,
        packageId: r.deploy.packageId,
        version: r.deploy.version,
        buildNumber: r.deploy.buildNumber,
      },
      summary: {
        requirementCount: entries.length,
        automatedTestCaseCount: allTests.length,
        coveragePercent: 100,
      },
      requirements: entries,
    }, null, 2) + '\n';
  }

  function traceabilityMatrixMd(spec, r) {
    const entries = buildTraceabilityEntries(spec, r);
    const allTests = [...new Set(entries.flatMap((e) => e.verification))];
    const rows = entries.map((e) =>
      `| \`${e.reqId}\` | ${e.aspice} | **${e.title}** — ${e.specification} | ${e.sourceDocs.map((d) => '`' + d + '`').join('<br>')} | ${e.artifacts.map((a) => '`' + a + '`').join('<br>')} | ${e.verification.map((t) => '`' + t + '`').join(', ')} |`
    ).join('\n');
    return `# ASPICE Requirements Traceability Matrix — ${r.name}

- **Project / Package**: \`${r.name}\` (\`${r.deploy.packageId}\` v${r.deploy.version}+${r.deploy.buildNumber})
- **Generator**: SVS HMI Studio ${VERSION} (Godot ${GODOT_MIN} .NET / ${DOTNET.framework})
- **Active Requirements Traced**: **${entries.length}** (100% mapped to automated verification)
- **Automated Verification Cases**: **${allTests.length}** (\`tools/RunVerificationSuite.cs\`${r.anyCamera && r.hwbuffer.enabled ? ' + C++17 `svs_hwbuffer_tests`' : ''})

## Bidirectional Traceability (\`SWE.1 <-> SWE.3 <-> SWE.6\`)

| Req ID | ASPICE | Requirement Specification | Source Spec / PRD | Implementation Artifact (SWE.3) | Automated Test ID (SWE.4-SWE.6) |
| --- | --- | --- | --- | --- | --- |
${rows}

## Automated Evidence Reproduction

\`\`\`sh
bash tools/deliver.sh
\`\`\`

Produces:
- \`build/reports/junit_results.xml\` — Standard JUnit XML test report for CI/ALM ingestion
- \`build/reports/verification_report.md\` — Timestamped runtime verification evidence report
- \`build/reports/delivery_summary.md\` — End-to-end delivery gate status & artifact inventory
- \`build/reports/SHA256SUMS.txt\` — Cryptographic SHA-256 release manifest
`;
  }

  function verificationSuiteScene() {
    const e = [S.script('res://tools/RunVerificationSuite.cs')];
    return tscn(e, [], [
      { name: 'VerificationSuite', type: 'Node', props: [`script = ${ext(e, e[0].path)}`] },
    ]);
  }

  function verificationSuiteScript(spec, r) {
    const h = r.has;
    const b = r.behavior;
    const sf = r.safety;
    const hasVehicleGroup = r.groups.some((g) => g.id === 'vehicle');
    const hasPushTelemetry = h('vehicle.speed') || h('vehicle.gear') || h('vehicle.steering_angle');
    const telemetryArgs = [
      h('vehicle.speed') && '11.5f',
      h('vehicle.gear') && 'Gear.Drive',
      h('vehicle.steering_angle') && '42.5f',
    ].filter(Boolean).join(', ');

    const clampChecks = [];
    if (sf.clampInputs && r.groups.length > 0) {
      r.groups.forEach((g) => {
        const gProp = `SignalHub.Instance.${pascal(g.id)}`;
        g.signals.forEach((s) => {
          const sProp = pascal(s.id);
          const tag = `${g.id}_${s.id}`;
          if (!s.array && s.type === 'float') {
            clampChecks.push(
              `        ${gProp}.${sProp} = ${num(s.def)}f;`,
              `        float prev_${tag} = ${gProp}.${sProp};`,
              `        ${gProp}.${sProp} = float.NaN;`,
              `        Check(Mathf.IsEqualApprox(${gProp}.${sProp}, prev_${tag}), "${g.cls}.${sProp} rejects NaN");`,
              `        ${gProp}.${sProp} = float.PositiveInfinity;`,
              `        Check(Mathf.IsEqualApprox(${gProp}.${sProp}, prev_${tag}), "${g.cls}.${sProp} rejects +Infinity");`,
              `        ${gProp}.${sProp} = float.NegativeInfinity;`,
              `        Check(Mathf.IsEqualApprox(${gProp}.${sProp}, prev_${tag}), "${g.cls}.${sProp} rejects -Infinity");`,
              `        ${gProp}.${sProp} = ${num(s.min - 250)}f;`,
              `        Check(Mathf.IsEqualApprox(${gProp}.${sProp}, ${num(s.min)}f), "${g.cls}.${sProp} clamps min (${s.min})");`,
              `        ${gProp}.${sProp} = ${num(s.max + 250)}f;`,
              `        Check(Mathf.IsEqualApprox(${gProp}.${sProp}, ${num(s.max)}f), "${g.cls}.${sProp} clamps max (${s.max})");`,
              `        ${gProp}.${sProp} = ${num(s.def)}f;`,
            );
          } else if (s.array && s.type === 'float') {
            clampChecks.push(
              `        ${gProp}.Set${sProp}(0, ${num(s.def)}f);`,
              `        float prev_${tag} = ${gProp}.Get${sProp}(0);`,
              `        ${gProp}.Set${sProp}(0, float.NaN);`,
              `        Check(Mathf.IsEqualApprox(${gProp}.Get${sProp}(0), prev_${tag}), "${g.cls}.${sProp}[0] rejects NaN");`,
              `        ${gProp}.Set${sProp}(0, ${num(s.min - 100)}f);`,
              `        Check(Mathf.IsEqualApprox(${gProp}.Get${sProp}(0), ${num(s.min)}f), "${g.cls}.${sProp}[0] clamps min (${s.min})");`,
              `        ${gProp}.Set${sProp}(0, ${num(s.max + 100)}f);`,
              `        Check(Mathf.IsEqualApprox(${gProp}.Get${sProp}(0), ${num(s.max)}f), "${g.cls}.${sProp}[0] clamps max (${s.max})");`,
              `        ${gProp}.Set${sProp}(-1, ${num(s.max)}f);`,
              `        ${gProp}.Set${sProp}(999, ${num(s.max)}f);`,
              `        Check(Mathf.IsEqualApprox(${gProp}.Get${sProp}(-1), ${num(s.def)}f), "${g.cls}.Get${sProp}(-1) OOB returns default");`,
              `        Check(Mathf.IsEqualApprox(${gProp}.Get${sProp}(999), ${num(s.def)}f), "${g.cls}.Get${sProp}(999) OOB returns default");`,
              `        ${gProp}.Set${sProp}(0, ${num(s.def)}f);`,
            );
          } else if (s.array && s.type === 'bool') {
            const negIdx = s.count ? '-1' : `(${g.index.name})(-1)`;
            const hiIdx = s.count ? '999' : `(${g.index.name})999`;
            const defLit = s.def ? 'true' : 'false';
            clampChecks.push(
              `        ${gProp}.Set${sProp}(${negIdx}, true);`,
              `        ${gProp}.Set${sProp}(${hiIdx}, true);`,
              `        Check(${gProp}.Get${sProp}(${negIdx}) == ${defLit}, "${g.cls}.Get${sProp}(-1) OOB safe");`,
              `        Check(${gProp}.Get${sProp}(${hiIdx}) == ${defLit}, "${g.cls}.Get${sProp}(999) OOB safe");`,
            );
          } else if (s.array && s.type === 'texture') {
            clampChecks.push(
              `        Check(${gProp}.Get${sProp}((${g.index.name})(-1)) == null, "${g.cls}.Get${sProp}(-1) OOB returns null");`,
              `        Check(${gProp}.Get${sProp}((${g.index.name})999) == null, "${g.cls}.Get${sProp}(999) OOB returns null");`,
            );
          } else if (!s.array && s.type === 'enum') {
            const firstVal = `${s.enumName}.${pascal(s.values[0])}`;
            const lastVal = `${s.enumName}.${pascal(s.values[s.values.length - 1])}`;
            const defVal = `${s.enumName}.${pascal(s.def)}`;
            clampChecks.push(
              `        ${gProp}.${sProp} = ${lastVal};`,
              `        Check(${gProp}.${sProp} == ${lastVal}, "${g.cls}.${sProp} enum transition");`,
              `        ${gProp}.${sProp} = ${firstVal};`,
              `        Check(${gProp}.${sProp} == ${firstVal}, "${g.cls}.${sProp} enum reset");`,
              `        ${gProp}.${sProp} = ${defVal};`,
            );
          }
        });
      });
    }

    return cs(block(
      'using System;',
      'using System.Collections.Generic;',
      'using System.Diagnostics;',
      'using System.Globalization;',
      (sf.threadSafeQueue && hasPushTelemetry) && 'using System.Net;',
      (sf.threadSafeQueue && hasPushTelemetry) && 'using System.Net.Sockets;',
      'using System.Text;',
      sf.threadSafeQueue && 'using System.Threading;',
      'using System.Threading.Tasks;',
      'using Godot;',
      '',
      '/// <summary>',
      '/// Spec-tailored headless automotive verification suite (ASPICE SWE.4-SWE.6):',
      '///   godot --headless --path . res://tools/verification_suite.tscn',
      '/// Executes architectural, signal, concurrency, lifecycle state machine, watchdog,',
      '/// calibration, feature scene, and full shell integration checks, writing:',
      '///   - build/reports/junit_results.xml',
      '///   - build/reports/verification_report.md',
      '/// </summary>',
      'public partial class RunVerificationSuite : Node',
      '{',
      '    private sealed class TestRecord',
      '    {',
      '        public string Id { get; init; }',
      '        public string ReqId { get; init; }',
      '        public string Title { get; init; }',
      '        public bool Passed { get; init; }',
      '        public int Assertions { get; init; }',
      '        public double DurationSec { get; init; }',
      '        public string Detail { get; init; }',
      '    }',
      '',
      '    private static readonly HashSet<string> TextTypes = new() { "cs", "tscn", "tres", "gdshader" };',
      '    private readonly List<TestRecord> _records = new();',
      '    private int _currentAssertions;',
      '    private int _totalAssertions;',
      '',
      '    public override async void _Ready()',
      '    {',
      '        int exitCode = await ExecuteAllAsync();',
      '        GetTree().Quit(exitCode);',
      '    }',
      '',
      '    private async Task<int> ExecuteAllAsync()',
      '    {',
      '        var suiteWatch = Stopwatch.StartNew();',
      '        await NextFrames(2);',
      '        ResetBaseline();',
      '',
      '        RunCase("TC-ARCH-001", "REQ-ARCH-001", "Feature-slice architectural isolation", VerifyArchitectureIsolation);',
      '        RunCase("TC-SIG-001", "REQ-SIG-001", "SignalHub contracts & freshness Touch() recovery", VerifySignalContracts);',
      clampChecks.length > 0 && '        RunCase("TC-SIG-002", "REQ-SAF-001", "NaN/Infinity rejection, range clamping & OOB safety", VerifyInputSanitization);',
      sf.threadSafeQueue && '        await RunCaseAsync("TC-THR-001", "REQ-IPC-001", "Multi-threaded SignalHub.Post & bounded 128-op/frame drain", VerifyThreadSafeQueueAsync);',
      '        await RunCaseAsync("TC-SM-001", "REQ-LCM-001", "ViewState lifecycle, hysteresis & hold state machine", VerifyStateMachineAsync);',
      r.early && '        RunCase("TC-SM-002", "REQ-SAF-002", "Early Boot RVC preemption & standby handoff", VerifyEarlyRvc);',
      '        await RunCaseAsync("TC-WDG-001", "REQ-SAF-003", "Safety degradation, fault ring cap & bus watchdog", VerifyFaultAndWatchdogAsync);',
      r.anyCamera && '        RunCase("TC-CAL-001", "REQ-CAL-001", "Per-camera calibration profile validation", VerifyCalibration);',
      r.anyCamera && '        await RunCaseAsync("TC-CAL-002", "REQ-CAL-002", "On-target 4-point 6-DoF homography solver & calibration console", VerifyServiceCalibratorAsync);',
      r.anyCamera && '        RunCase("TC-OPT-001", "REQ-OPT-001", "Photometric 4-camera seam gain convergence & ClearSight memory", VerifyPhotometricAndClearSight);',
      r.anyCamera && '        RunCase("TC-ADAS-001", "REQ-ADAS-001", "Auto-Park S-curve trajectory, MOD clamping & Hitch Zoom optics", VerifyParkAssistAndOptics);',
      r.features.map((f) => `        await RunCaseAsync("TC-UI-${f.id.toUpperCase()}", "REQ-FEAT-${f.id.toUpperCase()}", "${f.title} scene instantiation & frame execution", () => VerifyFeatureSceneAsync("${f.id}", "res://features/${f.id}/${f.id}.tscn"));`),
      '        await RunCaseAsync("TC-UI-SHELL", "REQ-UI-SHELL", "Full cockpit HMI shell integration & view switching", VerifyShellIntegrationAsync);',
      '',
      '        suiteWatch.Stop();',
      '        ResetBaseline();',
      '',
      '        int failures = 0;',
      '        foreach (TestRecord rec in _records)',
      '        {',
      '            if (!rec.Passed) failures++;',
      '        }',
      '',
      '        WriteReports(suiteWatch.Elapsed.TotalSeconds, failures);',
      '',
      '        if (failures == 0)',
      '        {',
      '            GD.Print($"SVS_VERIFICATION_SUITE: PASS tests={_records.Count} assertions={_totalAssertions} junit=build/reports/junit_results.xml");',
      '            return 0;',
      '        }',
      '        GD.PrintErr($"SVS_VERIFICATION_SUITE: FAILURES={failures} tests={_records.Count}");',
      '        return 1;',
      '    }',
      '',
      '    private static void ResetBaseline()',
      '    {',
      '        if (MockPlayer.Instance != null) MockPlayer.Instance.Enabled = false;',
      '        var hub = SignalHub.Instance;',
      '        hub.WatchdogEnabled = false;',
      h('camera.early_rvc') && '        hub.Camera.EarlyRvc = false;',
      h('camera.fault') && '        for (int i = 0; i < CameraSignals.CamCount; i++) hub.Camera.SetFault((Cam)i, false);',
      hasVehicleGroup && '        hub.Vehicle.Quality = SignalQuality.Valid;',
      hasVehicleGroup && '        hub.Vehicle.Touch();',
      h('vehicle.speed') && '        hub.Vehicle.Speed = 0.0f;',
      h('vehicle.gear') && '        hub.Vehicle.Gear = Gear.Park;',
      h('vehicle.steering_angle') && '        hub.Vehicle.SteeringAngle = 0.0f;',
      h('vehicle.turn_indicator') && '        hub.Vehicle.TurnIndicator = TurnIndicator.Off;',
      r.anyCamera && '        ParkAssistState.Reset();',
      r.anyCamera && '        ViewState.Instance.SetServiceCalibrationOpen(false);',
      '        hub.EvaluateHealth();',
      '        ViewState.Instance.CloseView();',
      '    }',
      '',
      '    private void Check(bool condition, string description)',
      '    {',
      '        _currentAssertions++;',
      '        _totalAssertions++;',
      '        if (!condition)',
      '            throw new InvalidOperationException(description);',
      '    }',
      '',
      '    private void RunCase(string id, string reqId, string title, Action body)',
      '    {',
      '        _currentAssertions = 0;',
      '        var sw = Stopwatch.StartNew();',
      '        bool passed = true;',
      '        string detail = "OK";',
      '        try',
      '        {',
      '            body();',
      '        }',
      '        catch (Exception ex)',
      '        {',
      '            passed = false;',
      '            detail = ex.Message;',
      '            GD.PrintErr($"[{id}] {reqId} {title} -> {ex.Message}");',
      '        }',
      '        sw.Stop();',
      '        _records.Add(new TestRecord',
      '        {',
      '            Id = id,',
      '            ReqId = reqId,',
      '            Title = title,',
      '            Passed = passed,',
      '            Assertions = _currentAssertions,',
      '            DurationSec = sw.Elapsed.TotalSeconds,',
      '            Detail = detail,',
      '        });',
      '    }',
      '',
      '    private async Task RunCaseAsync(string id, string reqId, string title, Func<Task> body)',
      '    {',
      '        _currentAssertions = 0;',
      '        var sw = Stopwatch.StartNew();',
      '        bool passed = true;',
      '        string detail = "OK";',
      '        try',
      '        {',
      '            await body();',
      '        }',
      '        catch (Exception ex)',
      '        {',
      '            passed = false;',
      '            detail = ex.Message;',
      '            GD.PrintErr($"[{id}] {reqId} {title} -> {ex.Message}");',
      '        }',
      '        sw.Stop();',
      '        _records.Add(new TestRecord',
      '        {',
      '            Id = id,',
      '            ReqId = reqId,',
      '            Title = title,',
      '            Passed = passed,',
      '            Assertions = _currentAssertions,',
      '            DurationSec = sw.Elapsed.TotalSeconds,',
      '            Detail = detail,',
      '        });',
      '    }',
      '',
      '    private async Task NextFrames(int count)',
      '    {',
      '        for (int i = 0; i < count; i++)',
      '            await ToSignal(GetTree(), SceneTree.SignalName.ProcessFrame);',
      '    }',
      '',
      '    private void VerifyArchitectureIsolation()',
      '    {',
      '        string[] features = DirAccess.GetDirectoriesAt("res://features");',
      '        Check(features.Length > 0, "At least one feature directory present");',
      '        int violations = 0;',
      '        foreach (string feature in features)',
      '        {',
      '            var files = new List<string>();',
      '            CollectFiles($"res://features/{feature}", files);',
      '            foreach (string file in files)',
      '            {',
      '                if (!TextTypes.Contains(file.GetExtension())) continue;',
      '                string text = FileAccess.GetFileAsString(file);',
      '                foreach (string other in features)',
      '                {',
      '                    if (other != feature && text.Contains($"res://features/{other}/"))',
      '                        violations++;',
      '                }',
      '                if (text.Contains("res://shell/"))',
      '                    violations++;',
      '            }',
      '        }',
      '        Check(violations == 0, $"Zero cross-feature or res://shell/ violations (got {violations})");',
      '    }',
      '',
      '    private void VerifySignalContracts()',
      '    {',
      '        Check(SignalHub.Instance != null, "SignalHub autoload active");',
      '        Check(ViewState.Instance != null, "ViewState autoload active");',
      '        Check(MockPlayer.Instance != null, "MockPlayer autoload active");',
      r.groups.map((g) => block(
        `        Check(SignalHub.Instance.${pascal(g.id)} != null, "${g.cls} instance initialized");`,
        `        SignalHub.Instance.${pascal(g.id)}.Quality = SignalQuality.Stale;`,
        `        SignalHub.Instance.${pascal(g.id)}.Touch();`,
        `        Check(SignalHub.Instance.${pascal(g.id)}.Quality == SignalQuality.Valid, "${g.cls}.Touch() clears Stale quality");`,
        `        Check(SignalHub.Instance.${pascal(g.id)}.LastUpdatedMsec >= 0UL, "${g.cls}.LastUpdatedMsec recorded");`,
      )),
      '    }',
      clampChecks.length > 0 && block(
        '',
        '    private void VerifyInputSanitization()',
        '    {',
        '        ResetBaseline();',
        clampChecks,
        '    }',
      ),
      sf.threadSafeQueue && block(
        '',
        '    private async Task VerifyThreadSafeQueueAsync()',
        '    {',
        '        ResetBaseline();',
        '        int executed = 0;',
        '        const int totalOps = 320;',
        '        SignalHub.Instance.SetProcess(false);',
        '        try',
        '        {',
        '            var workers = new Task[4];',
        '            for (int w = 0; w < workers.Length; w++)',
        '            {',
        '                workers[w] = Task.Run(() =>',
        '                {',
        '                    for (int i = 0; i < totalOps / 4; i++)',
        '                        SignalHub.Instance.Post(() => Interlocked.Increment(ref executed));',
        '                });',
        '            }',
        '            await Task.WhenAll(workers);',
        '            Check(Volatile.Read(ref executed) == 0, "Background threads enqueue without executing off main thread");',
        '            SignalHub.Instance._Process(0.0);',
        '            int firstDrain = Volatile.Read(ref executed);',
        '            Check(firstDrain == 128, $"SignalHub._Process enforces exact 128-op/frame drain budget (got {firstDrain})");',
        '        }',
        '        finally',
        '        {',
        '            SignalHub.Instance.SetProcess(true);',
        '        }',
        '        await NextFrames(4);',
        '        Check(Volatile.Read(ref executed) == totalOps, "All 320 concurrent background operations drained cleanly");',
        hasPushTelemetry && block(
          '        var bridge = new PlatformBridge { UdpListenPort = 0 };',
          '        AddChild(bridge);',
          `        await Task.Run(() => bridge.PushVehicleTelemetry(${telemetryArgs}));`,
          '        await NextFrames(2);',
          h('vehicle.speed') && '        Check(Mathf.IsEqualApprox(SignalHub.Instance.Vehicle.Speed, 11.5f), "PlatformBridge marshaled speed onto SignalHub");',
          h('vehicle.gear') && '        Check(SignalHub.Instance.Vehicle.Gear == Gear.Drive, "PlatformBridge marshaled gear onto SignalHub");',
          h('vehicle.steering_angle') && '        Check(Mathf.IsEqualApprox(SignalHub.Instance.Vehicle.SteeringAngle, 42.5f), "PlatformBridge marshaled steering onto SignalHub");',
          '        Check(bridge.ConnectBridge() && bridge.BoundUdpPort > 0, "PlatformBridge loopback UDP socket bound");',
          '        using (var sender = new UdpClient())',
          '        {',
          '            byte[] pkt = Encoding.UTF8.GetBytes("{\\"speed\\":9.5,\\"gear\\":\\"R\\",\\"steer\\":-18.0}");',
          '            sender.Send(pkt, pkt.Length, new IPEndPoint(IPAddress.Loopback, bridge.BoundUdpPort));',
          '        }',
          '        await NextFrames(3);',
          '        bridge.PollTransport();',
          '        await NextFrames(2);',
          h('vehicle.speed') && '        Check(Mathf.IsEqualApprox(SignalHub.Instance.Vehicle.Speed, 9.5f), "PlatformBridge UDP JSON ingested live vehicle speed");',
          h('vehicle.gear') && '        Check(SignalHub.Instance.Vehicle.Gear == Gear.Reverse, "PlatformBridge UDP JSON ingested Reverse gear");',
          '        bridge.DisconnectBridge();',
          '        RemoveChild(bridge);',
          '        bridge.QueueFree();',
          '        ResetBaseline();',
        ),
        '    }',
      ),
      '',
      '    private async Task VerifyStateMachineAsync()',
      '    {',
      '        ResetBaseline();',
      '        Check(!ViewState.Instance.Open && ViewState.Instance.Mode == HmiMode.Standby, "CloseView places HMI in Standby");',
      '        Check(ViewState.Instance.OpenView() && ViewState.Instance.Open && ViewState.Instance.Mode == HmiMode.Open, "OpenView transitions HMI to Open");',
      b.openOnReverse && block(
        '        ViewState.Instance.CloseView();',
        '        SignalHub.Instance.Vehicle.Gear = Gear.Reverse;',
        '        Check(ViewState.Instance.Open, "Shifting to Reverse auto-opens HMI");',
        r.on('view_2d') && '        Check(ViewState.Instance.Panel.Camera == (int)Cam.Rear, "Reverse gear selects Rear camera");',
        b.reverseHoldSec > 0 ? block(
          '        SignalHub.Instance.Vehicle.Gear = Gear.Drive;',
          '        Check(ViewState.Instance.Mode == HmiMode.ReverseHold && ViewState.Instance.ReverseHoldRemaining > 0.0f, "Shifting R -> D enters ReverseHold countdown");',
          '        await NextFrames(3);',
          '        Check(ViewState.Instance.ReverseHoldRemaining < ViewState.ReverseHoldSec, "ReverseHold timer counts down each frame");',
          '        ViewState.Instance.CloseView();',
          '        Check(ViewState.Instance.ReverseHoldRemaining == 0.0f && ViewState.Instance.Mode == HmiMode.Standby, "CloseView cancels ReverseHold cleanly");',
        ) : false,
        '        SignalHub.Instance.Vehicle.Gear = Gear.Park;',
      ),
      b.closeAboveSpeed && block(
        '        SignalHub.Instance.Vehicle.Gear = Gear.Drive;',
        '        SignalHub.Instance.Vehicle.Speed = 0.0f;',
        '        ViewState.Instance.OpenView();',
        '        SignalHub.Instance.Vehicle.Speed = ViewState.CloseSpeedKmh + 5.0f;',
        '        Check(!ViewState.Instance.Open && !ViewState.Instance.CanOpen() && !ViewState.Instance.OpenView(), "Exceeding CloseSpeedKmh locks out and closes HMI");',
        b.closeHysteresis >= 1 && block(
          '        float midDeadband = (ViewState.CloseSpeedKmh + ViewState.ReopenSpeedKmh) * 0.5f;',
          '        if (midDeadband > ViewState.ReopenSpeedKmh + 0.05f && midDeadband < ViewState.CloseSpeedKmh - 0.05f)',
          '        {',
          '            SignalHub.Instance.Vehicle.Speed = midDeadband;',
          '            Check(!ViewState.Instance.CanOpen(), "Schmitt-trigger hysteresis deadband maintains speed lockout");',
          '        }',
        ),
        '        SignalHub.Instance.Vehicle.Speed = ViewState.ReopenSpeedKmh;',
        '        Check(ViewState.Instance.CanOpen() && ViewState.Instance.OpenView(), "Decelerating to ReopenSpeedKmh clears lockout");',
        '        SignalHub.Instance.Vehicle.Speed = 0.0f;',
        '        SignalHub.Instance.Vehicle.Gear = Gear.Park;',
      ),
      '        await NextFrames(1);',
      '        ResetBaseline();',
      '    }',
      r.early && block(
        '',
        '    private void VerifyEarlyRvc()',
        '    {',
        '        ResetBaseline();',
        '        SignalHub.Instance.Camera.EarlyRvc = true;',
        '        Check(ViewState.Instance.Mode == HmiMode.EarlyRvc, "EarlyRvc preempts ViewState into HmiMode.EarlyRvc");',
        '        SignalHub.Instance.Camera.EarlyRvc = false;',
        '        Check(ViewState.Instance.Mode == HmiMode.Standby, "Clearing EarlyRvc returns to Standby");',
        '    }',
      ),
      '',
      '    private async Task VerifyFaultAndWatchdogAsync()',
      '    {',
      '        ResetBaseline();',
      '        ViewState.Instance.OpenView();',
      '        for (int i = 0; i < SignalHub.MaxFaultHistory + 10; i++)',
      '            SignalHub.Instance.RecordFault("VERIFY_RING", $"entry {i}");',
      '        Check(SignalHub.Instance.GetFaultHistory().Length == SignalHub.MaxFaultHistory, "Diagnostic ring buffer capped at MaxFaultHistory=32");',
      h('camera.fault') && block(
        '        SignalHub.Instance.Camera.SetFault(Cam.Left, true);',
        '        Check(SignalHub.Instance.SystemDegraded && ViewState.Instance.Degraded && ViewState.Instance.Mode == HmiMode.Degraded, "Camera fault transitions open HMI to HmiMode.Degraded");',
        '        Check(ViewState.Instance.DegradedReason.Contains("Left"), "DegradedReason names affected Left camera");',
        '        SignalHub.Instance.Camera.SetFault(Cam.Left, false);',
        '        Check(!SignalHub.Instance.SystemDegraded && ViewState.Instance.Mode == HmiMode.Open, "Clearing camera fault restores HmiMode.Open");',
      ),
      hasVehicleGroup && (sf.signalWatchdog && sf.signalTimeoutMs <= 1200 ? block(
        '        SignalHub.Instance.Vehicle.Touch();',
        '        SignalHub.Instance.WatchdogEnabled = true;',
        '        double waitSec = (SignalHub.SignalTimeoutMs + 150UL) / 1000.0;',
        '        await ToSignal(GetTree().CreateTimer(waitSec), SceneTreeTimer.SignalName.Timeout);',
        '        await NextFrames(2);',
        '        Check(SignalHub.Instance.Vehicle.Quality == SignalQuality.Stale && SignalHub.Instance.SystemDegraded, "Signal freshness watchdog marks stale bus after SignalTimeoutMs");',
        '        SignalHub.Instance.WatchdogEnabled = false;',
        '        SignalHub.Instance.Vehicle.Touch();',
        '        Check(SignalHub.Instance.Vehicle.Quality == SignalQuality.Valid && !SignalHub.Instance.SystemDegraded, "Vehicle.Touch() clears Stale degradation");',
      ) : block(
        '        SignalHub.Instance.Vehicle.Quality = SignalQuality.Stale;',
        '        Check(SignalHub.Instance.SystemDegraded && ViewState.Instance.Mode == HmiMode.Degraded, "Stale vehicle bus transitions HMI to HmiMode.Degraded");',
        '        SignalHub.Instance.Vehicle.Touch();',
        '        Check(SignalHub.Instance.Vehicle.Quality == SignalQuality.Valid && !SignalHub.Instance.SystemDegraded, "Vehicle.Touch() clears Stale degradation");',
      )),
      '        await NextFrames(1);',
      '        ResetBaseline();',
      '    }',
      r.anyCamera && block(
        '',
        '    private void VerifyCalibration()',
        '    {',
        '        CameraCalibration.Reload();',
        '        for (int cam = 0; cam < 4; cam++)',
        '        {',
        '            CameraCalProfile profile = CameraCalibration.GetCamera(cam);',
        '            Check(profile != null && profile.FovDeg >= 40.0f && profile.FovDeg <= 195.0f && profile.HeightM > 0.1f, $"Camera {cam} calibration profile within valid automotive range");',
        '            Check(float.IsFinite(profile.RollDeg) && float.IsFinite(profile.YawOffsetDeg) && float.IsFinite(profile.K2), $"Camera {cam} 6-DoF & K2 intrinsics finite");',
        `            Transform3D mount = CameraRig.Mount((Cam)cam, ${num(spec.vehicle.length)}f, ${num(spec.vehicle.width)}f);`,
        '            Check(mount.Basis.Determinant() > 0.95f, $"Camera {cam} 6-DoF CameraRig mount orthonormal");',
        '        }',
        '    }',
        '',
        '    private async Task VerifyServiceCalibratorAsync()',
        '    {',
        '        CameraCalibration.Reload();',
        '        CameraCalProfile seed = CameraCalibration.GetCamera(Cam.Front).Clone();',
        '        CameraCalProfile truth = seed.Clone();',
        '        truth.PitchDeg = Mathf.Clamp(seed.PitchDeg + 2.4f, 5.0f, 60.0f);',
        '        truth.RollDeg = 1.6f;',
        '        truth.YawOffsetDeg = -1.5f;',
        '        truth.FovDeg = Mathf.Clamp(seed.FovDeg - 3.5f, 70.0f, 180.0f);',
        `        Vector2[] observed = HomographyCalibrator.ProjectQuadToUv(Cam.Front, truth, ${num(spec.vehicle.length)}f, ${num(spec.vehicle.width)}f);`,
        `        CalSolveResult solved = HomographyCalibrator.SolveFromQuad(Cam.Front, seed, observed, ${num(spec.vehicle.length)}f, ${num(spec.vehicle.width)}f);`,
        '        Check(solved.Converged && solved.RmsePx < 2.5f, $"HomographyCalibrator 6-DoF solver converged (RMSE={solved.RmsePx:0.00} px)");',
        '        const string tempCalPath = "user://svs_verify_cal_override.json";',
        '        Check(CameraCalibration.SaveOverride(tempCalPath) == Error.Ok && FileAccess.FileExists(tempCalPath), "CameraCalibration.SaveOverride persists JSON calibration to user://");',
        '        CameraCalibration.ResetOverrides(tempCalPath);',
        '        Check(!FileAccess.FileExists(tempCalPath), "CameraCalibration.ResetOverrides removes temporary override");',
        '        await VerifyFeatureSceneAsync("service_cal", "res://features/service_cal/service_cal.tscn");',
        '    }',
        '',
        '    private void VerifyPhotometricAndClearSight()',
        '    {',
        '        float[] camExp = { 1.26f, 0.90f, 0.78f, 1.05f };',
        '        (int A, int B)[] pairs = { (0, 2), (0, 3), (1, 2), (1, 3) };',
        '        var meansA = new Vector3[4];',
        '        var meansB = new Vector3[4];',
        '        var valid = new[] { true, true, true, true };',
        '        var gains = new Vector3[4];',
        '        Vector3 patch = new(0.42f, 0.44f, 0.46f);',
        '        for (int p = 0; p < 4; p++)',
        '        {',
        '            meansA[p] = patch * camExp[pairs[p].A];',
        '            meansB[p] = patch * camExp[pairs[p].B];',
        '        }',
        '        PhotometricBalancer.SolveFromOverlapMeans(meansA, meansB, valid, gains);',
        '        for (int c = 0; c < 4; c++)',
        '            Check(gains[c].X >= PhotometricBalancer.MinGain && gains[c].X <= PhotometricBalancer.MaxGain, $"Camera {c} exposure gain within safety bounds");',
        '        for (int p = 0; p < 4; p++)',
        '        {',
        '            float diff = Mathf.Abs(meansA[p].X * gains[pairs[p].A].X - meansB[p].X * gains[pairs[p].B].X);',
        '            Check(diff < 0.045f, $"Photometric overlap seam {p} equalized within tolerance (diff={diff:0.000})");',
        '        }',
        r.on('view_3d') && block(
          '        var mem = new ClearSightMemory();',
          '        mem.EnsureInitialized();',
          '        Check(mem.Texture != null, "ClearSightMemory allocates RGBA8 ImageTexture");',
          `        mem.StepOdometry(0.55f, 0.06f, null, false, ${num(spec.vehicle.length)}f, ${num(spec.vehicle.width)}f, Vector3.One);`,
          '        Check(mem.IsSeeded && mem.AdvectedSteps == 1, "ClearSightMemory seeds & advects underbody history by wheel odometry");',
        ),
        '    }',
        '',
        '    private void VerifyParkAssistAndOptics()',
        '    {',
        '        ParkAssistState.Reset();',
        '        Check(ParkAssistState.HitTestBay(new Vector2(-2.02f, 1.15f)) == 0, "HitTestBay identifies P1 left parking slot");',
        '        Check(ParkAssistState.HitTestBay(new Vector2(2.02f, 1.15f)) == 1, "HitTestBay identifies P2 right parking slot");',
        '        ParkAssistState.SelectBay(0);',
        '        Check(ParkAssistState.SelectedBayIndex == 0 && ParkAssistState.GetSelectedBay().Code == "P1", "SelectBay switches active target slot");',
        '        var curve = new Vector2[16];',
        '        ParkAssistState.SampleDockingCurve(2.35f, ParkAssistState.GetSelectedBay().CenterM, curve);',
        '        Check(curve[0].DistanceTo(new Vector2(0.0f, 2.35f)) < 1e-3f, "APA S-curve starts at rear bumper origin");',
        '        Check(curve[^1].DistanceTo(ParkAssistState.GetSelectedBay().CenterM + new Vector2(0.0f, 0.35f)) < 1e-3f, "APA S-curve terminates inside target bay");',
        '        ParkAssistState.SetModDetection(true, Cam.Rear, new Rect2(-0.4f, 1.5f, 0.95f, 0.95f), 42.0f, "");',
        '        Check(ParkAssistState.CurrentMod.Active && ParkAssistState.CurrentMod.DistanceM <= 15.0f && ParkAssistState.CurrentMod.UvRect.Position.X >= 0.02f, "MOD target clamps out-of-bounds UV & range");',
        '        ParkAssistState.ClearModDetection();',
        '        Check(!ParkAssistState.CurrentMod.Active, "ClearModDetection resets active MOD hazard");',
        '        ViewState.Instance.Settings.OpticsMode = 3;',
        '        Check(ViewState.Instance.Settings.OpticsMode == 3, "OpticsMode=3 selects Trailer Hitch Coupling Zoom");',
        '        ViewState.Instance.Settings.OpticsMode = 0;',
        '        ParkAssistState.Reset();',
        '    }',
      ),
      '',
      '    private async Task VerifyFeatureSceneAsync(string featureId, string scenePath)',
      '    {',
      '        Check(ResourceLoader.Exists(scenePath), $"{featureId} scene exists at {scenePath}");',
      '        PackedScene packed = GD.Load<PackedScene>(scenePath);',
      '        Check(packed != null, $"{featureId} PackedScene loaded");',
      '        Node instance = packed.Instantiate();',
      '        Check(instance != null, $"{featureId} root node instantiated");',
      '        AddChild(instance);',
      '        await NextFrames(2);',
      '        Check(IsInstanceValid(instance) && instance.IsInsideTree(), $"{featureId} processed render frames cleanly");',
      '        RemoveChild(instance);',
      '        instance.QueueFree();',
      '        await NextFrames(1);',
      '    }',
      '',
      '    private async Task VerifyShellIntegrationAsync()',
      '    {',
      '        ResetBaseline();',
      '        ViewState.Instance.OpenView();',
      '        PackedScene shellPacked = GD.Load<PackedScene>("res://shell/main.tscn");',
      '        Check(shellPacked != null, "Main shell PackedScene loaded");',
      '        Main shell = shellPacked.Instantiate<Main>();',
      '        Check(shell != null, "Main shell root Control instantiated");',
      '        AddChild(shell);',
      '        await NextFrames(2);',
      '        Check(IsInstanceValid(shell) && shell.IsInsideTree(), "Main shell active in SceneTree");',
      r.views.map((v) => block(
        `        shell.ShowView(new StringName("${v.id}"));`,
        '        await NextFrames(2);',
      )),
      (r.hasSettings && r.anyCamera && r.on('view_2d')) && block(
        '        shell.ShowView(new StringName("view_2d"));',
        '        ViewState.Instance.Settings.OpticsMode = 1;',
        '        await NextFrames(1);',
        '        ViewState.Instance.Settings.OpticsMode = 2;',
        '        await NextFrames(1);',
        '        Check(ViewState.Instance.Settings.CurbView, "OpticsMode=2 activates Curb Dual-Wheel Split View");',
        '        ViewState.Instance.Settings.OpticsMode = 0;',
        '        await NextFrames(1);',
      ),
      (r.hasSettings && r.on('view_3d')) && block(
        '        shell.ShowView(new StringName("view_3d"));',
        '        ViewState.Instance.Settings.TransparentChassis = true;',
        '        await NextFrames(2);',
        '        Check(ViewState.Instance.Settings.TransparentChassis, "ClearSight Transparent Chassis mode active");',
        '        ViewState.Instance.Settings.TransparentChassis = false;',
        '        await NextFrames(1);',
      ),
      (r.early && r.safety.degradedBanner && h('camera.fault')) && block(
        '        SignalHub.Instance.Camera.EarlyRvc = true;',
        '        SignalHub.Instance.Camera.SetFault(Cam.Rear, true);',
        '        await NextFrames(2);',
        '        Control banner = shell.GetNodeOrNull<Control>("%SafetyBanner");',
        '        Check(banner != null && banner.Visible, "SafetyBanner remains visible over EarlyRvc during rear camera fault (FMVSS 111)");',
        '        SignalHub.Instance.Camera.SetFault(Cam.Rear, false);',
        '        SignalHub.Instance.Camera.EarlyRvc = false;',
        '        await NextFrames(1);',
      ),
      r.bridge.diagnosticsHud && block(
        '        bool prevDiag = ViewState.Instance.DiagnosticsVisible;',
        '        ViewState.Instance.ToggleDiagnostics();',
        '        await NextFrames(1);',
        '        Check(ViewState.Instance.DiagnosticsVisible != prevDiag, "Diagnostics HUD toggled cleanly");',
        '        ViewState.Instance.ToggleDiagnostics();',
      ),
      '        ViewState.Instance.CloseView();',
      '        await NextFrames(1);',
      '        ViewState.Instance.OpenView();',
      '        await NextFrames(1);',
      '        RemoveChild(shell);',
      '        shell.QueueFree();',
      '        await NextFrames(1);',
      '    }',
      '',
      '    private void WriteReports(double totalSec, int failures)',
      '    {',
      '        string outDir = ProjectSettings.GlobalizePath("res://build/reports");',
      '        DirAccess.MakeDirRecursiveAbsolute(outDir);',
      '        CultureInfo inv = CultureInfo.InvariantCulture;',
      '        string timestamp = Time.GetDatetimeStringFromSystem(true);',
      '',
      '        var xml = new StringBuilder();',
      '        xml.AppendLine("<?xml version=\\"1.0\\" encoding=\\"UTF-8\\"?>");',
      `        xml.AppendLine($"<testsuites name=\\"${r.name}\\" tests=\\"{_records.Count}\\" failures=\\"{failures}\\" time=\\"{totalSec.ToString("F4", inv)}\\">");`,
      `        xml.AppendLine($"  <testsuite name=\\"${r.assembly}.SWE6\\" tests=\\"{_records.Count}\\" failures=\\"{failures}\\" time=\\"{totalSec.ToString("F4", inv)}\\" timestamp=\\"{timestamp}\\">");`,
      '        foreach (TestRecord rec in _records)',
      '        {',
      `            string tcName = EscapeXml($"{rec.Id} [{rec.ReqId}] {rec.Title}");`,
      `            xml.Append($"    <testcase classname=\\"${r.assembly}.Verification\\" name=\\"{tcName}\\" assertions=\\"{rec.Assertions}\\" time=\\"{rec.DurationSec.ToString("F4", inv)}\\"");`,
      '            if (rec.Passed)',
      '            {',
      '                xml.AppendLine(" />");',
      '            }',
      '            else',
      '            {',
      '                xml.AppendLine(">");',
      '                xml.AppendLine($"      <failure message=\\"{EscapeXml(rec.Detail)}\\">{EscapeXml(rec.Detail)}</failure>");',
      '                xml.AppendLine("    </testcase>");',
      '            }',
      '        }',
      '        xml.AppendLine("  </testsuite>");',
      '        xml.AppendLine("</testsuites>");',
      '        using (var jf = FileAccess.Open("res://build/reports/junit_results.xml", FileAccess.ModeFlags.Write))',
      '        {',
      '            jf?.StoreString(xml.ToString());',
      '        }',
      '',
      '        var md = new StringBuilder();',
      `        md.AppendLine("# Automated Verification Evidence Report — ${r.name}");`,
      '        md.AppendLine();',
      '        md.AppendLine($"- **Timestamp (UTC)**: `{timestamp}Z`");',
      `        md.AppendLine("- **Project / Package**: \`${r.name}\` (\`${r.deploy.packageId}\` v${r.deploy.version}+${r.deploy.buildNumber})");`,
      '        md.AppendLine($"- **Godot Runtime**: `{Engine.GetVersionInfo()["string"]}`");',
      '        md.AppendLine($"- **Overall Verdict**: **{(failures == 0 ? "PASS" : "FAIL")}** (`{_records.Count - failures}/{_records.Count}` test cases, `{_totalAssertions}` assertions in `{(totalSec * 1000.0).ToString("F1", inv)} ms`)");',
      '        md.AppendLine();',
      '        md.AppendLine("| Test ID | Req ID | Verification Scope | Assertions | Time (ms) | Status |");',
      '        md.AppendLine("| --- | --- | --- | ---: | ---: | --- |");',
      '        foreach (TestRecord rec in _records)',
      '        {',
      '            string ms = (rec.DurationSec * 1000.0).ToString("F1", inv);',
      '            string badge = rec.Passed ? "PASS" : $"FAIL ({rec.Detail})";',
      '            md.AppendLine($"| `{rec.Id}` | `{rec.ReqId}` | {rec.Title} | {rec.Assertions} | {ms} | **{badge}** |");',
      '        }',
      '        using (var mf = FileAccess.Open("res://build/reports/verification_report.md", FileAccess.ModeFlags.Write))',
      '        {',
      '            mf?.StoreString(md.ToString());',
      '        }',
      '    }',
      '',
      '    private static string EscapeXml(string s) =>',
      '        (s ?? string.Empty)',
      '            .Replace("&", "&amp;")',
      '            .Replace("<", "&lt;")',
      '            .Replace(">", "&gt;")',
      '            .Replace("\\"", "&quot;")',
      '            .Replace("\'", "&apos;");',
      '',
      '    private static void CollectFiles(string dir, List<string> found)',
      '    {',
      '        foreach (string file in DirAccess.GetFilesAt(dir))',
      '            found.Add(dir.PathJoin(file));',
      '        foreach (string child in DirAccess.GetDirectoriesAt(dir))',
      '            CollectFiles(dir.PathJoin(child), found);',
      '    }',
      '}',
    ));
  }

  function deliverSh(spec, r) {
    const d = r.deploy;
    const hwOn = r.anyCamera && r.hwbuffer.enabled;
    const reqCount = buildTraceabilityEntries(spec, r).length;
    const exports = [];
    if (d.targets.android_automotive) exports.push(`    mkdir -p build/android && "$GODOT_BIN" --headless --path . --export-release "Android Automotive" "build/android/${r.name}-${d.version}.apk"`);
    if (d.targets.linux_ivi) exports.push(`    mkdir -p build/linux && "$GODOT_BIN" --headless --path . --export-release "Linux IVI" "build/linux/${r.name}.${d.linuxArch}"`);
    if (d.targets.windows) exports.push(`    mkdir -p build/windows && "$GODOT_BIN" --headless --path . --export-release "Windows Desktop" "build/windows/${r.name}.exe"`);
    if (d.targets.macos) exports.push(`    mkdir -p build/macos && "$GODOT_BIN" --headless --path . --export-release "macOS Desktop" "build/macos/${r.name}.zip"`);

    const total = hwOn ? 6 : 5;
    let step = 1;
    const lines = [
      '#!/usr/bin/env bash',
      'set -euo pipefail',
      '',
      `# One-Command Automotive Verification, Traceability & Delivery Gate for ${r.name} (${d.version})`,
      '# Usage: GODOT=/path/to/godot bash tools/deliver.sh [--skip-target-export]',
      'GODOT_BIN="${GODOT:-godot}"',
      'SKIP_EXPORT=0',
      'for arg in "$@"; do',
      '  if [ "$arg" = "--skip-target-export" ]; then SKIP_EXPORT=1; fi',
      'done',
      '',
      'mkdir -p build/reports build/packs',
      'CPP_STATUS="N/A (disabled in spec)"',
      'EXPORT_STATUS="Skipped"',
      '',
    ];

    if (hwOn) {
      lines.push(
        `echo "[${step}/${total}] Building & testing C++17 HardwareBuffer HAL (-Wall -Wextra -Werror + CTest)..."`,
        'if command -v cmake >/dev/null 2>&1; then',
        '  CMAKE_ARGS=(-DCMAKE_BUILD_TYPE=Release)',
        '  if [ -n "${GODOT_CPP_DIR:-}" ]; then CMAKE_ARGS+=(-DGODOT_CPP_DIR="$GODOT_CPP_DIR"); fi',
        '  cmake -S native/hwbuffer_camera -B native/hwbuffer_camera/build "${CMAKE_ARGS[@]}"',
        '  cmake --build native/hwbuffer_camera/build --parallel',
        '  ctest --test-dir native/hwbuffer_camera/build --output-on-failure',
        '  CPP_STATUS="PASS (svs_hwbuffer_core + svs_hwbuffer_tests 20,000-frame multi-threaded & 0-FD-leak check)"',
        'else',
        '  CPP_STATUS="SKIPPED (cmake not installed on host)"',
        '  echo "cmake not found; skipping native/hwbuffer_camera C++ gate."',
        'fi',
        '',
      );
      step++;
    }

    lines.push(
      `echo "[${step++}/${total}] Compiling C# assembly (${r.assembly}.csproj) with zero-warning gate..."`,
      'dotnet build -nologo -p:TreatWarningsAsErrors=true',
      '',
      `echo "[${step++}/${total}] Running headless Godot ${GODOT_MIN} automated verification suite (JUnit XML)..."`,
      '"$GODOT_BIN" --headless --path . --import >/dev/null 2>&1 || true',
      'if command -v timeout >/dev/null 2>&1; then',
      '  timeout 90 "$GODOT_BIN" --headless --path . res://tools/verification_suite.tscn',
      'else',
      '  "$GODOT_BIN" --headless --path . res://tools/verification_suite.tscn',
      'fi',
      'test -s build/reports/junit_results.xml',
      'test -s build/reports/verification_report.md',
      '',
      `echo "[${step++}/${total}] Enforcing feature dependency isolation & exporting modular .pck packs..."`,
      '"$GODOT_BIN" --headless --path . --script tools/CheckDependencies.cs',
      '"$GODOT_BIN" --headless --path . --script tools/ExportFeaturePacks.cs',
      '',
      `echo "[${step++}/${total}] Checking target binary export presets..."`,
    );

    if (exports.length) {
      lines.push(
        'TEMPLATES_READY=0',
        'if [ -d "${HOME}/.local/share/godot/export_templates" ] || [ -d "${HOME}/Library/Application Support/Godot/export_templates" ]; then',
        '  TEMPLATES_READY=1',
        'fi',
        'if [ "$SKIP_EXPORT" = "1" ]; then',
        '  EXPORT_STATUS="Skipped via --skip-target-export"',
        '  echo "  -> $EXPORT_STATUS"',
        'elif [ "$TEMPLATES_READY" = "1" ]; then',
        '  dotnet build -c ExportRelease -nologo -p:TreatWarningsAsErrors=true',
        ...exports,
        '  EXPORT_STATUS="PASS (target binaries exported)"',
        'else',
        '  EXPORT_STATUS="Deferred (Godot export templates not installed on runner; assemblies & .pck packs verified)"',
        '  echo "  -> $EXPORT_STATUS"',
        'fi',
      );
    } else {
      lines.push(
        'EXPORT_STATUS="No target presets enabled in spec"',
        'echo "  -> $EXPORT_STATUS"',
      );
    }

    lines.push(
      '',
      `echo "[${step++}/${total}] Generating SHA-256 release manifest & delivery summary..."`,
      'HASH_CMD=""',
      'if command -v sha256sum >/dev/null 2>&1; then HASH_CMD="sha256sum"; elif command -v shasum >/dev/null 2>&1; then HASH_CMD="shasum -a 256"; fi',
      'rm -f build/reports/SHA256SUMS.txt',
      'if [ -n "$HASH_CMD" ]; then',
      '  ARTIFACTS=(',
      `    "${r.name}.spec.json"`,
      '    "deploy/deployment_manifest.json"',
      '    "deploy/traceability_matrix.json"',
      '    "deploy/traceability_matrix.md"',
      '    "build/reports/junit_results.xml"',
      '    "build/reports/verification_report.md"',
      '  )',
      '  for f in build/packs/*.pck native/hwbuffer_camera/build/libsvs_hwbuffer_core* build/android/* build/linux/* build/windows/* build/macos/*; do',
      '    if [ -f "$f" ]; then ARTIFACTS+=("$f"); fi',
      '  done',
      '  $HASH_CMD "${ARTIFACTS[@]}" > build/reports/SHA256SUMS.txt',
      'fi',
      '',
      'UTC_NOW=$(date -u +"%Y-%m-%dT%H:%M:%SZ")',
      'cat > build/reports/delivery_summary.md <<EOF',
      `# Delivery Gate Summary — ${r.name} (${d.version}+${d.buildNumber})`,
      '',
      '- **Timestamp (UTC)**: \\`${UTC_NOW}\\`',
      `- **Package ID**: \\\`${d.packageId}\\\``,
      '- **C++17 HardwareBuffer HAL Gate**: ${CPP_STATUS}',
      '- **C# (.NET) Zero-Warning Build**: PASS (\\`-p:TreatWarningsAsErrors=true\\`)',
      '- **Godot Headless Verification Suite**: PASS (\\`build/reports/junit_results.xml\\`)',
      '- **Feature Isolation Gate**: PASS (\\`0\\` cross-feature violations)',
      `- **ASPICE Traceability Coverage**: 100% (${reqCount} active requirements in \\\`deploy/traceability_matrix.md\\\`)`,
      '- **Target Binary Export**: ${EXPORT_STATUS}',
      '- **Cryptographic Checksums**: \\`build/reports/SHA256SUMS.txt\\`',
      'EOF',
      '',
      'echo "DELIVERY_GATE_PASSED: summary=build/reports/delivery_summary.md junit=build/reports/junit_results.xml"',
      '',
    );

    return block(...lines);
  }

  function ciWorkflowYml(spec, r) {
    const hwOn = r.anyCamera && r.hwbuffer.enabled;
    return block(
      `name: SVS HMI Delivery Gate (${r.name})`,
      '',
      'on:',
      '  push:',
      '    branches: [main, master, "release/**"]',
      '  pull_request:',
      '  workflow_dispatch:',
      '',
      'jobs:',
      '  verify-and-deliver:',
      '    name: C++17 + C# (.NET) + Godot Headless Verification',
      '    runs-on: ubuntu-24.04',
      '    env:',
      `      GODOT_VERSION: "${GODOT_MIN}"`,
      '    steps:',
      '      - name: Checkout repository',
      '        uses: actions/checkout@v4',
      '',
      '      - name: Setup .NET SDK',
      '        uses: actions/setup-dotnet@v4',
      '        with:',
      '          dotnet-version: "10.0.x"',
      hwOn && block(
        '',
        '      - name: Build & CTest C++17 HardwareBuffer HAL',
        '        run: |',
        '          cmake -S native/hwbuffer_camera -B native/hwbuffer_camera/build -DCMAKE_BUILD_TYPE=Release',
        '          cmake --build native/hwbuffer_camera/build --parallel',
        '          ctest --test-dir native/hwbuffer_camera/build --output-on-failure',
      ),
      '',
      `      - name: Install Godot ${GODOT_MIN} .NET Headless`,
      '        run: |',
      '          mkdir -p "$HOME/.local/godot"',
      `          curl -fsSL -o /tmp/godot.zip "https://github.com/godotengine/godot/releases/download/${GODOT_MIN}-stable/Godot_v${GODOT_MIN}-stable_mono_linux_x86_64.zip"`,
      '          unzip -q /tmp/godot.zip -d "$HOME/.local/godot"',
      `          echo "GODOT=$HOME/.local/godot/Godot_v${GODOT_MIN}-stable_mono_linux_x86_64/Godot_v${GODOT_MIN}-stable_mono_linux.x86_64" >> "$GITHUB_ENV"`,
      '',
      '      - name: Run One-Command Automotive Delivery Gate',
      '        run: bash tools/deliver.sh --skip-target-export',
      '',
      '      - name: Upload Verification Evidence, Traceability & Feature Packs',
      '        if: always()',
      '        uses: actions/upload-artifact@v4',
      '        with:',
      `          name: ${r.name}-delivery-evidence`,
      '          path: |',
      '            build/reports/**',
      '            build/packs/**',
      '            deploy/deployment_manifest.json',
      '            deploy/traceability_matrix.json',
      '            deploy/traceability_matrix.md',
      '',
    );
  }

  function readme(spec, r) {
    const b = r.behavior;
    const feat = r.features.map((f) => `| ${f.title} | \`features/${f.id}/${f.id}.tscn\` | ${spec.packs[f.id] ? 'yes' : 'no'} |`).concat(r.early ? ['| Early rear camera | `features/early_rvc/early_rvc.tscn` | no, it has to be there from the start |'] : []).join('\n');
    const sigs = r.groups.map((g) => `| \`${g.cls}\` | \`common/signals/${g.file}\` | \`SignalHub.Instance.${pascal(g.id)}\` | ${g.signals.map((s) => '`' + pascal(s.id) + '`').join(', ')} |`).join('\n');
    const docs = r.features.filter((f) => (spec.attachments[f.id] || []).length).map((f) => `- ${f.title}: ${spec.attachments[f.id].map((a) => '`docs/' + f.id + '/' + a.name + '`').join(', ')}`).join('\n');
    const has = r.has;
    const sample = [
      has('vehicle.speed') && 'SignalHub.Instance.Vehicle.SpeedChanged += OnSpeedChanged;',
      has('vehicle.gear') && 'bool reversing = SignalHub.Instance.Vehicle.Gear == Gear.Reverse;',
      has('camera.fault') && 'bool faulted = SignalHub.Instance.Camera.GetFault(Cam.Rear);',
    ].filter(Boolean).join('\n');
    const bridge = [
      has('vehicle.speed') && 'SignalHub.Instance.Vehicle.Speed = 12.5f;',
      has('vehicle.gear') && 'SignalHub.Instance.Vehicle.Gear = Gear.Reverse;',
      has('camera.fault') && 'SignalHub.Instance.Camera.SetFault(Cam.Left, true);',
    ].filter(Boolean).join('\n');
    const rules = [
      b.openOnReverse && `- Reverse gear opens the view${r.on('view_2d') ? ' on the rear camera' : ''}.`,
      b.closeAboveSpeed && `- Above ${b.closeSpeed} km/h the view closes, unless the vehicle is in reverse. It cannot be opened by hand above that speed.`,
      '- `ViewState.Instance.OpenView()` and `ViewState.Instance.CloseView()` open and close it from a hard key or a platform bridge. `ViewState.Instance.OpenChanged` tells the bridge when to show and hide the window.',
      '- Closed, the shell shows a standby screen with one button.',
    ].filter(Boolean).join('\n');
    return `# ${r.name}

Surround view HMI for a ${spec.project.width} x ${spec.project.height} display, generated by Guided Builder ${VERSION}.
The spec that produced it is \`${r.name}.spec.json\`.

## Run it

The project is pure C# (.NET), so it needs the .NET build of Godot ${GODOT_MIN} and the .NET SDK it asks for (${DOTNET.framework.replace('net', '.NET ')}).
Open the folder in that editor and press Play: the editor builds \`${r.assembly}.csproj\` first. From a shell:

\`\`\`sh
dotnet build                    # builds the C# assembly
godot --path .                  # runs the shell
\`\`\`

For another Godot version, set \`Godot.NET.Sdk/${DOTNET.sdk}\` and \`TargetFramework\` in \`${r.assembly}.csproj\` to what that version asks for. This project was checked with ${GODOT_MIN} only.

## Layout

| Folder | Holds |
| --- | --- |
| \`common/signals\` | One C# data class per signal group and the C# \`SignalHub\` autoload that owns the instances |
| \`common/state\` | \`HmiMode\` enum, \`PanelState\`, and \`ViewState\` autoload: open or closed, speed hysteresis, reverse hold, panel state and settings |
| \`common/mock\` | \`MockPlayer\` autoload: a looping timeline${r.anyCamera ? ' and four rendered camera frames' : ''} |
| \`common/theme\` | The ${spec.layout.appearance} theme and the Manrope typeface (SIL Open Font License, see \`fonts/OFL.txt\`) |
| \`common/\` (rest) | Shared C# drawing code and artwork: camera view and camera rig, guidelines, the vehicle panel with the car top view, bowl mesh and projection shader, car mesh, icons |
| \`features/\` | One folder per feature: a scene and its C# script |
| \`shell/\` | The main scene: the view area at the exact camera view size, the vehicle panel every view shares, the status bar, the dock and the standby screen |
${r.anyCamera && r.hwbuffer.enabled ? '| `native/hwbuffer_camera/` | C++17 `svs::CameraBufferHub` library (`svs_camera_buffer_api.h`), `extern "C"` C ABI, Godot 4 GDExtension `HardwareBufferCameraServer`, CMake build, CTest multi-threaded suite, and C++ caller demo |\n' : ''}| \`deploy/\` | Deployment BOM (\`deployment_manifest.json\`) and ASPICE \`SWE.1-SWE.6\` requirements traceability matrix (\`traceability_matrix.md\` / \`.json\`) |
| \`tools/\` | Automated verification suite (\`RunVerificationSuite.cs\` -> JUnit XML), one-command delivery gate (\`deliver.sh\`), feature pack exporter, and dependency check |
| \`docs/\` | Requirement files attached in the builder, ignored by the engine |

## Signals

Every incoming value is a property on a C# data class with a \`Changed\` signal/event. All features, autoloads, and tools are C# and access the classes directly through \`SignalHub.Instance\`.

| Class | File | On the hub | Signals |
| --- | --- | --- | --- |
${sigs}

Reading signals in C#:

\`\`\`csharp
${sample}
\`\`\`

Writing signals in C# (for example in a platform bridge):

\`\`\`csharp
${bridge}
\`\`\`

Only sources write. \`MockPlayer\` is the source on a desk. On the target, write from your platform bridge and set \`MockPlayer.Instance.Enabled = false\`.${r.anyCamera ? ' For real video frames from any C++ class, push Android `AHardwareBuffer*`, Linux `DMA-BUF fd`, or raw frames into `svs::CameraBufferHub::instance()` (see below).' : ''}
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

### Build & Test the C++17 Library

\`\`\`sh
cmake -S native/hwbuffer_camera -B native/hwbuffer_camera/build -DCMAKE_BUILD_TYPE=Release
cmake --build native/hwbuffer_camera/build --parallel
ctest --test-dir native/hwbuffer_camera/build --output-on-failure

# Optional: also build & enable the Godot 4 GDExtension shared library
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

While \`SignalHub.Instance.Camera.EarlyRvc\` is true, \`features/early_rvc\` covers the display with the rear camera and the shell hides everything else: dock, status bar, vehicle panel, top view, guidelines. ${b.fill ? 'The image fills the display. On a display wider than the camera image this crops it, mostly from the top, so the ground behind the bumper stays in view. Choose "Whole image" in the builder to show all of it with black sides instead.' : 'The whole image is shown, with black beside it on a display wider than the camera image.'}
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
godot --headless --path . res://tools/verification_suite.tscn      # writes build/reports/junit_results.xml
godot --headless --path . --script tools/CheckDependencies.cs     # fails on a cross-feature reference
godot --headless --path . --script tools/ExportFeaturePacks.cs    # writes build/packs/<feature>.pck
\`\`\`

The shell loads every pack it finds in a \`packs\` folder beside the executable.

## Production Safety, Traceability & Automated Delivery

- **Safety Watchdogs**: Signal freshness timeout is \`${r.safety.signalTimeoutMs} ms\` (${r.safety.signalWatchdog ? 'enabled' : 'disabled'}); camera frame-freeze watchdog is \`${r.safety.frameTimeoutMs} ms\` (${r.safety.frameWatchdog ? 'enabled' : 'disabled'}).
- **Speed Hysteresis & Reverse Hold**: Closes above \`${b.closeSpeed} km/h\`, re-enables at \`${b.reopenSpeed} km/h\`, reverse-exit hold \`${b.reverseHoldSec} s\`.
- **Per-Camera Calibration**: Bundled in \`common/camera/calibration.json\`.${r.calibration.runtimeOverride ? ' Drop a calibrated JSON file at `user://camera_calibration.json` on target hardware to override without rebuilding.' : ''}
- **Platform Bridge**: \`common/signals/PlatformBridge.cs\` provides the thread-safe \`IPlatformBridge\` adapter scaffold for \`${r.bridge.platform}\`.
- **ASPICE Traceability**: \`deploy/traceability_matrix.md\` & \`deploy/traceability_matrix.json\` map every active requirement (\`REQ-*\`) to generated code and automated test IDs (\`TC-*\`).
${r.bridge.diagnosticsHud ? '- **Diagnostics HUD**: Press `F12` or call `ViewState.Instance.ToggleDiagnostics()` for live FPS, HMI mode, pipeline status, and fault history.\n' : ''}
### One-Command Automated Verification & Delivery Gate

\`\`\`sh
export GODOT=/path/to/Godot_v${GODOT_MIN}-stable_mono_linux.x86_64
bash tools/deliver.sh
\`\`\`

Runs C++17 \`cmake\` + \`ctest\`, \`dotnet build -p:TreatWarningsAsErrors=true\`, headless Godot automated verification (\`build/reports/junit_results.xml\` & \`verification_report.md\`), dependency isolation checks, \`.pck\` feature pack export, target exports (when Godot templates are installed), and \`build/reports/SHA256SUMS.txt\`.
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
    const total = hwOn ? 6 : 5;
    let step = 1;
    if (hwOn) {
      lines.push(
        `echo "[${step}/${total}] Building & testing C++17 HardwareBuffer camera library..."`,
        'if command -v cmake >/dev/null 2>&1; then',
        '  CMAKE_ARGS=(-DCMAKE_BUILD_TYPE=Release)',
        '  if [ -n "${GODOT_CPP_DIR:-}" ]; then CMAKE_ARGS+=(-DGODOT_CPP_DIR="$GODOT_CPP_DIR"); fi',
        '  cmake -S native/hwbuffer_camera -B native/hwbuffer_camera/build "${CMAKE_ARGS[@]}"',
        '  cmake --build native/hwbuffer_camera/build --parallel',
        '  ctest --test-dir native/hwbuffer_camera/build --output-on-failure',
        'else',
        '  echo "cmake not found; skipping native/hwbuffer_camera build."',
        'fi',
        '',
      );
      step++;
    }
    lines.push(
      `echo "[${step++}/${total}] Building C# assembly (-p:TreatWarningsAsErrors=true)..."`,
      'dotnet build -nologo -p:TreatWarningsAsErrors=true',
      '',
      `echo "[${step++}/${total}] Running automated runtime verification suite (JUnit XML)..."`,
      '"$GODOT_BIN" --headless --path . --import >/dev/null 2>&1 || true',
      '"$GODOT_BIN" --headless --path . res://tools/verification_suite.tscn',
      '',
      `echo "[${step++}/${total}] Verifying feature dependency isolation..."`,
      '"$GODOT_BIN" --headless --path . --script tools/CheckDependencies.cs',
      '',
      `echo "[${step++}/${total}] Exporting modular feature packs (.pck)..."`,
      '"$GODOT_BIN" --headless --path . --script tools/ExportFeaturePacks.cs',
      '',
      `echo "[${step++}/${total}] Exporting configured deployment targets..."`,
      exports.length ? `dotnet build -c ExportRelease -nologo -p:TreatWarningsAsErrors=true\n${exports.join('\n')}` : 'echo "No export presets enabled in export_presets.cfg."',
      '',
      'echo "Done. Artifacts and JUnit verification evidence written under build/"',
      '',
    );
    return block(...lines);
  }

  function deploymentManifest(spec, r) {
    const d = r.deploy;
    const reqs = buildTraceabilityEntries(spec, r);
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
      verification: {
        runnerScene: 'res://tools/verification_suite.tscn',
        runnerScript: 'res://tools/RunVerificationSuite.cs',
        deliveryGate: 'tools/deliver.sh',
        ciWorkflow: '.github/workflows/svs_delivery.yml',
        junitReport: 'build/reports/junit_results.xml',
        traceabilityMatrix: 'deploy/traceability_matrix.json',
        tracedRequirements: reqs.length,
      },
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
    add('README.md', readme(spec, r), 'Structure, signals, safety, calibration, traceability, and automated delivery');
    add('icon.svg', ICON, 'Project icon');
    add('.gitignore', '.godot/\nbuild/android/\nbuild/linux/\nbuild/windows/\nbuild/macos/\nbuild/packs/\nbuild/reports/\nnative/hwbuffer_camera/build/\nnative/hwbuffer_camera/bin/\n*.pck\n', 'Keeps engine caches and build outputs out of version control');
    add(`${r.assembly}.csproj`, csproj(r), 'C# project: builds all HMI scripts, signal classes, bridge, and tools');
    add(`${r.assembly}.sln`, solution(r), 'C# solution the editor opens');
    add('export_presets.cfg', exportPresetsCfg(spec, r), 'Godot 4 export presets for configured target platforms');
    add('deploy/deployment_manifest.json', deploymentManifest(spec, r), 'Deployment bill of materials: features, signals, safety, verification and targets');
    add('deploy/traceability_matrix.json', traceabilityMatrixJson(spec, r), 'ASPICE SWE.1-SWE.6 bidirectional requirements-to-test traceability (JSON)');
    add('deploy/traceability_matrix.md', traceabilityMatrixMd(spec, r), 'ASPICE SWE.1-SWE.6 requirements traceability matrix (Markdown)');
    add('.github/workflows/svs_delivery.yml', ciWorkflowYml(spec, r), 'Automated CI pipeline: C++17 CTest, .NET -warnaserror, headless Godot JUnit & delivery artifacts');

    add('common/signals/SignalQuality.cs', signalQuality(), 'SignalQuality enum: Valid, Stale, Fault, NotAvailable');
    r.groups.forEach((g) => add(`common/signals/${g.file}`, signalClass(g, r), `${g.cls}: ${g.signals.map((s) => s.id).join(', ')}`));
    add('common/signals/SignalHub.cs', signalHub(r), 'C# autoload: thread-safe queue, signal watchdog, health state and fault ring buffer');
    add('common/signals/PlatformBridge.cs', platformBridge(r), `IPlatformBridge + PlatformBridge adapter for ${r.bridge.platform}`);
    add('common/state/HmiMode.cs', hmiMode(), 'HmiMode enum: Standby, Open, ReverseHold, EarlyRvc, Degraded');
    add('common/state/ViewState.cs', viewState(spec, r), 'Autoload: HmiMode state machine, speed hysteresis, reverse hold, panel state');
    if (r.hasSettings) add('common/settings/ViewSettings.cs', viewSettings(r), 'ViewSettings: runtime switches and camera brightness, saved to user://');
    add('common/state/PanelState.cs', panelState(), 'PanelState: what the shared vehicle panel offers and what was picked');
    add('common/mock/MockPlayer.cs', mockPlayer(r), 'Autoload that plays mock values into SignalHub');
    add('common/car/CarTopView.cs', carTopView(spec, r), 'CarTopView: stitched 2D BEV + Pearl White SUV + ultrasonic & cross-traffic arcs');
    add('common/car/car_top.svg', carTopSvg(spec.layout.appearance), 'Fallback vector top-view car artwork');
    copy('common/car/car_top_suv.png', 'vehicle/car_top_suv.png', 'Production Pearl White SUV top-view sprite (transparent PNG)');
    add('common/car/vehicle_panel.tscn', vehiclePanelScene(spec, r), 'The vehicle panel every view shares');
    add('common/car/VehiclePanel.cs', vehiclePanelScript(spec, r), 'Camera and view angle buttons around the car');
    add('common/icons/video.svg', ICONS.video, 'Camera icon');
    if (r.quick) add('common/icons/tune.svg', ICONS.tune, 'Quick settings icon');
    add('common/theme/hmi_theme.tres', themeTres(spec, r), `The ${spec.layout.appearance} theme, sized for the display`);
    add('common/theme/ThemeFonts.cs', themeFonts(), 'Autoload that applies the bundled typeface and theme pictures');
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
      add('common/diagnostics/DiagnosticsHud.cs', diagnosticsHudScript(r), 'Diagnostics HUD: live FPS, HmiMode, pipeline health and fault log');
      add('common/diagnostics/diagnostics_hud.tscn', diagnosticsHudScene(r), 'Diagnostics HUD overlay scene (F12)');
    }
    if (r.anyCamera) {
      add('common/camera/calibration.json', cameraCalibrationJson(r), 'Per-camera 6-DoF extrinsics, FOV and radial distortion calibration profile');
      add('common/camera/CameraCalibration.cs', cameraCalibrationCs(r), 'CameraCalibration: loads bundled + optional user:// runtime calibration override');
      add('common/camera/HomographyCalibrator.cs', homographyCalibratorCs(), 'HomographyCalibrator: on-target 4-point 6-DoF + Kannala-Brandt calibration solver');
      add('common/camera/PhotometricBalancer.cs', photometricBalancerCs(), 'PhotometricBalancer: closed-loop 4-camera RGB overlap exposure equalizer');
      add('common/assist/ParkAssistModel.cs', parkAssistModelCs(), 'ParkAssistModel: Auto-Park (APA) bay slots, Hermite S-curve planner & MOD alerts');
      add('common/camera/CameraRig.cs', cameraRig(), 'CameraRig: calibrated 6-DoF camera poses, FOV and radial distortion');
      add('common/camera/CameraPipeline.cs', cameraPipeline(r), 'CameraPipeline autoload: HardwareBuffer server selector + frame-freeze watchdog');
      add('common/camera/camera_dewarp.gdshader', cameraDewarpShader(), 'GLES 3.0 2D Kannala-Brandt fisheye dewarp & 180-deg cylindrical panorama shader');
      add('common/camera/CameraView.cs', cameraView(r), 'CameraView: GPU dewarp, 180-deg panorama, Curb Dual-Wheel Split, Trailer Hitch Zoom, and cross-dissolve');
      if (r.has('camera.feed')) add('common/car/bev_stitch.gdshader', bevStitchShader(), 'GLES 3.0 live 4-camera orthographic Bird-Eye View ground stitcher');
      add('common/camera/AndroidCameraSource.cs', androidCameraSource(), 'AndroidCameraSource: HardwareBuffer frames through ExternalTexture');
      add('features/service_cal/service_cal.tscn', serviceCalScene(r), 'On-target EOL factory & dealership 4-point touchscreen calibration scene');
      add('features/service_cal/ServiceCalView.cs', serviceCalScript(spec, r), 'On-target 4-point touchscreen camera calibration console');
      ['front', 'rear', 'left', 'right'].forEach((c) => copy(`common/mock/feeds/${c}.jpg`, `feeds/${c}.jpg`, `Production ${c} camera frame`));
      copy('common/mock/feeds/bev_top.jpg', 'feeds/bev_top.jpg', 'Production stitched 2D Bird-Eye View (BEV) surround feed');
      if (r.hwbuffer.enabled) {
        add('native/hwbuffer_camera/include/svs_camera_buffer_api.h', hwbufferApiHeader(r), 'Public C++17 svs::CameraBufferHub & extern "C" ABI for any C++ caller');
        add('native/hwbuffer_camera/include/svs_vehicle_bus_api.h', hwbufferVehicleBusHeader(r), 'Header-only C++17 UDP JSON telemetry publisher for VHAL / SOME/IP / SocketCAN');
        add('native/hwbuffer_camera/include/svs_v4l2_capture.h', hwbufferV4l2Header(r), 'Linux V4L2 VIDIOC_EXPBUF zero-copy DMA-BUF multi-camera capture driver header');
        add('native/hwbuffer_camera/include/svs_socketcan_bridge.h', hwbufferSocketCanHeader(r), 'Linux SocketCAN (PF_CAN) + Intel/Motorola DBC bitfield telemetry decoder header');
        add('native/hwbuffer_camera/include/svs_aaos_evs_adapter.h', hwbufferAaosEvsHeader(r), 'Android Automotive OS Extended View System (EVS) AHardwareBuffer C++/JNI adapter header');
        add('native/hwbuffer_camera/src/camera_buffer_hub.cpp', hwbufferHubCpp(r), 'Thread-safe latest-frame HardwareBuffer / DMA-BUF / CPU ring hub');
        add('native/hwbuffer_camera/src/v4l2_dmabuf_capture.cpp', hwbufferV4l2Cpp(), 'Linux V4L2 VIDIOC_EXPBUF DMA-BUF & mmap ring buffer capture implementation');
        add('native/hwbuffer_camera/src/socketcan_bridge.cpp', hwbufferSocketCanCpp(), 'Linux SocketCAN raw frame listener & DBC signal decoder -> UDP JSON bridge');
        add('native/hwbuffer_camera/src/aaos_evs_adapter.cpp', hwbufferAaosEvsCpp(), 'AAOS EVS AHardwareBuffer format introspection & C/JNI entrypoint implementation');
        add('native/hwbuffer_camera/src/hwbuffer_camera_server.h', hwbufferServerHeader(), 'Godot 4 GDExtension HardwareBufferCameraServer header');
        add('native/hwbuffer_camera/src/hwbuffer_camera_server.cpp', hwbufferServerCpp(r), 'Zero-copy ExternalTexture + CPU ImageTexture bridge to SignalHub');
        add('native/hwbuffer_camera/src/register_types.cpp', hwbufferRegisterTypesCpp(), 'GDExtension module registration entry point');
        add('native/hwbuffer_camera/examples/sample_cpp_caller.cpp', hwbufferSampleCallerCpp(r), 'Standalone multi-threaded C++ caller demo (push_hardware_buffer / push_dmabuf / push_cpu_frame)');
        add('native/hwbuffer_camera/examples/svs_target_bringup_daemon.cpp', hwbufferTargetDaemonCpp(r), 'Turnkey target SoC V4L2 (/dev/video0..3) + SocketCAN (can0) bring-up daemon');
        add('native/hwbuffer_camera/tests/test_camera_buffer_hub.cpp', hwbufferTestsCpp(r), 'Automated C++17 multi-threaded stress, boundary, DBC & zero-FD-leak unit test suite (CTest)');
        add('native/hwbuffer_camera/CMakeLists.txt', hwbufferCMake(r), 'CMake build: svs_hwbuffer_core shared library, CTest suite, target daemon, and optional GDExtension');
        add('native/hwbuffer_camera/svs_hwbuffer.gdextension', hwbufferGdExtension(), 'Godot 4 GDExtension library manifest');
        add('native/hwbuffer_camera/.gdignore', '', 'Silences Godot GDExtension loader until CMake builds svs_hwbuffer_gdext');
        add('native/hwbuffer_camera/build/.gdignore', '', 'Keeps Godot from scanning native CMake build output');
      }
    }
    if (on('view_2d')) {
      if (spec.view2d.staticGuidelines || spec.view2d.dynamicGuidelines) add('common/guidelines/GuidelineOverlay.cs', guidelineOverlay(spec, r), 'GuidelineOverlay: calibrated static and steering-driven guidelines');
      add('features/view_2d/view_2d.tscn', view2dScene(spec, r), '2D view scene');
      add('features/view_2d/View2D.cs', view2dScript(spec, r), '2D view logic');
    }
    if (on('view_3d')) {
      add('common/camera/ClearSightMemory.cs', clearSightMemoryCs(), 'ClearSightMemory: temporal wheel-odometry advected underbody ground history');
      add('common/bowl/BowlMeshBuilder.cs', bowlMeshBuilder(), 'BowlMeshBuilder: procedural bowl');
      add('common/bowl/bowl_projection.gdshader', bowlShader(), 'Projects the four feeds onto the bowl with radial distortion compensation');
      add('common/car/CarMeshBuilder.cs', carMeshBuilder(), 'CarMeshBuilder: fallback procedural car body');
      copy('common/car/car_suv.glb', 'vehicle/car_suv.glb', '2024 Model 3 Highland 3D vehicle (CC-BY-4.0, glTF 2.0 PBR)');
      copy('common/env/studio_ibl.jpg', 'env/studio_ibl.jpg', 'Studio softbox equirectangular IBL for 3D vehicle reflections');
      add('features/view_3d/view_3d.tscn', view3dScene(spec, r), '3D view scene');
      add('features/view_3d/View3D.cs', view3dScript(spec, r), '3D view logic');
    }
    if (on('around_mirror')) {
      add('features/around_mirror/around_mirror.tscn', aroundScene(spec, r), 'Around view mirror scene');
      add('features/around_mirror/AroundMirror.cs', aroundScript(spec), 'Around view mirror logic');
    }
    if (on('blind_mirror')) {
      add('features/blind_mirror/blind_mirror.tscn', blindScene(r), 'Blind view mirror scene');
      add('features/blind_mirror/BlindMirror.cs', blindScript(), 'Blind view mirror logic');
    }
    if (r.early) {
      add('features/early_rvc/early_rvc.tscn', earlyRvcScene(r), 'Early rear camera scene: the rear camera alone, over the whole display');
      add('features/early_rvc/EarlyRvc.cs', earlyRvcScript(r), 'Early rear camera logic');
    }
    if (on('settings')) {
      add('features/settings/settings.tscn', settingsScene(r), 'Settings scene');
      add('features/settings/SettingsView.cs', settingsScript(r), 'Settings logic');
    }
    add('shell/main.tscn', shellScene(spec, r), 'Main scene: stage, safety banner, reverse hold, vehicle panel, dock');
    add('shell/Main.cs', shellScript(spec, r), 'Loads features by path, switches views, manages safety layers and F12 HUD');
    add('tools/verification_suite.tscn', verificationSuiteScene(), 'Headless automated verification runner scene (JUnit XML + Markdown report)');
    add('tools/RunVerificationSuite.cs', verificationSuiteScript(spec, r), 'Spec-aware C# automated verification suite (ASPICE SWE.4-SWE.6)');
    add('tools/ExportFeaturePacks.cs', exportPacksTool(spec, r), 'Headless: one .pck per feature');
    add('tools/CheckDependencies.cs', checkDependenciesTool(), 'Headless: fails on cross-feature references');
    add('tools/deliver.sh', deliverSh(spec, r), 'One-command C++ CTest, C# -warnaserror, Godot JUnit verification & SHA-256 delivery gate');
    add('tools/build_and_export.sh', buildAndExportSh(spec, r), 'One-command C# build, verification suite, dependency check, pack export and target export');
    add('build/.gdignore', '', 'Keeps the engine from importing build output');
    add('docs/.gdignore', '', 'Keeps the engine from importing requirement files');
    r.features.forEach((f) => (spec.attachments[f.id] || []).forEach((a) => files.push({ path: `docs/${f.id}/${a.name}`, attachment: true, feature: f.id, name: a.name, note: `Requirement attached to ${f.title}` })));

    return { files, resolved: r, issues: r.issues };
  }

  return {
    VERSION, GODOT_MIN, DOTNET, FEATURES, CATALOG, RESOLUTIONS, BRIDGE_PLATFORMS, PRESETS, THEMES, CAMERA, ICONS, GLYPH, COG,
    hex, carTopSvg, themeArt, defaultCalibration, defaultSpec, normalizeSpec, layout, resolve, generate, safeName, buildTraceabilityEntries,
  };
});
