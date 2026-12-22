/* claude.ai artifact sürümü: aynı kaynak dosyalar, derleme yok. Three.js, importmap ile CDN'den gelir.
   Kullanım: npm run artifact  ->  dist-artifact/ */
import fs from 'node:fs';
const out = 'dist-artifact', v = JSON.parse(fs.readFileSync('node_modules/three/package.json', 'utf8')).version;
const cdn = `https://cdn.jsdelivr.net/npm/three@${v}/`;
const map = { imports: { three: cdn + 'build/three.module.min.js', 'three/addons/': cdn + 'examples/jsm/' } };
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync('src', out + '/src', { recursive: true });
fs.copyFileSync('public/icon-192.png', out + '/icon-192.png');
const page = fs.readFileSync('index.html', 'utf8')
  .replace('<link rel="manifest" href="./manifest.webmanifest">', `<script type="importmap">${JSON.stringify(map)}</script>`);
if (!page.includes('importmap')) throw new Error('index.html içinde manifest satırı bulunamadı');
fs.writeFileSync(out + '/index.html', page);
console.log(out, 'hazır, three', v);
