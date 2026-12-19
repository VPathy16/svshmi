/* Guided Builder preview: draws the generated HMI in the browser.
 * It mirrors what the generated Godot project shows: same layout units, same
 * palette, same mock frames, same guideline and bowl projection. */
(function () {
  'use strict';

  const GB = window.GB; const ASSETS = window.GB_ASSETS || {};
  const CAMS = ['front', 'rear', 'left', 'right'];
  const CAM_LABEL = ['Front', 'Rear', 'Left', 'Right'];
  const rgb = (c, a) => a === undefined ? `rgb(${c.map((v) => Math.round(v * 255)).join(',')})` : `rgba(${c.map((v) => Math.round(v * 255)).join(',')},${a})`;
  const RED = [1, 0.33, 0.33], AMBER = [1, 0.76, 0.26], GREEN = [0.3, 0.86, 0.56], PATH = [0.35, 0.62, 1];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const glyph = (svg) => svg.replace(/stroke="#ffffff"/, 'stroke="currentColor"').replace(/ width="\d+" height="\d+"/, '');
  const api = { onready: null };
  const loaded = (img) => { img.onload = () => { img.ready = true; if (api.onready) api.onready(); }; return img; };

  /* ---- mock camera frames: the same pictures the generated project ships ---- */
  const feeds = CAMS.map((name) => {
    const img = loaded(new Image()); const data = ASSETS[`feeds/${name}.jpg`];
    if (data) img.src = 'data:image/jpeg;base64,' + data;
    return img;
  });
  const carArt = {};
  function carImage(appearance) {
    if (!carArt[appearance]) { carArt[appearance] = loaded(new Image()); carArt[appearance].src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(GB.carTopSvg(appearance)); }
    return carArt[appearance];
  }

  function fit(cv) {
    const w = Math.max(2, cv.clientWidth), h = Math.max(2, cv.clientHeight);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
    return { g, w, h };
  }

  /* ---- CameraView._draw ---- */
  function drawFeed(cv, cam, opt) {
    const { g, w, h } = fit(cv);
    g.fillStyle = '#0d0f13'; g.fillRect(0, 0, w, h);
    const src = feeds[cam];
    // ViewSettings.camera_brightness, as CameraView applies it
    cv.style.filter = opt.fault || !opt.brightness || opt.brightness === 1 ? '' : `brightness(${opt.brightness})`;
    if (opt.fault) {
      g.fillStyle = 'rgb(255,168,163)'; g.font = `500 ${Math.min(opt.fontSize, h * 0.16)}px Manrope, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(`${CAM_LABEL[cam]} camera unavailable`, w / 2, h / 2);
      return;
    }
    if (!src.ready) return;
    const zoom = Math.max(w / src.naturalWidth, h / src.naturalHeight); const sw = w / zoom, sh = h / zoom;
    g.save(); if (opt.mirrored) { g.translate(w, 0); g.scale(-1, 1); }
    g.drawImage(src, (src.naturalWidth - sw) * 0.5, (src.naturalHeight - sh) * (opt.focusY === undefined ? 0.5 : opt.focusY), sw, sh, 0, 0, w, h); g.restore();
  }

  /* ---- GuidelineOverlay ---- */
  function pathPoint(wheel, offset, travelled, wheelbase) {
    if (Math.abs(wheel) < 0.004) return [offset, travelled];
    const radius = wheelbase / Math.tan(wheel); const swept = travelled / radius;
    return [-radius + (radius + offset) * Math.cos(swept), (radius + offset) * Math.sin(swept)];
  }
  function drawGuidelines(cv, spec, sim, flags) {
    const { g, w, h } = fit(cv); const C = GB.CAMERA;
    const pitch = C.pitch * Math.PI / 180, near = 0.5, far = 3.0;
    const focal = Math.max(w, h * C.aspect) * 0.5 / Math.tan(C.fov * Math.PI / 360);
    const project = (x, y) => { const depth = y * Math.cos(pitch) + C.height * Math.sin(pitch); const down = C.height * Math.cos(pitch) - y * Math.sin(pitch); return [w * 0.5 + focal * x / depth, h * 0.5 + focal * down / depth]; };
    const half = spec.vehicle.width / 2;
    if (spec.view2d.staticGuidelines && flags.static_guidelines !== false) {
      const width = Math.max(3, h * 0.009);
      [[near, 1, RED], [1, 2, AMBER], [2, far, GREEN]].forEach(([a, b, color]) => {
        g.setLineDash([]); g.lineCap = 'round'; g.strokeStyle = rgb(color); g.lineWidth = width;
        [-1, 1].forEach((side) => { const p = project(side * half, a), q = project(side * half, b); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); });
        const l = project(-half, b), r = project(half, b);
        g.lineCap = 'butt'; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = Math.max(2, width * 0.34); g.setLineDash([width * 1.6, width * 1.6]);
        g.beginPath(); g.moveTo(l[0], l[1]); g.lineTo(r[0], r[1]); g.stroke();
      });
    }
    if (spec.view2d.dynamicGuidelines && flags.dynamic_guidelines !== false) {
      const wheel = (sim.steering / 15) * Math.PI / 180;
      g.setLineDash([]); g.lineCap = 'round'; g.lineWidth = Math.max(2, h * 0.007);
      [-1, 1].forEach((side) => {
        let prev = project(...pathPoint(wheel, side * half, near, spec.vehicle.wheelbase));
        for (let step = 1; step <= 24; step++) {
          const p = project(...pathPoint(wheel, side * half, near + (far - near) * step / 24, spec.vehicle.wheelbase));
          g.strokeStyle = rgb(PATH, 1 - 0.8 * step / 24); g.beginPath(); g.moveTo(prev[0], prev[1]); g.lineTo(p[0], p[1]); g.stroke(); prev = p;
        }
      });
    }
  }

  /* ---- CarTopView and the vehicle panel every view shares ---- */
  const BANDS = [0.4, 0.68, 0.96, 1.24], BAND_WIDTH = 0.17, ARC = 0.96, MARGIN = 2.1, RING = 1.72, SENSORS = 12;
  const PARKING_LIMITS = [0.55, 0.85, 1.15, 1.5], TRAFFIC_LIMITS = [3, 6, 10, 15], LEVELS = [RED, AMBER, GREEN, GREEN];
  const SIDE_CAMERAS = [0, 3, 1, 2];
  const SIDES = ['front', 'front right', 'right', 'rear right', 'rear', 'rear left', 'left', 'front left'];
  const mockDistance = (t, index) => Math.round((1 + 0.8 * Math.sin(t * 0.9 + index * 0.55)) * 20) / 20;
  const mockTraffic = (t, side) => Math.round(Math.max(1, 11 + 10 * Math.sin(t * Math.PI * 2 / 12 + side * 1.6)) * 2) / 2;
  const within = (limits, distance) => limits.findIndex((limit) => distance < limit);
  const topScale = (w, h, car) => Math.min(w / (car.width + MARGIN * 2), h / (car.length + MARGIN * 2));
  /** CarTopView.ring_point: where the button for one view angle sits, 0 ahead of the nose, then clockwise. */
  function ringPoint(index, w, h, car) {
    const hx = car.width / 2, hy = car.length / 2, unit = topScale(w, h, car);
    const sx = hx + RING, sy = hy + RING, cx = hx + 0.75, cy = hy + 0.45;
    const pt = [[0, -sy], [cx, -cy], [sx, 0], [cx, cy], [0, sy], [-cx, cy], [-sx, 0], [-cx, -cy]][index];
    return [w / 2 + pt[0] * unit, h / 2 + pt[1] * unit];
  }
  function nearest(sim) { let d = Infinity; for (let i = 0; i < SENSORS; i++) d = Math.min(d, mockDistance(sim.t, i)); return d; }
  function drawTop(cv, spec, sim, ui, r) {
    const { g, w, h } = fit(cv); const car = spec.vehicle, p = r.palette; const unit = topScale(w, h, car);
    const hx = car.width / 2, hy = car.length / 2; const X = (m) => w / 2 + m * unit, Y = (m) => h / 2 + m * unit;
    const cameras = ui.view === 'view_2d', angles = ui.view === 'view_3d'; const cam = cameras ? ui.cam : -1;
    const faulted = (side) => r.has('camera.fault') && sim.fault === side;
    const reverse = r.has('vehicle.gear') && sim.gear === 'REVERSE';
    // field of view of the selected camera
    if (cam >= 0 && !faulted(cam)) {
      const origin = [[0, -hy], [0, hy], [-hx, -0.2], [hx, -0.2]][cam], facing = [-Math.PI / 2, Math.PI / 2, Math.PI, 0][cam];
      const fan = g.createRadialGradient(X(origin[0]), Y(origin[1]), 0, X(origin[0]), Y(origin[1]), MARGIN * unit);
      fan.addColorStop(0, rgb(p.accent, 0.34)); fan.addColorStop(1, rgb(p.accent, 0));
      g.fillStyle = fan; g.beginPath(); g.moveTo(X(origin[0]), Y(origin[1])); g.arc(X(origin[0]), Y(origin[1]), MARGIN * unit, facing - 1, facing + 1); g.closePath(); g.fill();
    }
    // arcs on all four sides; the side of a camera with a fault stays blank
    const sonic = r.has('sensor.ultrasonic_distance'), traffic = r.has('sensor.cross_traffic_distance');
    if (sonic || traffic) {
      const centres = [[0, 0.25 - hy], [0, hy - 0.25], [0.25 - hx, 0], [hx - 0.25, 0]], facings = [-Math.PI / 2, Math.PI / 2, Math.PI, 0];
      const light = (cx, cy, band, from, to) => {
        if (band < 0) return;
        [[3, 0.1], [1.9, 0.2], [1, 1]].forEach(([k, alpha]) => { g.strokeStyle = rgb(LEVELS[band], alpha); g.lineWidth = BAND_WIDTH * unit * k; g.beginPath(); g.arc(cx, cy, (0.25 + BANDS[band]) * unit, Math.min(from, to), Math.max(from, to)); g.stroke(); });
      };
      g.lineCap = 'butt';
      for (let side = 0; side < 4; side++) {
        if (faulted(side)) continue;
        const cx = X(centres[side][0]), cy = Y(centres[side][1]), from = facings[side] - ARC, to = facings[side] + ARC;
        BANDS.forEach((d) => { g.strokeStyle = rgb(p.line); g.lineWidth = BAND_WIDTH * unit; g.beginPath(); g.arc(cx, cy, (0.25 + d) * unit, from, to); g.stroke(); });
        if (traffic) light(cx, cy, within(TRAFFIC_LIMITS, mockTraffic(sim.t, side)), from, to);
        if (sonic && side < 2) {
          const per = SENSORS / 2, slice = ARC * 2 / per, turn = side === 0 ? 1 : -1;
          for (let slot = 0; slot < per; slot++) { const start = facings[side] + (slot * slice - ARC) * turn; light(cx, cy, within(PARKING_LIMITS, mockDistance(sim.t, side * per + slot)), start, start + slice * turn); }
        }
      }
    }
    // predicted path: ahead with the front camera, behind with the rear camera, by gear in the 3D view
    if (spec.view2d.topViewGuidelines && r.has('vehicle.steering_angle') && ui.flags.top_view_guidelines !== false) {
      const mode = angles ? (reverse ? 1 : -1) : cam === 0 ? -1 : cam === 1 ? 1 : 0;
      if (mode !== 0 && !faulted(mode > 0 ? 1 : 0)) {
        const wheel = (sim.steering / 15) * Math.PI / 180; g.lineWidth = 3; g.lineCap = 'round';
        [-1, 1].forEach((side) => {
          let prev = null;
          for (let step = 0; step <= 14; step++) {
            const pt = pathPoint(wheel, side * hx, MARGIN * 0.8 * step / 14, car.wheelbase); const q = [X(pt[0]), Y(mode * (hy + pt[1]))];
            if (prev) { g.strokeStyle = rgb(PATH, 1 - 0.8 * (step - 1) / 14); g.beginPath(); g.moveTo(prev[0], prev[1]); g.lineTo(q[0], q[1]); g.stroke(); }
            prev = q;
          }
        });
      }
    }
    const art = carImage(spec.layout.appearance === 'day' ? 'day' : 'night');
    if (art.ready) g.drawImage(art, X(-hx * 1.06), Y(-hy * 1.06), hx * 2.12 * unit, hy * 2.12 * unit);
    if (r.has('body.door_open') && sim.t >= 22) {
      const hinge = [-hx, -hy * 0.2], tip = [hinge[0] - 0.62, hinge[1] + 0.5]; g.lineCap = 'round';
      [[12, 0.25], [5, 1]].forEach(([lw, alpha]) => { g.strokeStyle = rgb(RED, alpha); g.lineWidth = lw; g.beginPath(); g.moveTo(X(hinge[0]), Y(hinge[1])); g.lineTo(X(tip[0]), Y(tip[1])); g.stroke(); });
    }
  }

  /* ---- 3D view: the same bowl, camera rig and projection as the generated shader ---- */
  const three = { tried: false, ok: false };
  const VERT = 'varying vec3 carPoint; void main() { carPoint = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  const FRAG = `
    uniform sampler2D feedFront; uniform sampler2D feedRear; uniform sampler2D feedLeft; uniform sampler2D feedRight;
    uniform vec3 camOrigin[4]; uniform vec3 camRight[4]; uniform vec3 camUp[4]; uniform vec3 camForward[4]; uniform vec2 camLens[4]; uniform float camLive[4];
    uniform vec2 carHalf; uniform vec3 blindColor; uniform vec3 fadeColor; uniform float fadeFrom; uniform float fadeTo; uniform float brightness;
    varying vec3 carPoint;
    vec4 tap(sampler2D feed, vec3 origin, vec3 right, vec3 up, vec3 forward, vec2 lens, float live, vec3 point) {
      vec3 ray = point - origin; float depth = dot(ray, forward);
      if (depth <= 0.05) return vec4(0.0);
      vec2 plane = vec2(dot(ray, right), dot(ray, up)) / (depth * lens);
      float inside = min(1.0 - abs(plane.x), 1.0 - abs(plane.y));
      float weight = (smoothstep(0.0, 0.12, inside) + 0.003 * smoothstep(-0.7, 0.0, inside)) * live * depth / length(ray);
      if (weight <= 0.0) return vec4(0.0);
      return vec4(texture2D(feed, clamp(plane, -1.0, 1.0) * 0.5 + 0.5).rgb, 1.0) * weight;
    }
    float quarterLive(vec3 point) {
      float ahead = -point.z - carHalf.y; float behind = point.z - carHalf.y; float beside = abs(point.x) - carHalf.x;
      if (ahead >= beside && ahead >= behind) return camLive[0];
      if (behind >= beside) return camLive[1];
      return point.x < 0.0 ? camLive[2] : camLive[3];
    }
    void main() {
      vec4 sum = tap(feedFront, camOrigin[0], camRight[0], camUp[0], camForward[0], camLens[0], camLive[0], carPoint)
        + tap(feedRear, camOrigin[1], camRight[1], camUp[1], camForward[1], camLens[1], camLive[1], carPoint)
        + tap(feedLeft, camOrigin[2], camRight[2], camUp[2], camForward[2], camLens[2], camLive[2], carPoint)
        + tap(feedRight, camOrigin[3], camRight[3], camUp[3], camForward[3], camLens[3], camLive[3], carPoint);
      vec3 color = sum.a > 0.0 ? sum.rgb / sum.a * brightness : blindColor;
      if (quarterLive(carPoint) < 0.5) color = blindColor;
      gl_FragColor = vec4(mix(color, fadeColor, smoothstep(fadeFrom, fadeTo, carPoint.y)), 1.0);
    }`;
  /** CameraRig.mount: where each camera sits and its right, up and forward axes. */
  function mount(cam, car) {
    const C = GB.CAMERA; const hl = car.length / 2, hw = car.width / 2;
    const [origin, yawDeg, pitchDeg] = [
      [[0, C.height, -hl - C.outset], 0, C.pitch], [[0, C.height, hl + C.outset], 180, C.pitch],
      [[-hw - C.sideOutset, C.sideHeight, -C.sideAhead], 90, C.sidePitch], [[hw + C.sideOutset, C.sideHeight, -C.sideAhead], -90, C.sidePitch],
    ][cam];
    const yaw = yawDeg * Math.PI / 180, pitch = pitchDeg * Math.PI / 180; const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
    return { origin, right: [cy, 0, -sy], up: [-sp * sy, cp, -sp * cy], forward: [-cp * sy, -sp, -cp * cy] };
  }
  function carGeometry(T, length, width, paint) {
    const ST = 36, height = 1.44; const lerp = (a, b, t) => a + (b - a) * t;
    const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const GLASS = [0.07, 0.085, 0.1], HEAD = [0.96, 0.97, 1], TAIL = [0.72, 0.07, 0.07];
    const ring = (t) => {
      const z = (t - 0.5) * length; const ease = Math.sqrt(1 - Math.pow(1 - Math.min(Math.min(t, 1 - t) / 0.07, 1), 2));
      const half = width * 0.5 * (1 - 0.12 * Math.pow(Math.abs(2 * t - 1), 3)) * lerp(0.62, 1, ease);
      let sill = 0.2 + 0.1 * Math.pow(Math.abs(2 * t - 1), 6);
      let belt = t < 0.5 ? lerp(0.7, 0.93, smooth(0, 0.3, t)) : lerp(0.96, 0.86, smooth(0.86, 1, t));
      const middle = (sill + belt) * 0.5; sill = lerp(middle - 0.12, sill, ease); belt = lerp(middle + 0.14, belt, ease);
      const cabin = smooth(0.25, 0.41, t) * (1 - smooth(0.66, 0.9, t));
      const roof = lerp(belt + 0.03, height, cabin), roofHalf = lerp(half * 0.78, half * 0.7, cabin);
      const left = [[-half * 0.84, sill], [-half, sill + 0.16], [-half, lerp(sill + 0.16, belt, 0.7)], [-half * 0.96, belt], [-roofHalf, roof], [-roofHalf * 0.5, roof + 0.035 * cabin + 0.012]];
      const pts = left.map(([x, y]) => [x, y, z]); pts.push([0, roof + 0.045 * cabin + 0.018, z]);
      for (let i = left.length - 1; i >= 0; i--) pts.push([-left[i][0], left[i][1], z]);
      return pts;
    };
    const rings = []; for (let s = 0; s <= ST; s++) rings.push(ring(s / ST));
    const count = rings[0].length; const pos = [], col = [];
    const colour = (t, point) => { const m = Math.min(point, count - 2 - point); if (m === 3 && t > 0.3 && t < 0.86) return GLASS; if (m >= 4 && ((t > 0.27 && t < 0.41) || (t > 0.68 && t < 0.88))) return GLASS; if (m === 2 && t < 0.05) return HEAD; if (m === 2 && t > 0.95) return TAIL; return paint; };
    const tri = (verts, c) => verts.forEach((v) => { pos.push(v[0], v[1], v[2]); col.push(c[0], c[1], c[2]); });
    for (let s = 0; s < ST; s++) for (let pnt = 0; pnt < count - 1; pnt++) {
      const a = rings[s][pnt], b = rings[s][pnt + 1], c = rings[s + 1][pnt + 1], d = rings[s + 1][pnt];
      tri([a, b, c, a, c, d], colour((s + 0.5) / ST, pnt));
    }
    [0, ST].forEach((end) => {
      const rg = rings[end]; const centre = [0, 0, 0]; rg.forEach((v) => v.forEach((n, i) => { centre[i] += n / rg.length; }));
      for (let pnt = 0; pnt < count - 1; pnt++) tri([centre, rg[pnt + 1], rg[pnt]], paint);
    });
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
    return geo;
  }
  function init3d() {
    if (three.tried) return three.ok;
    three.tried = true;
    if (!window.THREE) return false;
    try {
      const T = window.THREE;
      three.renderer = new T.WebGLRenderer({ antialias: true, alpha: false });
      three.renderer.setPixelRatio(1);
      three.scene = new T.Scene(); three.scene.background = new T.Color(0x0b0d12);
      three.camera = new T.PerspectiveCamera(42, 2, 0.1, 200);
      three.scene.add(new T.AmbientLight(0xffffff, 0.7));
      const sun = new T.DirectionalLight(0xffffff, 1.0); sun.position.set(3, 8.5, 4.3); three.scene.add(sun);
      three.group = new T.Group(); three.scene.add(three.group);
      three.textures = feeds.map((img) => { const t = new T.Texture(img); t.minFilter = T.LinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = false; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return t; });
      const vec = (n) => Array.from({ length: 4 }, () => (n === 2 ? new T.Vector2() : new T.Vector3()));
      three.uniforms = {
        feedFront: { value: three.textures[0] }, feedRear: { value: three.textures[1] }, feedLeft: { value: three.textures[2] }, feedRight: { value: three.textures[3] },
        camOrigin: { value: vec(3) }, camRight: { value: vec(3) }, camUp: { value: vec(3) }, camForward: { value: vec(3) }, camLens: { value: vec(2) }, camLive: { value: [1, 1, 1, 1] }, carHalf: { value: new T.Vector2(0.95, 2.3) },
        blindColor: { value: new T.Color(0.07, 0.08, 0.1) }, fadeColor: { value: new T.Color() }, fadeFrom: { value: 0.8 }, fadeTo: { value: 2.6 }, brightness: { value: 1 },
      };
      three.bowlMaterial = new T.ShaderMaterial({ uniforms: three.uniforms, vertexShader: VERT, fragmentShader: FRAG, side: T.BackSide });
      three.dom = three.renderer.domElement; three.dom.className = 'hmi-gl';
      three.ok = true;
    } catch (e) { three.ok = false; }
    return three.ok;
  }
  function build3d(spec, palette) {
    const T = window.THREE; const v = spec.view3d, car = spec.vehicle;
    const key = JSON.stringify([v.carpetWidth, v.carpetLength, v.bowlRadius, v.bowlHeight, v.guidelines, car, spec.layout.appearance]);
    if (key === three.key) return;
    three.key = key;
    const grp = three.group;
    while (grp.children.length) { const c = grp.children.pop(); if (c.geometry) c.geometry.dispose(); }
    three.scene.background = new T.Color(...palette.world);
    // bowl: BowlMeshBuilder.build
    const rings = 28, segs = 72, floorR = v.bowlRadius, rimR = v.bowlRadius * 1.5; const pos = [], idx = [];
    for (let ring = 0; ring <= rings; ring++) for (let s = 0; s <= segs; s++) {
      const outward = ring / rings, angle = Math.PI * 2 * s / segs;
      let radius = floorR * Math.min(outward * 2, 1), lift = 0;
      if (outward > 0.5) { const climb = (outward - 0.5) * 2; radius = floorR + (rimR - floorR) * climb; lift = v.bowlHeight * climb * climb; }
      pos.push(Math.cos(angle) * radius, lift, Math.sin(angle) * radius);
    }
    const rowN = segs + 1;
    for (let ring = 0; ring < rings; ring++) for (let s = 0; s < segs; s++) { const c = ring * rowN + s; idx.push(c, c + rowN, c + 1, c + 1, c + rowN, c + rowN + 1); }
    const bowl = new T.BufferGeometry(); bowl.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); bowl.setIndex(idx);
    grp.add(new T.Mesh(bowl, three.bowlMaterial));
    const u = three.uniforms; const tanX = Math.tan(GB.CAMERA.fov * Math.PI / 360);
    for (let cam = 0; cam < 4; cam++) { const m = mount(cam, car); u.camOrigin.value[cam].set(...m.origin); u.camRight.value[cam].set(...m.right); u.camUp.value[cam].set(...m.up); u.camForward.value[cam].set(...m.forward); u.camLens.value[cam].set(tanX, tanX / GB.CAMERA.aspect); }
    u.carHalf.value.set(car.width / 2, car.length / 2);
    u.fadeColor.value.setRGB(...palette.world); u.fadeFrom.value = v.bowlHeight * 0.3; u.fadeTo.value = v.bowlHeight;
    // carpet
    const carpetColor = palette.surface.map((s, i) => s * 0.7 + palette.accent[i] * 0.3);
    const carpet = new T.Mesh(new T.PlaneGeometry(v.carpetWidth, v.carpetLength), new T.MeshBasicMaterial({ color: new T.Color(...carpetColor), transparent: true, opacity: 0.9, depthWrite: false }));
    carpet.rotation.x = -Math.PI / 2; carpet.position.y = 0.015; grp.add(carpet);
    // car: CarMeshBuilder.build
    grp.add(new T.Mesh(carGeometry(T, car.length, car.width, palette.paint), new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.5, roughness: 0.34, side: T.DoubleSide })));
    const tyre = new T.MeshStandardMaterial({ color: 0x0d0d0f, roughness: 0.9 });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { const wheel = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 0.24, 24), tyre); wheel.rotation.z = Math.PI / 2; wheel.position.set(sx * (car.width / 2 - 0.13), 0.34, sz * car.wheelbase / 2); grp.add(wheel); });
    // guideline: rebuilt on every paint from the steering angle and gear
    three.guide = v.guidelines ? new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: new T.Color(...GB.THEMES.night.accent), side: T.DoubleSide })) : null;
    if (three.guide) grp.add(three.guide);
  }
  /** view_3d.gd _build_guideline: the predicted path of both vehicle edges on the bowl floor. */
  function guideGeometry(T, spec, sim, r) {
    const car = spec.vehicle, v = spec.view3d; const wheel = (sim.steering / 15) * Math.PI / 180;
    const direction = r.has('vehicle.gear') && sim.gear === 'REVERSE' ? 1 : -1; const half = car.width / 2, bumper = car.length / 2;
    const length = Math.max(0.5, Math.min(2.5, v.bowlRadius - car.length / 2 - 0.2)); const pos = [], ends = [];
    const strip = (from, to, width) => {
      const dx = to[0] - from[0], dz = to[2] - from[2], len = Math.hypot(dx, dz) || 1; const ax = -dz / len * width / 2, az = dx / len * width / 2;
      const c = [[from[0] - ax, 0.03, from[2] - az], [from[0] + ax, 0.03, from[2] + az], [to[0] + ax, 0.03, to[2] + az], [to[0] - ax, 0.03, to[2] - az]];
      [0, 1, 2, 0, 2, 3].forEach((i) => pos.push(...c[i]));
    };
    [-1, 1].forEach((side) => {
      let prev = [side * half, 0.03, direction * bumper];
      for (let step = 1; step <= 16; step++) { const pt = pathPoint(wheel, side * half, length * step / 16, car.wheelbase); const next = [pt[0], 0.03, direction * (bumper + pt[1])]; strip(prev, next, 0.07); prev = next; }
      ends.push(prev);
    });
    strip(ends[0], ends[1], 0.05);
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    return geo;
  }
  function render3d(host, spec, r, sim, flags, orbit, brightness) {
    if (!init3d()) { host.innerHTML = '<div class="hmi-msg">The 3D preview needs WebGL, which this browser view does not offer. The generated 3D scene is unaffected.</div>'; return; }
    if (three.dom.parentNode !== host) host.appendChild(three.dom);
    const w = Math.max(2, host.clientWidth), h = Math.max(2, host.clientHeight);
    three.renderer.setSize(w, h, false); three.camera.aspect = w / h; three.camera.updateProjectionMatrix();
    build3d(spec, r.palette);
    feeds.forEach((img, cam) => { if (img.ready && !three.textures[cam].primed) { three.textures[cam].needsUpdate = true; three.textures[cam].primed = true; } three.uniforms.camLive.value[cam] = img.ready && sim.fault !== cam ? 1 : 0; });
    three.uniforms.brightness.value = brightness || 1;
    if (three.guide) { three.guide.geometry.dispose(); three.guide.geometry = guideGeometry(window.THREE, spec, sim, r); three.guide.visible = flags.guidelines_3d !== false; }
    const d = spec.view3d.bowlRadius * 3.4, e = orbit.elevation * Math.PI / 180, yaw = orbit.yaw * Math.PI / 180;
    three.camera.position.set(d * Math.cos(e) * Math.sin(yaw), d * Math.sin(e) + 0.6, d * Math.cos(e) * Math.cos(yaw)); three.camera.lookAt(0, 0.6, 0);
    three.renderer.render(three.scene, three.camera);
  }

  /* ---- shell: builds the HMI markup once per structure change, then paints ---- */
  function build(screen, spec, r, ui) {
    const H = spec.project.height; const u = H / 720; const p = r.palette; const view = ui.view; const lay = r.layout;
    const box = (b) => `left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px`;
    const pressed = (f) => f.kind === 'view' ? f.id === view : !!ui.visible[f.id];
    const button = (f) => `<button type="button" class="hmi-btn${f.kind === 'overlay' ? ' hmi-toggle' : ''}" data-hmi="${f.id}" aria-pressed="${pressed(f)}" title="${esc(f.title)}">${glyph(GB.ICONS[f.id])}<span>${esc(f.short)}</span></button>`;
    const settings = r.features.find((f) => f.id === 'settings');
    // the dock floats over one edge of the view, or sits in the band the view leaves free
    const dock = `<div class="hmi-dock${lay.floating ? ' glass' : ''}" style="${box(lay.dock)}">${r.features.filter((f) => f !== settings).map(button).join('')}${settings ? `<i class="hmi-gap"></i><i class="hmi-rule"></i>${button(settings)}` : ''}</div>`;
    // body: fills the view area. chrome: the view's own buttons and labels, kept clear of the floating dock
    let body = '', chrome = '';
    if (view === 'view_2d') {
      body = '<div class="hmi-view hmi-2d"><div class="hmi-feed"><canvas data-cv="feed"></canvas><canvas data-cv="guides"></canvas></div></div>';
      const guides = spec.view2d.staticGuidelines || spec.view2d.dynamicGuidelines;
      chrome = `<div class="hmi-tools"><button type="button" class="hmi-select" data-el="select" title="Next camera">${glyph(GB.ICONS.video)}<span data-el="camera"></span>${glyph(GB.themeArt(p, 1).chevron)}</button>`
        + (r.quick ? `<button type="button" class="hmi-tune" data-hmi-quick="toggle" data-el="tune" aria-pressed="${!!ui.quick}" title="Guidelines and brightness">${glyph(GB.ICONS.tune)}</button>` : '') + '</div>'
        + (r.quick ? `<div class="hmi-quick" data-el="quick" ${ui.quick ? '' : 'hidden'}>`
          + (guides ? '<button type="button" class="hmi-qrow" data-hmi-quick="guides" data-el="quick-guides" aria-pressed="true"><span>Guidelines</span><i></i></button>' : '')
          + `<label class="hmi-qrow"><span>Brightness</span><input type="range" data-hmi-brightness min="0.6" max="1.4" step="0.05" value="${ui.brightness || 1}" aria-label="Camera brightness"></label></div>` : '')
        + (r.has('sensor.ultrasonic_distance') ? '<div class="hmi-pill tr" data-el="nearest"></div>' : '');
    } else if (view === 'view_3d') {
      body = '<div class="hmi-view hmi-3d" data-el="gl"></div>'; chrome = '<div class="hmi-pill bl">Drag to orbit</div>';
    } else if (view === 'settings') {
      const row = (id, label, on) => `<button type="button" class="hmi-row" data-hmi-flag="${id}" aria-pressed="${on}"><span>${esc(label)}</span><i></i></button>`;
      const bright = r.anyCamera ? `<label class="hmi-slide"><span>Camera brightness</span><input type="range" data-hmi-brightness min="0.6" max="1.4" step="0.05" value="${ui.brightness || 1}" aria-label="Camera brightness"></label>` : '';
      chrome = `<div class="hmi-panel"><div class="hmi-title">Settings</div>${r.flags.map((f) => row(f.id, f.label, ui.flags[f.id] !== false)).join('')}${bright}${row('mock', 'Mock data', !!ui.playing)}</div>`;
    }
    const band = r.on('around_mirror') ? `<div class="hmi-band" data-pos="${spec.mirrors.aroundPosition}" style="left:${r.aroundBand.left * 100}%;right:${(1 - r.aroundBand.right) * 100}%" ${ui.visible.around_mirror ? '' : 'hidden'}><canvas data-cv="around"></canvas><div class="hmi-pill tl">Around view mirror</div></div>` : '';
    const blind = r.on('blind_mirror') ? `<div class="hmi-blind" data-el="blind" ${ui.visible.blind_mirror ? '' : 'hidden'}><canvas data-cv="blind"></canvas><div class="hmi-pill tl" data-el="blind-title"></div></div>` : '';
    // the vehicle panel every view shares: four camera buttons in the 2D view, eight view angles in the 3D view
    const ring = view === 'view_2d' ? [0, 2, 4, 6].map((i) => `<button type="button" class="hmi-ring" data-ring="${i}" data-cam="${SIDE_CAMERAS[i / 2]}" title="${SIDES[i][0].toUpperCase() + SIDES[i].slice(1)} camera">${glyph(GB.ICONS.video)}</button>`)
      : view === 'view_3d' ? SIDES.map((name, i) => `<button type="button" class="hmi-ring" data-ring="${i}" data-angle="${i}" title="View from the ${name}">${glyph(GB.ICONS.video)}</button>`) : [];
    const panel = `<div class="hmi-card"><canvas data-cv="top"></canvas>${ring.join('')}</div>`;
    const status = `<div class="hmi-status"><span class="hmi-clock" data-el="clock"></span><span class="hmi-grow"></span>${r.has('vehicle.speed') ? '<span data-el="speed"></span>' : ''}${r.has('vehicle.gear') ? '<span class="hmi-chip" data-el="gear"></span>' : ''}</div>`;
    const top = Math.max(1, Math.round(10 * u)); const side = { x: lay.side.x + lay.margin, y: top, w: lay.side.w - 2 * lay.margin, h: lay.side.h - top - lay.margin };
    const colors = ['bg', 'surface', 'raised', 'line', 'text', 'dim', 'accent', 'active'].map((k) => `--${k}:${rgb(p[k])}`).join(';');
    screen.innerHTML = `<div class="hmi" data-bar="${spec.layout.iconBar}" data-theme="${spec.layout.appearance === 'day' ? 'day' : 'night'}" style="--u:${u}px;--fs:${Math.round(H / 30)}px;--aspect:${r.viewAspect};${colors};--edge:${rgb(p.edge, p.edgeAlpha)};--glow:${rgb(p.accent, 0.26)};--glass:${rgb(p.surface, 0.86)}">`
      + `<div class="hmi-stage" style="${box(lay.stage)}">${body}<div class="hmi-safe" style="inset:${lay.safe.top}px ${lay.safe.right}px ${lay.safe.bottom}px ${lay.safe.left}px">${chrome}${band}${blind}</div></div>`
      + `<div class="hmi-side" style="${box(side)}">${status}${panel}</div>${dock}`
      // closed: the standby screen. Early rear camera: the rear feed alone, over everything
      + `<div class="hmi-standby" data-el="standby" hidden>${glyph(GB.ICONS.video)}<b>Surround view is closed</b><span>${esc(standbyHint(r))}</span><button type="button" data-hmi-open="1" data-el="open">Open camera view</button></div>`
      + (r.early ? `<div class="hmi-early" data-el="early" data-fit="${r.behavior.fill ? 'fill' : 'whole'}" hidden><div><canvas data-cv="early"></canvas></div></div>` : '') + '</div>';
  }
  function standbyHint(r) {
    const b = r.behavior;
    return b.openOnReverse && b.closeAboveSpeed ? `It opens in reverse gear and closes above ${b.closeSpeed} km/h.`
      : b.openOnReverse ? 'It opens in reverse gear.' : b.closeAboveSpeed ? `It closes above ${b.closeSpeed} km/h.` : 'Open it with the button below.';
  }

  function paint(screen, spec, r, ui, sim) {
    const fs = Math.round(spec.project.height / 30);
    const q = (sel) => screen.querySelector(sel); const el = (name) => q(`[data-el="${name}"]`);
    // what the shell shows: the open view, the standby screen, or nothing but the early rear camera
    const early = el('early'); const earlyOn = !!early && !!sim.early; const shown = ui.open !== false && !earlyOn;
    ['.hmi-stage', '.hmi-side', '.hmi-dock'].forEach((sel) => { const node = q(sel); if (node) node.hidden = !shown; });
    if (el('standby')) { el('standby').hidden = ui.open !== false || earlyOn; el('open').disabled = !ui.canOpen; }
    if (early) { early.hidden = !earlyOn; if (earlyOn) drawFeed(q('canvas[data-cv="early"]'), 1, { fontSize: fs, focusY: 0.75, fault: sim.fault === 1, brightness: ui.brightness }); }
    if (!shown) return;
    const band = q('.hmi-band'); if (band) band.hidden = !ui.visible.around_mirror;
    const blind = el('blind'); if (blind) { blind.hidden = !ui.visible.blind_mirror; blind.dataset.side = ui.blindRight ? 'right' : 'left'; }
    screen.querySelectorAll('.hmi-btn').forEach((b) => { const f = r.features.find((x) => x.id === b.dataset.hmi); if (f) b.setAttribute('aria-pressed', String(f.kind === 'view' ? f.id === ui.view : !!ui.visible[f.id])); });
    const now = new Date(); if (el('clock')) el('clock').textContent = `${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, '0')}`;
    if (el('speed')) el('speed').textContent = `${Math.round(sim.speed)} km/h`;
    if (el('gear')) el('gear').textContent = { PARK: 'P', REVERSE: 'R', NEUTRAL: 'N', DRIVE: 'D' }[sim.gear] || 'P';
    const cv = (name) => q(`canvas[data-cv="${name}"]`);
    if (cv('feed')) {
      drawFeed(cv('feed'), ui.cam, { fontSize: fs, fault: sim.fault === ui.cam, brightness: ui.brightness });
      const tune = el('tune'); if (tune) { tune.setAttribute('aria-pressed', String(!!ui.quick)); el('quick').hidden = !ui.quick; }
      const quickGuides = el('quick-guides'); if (quickGuides) quickGuides.setAttribute('aria-pressed', String(ui.flags.static_guidelines !== false || ui.flags.dynamic_guidelines !== false));
      const guides = cv('guides'); const show = ui.cam <= 1 && sim.fault !== ui.cam && (spec.view2d.staticGuidelines || spec.view2d.dynamicGuidelines);
      guides.style.display = show ? '' : 'none'; if (show) drawGuidelines(guides, spec, sim, ui.flags);
      el('camera').textContent = `${CAM_LABEL[ui.cam]} Camera`; el('select').dataset.cam = String((ui.cam + 1) % 4);
      const pill = el('nearest'); if (pill) { const d = nearest(sim); pill.hidden = d > 1.5; pill.textContent = `Obstacle  ${d.toFixed(1)} m`; }
    }
    const top = cv('top');
    if (top) {
      drawTop(top, spec, sim, ui, r);
      screen.querySelectorAll('.hmi-ring').forEach((b) => {
        const pt = ringPoint(Number(b.dataset.ring), top.width, top.height, spec.vehicle); b.style.left = pt[0] + 'px'; b.style.top = pt[1] + 'px';
        const camera = b.dataset.cam !== undefined ? Number(b.dataset.cam) : -1;
        b.setAttribute('aria-pressed', String(camera >= 0 ? camera === ui.cam : Number(b.dataset.angle) === ui.angle));
        b.classList.toggle('fault', camera >= 0 && r.has('camera.fault') && sim.fault === camera);
      });
    }
    if (band && !band.hidden) drawFeed(cv('around'), 1, { fontSize: fs, mirrored: true, focusY: 0.3, fault: sim.fault === 1, brightness: ui.brightness });
    if (blind && !blind.hidden) { const side = ui.blindRight ? 3 : 2; drawFeed(cv('blind'), side, { fontSize: fs, focusY: 0.3, fault: sim.fault === side, brightness: ui.brightness }); el('blind-title').textContent = ui.blindRight ? 'Right blind spot' : 'Left blind spot'; }
    const gl = el('gl'); if (gl) render3d(gl, spec, r, sim, ui.flags, ui.orbit, ui.brightness);
  }

  api.build = build; api.paint = paint; api.CAMS = CAMS; api.CAM_LABEL = CAM_LABEL;
  window.GBPreview = api;
})();
