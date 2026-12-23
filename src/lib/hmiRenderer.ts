import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { GB, getBundledAssets } from './generator';
import type {
  CameraId,
  LiveVideoSourceKind,
  OverlayOptions,
  PreviewUiState,
  ResolvedSpec,
  SimState,
  SvsSpec,
} from '../types/spec';

export const CAMS: CameraId[] = ['front', 'rear', 'left', 'right'];
export const CAM_LABEL = ['Front', 'Rear', 'Left', 'Right'];

const RED = [1, 0.33, 0.33];
const AMBER = [1, 0.76, 0.26];
const GREEN = [0.3, 0.86, 0.56];
const PATH = [0.35, 0.62, 1];
const BANDS = [0.4, 0.68, 0.96, 1.24];
const BAND_WIDTH = 0.17;
const ARC = 0.96;
const MARGIN = 2.1;
const RING = 1.72;
const SENSORS = 12;
const PARKING_LIMITS = [0.55, 0.85, 1.15, 1.5];
const TRAFFIC_LIMITS = [3, 6, 10, 15];
const LEVELS = [RED, AMBER, GREEN, GREEN];
const SIDE_CAMERAS = [0, 3, 1, 2];
const SIDES = ['front', 'front right', 'right', 'rear right', 'rear', 'rear left', 'left', 'front left'];

const rgb = (c: number[], a?: number): string =>
  a === undefined
    ? `rgb(${c.map((v) => Math.round(v * 255)).join(',')})`
    : `rgba(${c.map((v) => Math.round(v * 255)).join(',')},${a})`;

const esc = (s: string): string =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));

const glyph = (svg: string): string =>
  svg.replace(/stroke="#ffffff"/, 'stroke="currentColor"').replace(/ width="\d+" height="\d+"/, '');

interface LoadedImg extends HTMLImageElement {
  ready?: boolean;
}

interface LiveVideoSlot {
  kind: LiveVideoSourceKind;
  video: HTMLVideoElement;
  label: string;
  objectUrl?: string;
  stream?: MediaStream;
}

let readyCallback: (() => void) | null = null;
export function setPreviewReadyCallback(cb: (() => void) | null): void {
  readyCallback = cb;
}

function makeLoadedImg(src: string): LoadedImg {
  const img = new Image() as LoadedImg;
  img.onload = () => {
    img.ready = true;
    readyCallback?.();
  };
  if (src) img.src = src;
  return img;
}

const feeds: LoadedImg[] = CAMS.map((name) => {
  const data = getBundledAssets()[`feeds/${name}.jpg`];
  return makeLoadedImg(data ? 'data:image/jpeg;base64,' + data : '');
});

const liveVideos: Array<LiveVideoSlot | null> = [null, null, null, null];

export function clearLiveVideo(cam: number): void {
  const slot = liveVideos[cam];
  if (!slot) return;
  try {
    slot.video.pause();
    slot.video.srcObject = null;
    slot.video.removeAttribute('src');
    slot.video.load();
  } catch {
    // ignore media cleanup errors
  }
  if (slot.objectUrl) URL.revokeObjectURL(slot.objectUrl);
  if (slot.stream) slot.stream.getTracks().forEach((t) => t.stop());
  liveVideos[cam] = null;
  readyCallback?.();
}

export async function setLiveVideoFile(cam: number, file: File): Promise<string> {
  clearLiveVideo(cam);
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.src = url;
  await new Promise<void>((resolve, reject) => {
    video.onloadeddata = () => resolve();
    video.onerror = () => reject(new Error('Could not decode video file'));
  });
  await video.play().catch(() => {});
  liveVideos[cam] = { kind: 'file', video, label: file.name, objectUrl: url };
  readyCallback?.();
  return file.name;
}

export async function setLiveWebcam(cam: number): Promise<string> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('Webcam API unavailable in this browser context');
  }
  clearLiveVideo(cam);
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { width: { ideal: 1280 }, height: { ideal: 800 } },
    audio: false,
  });
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.srcObject = stream;
  await video.play();
  const trackLabel = stream.getVideoTracks()[0]?.label || 'Live Webcam';
  liveVideos[cam] = { kind: 'webcam', video, label: trackLabel, stream };
  readyCallback?.();
  return trackLabel;
}

export function hasAnyLiveVideo(): boolean {
  return liveVideos.some((slot) => slot !== null);
}

export function getLiveVideoInfo(cam: number): { kind: LiveVideoSourceKind; label: string } {
  const slot = liveVideos[cam];
  return slot ? { kind: slot.kind, label: slot.label } : { kind: 'mock', label: 'Mock still' };
}

const bevData = getBundledAssets()['feeds/bev_top.jpg'];
const bevFeed: LoadedImg = makeLoadedImg(bevData ? 'data:image/jpeg;base64,' + bevData : '');

const suvData = getBundledAssets()['vehicle/car_top_suv.png'];
const suvCarImg: LoadedImg | null = suvData ? makeLoadedImg('data:image/png;base64,' + suvData) : null;

const carArt: Record<string, LoadedImg> = {};
function getCarImage(appearance: string): LoadedImg {
  if (suvCarImg) return suvCarImg;
  if (!carArt[appearance]) {
    carArt[appearance] = makeLoadedImg(
      'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(GB.carTopSvg(appearance))
    );
  }
  return carArt[appearance];
}

function fitCanvas(cv: HTMLCanvasElement): { g: CanvasRenderingContext2D; w: number; h: number } {
  const w = Math.max(2, cv.clientWidth);
  const h = Math.max(2, cv.clientHeight);
  if (cv.width !== w || cv.height !== h) {
    cv.width = w;
    cv.height = h;
  }
  const g = cv.getContext('2d')!;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, w, h);
  return { g, w, h };
}

