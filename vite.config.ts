import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import dgram from 'node:dgram';
import path from 'node:path';

function svsHilUdpRelayPlugin(): Plugin {
  return {
    name: 'svs-hil-udp-relay',
    configureServer(server) {
      const txSock = dgram.createSocket('udp4');
      const rxSock = dgram.createSocket({ type: 'udp4', reuseAddr: true });
      let boundPort = 0;

      rxSock.on('error', () => {
        // Non-fatal if another process already bound :45771 without SO_REUSEADDR
      });
      rxSock.on('message', (msg) => {
        const line = msg.toString('utf8').trim();
        if (!line) return;
        try {
          const parsed = JSON.parse(line) as Record<string, unknown>;
          server.ws.send('svs:hil-rx', parsed);
        } catch {
          // Ignore non-JSON UDP datagrams
        }
      });
      try {
        rxSock.bind(45771, '127.0.0.1', () => {
          const addr = rxSock.address();
          boundPort = typeof addr === 'object' ? addr.port : 45771;
        });
      } catch {
        // Ignore bind exceptions in restricted environments
      }

      server.ws.on('svs:hil-start', (_data, client) => {
        client.send('svs:hil-meta', {
          boundPort: boundPort || 45771,
          targetPort: 45770,
        });
      });

      server.ws.on('svs:hil-tx', (data: { port?: number; payload?: unknown }, client) => {
        try {
          const port = Math.max(1024, Math.min(65535, Number(data?.port) || 45770));
          const datagram = Buffer.from(JSON.stringify(data?.payload ?? {}), 'utf8');
          txSock.send(datagram, port, '127.0.0.1', (err) => {
            if (!err) {
              client.send('svs:hil-tx-ack', { bytes: datagram.byteLength, port });
            }
          });
        } catch {
          // Ignore malformed outgoing payloads
        }
      });

      server.httpServer?.once('close', () => {
        try { rxSock.close(); } catch { /* ignore */ }
        try { txSock.close(); } catch { /* ignore */ }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), svsHilUdpRelayPlugin()],
  base: './',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    fs: {
      allow: [__dirname],
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 9500,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three', 'three/examples/jsm/loaders/GLTFLoader.js'],
          jszip: ['jszip'],
          react: ['react', 'react-dom'],
        },
      },
    },
  },
});
