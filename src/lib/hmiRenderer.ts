import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { projectGroundToUv } from './calibrationSolver';
import { GB, getBundledAssets, onBundledAssetsLoaded } from './generator';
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

export function isFlagOn(flags: Record<string, boolean>, r: ResolvedSpec, id: string): boolean {
  if (id in flags) return !!flags[id];
  const def = r.flags.find((f) => f.id === id);
  return def ? def.def !== false : true;
}

const RED = [0.98, 0.28, 0.30];
const AMBER = [0.96, 0.75, 0.26];
const GREEN = [0.22, 0.88, 0.58];
const PATH = [0.29, 0.655, 0.985];
const BANDS = [0.4, 0.68, 0.96, 1.24];
const BAND_WIDTH = 0.15;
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
  hydratedKey?: string;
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

const feeds: LoadedImg[] = CAMS.map(() => makeLoadedImg(''));
const bevFeed: LoadedImg = makeLoadedImg('');
const suvCarImg: LoadedImg = makeLoadedImg('');

function hydrateStaticImages(): void {
  const assets = getBundledAssets();
  CAMS.forEach((name, idx) => {
    const key = `feeds/${name}.jpg`;
    const b64 = assets[key];
    if (b64 && feeds[idx].hydratedKey !== key) {
      feeds[idx].hydratedKey = key;
      feeds[idx].src = 'data:image/jpeg;base64,' + b64;
    }
  });
  const bevB64 = assets['feeds/bev_top.jpg'];
  if (bevB64 && bevFeed.hydratedKey !== 'feeds/bev_top.jpg') {
    bevFeed.hydratedKey = 'feeds/bev_top.jpg';
    bevFeed.src = 'data:image/jpeg;base64,' + bevB64;
  }
  const suvB64 = assets['vehicle/car_top_suv.png'];
  if (suvB64 && suvCarImg.hydratedKey !== 'vehicle/car_top_suv.png') {
    suvCarImg.hydratedKey = 'vehicle/car_top_suv.png';
    suvCarImg.src = 'data:image/png;base64,' + suvB64;
  }
}

export function getCameraFeedImage(cam: number): HTMLImageElement | null {
  hydrateStaticImages();
  const img = feeds[cam];
  return img && img.ready && img.naturalWidth > 0 ? img : null;
}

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

