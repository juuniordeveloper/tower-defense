"""Çince yazı tipini yalnızca oyunda geçen karakterlere indirger. zh.js değişince yeniden çalıştırılır.
Kullanım: python tools/fonts-zh.py <@fontsource klasörü>   (fonttools ve brotli gerekir)"""
import re, subprocess, sys, pathlib
src = pathlib.Path(sys.argv[1]); root = pathlib.Path(__file__).parent.parent
text = ''.join(sorted({c for c in (root / 'src/i18n/zh.js').read_text('utf8') if ord(c) > 0x2fff} | set('简体中文（）：，。、！？')))
for fam, w in (('noto-serif-sc', 900), ('noto-sans-sc', 500)):
    out = root / f'src/assets/fonts/{fam}-{w}-oyun.woff2'
    subprocess.run([sys.executable, '-m', 'fontTools.subset', str(src / fam / 'files' / f'{fam}-chinese-simplified-{w}-normal.woff2'), '--text=' + text, '--flavor=woff2', '--output-file=' + str(out)], check=True)
    print(out.name, len(text), 'karakter', out.stat().st_size // 1024, 'KB')
