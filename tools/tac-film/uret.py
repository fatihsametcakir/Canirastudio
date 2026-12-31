"""Açılıştaki dönen taçların filmini üretir (yalnız taç modeli ya da rengi değişince gerekir).
Önkoşul: `npm i three@0.160.0 esbuild playwright` (NODE_PATH ile gösterilir) ve Pillow. Çıktı: iki webp (kral, kraliçe).
Kullanım: python3 -B tools/tac-film/uret.py <çıktı klasörü>"""
import pathlib, subprocess, sys, tempfile
from PIL import Image
BURASI = pathlib.Path(__file__).resolve().parent; CIKTI = pathlib.Path(sys.argv[1]); KARE, SUTUN = 52, 8
KUTU = {'k': (108, 68, 326, 258), 'q': (454, 86, 660, 258)}; AD = {'k': 'kral', 'q': 'kralice'}
JS = r"""
const [sahne,T,otomasyon]=process.argv.slice(1),fs=require('fs');
require('esbuild').buildSync({entryPoints:[sahne],bundle:true,outfile:T+'/b.js',nodePaths:(process.env.NODE_PATH||'').split(':')});
(async()=>{const b=await require(otomasyon).tarayici(),p=await b.newPage();await p.setContent('<body></body>');await p.addScriptTag({path:T+'/b.js'});await p.waitForFunction('window.hazir');
for(const k of 'kq')for(let i=0;i<52;i++)fs.writeFileSync(`${T}/${k}_${i}.png`,Buffer.from((await p.evaluate(([k,a])=>kare(k,a),[k,i/52*Math.PI/2])).split(',')[1],'base64'));await b.close()})()"""
with tempfile.TemporaryDirectory() as T:
    subprocess.run(['node', '-e', JS, str(BURASI / 'sahne.js'), T, str(BURASI.parent / 'otomasyon/ortak')], check=True)
    for k, bb in KUTU.items():
        w, h = bb[2] - bb[0], bb[3] - bb[1]; S = Image.new('RGBA', (w * SUTUN, h * -(-KARE // SUTUN)))
        for i in range(KARE): S.paste(Image.open(f'{T}/{k}_{i}.png').convert('RGBA').crop(bb), (i % SUTUN * w, i // SUTUN * h))
        y = CIKTI / (AD[k] + '.webp'); S.save(y, quality=64, alpha_quality=90, method=6); print(y, S.size, y.stat().st_size // 1024, 'KB')