const carArt: Record<string, LoadedImg> = {};
function getCarImage(appearance: string): LoadedImg {
  if (suvCarImg.ready && suvCarImg.naturalHeight > 0) return suvCarImg;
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

function resolveFeedSource(cam: number): { drawSource: CanvasImageSource | null; naturalW: number; naturalH: number } {
  const live = liveVideos[cam];
  const src = feeds[cam];
  if (live && live.video.readyState >= 2 && live.video.videoWidth > 0 && live.video.videoHeight > 0) {
    return { drawSource: live.video, naturalW: live.video.videoWidth, naturalH: live.video.videoHeight };
  }
  if (src?.ready && src.naturalWidth > 0 && src.naturalHeight > 0) {
    return { drawSource: src, naturalW: src.naturalWidth, naturalH: src.naturalHeight };
  }
  return { drawSource: null, naturalW: 0, naturalH: 0 };
}

function drawFaultRegion(
  g: CanvasRenderingContext2D,
  cam: number,
  x0: number,
  y0: number,
  w: number,
  h: number,
  fontSize: number
): void {
  const titleSize = Math.max(12, Math.min(fontSize, h * 0.14));
  const subSize = Math.max(10, Math.round(titleSize * 0.72));
  const cx = x0 + w * 0.5;
  const cy = y0 + h * 0.5;
  if (h >= 110) {
    const rad = Math.min(20, Math.max(10, h * 0.065));
    const topY = cy - titleSize * 1.35;
    g.beginPath();
    g.moveTo(cx, topY - rad);
    g.lineTo(cx - rad * 1.08, topY + rad * 0.8);
    g.lineTo(cx + rad * 1.08, topY + rad * 0.8);
    g.closePath();
    g.fillStyle = 'rgba(242, 86, 82, 0.22)';
    g.fill();
    g.strokeStyle = 'rgb(242, 86, 82)';
    g.lineWidth = Math.max(2, rad * 0.12);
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
}

function drawFeed(
  cv: HTMLCanvasElement,
  cam: number,
  opt: { fontSize: number; fault: boolean; brightness: number; mirrored?: boolean; focusY?: number }
): void {
  const { g, w, h } = fitCanvas(cv);
  g.fillStyle = '#0d0f13';
  g.fillRect(0, 0, w, h);
  cv.style.filter = opt.fault || !opt.brightness || opt.brightness === 1 ? '' : `brightness(${opt.brightness})`;

  if (opt.fault) {
    drawFaultRegion(g, cam, 0, 0, w, h, opt.fontSize);
    return;
  }

  const { drawSource, naturalW, naturalH } = resolveFeedSource(cam);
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

function drawCurbSplitFeed(
  cv: HTMLCanvasElement,
  sim: SimState,
  opt: { fontSize: number; brightness: number }
): void {
  const { g, w, h } = fitCanvas(cv);
  g.fillStyle = '#090c11';
  g.fillRect(0, 0, w, h);
  cv.style.filter = !opt.brightness || opt.brightness === 1 ? '' : `brightness(${opt.brightness})`;

  const halfW = Math.floor(w * 0.5);
  const sides: Array<{ cam: number; x0: number; pw: number; label: string; clearanceM: number; rightSide: boolean }> = [
    {
      cam: 2,
      x0: 0,
      pw: halfW,
      label: 'LEFT WHEEL  \u00B7  CURB',
      clearanceM: Math.max(0.12, Math.min(1.2, 0.34 + 0.22 * Math.sin(sim.t * 0.85 + 0.4))),
      rightSide: false,
    },
    {
      cam: 3,
      x0: halfW,
      pw: w - halfW,
      label: 'RIGHT WHEEL  \u00B7  CURB',
      clearanceM: Math.max(0.12, Math.min(1.2, 0.38 + 0.22 * Math.cos(sim.t * 0.85 + 1.1))),
      rightSide: true,
    },
  ];

  sides.forEach(({ cam, x0, pw, label, clearanceM, rightSide }) => {
    g.save();
    g.beginPath();
    g.rect(x0, 0, pw, h);
    g.clip();

    if (sim.faults[cam]) {
      drawFaultRegion(g, cam, x0, 0, pw, h, opt.fontSize * 0.85);
    } else {
      const { drawSource, naturalW, naturalH } = resolveFeedSource(cam);
      if (drawSource && naturalW && naturalH) {
        const cropW = naturalW * 0.62;
        const cropH = naturalH * 0.78;
        const sx = rightSide ? naturalW * 0.24 : naturalW * 0.14;
        const sy = naturalH * 0.18;
        g.drawImage(drawSource, sx, sy, cropW, cropH, x0, 0, pw, h);
      }
      // Subtle rim-saver curbside guide line + clearance gauge
      const col = clearanceM < 0.25 ? RED : clearanceM < 0.45 ? AMBER : GREEN;
      const lineX = rightSide ? x0 + pw * 0.22 : x0 + pw * 0.78;
      g.strokeStyle = rgb(col, 0.86);
      g.lineWidth = Math.max(2.4, h * 0.0055);
      g.setLineDash([10, 7]);
      g.beginPath();
      g.moveTo(lineX, h * 0.28);
      g.lineTo(rightSide ? lineX + pw * 0.08 : lineX - pw * 0.08, h * 0.92);
      g.stroke();
      g.setLineDash([]);

      // Top-corner smoked glass label + clearance readout
      const fsPill = Math.max(10, Math.round(h * 0.023));
      const padX = Math.max(9, Math.round(fsPill * 0.65));
      const pillH = Math.round(fsPill * 2.0);
      const text = `${label}   ${Math.round(clearanceM * 100)} CM`;
      g.font = `700 ${fsPill}px Manrope, system-ui, sans-serif`;
      const pillW = Math.round(g.measureText(text).width + padX * 2);
      const px = x0 + Math.round(h * 0.024);
      const py = Math.round(h * 0.024);
      g.fillStyle = 'rgba(8, 11, 17, 0.84)';
      g.strokeStyle = rgb(col, 0.55);
      g.lineWidth = 1.2;
      g.beginPath();
      g.roundRect(px, py, pillW, pillH, 8);
      g.fill();
      g.stroke();
      g.fillStyle = 'rgba(238, 245, 255, 0.96)';
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.fillText(text, px + padX, py + pillH * 0.5 + 0.5);
    }
    g.restore();
  });

  // Machined titanium center divider bar
  const grad = g.createLinearGradient(halfW - 2, 0, halfW + 2, h);
  grad.addColorStop(0, 'rgba(182, 208, 244, 0.16)');
  grad.addColorStop(0.5, 'rgba(218, 234, 255, 0.68)');
  grad.addColorStop(1, 'rgba(182, 208, 244, 0.16)');
  g.fillStyle = 'rgba(4, 6, 10, 0.88)';
  g.fillRect(halfW - 3, 0, 6, h);
  g.fillStyle = grad;
  g.fillRect(halfW - 1, 0, 2, h);
}

function drawEarlyReticle(cv: HTMLCanvasElement): void {
  const w = cv.width;
  const h = cv.height;
  if (w < 40 || h < 40) return;
  const g = cv.getContext('2d');
  if (!g) return;
  const tiers: Array<[number, number, number[]]> = [
    [0.86, 0.30, RED],
    [0.72, 0.24, AMBER],
    [0.60, 0.19, GREEN],
  ];
  g.save();
  g.lineCap = 'round';
  g.lineWidth = Math.max(2.6, h * 0.0055);
  for (let i = 0; i < tiers.length; i++) {
    const [yFrac, halfSpan, col] = tiers[i];
    const y = h * yFrac;
    const xl = w * (0.5 - halfSpan);
    const xr = w * (0.5 + halfSpan);
    g.strokeStyle = rgb(col, 0.9);
    g.beginPath();
    g.moveTo(xl, y);
    g.lineTo(xl + w * 0.055, y);
    g.moveTo(xr - w * 0.055, y);
    g.lineTo(xr, y);
    g.stroke();
    if (i < tiers.length - 1) {
      const [nyFrac, nHalf] = tiers[i + 1];
      const ny = h * nyFrac;
      g.beginPath();
      g.moveTo(xl, y);
      g.lineTo(w * (0.5 - nHalf), ny);
      g.moveTo(xr, y);
      g.lineTo(w * (0.5 + nHalf), ny);
      g.stroke();
    }
  }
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
  const near = 0.5;
  const far = 3.0;
  const aspect = w / Math.max(1, h);
  const project = (x: number, y: number): [number, number] => {
    const uv = projectGroundToUv(x, y, cal, aspect);
    return [uv.u * w, uv.v * h];
  };
  const half = spec.vehicle.width / 2;
  const showStatic = spec.view2d.staticGuidelines && isFlagOn(flags, r, 'static_guidelines');
  const showDyn = spec.view2d.dynamicGuidelines && isFlagOn(flags, r, 'dynamic_guidelines');
  const wheel = ((sim.steering / 15) * Math.PI) / 180;

  const strokeLuxury = (
    p: [number, number],
    q: [number, number],
    color: number[],
    width: number,
    alpha = 1
  ): void => {
    g.setLineDash([]);
    g.lineCap = 'round';
    g.strokeStyle = `rgba(4, 7, 13, ${0.44 * alpha})`;
    g.lineWidth = width * 2.15;
    g.beginPath();
    g.moveTo(p[0], p[1]);
    g.lineTo(q[0], q[1]);
    g.stroke();

    g.strokeStyle = rgb(color, 0.24 * alpha);
    g.lineWidth = width * 1.75;
    g.beginPath();
    g.moveTo(p[0], p[1]);
    g.lineTo(q[0], q[1]);
    g.stroke();

    g.strokeStyle = rgb(color, 0.96 * alpha);
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(p[0], p[1]);
    g.lineTo(q[0], q[1]);
    g.stroke();

    const core = color.map((c) => c * 0.3 + 0.7);
    g.strokeStyle = rgb(core, 0.88 * alpha);
    g.lineWidth = Math.max(1.2, width * 0.3);
    g.beginPath();
    g.moveTo(p[0], p[1]);
    g.lineTo(q[0], q[1]);
    g.stroke();
  };

  // 1. Dynamic Ackermann translucent glass carpet + centerline pulse ticks (beneath rails)
  if (showDyn) {
    const dynHalf = showStatic ? half * 0.94 : half;
    const steps = 28;
    for (let step = 0; step < steps; step++) {
      const t0 = step / steps;
      const t1 = (step + 1) / steps;
      const d0 = near + (far - near) * t0;
      const d1 = near + (far - near) * t1;
      const l0 = project(...pathPoint(wheel, -dynHalf, d0, spec.vehicle.wheelbase));
      const r0 = project(...pathPoint(wheel, dynHalf, d0, spec.vehicle.wheelbase));
      const r1 = project(...pathPoint(wheel, dynHalf, d1, spec.vehicle.wheelbase));
      const l1 = project(...pathPoint(wheel, -dynHalf, d1, spec.vehicle.wheelbase));
      const aMid = 0.24 + (0.03 - 0.24) * ((t0 + t1) * 0.5);
      g.fillStyle = rgb(PATH, aMid);
      g.beginPath();
      g.moveTo(l0[0], l0[1]);
      g.lineTo(r0[0], r0[1]);
      g.lineTo(r1[0], r1[1]);
      g.lineTo(l1[0], l1[1]);
      g.closePath();
      g.fill();

      if (step % 4 === 1) {
        const c0 = project(...pathPoint(wheel, 0, d0, spec.vehicle.wheelbase));
        const c1 = project(...pathPoint(wheel, 0, d1, spec.vehicle.wheelbase));
        g.setLineDash([]);
        g.lineCap = 'round';
        g.strokeStyle = `rgba(214, 242, 255, ${0.55 - 0.43 * t0})`;
        g.lineWidth = Math.max(2, h * 0.004);
        g.beginPath();
        g.moveTo(c0[0], c0[1]);
        g.lineTo(c1[0], c1[1]);
        g.stroke();
      }
    }
  }

  // 2. Static laser-etched rails + smoked-glass distance callout pills
  if (showStatic) {
    const width = Math.max(3.2, h * 0.0085);
    const fontSize = Math.max(11, Math.round(h * 0.026));
    const bands: Array<[number, number, number[]]> = [
      [near, 1, RED],
      [1, 2, AMBER],
      [2, far, GREEN],
    ];
    bands.forEach(([a, b, color]) => {
      [-1, 1].forEach((side) => {
        const segs = 6;
        for (let s = 0; s < segs; s++) {
          const d0 = a + ((b - a) * s) / segs;
          const d1 = a + ((b - a) * (s + 1)) / segs;
          strokeLuxury(project(side * half, d0), project(side * half, d1), color, width);
        }
      });
      const l = project(-half, b);
      const rightPt = project(half, b);
      g.lineCap = 'butt';
      g.setLineDash([width * 1.6, width * 1.5]);
      g.strokeStyle = 'rgba(4, 8, 14, 0.44)';
      g.lineWidth = Math.max(2.6, width * 0.72);
      g.beginPath();
      g.moveTo(l[0], l[1]);
      g.lineTo(rightPt[0], rightPt[1]);
      g.stroke();

      g.strokeStyle = 'rgba(240, 247, 255, 0.84)';
      g.lineWidth = Math.max(1.8, width * 0.36);
      g.beginPath();
      g.moveTo(l[0], l[1]);
      g.lineTo(rightPt[0], rightPt[1]);
      g.stroke();

      if (spec.view2d.distanceLabels) {
        const label = `${b.toFixed(1)} m`;
        g.setLineDash([]);
        g.font = `700 ${fontSize}px Manrope, system-ui, sans-serif`;
        const tw = g.measureText(label).width;
        const padX = Math.max(6, fontSize * 0.45);
        const padY = Math.max(3, fontSize * 0.24);
        const px0 = rightPt[0] + width * 2.1;
        const py0 = rightPt[1] - fontSize * 0.5 - padY;
        const pw = tw + padX * 2;
        const ph = fontSize + padY * 2;
        g.fillStyle = 'rgba(9, 12, 18, 0.78)';
        g.strokeStyle = 'rgba(220, 235, 255, 0.22)';
        g.lineWidth = 1;
        g.beginPath();
        g.roundRect(px0, py0, pw, ph, 6);
        g.fill();
        g.stroke();
        g.fillStyle = 'rgba(242, 247, 255, 0.96)';
        g.textAlign = 'left';
        g.textBaseline = 'middle';
        g.fillText(label, px0 + padX, rightPt[1] + 0.5);
      }
    });
  }

  // 3. Dynamic dual-core laser-etched trajectory rails & end-cap
  if (showDyn) {
    const dynHalf = showStatic ? half * 0.94 : half;
    const width = Math.max(2.8, h * 0.0078);
    const steps = 28;
    [-1, 1].forEach((side) => {
      let prev = project(...pathPoint(wheel, side * dynHalf, near, spec.vehicle.wheelbase));
      for (let step = 1; step <= steps; step++) {
        const t = step / steps;
        const p = project(...pathPoint(wheel, side * dynHalf, near + (far - near) * t, spec.vehicle.wheelbase));
        strokeLuxury(prev, p, PATH, width * (1 - 0.32 * t), 1 - 0.64 * t);
        prev = p;
      }
    });
    const farL = project(...pathPoint(wheel, -dynHalf, far, spec.vehicle.wheelbase));
    const farR = project(...pathPoint(wheel, dynHalf, far, spec.vehicle.wheelbase));
    strokeLuxury(farL, farR, PATH, width * 0.55, 0.52);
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
  const isDay = spec.layout.appearance === 'day';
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
    g.fillStyle = isDay ? 'rgba(8,11,16,0.14)' : 'rgba(6,8,13,0.26)';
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
    const ox = X(origin[0]);
    const oy = Y(origin[1]);
    const rad = MARGIN * unit;
    const fan = g.createRadialGradient(ox, oy, 0, ox, oy, rad);
    fan.addColorStop(0, rgb(p.accent, 0.38));
    fan.addColorStop(1, rgb(p.accent, 0));
    g.fillStyle = fan;
    g.beginPath();
    g.moveTo(ox, oy);
    g.arc(ox, oy, rad, facing - 0.96, facing + 0.96);
    g.closePath();
    g.fill();

    g.strokeStyle = rgb(p.accent, 0.28);
    g.lineWidth = 1.4;
    [-0.96, 0.96].forEach((da) => {
      g.beginPath();
      g.moveTo(ox, oy);
      g.lineTo(ox + Math.cos(facing + da) * rad, oy + Math.sin(facing + da) * rad);
      g.stroke();
    });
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
    const trackFill = isDay ? 'rgba(13, 20, 36, 0.085)' : 'rgba(225, 240, 255, 0.068)';
    const trackRim = isDay ? 'rgba(13, 20, 36, 0.14)' : 'rgba(225, 240, 255, 0.13)';
    const light = (cx: number, cy: number, band: number, from: number, to: number) => {
      if (band < 0) return;
      const rPx = (0.25 + BANDS[band]) * unit;
      const wPx = BAND_WIDTH * unit;
      const a0 = Math.min(from, to);
      const a1 = Math.max(from, to);
      [
        [2.8, 0.12],
        [1.65, 0.26],
        [0.95, 0.94],
      ].forEach(([k, alpha]) => {
        g.strokeStyle = rgb(LEVELS[band], alpha);
        g.lineWidth = wPx * k;
        g.beginPath();
        g.arc(cx, cy, rPx, a0, a1);
        g.stroke();
      });
      const lead = LEVELS[band].map((c) => c * 0.35 + 0.65);
      g.strokeStyle = rgb(lead, 0.96);
      g.lineWidth = Math.max(1.5, wPx * 0.22);
      g.beginPath();
      g.arc(cx, cy, rPx - wPx * 0.36, a0, a1);
      g.stroke();
    };
    g.lineCap = 'butt';
    for (let side = 0; side < 4; side++) {
      if (faulted(side)) continue;
      const cx = X(centres[side][0]);
      const cy = Y(centres[side][1]);
      const from = facings[side] - ARC;
      const to = facings[side] + ARC;
      BANDS.forEach((d) => {
        const rPx = (0.25 + d) * unit;
        const wPx = BAND_WIDTH * unit;
        g.strokeStyle = trackFill;
        g.lineWidth = wPx;
        g.beginPath();
        g.arc(cx, cy, rPx, from, to);
        g.stroke();

        g.strokeStyle = trackRim;
        g.lineWidth = 1;
        g.beginPath();
        g.arc(cx, cy, rPx - wPx * 0.46, from, to);
        g.stroke();
      });
      if (traffic) light(cx, cy, within(TRAFFIC_LIMITS, mockTraffic(sim.t, side)), from, to);
      if (sonic && side < 2) {
        const per = SENSORS / 2;
        const slice = (ARC * 2) / per;
        const turn = side === 0 ? 1 : -1;
        for (let slot = 0; slot < per; slot++) {
          const gap = 0.022 * turn;
          const start = facings[side] + (slot * slice - ARC) * turn + gap;
          const end = start + slice * turn - gap * 2;
          light(cx, cy, within(PARKING_LIMITS, mockDistance(sim.t, side * per + slot)), start, end);
        }
      }
    }
  }

  if (spec.view2d.topViewGuidelines && r.has('vehicle.steering_angle') && isFlagOn(ui.flags, r, 'top_view_guidelines')) {
    const mode = angles ? (reverse ? 1 : -1) : cam === 0 ? -1 : cam === 1 ? 1 : 0;
    if (mode !== 0 && !faulted(mode > 0 ? 1 : 0)) {
      const wheel = ((sim.steering / 15) * Math.PI) / 180;
      const count = 15;
      const leftPts: Array<[number, number]> = [];
      const rightPts: Array<[number, number]> = [];
      for (let step = 0; step <= count; step++) {
        const dist = (MARGIN * 0.84 * step) / count;
        const pl = pathPoint(wheel, -hx, dist, car.wheelbase);
        const pr = pathPoint(wheel, hx, dist, car.wheelbase);
        leftPts.push([X(pl[0]), Y(mode * (hy + pl[1]))]);
        rightPts.push([X(pr[0]), Y(mode * (hy + pr[1]))]);
      }
      for (let step = 0; step < count; step++) {
        const aMid = 0.22 * (1 - step / count);
        g.fillStyle = rgb(PATH, aMid);
        g.beginPath();
        g.moveTo(leftPts[step][0], leftPts[step][1]);
        g.lineTo(rightPts[step][0], rightPts[step][1]);
        g.lineTo(rightPts[step + 1][0], rightPts[step + 1][1]);
        g.lineTo(leftPts[step + 1][0], leftPts[step + 1][1]);
        g.closePath();
        g.fill();
      }
      g.lineCap = 'round';
      const corePath = PATH.map((c) => c * 0.68 + 0.32);
      [leftPts, rightPts].forEach((pts) => {
        for (let step = 0; step < count; step++) {
          const fade = 1 - (0.78 * step) / count;
          g.strokeStyle = rgb(PATH, 0.25 * fade);
          g.lineWidth = 5.5;
          g.beginPath();
          g.moveTo(pts[step][0], pts[step][1]);
          g.lineTo(pts[step + 1][0], pts[step + 1][1]);
          g.stroke();

          g.strokeStyle = rgb(corePath, fade);
          g.lineWidth = 2.6;
          g.beginPath();
          g.moveTo(pts[step][0], pts[step][1]);
          g.lineTo(pts[step + 1][0], pts[step + 1][1]);
          g.stroke();
        }
      });
    }
  }

  const art = getCarImage(isDay ? 'day' : 'night');
  if (art.ready && art.naturalHeight > 0) {
    const drawH = hy * 2.18 * unit;
    const drawW = drawH * (art.naturalWidth / art.naturalHeight);
    g.save();
    g.shadowColor = 'rgba(0, 0, 0, 0.68)';
    g.shadowBlur = 18;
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

/* ---- Bundled Three.js 3D Bowl Engine (6-DoF optics, ClearSight Transparent Chassis & 3D PDC Curtains) ---- */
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
  prox?: THREE.Mesh | null;
  carGlbTemplate?: THREE.Object3D | null;
  carGlbBox?: THREE.Box3 | null;
  carGlbLoading?: boolean;
  studioEnvTex?: THREE.Texture | null;
  studioEnvLoading?: boolean;
  wheelFL?: THREE.Object3D | null;
  wheelFR?: THREE.Object3D | null;
  wheelRL?: THREE.Object3D | null;
  wheelRR?: THREE.Object3D | null;
  indLMats?: THREE.MeshStandardMaterial[];
  indRMats?: THREE.MeshStandardMaterial[];
  tailMats?: THREE.MeshStandardMaterial[];
  ghostMats?: Array<{ mat: THREE.Material; isGlass: boolean }>;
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
uniform float camK2[4];
uniform float camLive[4];
uniform vec2 carHalf;
uniform vec3 blindColor;
uniform vec3 fadeColor;
uniform float fadeFrom;
uniform float fadeTo;
uniform float brightness;
uniform float transparentChassis;
uniform float odometryScroll;
varying vec3 carPoint;

vec4 tapRaw(sampler2D feed, vec3 origin, vec3 right, vec3 up, vec3 forward, vec2 lens, float distK1, float distK2, vec3 point) {
  vec3 ray = point - origin;
  float depth = dot(ray, forward);
  vec2 fwdXz = forward.xz;
  float horizDepth = dot(ray.xz, fwdXz / max(0.001, length(fwdXz)));
  if (depth <= 0.05 || horizDepth <= 0.02) return vec4(0.0);
  vec2 plane = vec2(dot(ray, right), dot(ray, up)) / (depth * lens);
  float r2 = min(dot(plane, plane), 2.5);
  plane *= 1.0 + distK1 * r2 + distK2 * r2 * r2;
  float inside = min(1.0 - abs(plane.x), 1.0 - abs(plane.y));
  float frameW = smoothstep(0.0, 0.16, inside) * smoothstep(0.02, 0.24, horizDepth);
  if (frameW <= 0.0) return vec4(0.0);
  float viewW = pow(clamp(depth / length(ray), 0.0, 1.0), 1.25);
  return vec4(texture2D(feed, plane * 0.5 + 0.5).rgb, frameW * viewW);
}

vec4 tapClamped(sampler2D feed, vec3 origin, vec3 right, vec3 up, vec3 forward, vec2 lens, float distK1, float distK2, float live, vec3 point) {
  vec3 ray = point - origin;
  vec2 fwdXz = forward.xz;
  float horizDepth = dot(ray.xz, fwdXz / max(0.001, length(fwdXz)));
  float depth = max(0.12, dot(ray, forward));
  vec2 plane = vec2(dot(ray, right), dot(ray, up)) / (depth * lens);
  float r2 = min(dot(plane, plane), 2.5);
  plane *= 1.0 + distK1 * r2 + distK2 * r2 * r2;
  float maxY = mix(-0.42, 0.992, smoothstep(0.05, 0.45, point.y));
  vec2 clamped = vec2(clamp(plane.x, -0.992, 0.992), clamp(plane.y, -0.992, maxY));
  float outX = max(0.0, abs(plane.x) - 0.96);
  float fwdW = smoothstep(-0.08, 0.26, horizDepth) * exp(-3.2 * outX);
  return vec4(texture2D(feed, clamped * 0.5 + 0.5).rgb, live * fwdW);
}

int quarterIndex(vec3 point) {
  float ahead = -point.z - carHalf.y;
  float behind = point.z - carHalf.y;
  float beside = abs(point.x) - carHalf.x;
  if (ahead >= beside && ahead >= behind) return 0;
  if (behind >= beside) return 1;
  return point.x < 0.0 ? 2 : 3;
}

float camLiveAt(int idx) {
  if (idx == 0) return camLive[0];
  if (idx == 1) return camLive[1];
  if (idx == 2) return camLive[2];
  return camLive[3];
}

void main() {
  float d0 = -carPoint.z - carHalf.y;
  float d1 =  carPoint.z - carHalf.y;
  float d2 = -carPoint.x - carHalf.x;
  float d3 =  carPoint.x - carHalf.x;
  float dMax = max(max(d0, d1), max(d2, d3));
  float seamW = 0.46 + 0.14 * max(0.0, length(carPoint.xz) - 2.0);

  float s0 = smoothstep(-seamW, 0.0, d0 - dMax) + 0.002;
  float s1 = smoothstep(-seamW, 0.0, d1 - dMax) + 0.002;
  float s2 = smoothstep(-seamW, 0.0, d2 - dMax) + 0.002;
  float s3 = smoothstep(-seamW, 0.0, d3 - dMax) + 0.002;

  vec4 t0 = tapRaw(feedFront, camOrigin[0], camRight[0], camUp[0], camForward[0], camLens[0], camDistortion[0], camK2[0], carPoint);
  vec4 t1 = tapRaw(feedRear,  camOrigin[1], camRight[1], camUp[1], camForward[1], camLens[1], camDistortion[1], camK2[1], carPoint);
  vec4 t2 = tapRaw(feedLeft,  camOrigin[2], camRight[2], camUp[2], camForward[2], camLens[2], camDistortion[2], camK2[2], carPoint);
  vec4 t3 = tapRaw(feedRight, camOrigin[3], camRight[3], camUp[3], camForward[3], camLens[3], camDistortion[3], camK2[3], carPoint);

  float w0 = t0.a * camLive[0] * s0;
  float w1 = t1.a * camLive[1] * s1;
  float w2 = t2.a * camLive[2] * s2;
  float w3 = t3.a * camLive[3] * s3;
  float wSum = w0 + w1 + w2 + w3;

  vec4 c0 = tapClamped(feedFront, camOrigin[0], camRight[0], camUp[0], camForward[0], camLens[0], camDistortion[0], camK2[0], camLive[0], carPoint) * s0;
  vec4 c1 = tapClamped(feedRear,  camOrigin[1], camRight[1], camUp[1], camForward[1], camLens[1], camDistortion[1], camK2[1], camLive[1], carPoint) * s1;
  vec4 c2 = tapClamped(feedLeft,  camOrigin[2], camRight[2], camUp[2], camForward[2], camLens[2], camDistortion[2], camK2[2], camLive[2], carPoint) * s2;
  vec4 c3 = tapClamped(feedRight, camOrigin[3], camRight[3], camUp[3], camForward[3], camLens[3], camDistortion[3], camK2[3], camLive[3], carPoint) * s3;
  float cSum = c0.a + c1.a + c2.a + c3.a;
  vec3 clampedCol = cSum > 0.0001
    ? mix(blindColor, (c0.rgb * c0.a + c1.rgb * c1.a + c2.rgb * c2.a + c3.rgb * c3.a) / cSum * brightness, 0.45)
    : blindColor;
  vec3 rawCol = wSum > 0.0001
    ? (t0.rgb * w0 + t1.rgb * w1 + t2.rgb * w2 + t3.rgb * w3) / wSum * brightness
    : clampedCol;
  vec3 color = mix(clampedCol, rawCol, smoothstep(0.0, 0.18, wSum));

  int q = quarterIndex(carPoint);
  if (camLiveAt(q) < 0.5) {
    color = blindColor;
    float dSec = -1e6;
    if (q != 0) dSec = max(dSec, d0);
    if (q != 1) dSec = max(dSec, d1);
    if (q != 2) dSec = max(dSec, d2);
    if (q != 3) dSec = max(dSec, d3);
    int neighbor = (q != 0 && d0 >= dSec) ? 0 : ((q != 1 && d1 >= dSec) ? 1 : ((q != 2 && d2 >= dSec) ? 2 : 3));
    if (camLiveAt(neighbor) >= 0.5) {
      float seamEdge = smoothstep(0.10, 0.0, abs(dMax - dSec));
      color = mix(color, vec3(0.92, 0.26, 0.26), seamEdge * 0.88);
    }
  }

  // True normalized superellipse stadium chassis plinth + ClearSight Transparent Chassis underbody view
  float floorMask = 1.0 - smoothstep(0.04, 0.24, carPoint.y);
  vec2 nd = max(abs(carPoint.xz) / (carHalf * vec2(1.12, 1.07)), vec2(0.0001));
  float superR = pow(pow(nd.x, 3.6) + pow(nd.y, 3.6), 1.0 / 3.6);

  vec2 tireD = (abs(carPoint.xz) - vec2(carHalf.x * 0.84, carHalf.y * 0.62)) / vec2(0.24, 0.42);
  float tireAo = mix(0.28, 1.0, smoothstep(0.35, 1.35, length(tireD)));
  float chassisAo = mix(mix(0.18, 0.68, transparentChassis), 1.0, smoothstep(0.94, 1.46, superR));
  color *= mix(1.0, min(chassisAo, tireAo), floorMask);

  float plinthMask = smoothstep(1.02, 0.94, superR) * floorMask;
  float sheen = 0.5 + 0.5 * cos(nd.x * 2.4);
  vec3 solidPlinth = mix(vec3(0.013, 0.016, 0.022), vec3(0.026, 0.033, 0.046), sheen * 0.55);

  float grain = fract(sin(dot(floor((carPoint.xz + vec2(0.0, odometryScroll)) * 38.0), vec2(12.9898, 78.233))) * 43758.5453);
  vec3 underbodyCol = mix(color * 0.92, vec3(0.11, 0.13, 0.16) + grain * 0.035, 0.36);
  float trackLine = exp(-pow((abs(carPoint.x) - carHalf.x * 0.82) / 0.045, 2.0));
  float axleLine = exp(-pow((abs(carPoint.z) - carHalf.y * 0.62) / 0.035, 2.0)) * step(abs(carPoint.x), carHalf.x * 0.86);
  float centerSpine = exp(-pow(abs(carPoint.x) / 0.028, 2.0)) * step(abs(carPoint.z), carHalf.y * 0.62);
  underbodyCol = mix(underbodyCol, vec3(0.30, 0.68, 0.98), clamp(trackLine * 0.58 + (axleLine + centerSpine) * 0.38, 0.0, 0.78));

  vec3 plinthCol = mix(solidPlinth, underbodyCol, transparentChassis);
  color = mix(color, plinthCol, plinthMask);

  float rim = exp(-pow((superR - 1.005) / 0.022, 2.0)) * floorMask;
  color = mix(color, mix(vec3(0.48, 0.64, 0.86), vec3(0.34, 0.76, 1.0), transparentChassis), rim * mix(0.28, 0.56, transparentChassis));

  float wallT = smoothstep(fadeFrom * 0.65, fadeTo, carPoint.y);
  float horizonBand = sin(clamp((carPoint.y - fadeFrom * 0.45) / max(0.2, fadeTo - fadeFrom * 0.45), 0.0, 1.0) * 3.14159);
  vec3 horizonTint = fadeColor + vec3(0.018, 0.026, 0.040) * horizonBand;
  gl_FragColor = vec4(mix(color, horizonTint, wallT), 1.0);
}`;

function cameraMount(cam: number, car: SvsSpec['vehicle'], r: ResolvedSpec) {
  const hl = car.length / 2;
  const hw = car.width / 2;
  const cal = r.calibration[CAMS[cam]];
  const origins: Array<[number[], number]> = [
    [[0, cal.height, -hl - cal.outset], 0],
    [[0, cal.height, hl + cal.outset], 180],
    [[-hw - cal.outset, cal.height, -(cal.ahead ?? 0)], 90],
    [[hw + cal.outset, cal.height, -(cal.ahead ?? 0)], -90],
  ];
  const [origin, baseYawDeg] = origins[cam];
  const yaw = ((baseYawDeg + (cal.yawOffset || 0)) * Math.PI) / 180;
  const pitch = (cal.pitch * Math.PI) / 180;
  const roll = ((cal.roll || 0) * Math.PI) / 180;
  const sy = Math.sin(yaw);
  const cy = Math.cos(yaw);
  const sp = Math.sin(pitch);
  const cp = Math.cos(pitch);
  const right0 = [cy, 0, -sy];
  const up0 = [-sp * sy, cp, -sp * cy];
  const forward = [-cp * sy, -sp, -cp * cy];
  const cr = Math.cos(roll);
  const sr = Math.sin(roll);
  const right = [
    right0[0] * cr + up0[0] * sr,
    right0[1] * cr + up0[1] * sr,
    right0[2] * cr + up0[2] * sr,
  ];
  const up = [
    -right0[0] * sr + up0[0] * cr,
    -right0[1] * sr + up0[1] * cr,
    -right0[2] * sr + up0[2] * cr,
  ];
  return {
    origin,
    right,
    up,
    forward,
    fov: cal.fov,
    distortion: cal.distortion || 0,
    k2: cal.k2 || 0,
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

export interface CustomVehicleGlbMeta {
  fileName: string;
  byteLength: number;
  meshCount: number;
  triangleCount: number;
  wheelNodes: string[];
  nativeSizeM: [number, number, number];
}

let customVehicleBytes: Uint8Array | null = null;
let customVehicleBase64: string | null = null;
let customVehicleMeta: CustomVehicleGlbMeta | null = null;
let defaultCarGlbTemplate: THREE.Object3D | null = null;
let defaultCarGlbBox: THREE.Box3 | null = null;

function uint8ToBase64(bytes: Uint8Array): string {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function inspectAndNormalizeGlbRoot(rawRoot: THREE.Object3D): {
  root: THREE.Object3D;
  box: THREE.Box3;
  meshCount: number;
  triangleCount: number;
  wheelNodes: string[];
  nativeSizeM: [number, number, number];
} {
  rawRoot.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(rawRoot);
  const sz = new THREE.Vector3();
  box.getSize(sz);

  let root: THREE.Object3D = rawRoot;
  // Auto-orient X-forward CAD/DCC exports so vehicle length aligns along Z
  if (sz.x > sz.z * 1.18) {
    const pivot = new THREE.Group();
    pivot.add(rawRoot);
    pivot.rotation.y = Math.PI * 0.5;
    pivot.updateMatrixWorld(true);
    root = pivot;
    box = new THREE.Box3().setFromObject(root);
    box.getSize(sz);
  }

  let meshCount = 0;
  let triangleCount = 0;
  const wheelNodes: string[] = [];
  root.traverse((obj) => {
    const nm = (obj.name || '').toLowerCase();
    if (nm === 'wheel_fl' || nm === 'wheel_fr' || nm === 'wheel_rl' || nm === 'wheel_rr') {
      wheelNodes.push(nm);
    }
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry) {
      meshCount++;
      const geo = mesh.geometry;
      if (geo.index) triangleCount += Math.floor(geo.index.count / 3);
      else if (geo.attributes.position) triangleCount += Math.floor(geo.attributes.position.count / 3);
    }
  });

  return {
    root,
    box,
    meshCount,
    triangleCount,
    wheelNodes,
    nativeSizeM: [
      Number(sz.x.toFixed(2)),
      Number(sz.y.toFixed(2)),
      Number(sz.z.toFixed(2)),
    ],
  };
}

export async function loadCustomVehicleGlb(file: File): Promise<CustomVehicleGlbMeta> {
  const buf = await file.arrayBuffer();
  if (buf.byteLength < 20) {
    throw new Error('Invalid .glb binary (file too small)');
  }
  const magic = new DataView(buf).getUint32(0, true);
  if (magic !== 0x46546c67) {
    throw new Error('Selected file is not a binary glTF 2.0 (.glb) container');
  }
  const bytes = new Uint8Array(buf);
  const loader = new GLTFLoader();
  const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
    loader.parse(
      buf.slice(0),
      '',
      (parsed) => resolve(parsed as unknown as { scene: THREE.Group }),
      (err) => reject(err instanceof Error ? err : new Error('Failed to parse .glb geometry'))
    );
  });

  const info = inspectAndNormalizeGlbRoot(gltf.scene);
  if (info.meshCount === 0) {
    throw new Error('The .glb scene contains zero renderable triangle meshes');
  }

  customVehicleBytes = bytes;
  customVehicleBase64 = uint8ToBase64(bytes);
  customVehicleMeta = {
    fileName: file.name,
    byteLength: bytes.byteLength,
    meshCount: info.meshCount,
    triangleCount: info.triangleCount,
    wheelNodes: info.wheelNodes,
    nativeSizeM: info.nativeSizeM,
  };

  three.carGlbTemplate = info.root;
  three.carGlbBox = info.box;
  three.key = '';
  readyCallback?.();
  return customVehicleMeta;
}

export function clearCustomVehicleGlb(): void {
  customVehicleBytes = null;
  customVehicleBase64 = null;
  customVehicleMeta = null;
  three.carGlbTemplate = defaultCarGlbTemplate;
  three.carGlbBox = defaultCarGlbBox;
  three.key = '';
  if (!defaultCarGlbTemplate) {
    hydrateThreeAssets();
  }
  readyCallback?.();
}

export function getCustomVehicleGlbMeta(): CustomVehicleGlbMeta | null {
  return customVehicleMeta;
}

export function getCustomVehicleGlbData(): {
  bytes: Uint8Array;
  base64: string;
  meta: CustomVehicleGlbMeta;
} | null {
  if (!customVehicleBytes || !customVehicleBase64 || !customVehicleMeta) return null;
  return { bytes: customVehicleBytes, base64: customVehicleBase64, meta: customVehicleMeta };
}

function hydrateThreeAssets(): void {
  if (!three.ok || !three.renderer || !three.scene) return;
  const assets = getBundledAssets();

  const iblB64 = assets['env/studio_ibl.jpg'];
  if (iblB64 && !three.studioEnvTex && !three.studioEnvLoading) {
    three.studioEnvLoading = true;
    const iblImg = new Image();
    iblImg.onload = () => {
      try {
        const equirect = new THREE.Texture(iblImg);
        equirect.colorSpace = THREE.SRGBColorSpace;
        equirect.mapping = THREE.EquirectangularReflectionMapping;
        equirect.needsUpdate = true;
        const pmrem = new THREE.PMREMGenerator(three.renderer!);
        pmrem.compileEquirectangularShader();
        three.studioEnvTex = pmrem.fromEquirectangular(equirect).texture;
        three.scene!.environment = three.studioEnvTex;
        equirect.dispose();
        pmrem.dispose();
        three.studioEnvLoading = false;
        readyCallback?.();
      } catch {
        three.studioEnvLoading = false;
      }
    };
    iblImg.onerror = () => {
      three.studioEnvLoading = false;
    };
    iblImg.src = 'data:image/jpeg;base64,' + iblB64;
  }

  const glbB64 = assets['vehicle/car_suv.glb'];
  if (glbB64 && !three.carGlbLoading && !defaultCarGlbTemplate) {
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
          root.updateMatrixWorld(true);
          defaultCarGlbBox = new THREE.Box3().setFromObject(root);
          defaultCarGlbTemplate = root;
          if (!customVehicleMeta) {
            three.carGlbBox = defaultCarGlbBox;
            three.carGlbTemplate = defaultCarGlbTemplate;
            three.key = '';
          }
          three.carGlbLoading = false;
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
}

onBundledAssetsLoaded(() => {
  hydrateStaticImages();
  hydrateThreeAssets();
  readyCallback?.();
});

function init3d(): boolean {
  if (three.tried) return three.ok;
  three.tried = true;
  try {
    three.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
    three.renderer.setPixelRatio(1);
    three.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    three.renderer.toneMappingExposure = 0.96;
    three.scene = new THREE.Scene();
    three.scene.background = new THREE.Color(0x05070a);
    three.camera = new THREE.PerspectiveCamera(38, 2, 0.1, 200);
    three.scene.add(new THREE.AmbientLight(0xc2d1eb, 0.42));
    const sun = new THREE.DirectionalLight(0xfff8ed, 0.92);
    sun.position.set(3.8, 8.2, 4.2);
    three.scene.add(sun);
    const rim = new THREE.DirectionalLight(0xb8d9ff, 0.66);
    rim.position.set(-4.6, 5.2, -5.2);
    three.scene.add(rim);
    const fill = new THREE.DirectionalLight(0xebe6dc, 0.28);
    fill.position.set(4.2, 2.2, -3.5);
    three.scene.add(fill);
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
      camK2: { value: [0, 0, 0, 0] },
      camLive: { value: [1, 1, 1, 1] },
      carHalf: { value: new THREE.Vector2(0.95, 2.3) },
      blindColor: { value: new THREE.Color(0.018, 0.022, 0.030) },
      fadeColor: { value: new THREE.Color(0.020, 0.026, 0.038) },
      fadeFrom: { value: 1.4 },
      fadeTo: { value: 3.2 },
      brightness: { value: 1 },
      transparentChassis: { value: 0 },
      odometryScroll: { value: 0 },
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
    hydrateThreeAssets();
  } catch {
    three.ok = false;
  }
  return three.ok;
}

function tuneThreeCar(root: THREE.Object3D, isDay: boolean): void {
  three.wheelFL = null;
  three.wheelFR = null;
  three.wheelRL = null;
  three.wheelRR = null;
  three.indLMats = [];
  three.indRMats = [];
  three.tailMats = [];
  three.ghostMats = [];
  root.traverse((obj) => {
    const nm = obj.name.toLowerCase();
    if (nm === 'wheel_fl') three.wheelFL = obj;
    else if (nm === 'wheel_fr') three.wheelFR = obj;
    else if (nm === 'wheel_rl') three.wheelRL = obj;
    else if (nm === 'wheel_rr') three.wheelRR = obj;
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const nextMats = mats.map((m) => {
      if (!m) return m;
      const lower = (m.name || '').toLowerCase();
      const std = m as THREE.MeshStandardMaterial;
      if (lower.includes('paint')) {
        const phys = new THREE.MeshPhysicalMaterial({
          name: m.name,
          color: isDay ? new THREE.Color(0.15, 0.17, 0.21) : new THREE.Color(0.56, 0.59, 0.65),
          metalness: isDay ? 0.86 : 0.82,
          roughness: 0.19,
          clearcoat: 1.0,
          clearcoatRoughness: 0.05,
          envMapIntensity: 1.15,
          side: THREE.DoubleSide,
        });
        three.ghostMats!.push({ mat: phys, isGlass: false });
        return phys;
      }
      if (lower.includes('window') || lower.includes('glass')) {
        const glass = new THREE.MeshPhysicalMaterial({
          name: m.name,
          color: new THREE.Color(0.016, 0.022, 0.035),
          metalness: 0.48,
          roughness: 0.04,
          clearcoat: 1.0,
          clearcoatRoughness: 0.02,
          transparent: true,
          opacity: 0.93,
          envMapIntensity: 1.45,
          side: THREE.DoubleSide,
        });
        three.ghostMats!.push({ mat: glass, isGlass: true });
        return glass;
      }
      if (lower.includes('tire')) {
        const c = std.clone();
        c.color = new THREE.Color(0.048, 0.052, 0.058);
        c.metalness = 0.05;
        c.roughness = 0.84;
        return c;
      }
      if (lower.includes('rim') || lower.includes('ln7')) {
        const c = std.clone();
        c.color = lower.includes('sub01') ? new THREE.Color(0.11, 0.12, 0.14) : new THREE.Color(0.62, 0.66, 0.72);
        c.metalness = 0.92;
        c.roughness = 0.18;
        return c;
      }
      if (lower.includes('head_lamp')) {
        const c = std.clone();
        c.color = new THREE.Color(0.95, 0.98, 1.0);
        c.roughness = 0.10;
        c.emissive = new THREE.Color(0.92, 0.96, 1.0);
        c.emissiveIntensity = 1.65;
        return c;
      }
      if (lower.includes('tail_lamp')) {
        const c = std.clone();
        c.color = new THREE.Color(0.75, 0.05, 0.06);
        c.roughness = 0.10;
        c.emissive = new THREE.Color(0.98, 0.06, 0.08);
        c.emissiveIntensity = 1.35;
        three.tailMats!.push(c);
        return c;
      }
      if (lower.includes('indicator_l')) {
        const c = std.clone();
        c.color = new THREE.Color(0.28, 0.14, 0.04);
        c.roughness = 0.16;
        c.emissive = new THREE.Color(1.0, 0.56, 0.04);
        c.emissiveIntensity = 0;
        three.indLMats!.push(c);
        return c;
      }
      if (lower.includes('indicator_r')) {
        const c = std.clone();
        c.color = new THREE.Color(0.28, 0.14, 0.04);
        c.roughness = 0.16;
        c.emissive = new THREE.Color(1.0, 0.56, 0.04);
        c.emissiveIntensity = 0;
        three.indRMats!.push(c);
        return c;
      }
      const other = std.clone();
      if (!lower.includes('tire') && !lower.includes('rim') && !lower.includes('wheel')) {
        three.ghostMats!.push({ mat: other, isGlass: false });
      }
      return other;
    });
    mesh.material = Array.isArray(mesh.material) ? nextMats : nextMats[0];
  });
}

function build3d(spec: SvsSpec, r: ResolvedSpec): void {
  const v = spec.view3d;
  const car = spec.vehicle;
  const palette = r.palette;
  const key = JSON.stringify([v.bowlRadius, v.bowlHeight, v.guidelines, car, spec.layout.appearance, r.calibration, !!three.carGlbTemplate, customVehicleMeta?.fileName || 'default']);
  if (key === three.key) return;
  three.key = key;
  const grp = three.group!;
  while (grp.children.length) {
    const c = grp.children.pop() as THREE.Object3D;
    if ((c as THREE.Mesh).geometry && !c.userData?.sharedGlb) (c as THREE.Mesh).geometry.dispose();
  }
  three.scene!.background = new THREE.Color(palette.world[0], palette.world[1], palette.world[2]);

  const rings = 48;
  const segs = 128;
  const floorR = v.bowlRadius;
  const rimR = v.bowlRadius * 2.1;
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
        lift = v.bowlHeight * Math.pow(climb, 2.2);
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
    (u.camK2.value as number[])[cam] = m.k2;
  }
  (u.carHalf.value as THREE.Vector2).set(car.width / 2, car.length / 2);
  (u.fadeColor.value as THREE.Color).setRGB(palette.world[0], palette.world[1], palette.world[2]);
  u.fadeFrom.value = v.bowlHeight * 0.28;
  u.fadeTo.value = v.bowlHeight * 0.88;

  if (three.carGlbTemplate && three.carGlbBox) {
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    three.carGlbBox.getSize(size);
    three.carGlbBox.getCenter(center);
    const holder = new THREE.Group();
    holder.userData.sharedGlb = true;
    const clone = three.carGlbTemplate.clone(true);
    tuneThreeCar(clone, spec.layout.appearance === 'day');
    holder.add(clone);
    if (size.z > 0.01) {
      const s = car.length / size.z;
      holder.scale.set(s, s, s);
      holder.position.set(-center.x * s, -three.carGlbBox.min.y * s, -center.z * s);
    }
    grp.add(holder);
  } else {
    const fallbackMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.5,
      roughness: 0.34,
      side: THREE.DoubleSide,
    });
    three.ghostMats = [{ mat: fallbackMat, isGlass: false }];
    grp.add(new THREE.Mesh(buildCarGeometry(car.length, car.width, palette.paint), fallbackMat));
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
          opacity: 1.0,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      )
    : null;
  if (three.guide) {
    three.guide.renderOrder = 2;
    grp.add(three.guide);
  }

  three.prox = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 1.0,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  three.prox.renderOrder = 3;
  grp.add(three.prox);
}

function proximity3dGeometry(
  spec: SvsSpec,
  sim: SimState,
  r: ResolvedSpec,
  flags: Record<string, boolean>
): THREE.BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const halfW = spec.vehicle.width * 0.5;
  const halfL = spec.vehicle.length * 0.5;

  const quad = (a: number[], b: number[], c: number[], d: number[], ca: number[], cb: number[] = ca) => {
    const pts = [a, b, c, a, c, d];
    const cols = [ca, ca, cb, ca, cb, cb];
    pts.forEach((pt, idx) => {
      const rgba = cols[idx];
      pos.push(pt[0], pt[1], pt[2]);
      col.push(rgba[0], rgba[1], rgba[2], rgba[3]);
    });
  };

  if (r.has('sensor.ultrasonic_distance')) {
    const per = 6;
    const arcHalf = 0.88;
    const slice = (arcHalf * 2) / per;
    const superBodyR = (a: number) => {
      const nx = Math.max(1e-4, Math.abs(Math.cos(a)) / (halfW * 1.05));
      const nz = Math.max(1e-4, Math.abs(Math.sin(a)) / (halfL * 1.03));
      return 1 / Math.pow(Math.pow(nx, 3.6) + Math.pow(nz, 3.6), 1 / 3.6);
    };

    for (let side = 0; side < 2; side++) {
      if (r.has('camera.fault') && sim.faults[side]) continue;
      const centerAngle = side === 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
      const turn = side === 0 ? 1 : -1;
      for (let slot = 0; slot < per; slot++) {
        const dist = mockDistance(sim.t, side * per + slot);
        if (dist >= 1.48) continue;
        const c3 = dist < 0.55 ? RED : dist < 0.85 ? AMBER : GREEN;
        const urgency = Math.max(0.2, Math.min(1, 1 - (dist - 0.3) / 1.25));
        const hTop = 0.18 + 0.28 * urgency;
        const yBase = 0.024;
        const aStart = centerAngle + (slot * slice - arcHalf) * turn + 0.022 * turn;
        const aEnd = aStart + slice * turn - 0.044 * turn;
        const segs = 5;
        for (let s = 0; s < segs; s++) {
          const t0 = s / segs;
          const t1 = (s + 1) / segs;
          const a0 = aStart + (aEnd - aStart) * t0;
          const a1 = aStart + (aEnd - aStart) * t1;
          const r0 = superBodyR(a0) + 0.06 + dist * 0.58;
          const r1 = superBodyR(a1) + 0.06 + dist * 0.58;
          const x0 = Math.cos(a0) * r0;
          const z0 = Math.sin(a0) * r0;
          const x1 = Math.cos(a1) * r1;
          const z1 = Math.sin(a1) * r1;

          // Translucent vertical light-curtain wall (fades upward)
          quad(
            [x0, yBase, z0],
            [x1, yBase, z1],
            [x1, hTop, z1],
            [x0, hTop, z0],
            [c3[0], c3[1], c3[2], 0.42 * urgency],
            [c3[0], c3[1], c3[2], 0.03]
          );
          // Crisp ground contact laser ribbon
          const rIn0 = r0 - 0.055;
          const rIn1 = r1 - 0.055;
          quad(
            [Math.cos(a0) * rIn0, yBase + 0.004, Math.sin(a0) * rIn0],
            [Math.cos(a1) * rIn1, yBase + 0.004, Math.sin(a1) * rIn1],
            [x1, yBase + 0.004, z1],
            [x0, yBase + 0.004, z0],
            [Math.min(1, c3[0] * 0.5 + 0.5), Math.min(1, c3[1] * 0.5 + 0.5), Math.min(1, c3[2] * 0.5 + 0.5), 0.9]
          );
        }
      }
    }
  }

  if (r.has('body.door_open') && (sim.doorOpen || (sim.playing && sim.t >= 27 && sim.t < 29.5))) {
    const hx = -halfW;
    const hz = -halfL * 0.22;
    const doorLen = 0.86;
    const segs = 10;
    for (let s = 0; s < segs; s++) {
      const a0 = Math.PI * 0.5 + (0.68 * s) / segs;
      const a1 = Math.PI * 0.5 + (0.68 * (s + 1)) / segs;
      const x0 = hx - Math.sin(a0 - Math.PI * 0.5) * doorLen;
      const z0 = hz + Math.cos(a0 - Math.PI * 0.5) * doorLen;
      const x1 = hx - Math.sin(a1 - Math.PI * 0.5) * doorLen;
      const z1 = hz + Math.cos(a1 - Math.PI * 0.5) * doorLen;
      quad([hx, 0.03, hz], [x0, 0.03, z0], [x1, 0.03, z1], [hx, 0.03, hz], [RED[0], RED[1], RED[2], 0.34]);
      quad([x0, 0.03, z0], [x1, 0.03, z1], [x1, 0.34, z1], [x0, 0.34, z0], [RED[0], RED[1], RED[2], 0.52], [RED[0], RED[1], RED[2], 0.04]);
    }
  }

  if (isFlagOn(flags, r, 'apa_assist')) {
    const bays = [
      { cx: -2.02, cz: 1.15, w: 1.74, l: 4.05, sel: false },
      { cx: 2.02, cz: 1.15, w: 1.74, l: 4.05, sel: true },
    ];
    const yBay = 0.032;
    bays.forEach((b) => {
      const bx = b.w * 0.5;
      const bz = b.l * 0.5;
      const c = b.sel ? [0.32, 0.72, 1.0] : [0.62, 0.76, 0.92];
      quad([b.cx - bx, yBay, b.cz - bz], [b.cx + bx, yBay, b.cz - bz], [b.cx + bx, yBay, b.cz + bz], [b.cx - bx, yBay, b.cz + bz], [c[0], c[1], c[2], b.sel ? 0.18 : 0.07]);
      const rw = b.sel ? 0.05 : 0.03;
      const ra = b.sel ? 0.94 : 0.45;
      quad([b.cx - bx, yBay + 0.003, b.cz - bz], [b.cx + bx, yBay + 0.003, b.cz - bz], [b.cx + bx, yBay + 0.003, b.cz - bz + rw], [b.cx - bx, yBay + 0.003, b.cz - bz + rw], [c[0], c[1], c[2], ra]);
      quad([b.cx - bx, yBay + 0.003, b.cz + bz - rw], [b.cx + bx, yBay + 0.003, b.cz + bz - rw], [b.cx + bx, yBay + 0.003, b.cz + bz], [b.cx - bx, yBay + 0.003, b.cz + bz], [c[0], c[1], c[2], ra]);
      quad([b.cx - bx, yBay + 0.003, b.cz - bz], [b.cx - bx + rw, yBay + 0.003, b.cz - bz], [b.cx - bx + rw, yBay + 0.003, b.cz + bz], [b.cx - bx, yBay + 0.003, b.cz + bz], [c[0], c[1], c[2], ra]);
      quad([b.cx + bx - rw, yBay + 0.003, b.cz - bz], [b.cx + bx, yBay + 0.003, b.cz - bz], [b.cx + bx, yBay + 0.003, b.cz + bz], [b.cx + bx - rw, yBay + 0.003, b.cz + bz], [c[0], c[1], c[2], ra]);
    });
    const p0 = [0, halfL];
    const p1 = [2.02, 1.50];
    const spanZ = Math.max(1.2, Math.abs(p1[1] - p0[1]) + 1.15) * 0.85;
    const pts: Array<[number, number]> = [];
    const steps = 18;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      pts.push([
        (2 * t3 - 3 * t2 + 1) * p0[0] + (-2 * t3 + 3 * t2) * p1[0],
        (2 * t3 - 3 * t2 + 1) * p0[1] + (t3 - 2 * t2 + t) * spanZ + (-2 * t3 + 3 * t2) * p1[1] + (t3 - t2) * spanZ,
      ]);
    }
    const trackHalf = halfW * 0.78;
    for (let i = 0; i < steps; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      const len = Math.max(1e-4, Math.hypot(dx, dz));
      const nx = (-dz / len) * trackHalf;
      const nz = (dx / len) * trackHalf;
      quad(
        [a[0] - nx, 0.036, a[1] - nz],
        [a[0] + nx, 0.036, a[1] + nz],
        [b[0] + nx, 0.036, b[1] + nz],
        [b[0] - nx, 0.036, b[1] - nz],
        [0.32, 0.72, 1.0, 0.24 * (1 - i / steps)],
        [0.32, 0.72, 1.0, 0.10]
      );
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  return geo;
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
  const yCarpet = 0.020;
  const yStatic = 0.030;
  const yDyn = 0.042;
  const steps = 32;
  const pos: number[] = [];
  const col: number[] = [];

  const path3d = (offset: number, travelled: number): [number, number] => {
    if (Math.abs(wheel) < 0.004) return [offset, travelled];
    const radius = car.wheelbase / Math.tan(wheel);
    const swept = travelled / radius;
    return [-radius + (radius + offset) * Math.cos(swept), (radius + offset) * Math.sin(swept)];
  };

  const quad4 = (a: number[], b: number[], c: number[], d: number[], cNear: number[], cFar: number[] = cNear) => {
    const pts = [a, b, c, a, c, d];
    const cols = [cNear, cNear, cFar, cNear, cFar, cFar];
    pts.forEach((pt, idx) => {
      const rgba = cols[idx];
      pos.push(pt[0], pt[1], pt[2]);
      col.push(rgba[0], rgba[1], rgba[2], rgba[3]);
    });
  };

  const strip4 = (from: number[], to: number[], width: number, rgbaNear: number[], rgbaFar: number[] = rgbaNear) => {
    const dx = to[0] - from[0];
    const dz = to[2] - from[2];
    const len = Math.hypot(dx, dz) || 1;
    const ax = ((-dz / len) * width) / 2;
    const az = ((dx / len) * width) / 2;
    quad4(
      [from[0] - ax, from[1], from[2] - az],
      [from[0] + ax, from[1], from[2] + az],
      [to[0] + ax, to[1], to[2] + az],
      [to[0] - ax, to[1], to[2] - az],
      rgbaNear,
      rgbaFar
    );
  };

  const luxuryRail = (from: number[], to: number[], width: number, rgb3: number[], alphaScale = 1.0) => {
    // 1. Optical bloom halo
    strip4(
      [from[0], from[1] - 0.002, from[2]],
      [to[0], to[1] - 0.002, to[2]],
      width * 2.25,
      [rgb3[0], rgb3[1], rgb3[2], 0.24 * alphaScale]
    );
    // 2. Saturated jewel rail body
    strip4(from, to, width, [rgb3[0], rgb3[1], rgb3[2], 0.92 * alphaScale]);
    // 3. Laser-etched ice-white specular spine
    const hi = [
      Math.min(1, rgb3[0] * 0.35 + 0.65),
      Math.min(1, rgb3[1] * 0.35 + 0.65),
      Math.min(1, rgb3[2] * 0.35 + 0.65),
      0.90 * alphaScale,
    ];
    strip4([from[0], from[1] + 0.002, from[2]], [to[0], to[1] + 0.002, to[2]], width * 0.32, hi);
  };

  // 0. Translucent gradient Ackermann trajectory carpet + centerline pulse ticks
  const carpetCol = [0.24, 0.62, 0.98];
  for (let s = 0; s < steps; s++) {
    const t0 = s / steps;
    const t1 = (s + 1) / steps;
    const pl0 = path3d(-half, reach * t0);
    const pr0 = path3d(half, reach * t0);
    const pl1 = path3d(-half, reach * t1);
    const pr1 = path3d(half, reach * t1);
    const a0 = 0.24 * Math.pow(1 - t0, 1.35);
    const a1 = 0.24 * Math.pow(1 - t1, 1.35);
    quad4(
      [pl0[0], yCarpet, direction * (bumper + pl0[1])],
      [pr0[0], yCarpet, direction * (bumper + pr0[1])],
      [pr1[0], yCarpet, direction * (bumper + pr1[1])],
      [pl1[0], yCarpet, direction * (bumper + pl1[1])],
      [carpetCol[0], carpetCol[1], carpetCol[2], a0],
      [carpetCol[0], carpetCol[1], carpetCol[2], a1]
    );
    if (s % 4 === 1 && s < steps - 2) {
      const pc0 = path3d(0, reach * t0);
      const pc1 = path3d(0, reach * Math.min(1, t0 + 0.045));
      strip4(
        [pc0[0], yCarpet + 0.003, direction * (bumper + pc0[1])],
        [pc1[0], yCarpet + 0.003, direction * (bumper + pc1[1])],
        0.036,
        [0.68, 0.88, 1.0, 0.42 * (1 - t0)]
      );
    }
  }

  // 1. Straight laser-etched Red / Amber / Emerald static distance rails + crisp crossbars
  const d1 = reach * 0.34;
  const d2 = reach * 0.67;
  const d3 = reach;
  const bands: Array<[number, number, number[]]> = [
    [0, d1, [1.0, 0.24, 0.29]],
    [d1, d2, [1.0, 0.72, 0.16]],
    [d2, d3, [0.16, 0.9, 0.56]],
  ];
  bands.forEach(([aD, bD, rgb3], bi) => {
    const az = direction * (bumper + aD);
    const bz = direction * (bumper + bD);
    const fade = 1 - bi * 0.08;
    luxuryRail([-half, yStatic, az], [-half, yStatic, bz], 0.072, rgb3, fade);
    luxuryRail([half, yStatic, az], [half, yStatic, bz], 0.072, rgb3, fade);
    const dashes = 9;
    for (let i = 0; i < dashes; i++) {
      const t0 = (i + 0.12) / dashes;
      const t1 = (i + 0.72) / dashes;
      const x0 = -half + half * 2 * t0;
      const x1 = -half + half * 2 * t1;
      luxuryRail([x0, yStatic, bz], [x1, yStatic, bz], 0.038, rgb3, fade * 0.88);
    }
  });

  // 2. Curved laser-etched glacial-sapphire dynamic steering trajectory rails
  const leftPts: Array<[number, number, number]> = [];
  const rightPts: Array<[number, number, number]> = [];
  for (let s = 0; s <= steps; s++) {
    const dist = (reach * s) / steps;
    const pl = path3d(-half, dist);
    const pr = path3d(half, dist);
    leftPts.push([pl[0], yDyn, direction * (bumper + pl[1])]);
    rightPts.push([pr[0], yDyn, direction * (bumper + pr[1])]);
  }
  const dynCol = [0.3, 0.69, 1.0];
  for (let s = 0; s < steps; s++) {
    const fade = 1 - 0.28 * (s / steps);
    luxuryRail(leftPts[s], leftPts[s + 1], 0.068, dynCol, fade);
    luxuryRail(rightPts[s], rightPts[s + 1], 0.068, dynCol, fade);
  }
  luxuryRail(leftPts[steps], rightPts[steps], 0.048, dynCol, 0.76);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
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

  const transparentOn = isFlagOn(flags, r, 'transparent_chassis');
  const dirSign = sim.gear === 'REVERSE' ? 1 : -1;
  three.uniforms!.brightness.value = brightness || 1;
  three.uniforms!.transparentChassis.value = transparentOn ? 1 : 0;
  three.uniforms!.odometryScroll.value = sim.t * Math.max(0.2, sim.speed * 0.08) * dirSign;

  three.ghostMats?.forEach(({ mat, isGlass }) => {
    const m = mat as THREE.MeshStandardMaterial;
    if (transparentOn) {
      m.transparent = true;
      m.opacity = isGlass ? 0.14 : 0.24;
      m.depthWrite = false;
    } else {
      m.transparent = isGlass;
      m.opacity = isGlass ? 0.93 : 1.0;
      m.depthWrite = !isGlass;
    }
  });

  const steerRad = (Math.max(-34, Math.min(34, sim.steering / 15)) * Math.PI) / 180;
  const spinAngle = sim.playing ? sim.t * (sim.speed / 3.6 / 0.35) * dirSign : 0;
  if (three.wheelFL) {
    three.wheelFL.rotation.order = 'YXZ';
    three.wheelFL.rotation.y = steerRad;
    three.wheelFL.rotation.x = spinAngle;
  }
  if (three.wheelFR) {
    three.wheelFR.rotation.order = 'YXZ';
    three.wheelFR.rotation.y = steerRad;
    three.wheelFR.rotation.x = spinAngle;
  }
  if (three.wheelRL) three.wheelRL.rotation.x = spinAngle;
  if (three.wheelRR) three.wheelRR.rotation.x = spinAngle;

  const brakingOrRev = sim.gear === 'REVERSE' || sim.speed < 2;
  three.tailMats?.forEach((m) => {
    m.emissiveIntensity = brakingOrRev ? 2.6 : 1.25;
  });

  const blinkLit = (performance.now() % 660) < 360;
  const leftOn = blinkLit && sim.indicator === 'LEFT';
  const rightOn = blinkLit && sim.indicator === 'RIGHT';
  three.indLMats?.forEach((m) => {
    m.emissiveIntensity = leftOn ? 3.2 : 0;
    m.color.setRGB(leftOn ? 1.0 : 0.28, leftOn ? 0.62 : 0.14, leftOn ? 0.12 : 0.04);
  });
  three.indRMats?.forEach((m) => {
    m.emissiveIntensity = rightOn ? 3.2 : 0;
    m.color.setRGB(rightOn ? 1.0 : 0.28, rightOn ? 0.62 : 0.14, rightOn ? 0.12 : 0.04);
  });
  if (three.guide) {
    three.guide.geometry.dispose();
    three.guide.geometry = guideGeometry(spec, sim, r);
    three.guide.visible = isFlagOn(flags, r, 'guidelines_3d') && !isFlagOn(flags, r, 'apa_assist');
  }
  if (three.prox) {
    three.prox.geometry.dispose();
    three.prox.geometry = proximity3dGeometry(spec, sim, r, flags);
  }
  const d = spec.view3d.bowlRadius * 1.95 * (orbit.zoom || 1);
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
  hydrateStaticImages();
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
    chrome =
      (r.has('sensor.ultrasonic_distance') ? '<div class="hmi-pill tr" data-el="nearest"></div>' : '') +
      '<button type="button" class="hmi-pill bl action" data-hmi-flag="curb_view" data-el="optics-pill"></button>';
  } else if (view === 'view_3d') {
    body = '<div class="hmi-view hmi-3d" data-el="gl"></div>';
    chrome =
      '<div class="hmi-pill bl">360\u00B0 3D ORBIT  \u00B7  DRAG TO ROTATE</div>' +
      '<div class="hmi-pill br" style="display:flex;gap:8px;background:none;border:none;padding:0;box-shadow:none">' +
      '<button type="button" class="hmi-pill action" style="position:static" data-hmi-flag="apa_assist" data-el="apa-pill"></button>' +
      '<button type="button" class="hmi-pill action" style="position:static" data-hmi-flag="transparent_chassis" data-el="chassis-pill"></button>' +
      '</div>';
  } else if (view === 'settings') {
    const row = (id: string, label: string, on: boolean) =>
      `<button type="button" class="hmi-row" data-hmi-flag="${id}" aria-pressed="${on}"><span>${esc(label)}</span><i></i></button>`;
    const pct = Math.round((ui.brightness || 1) * 100);
    const bright = r.anyCamera
      ? `<label class="hmi-subcard"><span>Camera brightness</span><input type="range" data-hmi-brightness min="0.6" max="1.4" step="0.05" value="${ui.brightness || 1}" aria-label="Camera brightness"><b class="hmi-bright-val" data-el="bright-val">${pct}%</b></label>`
      : '';
    chrome = `<div class="hmi-panel"><div class="hmi-eyebrow">SURROUND OPTICS  \u00B7  DRIVER ASSISTANCE</div><div class="hmi-title">Display &amp; Guidance Settings</div><div class="hmi-panel-rule"></div><div class="hmi-settings-scroll">${r.flags
      .map((f) => row(f.id, f.label, isFlagOn(ui.flags, r, f.id)))
      .join('')}${bright}${row('mock', 'Simulated vehicle telemetry', false)}</div></div>`;
  }

  const band = r.on('around_mirror')
    ? `<div class="hmi-band" data-pos="${spec.mirrors.aroundPosition}" style="left:${r.aroundBand.left * 100}%;right:${(1 - r.aroundBand.right) * 100}%" ${ui.visible.around_mirror ? '' : 'hidden'}><canvas data-cv="around"></canvas><div class="hmi-pill tl">REAR WIDE MIRROR</div></div>`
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
    (r.has('camera.fault') ? '<span class="hmi-cam-health" data-el="cam-health">\u25CF  4/4 OPTICS</span>' : '') +
    (r.has('vehicle.speed') ? '<span data-el="speed"></span>' : '') +
    (r.has('vehicle.gear')
      ? '<span class="hmi-prnd" data-el="prnd"><i data-g="PARK">P</i><i data-g="REVERSE">R</i><i data-g="NEUTRAL">N</i><i data-g="DRIVE">D</i></span><span class="hmi-chip" data-el="gear"></span>'
      : '') +
    `</div>`;
  const side = lay.side;
  const colors = (['bg', 'surface', 'raised', 'line', 'text', 'dim', 'accent', 'active'] as const)
    .map((k) => `--${k}:${rgb(p[k])}`)
    .join(';');

  screen.innerHTML =
    `<div class="hmi" data-bar="${spec.layout.iconBar}" data-theme="${spec.layout.appearance === 'day' ? 'day' : 'night'}" style="--u:${u}px;--fs:${Math.round(H / 30)}px;--aspect:${r.viewAspect};${colors};--edge:${rgb(p.edge, p.edgeAlpha)};--glow:${rgb(p.accent, 0.26)};--glass:${rgb(p.surface, 0.86)}">` +
    `<div class="hmi-stage" style="${box(lay.stage)}">${body}<div class="hmi-safe" style="inset:${lay.safe.top}px ${lay.safe.right}px ${lay.safe.bottom}px ${lay.safe.left}px">${chrome}${band}${blind}${overlays.showSafeAreas ? '<div class="hmi-overlay-safe"></div>' : ''}</div>` +
    (r.behavior.reverseHoldSec > 0 ? '<div class="hmi-hold-pill" data-el="hold-pill" hidden></div>' : '') +
    `</div>` +
    `<div class="hmi-side" style="${box(side)}">${status}${panel}</div>${dock}` +
    `<div class="hmi-standby" data-el="standby" hidden>${glyph(GB.ICONS.video)}<b>Surround view is closed</b><span>${esc(standbyHint(r))}</span><button type="button" data-hmi-open="1" data-el="open">Open camera view</button></div>` +
    (r.early
      ? `<div class="hmi-early" data-el="early" data-fit="${r.behavior.fill ? 'fill' : 'whole'}" hidden><div><canvas data-cv="early"></canvas></div></div>`
      : '') +
    (r.safety.degradedBanner ? '<div class="hmi-safety-banner" data-el="safety-banner" hidden></div>' : '') +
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
  hydrateStaticImages();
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

  const safetyBanner = el('safety-banner');
  if (safetyBanner) {
    const bannerVisible = (shown || earlyOn) && ui.degraded;
    safetyBanner.hidden = !bannerVisible;
    if (bannerVisible) {
      safetyBanner.textContent = `DEGRADED: ${ui.degradedReason} \u2014 Check surroundings directly`;
    }
  }

  if (early) {
    early.hidden = !earlyOn;
    const earlyCv = q<HTMLCanvasElement>('canvas[data-cv="early"]');
    if (earlyOn && earlyCv) {
      drawFeed(earlyCv, 1, { fontSize: fs, focusY: 0.75, fault: !!sim.faults[1], brightness: ui.brightness });
      if (!sim.faults[1]) drawEarlyReticle(earlyCv);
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

  screen.querySelectorAll<HTMLElement>('[data-hmi-flag]').forEach((b) => {
    const key = b.dataset.hmiFlag || '';
    const on = key === 'mock' ? sim.playing : isFlagOn(ui.flags, r, key);
    b.setAttribute('aria-pressed', String(on));
  });

  const opticsPill = el('optics-pill');
  if (opticsPill) {
    const curbOn = isFlagOn(ui.flags, r, 'curb_view');
    opticsPill.textContent = curbOn ? 'OPTICS  \u00B7  CURB WHEELS' : 'OPTICS  \u00B7  NORMAL';
  }
  const apaPill = el('apa-pill');
  if (apaPill) {
    const apaOn = isFlagOn(ui.flags, r, 'apa_assist');
    apaPill.textContent = apaOn ? 'APA  \u00B7  BAY P2' : 'APA  \u00B7  OFF';
  }
  const chassisPill = el('chassis-pill');
  if (chassisPill) {
    const transOn = isFlagOn(ui.flags, r, 'transparent_chassis');
    chassisPill.textContent = transOn ? 'CHASSIS  \u00B7  TRANSPARENT' : 'CHASSIS  \u00B7  SOLID';
  }

  const brightVal = el('bright-val');
  if (brightVal) brightVal.textContent = `${Math.round((ui.brightness || 1) * 100)}%`;

  const now = new Date();
  const clockEl = el('clock');
  if (clockEl) clockEl.textContent = `${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, '0')}`;
  const camHealthEl = el('cam-health');
  if (camHealthEl) {
    const ok = sim.faults.filter((f) => !f).length;
    const hasFault = ok < 4;
    camHealthEl.dataset.fault = String(hasFault);
    camHealthEl.textContent = hasFault ? `\u25B2  ${ok}/4 FAULT` : `\u25CF  4/4 OPTICS`;
  }
  const speedEl = el('speed');
  if (speedEl) speedEl.textContent = `${Math.round(sim.speed)} km/h`;
  const prndEl = el('prnd');
  if (prndEl) {
    prndEl.querySelectorAll<HTMLElement>('i[data-g]').forEach((item) => {
      item.dataset.active = String(item.dataset.g === sim.gear);
    });
  }
  const gearEl = el('gear');
  if (gearEl) {
    gearEl.textContent = { PARK: 'P', REVERSE: 'R', NEUTRAL: 'N', DRIVE: 'D' }[sim.gear] || 'P';
    gearEl.dataset.reverse = String(sim.gear === 'REVERSE');
  }

  const cv = (name: string) => q<HTMLCanvasElement>(`canvas[data-cv="${name}"]`);
  const feedCv = cv('feed');
  if (feedCv) {
    const curbOn = isFlagOn(ui.flags, r, 'curb_view');
    if (curbOn) {
      drawCurbSplitFeed(feedCv, sim, { fontSize: fs, brightness: ui.brightness });
    } else {
      drawFeed(feedCv, ui.cam, { fontSize: fs, fault: !!sim.faults[ui.cam], brightness: ui.brightness });
    }
    const guidesCv = cv('guides');
    if (guidesCv) {
      const show = !curbOn && ui.cam <= 1 && !sim.faults[ui.cam] && (spec.view2d.staticGuidelines || spec.view2d.dynamicGuidelines);
      guidesCv.style.display = show ? '' : 'none';
      if (show) drawGuidelines(guidesCv, spec, r, sim, ui.flags, ui.cam);
    }
    const pill = el('nearest');
    if (pill) {
      const d = nearestObstacle(sim);
      pill.hidden = d > 1.5;
      pill.textContent = `OBSTACLE  ${d.toFixed(1)} M`;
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
    if (titleEl) titleEl.textContent = ui.blindRight ? 'BLIND SPOT  \u00B7  RIGHT' : 'BLIND SPOT  \u00B7  LEFT';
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
