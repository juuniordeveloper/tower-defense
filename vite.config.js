import { defineConfig } from 'vite';
/* base './' : aynı çıktı hem web sunucusunda hem Android uygulamasının içinde çalışır */
export default defineConfig({ base: './', build: { target: 'es2022', chunkSizeWarningLimit: 900 }, server: { port: 8123, strictPort: true, host: '127.0.0.1' } });