function drawFeed(
  cv: HTMLCanvasElement,
  cam: number,
  opt: { fontSize: number; fault: boolean; brightness: number; mirrored?: boolean; focusY?: number }
): void {
  const { g, w, h } = fitCanvas(cv);
  g.fillStyle = '#0d0f13';
  g.fillRect(0, 0, w, h);
  const live = liveVideos[cam];
  const src = feeds[cam];
  cv.style.filter = opt.fault || !opt.brightness || opt.brightness === 1 ? '' : `brightness(${opt.brightness})`;

  if (opt.fault) {
    const titleSize = Math.max(13, Math.min(opt.fontSize, h * 0.14));
    const subSize = Math.max(11, Math.round(titleSize * 0.72));
    const cx = w * 0.5;
    const cy = h * 0.5;
    if (h >= 110) {
      const r = Math.min(22, Math.max(10, h * 0.07));
      const topY = cy - titleSize * 1.35;
      g.beginPath();
      g.moveTo(cx, topY - r);
      g.lineTo(cx - r * 1.08, topY + r * 0.8);
      g.lineTo(cx + r * 1.08, topY + r * 0.8);
      g.closePath();
      g.fillStyle = 'rgba(242, 86, 82, 0.22)';
      g.fill();
      g.strokeStyle = 'rgb(242, 86, 82)';
      g.lineWidth = Math.max(2, r * 0.12);
      g.stroke();
    }
    g.fillStyle = '#f8f2f2';
    g.font = `700 ${titleSize}px Manrope, system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(`${CAM_LABEL[cam]} camera unavailable`, cx, cy);
    if (h >= 110) {
      g.fillStyle = '#adb8c7';
      g.font = `500 ${subSize}px Manrope, system-ui, sans-serif`;
      g.fillText('Check surroundings directly', cx, cy + subSize * 1.5);
    }
    return;
  }

  let drawSource: CanvasImageSource | null = null;
  let naturalW = 0;
  let naturalH = 0;

  if (live && live.video.readyState >= 2 && live.video.videoWidth > 0 && live.video.videoHeight > 0) {
    drawSource = live.video;
    naturalW = live.video.videoWidth;
    naturalH = live.video.videoHeight;
  } else if (src?.ready) {
    drawSource = src;
    naturalW = src.naturalWidth;
    naturalH = src.naturalHeight;
  }

  if (!drawSource || !naturalW || !naturalH) return;
  const zoom = Math.max(w / naturalW, h / naturalH);
  const sw = w / zoom;
  const sh = h / zoom;
  g.save();
  if (opt.mirrored) {
    g.translate(w, 0);
    g.scale(-1, 1);
  }
  g.drawImage(
    drawSource,
    (naturalW - sw) * 0.5,
    (naturalH - sh) * (opt.focusY === undefined ? 0.5 : opt.focusY),
    sw,
    sh,
    0,
    0,
    w,
    h
  );
  g.restore();
}

function pathPoint(wheel: number, offset: number, travelled: number, wheelbase: number): [number, number] {
  if (Math.abs(wheel) < 0.004) return [offset, travelled];
  const radius = wheelbase / Math.tan(wheel);
  const swept = travelled / radius;
  return [-radius + (radius + offset) * Math.cos(swept), (radius + offset) * Math.sin(swept)];
}

function drawGuidelines(
  cv: HTMLCanvasElement,
  spec: SvsSpec,
  r: ResolvedSpec,
  sim: SimState,
  flags: Record<string, boolean>,
  camIndex: number
): void {
  const { g, w, h } = fitCanvas(cv);
  const camKey: CameraId = CAMS[camIndex] || 'front';
  const cal = r.calibration[camKey];
  const pitch = (cal.pitch * Math.PI) / 180;
  const near = 0.5;
  const far = 3.0;
  const fov = Math.min(175, Math.max(40, cal.fov));
  const focal = (Math.max(w, h * GB.CAMERA.aspect) * 0.5) / Math.tan((fov * Math.PI) / 360);
  const project = (x: number, y: number): [number, number] => {
    const depth = Math.max(0.05, y * Math.cos(pitch) + cal.height * Math.sin(pitch));
    const down = cal.height * Math.cos(pitch) - y * Math.sin(pitch);
    return [w * 0.5 + (focal * x) / depth, h * 0.5 + (focal * down) / depth];
  };
  const half = spec.vehicle.width / 2;

  if (spec.view2d.staticGuidelines && flags.static_guidelines !== false) {
    const width = Math.max(3, h * 0.009);
    const fontSize = Math.max(12, Math.round(h * 0.034));
    const bands: Array<[number, number, number[]]> = [
      [near, 1, RED],
      [1, 2, AMBER],
      [2, far, GREEN],
    ];
    bands.forEach(([a, b, color]) => {
      g.setLineDash([]);
      g.lineCap = 'round';
      g.strokeStyle = rgb(color);
      g.lineWidth = width;
      [-1, 1].forEach((side) => {
        const p = project(side * half, a);
        const q = project(side * half, b);
        g.beginPath();
        g.moveTo(p[0], p[1]);
        g.lineTo(q[0], q[1]);
        g.stroke();
      });
      const l = project(-half, b);
      const rightPt = project(half, b);
      g.lineCap = 'butt';
      g.strokeStyle = 'rgba(255,255,255,0.9)';
      g.lineWidth = Math.max(2, width * 0.34);
      g.setLineDash([width * 1.6, width * 1.6]);
      g.beginPath();
      g.moveTo(l[0], l[1]);
      g.lineTo(rightPt[0], rightPt[1]);
      g.stroke();

      if (spec.view2d.distanceLabels) {
        const label = `${b} m`;
        g.setLineDash([]);
        g.font = `700 ${fontSize}px Manrope, system-ui, sans-serif`;
        g.textAlign = 'left';
        g.textBaseline = 'middle';
        g.lineWidth = 4;
        g.strokeStyle = 'rgba(0, 0, 0, 0.65)';
        g.strokeText(label, rightPt[0] + width * 1.8, rightPt[1]);
        g.fillStyle = '#ffffff';
        g.fillText(label, rightPt[0] + width * 1.8, rightPt[1]);
      }
    });
  }

  if (spec.view2d.dynamicGuidelines && flags.dynamic_guidelines !== false) {
    const wheel = ((sim.steering / 15) * Math.PI) / 180;
    g.setLineDash([]);
    g.lineCap = 'round';
    g.lineWidth = Math.max(2, h * 0.007);
    [-1, 1].forEach((side) => {
      let prev = project(...pathPoint(wheel, side * half, near, spec.vehicle.wheelbase));
      for (let step = 1; step <= 24; step++) {
        const p = project(
          ...pathPoint(wheel, side * half, near + ((far - near) * step) / 24, spec.vehicle.wheelbase)
        );
        g.strokeStyle = rgb(PATH, 1 - (0.8 * step) / 24);
        g.beginPath();
        g.moveTo(prev[0], prev[1]);
        g.lineTo(p[0], p[1]);
        g.stroke();
        prev = p;
      }
    });
  }
}

const mockDistance = (t: number, index: number): number =>
  Math.round((1 + 0.8 * Math.sin(t * 0.9 + index * 0.55)) * 20) / 20;
const mockTraffic = (t: number, side: number): number =>
  Math.round(Math.max(1, 11 + 10 * Math.sin((t * Math.PI * 2) / 12 + side * 1.6)) * 2) / 2;
const within = (limits: number[], distance: number): number => limits.findIndex((limit) => distance < limit);
const topScale = (w: number, h: number, car: SvsSpec['vehicle']): number =>
  Math.min(w / (car.width + MARGIN * 2), h / (car.length + MARGIN * 2));

function ringPoint(index: number, w: number, h: number, car: SvsSpec['vehicle']): [number, number] {
  const hx = car.width / 2;
  const hy = car.length / 2;
  const unit = topScale(w, h, car);
  const sx = hx + RING;
  const sy = hy + RING;
  const cx = hx + 0.75;
  const cy = hy + 0.45;
  const pt = [
    [0, -sy],
    [cx, -cy],
    [sx, 0],
    [cx, cy],
    [0, sy],
    [-cx, cy],
    [-sx, 0],
    [-cx, -cy],
  ][index];
  return [w / 2 + pt[0] * unit, h / 2 + pt[1] * unit];
}

function nearestObstacle(sim: SimState): number {
  let d = Infinity;
  for (let i = 0; i < SENSORS; i++) d = Math.min(d, mockDistance(sim.t, i));
  return d;
}

function drawTop(cv: HTMLCanvasElement, spec: SvsSpec, sim: SimState, ui: PreviewUiState, r: ResolvedSpec): void {
  const { g, w, h } = fitCanvas(cv);
  const car = spec.vehicle;
  const p = r.palette;
  const unit = topScale(w, h, car);
  const hx = car.width / 2;
  const hy = car.length / 2;
  const X = (m: number) => w / 2 + m * unit;
  const Y = (m: number) => h / 2 + m * unit;
  const cameras = ui.view === 'view_2d';
  const angles = ui.view === 'view_3d';
  const cam = cameras ? ui.cam : -1;
  const faulted = (side: number) => r.has('camera.fault') && !!sim.faults[side];
  const reverse = r.has('vehicle.gear') && sim.gear === 'REVERSE';

  if (r.anyCamera && bevFeed.ready && bevFeed.naturalWidth > 0 && bevFeed.naturalHeight > 0) {
    const zoom = Math.max(w / bevFeed.naturalWidth, h / bevFeed.naturalHeight);
    const sw = w / zoom;
    const sh = h / zoom;
    g.drawImage(bevFeed, (bevFeed.naturalWidth - sw) * 0.5, (bevFeed.naturalHeight - sh) * 0.5, sw, sh, 0, 0, w, h);
    g.fillStyle = spec.layout.appearance === 'day' ? 'rgba(10,13,18,0.18)' : 'rgba(10,13,18,0.32)';
    g.fillRect(0, 0, w, h);
  }

  // Black out stitched ground sectors for any faulted camera (0=Front, 1=Rear, 2=Left, 3=Right)
  if (r.has('camera.fault')) {
    const fl: [number, number] = [X(-hx), Y(-hy)];
    const fr: [number, number] = [X(hx), Y(-hy)];
    const rr: [number, number] = [X(hx), Y(hy)];
    const rl: [number, number] = [X(-hx), Y(hy)];
    const tl: [number, number] = [0, 0];
    const tr: [number, number] = [w, 0];
    const br: [number, number] = [w, h];
    const bl: [number, number] = [0, h];
    const polys: Array<Array<[number, number]>> = [
      [tl, tr, fr, fl],
      [rl, rr, br, bl],
      [tl, fl, rl, bl],
      [fr, tr, br, rr],
    ];
    const seams: Array<[[number, number], [number, number], [number, number], [number, number]]> = [
      [fl, tl, fr, tr],
      [rl, bl, rr, br],
      [fl, tl, rl, bl],
      [fr, tr, rr, br],
    ];
    const labels = ['FRONT FAULT', 'REAR FAULT', 'LEFT FAULT', 'RIGHT FAULT'];
    const labelPts: Array<[number, number]> = [
      [w * 0.5, fl[1] * 0.58],
      [w * 0.5, rr[1] + (h - rr[1]) * 0.44],
      [fl[0] * 0.48, h * 0.5 + 66],
      [fr[0] + (w - fr[0]) * 0.52, h * 0.5 + 66],
    ];
    const fsize = Math.max(11, Math.round(w * 0.024));
    for (let side = 0; side < 4; side++) {
      if (!faulted(side)) continue;
      const poly = polys[side];
      g.fillStyle = 'rgba(5, 6, 8, 0.98)';
      g.beginPath();
      g.moveTo(poly[0][0], poly[0][1]);
      for (let i = 1; i < poly.length; i++) g.lineTo(poly[i][0], poly[i][1]);
      g.closePath();
      g.fill();

      const [a0, a1, b0, b1] = seams[side];
      g.strokeStyle = 'rgba(242, 76, 72, 0.88)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(a0[0], a0[1]);
      g.lineTo(a1[0], a1[1]);
      g.moveTo(b0[0], b0[1]);
      g.lineTo(b1[0], b1[1]);
      g.moveTo(a0[0], a0[1]);
      g.lineTo(b0[0], b0[1]);
      g.stroke();

      const [cx, cy] = labelPts[side];
      const triR = 7.5;
      const triY = cy - fsize * 1.65;
      g.beginPath();
      g.moveTo(cx, triY - triR);
      g.lineTo(cx - triR * 1.1, triY + triR * 0.8);
      g.lineTo(cx + triR * 1.1, triY + triR * 0.8);
      g.closePath();
      g.fillStyle = 'rgba(242, 76, 72, 0.28)';
      g.fill();
      g.strokeStyle = 'rgba(250, 97, 92, 0.95)';
      g.lineWidth = 1.6;
      g.stroke();

      g.fillStyle = 'rgba(250, 194, 191, 0.96)';
      g.font = `700 ${fsize}px Manrope, system-ui, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(labels[side], cx, cy + fsize * 0.15);
    }
  }

  if (cam >= 0 && !faulted(cam)) {
    const origin = [
      [0, -hy],
      [0, hy],
      [-hx, -0.2],
      [hx, -0.2],
    ][cam];
    const facing = [-Math.PI / 2, Math.PI / 2, Math.PI, 0][cam];
    const fan = g.createRadialGradient(X(origin[0]), Y(origin[1]), 0, X(origin[0]), Y(origin[1]), MARGIN * unit);
    fan.addColorStop(0, rgb(p.accent, 0.34));
    fan.addColorStop(1, rgb(p.accent, 0));
    g.fillStyle = fan;
    g.beginPath();
    g.moveTo(X(origin[0]), Y(origin[1]));
    g.arc(X(origin[0]), Y(origin[1]), MARGIN * unit, facing - 1, facing + 1);
    g.closePath();
    g.fill();
  }

  const sonic = r.has('sensor.ultrasonic_distance');
  const traffic = r.has('sensor.cross_traffic_distance');
  if (sonic || traffic) {
    const centres = [
      [0, 0.25 - hy],
      [0, hy - 0.25],
      [0.25 - hx, 0],
      [hx - 0.25, 0],
    ];
    const facings = [-Math.PI / 2, Math.PI / 2, Math.PI, 0];
    const light = (cx: number, cy: number, band: number, from: number, to: number) => {
      if (band < 0) return;
      [
        [3, 0.1],
        [1.9, 0.2],
        [1, 1],
      ].forEach(([k, alpha]) => {
        g.strokeStyle = rgb(LEVELS[band], alpha);
        g.lineWidth = BAND_WIDTH * unit * k;
        g.beginPath();
        g.arc(cx, cy, (0.25 + BANDS[band]) * unit, Math.min(from, to), Math.max(from, to));
        g.stroke();
      });
    };
    g.lineCap = 'butt';
    for (let side = 0; side < 4; side++) {
      if (faulted(side)) continue;
      const cx = X(centres[side][0]);
      const cy = Y(centres[side][1]);
      const from = facings[side] - ARC;
      const to = facings[side] + ARC;
      BANDS.forEach((d) => {
        g.strokeStyle = rgb(p.line);
        g.lineWidth = BAND_WIDTH * unit;
        g.beginPath();
        g.arc(cx, cy, (0.25 + d) * unit, from, to);
        g.stroke();
      });
      if (traffic) light(cx, cy, within(TRAFFIC_LIMITS, mockTraffic(sim.t, side)), from, to);
      if (sonic && side < 2) {
        const per = SENSORS / 2;
        const slice = (ARC * 2) / per;
        const turn = side === 0 ? 1 : -1;
        for (let slot = 0; slot < per; slot++) {
          const start = facings[side] + (slot * slice - ARC) * turn;
          light(cx, cy, within(PARKING_LIMITS, mockDistance(sim.t, side * per + slot)), start, start + slice * turn);
        }
      }
    }
  }

  if (spec.view2d.topViewGuidelines && r.has('vehicle.steering_angle') && ui.flags.top_view_guidelines !== false) {
    const mode = angles ? (reverse ? 1 : -1) : cam === 0 ? -1 : cam === 1 ? 1 : 0;
    if (mode !== 0 && !faulted(mode > 0 ? 1 : 0)) {
      const wheel = ((sim.steering / 15) * Math.PI) / 180;
      g.lineWidth = 3;
      g.lineCap = 'round';
      [-1, 1].forEach((side) => {
        let prev: [number, number] | null = null;
        for (let step = 0; step <= 14; step++) {
          const pt = pathPoint(wheel, side * hx, (MARGIN * 0.8 * step) / 14, car.wheelbase);
          const q: [number, number] = [X(pt[0]), Y(mode * (hy + pt[1]))];
          if (prev) {
            g.strokeStyle = rgb(PATH, 1 - (0.8 * (step - 1)) / 14);
            g.beginPath();
            g.moveTo(prev[0], prev[1]);
            g.lineTo(q[0], q[1]);
            g.stroke();
          }
          prev = q;
        }
      });
    }
  }

  const art = getCarImage(spec.layout.appearance === 'day' ? 'day' : 'night');
  if (art.ready && art.naturalHeight > 0) {
    const drawH = hy * 2.18 * unit;
    const drawW = drawH * (art.naturalWidth / art.naturalHeight);
    g.save();
    g.shadowColor = 'rgba(0, 0, 0, 0.55)';
    g.shadowBlur = 14;
    g.shadowOffsetY = 5;
    g.drawImage(art, w * 0.5 - drawW * 0.5, h * 0.5 - drawH * 0.5, drawW, drawH);
    g.restore();
  }
  if (r.has('body.door_open') && (sim.doorOpen || (sim.playing && sim.t >= 27 && sim.t < 29.5))) {
    const hinge = [-hx, -hy * 0.2];
    const tip = [hinge[0] - 0.62, hinge[1] + 0.5];
    g.lineCap = 'round';
    [
      [12, 0.25],
      [5, 1],
    ].forEach(([lw, alpha]) => {
      g.strokeStyle = rgb(RED, alpha);
      g.lineWidth = lw;
      g.beginPath();
      g.moveTo(X(hinge[0]), Y(hinge[1]));
      g.lineTo(X(tip[0]), Y(tip[1]));
      g.stroke();
    });
  }
}

