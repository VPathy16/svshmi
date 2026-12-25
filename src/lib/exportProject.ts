import JSZip from 'jszip';
import type { GeneratedProject, SvsSpec } from '../types/spec';
import { ensureBundledAssetsLoaded } from './generator';
import { getCustomVehicleGlbData } from './hmiRenderer';

export type AttachmentBlobs = Record<string, Record<string, File>>;

async function fileToBase64(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

export async function downloadProjectZip(gen: GeneratedProject, blobs: AttachmentBlobs): Promise<string> {
  const zip = new JSZip();
  const assets = await ensureBundledAssetsLoaded();
  const customGlb = getCustomVehicleGlbData();
  const root = gen.resolved.name + '/';

  for (const f of gen.files) {
    if (f.attachment && f.feature && f.name) {
      const blob = blobs[f.feature]?.[f.name];
      if (blob) zip.file(root + f.path, blob);
    } else if (f.path === 'common/car/car_suv.glb' && customGlb) {
      zip.file(root + f.path, customGlb.bytes);
    } else if (f.asset) {
      zip.file(root + f.path, assets[f.asset] || '', { base64: true });
    } else {
      zip.file(root + f.path, f.content ?? '', {
        unixPermissions: f.path.endsWith('.sh') ? '755' : undefined,
      });
    }
  }

  const blob = await zip.generateAsync({ type: 'blob', platform: 'UNIX' });
  const filename = `${gen.resolved.name}.zip`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return filename;
}

export async function exportProjectToFolder(
  gen: GeneratedProject,
  blobs: AttachmentBlobs,
  existingDir?: string
): Promise<{ targetRoot: string; written: number } | null> {
  const assets = await ensureBundledAssetsLoaded();
  const customGlb = getCustomVehicleGlbData();

  // Desktop Electron native export
  if (window.svsDesktop?.isElectron) {
    const rootDir = existingDir || (await window.svsDesktop.pickDirectory('Choose folder to export Godot project'));
    if (!rootDir) return null;

    const payloadFiles: Array<{ path: string; content?: string; base64?: string }> = [];
    for (const f of gen.files) {
      if (f.attachment && f.feature && f.name) {
        const blob = blobs[f.feature]?.[f.name];
        if (blob) {
          payloadFiles.push({ path: f.path, base64: await fileToBase64(blob) });
        }
      } else if (f.path === 'common/car/car_suv.glb' && customGlb) {
        payloadFiles.push({ path: f.path, base64: customGlb.base64 });
      } else if (f.asset) {
        payloadFiles.push({ path: f.path, base64: assets[f.asset] || '' });
      } else {
        payloadFiles.push({ path: f.path, content: f.content ?? '' });
      }
    }

    const res = await window.svsDesktop.exportProject({
      rootDir,
      projectName: gen.resolved.name,
      files: payloadFiles,
    });
    return { targetRoot: res.targetRoot, written: res.written };
  }

  // Browser File System Access API fallback (Chrome / Edge desktop)
  const w = window as unknown as { showDirectoryPicker?: (opts?: { mode?: string }) => Promise<FileSystemDirectoryHandle> };
  if (typeof w.showDirectoryPicker === 'function') {
    const picked = await w.showDirectoryPicker({ mode: 'readwrite' });
    const projDir = await picked.getDirectoryHandle(gen.resolved.name, { create: true });
    let written = 0;

    for (const f of gen.files) {
      const parts = f.path.split('/');
      const name = parts.pop()!;
      let dir = projDir;
      for (const seg of parts) {
        dir = await dir.getDirectoryHandle(seg, { create: true });
      }
      const fh = await dir.getFileHandle(name, { create: true });
      const writable = await fh.createWritable();
      if (f.attachment && f.feature && f.name) {
        const blob = blobs[f.feature]?.[f.name];
        if (blob) await writable.write(blob);
      } else if (f.path === 'common/car/car_suv.glb' && customGlb) {
        await writable.write(new Blob([customGlb.bytes as unknown as BlobPart]));
      } else if (f.asset) {
        const bin = atob(assets[f.asset] || '');
        const arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        await writable.write(arr);
      } else {
        await writable.write(f.content ?? '');
      }
      await writable.close();
      written++;
    }
    return { targetRoot: `${picked.name}/${gen.resolved.name}`, written };
  }

  return null;
}

export async function exportSpecJson(spec: SvsSpec, projectName: string): Promise<string | null> {
  const text = JSON.stringify(spec, null, 2) + '\n';
  const filename = `${projectName}.spec.json`;
  if (window.svsDesktop?.isElectron) {
    return window.svsDesktop.saveSpec(filename, text);
  }
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return filename;
}
