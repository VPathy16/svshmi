import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron';
import { execFile, spawn } from 'node:child_process';
import dgram from 'node:dgram';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

let mainWindow: BrowserWindow | null = null;
let hilRxSocket: dgram.Socket | null = null;
let hilTxSocket: dgram.Socket | null = null;
let hilBoundPort = 0;

function closeHilSockets(): void {
  if (hilRxSocket) {
    try {
      hilRxSocket.close();
    } catch {
      // ignore close errors
    }
    hilRxSocket = null;
  }
  if (hilTxSocket) {
    try {
      hilTxSocket.close();
    } catch {
      // ignore close errors
    }
    hilTxSocket = null;
  }
  hilBoundPort = 0;
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1520,
    height: 940,
    minWidth: 1024,
    minHeight: 680,
    backgroundColor: '#0c1015',
    title: 'SVS HMI Studio',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  const devUrl = process.env.ELECTRON_START_URL;
  if (devUrl) {
    void mainWindow.loadURL(devUrl);
  } else {
    void mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

async function probeBinary(cmd: string, args: string[]): Promise<{ ok: boolean; path: string; version: string }> {
  try {
    const { stdout } = await execFileAsync(cmd, args, { timeout: 6000 });
    return { ok: true, path: cmd, version: stdout.trim().split('\n')[0] || 'detected' };
  } catch {
    return { ok: false, path: '', version: '' };
  }
}

function registerIpc(): void {
  ipcMain.handle('svs:detect-tools', async (_ev, customGodot?: string) => {
    const dotnet = await probeBinary('dotnet', ['--version']);
    const godotCandidates = [
      customGodot,
      process.env.GODOT,
      'godot',
      'godot4',
      '/usr/local/bin/godot',
      '/Applications/Godot_mono.app/Contents/MacOS/Godot',
    ].filter((c): c is string => !!c && c.trim().length > 0);

    let godot = { ok: false, path: '', version: '' };
    for (const candidate of godotCandidates) {
      const res = await probeBinary(candidate, ['--version']);
      if (res.ok) {
        godot = res;
        break;
      }
    }

    return {
      platform: process.platform,
      arch: process.arch,
      dotnet,
      godot,
    };
  });

  ipcMain.handle('svs:pick-directory', async (_ev, title?: string) => {
    if (!mainWindow) return null;
    const res = await dialog.showOpenDialog(mainWindow, {
      title: title || 'Select Export Destination Folder',
      properties: ['openDirectory', 'createDirectory'],
    });
    return res.canceled || res.filePaths.length === 0 ? null : res.filePaths[0];
  });

  ipcMain.handle('svs:pick-godot-binary', async () => {
    if (!mainWindow) return null;
    const res = await dialog.showOpenDialog(mainWindow, {
      title: 'Select Godot 4.8 .NET Executable',
      properties: ['openFile'],
    });
    return res.canceled || res.filePaths.length === 0 ? null : res.filePaths[0];
  });

  ipcMain.handle(
    'svs:export-project',
    async (
      _ev,
      payload: {
        rootDir: string;
        projectName: string;
        files: Array<{ path: string; content?: string; base64?: string }>;
      }
    ) => {
      const targetRoot = path.resolve(payload.rootDir, payload.projectName);
      fs.mkdirSync(targetRoot, { recursive: true });
      let written = 0;

      for (const file of payload.files) {
        // Prevent path traversal outside targetRoot
        const normalized = path.normalize(file.path).replace(/^(\.\.(\/|\\|$))+/, '');
        const fullPath = path.resolve(targetRoot, normalized);
        if (fullPath !== targetRoot && !fullPath.startsWith(targetRoot + path.sep)) continue;
        fs.mkdirSync(path.dirname(fullPath), { recursive: true });

        if (file.base64 !== undefined) {
          fs.writeFileSync(fullPath, Buffer.from(file.base64, 'base64'));
        } else {
          fs.writeFileSync(fullPath, file.content ?? '', 'utf8');
        }
        if (normalized.endsWith('.sh')) {
          try {
            fs.chmodSync(fullPath, 0o755);
          } catch {
            // chmod is a no-op on Windows
          }
        }
        written++;
      }

      return { ok: true, targetRoot, written };
    }
  );

  ipcMain.handle('svs:save-spec', async (_ev, defaultName: string, jsonText: string) => {
    if (!mainWindow) return null;
    const res = await dialog.showSaveDialog(mainWindow, {
      title: 'Save SVS HMI Spec',
      defaultPath: defaultName,
      filters: [{ name: 'SVS Spec JSON', extensions: ['json'] }],
    });
    if (res.canceled || !res.filePath) return null;
    fs.writeFileSync(res.filePath, jsonText, 'utf8');
    return res.filePath;
  });

  ipcMain.handle('svs:open-spec', async () => {
    if (!mainWindow) return null;
    const res = await dialog.showOpenDialog(mainWindow, {
      title: 'Open SVS HMI Spec',
      properties: ['openFile'],
      filters: [{ name: 'SVS Spec JSON', extensions: ['json'] }],
    });
    if (res.canceled || res.filePaths.length === 0) return null;
    const filePath = res.filePaths[0];
    const content = fs.readFileSync(filePath, 'utf8');
    return { filePath, content };
  });

  ipcMain.handle('svs:open-path', async (_ev, targetPath: string) => {
    await shell.openPath(targetPath);
    return true;
  });

  ipcMain.handle('svs:hil-start', async (_ev, listenPort = 45771) => {
    if (hilRxSocket && hilBoundPort > 0) {
      return { ok: true, boundPort: hilBoundPort };
    }
    closeHilSockets();
    hilTxSocket = dgram.createSocket('udp4');
    return new Promise<{ ok: boolean; boundPort: number; error?: string }>((resolve) => {
      const sock = dgram.createSocket({ type: 'udp4', reuseAddr: true });
      let settled = false;
      sock.on('error', (err) => {
        if (!settled) {
          settled = true;
          resolve({ ok: false, boundPort: 0, error: err.message });
        }
      });
      sock.on('message', (msg) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('svs:hil-packet', msg.toString('utf8'));
        }
      });
      sock.bind(listenPort, '127.0.0.1', () => {
        const addr = sock.address();
        hilRxSocket = sock;
        hilBoundPort = typeof addr === 'object' ? addr.port : listenPort;
        if (!settled) {
          settled = true;
          resolve({ ok: true, boundPort: hilBoundPort });
        }
      });
    });
  });

  ipcMain.handle('svs:hil-stop', async () => {
    closeHilSockets();
    return true;
  });

  ipcMain.handle('svs:hil-send', async (_ev, jsonText: string, targetPort = 45770, host = '127.0.0.1') => {
    if (!hilTxSocket) hilTxSocket = dgram.createSocket('udp4');
    const buf = Buffer.from(jsonText, 'utf8');
    return new Promise<{ ok: boolean; bytes: number }>((resolve) => {
      hilTxSocket!.send(buf, targetPort, host, (err) => {
        resolve({ ok: !err, bytes: err ? 0 : buf.byteLength });
      });
    });
  });

  ipcMain.handle(
    'svs:run-build-step',
    async (
      event,
      payload: {
        runId: string;
        cwd: string;
        step: 'dotnet_build' | 'verify_suite' | 'check_deps' | 'export_packs' | 'deliver_gate' | 'full_export';
        godotBinary?: string;
      }
    ) => {
      const godotBin = payload.godotBinary || process.env.GODOT || 'godot';
      let cmd = 'dotnet';
      let args: string[] = ['build', '-nologo', '-p:TreatWarningsAsErrors=true'];

      if (payload.step === 'verify_suite') {
        cmd = godotBin;
        args = ['--headless', '--path', '.', 'res://tools/verification_suite.tscn'];
      } else if (payload.step === 'check_deps') {
        cmd = godotBin;
        args = ['--headless', '--path', '.', '--script', 'tools/CheckDependencies.cs'];
      } else if (payload.step === 'export_packs') {
        cmd = godotBin;
        args = ['--headless', '--path', '.', '--script', 'tools/ExportFeaturePacks.cs'];
      } else if (payload.step === 'deliver_gate') {
        cmd = 'bash';
        args = ['tools/deliver.sh'];
      } else if (payload.step === 'full_export') {
        cmd = 'bash';
        args = ['tools/build_and_export.sh'];
      }

      return new Promise<{ code: number; cmdLine: string }>((resolve) => {
        const cmdLine = `${cmd} ${args.join(' ')}`;
        event.sender.send('svs:build-log', { runId: payload.runId, stream: 'meta', text: `$ ${cmdLine}\n` });

        const child = spawn(cmd, args, {
          cwd: payload.cwd,
          env: { ...process.env, GODOT: godotBin },
          shell: false,
        });

        child.stdout.on('data', (chunk: Buffer) => {
          event.sender.send('svs:build-log', { runId: payload.runId, stream: 'stdout', text: chunk.toString('utf8') });
        });
        child.stderr.on('data', (chunk: Buffer) => {
          event.sender.send('svs:build-log', { runId: payload.runId, stream: 'stderr', text: chunk.toString('utf8') });
        });
        child.on('error', (err) => {
          event.sender.send('svs:build-log', { runId: payload.runId, stream: 'stderr', text: `Failed to spawn ${cmd}: ${err.message}\n` });
          resolve({ code: 1, cmdLine });
        });
        child.on('close', (code) => {
          resolve({ code: code ?? 1, cmdLine });
        });
      });
    }
  );
}

app.whenReady().then(() => {
  registerIpc();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('before-quit', () => {
  closeHilSockets();
});

app.on('window-all-closed', () => {
  closeHilSockets();
  if (process.platform !== 'darwin') app.quit();
});
