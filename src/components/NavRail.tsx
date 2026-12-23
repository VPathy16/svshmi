import React from 'react';
import {
  Box,
  Camera,
  Cpu,
  Eye,
  FolderGit2,
  HardDrive,
  LayoutGrid,
  PackageCheck,
  Rocket,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';
import { GB } from '../lib/generator';
import type { GeneratedProject, SectionId, SvsSpec } from '../types/spec';

const CAM_LABELS = ['Front', 'Rear', 'Left', 'Right'];
const CAM_IDS = ['front', 'rear', 'left', 'right'];

export interface SectionDef {
  id: SectionId;
  group: 'HMI & Views' | 'Calibration & Safety' | 'System & Export';
  label: string;
  defaultFile: string;
  icon: React.ReactNode;
}

export const STUDIO_SECTIONS: SectionDef[] = [
  { id: 'hwbuffer', group: 'HMI & Views', label: 'HardwareBuffer C++', defaultFile: 'native/hwbuffer_camera/include/svs_camera_buffer_api.h', icon: <HardDrive size={15} /> },
  { id: 'view2d', group: 'HMI & Views', label: '2D Camera View', defaultFile: 'features/view_2d/view_2d.gd', icon: <Camera size={15} /> },
  { id: 'mirrors', group: 'HMI & Views', label: 'Mirror Overlays', defaultFile: 'features/around_mirror/around_mirror.gd', icon: <Eye size={15} /> },
  { id: 'layout', group: 'HMI & Views', label: 'Layout & Theme', defaultFile: 'shell/main.tscn', icon: <LayoutGrid size={15} /> },
  { id: 'project', group: 'HMI & Views', label: 'Project & Vehicle', defaultFile: 'project.godot', icon: <FolderGit2 size={15} /> },
  { id: 'view3d', group: 'HMI & Views', label: '3D Bowl View', defaultFile: 'features/view_3d/view_3d.gd', icon: <Box size={15} /> },
  { id: 'calibration', group: 'Calibration & Safety', label: 'Camera Calibration', defaultFile: 'common/camera/calibration.json', icon: <SlidersHorizontal size={15} /> },
  { id: 'safety', group: 'Calibration & Safety', label: 'Safety & Lifecycle', defaultFile: 'common/state/view_state.gd', icon: <ShieldAlert size={15} /> },
  { id: 'signals', group: 'System & Export', label: 'Signals & Bridge', defaultFile: 'common/signals/PlatformBridge.cs', icon: <Cpu size={15} /> },
  { id: 'features', group: 'System & Export', label: 'Features & Packs', defaultFile: 'tools/export_feature_packs.gd', icon: <PackageCheck size={15} /> },
  { id: 'deploy', group: 'System & Export', label: 'Export & Deploy', defaultFile: 'export_presets.cfg', icon: <Rocket size={15} /> },
];

interface NavRailProps {
  section: SectionId;
  spec: SvsSpec;
  gen: GeneratedProject;
  onSelectSection: (id: SectionId) => void;
}

function getSectionMeta(id: SectionId, spec: SvsSpec, gen: GeneratedProject): string {
  const r = gen.resolved;
  const totalSignals = GB.CATALOG.reduce((n, g) => n + g.signals.length, 0);
  const usedSignals = r.groups.reduce((n, g) => n + g.signals.length, 0);
  const targetCount = Object.values(r.deploy.targets).filter(Boolean).length;

  switch (id) {
    case 'hwbuffer':
      return r.hwbuffer.enabled
        ? `${r.hwbuffer.pixelFormat} ${r.hwbuffer.frameWidth}×${r.hwbuffer.frameHeight} @ ${r.hwbuffer.targetFps}fps`
        : 'Disabled';
    case 'project':
      return `${spec.vehicle.length.toFixed(1)}m × ${spec.vehicle.width.toFixed(1)}m`;
    case 'layout':
      return `${r.features.length} items, ${spec.layout.iconBar}, ${spec.layout.appearance}`;
    case 'view2d':
      return r.on('view_2d') ? `${CAM_LABELS[CAM_IDS.indexOf(spec.view2d.defaultCamera)] || 'Front'} default` : 'Disabled';
    case 'view3d':
      return r.on('view_3d') ? `Bowl ${spec.view3d.bowlRadius} m` : 'Disabled';
    case 'mirrors':
      return [r.on('around_mirror') && 'AVM', r.on('blind_mirror') && 'BVM'].filter(Boolean).join(' + ') || 'Disabled';
    case 'calibration':
      return r.calibration.runtimeOverride ? '4 cams + runtime JSON' : '4 cams baked';
    case 'safety':
      return `${r.behavior.closeSpeed}/${r.behavior.reopenSpeed} km/h, ${r.safety.signalTimeoutMs}ms WD`;
    case 'signals':
      return `${usedSignals}/${totalSignals} sigs, ${r.bridge.platform}`;
    case 'features':
      return `${r.features.length} scenes, ${r.features.filter((f) => spec.packs[f.id]).length} .pck`;
    case 'deploy':
      return `${targetCount} target${targetCount === 1 ? '' : 's'}, v${r.deploy.version}`;
  }
}

export const NavRail: React.FC<NavRailProps> = ({ section, spec, gen, onSelectSection }) => {
  const groups: Array<SectionDef['group']> = ['HMI & Views', 'Calibration & Safety', 'System & Export'];
  const visibleSections = STUDIO_SECTIONS.filter(
    (s) => s.id !== 'view3d' || spec.layout.features.view_3d || section === 'view3d'
  );

  return (
    <nav className="nav-rail" aria-label="Configuration sections">
      {groups.map((grp) => (
        <React.Fragment key={grp}>
          <div className="nav-group-label">{grp}</div>
          {visibleSections
            .filter((s) => s.group === grp)
            .map((s) => (
              <button
                key={s.id}
                type="button"
                className="nav-item"
                aria-current={s.id === section ? 'page' : undefined}
                onClick={() => onSelectSection(s.id)}
              >
                <span className="nav-item-icon">{s.icon}</span>
                <span className="nav-item-text">
                  <span className="nav-item-title">{s.label}</span>
                  <span className="nav-item-meta">{getSectionMeta(s.id, spec, gen)}</span>
                </span>
              </button>
            ))}
        </React.Fragment>
      ))}
    </nav>
  );
};
