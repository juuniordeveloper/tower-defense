/* claude.ai artifact sürümü: aynı kaynak dosyalar, derleme yok. Three.js, index.html içindeki importmap ile CDN'den gelir.
   Kullanım: npm run artifact  ->  dist-artifact/ */
import fs from 'node:fs';
const out = 'dist-artifact';
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync('src', out + '/src', { recursive: true });
fs.copyFileSync('public/icon-192.png', out + '/icon-192.png');
const page = fs.readFileSync('index.html', 'utf8').replace('<link rel="manifest" href="./manifest.webmanifest">\n', '').replace('./public/', './');
if (!page.includes('importmap') || page.includes('manifest.webmanifest')) throw new Error('index.html beklenen biçimde değil');
fs.writeFileSync(out + '/index.html', page);
console.log(out, 'hazır');
