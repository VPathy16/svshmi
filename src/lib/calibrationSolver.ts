import type { CameraCalEntry } from '../types/spec';

export interface NormalizedCorner {
  u: number;
  v: number;
}

export interface GroundMatSpec {
  nearM: number;
  farM: number;
  widthM: number;
}

export interface CalibrationSolveResult {
  pitch: number;
  fov: number;
  roll: number;
  yawOffset: number;
  distortion: number;
  k2: number;
  rmsePx: number;
}

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

/**
 * Projects a ground-plane point (xRightM, yAheadM) in camera-aligned ground coordinates
 * to normalized viewport coordinates (u, v in [0..1]) using the exact 6-DoF + radial
 * distortion model shared by GuidelineOverlay.cs and bowl_projection.gdshader.
 */
export function projectGroundToUv(
  xRightM: number,
  yAheadM: number,
  cal: Pick<CameraCalEntry, 'height' | 'pitch' | 'fov' | 'distortion' | 'k2' | 'roll' | 'yawOffset' | 'principalX' | 'principalY'>,
  aspect = 1.6
): NormalizedCorner {
  const pitch = (cal.pitch || 24) * DEG2RAD;
  const yaw = (cal.yawOffset || 0) * DEG2RAD;
  const roll = (cal.roll || 0) * DEG2RAD;
  const fov = Math.min(180, Math.max(50, cal.fov || 138));
  const k1 = cal.distortion ?? 0;
  const k2 = cal.k2 ?? 0;
  const cx = cal.principalX ?? 0;
  const cy = cal.principalY ?? 0;

  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const gx = xRightM * cosY - yAheadM * sinY;
  const gy = xRightM * sinY + yAheadM * cosY;

  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const h = Math.max(0.25, cal.height || 0.84);
  const depth = Math.max(0.06, gy * cosP + h * sinP);
  const down = h * cosP - gy * sinP;

  let nx = gx / depth;
  let ny = down / depth;

  if (Math.abs(roll) > 1e-5) {
    const cr = Math.cos(roll);
    const sr = Math.sin(roll);
    const rx = nx * cr - ny * sr;
    const ry = nx * sr + ny * cr;
    nx = rx;
    ny = ry;
  }

  const tanHalfX = Math.tan((fov * DEG2RAD) * 0.5);
  const tanHalfY = tanHalfX / Math.max(0.5, aspect);
  let px = nx / tanHalfX;
  let py = ny / tanHalfY;

  const r2 = Math.min(2.5, px * px + py * py);
  const radial = 1 + k1 * r2 + k2 * r2 * r2;
  px = px * radial + cx;
  py = py * radial + cy;

  return {
    u: 0.5 + px * 0.5,
    v: 0.5 + py * 0.5,
  };
}

/** Computes default 4 corners [NearLeft, NearRight, FarRight, FarLeft] from a calibration entry. */
export function cornersFromCalibration(
  cal: CameraCalEntry,
  mat: GroundMatSpec,
  aspect = 1.6
): [NormalizedCorner, NormalizedCorner, NormalizedCorner, NormalizedCorner] {
  const hw = mat.widthM * 0.5;
  const clampUv = (p: NormalizedCorner): NormalizedCorner => ({
    u: Math.min(0.96, Math.max(0.04, p.u)),
    v: Math.min(0.96, Math.max(0.08, p.v)),
  });
  return [
    clampUv(projectGroundToUv(-hw, mat.nearM, cal, aspect)),
    clampUv(projectGroundToUv(hw, mat.nearM, cal, aspect)),
    clampUv(projectGroundToUv(hw, mat.farM, cal, aspect)),
    clampUv(projectGroundToUv(-hw, mat.farM, cal, aspect)),
  ];
}

/**
 * Solves 6-DoF camera orientation (pitch, roll, yawOffset) and lens intrinsics (fov, k1)
 * from 4 user-placed ground calibration mat corners [NearLeft, NearRight, FarRight, FarLeft]
 * via multi-scale coordinate descent minimizing pixel reprojection RMSE.
 */
