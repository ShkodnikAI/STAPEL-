import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    allowedHosts: true,
    fs: { allow: ['..'] },
  },
  preview: { host: '0.0.0.0', port: 5174, allowedHosts: true },
  build: { outDir: 'dist' },
});
