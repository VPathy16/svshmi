import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Crosshair, ImagePlus, RotateCcw } from 'lucide-react';
import {
  cornersFromCalibration,
  projectGroundToUv,
  solveCalibrationFromQuad,
  type CalibrationSolveResult,
  type GroundMatSpec,
  type NormalizedCorner,
} from '../lib/calibrationSolver';
import { onBundledAssetsLoaded } from '../lib/generator';
import { CAMS, getCameraFeedImage } from '../lib/hmiRenderer';
import type { CameraCalEntry, CameraId } from '../types/spec';

interface VisualCalibrationPadProps {
  cam: CameraId;
  cal: CameraCalEntry;
  vehicleWidthM: number;
  onApplySolved: (res: CalibrationSolveResult) => void;
}

const CORNER_LABELS = ['NL', 'NR', 'FR', 'FL'] as const;
const CORNER_COLORS = ['#ff5e66', '#ffbe3d', '#34d993', '#4da8ff'] as const;

export const VisualCalibrationPad: React.FC<VisualCalibrationPadProps> = ({
  cam,
  cal,
  vehicleWidthM,
  onApplySolved,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const dragIdxRef = useRef<number>(-1);
  const [assetTick, setAssetTick] = useState(0);
  const [customImg, setCustomImg] = useState<HTMLImageElement | null>(null);
  const [lastRmse, setLastRmse] = useState<number | null>(null);
  const [mat, setMat] = useState<GroundMatSpec>(() => ({
    nearM: 0.6,
    farM: 2.6,
    widthM: Number(Math.max(1.4, Math.min(2.4, vehicleWidthM)).toFixed(2)),
  }));

  const [corners, setCorners] = useState<[NormalizedCorner, NormalizedCorner, NormalizedCorner, NormalizedCorner]>(() =>
    cornersFromCalibration(cal, { nearM: 0.6, farM: 2.6, widthM: vehicleWidthM })
  );

  // Re-initialize target quad corners when switching active camera
  useEffect(() => {
    setCorners(cornersFromCalibration(cal, mat));
    setLastRmse(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cam]);

  // Repaint when async bundled camera stills finish loading
  useEffect(() => {
    return onBundledAssetsLoaded(() => {
      setAssetTick((n) => n + 1);
    });
  }, []);

  const drawPad = useCallback(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cssW = Math.max(240, cv.clientWidth || 300);
    const cssH = Math.round(cssW * 0.625);
    if (cv.width !== Math.round(cssW * dpr) || cv.height !== Math.round(cssH * dpr)) {
      cv.width = Math.round(cssW * dpr);
      cv.height = Math.round(cssH * dpr);
    }
    const g = cv.getContext('2d');
    if (!g) return;
    g.save();
    g.scale(dpr, dpr);

    // 1. Background camera frame (custom calibration photo or bundled camera feed)
    g.fillStyle = '#090d14';
    g.fillRect(0, 0, cssW, cssH);
    const camIdx = Math.max(0, CAMS.indexOf(cam));
    const feedImg = customImg || getCameraFeedImage(camIdx);
    if (feedImg && feedImg.naturalWidth > 0 && feedImg.naturalHeight > 0) {
      const zoom = Math.max(cssW / feedImg.naturalWidth, cssH / feedImg.naturalHeight);
      const sw = cssW / zoom;
      const sh = cssH / zoom;
      g.drawImage(
        feedImg,
        (feedImg.naturalWidth - sw) * 0.5,
        (feedImg.naturalHeight - sh) * 0.5,
        sw,
        sh,
        0,
        0,
        cssW,
        cssH
      );
      g.fillStyle = 'rgba(6, 10, 16, 0.22)';
      g.fillRect(0, 0, cssW, cssH);
    } else {
      // Subtle engineering optical target reticle while image loads
      g.strokeStyle = 'rgba(130, 175, 235, 0.16)';
      g.lineWidth = 1;
      for (let x = 32; x < cssW; x += 32) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, cssH);
        g.stroke();
      }
      for (let y = 32; y < cssH; y += 32) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(cssW, y);
        g.stroke();
      }
    }

    const aspect = cssW / Math.max(1, cssH);
    const hw = mat.widthM * 0.5;

    // 2. Live 6-DoF + Radial (k1, k2) Reprojected Verification Mesh
    const gridRows = 5;
    const gridCols = 4;
    g.strokeStyle = 'rgba(77, 176, 255, 0.72)';
    g.lineWidth = 1.35;
    for (let rIdx = 0; rIdx <= gridRows; rIdx++) {
      const yM = mat.nearM + ((mat.farM - mat.nearM) * rIdx) / gridRows;
      g.beginPath();
      for (let s = 0; s <= 18; s++) {
        const xM = -hw + (mat.widthM * s) / 18;
        const uv = projectGroundToUv(xM, yM, cal, aspect);
        const px = uv.u * cssW;
        const py = uv.v * cssH;
        if (s === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.stroke();
    }
    for (let cIdx = 0; cIdx <= gridCols; cIdx++) {
      const xM = -hw + (mat.widthM * cIdx) / gridCols;
      g.beginPath();
      for (let s = 0; s <= 16; s++) {
        const yM = mat.nearM + ((mat.farM - mat.nearM) * s) / 16;
        const uv = projectGroundToUv(xM, yM, cal, aspect);
        const px = uv.u * cssW;
        const py = uv.v * cssH;
        if (s === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.stroke();
    }

    // 3. User-draggable 4-point ground mat target polygon
    g.save();
    g.setLineDash([5, 4]);
    g.strokeStyle = 'rgba(244, 249, 255, 0.88)';
    g.fillStyle = 'rgba(77, 168, 255, 0.11)';
    g.lineWidth = 1.5;
    g.beginPath();
    corners.forEach((pt, i) => {
      const px = pt.u * cssW;
      const py = pt.v * cssH;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    });
    g.closePath();
    g.fill();
    g.stroke();
    g.restore();

    // 4. Corner crosshair handles
    corners.forEach((pt, idx) => {
      const px = pt.u * cssW;
      const py = pt.v * cssH;
      const col = CORNER_COLORS[idx];

      g.fillStyle = 'rgba(7, 11, 18, 0.88)';
      g.strokeStyle = col;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(px, py, 7.5, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      g.fillStyle = '#f5f9ff';
      g.font = '700 9.5px JetBrains Mono, monospace';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(CORNER_LABELS[idx], px, py - 14);
    });

    g.restore();
  }, [cam, cal, corners, customImg, mat]);

  useEffect(() => {
    drawPad();
  }, [drawPad, assetTick]);

  const pointerToUv = (e: React.PointerEvent<HTMLCanvasElement>): NormalizedCorner => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      u: Math.min(0.97, Math.max(0.03, (e.clientX - rect.left) / Math.max(1, rect.width))),
      v: Math.min(0.97, Math.max(0.05, (e.clientY - rect.top) / Math.max(1, rect.height))),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const uv = pointerToUv(e);
    let bestIdx = -1;
    let bestDist = 26;
    corners.forEach((c, idx) => {
      const dx = (c.u - uv.u) * rect.width;
      const dy = (c.v - uv.v) * rect.height;
      const d = Math.hypot(dx, dy);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = idx;
      }
    });
    if (bestIdx >= 0) {
      dragIdxRef.current = bestIdx;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore pointer capture fallback
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const idx = dragIdxRef.current;
    if (idx < 0) return;
    const uv = pointerToUv(e);
    setCorners((prev) => {
      const next = [...prev] as [NormalizedCorner, NormalizedCorner, NormalizedCorner, NormalizedCorner];
      next[idx] = uv;
      return next;
    });
  };

  const handlePointerUp = () => {
    dragIdxRef.current = -1;
  };

  const handleAutoSolve = () => {
    const solved = solveCalibrationFromQuad(corners, mat, cal);
    setLastRmse(solved.rmsePx);
    onApplySolved(solved);
  };

  return (
    <div className="cal-pad">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          const url = URL.createObjectURL(f);
          const img = new Image();
          img.onload = () => {
            setCustomImg(img);
          };
          img.src = url;
          e.target.value = '';
        }}
      />
      <div className="cal-pad-head">
        <span>4-Point Ground-Mat Homography</span>
        <div className="btn-group">
          <button
            type="button"
            className="btn small"
            title="Load reference fisheye calibration target photo"
            onClick={() => fileRef.current?.click()}
          >
            <ImagePlus size={12} />
            <span>Ref Photo</span>
          </button>
          <button
            type="button"
            className="btn small"
            title="Snap 4 target handles back to current calibration projection"
            onClick={() => {
              setCorners(cornersFromCalibration(cal, mat));
              setLastRmse(null);
            }}
          >
            <RotateCcw size={12} />
          </button>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        className="cal-pad-canvas"
        aria-label="Interactive 4-point camera ground mat calibrator"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      />

      <div className="cal-mat-grid">
        <label>
          <span>Near (m)</span>
          <input
            type="number"
            min={0.3}
            max={2.0}
            step={0.1}
            value={mat.nearM}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              if (Number.isFinite(v)) setMat((m) => ({ ...m, nearM: Math.max(0.25, Math.min(m.farM - 0.3, v)) }));
            }}
          />
        </label>
        <label>
          <span>Far (m)</span>
          <input
            type="number"
            min={1.0}
            max={6.0}
            step={0.1}
            value={mat.farM}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              if (Number.isFinite(v)) setMat((m) => ({ ...m, farM: Math.max(m.nearM + 0.3, Math.min(6.0, v)) }));
            }}
          />
        </label>
        <label>
          <span>Mat W (m)</span>
          <input
            type="number"
            min={0.8}
            max={3.5}
            step={0.05}
            value={mat.widthM}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              if (Number.isFinite(v)) setMat((m) => ({ ...m, widthM: Math.max(0.6, Math.min(4.0, v)) }));
            }}
          />
        </label>
      </div>

      <div className="cal-solve-bar">
        <button type="button" className="btn primary small" style={{ flex: 1, justifyContent: 'center' }} onClick={handleAutoSolve}>
          <Crosshair size={13} />
          <span>Auto-Solve 6-DoF &amp; Lens</span>
        </button>
        {lastRmse !== null && (
          <span className="badge" title="Reprojection Root-Mean-Square Error at 1280x800">
            RMSE {lastRmse.toFixed(1)} px
          </span>
        )}
      </div>
    </div>
  );
};