/* ---- Bundled Three.js 3D Bowl Engine (matches v5.0.0 radial distortion shader) ---- */
interface ThreeCtx {
  tried: boolean;
  ok: boolean;
  key: string;
  renderer?: THREE.WebGLRenderer;
  scene?: THREE.Scene;
  camera?: THREE.PerspectiveCamera;
  group?: THREE.Group;
  textures?: Array<THREE.Texture & { primed?: boolean }>;
  uniforms?: Record<string, THREE.IUniform>;
  bowlMaterial?: THREE.ShaderMaterial;
  dom?: HTMLCanvasElement;
  guide?: THREE.Mesh | null;
  carGlbTemplate?: THREE.Object3D | null;
  carGlbBox?: THREE.Box3 | null;
  carGlbLoading?: boolean;
}

const three: ThreeCtx = { tried: false, ok: false, key: '' };

const VERT = `
varying vec3 carPoint;
void main() {
  carPoint = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const FRAG = `
uniform sampler2D feedFront;
uniform sampler2D feedRear;
uniform sampler2D feedLeft;
uniform sampler2D feedRight;
uniform vec3 camOrigin[4];
uniform vec3 camRight[4];
uniform vec3 camUp[4];
uniform vec3 camForward[4];
uniform vec2 camLens[4];
uniform float camDistortion[4];
uniform float camLive[4];
uniform vec2 carHalf;
uniform vec3 blindColor;
uniform vec3 fadeColor;
uniform float fadeFrom;
uniform float fadeTo;
uniform float brightness;
varying vec3 carPoint;

