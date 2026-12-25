import { contextBridge, ipcRenderer } from 'electron';

export interface ToolProbeResult {
  ok: boolean;
  path: string;
  version: string;
}

export interface DetectedTools {
  platform: string;
  arch: string;
  dotnet: ToolProbeResult;
  godot: ToolProbeResult;
}

export interface BuildLogChunk {
  runId: string;
  stream: 'meta' | 'stdout' | 'stderr';
  text: string;
}

const api = {
  isElectron: true,
  detectTools: (customGodot?: string): Promise<DetectedTools> =>
    ipcRenderer.invoke('svs:detect-tools', customGodot),
  pickDirectory: (title?: string): Promise<string | null> =>
    ipcRenderer.invoke('svs:pick-directory', title),
  pickGodotBinary: (): Promise<string | null> =>
    ipcRenderer.invoke('svs:pick-godot-binary'),
  exportProject: (payload: {
    rootDir: string;
    projectName: string;
    files: Array<{ path: string; content?: string; base64?: string }>;
  }): Promise<{ ok: boolean; targetRoot: string; written: number }> =>
    ipcRenderer.invoke('svs:export-project', payload),
  saveSpec: (defaultName: string, jsonText: string): Promise<string | null> =>
    ipcRenderer.invoke('svs:save-spec', defaultName, jsonText),
  openSpec: (): Promise<{ filePath: string; content: string } | null> =>
    ipcRenderer.invoke('svs:open-spec'),
  openPath: (targetPath: string): Promise<boolean> =>
    ipcRenderer.invoke('svs:open-path', targetPath),
  runBuildStep: (payload: {
    runId: string;
    cwd: string;
    step: 'dotnet_build' | 'verify_suite' | 'check_deps' | 'export_packs' | 'deliver_gate' | 'full_export';
    godotBinary?: string;
  }): Promise<{ code: number; cmdLine: string }> =>
    ipcRenderer.invoke('svs:run-build-step', payload),
  onBuildLog: (listener: (chunk: BuildLogChunk) => void): (() => void) => {
    const wrapped = (_event: Electron.IpcRendererEvent, chunk: BuildLogChunk) => listener(chunk);
    ipcRenderer.on('svs:build-log', wrapped);
    return () => ipcRenderer.removeListener('svs:build-log', wrapped);
  },
  hilStart: (listenPort = 45771): Promise<{ ok: boolean; boundPort: number; error?: string }> =>
    ipcRenderer.invoke('svs:hil-start', listenPort),
  hilStop: (): Promise<boolean> =>
    ipcRenderer.invoke('svs:hil-stop'),
  hilSend: (jsonText: string, targetPort = 45770, host = '127.0.0.1'): Promise<{ ok: boolean; bytes: number }> =>
    ipcRenderer.invoke('svs:hil-send', jsonText, targetPort, host),
  onHilPacket: (listener: (jsonText: string) => void): (() => void) => {
    const wrapped = (_event: Electron.IpcRendererEvent, jsonText: string) => listener(jsonText);
    ipcRenderer.on('svs:hil-packet', wrapped);
    return () => ipcRenderer.removeListener('svs:hil-packet', wrapped);
  },
};

contextBridge.exposeInMainWorld('svsDesktop', api);
