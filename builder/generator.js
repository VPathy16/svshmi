/* Guided Builder generator: spec in, Godot 4 project files out.
 * Runs unchanged in the browser (window.GB) and in Node (module.exports). */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GB = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const VERSION = '4.0.0';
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
        { id: 'ultrasonic_distance', type: 'float', unit: 'm', array: true, count: 12, def: 2.55, doc: 'Distance to the nearest obstacle. Sensors 0 to 5 run left to right on the front bumper, 6 to 11 on the rear.', source: 'park assist ECU' },
        { id: 'cross_traffic_distance', type: 'float', unit: 'm', array: true, count: 4, def: 99, doc: 'Distance to the nearest crossing traffic on each side: 0 front, 1 rear, 2 left, 3 right. 99 means clear.', source: 'corner radars: rear and front cross traffic alert' },
      ],
    },
  ];

  const RESOLUTIONS = [[1920, 720], [1920, 1080], [2560, 1440], [1280, 480]];

  /* Palettes as 0..1 RGB, shared by the generated theme and the builder preview. */
  const THEMES = {
    night: {
      bg: [0.012, 0.016, 0.024], surface: [0.043, 0.052, 0.07], raised: [0.09, 0.105, 0.135], line: [0.16, 0.18, 0.22],
      text: [0.93, 0.943, 0.957], dim: [0.62, 0.66, 0.72], accent: [0.2, 0.58, 1], active: [0.07, 0.17, 0.42],
      edge: [1, 1, 1], edgeAlpha: 0.075, world: [0.043, 0.052, 0.07], shadow: 0, paint: [0.8, 0.83, 0.86],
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

  /* Pinhole camera model shared by the mock frames, the guidelines, the bowl projection and the preview. */
  const CAMERA = { aspect: 16 / 9, height: 0.9, pitch: 22, fov: 130, sideHeight: 1.0, sidePitch: 30, sideAhead: 0.2, outset: 0.06, sideOutset: 0.1 };

  const lineIcon = (body, size = 96, stroke = 1.7) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${body}</svg>\n`;
  const icon = (body) => lineIcon(body);
  const COG = (() => {
    const pts = [];
    for (let k = 0; k < 8; k++) {
      [[k * 45 - 10, 9.4], [k * 45 + 10, 9.4], [k * 45 + 13.5, 7.3], [k * 45 + 31.5, 7.3]].forEach(([deg, rad]) => {
        const t = deg * Math.PI / 180;
        pts.push((12 + rad * Math.sin(t)).toFixed(2) + ' ' + (12 - rad * Math.cos(t)).toFixed(2));
      });
    }
    return `<path d="M${pts.join('L')}Z"/><circle cx="12" cy="12" r="3.1"/>`;
  })();
  const GLYPH = {
    car_front: '<path d="M5.2 10.6l1.5-3.9a2 2 0 0 1 1.9-1.3h6.8a2 2 0 0 1 1.9 1.3l1.5 3.9"/><rect x="3.4" y="10.6" width="17.2" height="6.4" rx="2.2"/><path d="M6.6 17v1.7M17.4 17v1.7M6.8 13.8h2M15.2 13.8h2"/>',
    video: '<rect x="3" y="7" width="12" height="10" rx="2.6"/><path d="M15 10.6l5.2-3v8.8l-5.2-3z"/>',
    cube: '<path d="M12 3.2l7.6 4.3v9L12 20.8l-7.6-4.3v-9L12 3.2z"/><path d="M4.4 7.5L12 11.8l7.6-4.3M12 11.8v9"/>',
    mirror: '<path d="M8.4 6.4h7.2a4.4 4.4 0 0 1 4.4 4.4v2a4.8 4.8 0 0 1-4.8 4.8h-3a3.8 3.8 0 0 1-3.8-3.8V6.4z"/><path d="M8.4 10.4H4v3.4h4.4"/><path d="M12.6 10l2.6 2-2.6 2"/>',
    chevron: '<path d="M6 9.5l6 6 6-6"/>',
    tune: '<path d="M4 7h7.6M16.4 7H20M4 12h2.6M11.4 12H20M4 17h9.6M18.4 17H20"/><circle cx="14" cy="7" r="2.4"/><circle cx="9" cy="12" r="2.4"/><circle cx="16" cy="17" r="2.4"/>',
  };
  const ICONS = {
    view_2d: icon(GLYPH.car_front), view_3d: icon(GLYPH.cube), around_mirror: icon(GLYPH.video), blind_mirror: icon(GLYPH.mirror), settings: icon(COG),
    car_front: icon(GLYPH.car_front), video: icon(GLYPH.video), tune: icon(GLYPH.tune),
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
      project: { name: 'SurroundView_Demo', width: 1920, height: 720 },
      vehicle: { length: 4.6, width: 1.9, wheelbase: 2.9 },
      layout: {
        iconBar: 'left', appearance: 'night',
        features: { view_2d: true, view_3d: true, around_mirror: true, blind_mirror: true, settings: true },
      },
      view2d: { defaultCamera: 'front', viewWidth: 1280, viewHeight: 720, staticGuidelines: true, dynamicGuidelines: true, topViewGuidelines: true, quickSettings: true },
      view3d: { carpetWidth: 3.4, carpetLength: 5.6, bowlRadius: 3.6, bowlHeight: 2.6, yaw: -28, elevation: 34, guidelines: true },
      mirrors: { aroundPosition: 'top', aroundTrigger: 'reverse' },
      behavior: { openOnReverse: true, closeAboveSpeed: true, closeSpeed: 15, earlyRvc: true, earlyRvcFit: 'fill' },
      signals: {
        'vehicle.speed': true, 'vehicle.gear': true, 'vehicle.steering_angle': true, 'vehicle.turn_indicator': true,
        'camera.fault': true, 'camera.feed': true, 'camera.early_rvc': true, 'body.door_open': false, 'sensor.ultrasonic_distance': true, 'sensor.cross_traffic_distance': true,
      },
      packs: { view_2d: true, view_3d: true, around_mirror: true, blind_mirror: true, settings: false },
      attachments: { view_2d: [], view_3d: [], around_mirror: [], blind_mirror: [], settings: [] },
    };
  }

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
    const margin = u(16); const pos = spec.layout.iconBar; const vertical = pos === 'left' || pos === 'right';
    const scale = Math.min(1, (W - u(420)) / vw, H / vh);
    const sw = Math.round(vw * scale), sh = Math.round(vh * scale); const spare = H - sh;
    const thick = vertical ? u(116) : u(102);
    const banded = !vertical && spare >= thick + 2 * margin;
    const sy = banded ? (pos === 'bottom' ? 0 : spare) : Math.round(spare / 2);
    const dock = vertical ? { x: pos === 'left' ? margin : sw - margin - thick, y: sy + margin, w: thick, h: sh - 2 * margin }
      : banded ? { x: margin, y: (pos === 'bottom' ? sh : 0) + Math.round((spare - thick) / 2), w: sw - 2 * margin, h: thick }
        : { x: margin, y: pos === 'top' ? sy + margin : sy + sh - margin - thick, w: sw - 2 * margin, h: thick };
    // room the floating dock takes from the view; views keep their own buttons and labels inside it
    const safe = { left: 0, top: 0, right: 0, bottom: 0 };
    if (!banded) safe[pos] = thick + margin;
    return {
      view: { w: vw, h: vh }, stage: { x: 0, y: sy, w: sw, h: sh }, side: { x: sw, y: 0, w: W - sw, h: H },
      dock, safe, floating: !banded, vertical, scale, spare: banded ? 0 : spare, margin,
    };
  }

  /** Works out what the spec implies: enabled features, the signals they force on, and problems. */
  function resolve(spec) {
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
    const behavior = {
      openOnReverse: features.length > 0 && b.openOnReverse !== false, closeAboveSpeed: features.length > 0 && b.closeAboveSpeed !== false,
      closeSpeed: Math.max(1, Math.min(60, Number(b.closeSpeed) || 15)), fill: b.earlyRvcFit !== 'whole',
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

    const issues = [];
    if (!String(spec.project.name || '').trim()) issues.push({ level: 'error', text: 'Give the project a name.' });
    if (!features.length) issues.push({ level: 'error', text: 'Turn on at least one element button.' });
    if (features.length && !features.some((f) => f.kind === 'view')) issues.push({ level: 'warn', text: 'No main view is on, so the screen stays empty until a mirror opens.' });
    const half = Math.hypot(spec.view3d.carpetWidth, spec.view3d.carpetLength) / 2;
    if (on('view_3d') && half > spec.view3d.bowlRadius) issues.push({ level: 'warn', text: 'The carpet corners reach past the flat bowl floor. Raise the bowl radius or shrink the carpet.' });
    if (on('view_3d') && (spec.view3d.carpetWidth < spec.vehicle.width || spec.view3d.carpetLength < spec.vehicle.length)) issues.push({ level: 'warn', text: 'The carpet is smaller than the vehicle.' });

    const lay = layout(spec);
    if (features.length && lay.scale < 1) issues.push({ level: 'warn', text: `The camera view does not fit the display at ${lay.view.w} x ${lay.view.h}. It is shown at ${Math.round(lay.scale * 100)} %.` });
    else if (features.length && lay.spare > 0) issues.push({ level: 'warn', text: `The camera view leaves ${lay.spare} px of the display height unused. Raise its height to fill it.` });

    // at the top, the around view mirror keeps clear of the 2D view's selector row and quick settings
    const host = Math.max(1, lay.stage.w - lay.safe.left - lay.safe.right);
    const bandLeft = spec.mirrors.aroundPosition === 'top' && on('view_2d') ? Math.min(0.42, Math.max(0.25, Math.round(336 * (spec.project.height / 720) / host * 1000) / 1000)) : 0.25;

    return {
      layout: lay, aroundBand: { left: bandLeft, right: 0.75 },
      name: safeName(spec.project.name), assembly: assemblyName(spec.project.name), on, has, features, anyCamera, reasons, groups, flags, issues,
      behavior, early, quick: on('view_2d') && spec.view2d.quickSettings !== false, hasSettings: flags.length > 0 || anyCamera,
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

  /** One signal group as a C# data class. Property and signal names are the catalog ids in PascalCase. */
  function signalClass(group, r) {
    const sigs = group.signals; const prop = pascal(group.id);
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

    const decl = sigs.map((s) => s.array
      ? `    [Signal] public delegate void ${pascal(s.id)}ChangedEventHandler(${s.count ? 'int' : group.index.name} index, ${csType(s)} value);`
      : `    [Signal] public delegate void ${pascal(s.id)}ChangedEventHandler(${csType(s)} value);`);

    const fields = sigs.map((s) => s.array
      ? `    private readonly ${csType(s)}[] _${camel(s.id)} = new ${csType(s)}[${csCount(group, s)}];`
      : `    private ${csType(s)} _${camel(s.id)} = ${csDefault(s)};`);
    const fills = sigs.filter((s) => s.array && ((s.type === 'float' && Number(s.def) !== 0) || (s.type === 'bool' && s.def)));
    const ctor = fills.length ? block(
      '',
      `    public ${group.cls}()`,
      '    {',
      fills.map((s) => `        System.Array.Fill(_${camel(s.id)}, ${csDefault(s)});`),
      '    }',
    ) : false;

    const docs = (s) => block(
      `    /// <summary>${xml(s.doc)}${s.unit ? ' Unit: ' + s.unit + '.' : ''}</summary>`,
      `    /// <remarks>Source: ${xml(s.source)}.</remarks>`,
    );
    const scalars = sigs.filter((s) => !s.array).map((s) => {
      const f = '_' + camel(s.id); const name = pascal(s.id);
      const same = s.type === 'float' ? `Mathf.IsEqualApprox(${f}, value)` : `${f} == value`;
      const hint = s.type === 'float' ? `[Export(PropertyHint.Range, "${s.min},${s.max},${s.step},suffix:${s.unit === 'deg' ? '\u00B0' : s.unit}")]` : '[Export]';
      return block(
        '',
        docs(s),
        `    ${hint}`,
        `    public ${csType(s)} ${name}`,
        '    {',
        `        get => ${f};`,
        '        set',
        '        {',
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
      return block(
        '',
        docs(s),
        `    public ${csType(s)} Get${name}(${it} index) => ${f}[${at}];`,
        '',
        `    public void Set${name}(${it} index, ${csType(s)} value)`,
        '    {',
        `        if (${same}) return;`,
        `        ${f}[${at}] = value;`,
        `        EmitSignal(SignalName.${name}Changed, ${at}, value);`,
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
      `/// Generated by Guided Builder from ${r.name}.spec.json.`,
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
      scalars,
      arrays,
      '}',
    ));
  }

  /** Enum values and array sizes of the C# classes, mirrored for the GDScript features. */
  function signalEnums(r) {
    const lines = [];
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
    return cs(block(
      'using Godot;',
      '',
      '/// <summary>',
      '/// Autoload "SignalHub": the one place every feature reads vehicle data from.',
      '/// </summary>',
      '/// <remarks>',
      '/// Each property is a typed data class from this folder. Features never talk to',
      '/// each other; they read and listen here. Sources write here.',
      `/// C#: SignalHub.Instance.${pascal(r.groups[0] ? r.groups[0].id : 'vehicle')}. GDScript: SignalHub.${pascal(r.groups[0] ? r.groups[0].id : 'vehicle')}.`,
      '/// </remarks>',
      'public partial class SignalHub : Node',
      '{',
      '    /// <summary>The autoload itself, for C# callers.</summary>',
      '    public static SignalHub Instance { get; private set; }',
      '',
      r.groups.map((g) => `    public ${g.cls} ${pascal(g.id)} { get; private set; } = new();`),
      '',
      '    public override void _EnterTree()',
      '    {',
      '        Instance = this;',
      '    }',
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

  /** Autoload that holds what the HMI decides for itself: the panel state, the settings, open or closed. */
  function viewState(spec, r) {
    const b = r.behavior; const rule = b.openOnReverse || b.closeAboveSpeed;
    return gd(block(
      'extends Node',
      '## Autoload "ViewState": what the HMI decides for itself. What the vehicle',
      '## reports lives on SignalHub, in C#.',
      '##',
      '## Holds the state of the shared vehicle panel, the settings, and whether the',
      '## surround view is open. A platform bridge listens to open_changed to show and',
      '## hide the window, and calls open_view() from a hard key.',
      '',
      '## The surround view opened or closed.',
      'signal open_changed(value: bool)',
      '## Asks the shell to bring a view to the front, by feature id.',
      'signal view_requested(id: StringName)',
      '',
      b.closeAboveSpeed && '## Above this speed the view closes, and cannot be opened by hand.',
      b.closeAboveSpeed && `const CLOSE_SPEED_KMH := ${num(b.closeSpeed)}`,
      b.closeAboveSpeed && '',
      '## What the shared vehicle panel offers and what was picked on it.',
      'var panel := PanelState.new()',
      r.hasSettings && 'var settings: ViewSettings = ViewSettings.load_or_default()',
      '',
      b.openOnReverse ? '## True while the surround view is on the display. It starts closed and opens in reverse gear.'
        : '## True while the surround view is on the display.',
      `var open := ${b.openOnReverse ? 'false' : 'true'}:`,
      '    set(value):',
      '        if open == value:',
      '            return',
      '        open = value',
      '        open_changed.emit(value)',
      rule && block(
        '',
        '',
        'func _ready() -> void:',
        (b.openOnReverse || b.closeAboveSpeed) && '    SignalHub.Vehicle.GearChanged.connect(_on_gear_changed)',
        b.closeAboveSpeed && '    SignalHub.Vehicle.SpeedChanged.connect(_on_speed_changed)',
      ),
      '',
      '',
      '## False while the vehicle is too fast for the view to be opened by hand.',
      'func can_open() -> bool:',
      b.closeAboveSpeed ? '    return _reversing() or SignalHub.Vehicle.Speed <= CLOSE_SPEED_KMH' : '    return true',
      '',
      '',
      '## Opens the view, from a hard key or the standby button. Returns false when it is refused.',
      'func open_view() -> bool:',
      '    if not can_open():',
      '        return false',
      '    open = true',
      '    return true',
      '',
      '',
      'func close_view() -> void:',
      '    open = false',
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
          '        open = true',
          r.on('view_2d') && '        panel.camera = SignalEnums.Cam.REAR',
          r.on('view_2d') && '        view_requested.emit(&"view_2d")',
        ),
        b.closeAboveSpeed && block(
          b.openOnReverse ? '    elif SignalHub.Vehicle.Speed > CLOSE_SPEED_KMH:' : '    if value != SignalEnums.Gear.REVERSE and SignalHub.Vehicle.Speed > CLOSE_SPEED_KMH:',
          '        open = false',
        ),
      ),
      b.closeAboveSpeed && block(
        '',
        '',
        '## Driving off closes the view. It stays open in reverse.',
        'func _on_speed_changed(value: float) -> void:',
        '    if value > CLOSE_SPEED_KMH and not _reversing():',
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
## Zero-copy camera frames on Android.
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


## OpenGL texture id for plugins that render through a SurfaceTexture instead.
func get_texture_id(cam: SignalEnums.Cam) -> int:
    if cam >= _textures.size():
        return 0
    return _textures[cam].call(&"get_external_texture_id")
`);
  }

  /* ------------------------------------------------------------------ common */

  function cameraView() {
    return gd(`
class_name CameraView
extends Control
## Draws one camera feed from SignalHub.Camera, filling the control, with a
## fault state, at the brightness chosen in the settings.
##
## The feed is whatever Texture2D the source put on the hub: a rendered frame
## from the mock player on a desk, an ExternalTexture on Android. Put the view
## inside a rounded panel with clip_children to round its corners.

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
        _draw_message("%s camera unavailable" % NAMES[cam], Color(1.0, 0.66, 0.64))
    elif texture == null:
        _draw_message("No signal", Color(0.66, 0.7, 0.75))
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


func _draw_message(text: String, color: Color) -> void:
    var font := get_theme_default_font()
    var font_size := mini(get_theme_default_font_size(), int(size.y * 0.16))
    var text_size := font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size)
    if text_size.x > size.x * 0.92:
        return
    var origin := (size - text_size) * 0.5 + Vector2(0.0, font.get_ascent(font_size))
    draw_string(font, origin, text, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size, color)
`);
  }

  function guidelineOverlay(spec, r) {
    const stat = spec.view2d.staticGuidelines; const dyn = spec.view2d.dynamicGuidelines;
    return gd(block(
      'class_name GuidelineOverlay',
      'extends Control',
      '## Parking guidelines drawn over a camera view.',
      '##',
      '## Ground points are projected through a pinhole camera model. The defaults',
      '## match the mock frames; replace them with the calibration of the real camera.',
      '',
      '@export_group("Vehicle")',
      `@export var track_width_m := ${num(spec.vehicle.width)}`,
      `@export var wheelbase_m := ${num(spec.vehicle.wheelbase)}`,
      '@export var steering_ratio := 15.0',
      '@export_group("Camera")',
      `@export var camera_height_m := ${num(CAMERA.height)}`,
      `@export var camera_pitch_deg := ${num(CAMERA.pitch)}`,
      `@export var horizontal_fov_deg := ${num(CAMERA.fov)}`,
      '@export_group("Range")',
      '@export var near_m := 0.5',
      '@export var far_m := 3.0',
      '## Writes the distance beside each cross bar.',
      '@export var show_distance_labels := false',
      '',
      'const RED := Color(1.0, 0.33, 0.33)',
      'const AMBER := Color(1.0, 0.78, 0.28)',
      'const GREEN := Color(0.3, 0.86, 0.56)',
      `const PATH := ${col(THEMES.night.accent)}`,
      '',
      '',
      'func _ready() -> void:',
      '    mouse_filter = Control.MOUSE_FILTER_IGNORE',
      '    resized.connect(queue_redraw)',
      '    ViewState.settings.changed.connect(queue_redraw)',
      dyn && '    SignalHub.Vehicle.SteeringAngleChanged.connect(_on_steering_changed)',
      dyn && block(
        '',
        '',
        'func _on_steering_changed(_value: float) -> void:',
        '    queue_redraw()',
      ),
      '',
      '',
      '## Ground point in metres (x to the right, y ahead of the camera) to view pixels.',
      '## The image is scaled to cover the view, so the focal length follows the larger axis.',
      'func project(ground: Vector2) -> Vector2:',
      '    var pitch := deg_to_rad(camera_pitch_deg)',
      `    var cover := maxf(size.x, size.y * ${num(CAMERA.aspect, 4)})`,
      '    var focal := cover * 0.5 / tan(deg_to_rad(horizontal_fov_deg) * 0.5)',
      '    var depth := ground.y * cos(pitch) + camera_height_m * sin(pitch)',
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
        '            draw_string_outline(font, right + Vector2(width * 2.0, font_size * 0.35), label, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size, 4, Color(0.0, 0.0, 0.0, 0.5))',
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
      '## Top-view artwork of the car, nose up.',
      '@export var car_texture: Texture2D',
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
      fault ? '    if active_camera >= 0 and not SignalHub.Camera.GetFault(active_camera):' : '    if active_camera >= 0:',
      '        _draw_field_of_view(half)',
      arcs && '    _draw_arcs(half)',
      path && block(
        '    if path != Path.NONE and ViewState.settings.top_view_guidelines:',
        '        _draw_path(half)',
      ),
      '    if car_texture != null:',
      '        draw_texture_rect(car_texture, Rect2(to_px(-half * 1.06), half * 2.12 * unit), false)',
      doors && '    _draw_doors(half)',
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
    const e = [S.script('res://common/car/vehicle_panel.gd'), S.script('res://common/car/car_top_view.gd'), S.tex('res://common/car/car_top.svg'), S.tex('res://common/icons/video.svg')];
    const size = px(r, 44);
    const button = (index) => ({ name: 'Angle' + index, type: 'Button', parent: 'Body', props: ['unique_name_in_owner = true', 'visible = false', `custom_minimum_size = Vector2(${size}, ${size})`, 'layout_mode = 0', `offset_right = ${size}.0`, `offset_bottom = ${size}.0`, 'theme_type_variation = &"PanelIcon"', 'toggle_mode = true', `icon = ${ext(e, 'res://common/icons/video.svg')}`, 'icon_alignment = 1'] });
    return tscn(e, [], [
      { name: 'VehiclePanel', type: 'PanelContainer', props: ['theme_type_variation = &"Card"', `script = ${ext(e, e[0].path)}`] },
      { name: 'Body', type: 'Control', parent: '.', props: ['layout_mode = 2'] },
      { name: 'TopView', type: 'Control', parent: 'Body', props: ['unique_name_in_owner = true', 'clip_contents = true', 'layout_mode = 1', ...FULL, 'mouse_filter = 2', `script = ${ext(e, e[1].path)}`, `car_texture = ${ext(e, e[2].path)}`] },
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
// Projects the four camera feeds onto the bowl.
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
## One pinhole camera per entry, in car space: metres, Y up, -Z towards the
## front, origin on the ground under the middle of the car. The mock frames
## were rendered with exactly these numbers. Replace them with the mounting
## and lens calibration of the real cameras.

## Horizontal field of view of every camera, in degrees.
const FOV_DEG := ${num(CAMERA.fov)}
const BUMPER_HEIGHT_M := ${num(CAMERA.height)}
const BUMPER_PITCH_DEG := ${num(CAMERA.pitch)}
const MIRROR_HEIGHT_M := ${num(CAMERA.sideHeight)}
const MIRROR_PITCH_DEG := ${num(CAMERA.sidePitch)}


## Pose of one camera (SignalEnums.Cam order). The camera looks along -Z of the returned transform.
static func mount(cam: int, car_length_m: float, car_width_m: float) -> Transform3D:
    var half_length := car_length_m * 0.5
    var half_width := car_width_m * 0.5
    match cam:
        SignalEnums.Cam.FRONT:
            return _pose(Vector3(0.0, BUMPER_HEIGHT_M, -half_length - ${num(CAMERA.outset)}), 0.0, BUMPER_PITCH_DEG)
        SignalEnums.Cam.REAR:
            return _pose(Vector3(0.0, BUMPER_HEIGHT_M, half_length + ${num(CAMERA.outset)}), 180.0, BUMPER_PITCH_DEG)
        SignalEnums.Cam.LEFT:
            return _pose(Vector3(-half_width - ${num(CAMERA.sideOutset)}, MIRROR_HEIGHT_M, -${num(CAMERA.sideAhead)}), 90.0, MIRROR_PITCH_DEG)
        _:
            return _pose(Vector3(half_width + ${num(CAMERA.sideOutset)}, MIRROR_HEIGHT_M, -${num(CAMERA.sideAhead)}), -90.0, MIRROR_PITCH_DEG)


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
    const gear = h('vehicle.gear'); const sonic = h('sensor.ultrasonic_distance'); const quick = r.quick;
    const guideFlags = [spec.view2d.staticGuidelines && 'static_guidelines', spec.view2d.dynamicGuidelines && 'dynamic_guidelines'].filter(Boolean);
    const w = Math.round(Number(spec.view2d.viewWidth) || 1280), hgt = Math.round(Number(spec.view2d.viewHeight) || 720);
    return gd(block(
      'extends Control',
      `## 2D view: the selected camera in a view of exactly ${w} x ${hgt} pixels. Pick a camera with the`,
      '## camera buttons around the car on the shared vehicle panel, or from the',
      '## selector on the view.' + (guides ? ' The front and rear cameras carry guidelines; the' : ''),
      guides && '## side cameras do not.',
      sonic && '## A pill on the view gives the nearest obstacle while one is in range.',
      quick && ('## The tune button beside the selector opens the quick settings: ' + (guides ? 'guidelines on' : 'the brightness')),
      quick && (guides ? '## or off, and the brightness of the camera image.' : '## of the camera image.'),
      '',
      'const TITLES := ["Front Camera", "Rear Camera", "Left Camera", "Right Camera"]',
      '',
      `@export var default_camera: SignalEnums.Cam = SignalEnums.Cam.${spec.view2d.defaultCamera.toUpperCase()}`,
      '## Pixel size of the camera view. The shell gives the view exactly this size; run alone, it keeps the shape.',
      `@export var view_size := Vector2i(${w}, ${hgt})`,
      '',
      '@onready var _frame: AspectRatioContainer = %Frame',
      '@onready var _safe: MarginContainer = %Safe',
      '@onready var _camera_view: CameraView = %CameraView',
      '@onready var _selector: OptionButton = %Selector',
      quick && '@onready var _tune: Button = %Tune',
      quick && '@onready var _quick_panel: Control = %QuickPanel',
      (quick && guides) && '@onready var _quick_guidelines: CheckButton = %QuickGuidelines',
      quick && '@onready var _quick_brightness: HSlider = %QuickBrightness',
      guides && '@onready var _guidelines: GuidelineOverlay = %Guidelines',
      sonic && '@onready var _nearest_pill: Control = %NearestPill',
      sonic && '@onready var _nearest: Label = %Nearest',
      '',
      '',
      'func _ready() -> void:',
      '    _frame.ratio = float(view_size.x) / view_size.y',
      '    for cam in TITLES.size():',
      '        _selector.add_item(TITLES[cam], cam)',
      '    _selector.item_selected.connect(_on_selector_item_selected)',
      '    ViewState.panel.camera_changed.connect(_on_panel_camera_changed)',
      '    visibility_changed.connect(_claim_panel)',
      gear ? '    select_camera(SignalEnums.Cam.REAR if SignalHub.Vehicle.Gear == SignalEnums.Gear.REVERSE else default_camera)' : '    select_camera(default_camera)',
      '    _claim_panel()',
      quick && block(
        '    _tune.toggled.connect(_on_tune_toggled)',
        guides && '    _quick_guidelines.toggled.connect(_on_quick_guidelines_toggled)',
        '    _quick_brightness.min_value = ViewSettings.BRIGHTNESS_MIN',
        '    _quick_brightness.max_value = ViewSettings.BRIGHTNESS_MAX',
        '    _quick_brightness.value_changed.connect(_on_quick_brightness_changed)',
        '    _quick_brightness.drag_ended.connect(_on_quick_brightness_drag_ended)',
        '    ViewState.settings.changed.connect(_refresh_quick_settings)',
        '    _refresh_quick_settings()',
      ),
      gear && '    SignalHub.Vehicle.GearChanged.connect(_on_gear_changed)',
      sonic && '    SignalHub.Sensor.UltrasonicDistanceChanged.connect(_on_distance_changed)',
      sonic && '    _refresh_nearest()',
      '',
      '',
      '## Shows this camera in the view and marks it on the vehicle panel.',
      'func select_camera(cam: SignalEnums.Cam) -> void:',
      '    _camera_view.cam = cam',
      '    _selector.select(_selector.get_item_index(cam))',
      guides && '    _guidelines.visible = cam == SignalEnums.Cam.FRONT or cam == SignalEnums.Cam.REAR',
      '    ViewState.panel.camera = cam',
      '',
      '',
      '## Asks the shared vehicle panel for the four camera buttons while this view is in front.',
      quick && '## Closes the quick settings when the view leaves the front.',
      'func _claim_panel() -> void:',
      '    if is_visible_in_tree():',
      '        ViewState.panel.buttons = PanelState.Buttons.CAMERAS',
      quick && '    else:',
      quick && '        _tune.button_pressed = false',
      SAFE_FN,
      '',
      '',
      'func _on_panel_camera_changed(value: int) -> void:',
      '    if value != _camera_view.cam:',
      '        select_camera(value as SignalEnums.Cam)',
      '',
      '',
      'func _on_selector_item_selected(index: int) -> void:',
      '    select_camera(_selector.get_item_id(index) as SignalEnums.Cam)',
      quick && block(
        '',
        '',
        '## The tune button opens the quick settings over the camera image.',
        'func _on_tune_toggled(pressed: bool) -> void:',
        '    _quick_panel.visible = pressed',
        '',
        '',
        '## Shows what the settings hold, also after they were changed elsewhere.',
        'func _refresh_quick_settings() -> void:',
        '    var settings: ViewSettings = ViewState.settings',
        '    _quick_brightness.set_value_no_signal(settings.camera_brightness)',
        guides && `    _quick_guidelines.set_pressed_no_signal(${guideFlags.map((f) => 'settings.' + f).join(' or ')})`,
        guides && block(
          '',
          '',
          '## One switch for the guidelines of this view.',
          'func _on_quick_guidelines_toggled(pressed: bool) -> void:',
          guideFlags.map((f) => `    ViewState.settings.${f} = pressed`),
          '    ViewState.settings.save()',
        ),
        '',
        '',
        'func _on_quick_brightness_changed(value: float) -> void:',
        '    ViewState.settings.camera_brightness = value',
        '',
        '',
        'func _on_quick_brightness_drag_ended(_value_changed: bool) -> void:',
        '    ViewState.settings.save()',
      ),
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
      S.tex('res://common/icons/video.svg'),
      r.quick && S.tex('res://common/icons/tune.svg'),
    ].filter(Boolean);
    const quick = r.quick; const tools = 'Frame/FeedArea/Safe/Chrome/Tools'; const rows = 'Frame/FeedArea/Safe/Chrome/QuickPanel/Rows'; const drop = px(r, 16) + px(r, 64);
    const g = px(r, 16); const area = 'Frame/FeedArea'; const feed = area + '/FeedCard'; const chrome = area + '/Safe/Chrome'; const glyph = px(r, 26);
    return tscn(e, [], [
      { name: 'View2D', type: 'Control', props: ['layout_mode = 3', ...FULL, `script = ${ext(e, 'res://features/view_2d/view_2d.gd')}`] },
      { name: 'Frame', type: 'AspectRatioContainer', parent: '.', props: ['unique_name_in_owner = true', 'layout_mode = 1', ...FULL, `ratio = ${num(r.viewAspect, 4)}`] },
      { name: 'FeedArea', type: 'Control', parent: 'Frame', props: ['layout_mode = 2'] },
      { name: 'FeedCard', type: 'Panel', parent: area, props: ['clip_children = 2', 'layout_mode = 1', ...FULL, 'mouse_filter = 2', 'theme_type_variation = &"Mask"'] },
      { name: 'CameraView', type: 'Control', parent: feed, props: ['unique_name_in_owner = true', 'layout_mode = 1', ...FULL, 'mouse_filter = 2', `script = ${ext(e, CAMERA_VIEW)}`] },
      guides && { name: 'Guidelines', type: 'Control', parent: feed, props: ['unique_name_in_owner = true', 'layout_mode = 1', ...FULL, 'mouse_filter = 2', `script = ${ext(e, 'res://common/guidelines/guideline_overlay.gd')}`] },
      { name: 'Edge', type: 'Panel', parent: area, props: ['layout_mode = 1', ...FULL, 'mouse_filter = 2', 'theme_type_variation = &"Edge"'] },
      ...safeArea(area),
      { name: 'Tools', type: 'HBoxContainer', parent: chrome, props: ['layout_mode = 1', 'anchors_preset = 0', `offset_left = ${g}.0`, `offset_top = ${g}.0`, `offset_right = ${g}.0`, `offset_bottom = ${g}.0`, `theme_override_constants/separation = ${px(r, 10)}`] },
      { name: 'Selector', type: 'OptionButton', parent: tools, props: ['unique_name_in_owner = true', 'layout_mode = 2', 'tooltip_text = "Choose a camera"', 'theme_type_variation = &"CameraSelect"'] },
      { name: 'Glyph', type: 'TextureRect', parent: tools + '/Selector', props: ['layout_mode = 1', 'anchors_preset = 4', 'anchor_top = 0.5', 'anchor_bottom = 0.5', `offset_left = ${px(r, 18)}.0`, `offset_top = ${-glyph / 2}`, `offset_right = ${px(r, 18) + glyph}.0`, `offset_bottom = ${glyph / 2}`, 'grow_vertical = 2', 'mouse_filter = 2', `texture = ${ext(e, 'res://common/icons/video.svg')}`, 'expand_mode = 1'] },
      quick && { name: 'Tune', type: 'Button', parent: tools, props: ['unique_name_in_owner = true', 'layout_mode = 2', 'tooltip_text = "Guidelines and brightness"', 'theme_type_variation = &"GlassIcon"', 'toggle_mode = true', `icon = ${ext(e, 'res://common/icons/tune.svg')}`, 'icon_alignment = 1'] },
      // the quick settings drop down below the selector row
      quick && { name: 'QuickPanel', type: 'PanelContainer', parent: chrome, props: ['unique_name_in_owner = true', 'visible = false', `custom_minimum_size = Vector2(${px(r, 303)}, 0)`, 'layout_mode = 1', 'anchors_preset = 0', `offset_left = ${g}.0`, `offset_top = ${drop}.0`, `offset_right = ${g}.0`, `offset_bottom = ${drop}.0`, 'theme_type_variation = &"GlassCard"'] },
      quick && { name: 'Rows', type: 'VBoxContainer', parent: chrome + '/QuickPanel', props: ['layout_mode = 2', `theme_override_constants/separation = ${px(r, 8)}`] },
      (quick && guides) && { name: 'QuickGuidelines', type: 'CheckButton', parent: rows, props: ['unique_name_in_owner = true', 'layout_mode = 2', 'theme_type_variation = &"GlassSwitch"', 'text = "Guidelines"'] },
      quick && { name: 'BrightnessRow', type: 'HBoxContainer', parent: rows, props: ['layout_mode = 2', `theme_override_constants/separation = ${px(r, 14)}`] },
      quick && { name: 'Label', type: 'Label', parent: rows + '/BrightnessRow', props: ['layout_mode = 2', 'theme_type_variation = &"PillLabel"', 'text = "Brightness"'] },
      quick && { name: 'QuickBrightness', type: 'HSlider', parent: rows + '/BrightnessRow', props: ['unique_name_in_owner = true', `custom_minimum_size = Vector2(${px(r, 110)}, ${px(r, 40)})`, 'layout_mode = 2', 'size_flags_horizontal = 3', 'size_flags_vertical = 4', 'tooltip_text = "Camera brightness"', 'theme_type_variation = &"GlassSlider"', 'min_value = 0.6', 'max_value = 1.4', 'step = 0.05', 'value = 1.0'] },
      ...(sonic ? pill(r, chrome, 'NearestPill', 'Obstacle 0.3 m', 'tr', ['unique_name_in_owner = true']).map((n, i) => (i === 0 ? { ...n, props: ['unique_name_in_owner = true', ...n.props] } : { ...n, name: 'Nearest' })) : []),
    ].filter(Boolean));
  }

  /* 3D view */

  function view3dScript(spec, r) {
    const v = spec.view3d; const guides = v.guidelines; const p = r.palette; const gear = r.has('vehicle.gear');
    return gd(block(
      'extends Control',
      '## 3D view: the car on its carpet inside a bowl that the four camera feeds',
      '## are projected onto. Drag to orbit, or tap one of the eight view angles on',
      '## the shared vehicle panel to swing there from wherever the view was left.',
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
      `@export var distance_m := ${num(v.bowlRadius * 3.4)}`,
      '@export_group("Car")',
      `@export var car_length_m := ${num(spec.vehicle.length)}`,
      `@export var car_width_m := ${num(spec.vehicle.width)}`,
      `@export var paint := ${col(p.paint).replace(', 1)', ')')}`,
      guides && block(
        '@export_group("Guideline")',
        `@export var wheelbase_m := ${num(spec.vehicle.wheelbase)}`,
        '@export var steering_ratio := 15.0',
        `@export var guideline_length_m := ${num(Math.max(0.5, Math.min(2.5, v.bowlRadius - spec.vehicle.length / 2 - 0.2)))}`,
        `@export var guideline_color := ${col(THEMES.night.accent)}`,
      ),
      '',
      '@onready var _pivot: Node3D = %Pivot',
      '@onready var _camera: Camera3D = %Camera',
      '@onready var _bowl: MeshInstance3D = %Bowl',
      '@onready var _car_body: MeshInstance3D = %Body',
      '@onready var _safe: MarginContainer = %Safe',
      guides && '@onready var _guideline: MeshInstance3D = %Guidelines3D',
      '',
      'var _material := ShaderMaterial.new()',
      'var _snap: Tween',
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
      '    _car_body.mesh = CarMeshBuilder.build(car_length_m, car_width_m, paint)',
      '    _apply_cameras()',
      '    SignalHub.Camera.FeedChanged.connect(_on_camera_changed)',
      '    SignalHub.Camera.FaultChanged.connect(_on_camera_changed)',
      guides && block(
        '    _guide_material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED',
        '    _guide_material.cull_mode = BaseMaterial3D.CULL_DISABLED',
        '    _guide_material.albedo_color = guideline_color',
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
      'func _gui_input(event: InputEvent) -> void:',
      '    var motion := event as InputEventMouseMotion',
      '    if motion != null and (motion.button_mask & MOUSE_BUTTON_MASK_LEFT) != 0:',
      '        if _snap != null:',
      '            _snap.kill()',
      '        yaw_deg = wrapf(yaw_deg - motion.relative.x * 0.3, -180.0, 180.0)',
      '        elevation_deg = clampf(elevation_deg + motion.relative.y * 0.2, 12.0, 85.0)',
      '        ViewState.panel.angle = -1',
      '        _apply_orbit()',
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
      '    _apply_cameras()',
      '',
      '',
      '## Hands the projection every camera pose, lens and frame. A camera with a',
      '## fault is switched off there, which blanks its quarter of the bowl.',
      'func _apply_cameras() -> void:',
      '    var origins := PackedVector3Array()',
      '    var rights := PackedVector3Array()',
      '    var ups := PackedVector3Array()',
      '    var forwards := PackedVector3Array()',
      '    var lenses := PackedVector2Array()',
      '    var live := PackedFloat32Array()',
      '    var tan_x := tan(deg_to_rad(CameraRig.FOV_DEG * 0.5))',
      '    for cam in SignalEnums.CAM_COUNT:',
      '        var mount := CameraRig.mount(cam, car_length_m, car_width_m)',
      '        var feed: Texture2D = SignalHub.Camera.GetFeed(cam)',
      `        var aspect := ${num(CAMERA.aspect, 4)}`,
      '        if feed != null and feed.get_height() > 0:',
      '            aspect = float(feed.get_width()) / feed.get_height()',
      '        origins.append(mount.origin)',
      '        rights.append(mount.basis.x)',
      '        ups.append(mount.basis.y)',
      '        forwards.append(-mount.basis.z)',
      '        lenses.append(Vector2(tan_x, tan_x / aspect))',
      '        live.append(0.0 if feed == null or SignalHub.Camera.GetFault(cam) else 1.0)',
      '        _material.set_shader_parameter(FEEDS[cam], feed)',
      '    _material.set_shader_parameter(&"cam_origin", origins)',
      '    _material.set_shader_parameter(&"cam_right", rights)',
      '    _material.set_shader_parameter(&"cam_up", ups)',
      '    _material.set_shader_parameter(&"cam_forward", forwards)',
      '    _material.set_shader_parameter(&"cam_lens", lenses)',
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
        '    _build_guideline()',
        '',
        '',
        '## The predicted path of both vehicle edges on the bowl floor: ahead of the',
        '## car, or behind it in reverse. Rebuilt whenever the steering angle' + (gear ? ' or the' : ''),
        gear ? '## gear changes.' : '## changes.',
        'func _build_guideline() -> void:',
        '    var wheel_angle := deg_to_rad(SignalHub.Vehicle.SteeringAngle / steering_ratio)',
        gear ? '    var direction := 1.0 if SignalHub.Vehicle.Gear == SignalEnums.Gear.REVERSE else -1.0' : '    var direction := -1.0',
        '    var half := car_width_m * 0.5',
        '    var bumper := car_length_m * 0.5',
        '    var ends: Array[Vector3] = []',
        '    _guide_mesh.clear_surfaces()',
        '    _guide_mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLES, _guide_material)',
        '    for side: float in [-1.0, 1.0]:',
        '        var previous := Vector3(side * half, 0.03, direction * bumper)',
        '        for step in range(1, 17):',
        '            var point := _path_point(wheel_angle, side * half, guideline_length_m * step / 16.0)',
        '            var next := Vector3(point.x, 0.03, direction * (bumper + point.y))',
        '            _add_strip(previous, next, 0.07)',
        '            previous = next',
        '        ends.append(previous)',
        '    _add_strip(ends[0], ends[1], 0.05)',
        '    _guide_mesh.surface_end()',
        '',
        '',
        '## Where a point beside the car is after travelling this far on the current steering angle.',
        'func _path_point(wheel_angle: float, offset: float, travelled: float) -> Vector2:',
        '    if absf(wheel_angle) < 0.004:',
        '        return Vector2(offset, travelled)',
        '    var radius := wheelbase_m / tan(wheel_angle)',
        '    var swept := travelled / radius',
        '    return Vector2(-radius + (radius + offset) * cos(swept), (radius + offset) * sin(swept))',
        '',
        '',
        'func _add_strip(from: Vector3, to: Vector3, width: float) -> void:',
        '    var across := (to - from).cross(Vector3.UP).normalized() * width * 0.5',
        '    var corners: Array[Vector3] = [from - across, from + across, to + across, to - across]',
        '    for index: int in [0, 1, 2, 0, 2, 3]:',
        '        _guide_mesh.surface_add_vertex(corners[index])',
      ),
    ));
  }

  function view3dScene(spec, r) {
    const v = spec.view3d; const car = spec.vehicle; const guides = v.guidelines; const p = r.palette;
    const e = [S.script('res://features/view_3d/view_3d.gd')];
    const sub = [
      { type: 'Environment', id: 'Environment_world', props: ['background_mode = 1', `background_color = ${col(p.world)}`, 'ambient_light_source = 2', 'ambient_light_color = Color(1, 1, 1, 1)', 'ambient_light_energy = 0.7'] },
      { type: 'StandardMaterial3D', id: 'Material_paint', props: ['vertex_color_use_as_albedo = true', 'metallic = 0.5', 'roughness = 0.34'] },
      { type: 'StandardMaterial3D', id: 'Material_tyre', props: ['albedo_color = Color(0.05, 0.05, 0.06, 1)', 'roughness = 0.9'] },
      { type: 'StandardMaterial3D', id: 'Material_carpet', props: ['transparency = 1', 'shading_mode = 0', `albedo_color = ${col([0.5, 0.5, 0.5].map((_, i) => p.surface[i] * 0.7 + p.accent[i] * 0.3), 0.9)}`] },
      { type: 'CylinderMesh', id: 'Mesh_wheel', props: ['material = SubResource("Material_tyre")', 'top_radius = 0.34', 'bottom_radius = 0.34', 'height = 0.24', 'radial_segments = 24'] },
      { type: 'PlaneMesh', id: 'Mesh_carpet', props: ['material = SubResource("Material_carpet")', `size = Vector2(${num(v.carpetWidth)}, ${num(v.carpetLength)})`] },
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
      { name: 'Sun', type: 'DirectionalLight3D', parent: world, props: [`transform = ${xform(-58, 35, 0, 0, 6, 0)}`, 'light_energy = 1.05'] },
      { name: 'Bowl', type: 'MeshInstance3D', parent: world, props: ['unique_name_in_owner = true'] },
      { name: 'Carpet', type: 'MeshInstance3D', parent: world, props: [`transform = ${xform(0, 0, 0, 0, 0.015, 0)}`, 'mesh = SubResource("Mesh_carpet")'] },
      guides && { name: 'Guidelines3D', type: 'MeshInstance3D', parent: world, props: ['unique_name_in_owner = true'] },
      { name: 'Car', type: 'Node3D', parent: world },
      { name: 'Body', type: 'MeshInstance3D', parent: world + '/Car', props: ['unique_name_in_owner = true', 'material_override = SubResource("Material_paint")'] },
      wheel('WheelFrontLeft', -wx, -wz), wheel('WheelFrontRight', wx, -wz), wheel('WheelRearLeft', -wx, wz), wheel('WheelRearRight', wx, wz),
      { name: 'Pivot', type: 'Node3D', parent: world, props: ['unique_name_in_owner = true', `transform = ${xform(0, 0, 0, 0, 0.6, 0)}`] },
      { name: 'Camera', type: 'Camera3D', parent: world + '/Pivot', props: ['unique_name_in_owner = true', `transform = ${xform(0, 0, 0, 0, 0, v.bowlRadius * 3.4)}`, 'current = true', 'fov = 42.0'] },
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

  function shellScript(spec, r) {
    const dict = (list) => list.length ? block('{', list.map((f) => `    &"${f.id}": "res://features/${f.id}/${f.id}.tscn",`), '}') : '{}';
    const speed = r.has('vehicle.speed'); const gear = r.has('vehicle.gear'); const b = r.behavior;
    return gd(block(
      'extends Control',
      '## Shell: the view area, the vehicle panel beside it, which every view shares,',
      '## the status bar above that panel, and the dock.',
      '##',
      '## ViewState says whether the surround view is open. Closed, only the standby',
      '## screen shows.' + (r.early ? ' While the early rear camera is up, it covers the display and' : ''),
      r.early && '## everything else is hidden.',
      '##',
      `## The view area has the pixel size of the camera view: ${r.layout.stage.w} x ${r.layout.stage.h}.` + (r.layout.floating ? ' The dock' : ''),
      r.layout.floating && '## floats over one edge of it and tells every view how much room it takes.',
      '##',
      '## Views are exclusive and fill the view host. Overlays (the mirror views)',
      '## float over them and decide for themselves when to show. Every feature is',
      '## addressed by scene path only, so it can ship in its own pack or be left',
      '## out without touching this script.',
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
      r.early && block(
        '    if ResourceLoader.exists(EARLY_RVC):',
        '        _early = _instantiate(EARLY_RVC)',
        '        if _early != null:',
        '            add_child(_early)',
        '            _early.visibility_changed.connect(_refresh_layers)',
      ),
      '    _open_button.pressed.connect(ViewState.open_view)',
      '    ViewState.open_changed.connect(_on_open_changed)',
      '    ViewState.view_requested.connect(show_view)',
      '    _refresh_layers()',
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
      '',
      '',
      'func _on_open_changed(_value: bool) -> void:',
      '    _refresh_layers()',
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
      gear && block('', '', 'func _on_gear_changed(value: SignalEnums.Gear) -> void:', '    _gear.text = GEARS[value]', b.closeAboveSpeed && '    _open_button.disabled = not ViewState.can_open()'),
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
    const hint = b.openOnReverse && b.closeAboveSpeed ? `It opens in reverse gear and closes above ${b.closeSpeed} km/h.`
      : b.openOnReverse ? 'It opens in reverse gear.' : b.closeAboveSpeed ? `It closes above ${b.closeSpeed} km/h.` : 'Open it with the button below.';
    const lay = r.layout; const vertical = lay.vertical; const g = lay.margin; const p = r.palette;
    const speed = r.has('vehicle.speed'); const gear = r.has('vehicle.gear');
    // every block gets its exact rectangle on the display
    const at = (b) => ['layout_mode = 0', `offset_left = ${b.x}.0`, `offset_top = ${b.y}.0`, `offset_right = ${b.x + b.w}.0`, `offset_bottom = ${b.y + b.h}.0`];
    const button = (f) => ({ name: f.node + 'Button', type: 'Button', parent: 'Dock/Icons', props: [`custom_minimum_size = Vector2(${px(r, 96)}, ${px(r, 78)})`, 'layout_mode = 2', `tooltip_text = "${f.title}"`, `theme_type_variation = &"${f.kind === 'overlay' ? 'DockToggle' : 'DockButton'}"`, 'toggle_mode = true', `text = "${f.short}"`, `icon = ${ext(e, `res://common/icons/${f.id}.svg`)}`, 'icon_alignment = 1', 'vertical_icon_alignment = 0', `metadata/feature = &"${f.id}"`] });
    const settings = r.features.find((f) => f.id === 'settings');
    const side = { x: lay.side.x + g, y: px(r, 10), w: lay.side.w - 2 * g, h: lay.side.h - px(r, 10) - g };
    return tscn(e, [], [
      { name: 'Main', type: 'Control', props: ['layout_mode = 3', ...FULL, `script = ${ext(e, e[0].path)}`] },
      { name: 'Background', type: 'ColorRect', parent: '.', props: ['layout_mode = 1', ...FULL, `color = ${col(p.bg)}`] },
      { name: 'ClockTimer', type: 'Timer', parent: '.', props: ['unique_name_in_owner = true', 'autostart = true'] },
      // the view area: exactly the camera view size
      { name: 'Stage', type: 'Control', parent: '.', props: ['unique_name_in_owner = true', ...at(lay.stage)] },
      { name: 'ViewHost', type: 'Control', parent: 'Stage', props: ['unique_name_in_owner = true', 'layout_mode = 1', ...FULL] },
      { name: 'OverlayHost', type: 'Control', parent: 'Stage', props: ['unique_name_in_owner = true', 'layout_mode = 1', ...FULL.slice(0, 3), `offset_left = ${lay.safe.left}.0`, `offset_top = ${lay.safe.top}.0`, `offset_right = ${-lay.safe.right}.0`, `offset_bottom = ${-lay.safe.bottom}.0`, ...FULL.slice(3), 'mouse_filter = 2'] },
      // the rest of the width: status bar, then the vehicle panel every view shares
      { name: 'Side', type: 'VBoxContainer', parent: '.', props: ['unique_name_in_owner = true', ...at(side), `theme_override_constants/separation = ${px(r, 8)}`] },
      { name: 'StatusBar', type: 'HBoxContainer', parent: 'Side', props: [`custom_minimum_size = Vector2(0, ${px(r, 40)})`, 'layout_mode = 2', `theme_override_constants/separation = ${px(r, 14)}`] },
      { name: 'Lead', type: 'Control', parent: 'Side/StatusBar', props: [`custom_minimum_size = Vector2(${px(r, 6)}, 0)`, 'layout_mode = 2'] },
      { name: 'Clock', type: 'Label', parent: 'Side/StatusBar', props: ['unique_name_in_owner = true', 'layout_mode = 2', 'size_flags_horizontal = 3', 'theme_type_variation = &"Clock"', 'text = "7:15"', 'vertical_alignment = 1'] },
      speed && { name: 'Speed', type: 'Label', parent: 'Side/StatusBar', props: ['unique_name_in_owner = true', 'layout_mode = 2', 'theme_type_variation = &"Status"', 'text = "0 km/h"', 'vertical_alignment = 1'] },
      gear && { name: 'GearChip', type: 'PanelContainer', parent: 'Side/StatusBar', props: ['layout_mode = 2', 'size_flags_vertical = 4', 'theme_type_variation = &"Chip"'] },
      gear && { name: 'Gear', type: 'Label', parent: 'Side/StatusBar/GearChip', props: ['unique_name_in_owner = true', 'layout_mode = 2', 'theme_type_variation = &"ChipText"', 'text = "P"', 'horizontal_alignment = 1'] },
      { name: 'Trail', type: 'Control', parent: 'Side/StatusBar', props: [`custom_minimum_size = Vector2(${px(r, 6)}, 0)`, 'layout_mode = 2'] },
      { name: 'VehiclePanel', parent: 'Side', instance: ext(e, 'res://common/car/vehicle_panel.tscn'), props: ['layout_mode = 2', 'size_flags_vertical = 3'] },
      // the dock, drawn last so it floats over the view
      { name: 'Dock', type: 'PanelContainer', parent: '.', props: ['unique_name_in_owner = true', ...at(lay.dock), 'theme_type_variation = &"Dock"'] },
      { name: 'Icons', type: 'BoxContainer', parent: 'Dock', props: ['unique_name_in_owner = true', 'layout_mode = 2', `theme_override_constants/separation = ${px(r, 6)}`, `vertical = ${vertical}`] },
      ...r.features.filter((f) => f !== settings).map(button),
      settings && { name: 'Spacer', type: 'Control', parent: 'Dock/Icons', props: ['layout_mode = 2', vertical ? 'size_flags_vertical = 3' : 'size_flags_horizontal = 3', 'mouse_filter = 2'] },
      settings && { name: 'Divider', type: 'ColorRect', parent: 'Dock/Icons', props: [`custom_minimum_size = Vector2(${vertical ? 0 : px(r, 2)}, ${vertical ? px(r, 2) : 0})`, 'layout_mode = 2', 'mouse_filter = 2', `color = ${col(p.line)}`] },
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
      'config/description="Surround view HMI generated by Guided Builder."',
      'run/main_scene="res://shell/main.tscn"',
      `config/features=PackedStringArray("${GODOT_MIN}", "C#", "GL Compatibility")`,
      'config/icon="res://icon.svg"',
      '',
      '[autoload]',
      '',
      'HmiTheme="*res://common/theme/theme_fonts.gd"',
      'SignalHub="*res://common/signals/SignalHub.cs"',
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
      'renderer/rendering_method="gl_compatibility"',
      'renderer/rendering_method.mobile="gl_compatibility"',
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
    flat('Box_button', { bg: p.raised, ...edge, radius: u(16), margin: [u(18), u(12)] });
    flat('Box_button_hover', { bg: p.line, ...edge, radius: u(16), margin: [u(18), u(12)] });
    flat('Box_button_pressed', { bg: p.accent, radius: u(16), margin: [u(18), u(12)] });
    flat('Box_card', { bg: p.surface, ...edge, radius: u(28), ...lift });
    flat('Box_dock', { bg: p.surface, alpha: r.layout.floating ? 0.86 : 1, ...edge, radius: u(36), margin: [u(10), u(12)], ...lift });
    flat('Box_dock_idle', { bg: p.raised, alpha: 0, radius: u(24) });
    flat('Box_dock_hover', { bg: p.raised, alpha: 0.85, radius: u(24) });
    flat('Box_dock_pressed', { bg: p.active, border: u(1), borderColor: p.accent, borderAlpha: 0.4, radius: u(24), shadowColor: p.accent, shadow: [0.26, u(12), 0] });
    flat('Box_dock_on', { bg: p.raised, ...edge, radius: u(24) });
    flat('Box_glass', { bg: black, alpha: 0.62, radius: u(22), margin: [u(16), u(7)] });
    flat('Box_select', { bg: black, alpha: 0.7, border: u(1), borderColor: white, borderAlpha: 0.1, radius: u(26), margin: [u(56), u(10), u(18)] });
    flat('Box_select_hover', { bg: black, alpha: 0.84, border: u(1), borderColor: white, borderAlpha: 0.16, radius: u(26), margin: [u(56), u(10), u(18)] });
    flat('Box_popup', { bg: p.raised, ...edge, radius: u(18), margin: [u(8), u(8)], shadow: [0.35, u(16), u(6)] });
    flat('Box_popup_hover', { bg: p.accent, alpha: 0.22, radius: u(12) });
    flat('Box_icon', { bg: p.raised, ...edge, radius: u(22) });
    flat('Box_icon_hover', { bg: p.line, ...edge, radius: u(22) });
    flat('Box_icon_pressed', { bg: p.active, border: u(1), borderColor: p.accent, borderAlpha: 0.4, radius: u(22), shadowColor: p.accent, shadow: [0.26, u(10), 0] });
    flat('Box_chip', { bg: p.text, radius: u(9), margin: [u(10), u(1)] });
    flat('Box_mask', { bg: black, radius: u(28) });
    flat('Box_edge', { center: false, border: u(1), borderColor: white, borderAlpha: 0.09, radius: u(28) });
    flat('Box_frame', { center: false, border: u(3), borderColor: p.accent, radius: u(28) });
    // controls that sit on the camera image are dark glass in both themes
    flat('Box_tool', { bg: black, alpha: 0.7, border: u(1), borderColor: white, borderAlpha: 0.1, radius: u(26), margin: [u(13), u(10)] });
    flat('Box_tool_hover', { bg: black, alpha: 0.84, border: u(1), borderColor: white, borderAlpha: 0.16, radius: u(26), margin: [u(13), u(10)] });
    flat('Box_tool_pressed', { bg: p.accent, radius: u(26), margin: [u(13), u(10)] });
    flat('Box_glass_card', { bg: black, alpha: 0.8, border: u(1), borderColor: white, borderAlpha: 0.1, radius: u(24), margin: [u(22), u(14)], shadow: [0.3, u(14), u(5)] });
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
      `CameraSelect/constants/arrow_margin = ${u(16)}`, `CameraSelect/constants/h_separation = ${u(10)}`, `CameraSelect/font_sizes/font_size = ${Math.round(fs * 0.9)}`,
      'Card/base_type = &"PanelContainer"', `Card/styles/panel = ${sr('Box_card')}`,
      ...ink('CheckButton', p.text, p.text, p.text), ...states('CheckButton', 'Box_button', 'Box_button_hover', 'Box_button'),
      `CheckButton/styles/hover_pressed = ${sr('Box_button_hover')}`, `CheckButton/constants/h_separation = ${u(12)}`,
      'Chip/base_type = &"PanelContainer"', `Chip/styles/panel = ${sr('Box_chip')}`,
      'ChipText/base_type = &"Label"', `ChipText/colors/font_color = ${col(p.bg)}`, `ChipText/font_sizes/font_size = ${Math.round(fs * 0.76)}`,
      'Clock/base_type = &"Label"', `Clock/colors/font_color = ${col(p.text)}`, `Clock/font_sizes/font_size = ${Math.round(fs * 1.08)}`,
      'Dim/base_type = &"Label"', `Dim/colors/font_color = ${col(p.dim)}`, `Dim/font_sizes/font_size = ${Math.round(fs * 0.76)}`,
      'Dock/base_type = &"PanelContainer"', `Dock/styles/panel = ${sr('Box_dock')}`,
      'DockButton/base_type = &"Button"',
      ...ink('DockButton', p.dim, p.text, white), ...states('DockButton', 'Box_dock_idle', 'Box_dock_hover', 'Box_dock_pressed'),
      `DockButton/constants/icon_max_width = ${u(34)}`, `DockButton/constants/h_separation = ${u(3)}`, `DockButton/font_sizes/font_size = ${Math.round(fs * 0.72)}`,
      'DockToggle/base_type = &"DockButton"',
      ...['font', 'icon'].flatMap((k) => [`DockToggle/colors/${k}_pressed_color = ${col(p.accent)}`, `DockToggle/colors/${k}_hover_pressed_color = ${col(p.accent)}`]),
      `DockToggle/styles/pressed = ${sr('Box_dock_on')}`, `DockToggle/styles/hover_pressed = ${sr('Box_dock_on')}`,
      'Edge/base_type = &"Panel"', `Edge/styles/panel = ${sr('Box_edge')}`,
      'Frame/base_type = &"Panel"', `Frame/styles/panel = ${sr('Box_frame')}`,
      'GlassCard/base_type = &"PanelContainer"', `GlassCard/styles/panel = ${sr('Box_glass_card')}`,
      'GlassIcon/base_type = &"Button"',
      ...ink('GlassIcon', white, white, white), ...states('GlassIcon', 'Box_tool', 'Box_tool_hover', 'Box_tool_pressed'),
      `GlassIcon/constants/icon_max_width = ${u(26)}`,
      'GlassPill/base_type = &"PanelContainer"', `GlassPill/styles/panel = ${sr('Box_glass')}`,
      'GlassSlider/base_type = &"HSlider"', `GlassSlider/styles/slider = ${sr('Box_track_glass')}`,
      'GlassSwitch/base_type = &"CheckButton"',
      ...ink('GlassSwitch', white, white, white), ...states('GlassSwitch', 'Box_none', 'Box_none', 'Box_none'),
      `GlassSwitch/font_sizes/font_size = ${Math.round(fs * 0.8)}`,
      `HSlider/styles/slider = ${sr('Box_track')}`, `HSlider/styles/grabber_area = ${sr('Box_track_fill')}`, `HSlider/styles/grabber_area_highlight = ${sr('Box_track_fill')}`,
      `Label/colors/font_color = ${col(p.text)}`,
      'Mask/base_type = &"Panel"', `Mask/styles/panel = ${sr('Box_mask')}`,
      'PanelIcon/base_type = &"Button"',
      ...ink('PanelIcon', p.dim, p.text, white), ...states('PanelIcon', 'Box_icon', 'Box_icon_hover', 'Box_icon_pressed'),
      `PanelIcon/constants/icon_max_width = ${u(22)}`,
      'PillLabel/base_type = &"Label"', 'PillLabel/colors/font_color = Color(1, 1, 1, 1)', `PillLabel/font_sizes/font_size = ${Math.round(fs * 0.8)}`,
      `PopupMenu/colors/font_color = ${col(p.text)}`, `PopupMenu/colors/font_hover_color = ${col(p.text)}`,
      `PopupMenu/constants/v_separation = ${u(16)}`, `PopupMenu/constants/h_separation = ${u(8)}`, `PopupMenu/constants/item_start_padding = ${u(8)}`, `PopupMenu/constants/item_end_padding = ${u(20)}`,
      `PopupMenu/font_sizes/font_size = ${Math.round(fs * 0.86)}`, `PopupMenu/styles/panel = ${sr('Box_popup')}`, `PopupMenu/styles/hover = ${sr('Box_popup_hover')}`,
      'Status/base_type = &"Label"', `Status/colors/font_color = ${col(p.text)}`, `Status/font_sizes/font_size = ${Math.round(fs * 0.84)}`,
      'Title/base_type = &"Label"', `Title/colors/font_color = ${col(p.text)}`, `Title/font_sizes/font_size = ${Math.round(fs * 1.05)}`,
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
| \`tools/\` | Headless scripts: feature packs and the dependency check |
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

Only sources write. \`MockPlayer\` is the source on a desk. On the target, write from your platform bridge and set \`MockPlayer.enabled = false\`.${r.anyCamera ? ' For camera frames on Android, add an `AndroidCameraSource` node, call `attach()`, and pass each HardwareBuffer id to `push_buffer()`.' : ''}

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

## Still to do on the target

- Camera calibration. The guideline overlay uses a pinhole model matched to the mock frames (${CAMERA.height} m high, ${CAMERA.pitch} degrees down, ${CAMERA.fov} degrees wide)${r.on('view_3d') ? ', and the bowl projects each feed with the same model' : ''}. Replace both with the calibration of the real cameras.
- A platform bridge that writes vehicle values into \`SignalHub\`${r.early ? ' and raises `EarlyRvc` while the early camera stage runs' : ''}.
- The vehicle model. The car artwork and the 3D body are generic stand-ins.
${docs ? '\n## Attached requirements\n\n' + docs + '\n' : ''}`;
  }

  const ICON = '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="#0e1318"/><ellipse cx="64" cy="70" rx="46" ry="22" fill="none" stroke="#3b78f5" stroke-width="5"/><ellipse cx="64" cy="56" rx="54" ry="27" fill="none" stroke="#2b4f96" stroke-width="3"/><rect x="50" y="42" width="28" height="52" rx="10" fill="#d5dbe1"/><rect x="54" y="54" width="20" height="11" rx="3" fill="#1c2127"/><rect x="54" y="76" width="20" height="8" rx="3" fill="#1c2127"/></svg>\n';

  /* ------------------------------------------------------------------ generate */

  function generate(spec) {
    const r = resolve(spec);
    const files = [];
    const add = (path, content, note) => files.push({ path, content, note });
    /** A binary file shipped beside the builder and copied into the project as it is. */
    const copy = (path, asset, note) => files.push({ path, asset, note });
    const on = r.on;

    add('project.godot', projectGodot(spec, r), 'Project settings: resolution, autoloads, renderer');
    add(`${r.name}.spec.json`, JSON.stringify({ ...spec, generator: VERSION }, null, 2) + '\n', 'The spec this project was generated from');
    add('README.md', readme(spec, r), 'Structure, signals, how to run and export');
    add('icon.svg', ICON, 'Project icon');
    add('.gitignore', '.godot/\nbuild/packs/\n*.pck\n', 'Keeps engine caches and packs out of version control');
    add(`${r.assembly}.csproj`, csproj(r), 'C# project: the signal data classes are built from it');
    add(`${r.assembly}.sln`, solution(r), 'C# solution the editor opens');

    r.groups.forEach((g) => add(`common/signals/${g.file}`, signalClass(g, r), `${g.cls}: ${g.signals.map((s) => s.id).join(', ')}`));
    add('common/signals/SignalHub.cs', signalHub(r), 'C# autoload that owns one instance of each data class');
    add('common/signals/signal_enums.gd', signalEnums(r), 'SignalEnums: the C# enum values and array sizes, named for GDScript');
    add('common/state/view_state.gd', viewState(spec, r), 'Autoload: open or closed, the panel state, the settings');
    if (r.hasSettings) add('common/settings/view_settings.gd', viewSettings(r), 'ViewSettings: runtime switches and camera brightness, saved to user://');
    add('common/state/panel_state.gd', panelState(), 'PanelState: what the shared vehicle panel offers and what was picked');
    add('common/mock/mock_player.gd', mockPlayer(r), 'Autoload that plays mock values into SignalHub');
    add('common/car/car_top_view.gd', carTopView(spec, r), 'CarTopView: the car from above with arcs on four sides');
    add('common/car/car_top.svg', carTopSvg(spec.layout.appearance), 'Top-view car artwork');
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
    if (r.anyCamera) {
      add('common/camera/camera_view.gd', cameraView(), 'CameraView: draws one feed with its fault state');
      add('common/camera/android_camera_source.gd', androidCameraSource(), 'AndroidCameraSource: HardwareBuffer frames through ExternalTexture');
      ['front', 'rear', 'left', 'right'].forEach((c) => copy(`common/mock/feeds/${c}.jpg`, `feeds/${c}.jpg`, `Mock ${c} camera frame`));
    }
    if (on('view_2d')) {
      if (spec.view2d.staticGuidelines || spec.view2d.dynamicGuidelines) add('common/guidelines/guideline_overlay.gd', guidelineOverlay(spec, r), 'GuidelineOverlay: static and steering-driven guidelines');
      add('features/view_2d/view_2d.tscn', view2dScene(spec, r), '2D view scene');
      add('features/view_2d/view_2d.gd', view2dScript(spec, r), '2D view logic');
    }
    if (on('view_3d')) {
      add('common/camera/camera_rig.gd', cameraRig(), 'CameraRig: where each camera sits and how it looks out');
      add('common/bowl/bowl_mesh_builder.gd', bowlMeshBuilder(), 'BowlMeshBuilder: procedural bowl');
      add('common/bowl/bowl_projection.gdshader', bowlShader(), 'Projects the four feeds onto the bowl and blends them');
      add('common/car/car_mesh_builder.gd', carMeshBuilder(), 'CarMeshBuilder: smooth car body lofted from cross-sections');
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
    add('shell/main.tscn', shellScene(spec, r), 'Main scene: view area at the camera view size, vehicle panel, status bar, dock');
    add('shell/main.gd', shellScript(spec, r), 'Loads features by path, switches views, opens and closes');
    add('tools/export_feature_packs.gd', exportPacksTool(spec, r), 'Headless: one .pck per feature');
    add('tools/check_dependencies.gd', checkDependenciesTool(), 'Headless: fails on cross-feature references');
    add('build/.gdignore', '', 'Keeps the engine from importing build output');
    add('docs/.gdignore', '', 'Keeps the engine from importing requirement files');
    r.features.forEach((f) => (spec.attachments[f.id] || []).forEach((a) => files.push({ path: `docs/${f.id}/${a.name}`, attachment: true, feature: f.id, name: a.name, note: `Requirement attached to ${f.title}` })));

    return { files, resolved: r, issues: r.issues };
  }

  return { VERSION, GODOT_MIN, DOTNET, FEATURES, CATALOG, RESOLUTIONS, THEMES, CAMERA, ICONS, GLYPH, COG, hex, carTopSvg, themeArt, defaultSpec, layout, resolve, generate, safeName };
});