vec4 tap(sampler2D feed, vec3 origin, vec3 right, vec3 up, vec3 forward, vec2 lens, float distK1, float live, vec3 point) {
  vec3 ray = point - origin;
  float depth = dot(ray, forward);
  if (depth <= 0.05) return vec4(0.0);
  vec2 plane = vec2(dot(ray, right), dot(ray, up)) / (depth * lens);
  float r2 = dot(plane, plane);
  plane *= 1.0 + distK1 * min(r2, 2.5);
  float inside = min(1.0 - abs(plane.x), 1.0 - abs(plane.y));
  float weight = (smoothstep(0.0, 0.12, inside) + 0.003 * smoothstep(-0.7, 0.0, inside)) * live * depth / length(ray);
  if (weight <= 0.0) return vec4(0.0);
  return vec4(texture2D(feed, clamp(plane, -1.0, 1.0) * 0.5 + 0.5).rgb, 1.0) * weight;
}

float quarterLive(vec3 point) {
  float ahead = -point.z - carHalf.y;
  float behind = point.z - carHalf.y;
  float beside = abs(point.x) - carHalf.x;
  if (ahead >= beside && ahead >= behind) return camLive[0];
  if (behind >= beside) return camLive[1];
  return point.x < 0.0 ? camLive[2] : camLive[3];
}

