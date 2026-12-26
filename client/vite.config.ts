import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    allowedHosts: true,
    fs: { allow: ['..'] },
    // Живой фид сессий (W17-003): браузер ходит только относительными URL,
    // dev-proxy ведёт /api на сервис фида оркестратора (preview-среда).
    // W19-008: /auth тоже через proxy — логин same-origin, cookie stapel_sid
    // ставится на origin приложения и доходит до фида (e2e «логин → свой фид»).
    proxy: {
      '/api': {
        target: process.env.ORCH_SESSIONS_URL ?? 'http://127.0.0.1:8784',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api/, ''),
      },
      '/auth': {
        target: process.env.ORCH_AUTH_URL ?? 'http://127.0.0.1:8783',
        changeOrigin: true,
      },
      // Реестр проектов (W22-003): браузер ходит относительным /projects,
      // dev-proxy ведёт на сервис проектов оркестратора (preview-среда).
      '/projects': {
        target: process.env.ORCH_PROJECTS_URL ?? 'http://127.0.0.1:8785',
        changeOrigin: true,
      },
    },
  },
  preview: { host: '0.0.0.0', port: 5174, allowedHosts: true },
  build: { outDir: 'dist' },
});
