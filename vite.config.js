import { defineConfig } from 'vite';
/* index.html derlenmeden de çalışır (GitHub Pages, artifact): Three.js oradaki importmap ile CDN'den gelir.
   Derlemede Three.js pakete girer; importmap silinir, böylece Android sürümü internetsiz açılır. */
const bundled = { name: 'paketli-three', transformIndexHtml: { order: 'pre', handler: h => h.replace(/<script type="importmap">.*?<\/script>\n?/s, '').replace('./public/', './') } };
/* base './' : aynı çıktı hem web sunucusunda hem Android uygulamasının içinde çalışır */
export default defineConfig({ base: './', plugins: [bundled], build: { target: 'es2022', chunkSizeWarningLimit: 900 }, server: { port: 8123, strictPort: true, host: '127.0.0.1' } });
