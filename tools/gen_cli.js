// Writes generated projects for a set of spec variants: node gen_cli.js <outDir>
const fs = require('fs'); const path = require('path');
const GB = require('../builder/generator.js');
const out = process.argv[2] || '/tmp/gb_out';
const variants = {
  default: (s) => s,
  all_on: (s) => { Object.keys(s.signals).forEach((k) => s.signals[k] = true); s.layout.iconBar = 'bottom'; s.layout.appearance = 'day'; s.project.width = 1920; s.project.height = 1080; s.mirrors.aroundPosition = 'bottom'; s.attachments.view_2d = [{ name: 'svs_prd.md' }]; return s; },
  minimal: (s) => { Object.keys(s.signals).forEach((k) => s.signals[k] = false); s.layout.features = { view_2d: true, view_3d: false, around_mirror: false, blind_mirror: false, settings: false }; s.view2d.staticGuidelines = false; s.view2d.dynamicGuidelines = false; s.view2d.topViewGuidelines = false; s.layout.iconBar = 'top'; return s; },
  only_3d: (s) => { Object.keys(s.signals).forEach((k) => s.signals[k] = false); s.layout.features = { view_2d: false, view_3d: true, around_mirror: false, blind_mirror: false, settings: true }; s.view3d.guidelines = false; s.layout.iconBar = 'right'; return s; },
  mirrors_button: (s) => { s.layout.features = { view_2d: true, view_3d: false, around_mirror: true, blind_mirror: true, settings: true }; s.mirrors.aroundTrigger = 'button'; s.view2d.dynamicGuidelines = false; s.signals['vehicle.steering_angle'] = false; s.signals['vehicle.gear'] = false; s.signals['vehicle.speed'] = false; return s; },
  overlays_only: (s) => { s.layout.features = { view_2d: false, view_3d: false, around_mirror: true, blind_mirror: true, settings: false }; s.mirrors.aroundTrigger = 'always'; return s; },
  no_rules: (s) => { s.behavior = { openOnReverse: false, closeAboveSpeed: false, closeSpeed: 15, earlyRvc: false, earlyRvcFit: 'fill' }; s.view2d.quickSettings = false; s.signals['camera.early_rvc'] = true; return s; },
  whole_early: (s) => { s.behavior = { openOnReverse: false, closeAboveSpeed: true, closeSpeed: 20, earlyRvc: true, earlyRvcFit: 'whole' }; s.view2d.staticGuidelines = false; s.view2d.dynamicGuidelines = false; s.project.width = 2560; s.project.height = 1440; s.view2d.viewWidth = 1920; s.view2d.viewHeight = 1080; return s; },
  static_only_doors: (s) => { s.view2d.dynamicGuidelines = false; s.signals['vehicle.steering_angle'] = false; s.signals['body.door_open'] = true; s.signals['sensor.ultrasonic_distance'] = true; s.view3d.guidelines = true; s.layout.features.settings = true; return s; },
};
const only = process.argv[3];
for (const [name, tweak] of Object.entries(variants)) {
  if (only && only !== name) continue;
  const spec = tweak(GB.defaultSpec());
  const { files, issues } = GB.generate(spec);
  const dir = path.join(out, name);
  fs.rmSync(dir, { recursive: true, force: true });
  for (const f of files) {
    const p = path.join(dir, f.path);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    if (f.asset) fs.copyFileSync(path.join(__dirname, '..', 'assets', f.asset), p); else fs.writeFileSync(p, f.attachment ? '# placeholder attachment\n' : f.content);
    if (f.path.endsWith('.sh')) { try { fs.chmodSync(p, 0o755); } catch {} }
  }
  console.log(name, files.length, 'files', issues.map((i) => i.level + ': ' + i.text).join(' | '));
}
