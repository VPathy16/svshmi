// Builds the project folder exactly as the builder page zips it: the browser generator plus the page's base64 assets.
const fs = require('fs'); const path = require('path');
global.window = {}; require('../builder/assets.js'); const ASSETS = global.window.GB_ASSETS;
const GB = require('../builder/generator.js');
const out = process.argv[2]; const spec = GB.defaultSpec();
const { files, resolved } = GB.generate(spec);
const root = path.join(out, resolved.name); fs.rmSync(root, { recursive: true, force: true });
for (const f of files) {
  const p = path.join(root, f.path); fs.mkdirSync(path.dirname(p), { recursive: true });
  if (f.attachment) continue;
  if (f.asset) fs.writeFileSync(p, Buffer.from(ASSETS[f.asset], 'base64')); else fs.writeFileSync(p, f.content);
  if (f.path.endsWith('.sh')) { try { fs.chmodSync(p, 0o755); } catch {} }
}
console.log(root, files.length, 'files');
