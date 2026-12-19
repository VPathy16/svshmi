/* Guided Builder UI: sections, inspector, live preview, generated-file browser, zip download. */
(function () {
  'use strict';
  const GB = window.GB, PV = window.GBPreview;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEY = 'guided-builder.spec.v4';
  const VERIFIED = '4.8';

  const SECTIONS = [
    { id: 'project', label: 'Project', file: 'project.godot' },
    { id: 'layout', label: 'Layout', file: 'shell/main.tscn' },
    { id: 'view2d', label: '2D view', file: 'features/view_2d/view_2d.gd' },
    { id: 'view3d', label: '3D view', file: 'features/view_3d/view_3d.gd' },
    { id: 'mirrors', label: 'Mirrors', file: 'features/around_mirror/around_mirror.gd' },
    { id: 'behavior', label: 'Open and close', file: 'common/state/view_state.gd' },
    { id: 'signals', label: 'Signals', file: 'common/signals/VehicleSignals.cs' },
    { id: 'features', label: 'Features', file: 'tools/export_feature_packs.gd' },
  ];

  const state = {
    spec: GB.defaultSpec(), section: 'project', file: 'common/signals/VehicleSignals.cs',
    sim: { speed: 12, steering: 140, gear: 'DRIVE', indicator: 'OFF', fault: -1, early: false, t: 10, playing: false },
    ui: { view: 'view_2d', cam: 0, angle: -1, pins: { around_mirror: false, blind_mirror: false }, blindRight: false, flags: {}, orbit: { yaw: -28, elevation: 34 }, visible: {}, open: true, canOpen: true, quick: false, brightness: 1 },
    gen: null, changed: new Set(), blobs: {}, shown: null, scale: 1, saver: null,
  };

  /** A catalog key as the generated C# names it: vehicle.steering_angle is Vehicle.SteeringAngle. */
  const pascal = (name) => name.split('_').map((w) => w.slice(0, 1).toUpperCase() + w.slice(1)).join('');
  const csKey = (key) => key.split('.').map(pascal).join('.');
  const getPath = (obj, path) => path.split('.').reduce((o, k) => o[k], obj);
  const setPath = (obj, path, value) => { const keys = path.split('.'); const last = keys.pop(); keys.reduce((o, k) => o[k], obj)[last] = value; };
  function merge(base, saved) {
    if (!saved || typeof saved !== 'object') return base;
    Object.keys(base).forEach((k) => {
      if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) merge(base[k], saved[k]);
      else if (saved[k] !== undefined && typeof saved[k] === typeof base[k] && !Array.isArray(base[k])) base[k] = saved[k];
    });
    return base;
  }

  /* ------------------------------------------------------------ generation */

  function pathOrder(a, b) {
    const x = a.path.split('/'), y = b.path.split('/');
    for (let i = 0; i < Math.min(x.length, y.length); i++) {
      if (x[i] === y[i]) continue;
      const xDir = i < x.length - 1, yDir = i < y.length - 1;
      if (xDir !== yDir) return xDir ? -1 : 1;
      return x[i] < y[i] ? -1 : 1;
    }
    return x.length - y.length;
  }

  let changedTimer = 0;
  function regenerate() {
    const before = state.gen ? new Map(state.gen.files.map((f) => [f.path, f.content])) : null;
    state.gen = GB.generate(state.spec);
    state.gen.files.sort(pathOrder);
    if (before) {
      const changed = state.gen.files.filter((f) => !f.attachment && before.get(f.path) !== f.content).map((f) => f.path);
      if (changed.length) {
        state.changed = new Set(changed);
        clearTimeout(changedTimer);
        changedTimer = setTimeout(() => { state.changed = new Set(); renderTree(); renderFilesNote(); }, 6000);
      }
    }
  }

  function deriveUi() {
    const r = state.gen.resolved, ui = state.ui, sim = state.sim, spec = state.spec;
    if (!r.views.some((v) => v.id === ui.view)) ui.view = r.views.length ? r.views[0].id : '';
    if (sim.indicator !== 'OFF') ui.blindRight = sim.indicator === 'RIGHT';
    const trig = spec.mirrors.aroundTrigger;
    ui.visible = {
      around_mirror: r.on('around_mirror') && (trig === 'always' || ui.pins.around_mirror || (trig === 'reverse' && sim.gear === 'REVERSE')),
      blind_mirror: r.on('blind_mirror') && (ui.pins.blind_mirror || sim.indicator !== 'OFF'),
    };
    ui.playing = sim.playing;
    // ViewState: driving off closes the view, and it cannot be opened by hand above that speed
    const b = r.behavior; const fast = b.closeAboveSpeed && sim.gear !== 'REVERSE' && sim.speed > b.closeSpeed;
    if (fast) ui.open = false;
    ui.canOpen = !fast;
    if (!r.early) sim.early = false;
    if (ui.view !== 'view_2d' || !r.quick) ui.quick = false;
  }

  /* ------------------------------------------------------------ highlight */

  const span = (cls, text) => `<span class="${cls}">${esc(text)}</span>`;
  const KW = new Set('class_name extends func var const signal enum static if elif else for in while return pass continue break and or not as is await set get true false null self match when void'.split(' '));
  const BUILTIN = new Set(['float', 'int', 'bool']);
  function hlGd(line) {
    let out = '', i = 0; const n = line.length;
    while (i < n) {
      const ch = line[i], rest = line.slice(i);
      if (ch === '#') { out += span('c', rest); break; }
      if (ch === '"' || ch === "'" || (ch === '&' && line[i + 1] === '"')) {
        const q = ch === '&' ? '"' : ch; let j = i + (ch === '&' ? 2 : 1);
        while (j < n && line[j] !== q) { if (line[j] === '\\') j++; j++; }
        out += span('s', line.slice(i, j + 1)); i = j + 1; continue;
      }
      let m;
      if (ch === '@' && (m = /^@[A-Za-z_]+/.exec(rest))) { out += span('a', m[0]); i += m[0].length; continue; }
      if (ch === '%' && (m = /^%[A-Z][A-Za-z0-9_]*/.exec(rest))) { out += span('a', m[0]); i += m[0].length; continue; }
      if ((m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(rest))) {
        const w = m[0], next = line[i + w.length];
        out += KW.has(w) ? span('k', w) : next === '(' ? span('f', w) : (/^[A-Z]/.test(w) || BUILTIN.has(w)) ? span('t', w) : esc(w);
        i += w.length; continue;
      }
      if ((m = /^[0-9][0-9_]*(\.[0-9]+)?/.exec(rest))) { out += span('n', m[0]); i += m[0].length; continue; }
      out += esc(ch); i++;
    }
    return out;
  }
  const CS_KW = new Set('using public private protected internal partial class enum const readonly static override delegate void new get set value if else return true false null int float double bool string this base'.split(' '));
  function hlCs(line) {
    let out = '', i = 0; const n = line.length;
    while (i < n) {
      const ch = line[i], rest = line.slice(i); let m;
      if (ch === '/' && line[i + 1] === '/') { out += span('c', rest); break; }
      if (ch === '"') { let j = i + 1; while (j < n && line[j] !== '"') { if (line[j] === '\\') j++; j++; } out += span('s', line.slice(i, j + 1)); i = j + 1; continue; }
      if (ch === '[' && (m = /^\[[A-Z][A-Za-z]*/.exec(rest))) { out += '[' + span('a', m[0].slice(1)); i += m[0].length; continue; }
      if ((m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(rest))) {
        const w = m[0], next = line[i + w.length];
        out += CS_KW.has(w) ? span('k', w) : next === '(' ? span('f', w) : /^[A-Z]/.test(w) ? span('t', w) : esc(w);
        i += w.length; continue;
      }
      if ((m = /^[0-9][0-9_]*(\.[0-9]+)?f?/.exec(rest))) { out += span('n', m[0]); i += m[0].length; continue; }
      out += esc(ch); i++;
    }
    return out;
  }
  function hlXml(line) {
    return esc(line).replace(/(&lt;\/?)([A-Za-z][\w.]*)/g, '$1<span class="k">$2</span>').replace(/([A-Za-z]+)=(&quot;[^&]*&quot;)/g, '<span class="f">$1</span>=<span class="s">$2</span>');
  }
  function hlValue(text, keys) {
    let out = '', i = 0; const n = text.length;
    while (i < n) {
      const ch = text[i], rest = text.slice(i); let m;
      if (ch === '"' || (ch === '&' && text[i + 1] === '"')) {
        let j = i + (ch === '&' ? 2 : 1);
        while (j < n && text[j] !== '"') { if (text[j] === '\\') j++; j++; }
        const str = text.slice(i, j + 1); const isKey = keys && /^\s*:/.test(text.slice(j + 1));
        out += span(isKey ? 'f' : 's', str); i = j + 1; continue;
      }
      if ((m = /^-?[0-9][0-9]*(\.[0-9]+)?(e-?[0-9]+)?/.exec(rest)) && !/[A-Za-z_]/.test(text[i - 1] || '')) { out += span('n', m[0]); i += m[0].length; continue; }
      if ((m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(rest))) {
        const w = m[0];
        out += /^(true|false|null)$/.test(w) ? span('k', w) : text[i + w.length] === '(' ? span('t', w) : esc(w);
        i += w.length; continue;
      }
      out += esc(ch); i++;
    }
    return out;
  }
  function hlCfg(line) {
    if (/^\s*;/.test(line)) return span('c', line);
    let m = /^\[([a-z_]+)(.*)\]\s*$/.exec(line);
    if (m) return '[' + span('k', m[1]) + hlValue(m[2]) + ']';
    m = /^([A-Za-z_][A-Za-z0-9_\/.]*)(\s*=\s*)(.*)$/.exec(line);
    if (m) return span('f', m[1]) + esc(m[2]) + hlValue(m[3]);
    return esc(line);
  }
  function highlight(path, content) {
    const extn = path.split('.').pop();
    const lines = content.replace(/\n$/, '').split('\n');
    let fence = false;
    return lines.map((line, i) => {
      let html;
      if (extn === 'gd') html = hlGd(line);
      else if (extn === 'cs') html = hlCs(line);
      else if (extn === 'csproj') html = hlXml(line);
      else if (extn === 'tscn' || extn === 'tres' || extn === 'godot') html = hlCfg(line);
      else if (extn === 'json') html = hlValue(line, true);
      else if (extn === 'md') {
        if (/^```/.test(line)) { fence = !fence; html = span('c', line); }
        else html = fence ? span('s', line) : /^#/.test(line) ? span('k', line) : esc(line).replace(/`([^`]+)`/g, '<span class="s">`$1`</span>');
      } else html = esc(line);
      return `<span class="ln" data-n="${i + 1}"><span class="tx">${html || ' '}</span></span>`;
    }).join('');
  }

  /* ------------------------------------------------------------ chrome */

  let toastTimer = 0;
  function toast(text) { const el = $('#toast'); el.textContent = text; clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.textContent = ''; }, 6000); }

  function renderTop() {
    const r = state.gen.resolved, spec = state.spec;
    $('#proj').textContent = `${r.name}  ${spec.project.width} \u00D7 ${spec.project.height}`;
    const errors = state.gen.issues.filter((i) => i.level === 'error').length, warns = state.gen.issues.length - errors;
    const status = $('#status');
    status.dataset.level = errors ? 'error' : warns ? 'warn' : 'ok';
    status.textContent = errors ? `${errors} problem${errors > 1 ? 's' : ''}` : warns ? `${warns} note${warns > 1 ? 's' : ''}` : 'Ready';
    $('#download').disabled = errors > 0;
  }

  function navMeta(id) {
    const r = state.gen.resolved, spec = state.spec;
    const total = GB.CATALOG.reduce((n, g) => n + g.signals.length, 0), used = r.groups.reduce((n, g) => n + g.signals.length, 0);
    return {
      project: r.name,
      layout: `${r.features.length} buttons, ${spec.layout.iconBar}`,
      view2d: r.on('view_2d') ? `${PV.CAM_LABEL[PV.CAMS.indexOf(spec.view2d.defaultCamera)]} camera first` : 'Off',
      view3d: r.on('view_3d') ? `Bowl ${spec.view3d.bowlRadius} m` : 'Off',
      mirrors: [r.on('around_mirror') && 'Around', r.on('blind_mirror') && 'Blind'].filter(Boolean).join(' + ') || 'Off',
      behavior: [r.behavior.openOnReverse && 'Reverse opens', r.behavior.closeAboveSpeed && `closes above ${r.behavior.closeSpeed} km/h`, r.early && 'early camera'].filter(Boolean).join(', ') || 'By hand only',
      signals: `${used} of ${total} in ${r.groups.length} C# classes`,
      features: `${r.features.length} scenes, ${r.features.filter((f) => spec.packs[f.id]).length} packs`,
    }[id];
  }
  function renderNav() {
    $('#nav').innerHTML = SECTIONS.map((s) => `<button type="button" data-nav="${s.id}" ${s.id === state.section ? 'aria-current="page"' : ''}>${s.label}<small>${esc(navMeta(s.id))}</small></button>`).join('');
  }

  /* ------------------------------------------------------------ inspector */

  const sid = (path) => path.replace(/[^a-z0-9]+/gi, '-');
  const swRow = (label, path, on, o = {}) => `<div class="row"><span class="lbl" id="l-${sid(path)}">${label}${o.hint ? `<small>${o.hint}</small>` : ''}</span><button type="button" class="sw" id="s-${sid(path)}" role="switch" aria-checked="${!!on}" aria-labelledby="l-${sid(path)}" ${o.signal ? `data-signal="${path}"` : `data-toggle="${path}"`} ${o.locked ? 'disabled' : ''}></button></div>`;
  const segRow = (label, path, value, options, hint) => `<div class="row stack"><span class="lbl">${label}${hint ? `<small>${hint}</small>` : ''}</span><div class="seg" role="group" aria-label="${label}">${options.map(([v, l]) => `<button type="button" id="g-${sid(path)}-${v}" data-set="${path}" data-value="${v}" aria-pressed="${String(v) === String(value)}">${l}</button>`).join('')}</div></div>`;
  const numRow = (label, path, value, o) => `<div class="row stack"><label for="n-${sid(path)}">${label}${o.hint ? `<small>${o.hint}</small>` : ''}</label>${o.slider ? `<span class="slide"><input type="range" id="r-${sid(path)}" aria-label="${label}" data-num="${path}" min="${o.min}" max="${o.max}" step="${o.step}" value="${value}">` : ''}<span class="num"><input type="number" id="n-${sid(path)}" inputmode="decimal" data-num="${path}" min="${o.min}" max="${o.max}" step="${o.step}" value="${value}"><span class="unit">${o.unit}</span></span>${o.slider ? '</span>' : ''}</div>`;
  const group = (title, body, count) => `<div class="group"><h3>${title}${count ? `<span class="count">${count}</span>` : ''}</h3>${body}</div>`;
  const offNote = (feature, label) => group(label, `<p class="sub">${label} is off, so nothing is generated for it.</p>${swRow('Turn on ' + label, 'layout.features.' + feature, false)}`);

  function reads(id) {
    const h = state.gen.resolved.has, spec = state.spec; const cam = ['camera.feed', 'camera.fault'];
    const opt = (...keys) => keys.filter((k) => h(k));
    if (id === 'view_2d') return [...cam, ...opt('vehicle.speed', 'vehicle.gear', 'vehicle.steering_angle', 'body.door_open', 'sensor.ultrasonic_distance')];
    if (id === 'view_3d') return cam;
    if (id === 'around_mirror') return [...cam, ...(spec.mirrors.aroundTrigger === 'reverse' ? ['vehicle.gear'] : [])];
    if (id === 'blind_mirror') return [...cam, 'vehicle.turn_indicator'];
    return [];
  }

  const needed = (why) => { const list = [...new Set(why)]; return list.length > 2 ? `${list.length} features` : list.join(' and '); };

  const INSPECT = {
    project(spec) {
      return `<h2>Project</h2><p class="lead">The name becomes the Godot project folder and the spec file. The vehicle dimensions size the guidelines, the top view and the 3D car.</p>${issues()}`
        + group('Identity', `<div class="row stack"><label for="p-name">Project name</label><input class="txt" id="p-name" type="text" data-text="project.name" value="${esc(spec.project.name)}" maxlength="48" autocomplete="off" spellcheck="false"></div>`
          + `<div class="row"><span class="lbl">Engine<small>The .NET build, because the signal classes are C#. Compatibility renderer, for GLES automotive targets</small></span><span class="badge plain">Godot ${GB.GODOT_MIN} .NET</span></div>`)
        + group('Vehicle', numRow('Length', 'vehicle.length', spec.vehicle.length, { min: 3, max: 6, step: 0.05, unit: 'm' })
          + numRow('Width', 'vehicle.width', spec.vehicle.width, { min: 1.4, max: 2.4, step: 0.05, unit: 'm' })
          + numRow('Wheelbase', 'vehicle.wheelbase', spec.vehicle.wheelbase, { min: 2, max: 4, step: 0.05, unit: 'm', hint: 'Sets how tightly the dynamic guidelines curve' }));
    },
    layout(spec) {
      const res = GB.RESOLUTIONS.map(([w, h]) => `<option value="${w}x${h}" ${spec.project.width === w && spec.project.height === h ? 'selected' : ''}>${w} \u00D7 ${h}</option>`).join('');
      return `<h2>Layout</h2><p class="lead">Choose the element buttons, where the dock sits, the theme and the rendering resolution. The shell scene is rebuilt as you change them.</p>${issues()}`
        + group('Element buttons', GB.FEATURES.map((f) => swRow(f.title, 'layout.features.' + f.id, spec.layout.features[f.id], { hint: f.kind === 'view' ? 'Main view' : 'Opens beside or over the main view' })).join(''))
        + group('Dock', segRow('Position', 'layout.iconBar', spec.layout.iconBar, [['left', 'Left'], ['right', 'Right'], ['top', 'Top'], ['bottom', 'Bottom']]))
        + group('Appearance', segRow('Theme', 'layout.appearance', spec.layout.appearance, [['night', 'Night'], ['day', 'Day']], 'Palette, car artwork and switch pictures follow it'))
        + group('Display', `<div class="row stack"><label for="p-res">Rendering resolution</label><select class="sel" id="p-res" data-select="resolution">${res}</select></div>`);
    },
    view2d(spec, r) {
      const head = `<h2>2D view</h2><p class="lead">The selected camera fills the view on the left. The four camera buttons around the car on the shared vehicle panel open each camera.</p>${issues()}`;
      if (!r.on('view_2d')) return head + offNote('view_2d', '2D view');
      return head
        + group('Camera', segRow('Shown first', 'view2d.defaultCamera', spec.view2d.defaultCamera, [['front', 'Front'], ['rear', 'Rear'], ['left', 'Left'], ['right', 'Right']]))
        + group('Camera view size', numRow('Width', 'view2d.viewWidth', spec.view2d.viewWidth, { min: 640, max: 3840, step: 16, unit: 'px' })
          + numRow('Height', 'view2d.viewHeight', spec.view2d.viewHeight, { min: 360, max: 2160, step: 8, unit: 'px', hint: 'Exact pixels on the display, from the top left. The vehicle panel takes the rest of the width and the dock floats over the view' }))
        + group('Guidelines', swRow('Static, on the feed', 'view2d.staticGuidelines', spec.view2d.staticGuidelines, { hint: 'Vehicle width with bars at 1, 2 and 3 m' })
          + swRow('Dynamic, on the feed', 'view2d.dynamicGuidelines', spec.view2d.dynamicGuidelines, { hint: 'Follows the steering angle. Adds Vehicle.SteeringAngle' })
          + swRow('Dynamic, on the top view', 'view2d.topViewGuidelines', spec.view2d.topViewGuidelines, { hint: 'Ahead with the front camera, behind with the rear camera, by gear in the 3D view. Off for the side cameras' }))
        + group('Quick settings', swRow('Tune button on the view', 'view2d.quickSettings', spec.view2d.quickSettings !== false, { hint: (spec.view2d.staticGuidelines || spec.view2d.dynamicGuidelines ? 'Opens a panel over the camera image: guidelines on or off, and camera brightness' : 'Opens a panel over the camera image with the camera brightness') }));
    },
    view3d(spec, r) {
      const head = `<h2>3D view</h2><p class="lead">The car stands on a flat carpet inside a bowl that carries the four feeds. Drag the preview to set the starting camera. The eight buttons around the car swing the view to that angle.</p>${issues()}`;
      if (!r.on('view_3d')) return head + offNote('view_3d', '3D view');
      const v = spec.view3d;
      return head
        + group('Carpet', numRow('Width', 'view3d.carpetWidth', v.carpetWidth, { min: 2, max: 6, step: 0.1, unit: 'm', slider: true }) + numRow('Length', 'view3d.carpetLength', v.carpetLength, { min: 4, max: 9, step: 0.1, unit: 'm', slider: true }))
        + group('Bowl', numRow('Floor radius', 'view3d.bowlRadius', v.bowlRadius, { min: 2.5, max: 7, step: 0.1, unit: 'm', slider: true }) + numRow('Wall height', 'view3d.bowlHeight', v.bowlHeight, { min: 1, max: 5, step: 0.1, unit: 'm', slider: true }))
        + group('Starting camera', numRow('Orbit', 'view3d.yaw', v.yaw, { min: -180, max: 180, step: 1, unit: '\u00B0', slider: true }) + numRow('Elevation', 'view3d.elevation', v.elevation, { min: 12, max: 85, step: 1, unit: '\u00B0', slider: true }))
        + group('Guideline', swRow('Dynamic guideline on the bowl floor', 'view3d.guidelines', v.guidelines, { hint: 'Follows the steering angle and the gear. Adds Vehicle.SteeringAngle' }));
    },
    mirrors(spec, r) {
      const m = spec.mirrors;
      return `<h2>Mirror views</h2><p class="lead">The around view mirror is a rear band that floats over one edge of the view. The blind view mirror is a window with the side camera.</p>${issues()}`
        + group('Around view mirror', swRow('Generate this feature', 'layout.features.around_mirror', r.on('around_mirror'))
          + (r.on('around_mirror') ? segRow('Edge', 'mirrors.aroundPosition', m.aroundPosition, [['top', 'Top'], ['bottom', 'Bottom']])
            + segRow('Opens on', 'mirrors.aroundTrigger', m.aroundTrigger, [['reverse', 'Reverse gear'], ['button', 'Button'], ['always', 'Always']], m.aroundTrigger === 'reverse' ? 'Adds Vehicle.Gear' : '') : ''))
        + group('Blind view mirror', swRow('Generate this feature', 'layout.features.blind_mirror', r.on('blind_mirror'))
          + (r.on('blind_mirror') ? '<div class="row"><span class="lbl">Opens on<small>The side of the active turn indicator. Adds Vehicle.TurnIndicator</small></span><span class="badge plain">Indicator</span></div>' : ''));
    },
    behavior(spec, r) {
      const b = spec.behavior;
      return `<h2>Open and close</h2><p class="lead">When the surround view comes up and when it leaves the display. Closed, the shell shows a standby screen. Try it with the gear, speed and early camera controls under the preview.</p>${issues()}`
        + group('Opens', swRow('In reverse gear', 'behavior.openOnReverse', b.openOnReverse, { hint: 'Comes up on the rear camera. Adds Vehicle.Gear' })
          + '<div class="row"><span class="lbl">By hand<small>ViewState.open_view(), from a hard key or the standby button</small></span><span class="badge plain">Always</span></div>')
        + group('Closes', swRow('Above a speed', 'behavior.closeAboveSpeed', b.closeAboveSpeed, { hint: 'Stays open in reverse. Adds Vehicle.Speed' })
          + (b.closeAboveSpeed ? numRow('Closing speed', 'behavior.closeSpeed', b.closeSpeed, { min: 5, max: 60, step: 1, unit: 'km/h' }) : ''))
        + group('Early rear camera', r.anyCamera ? swRow('Generate this feature', 'behavior.earlyRvc', b.earlyRvc, { hint: 'While Camera.EarlyRvc is true, the rear camera is all the display shows: no dock, no vehicle panel, no top view, no guidelines' })
          + (r.early ? segRow('Image', 'behavior.earlyRvcFit', b.earlyRvcFit, [['fill', 'Fill the display'], ['whole', 'Whole image']], b.earlyRvcFit === 'whole' ? 'All of the camera image, with black beside it on a wider display' : 'Covers the display. On a display wider than the image this crops it, mostly from the top')
            + `<button type="button" class="link" data-file="features/early_rvc/early_rvc.tscn">features/early_rvc/early_rvc.tscn</button>` : '')
          : '<p class="sub">No camera feature is on, so there is nothing to show early.</p>');
    },
    signals(spec, r) {
      const groups = GB.CATALOG.map((g) => {
        const active = r.groups.find((x) => x.id === g.id);
        const rows = g.signals.map((s) => {
          const key = g.id + '.' + s.id; const why = r.reasons[key];
          const type = s.type === 'enum' ? `enum ${s.enumName}` : s.type === 'texture' ? 'Texture2D' : s.type;
          const many = s.array ? ` \u00D7 ${s.count || g.index.values.length}` : '';
          return `<div class="sig"><button type="button" class="sw" id="s-${sid(key)}" role="switch" aria-checked="${r.has(key)}" aria-label="${esc(key)}" data-signal="${key}" ${why ? 'disabled' : ''}></button>`
            + `<span class="name">${esc(pascal(s.id))} ${why ? `<span class="badge" title="${esc([...new Set(why)].join(', '))}">Needed by ${esc(needed(why))}</span>` : ''}</span>`
            + `<span class="meta">${esc(type + many)}${s.unit ? ', ' + esc(s.unit) : ''}. ${esc(s.doc)} Source: ${esc(s.source)}.</span></div>`;
        }).join('');
        const file = `common/signals/${g.file}`;
        const head = active ? `<button type="button" class="link" data-file="${file}">${file}</button>` : '<p class="sub">No signal picked, so no file is written.</p>';
        return group(`<code>${g.cls}</code>`, head + rows, active ? `${active.signals.length} of ${g.signals.length}` : 'off');
      }).join('');
      return `<h2>Signals</h2><p class="lead">Every incoming value is a typed property on a C# data class, one class per group, each in its own file. Scenes stay in GDScript and read them through the SignalHub autoload.</p>${issues()}${groups}`;
    },
    features(spec, r) {
      const cards = GB.FEATURES.map((f) => {
        if (!r.on(f.id)) return group(f.title, '<p class="sub off">Off in Layout.</p>', 'off');
        const scene = `features/${f.id}/${f.id}.tscn`; const list = reads(f.id); const docs = spec.attachments[f.id] || [];
        return group(f.title,
          `<button type="button" class="link" data-file="${scene}">${scene}</button>`
          + `<p class="sub" style="margin-top:6px">Reads</p><div class="chips">${list.length ? list.map((k) => `<span class="badge plain">${csKey(k)}</span>`).join('') : '<span class="off">No vehicle signals</span>'}</div>`
          + swRow('Own export pack', 'packs.' + f.id, spec.packs[f.id], { hint: `build/packs/${f.id}.pck` })
          + `<div class="attach">${docs.map((d, i) => `<span class="doc"><span>${esc(d.name)}</span><button type="button" data-detach="${f.id}" data-index="${i}" aria-label="Remove ${esc(d.name)}">\u00D7</button></span>`).join('')}`
          + `<label class="filebtn">Attach PRD, doc or image<input type="file" multiple data-attach="${f.id}" aria-label="Attach files to ${f.title}"></label></div>`,
          f.kind === 'view' ? 'view' : 'overlay');
      }).join('') + (r.early ? group('Early rear camera',
        '<button type="button" class="link" data-file="features/early_rvc/early_rvc.tscn">features/early_rvc/early_rvc.tscn</button>'
        + '<p class="sub" style="margin-top:6px">Reads</p><div class="chips"><span class="badge plain">Camera.EarlyRvc</span><span class="badge plain">Camera.Feed</span><span class="badge plain">Camera.Fault</span></div>'
        + '<p class="sub" style="margin-top:8px">Stays in the base project, because it has to be there before any pack loads.</p>', 'layer') : '');
      return `<h2>Features</h2><p class="lead">Each feature is its own scene. It may reference its own folder and common/, nothing else, so it exports alone. Attached files travel in docs/ with the project.</p>${issues()}${cards}`;
    },
  };

  function issues() {
    const list = state.gen.issues;
    return list.length ? `<ul class="issues">${list.map((i) => `<li data-level="${i.level}">${esc(i.text)}</li>`).join('')}</ul>` : '';
  }

  function renderInspector() {
    const host = $('#insp'); const active = document.activeElement && host.contains(document.activeElement) ? document.activeElement.id : '';
    const top = host.scrollTop;
    host.innerHTML = INSPECT[state.section](state.spec, state.gen.resolved);
    host.scrollTop = top;
    if (active) { const el = document.getElementById(active); if (el) el.focus({ preventScroll: true }); }
  }

  /* ------------------------------------------------------------ mock values */

  function renderSim() {
    const h = state.gen.resolved.has, sim = state.sim; const parts = [];
    const any = ['vehicle.speed', 'vehicle.gear', 'vehicle.steering_angle', 'vehicle.turn_indicator', 'camera.fault'].some(h);
    if (any) parts.push(`<button type="button" class="btn small" id="play" aria-pressed="${sim.playing}">${sim.playing ? 'Pause mock timeline' : 'Play mock timeline'}</button>`);
    const segc = (key, label, opts) => `<div class="ctl"><span class="lbl">${label}</span><div class="seg" role="group" aria-label="${label}">${opts.map(([v, l]) => `<button type="button" data-sim-set="${key}" data-value="${v}" aria-pressed="${String(sim[key]) === String(v)}">${l}</button>`).join('')}</div></div>`;
    if (h('vehicle.steering_angle')) parts.push(`<div class="ctl"><label for="sim-steer">SteeringAngle</label><input type="range" id="sim-steer" data-sim="steering" min="-400" max="400" step="5" value="${sim.steering}"><output id="o-steering">${sim.steering}\u00B0</output></div>`);
    if (h('vehicle.gear')) parts.push(segc('gear', 'Gear', [['PARK', 'P'], ['REVERSE', 'R'], ['NEUTRAL', 'N'], ['DRIVE', 'D']]));
    if (h('vehicle.turn_indicator')) parts.push(segc('indicator', 'TurnIndicator', [['LEFT', 'Left'], ['OFF', 'Off'], ['RIGHT', 'Right']]));
    if (h('vehicle.speed')) parts.push(`<div class="ctl"><label for="sim-speed">Speed</label><input type="range" id="sim-speed" data-sim="speed" min="0" max="60" step="1" value="${sim.speed}"><output id="o-speed">${Math.round(sim.speed)} km/h</output></div>`);
    if (h('camera.fault')) parts.push(`<div class="ctl"><label for="sim-fault">Fault</label><select class="sel" id="sim-fault" data-sim="fault" style="height:28px">${['None', ...PV.CAM_LABEL].map((l, i) => `<option value="${i - 1}" ${sim.fault === i - 1 ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`);
    if (h('camera.early_rvc')) parts.push(segc('early', 'EarlyRvc', [['false', 'Off'], ['true', 'On']]));
    $('#sim').innerHTML = parts.join('') || '<span class="off">No signal is read yet. Pick signals to try mock values.</span>';
  }
  function syncSim() {
    const sim = state.sim; const set = (id, v) => { const el = document.getElementById(id); if (el && el.value !== String(v)) el.value = v; };
    set('sim-steer', sim.steering); set('sim-speed', sim.speed); set('sim-fault', sim.fault);
    const o1 = $('#o-steering'); if (o1) o1.textContent = `${sim.steering}\u00B0`;
    const o2 = $('#o-speed'); if (o2) o2.textContent = `${Math.round(sim.speed)} km/h`;
    $$('#sim [data-sim-set]').forEach((b) => b.setAttribute('aria-pressed', String(String(sim[b.dataset.simSet]) === b.dataset.value)));
  }
  function setGear(gear) {
    const r = state.gen.resolved, ui = state.ui;
    if (gear !== state.sim.gear && r.has('vehicle.gear') && r.on('view_2d')) ui.cam = gear === 'REVERSE' ? 1 : 0;
    // ViewState: reverse gear opens the view on the rear camera
    if (gear === 'REVERSE' && gear !== state.sim.gear && r.behavior.openOnReverse) {
      ui.open = true;
      if (r.on('view_2d') && ui.view !== 'view_2d') { ui.view = 'view_2d'; ui.rebuild = true; }
    }
    state.sim.gear = gear;
  }
  let raf = 0, last = 0;
  function tick(now) {
    if (!state.sim.playing) return;
    const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
    // the same trip as MockPlayer: reversing out of a bay, creeping forward, driving off
    const sim = state.sim; sim.t = (sim.t + dt) % 36; const t = sim.t; const rev = t < 10;
    sim.early = state.gen.resolved.early && t < 2.5;
    sim.speed = Math.round((rev ? 3 : t < 30 ? 6 + 5 * Math.sin(t * 0.8) : 6 + (t - 30) * 3.2) * 10) / 10;
    setGear(rev ? 'REVERSE' : 'DRIVE');
    sim.steering = Math.round(260 * Math.sin(t * Math.PI / 4) / 5) * 5;
    sim.indicator = t >= 12 && t < 15 ? 'LEFT' : t >= 22 && t < 25 ? 'RIGHT' : 'OFF';
    sim.fault = t >= 17.5 && t < 19.5 ? 2 : -1;
    syncSim(); paintPreview();
    raf = requestAnimationFrame(tick);
  }
  function setPlaying(on) {
    state.sim.playing = on && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (on && !state.sim.playing) toast('Reduced motion is on, so the timeline stays paused. Use the controls instead.');
    cancelAnimationFrame(raf);
    if (state.sim.playing) { last = performance.now(); raf = requestAnimationFrame(tick); }
    renderSim(); paintPreview();
  }

  /* ------------------------------------------------------------ preview */

  function layoutScreen() {
    const spec = state.spec, W = spec.project.width, H = spec.project.height;
    const body = $('#view-body'), cs = getComputedStyle(body);
    const availW = body.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const availH = body.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const phone = window.matchMedia('(max-width: 900px)').matches;
    let k = phone ? Math.max(availW / W, Math.min(240, window.innerHeight * 0.36) / H) : Math.min(availW / W, availH / H);
    if (!(k > 0.04)) k = 0.04;
    const w = Math.floor(W * k), h = Math.floor(H * k);
    $('#frame').style.width = w + 'px';
    const wrap = $('#screen-wrap'); wrap.style.width = w + 'px'; wrap.style.height = h + 'px';
    const screen = $('#screen'); screen.style.width = W + 'px'; screen.style.height = H + 'px'; screen.style.transform = `scale(${w / W})`;
    state.scale = w / W;
    $('#dim-x').textContent = `${W} px`; $('#dim-y').textContent = `${H} px`;
    $('#scale-note').textContent = `${Math.round(state.scale * 100)}% scale`;
  }
  function viewNote() {
    const ui = state.ui, r = state.gen.resolved; const f = r.features.find((x) => x.id === ui.view);
    const extra = [ui.visible.around_mirror && 'around view mirror open', ui.visible.blind_mirror && 'blind view mirror open'].filter(Boolean);
    let text = f ? f.title : 'No main view';
    if (ui.view === 'view_2d') text += `, ${PV.CAM_LABEL[ui.cam].toLowerCase()} camera`;
    if (r.early && state.sim.early) { $('#view-note').textContent = 'Early rear camera, everything else hidden'; return; }
    if (ui.open === false) { $('#view-note').textContent = 'Closed, standby screen'; return; }
    $('#view-note').textContent = [text, ...extra].join(', ');
  }
  function buildPreview() { deriveUi(); layoutScreen(); PV.build($('#screen'), state.spec, state.gen.resolved, state.ui); paintPreview(); }
  function paintPreview() {
    if (state.ui.rebuild) { state.ui.rebuild = false; return buildPreview(); }
    deriveUi(); PV.paint($('#screen'), state.spec, state.gen.resolved, state.ui, state.sim); viewNote();
  }

  /* ------------------------------------------------------------ files */

  function renderFilesNote() {
    const n = state.gen.files.length, c = state.changed.size;
    $('#files-note').textContent = `${n} files` + (c ? `, ${c} just changed` : `, built and run headless on Godot ${VERIFIED} .NET`);
  }
  function renderTree() {
    const files = state.gen.files; const rows = []; let prev = [];
    files.forEach((f) => {
      const parts = f.path.split('/'), dirs = parts.slice(0, -1); let same = 0;
      while (same < dirs.length && same < prev.length && dirs[same] === prev[same]) same++;
      for (let d = same; d < dirs.length; d++) rows.push(`<div class="dir" style="padding-left:${6 + d * 14}px">${esc(dirs[d])}/</div>`);
      rows.push(`<button type="button" data-file="${esc(f.path)}" title="${esc(f.note || '')}" ${f.path === state.file ? 'aria-current="true"' : ''} style="padding-left:${6 + dirs.length * 14}px"><span>${esc(parts[parts.length - 1])}</span>${state.changed.has(f.path) ? '<span class="dot" title="Changed by your last edit"></span>' : ''}</button>`);
      prev = dirs;
    });
    $('#tree').innerHTML = rows.join('');
    $('#file-select').innerHTML = files.map((f) => `<option value="${esc(f.path)}" ${f.path === state.file ? 'selected' : ''}>${state.changed.has(f.path) ? '\u25CF ' : ''}${esc(f.path)}</option>`).join('');
  }
  function renderCode(force) {
    const f = state.gen.files.find((x) => x.path === state.file);
    if (!f) return;
    $('#code-path').textContent = f.path;
    if (f.attachment) { $('#code-meta').textContent = 'attached file'; $('#code').innerHTML = '<span class="ln" data-n="1"><span class="tx">Your attached file is copied here as it is.</span></span>'; state.shown = null; return; }
    if (f.asset) {
      const data = (window.GB_ASSETS || {})[f.asset] || ''; const kb = Math.round(data.length * 0.75 / 1024);
      $('#code-meta').textContent = `${kb} KB${f.note ? ', ' + f.note : ''}`;
      $('#code').innerHTML = /\.jpg$/.test(f.path) ? `<img class="asset" alt="${esc(f.note || f.path)}" src="data:image/jpeg;base64,${data}">`
        : f.asset.endsWith('.txt') ? highlight(f.path, atob(data)) : '<span class="ln" data-n="1"><span class="tx">Binary file, copied into the project as it is.</span></span>';
      state.shown = null; return;
    }
    if (!force && state.shown && state.shown.path === f.path && state.shown.content === f.content) return;
    const lines = f.content ? f.content.replace(/\n$/, '').split('\n').length : 0;
    $('#code-meta').textContent = `${lines} lines${f.note ? ', ' + f.note : ''}`;
    $('#code').innerHTML = f.content ? highlight(f.path, f.content) : '<span class="ln" data-n="1"><span class="tx">(empty file)</span></span>';
    if (!state.shown || state.shown.path !== f.path) $('#code').scrollTop = 0;
    state.shown = { path: f.path, content: f.content };
  }
  function selectFile(path, reveal) {
    if (!state.gen.files.some((f) => f.path === path)) return;
    state.file = path; renderTree(); renderCode();
    if (reveal && window.matchMedia('(max-width: 900px)').matches) $('.files').scrollIntoView({ behavior: 'auto', block: 'start' });
  }
  function renderFiles() {
    const files = state.gen.files;
    if (!files.some((f) => f.path === state.file)) state.file = (files.find((f) => f.path === 'project.godot') || files[0]).path;
    renderFilesNote(); renderTree(); renderCode();
  }

  /* ------------------------------------------------------------ update loop */

  function persist() { try { localStorage.setItem(KEY, JSON.stringify(state.spec)); } catch (e) { /* storage is optional */ } }
  function update(opt = {}) {
    regenerate(); persist();
    renderTop(); renderNav();
    if (opt.inspector !== false) renderInspector();
    renderSim(); renderFiles(); buildPreview();
  }
  function setSection(id) {
    state.section = id;
    const r = state.gen.resolved, ui = state.ui;
    if (id === 'view2d' && r.on('view_2d')) ui.view = 'view_2d';
    if (id === 'view3d' && r.on('view_3d')) ui.view = 'view_3d';
    ui.pins.around_mirror = id === 'mirrors'; ui.pins.blind_mirror = id === 'mirrors';
    const want = SECTIONS.find((s) => s.id === id).file;
    if (state.gen.files.some((f) => f.path === want)) state.file = want;
    renderNav(); renderInspector(); renderFiles(); buildPreview();
    const insp = $('#insp'); insp.scrollTop = 0;
  }

  /* ------------------------------------------------------------ download */

  async function download() {
    const r = state.gen.resolved;
    if (state.gen.issues.some((i) => i.level === 'error')) { toast('Fix the problem listed in the inspector first.'); return; }
    if (!window.JSZip) { toast('The zip library did not load. Copy files from the code panel instead.'); return; }
    const zip = new window.JSZip(); const root = r.name + '/';
    state.gen.files.forEach((f) => {
      if (f.attachment) { const blob = (state.blobs[f.feature] || {})[f.name]; if (blob) zip.file(root + f.path, blob); }
      else if (f.asset) zip.file(root + f.path, (window.GB_ASSETS || {})[f.asset] || '', { base64: true });
      else zip.file(root + f.path, f.content);
    });
    const blob = await zip.generateAsync({ type: 'blob' });
    const filename = r.name + '.zip';
    const framed = !!(window.claude && window.claude.use);
    let saver = state.saver;
    if (!saver && framed) { try { saver = await Promise.race([window.claude.use('downloads'), new Promise((res) => setTimeout(() => res(null), 5000))]); } catch (e) { saver = null; } }
    if (saver) {
      try { await saver.save({ filename, data: blob }); toast(`Saved ${filename}`); }
      catch (e) { toast(e && e.code === 'declined' ? 'Download cancelled.' : e && e.code === 'rate_limited' ? 'A save prompt is already open.' : 'This view cannot save files. Open the page in a browser to download.'); }
      return;
    }
    if (framed) { toast('Downloads are not available in this view. Copy files from the code panel, or open the page in a browser.'); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    toast(`Download started: ${filename}`);
  }

  /* ------------------------------------------------------------ events */

  document.addEventListener('click', (e) => {
    const t = e.target.closest('button, [data-file]'); if (!t) return;
    const d = t.dataset;
    if (d.nav) return setSection(d.nav);
    if (d.toggle) { setPath(state.spec, d.toggle, !getPath(state.spec, d.toggle)); return update(); }
    if (d.signal) { state.spec.signals[d.signal] = !state.spec.signals[d.signal]; return update(); }
    if (d.set) {
      setPath(state.spec, d.set, d.value);
      if (d.set === 'view2d.defaultCamera') state.ui.cam = PV.CAMS.indexOf(d.value);
      return update();
    }
    if (d.file) return selectFile(d.file, true);
    if (d.detach) { const list = state.spec.attachments[d.detach]; const gone = list.splice(Number(d.index), 1)[0]; if (gone && state.blobs[d.detach]) delete state.blobs[d.detach][gone.name]; return update(); }
    if (d.simSet) { if (d.simSet === 'gear') setGear(d.value); else state.sim[d.simSet] = d.simSet === 'early' ? d.value === 'true' : d.value; syncSim(); return paintPreview(); }
    if (t.id === 'play') return setPlaying(!state.sim.playing);
    if (t.id === 'download') return download();
    if (t.id === 'copy') {
      const f = state.gen.files.find((x) => x.path === state.file);
      if (!f || f.attachment || f.asset) return;
      try { navigator.clipboard.writeText(f.content).then(() => toast(`Copied ${f.path}`), () => toast('Copy was blocked. Select the text instead.')); } catch (err) { toast('Copy was blocked. Select the text instead.'); }
      return;
    }
    // inside the previewed HMI
    if (d.hmi) {
      const f = GB.FEATURES.find((x) => x.id === d.hmi);
      if (f.kind === 'view') { state.ui.view = f.id; state.ui.quick = false; return buildPreview(); }
      state.ui.pins[f.id] = !state.ui.visible[f.id];
      if (!state.ui.pins[f.id] && state.ui.visible[f.id] && f.id === 'blind_mirror') { state.sim.indicator = 'OFF'; syncSim(); }
      return paintPreview();
    }
    if (d.cam !== undefined) { state.ui.cam = Number(d.cam); return paintPreview(); }
    if (d.hmiQuick === 'toggle') { state.ui.quick = !state.ui.quick; return paintPreview(); }
    if (d.hmiQuick === 'guides') {
      const flags = state.ui.flags; const on = flags.static_guidelines !== false || flags.dynamic_guidelines !== false;
      flags.static_guidelines = !on; flags.dynamic_guidelines = !on; return paintPreview();
    }
    if (d.hmiOpen) { if (state.ui.canOpen) state.ui.open = true; return paintPreview(); }
    if (d.angle !== undefined) return snapToAngle(Number(d.angle));
    if (d.hmiFlag) {
      if (d.hmiFlag === 'mock') { setPlaying(!state.sim.playing); return buildPreview(); }
      state.ui.flags[d.hmiFlag] = state.ui.flags[d.hmiFlag] === false; return buildPreview();
    }
  });

  document.addEventListener('input', (e) => {
    const t = e.target, d = t.dataset;
    if (d.num) {
      let v = parseFloat(t.value); if (!isFinite(v)) return;
      v = Math.min(parseFloat(t.max), Math.max(parseFloat(t.min), v));
      setPath(state.spec, d.num, v);
      $$(`[data-num="${d.num}"]`).forEach((el) => { if (el !== t) el.value = v; });
      if (d.num === 'view3d.yaw') state.ui.orbit.yaw = v;
      if (d.num === 'view3d.elevation') state.ui.orbit.elevation = v;
      return update({ inspector: false });
    }
    if (d.text) { setPath(state.spec, d.text, t.value); return update({ inspector: false }); }
    if (d.sim && t.type === 'range') { state.sim[d.sim] = Number(t.value); syncSim(); return paintPreview(); }
    if ('hmiBrightness' in d) { state.ui.brightness = Number(t.value); return paintPreview(); }
  });

  document.addEventListener('change', (e) => {
    const t = e.target, d = t.dataset;
    if (d.num) { let v = parseFloat(t.value); if (!isFinite(v)) v = getPath(state.spec, d.num); t.value = Math.min(parseFloat(t.max), Math.max(parseFloat(t.min), v)); return; }
    if (d.select === 'resolution') { const [w, h] = t.value.split('x').map(Number); state.spec.project.width = w; state.spec.project.height = h; return update(); }
    if (d.sim && t.tagName === 'SELECT') { state.sim[d.sim] = Number(t.value); return paintPreview(); }
    if (t.id === 'file-select') return selectFile(t.value);
    if (d.attach) {
      const list = state.spec.attachments[d.attach]; state.blobs[d.attach] = state.blobs[d.attach] || {};
      Array.from(t.files || []).forEach((file) => {
        const name = file.name.replace(/[^\w.\- ()]/g, '_').slice(0, 80) || 'file';
        if (!list.some((a) => a.name === name)) list.push({ name, size: file.size });
        state.blobs[d.attach][name] = file;
      });
      t.value = ''; return update();
    }
  });

  // a view angle button swings the 3D preview there from wherever it was dragged to, as the generated view does
  let snap = 0;
  function snapToAngle(index) {
    cancelAnimationFrame(snap);
    const o = state.ui.orbit; const fromYaw = o.yaw, fromElevation = o.elevation;
    const turn = (((180 - index * 45 - fromYaw) + 180) % 360 + 360) % 360 - 180; const rise = state.spec.view3d.elevation - fromElevation;
    const started = performance.now(); state.ui.angle = index;
    const step = (now) => {
      const t = Math.min(1, (now - started) / 350), ease = 1 - Math.pow(1 - t, 3);
      o.yaw = ((fromYaw + turn * ease + 180) % 360 + 360) % 360 - 180; o.elevation = fromElevation + rise * ease;
      paintPreview();
      if (t < 1) snap = requestAnimationFrame(step);
    };
    snap = requestAnimationFrame(step);
  }

  // drag to orbit in the 3D preview; the release writes the starting camera into the spec
  let drag = null;
  document.addEventListener('pointerdown', (e) => {
    const el = e.target.closest && e.target.closest('.hmi-3d'); if (!el) return;
    cancelAnimationFrame(snap); state.ui.angle = -1;
    drag = { x: e.clientX, y: e.clientY, yaw: state.ui.orbit.yaw, elevation: state.ui.orbit.elevation, id: e.pointerId };
    try { el.setPointerCapture(e.pointerId); } catch (err) { /* capture is optional */ }
  });
  document.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const k = state.scale || 1; let yaw = drag.yaw - (e.clientX - drag.x) / k * 0.3;
    yaw = ((yaw + 180) % 360 + 360) % 360 - 180;
    state.ui.orbit.yaw = yaw; state.ui.orbit.elevation = Math.min(85, Math.max(12, drag.elevation + (e.clientY - drag.y) / k * 0.2));
    paintPreview();
  });
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null;
    state.spec.view3d.yaw = Math.round(state.ui.orbit.yaw); state.spec.view3d.elevation = Math.round(state.ui.orbit.elevation);
    update({ inspector: state.section === 'view3d' });
  };
  document.addEventListener('pointerup', endDrag); document.addEventListener('pointercancel', endDrag);

  /* ------------------------------------------------------------ boot */

  let started = false;
  function start(data) {
    if (started) return; started = true;
    let saved = data && data.spec;
    if (!saved) { try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { saved = null; } }
    merge(state.spec, saved);
    GB.FEATURES.forEach((f) => { state.spec.attachments[f.id] = []; });
    if (data && SECTIONS.some((s) => s.id === data.section)) state.section = data.section;
    if (data && typeof data.file === 'string') state.file = data.file;
    state.ui.cam = Math.max(0, PV.CAMS.indexOf(state.spec.view2d.defaultCamera));
    state.ui.orbit = { yaw: state.spec.view3d.yaw, elevation: state.spec.view3d.elevation };
    update();
    const observer = window.ResizeObserver ? new ResizeObserver(() => { layoutScreen(); paintPreview(); }) : null;
    if (observer) observer.observe($('#view-body')); else window.addEventListener('resize', () => { layoutScreen(); paintPreview(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => paintPreview());
    PV.onready = () => paintPreview();
    if (window.claude && window.claude.use) window.claude.use('downloads').then((s) => { state.saver = s; }, () => {});
    const hot = window.claude && window.claude.hot;
    if (hot && hot.snapshot) hot.snapshot(() => ({ spec: state.spec, section: state.section, file: state.file }));
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.ready) { hot.ready(start); setTimeout(() => start({}), 1500); } else start((hot && hot.data) || {});
})();