void main() {
  vec4 sum = tap(feedFront, camOrigin[0], camRight[0], camUp[0], camForward[0], camLens[0], camDistortion[0], camLive[0], carPoint)
    + tap(feedRear, camOrigin[1], camRight[1], camUp[1], camForward[1], camLens[1], camDistortion[1], camLive[1], carPoint)
    + tap(feedLeft, camOrigin[2], camRight[2], camUp[2], camForward[2], camLens[2], camDistortion[2], camLive[2], carPoint)
    + tap(feedRight, camOrigin[3], camRight[3], camUp[3], camForward[3], camLens[3], camDistortion[3], camLive[3], carPoint);
  vec3 color = sum.a > 0.0 ? sum.rgb / sum.a * brightness : blindColor;
  if (quarterLive(carPoint) < 0.5) color = blindColor;
  gl_FragColor = vec4(mix(color, fadeColor, smoothstep(fadeFrom, fadeTo, carPoint.y)), 1.0);
}`;

function cameraMount(cam: number, car: SvsSpec['vehicle'], r: ResolvedSpec) {
  const hl = car.length / 2;
  const hw = car.width / 2;
  const cal = r.calibration[CAMS[cam]];
  const origins: Array<[number[], number]> = [
    [[0, cal.height, -hl - cal.outset], 0],
    [[0, cal.height, hl + cal.outset], 180],
    [[-hw - cal.outset, cal.height, -(cal.ahead || 0.2)], 90],
    [[hw + cal.outset, cal.height, -(cal.ahead || 0.2)], -90],
  ];
  const [origin, yawDeg] = origins[cam];
  const yaw = (yawDeg * Math.PI) / 180;
  const pitch = (cal.pitch * Math.PI) / 180;
  const sy = Math.sin(yaw);
  const cy = Math.cos(yaw);
  const sp = Math.sin(pitch);
  const cp = Math.cos(pitch);
  return {
    origin,
    right: [cy, 0, -sy],
    up: [-sp * sy, cp, -sp * cy],
    forward: [-cp * sy, -sp, -cp * cy],
    fov: cal.fov,
    distortion: cal.distortion || 0,
  };
}

function buildCarGeometry(length: number, width: number, paint: number[]): THREE.BufferGeometry {
  const ST = 36;
  const height = 1.44;
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const smooth = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const GLASS = [0.07, 0.085, 0.1];
  const HEAD = [0.96, 0.97, 1];
  const TAIL = [0.72, 0.07, 0.07];
  const ring = (t: number) => {
    const z = (t - 0.5) * length;
    const ease = Math.sqrt(1 - Math.pow(1 - Math.min(Math.min(t, 1 - t) / 0.07, 1), 2));
    const half = width * 0.5 * (1 - 0.12 * Math.pow(Math.abs(2 * t - 1), 3)) * lerp(0.62, 1, ease);
    let sill = 0.2 + 0.1 * Math.pow(Math.abs(2 * t - 1), 6);
    let belt = t < 0.5 ? lerp(0.7, 0.93, smooth(0, 0.3, t)) : lerp(0.96, 0.86, smooth(0.86, 1, t));
    const middle = (sill + belt) * 0.5;
    sill = lerp(middle - 0.12, sill, ease);
    belt = lerp(middle + 0.14, belt, ease);
    const cabin = smooth(0.25, 0.41, t) * (1 - smooth(0.66, 0.9, t));
    const roof = lerp(belt + 0.03, height, cabin);
    const roofHalf = lerp(half * 0.78, half * 0.7, cabin);
    const left = [
      [-half * 0.84, sill],
      [-half, sill + 0.16],
      [-half, lerp(sill + 0.16, belt, 0.7)],
      [-half * 0.96, belt],
      [-roofHalf, roof],
      [-roofHalf * 0.5, roof + 0.035 * cabin + 0.012],
    ];
    const pts = left.map(([x, y]) => [x, y, z]);
    pts.push([0, roof + 0.045 * cabin + 0.018, z]);
    for (let i = left.length - 1; i >= 0; i--) pts.push([-left[i][0], left[i][1], z]);
    return pts;
  };
  const rings: number[][][] = [];
  for (let s = 0; s <= ST; s++) rings.push(ring(s / ST));
  const count = rings[0].length;
  const pos: number[] = [];
  const col: number[] = [];
  const colour = (t: number, point: number) => {
    const m = Math.min(point, count - 2 - point);
    if (m === 3 && t > 0.3 && t < 0.86) return GLASS;
    if (m >= 4 && ((t > 0.27 && t < 0.41) || (t > 0.68 && t < 0.88))) return GLASS;
    if (m === 2 && t < 0.05) return HEAD;
    if (m === 2 && t > 0.95) return TAIL;
    return paint;
  };
  const tri = (verts: number[][], c: number[]) =>
    verts.forEach((v) => {
      pos.push(v[0], v[1], v[2]);
      col.push(c[0], c[1], c[2]);
    });
  for (let s = 0; s < ST; s++) {
    for (let pnt = 0; pnt < count - 1; pnt++) {
      const a = rings[s][pnt];
      const b = rings[s][pnt + 1];
      const c = rings[s + 1][pnt + 1];
      const d = rings[s + 1][pnt];
      tri([a, b, c, a, c, d], colour((s + 0.5) / ST, pnt));
    }
  }
  [0, ST].forEach((end) => {
    const rg = rings[end];
    const centre = [0, 0, 0];
    rg.forEach((v) => v.forEach((n, i) => { centre[i] += n / rg.length; }));
    for (let pnt = 0; pnt < count - 1; pnt++) tri([centre, rg[pnt + 1], rg[pnt]], paint);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return geo;
}

function init3d(): boolean {
  if (three.tried) return three.ok;
  three.tried = true;
  try {
    three.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
    three.renderer.setPixelRatio(1);
    three.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    three.renderer.toneMappingExposure = 1.0;
    three.scene = new THREE.Scene();
    three.scene.background = new THREE.Color(0x000000);
    three.camera = new THREE.PerspectiveCamera(42, 2, 0.1, 200);
    three.scene.add(new THREE.AmbientLight(0xebf4ff, 0.52));
    const sun = new THREE.DirectionalLight(0xffffff, 0.95);
    sun.position.set(3.5, 8.5, 4.5);
    three.scene.add(sun);
    const rim = new THREE.DirectionalLight(0xc2dcff, 0.45);
    rim.position.set(-4.5, 5.0, -5.0);
    three.scene.add(rim);
    three.group = new THREE.Group();
    three.scene.add(three.group);
    three.textures = feeds.map((img) => {
      const t = new THREE.Texture(img) as THREE.Texture & { primed?: boolean };
      t.minFilter = THREE.LinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.generateMipmaps = false;
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      return t;
    });
    const vec = (n: number) => Array.from({ length: 4 }, () => (n === 2 ? new THREE.Vector2() : new THREE.Vector3()));
    three.uniforms = {
      feedFront: { value: three.textures[0] },
      feedRear: { value: three.textures[1] },
      feedLeft: { value: three.textures[2] },
      feedRight: { value: three.textures[3] },
      camOrigin: { value: vec(3) },
      camRight: { value: vec(3) },
      camUp: { value: vec(3) },
      camForward: { value: vec(3) },
      camLens: { value: vec(2) },
      camDistortion: { value: [0, 0, 0, 0] },
      camLive: { value: [1, 1, 1, 1] },
      carHalf: { value: new THREE.Vector2(0.95, 2.3) },
      blindColor: { value: new THREE.Color(0.04, 0.045, 0.06) },
      fadeColor: { value: new THREE.Color() },
      fadeFrom: { value: 0.8 },
      fadeTo: { value: 2.6 },
      brightness: { value: 1 },
    };
    three.bowlMaterial = new THREE.ShaderMaterial({
      uniforms: three.uniforms,
      vertexShader: VERT,
      fragmentShader: FRAG,
      side: THREE.BackSide,
    });
    three.dom = three.renderer.domElement;
    three.dom.className = 'hmi-gl';
    three.ok = true;

    const glbB64 = getBundledAssets()['vehicle/car_suv.glb'];
    if (glbB64 && !three.carGlbLoading && !three.carGlbTemplate) {
      three.carGlbLoading = true;
      try {
        const bin = atob(glbB64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const loader = new GLTFLoader();
        loader.parse(
          bytes.buffer,
          '',
          (gltf) => {
            const root = gltf.scene;
            root.rotation.y = Math.PI;
            root.updateMatrixWorld(true);
            three.carGlbBox = new THREE.Box3().setFromObject(root);
            three.carGlbTemplate = root;
            three.carGlbLoading = false;
            three.key = '';
            readyCallback?.();
          },
          () => {
            three.carGlbLoading = false;
          }
        );
      } catch {
        three.carGlbLoading = false;
      }
    }
  } catch {
    three.ok = false;
  }
  return three.ok;
}

function build3d(spec: SvsSpec, r: ResolvedSpec): void {
  const v = spec.view3d;
  const car = spec.vehicle;
  const palette = r.palette;
  const key = JSON.stringify([v.carpetWidth, v.carpetLength, v.bowlRadius, v.bowlHeight, v.guidelines, car, spec.layout.appearance, r.calibration, !!three.carGlbTemplate]);
  if (key === three.key) return;
  three.key = key;
  const grp = three.group!;
  while (grp.children.length) {
    const c = grp.children.pop() as THREE.Object3D;
    if ((c as THREE.Mesh).geometry && !c.userData?.sharedGlb) (c as THREE.Mesh).geometry.dispose();
  }
  three.scene!.background = new THREE.Color(palette.world[0], palette.world[1], palette.world[2]);

  const rings = 28;
  const segs = 72;
  const floorR = v.bowlRadius;
  const rimR = v.bowlRadius * 1.5;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let ring = 0; ring <= rings; ring++) {
    for (let s = 0; s <= segs; s++) {
      const outward = ring / rings;
      const angle = (Math.PI * 2 * s) / segs;
      let radius = floorR * Math.min(outward * 2, 1);
      let lift = 0;
      if (outward > 0.5) {
        const climb = (outward - 0.5) * 2;
        radius = floorR + (rimR - floorR) * climb;
        lift = v.bowlHeight * climb * climb;
      }
      pos.push(Math.cos(angle) * radius, lift, Math.sin(angle) * radius);
    }
  }
  const rowN = segs + 1;
  for (let ring = 0; ring < rings; ring++) {
    for (let s = 0; s < segs; s++) {
      const c = ring * rowN + s;
      idx.push(c, c + rowN, c + 1, c + 1, c + rowN, c + rowN + 1);
    }
  }
  const bowl = new THREE.BufferGeometry();
  bowl.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  bowl.setIndex(idx);
  grp.add(new THREE.Mesh(bowl, three.bowlMaterial!));

  const u = three.uniforms!;
  for (let cam = 0; cam < 4; cam++) {
    const m = cameraMount(cam, car, r);
    const fov = Math.min(175, Math.max(40, m.fov));
    const tanX = Math.tan((fov * Math.PI) / 360);
    (u.camOrigin.value as THREE.Vector3[])[cam].set(m.origin[0], m.origin[1], m.origin[2]);
    (u.camRight.value as THREE.Vector3[])[cam].set(m.right[0], m.right[1], m.right[2]);
    (u.camUp.value as THREE.Vector3[])[cam].set(m.up[0], m.up[1], m.up[2]);
    (u.camForward.value as THREE.Vector3[])[cam].set(m.forward[0], m.forward[1], m.forward[2]);
    (u.camLens.value as THREE.Vector2[])[cam].set(tanX, tanX / GB.CAMERA.aspect);
    (u.camDistortion.value as number[])[cam] = m.distortion;
  }
  (u.carHalf.value as THREE.Vector2).set(car.width / 2, car.length / 2);
  (u.fadeColor.value as THREE.Color).setRGB(palette.world[0], palette.world[1], palette.world[2]);
  u.fadeFrom.value = v.bowlHeight * 0.3;
  u.fadeTo.value = v.bowlHeight;

  const carpet = new THREE.Mesh(
    new THREE.PlaneGeometry(car.width * 1.06, car.length * 1.04),
    new THREE.MeshBasicMaterial({
      color: 0x06080b,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    })
  );
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.y = 0.015;
  grp.add(carpet);

  if (three.carGlbTemplate && three.carGlbBox) {
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    three.carGlbBox.getSize(size);
    three.carGlbBox.getCenter(center);
    const holder = new THREE.Group();
    holder.userData.sharedGlb = true;
    const clone = three.carGlbTemplate.clone(true);
    holder.add(clone);
    if (size.x > 0.01 && size.z > 0.01) {
      const sx = car.width / size.x;
      const sz = car.length / size.z;
      const sy = (sx + sz) * 0.5;
      holder.scale.set(sx, sy, sz);
      holder.position.set(-center.x * sx, -three.carGlbBox.min.y * sy, -center.z * sz);
    }
    grp.add(holder);
  } else {
    grp.add(
      new THREE.Mesh(
        buildCarGeometry(car.length, car.width, palette.paint),
        new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.5, roughness: 0.34, side: THREE.DoubleSide })
      )
    );
    const tyre = new THREE.MeshStandardMaterial({ color: 0x0d0d0f, roughness: 0.9 });
    [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ].forEach(([sx, sz]) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 24), tyre);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(sx * (car.width / 2 - 0.13), 0.34, (sz * car.wheelbase) / 2);
      grp.add(wheel);
    });
  }

  three.guide = v.guidelines
    ? new THREE.Mesh(
        new THREE.BufferGeometry(),
        new THREE.MeshBasicMaterial({
          vertexColors: true,
          transparent: true,
          opacity: 0.92,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      )
    : null;
  if (three.guide) {
    three.guide.renderOrder = 2;
    grp.add(three.guide);
  }
}

function guideGeometry(spec: SvsSpec, sim: SimState, r: ResolvedSpec): THREE.BufferGeometry {
  const car = spec.vehicle;
  const v = spec.view3d;
  const wheel = ((sim.steering / 15) * Math.PI) / 180;
  const direction = r.has('vehicle.gear') && sim.gear === 'REVERSE' ? 1 : -1;
  const half = car.width / 2;
  const bumper = car.length / 2 + 0.08;
  const maxFlat = Math.max(0.8, v.bowlRadius - bumper - 0.12);
  const reach = Math.min(Math.max(1.2, Math.min(2.1, v.bowlRadius - car.length * 0.5 - 0.35)), maxFlat);
  const yStatic = 0.032;
  const yDyn = 0.044;
  const steps = 28;
  const acc = GB.THEMES.night.accent;
  const pos: number[] = [];
  const col: number[] = [];

  const path3d = (offset: number, travelled: number): [number, number] => {
    if (Math.abs(wheel) < 0.004) return [offset, travelled];
    const radius = car.wheelbase / Math.tan(wheel);
    const swept = travelled / radius;
    return [-radius + (radius + offset) * Math.cos(swept), (radius + offset) * Math.sin(swept)];
  };

  const quad = (a: number[], b: number[], c: number[], d: number[], rgb3: number[]) => {
    [a, b, c, a, c, d].forEach((pt) => {
      pos.push(pt[0], pt[1], pt[2]);
      col.push(rgb3[0], rgb3[1], rgb3[2]);
    });
  };

  const strip = (from: number[], to: number[], width: number, rgb3: number[]) => {
    const dx = to[0] - from[0];
    const dz = to[2] - from[2];
    const len = Math.hypot(dx, dz) || 1;
    const ax = ((-dz / len) * width) / 2;
    const az = ((dx / len) * width) / 2;
    quad(
      [from[0] - ax, from[1], from[2] - az],
      [from[0] + ax, from[1], from[2] + az],
      [to[0] + ax, to[1], to[2] + az],
      [to[0] - ax, to[1], to[2] - az],
      rgb3
    );
  };

  // 1. Straight flat Red / Amber / Green static distance guidelines + dashed white crossbars
  const d1 = reach * 0.34;
  const d2 = reach * 0.67;
  const d3 = reach;
  const bands: Array<[number, number, number[]]> = [
    [0, d1, [0.96, 0.3, 0.28]],
    [d1, d2, [0.98, 0.74, 0.22]],
    [d2, d3, [0.28, 0.86, 0.56]],
  ];
  bands.forEach(([aD, bD, rgb3]) => {
    const az = direction * (bumper + aD);
    const bz = direction * (bumper + bD);
    strip([-half, yStatic, az], [-half, yStatic, bz], 0.095, rgb3);
    strip([half, yStatic, az], [half, yStatic, bz], 0.095, rgb3);
    const dashes = 7;
    for (let i = 0; i < dashes; i++) {
      const t0 = i / dashes;
      const t1 = (i + 0.56) / dashes;
      const x0 = -half + half * 2 * t0;
      const x1 = -half + half * 2 * t1;
      strip([x0, yStatic, bz], [x1, yStatic, bz], 0.045, [0.9, 0.94, 1]);
    }
  });

  // 2. Curved flat electric-blue dynamic steering trajectory rails
  const leftPts: Array<[number, number, number]> = [];
  const rightPts: Array<[number, number, number]> = [];
  for (let s = 0; s <= steps; s++) {
    const dist = (reach * s) / steps;
    const pl = path3d(-half, dist);
    const pr = path3d(half, dist);
    leftPts.push([pl[0], yDyn, direction * (bumper + pl[1])]);
    rightPts.push([pr[0], yDyn, direction * (bumper + pr[1])]);
  }
  const dynCol = [acc[0], acc[1], acc[2]];
  for (let s = 0; s < steps; s++) {
    strip(leftPts[s], leftPts[s + 1], 0.08, dynCol);
    strip(rightPts[s], rightPts[s + 1], 0.08, dynCol);
  }
  strip(leftPts[steps], rightPts[steps], 0.06, dynCol);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return geo;
}

function render3d(
  host: HTMLElement,
  spec: SvsSpec,
  r: ResolvedSpec,
  sim: SimState,
  flags: Record<string, boolean>,
  orbit: PreviewUiState['orbit'],
  brightness: number
): void {
  if (!init3d()) {
    host.innerHTML =
      '<div class="hmi-msg">WebGL is unavailable in this browser view. The generated Godot 3D scene is unaffected.</div>';
    return;
  }
  if (three.dom!.parentNode !== host) host.appendChild(three.dom!);
  const w = Math.max(2, host.clientWidth);
  const h = Math.max(2, host.clientHeight);
  three.renderer!.setSize(w, h, false);
  three.camera!.aspect = w / h;
  three.camera!.updateProjectionMatrix();
  build3d(spec, r);
  feeds.forEach((img, cam) => {
    if (img.ready && !three.textures![cam].primed) {
      three.textures![cam].needsUpdate = true;
      three.textures![cam].primed = true;
    }
    (three.uniforms!.camLive.value as number[])[cam] = img.ready && !sim.faults[cam] ? 1 : 0;
  });
  three.uniforms!.brightness.value = brightness || 1;
  if (three.guide) {
    three.guide.geometry.dispose();
    three.guide.geometry = guideGeometry(spec, sim, r);
    three.guide.visible = flags.guidelines_3d !== false;
  }
  const d = spec.view3d.bowlRadius * 2.4 * (orbit.zoom || 1);
  const e = (orbit.elevation * Math.PI) / 180;
  const yaw = (orbit.yaw * Math.PI) / 180;
  three.camera!.position.set(d * Math.cos(e) * Math.sin(yaw), d * Math.sin(e) + 0.6, d * Math.cos(e) * Math.cos(yaw));
  three.camera!.lookAt(0, 0.6, 0);
  three.renderer!.render(three.scene!, three.camera!);
}

function standbyHint(r: ResolvedSpec): string {
  const b = r.behavior;
  return b.openOnReverse && b.closeAboveSpeed
    ? `Opens in reverse gear; closes above ${b.closeSpeed} km/h (re-enables \u2264 ${b.reopenSpeed} km/h).`
    : b.openOnReverse
      ? 'Opens automatically in reverse gear.'
      : b.closeAboveSpeed
        ? `Closes above ${b.closeSpeed} km/h.`
        : 'Open it with the button below.';
}

export function buildHmiDom(
  screen: HTMLElement,
  spec: SvsSpec,
  r: ResolvedSpec,
  ui: PreviewUiState,
  overlays: OverlayOptions
): void {
  const H = spec.project.height;
  const u = H / 720;
  const p = r.palette;
  const view = ui.view;
  const lay = r.layout;
  const box = (b: { x: number; y: number; w: number; h: number }) => `left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px`;
  const pressed = (f: { id: string; kind: string }) =>
    f.kind === 'view' ? f.id === view : !!ui.visible[f.id as 'around_mirror' | 'blind_mirror'];
  const button = (f: { id: string; kind: string; title: string; short: string }) =>
    `<button type="button" class="hmi-btn${f.kind === 'overlay' ? ' hmi-toggle' : ''}" data-hmi="${f.id}" aria-pressed="${pressed(f)}" title="${esc(f.title)}">${glyph(GB.ICONS[f.id])}<span>${esc(f.short)}</span></button>`;
  const settings = r.features.find((f) => f.id === 'settings');
  const dock = `<div class="hmi-dock${lay.floating ? ' glass' : ''}" style="${box(lay.dock)}">${r.features
    .filter((f) => f !== settings)
    .map(button)
    .join('')}${settings ? `<i class="hmi-gap"></i><i class="hmi-rule"></i>${button(settings)}` : ''}</div>`;

  let body = '';
  let chrome = '';
  if (view === 'view_2d') {
    body =
      '<div class="hmi-view hmi-2d"><div class="hmi-feed"><canvas data-cv="feed"></canvas><canvas data-cv="guides"></canvas></div></div>';
    chrome = r.has('sensor.ultrasonic_distance') ? '<div class="hmi-pill tr" data-el="nearest"></div>' : '';
  } else if (view === 'view_3d') {
    body = '<div class="hmi-view hmi-3d" data-el="gl"></div>';
    chrome = '<div class="hmi-pill bl">Drag to orbit \u2022 Scroll to zoom</div>';
  } else if (view === 'settings') {
    const row = (id: string, label: string, on: boolean) =>
      `<button type="button" class="hmi-row" data-hmi-flag="${id}" aria-pressed="${on}"><span>${esc(label)}</span><i></i></button>`;
    const bright = r.anyCamera
      ? `<label class="hmi-slide"><span>Camera brightness</span><input type="range" data-hmi-brightness min="0.6" max="1.4" step="0.05" value="${ui.brightness || 1}" aria-label="Camera brightness"></label>`
      : '';
    chrome = `<div class="hmi-panel"><div class="hmi-title">Settings</div>${r.flags
      .map((f) => row(f.id, f.label, ui.flags[f.id] !== false))
      .join('')}${bright}${row('mock', 'Mock data', false)}</div>`;
  }

  const band = r.on('around_mirror')
    ? `<div class="hmi-band" data-pos="${spec.mirrors.aroundPosition}" style="left:${r.aroundBand.left * 100}%;right:${(1 - r.aroundBand.right) * 100}%" ${ui.visible.around_mirror ? '' : 'hidden'}><canvas data-cv="around"></canvas><div class="hmi-pill tl">Around view mirror</div></div>`
    : '';
  const blind = r.on('blind_mirror')
    ? `<div class="hmi-blind" data-el="blind" ${ui.visible.blind_mirror ? '' : 'hidden'}><canvas data-cv="blind"></canvas><div class="hmi-pill tl" data-el="blind-title"></div></div>`
    : '';

  const ring =
    view === 'view_2d'
      ? [0, 2, 4, 6].map(
          (i) =>
            `<button type="button" class="hmi-ring" data-ring="${i}" data-cam="${SIDE_CAMERAS[i / 2]}" title="${SIDES[i][0].toUpperCase() + SIDES[i].slice(1)} camera">${glyph(GB.ICONS.video)}</button>`
        )
      : view === 'view_3d'
        ? SIDES.map(
            (name, i) =>
              `<button type="button" class="hmi-ring" data-ring="${i}" data-angle="${i}" title="View from the ${name}">${glyph(GB.ICONS.video)}</button>`
          )
        : [];

  const panel = `<div class="hmi-card"><canvas data-cv="top"></canvas>${ring.join('')}</div>`;
  const status =
    `<div class="hmi-status"><span class="hmi-clock" data-el="clock"></span><span class="hmi-grow"></span>` +
    (r.has('camera.fault') ? '<span class="hmi-cam-health" data-el="cam-health">●  4/4 CAM</span>' : '') +
    (r.has('vehicle.speed') ? '<span data-el="speed"></span>' : '') +
    (r.has('vehicle.gear') ? '<span class="hmi-chip" data-el="gear"></span>' : '') +
    `</div>`;
  const side = lay.side;
  const colors = (['bg', 'surface', 'raised', 'line', 'text', 'dim', 'accent', 'active'] as const)
    .map((k) => `--${k}:${rgb(p[k])}`)
    .join(';');

  screen.innerHTML =
    `<div class="hmi" data-bar="${spec.layout.iconBar}" data-theme="${spec.layout.appearance === 'day' ? 'day' : 'night'}" style="--u:${u}px;--fs:${Math.round(H / 30)}px;--aspect:${r.viewAspect};${colors};--edge:${rgb(p.edge, p.edgeAlpha)};--glow:${rgb(p.accent, 0.26)};--glass:${rgb(p.surface, 0.86)}">` +
    `<div class="hmi-stage" style="${box(lay.stage)}">${body}<div class="hmi-safe" style="inset:${lay.safe.top}px ${lay.safe.right}px ${lay.safe.bottom}px ${lay.safe.left}px">${chrome}${band}${blind}${overlays.showSafeAreas ? '<div class="hmi-overlay-safe"></div>' : ''}</div>` +
    (r.safety.degradedBanner ? '<div class="hmi-safety-banner" data-el="safety-banner" hidden></div>' : '') +
    (r.behavior.reverseHoldSec > 0 ? '<div class="hmi-hold-pill" data-el="hold-pill" hidden></div>' : '') +
    `</div>` +
    `<div class="hmi-side" style="${box(side)}">${status}${panel}</div>${dock}` +
    `<div class="hmi-standby" data-el="standby" hidden>${glyph(GB.ICONS.video)}<b>Surround view is closed</b><span>${esc(standbyHint(r))}</span><button type="button" data-hmi-open="1" data-el="open">Open camera view</button></div>` +
    (r.early
      ? `<div class="hmi-early" data-el="early" data-fit="${r.behavior.fill ? 'fill' : 'whole'}" hidden><div><canvas data-cv="early"></canvas></div></div>`
      : '') +
    (overlays.showDiagHud ? '<div class="hmi-diag-hud" data-el="diag-hud"></div>' : '') +
    (overlays.showPixelGrid ? '<div class="hmi-overlay-grid"></div>' : '') +
    `</div>`;
}

export function paintHmiDom(
  screen: HTMLElement,
  spec: SvsSpec,
  r: ResolvedSpec,
  ui: PreviewUiState,
  sim: SimState
): void {
  const fs = Math.round(spec.project.height / 30);
  const q = <T extends HTMLElement = HTMLElement>(sel: string) => screen.querySelector<T>(sel);
  const el = <T extends HTMLElement = HTMLElement>(name: string) => q<T>(`[data-el="${name}"]`);

  const early = el('early');
  const earlyOn = !!early && !!sim.early;
  const shown = ui.open !== false && !earlyOn;

  ['.hmi-stage', '.hmi-side', '.hmi-dock'].forEach((sel) => {
    const node = q(sel);
    if (node) node.hidden = !shown;
  });

  const standby = el('standby');
  if (standby) {
    standby.hidden = ui.open !== false || earlyOn;
    const openBtn = el<HTMLButtonElement>('open');
    if (openBtn) openBtn.disabled = !ui.canOpen;
  }

  if (early) {
    early.hidden = !earlyOn;
    const earlyCv = q<HTMLCanvasElement>('canvas[data-cv="early"]');
    if (earlyOn && earlyCv) {
      drawFeed(earlyCv, 1, { fontSize: fs, focusY: 0.75, fault: !!sim.faults[1], brightness: ui.brightness });
    }
  }

  const diagHud = el('diag-hud');
  if (diagHud) {
    const faultList = sim.faults
      .map((f, i) => (f ? CAM_LABEL[i] : null))
      .filter(Boolean)
      .join(', ');
    diagHud.textContent = [
      `SVS HMI DIAGNOSTICS  |  Godot ${GB.GODOT_MIN} .NET (${r.deploy.renderer})`,
      `Mode: ${ui.mode}  |  Degraded: ${ui.degraded ? 'YES' : 'NO'}  |  Pipeline: ${r.bridge.cameraPipeline}`,
      `Watchdogs: Bus ${r.safety.signalTimeoutMs}ms (${sim.staleSignals ? 'STALE' : 'OK'}) / Cam ${r.safety.frameTimeoutMs}ms`,
      `Speed: ${Math.round(sim.speed)} km/h (Close>${r.behavior.closeSpeed} / Reopen<=${r.behavior.reopenSpeed})  Gear: ${sim.gear}`,
      faultList ? `Faulted Cams: ${faultList}` : 'Cameras: 4/4 Nominal (30.0 FPS)',
    ].join('\n');
  }

  if (!shown) return;

  const safetyBanner = el('safety-banner');
  if (safetyBanner) {
    safetyBanner.hidden = !ui.degraded;
    if (ui.degraded) {
      safetyBanner.textContent = `DEGRADED: ${ui.degradedReason} \u2014 Check surroundings directly`;
    }
  }

  const holdPill = el('hold-pill');
  if (holdPill) {
    holdPill.hidden = !(sim.reverseHoldRemaining > 0.05);
    if (!holdPill.hidden) {
      holdPill.textContent = `Hold  ${sim.reverseHoldRemaining.toFixed(1)}s`;
    }
  }

  const band = q('.hmi-band');
  if (band) band.hidden = !ui.visible.around_mirror;

  const blind = el('blind');
  if (blind) {
    blind.hidden = !ui.visible.blind_mirror;
    blind.dataset.side = ui.blindRight ? 'right' : 'left';
  }

  screen.querySelectorAll<HTMLElement>('.hmi-btn').forEach((b) => {
    const f = r.features.find((x) => x.id === b.dataset.hmi);
    if (f) {
      b.setAttribute(
        'aria-pressed',
        String(f.kind === 'view' ? f.id === ui.view : !!ui.visible[f.id as 'around_mirror' | 'blind_mirror'])
      );
    }
  });

  const now = new Date();
  const clockEl = el('clock');
  if (clockEl) clockEl.textContent = `${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, '0')}`;
  const camHealthEl = el('cam-health');
  if (camHealthEl) {
    const ok = sim.faults.filter((f) => !f).length;
    const hasFault = ok < 4;
    camHealthEl.dataset.fault = String(hasFault);
    camHealthEl.textContent = hasFault ? `\u25B2  ${ok}/4 FAULT` : `\u25CF  4/4 CAM`;
  }
  const speedEl = el('speed');
  if (speedEl) speedEl.textContent = `${Math.round(sim.speed)} km/h`;
  const gearEl = el('gear');
  if (gearEl) {
    gearEl.textContent = { PARK: 'P', REVERSE: 'R', NEUTRAL: 'N', DRIVE: 'D' }[sim.gear] || 'P';
    gearEl.dataset.reverse = String(sim.gear === 'REVERSE');
  }

  const cv = (name: string) => q<HTMLCanvasElement>(`canvas[data-cv="${name}"]`);
  const feedCv = cv('feed');
  if (feedCv) {
    drawFeed(feedCv, ui.cam, { fontSize: fs, fault: !!sim.faults[ui.cam], brightness: ui.brightness });
    const guidesCv = cv('guides');
    if (guidesCv) {
      const show = ui.cam <= 1 && !sim.faults[ui.cam] && (spec.view2d.staticGuidelines || spec.view2d.dynamicGuidelines);
      guidesCv.style.display = show ? '' : 'none';
      if (show) drawGuidelines(guidesCv, spec, r, sim, ui.flags, ui.cam);
    }
    const pill = el('nearest');
    if (pill) {
      const d = nearestObstacle(sim);
      pill.hidden = d > 1.5;
      pill.textContent = `Obstacle  ${d.toFixed(1)} m`;
    }
  }

  const topCv = cv('top');
  if (topCv) {
    drawTop(topCv, spec, sim, ui, r);
    screen.querySelectorAll<HTMLElement>('.hmi-ring').forEach((b) => {
      const pt = ringPoint(Number(b.dataset.ring), topCv.width, topCv.height, spec.vehicle);
      b.style.left = pt[0] + 'px';
      b.style.top = pt[1] + 'px';
      const camera = b.dataset.cam !== undefined ? Number(b.dataset.cam) : -1;
      b.setAttribute('aria-pressed', String(camera >= 0 ? camera === ui.cam : Number(b.dataset.angle) === ui.angle));
      b.classList.toggle('fault', camera >= 0 && r.has('camera.fault') && !!sim.faults[camera]);
    });
  }

  const aroundCv = cv('around');
  if (band && !band.hidden && aroundCv) {
    drawFeed(aroundCv, 1, { fontSize: fs, mirrored: true, focusY: 0.3, fault: !!sim.faults[1], brightness: ui.brightness });
  }

  const blindCv = cv('blind');
  if (blind && !blind.hidden && blindCv) {
    const side = ui.blindRight ? 3 : 2;
    drawFeed(blindCv, side, { fontSize: fs, focusY: 0.3, fault: !!sim.faults[side], brightness: ui.brightness });
    const titleEl = el('blind-title');
    if (titleEl) titleEl.textContent = ui.blindRight ? 'Right blind spot' : 'Left blind spot';
  }

  const gl = el('gl');
  if (gl) render3d(gl, spec, r, sim, ui.flags, ui.orbit, ui.brightness);
}

/** Captures the active preview stage (2D or 3D) as a PNG download for engineering reports. */
export function captureStageSnapshot(screen: HTMLElement, projectName: string): boolean {
  const gl = screen.querySelector<HTMLCanvasElement>('.hmi-gl');
  const feed = screen.querySelector<HTMLCanvasElement>('canvas[data-cv="feed"]');
  const target = gl || feed;
  if (!target) return false;
  try {
    const url = target.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${projectName}_preview.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    return true;
  } catch {
    return false;
  }
}
