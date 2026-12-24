// Random spec variants, to catch option combinations the hand-written variants miss.
const fs = require('fs'); const path = require('path'); const GB = require('../builder/generator.js');
const out = process.argv[2]; const count = Number(process.argv[3] || 10);
let seed = 20261219; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)]; const coin = (p = 0.5) => rnd() < p;
fs.rmSync(out, { recursive: true, force: true });
for (let i = 0; i < count; i++) {
  const s = GB.defaultSpec();
  Object.keys(s.layout.features).forEach((k) => { s.layout.features[k] = coin(0.7); });
  if (!Object.values(s.layout.features).some(Boolean)) s.layout.features.view_2d = true;
  Object.keys(s.signals).forEach((k) => { s.signals[k] = coin(); });
  s.layout.iconBar = pick(['left', 'right', 'top', 'bottom']);
  s.layout.appearance = pick(['day', 'night']);
  const [w, h] = pick(GB.RESOLUTIONS); s.project.width = w; s.project.height = h;
  s.view2d = { defaultCamera: pick(['front', 'rear', 'left', 'right']), staticGuidelines: coin(), dynamicGuidelines: coin(), topViewGuidelines: coin(), quickSettings: coin(0.7), viewWidth: pick([1280, 1280, 960]), viewHeight: pick([720, 720, 540]) };
  s.behavior = { openOnReverse: coin(0.7), closeAboveSpeed: coin(0.7), closeSpeed: pick([10, 15, 20]), earlyRvc: coin(0.7), earlyRvcFit: pick(['fill', 'whole']) };
  s.view3d.guidelines = coin(); s.view3d.bowlRadius = 2.5 + rnd() * 4; s.view3d.carpetWidth = 2 + rnd() * 3; s.view3d.yaw = Math.round(rnd() * 300 - 150);
  s.mirrors = { aroundPosition: pick(['top', 'bottom']), aroundTrigger: pick(['reverse', 'button', 'always']) };
  s.vehicle.length = 3.8 + rnd() * 1.6; s.project.name = (i % 3 === 0 ? '9 ' : '') + 'Fuzz ' + i + ' / test-' + i;
  const { files } = GB.generate(s); const dir = path.join(out, 'fuzz' + i);
  for (const f of files) { const p = path.join(dir, f.path); fs.mkdirSync(path.dirname(p), { recursive: true }); if (f.asset) fs.copyFileSync(path.join(__dirname, '..', 'assets', f.asset), p); else fs.writeFileSync(p, f.attachment ? 'x' : f.content); if (f.path.endsWith('.sh')) { try { fs.chmodSync(p, 0o755); } catch {} } }
  console.log('fuzz' + i, Object.entries(s.layout.features).filter((e) => e[1]).map((e) => e[0]).join('+'), s.layout.iconBar, w + 'x' + h, s.mirrors.aroundTrigger);
}
