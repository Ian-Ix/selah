import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import https from 'node:https';
import tls from 'node:tls';

// The ESV API's error responses carry no CORS headers, so browsers can't read them; route it through
// the dev/preview server instead. (Native builds use the platform HTTP client; a static host needs an
// equivalent one-line rewrite, set via VITE_ESV_BASE.)
// Trust the OS certificate store as well as Node's bundled roots, so the proxy works behind
// networks that re-sign TLS (and wherever the OS has intermediates Node lacks).
const ca = (() => {
  try {
    const t = tls as typeof tls & { getCACertificates?: (kind: string) => string[] };
    return t.getCACertificates ? [...tls.rootCertificates, ...t.getCACertificates('system')] : undefined;
  } catch {
    return undefined;
  }
})();

const proxy = {
  '/esv-api': {
    target: 'https://api.esv.org',
    changeOrigin: true,
    agent: new https.Agent({ ca, keepAlive: true }),
    rewrite: (p: string) => p.replace(/^\/esv-api/, ''),
  },
};

export default defineConfig({
  // Relative asset paths, so the build works at any sub-path (e.g. GitHub Pages' /<repo>/). Routing is hash-based.
  base: './',
  plugins: [react()],
  server: { port: 5173, host: true, proxy },
  preview: { proxy },
  optimizeDeps: {
    include: ['three', '@react-three/fiber', '@react-three/drei', 'd3-force', 'd3-scale', 'd3-selection', 'd3-zoom'],
  },
  build: {
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three', '@react-three/fiber', '@react-three/drei'],
          d3: ['d3-force', 'd3-scale', 'd3-selection', 'd3-zoom'],
        },
      },
    },
  },
});