export function solveCalibrationFromQuad(
  corners: [NormalizedCorner, NormalizedCorner, NormalizedCorner, NormalizedCorner],
  mat: GroundMatSpec,
  currentCal: CameraCalEntry,
  refWidthPx = 1280,
  refHeightPx = 800
): CalibrationSolveResult {
  const aspect = refWidthPx / Math.max(1, refHeightPx);
  const hw = Math.max(0.25, mat.widthM * 0.5);
  const nearM = Math.max(0.25, mat.nearM);
  const farM = Math.max(nearM + 0.3, mat.farM);
  const targets: Array<[number, number]> = [
    [-hw, nearM],
    [hw, nearM],
    [hw, farM],
    [-hw, farM],
  ];

  // Initial closed-form estimates for roll and yaw from crossbar tilt & centroid
  const dxNear = corners[1].u - corners[0].u;
  const dyNear = corners[1].v - corners[0].v;
  const dxFar = corners[2].u - corners[3].u;
  const dyFar = corners[2].v - corners[3].v;
  let roll = Math.max(-15, Math.min(15, Math.atan2(dyNear + dyFar, Math.max(0.05, dxNear + dxFar)) * RAD2DEG));
  const midU = 0.25 * (corners[0].u + corners[1].u + corners[2].u + corners[3].u);
  let yawOffset = Math.max(-18, Math.min(18, (0.5 - midU) * 32));
  let pitch = Math.min(60, Math.max(8, currentCal.pitch || 24));
  let fov = Math.min(180, Math.max(65, currentCal.fov || 138));
  let distortion = Math.min(0.32, Math.max(-0.32, currentCal.distortion || -0.1));
  const k2 = currentCal.k2 ?? 0;

  const evalErrorSq = (p: number, f: number, rl: number, yw: number, d1: number): number => {
    const candidate = {
      height: currentCal.height,
      pitch: p,
      fov: f,
      roll: rl,
      yawOffset: yw,
      distortion: d1,
      k2,
      principalX: currentCal.principalX ?? 0,
      principalY: currentCal.principalY ?? 0,
    };
    let sumSq = 0;
    for (let i = 0; i < 4; i++) {
      const proj = projectGroundToUv(targets[i][0], targets[i][1], candidate, aspect);
      const du = (proj.u - corners[i].u) * refWidthPx;
      const dv = (proj.v - corners[i].v) * refHeightPx;
      sumSq += du * du + dv * dv;
    }
    // Gentle regularization on distortion k1 so 4-point homography prefers physical lenses
    sumSq += d1 * d1 * 18.0;
    return sumSq;
  };

  let bestErr = evalErrorSq(pitch, fov, roll, yawOffset, distortion);
  const steps: Array<[number, number, number, number, number]> = [
    [4.0, 8.0, 2.0, 2.5, 0.04],
    [1.5, 3.0, 0.8, 1.0, 0.015],
    [0.5, 1.0, 0.25, 0.35, 0.006],
    [0.15, 0.35, 0.08, 0.1, 0.002],
  ];

  for (const [sp, sf, sr, sy, sd] of steps) {
    for (let iter = 0; iter < 14; iter++) {
      let improved = false;
      for (const dir of [-1, 1]) {
        const np = Math.min(64, Math.max(6, pitch + dir * sp));
        const ep = evalErrorSq(np, fov, roll, yawOffset, distortion);
        if (ep < bestErr) { pitch = np; bestErr = ep; improved = true; }

        const nf = Math.min(182, Math.max(62, fov + dir * sf));
        const ef = evalErrorSq(pitch, nf, roll, yawOffset, distortion);
        if (ef < bestErr) { fov = nf; bestErr = ef; improved = true; }

        const nr = Math.min(15, Math.max(-15, roll + dir * sr));
        const er = evalErrorSq(pitch, fov, nr, yawOffset, distortion);
        if (er < bestErr) { roll = nr; bestErr = er; improved = true; }

        const ny = Math.min(20, Math.max(-20, yawOffset + dir * sy));
        const ey = evalErrorSq(pitch, fov, roll, ny, distortion);
        if (ey < bestErr) { yawOffset = ny; bestErr = ey; improved = true; }

        const nd = Math.min(0.34, Math.max(-0.34, distortion + dir * sd));
        const ed = evalErrorSq(pitch, fov, roll, yawOffset, nd);
        if (ed < bestErr) { distortion = nd; bestErr = ed; improved = true; }
      }
      if (!improved) break;
    }
  }

  // Compute pure pixel RMSE without regularization term
  const finalCal = {
    height: currentCal.height,
    pitch,
    fov,
    roll,
    yawOffset,
    distortion,
    k2,
    principalX: currentCal.principalX ?? 0,
    principalY: currentCal.principalY ?? 0,
  };
  let pureSq = 0;
  for (let i = 0; i < 4; i++) {
    const proj = projectGroundToUv(targets[i][0], targets[i][1], finalCal, aspect);
    const du = (proj.u - corners[i].u) * refWidthPx;
    const dv = (proj.v - corners[i].v) * refHeightPx;
    pureSq += du * du + dv * dv;
  }

  const round = (v: number, d: number) => Number(v.toFixed(d));
  return {
    pitch: round(pitch, 1),
    fov: Math.round(fov),
    roll: round(roll, 2),
    yawOffset: round(yawOffset, 2),
    distortion: round(distortion, 3),
    k2: round(k2, 3),
    rmsePx: round(Math.sqrt(pureSq / 4), 1),
  };
}
