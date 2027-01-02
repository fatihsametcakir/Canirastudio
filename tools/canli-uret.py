#!/usr/bin/env python3
"""Canlı sayfayı (index.html + canli-parca/) üretir. Düzen 'moduler': src/ içindeki modüllerden (tools/derle.js --canli).
  python3 -B tools/canli-uret.py               kayıtlı düzene göre üretir (tools/canli-mod.txt)
  python3 -B tools/canli-uret.py --tek         GERİ DÖNÜŞ (rollback): canlı yeniden TEK DOSYA (index.html = kaynak.html, birebir)
  python3 -B tools/canli-uret.py --moduler     canlı yeniden modüler kaynaktan (src/)
  python3 -B tools/canli-uret.py --bolunmus    kaynak.html'in mekanik bölünmüş hali (28-31 Aralık düzeni)
  --surum                                      sw.js CACHE sürümünü bir artırır
  tools/canli-donuk.txt                        varsa canlı, içinde yazan commit'in src/'inden derlenir: src/'deki yenilik testte beklerken canlı oynamaz
                                               (teknik adı: release freeze). Onaylanınca dosya silinir, canlı güncel src/'den derlenir
Geri dönüşte canli-parca/ SİLİNMEZ: telefonda önbellekte kalan bölünmüş sayfa dosyalarını bulmaya devam eder.
Veritabanına dokunmaz; geri dönüş sonradan eklenen özellikleri de geri almaz: her düzeltme hem src/ hem kaynak.html'e işlenir."""
import io, os, pathlib, re, shutil, subprocess, sys, tarfile, tempfile
KOK = pathlib.Path(__file__).resolve().parent.parent
MOD = KOK / 'tools' / 'canli-mod.txt'
if '--tek' in sys.argv: MOD.write_text('tek\n')
elif '--bolunmus' in sys.argv: MOD.write_text('bolunmus\n')
elif '--moduler' in sys.argv: MOD.write_text('moduler\n')
mod = MOD.read_text().strip()
if mod not in ('tek', 'bolunmus', 'moduler'): sys.exit('HATA: tools/canli-mod.txt tek, bolunmus ya da moduler olmalı')
if mod == 'moduler':
    donuk = KOK / 'tools' / 'canli-donuk.txt'; yer = KOK; ortam = dict(os.environ)
    if donuk.exists():
        sha = donuk.read_text().split()[0]
        if not re.fullmatch(r'[0-9a-f]{40}', sha): sys.exit('HATA: tools/canli-donuk.txt tam commit numarası olmalı')
        if subprocess.run(['git', 'cat-file', '-e', sha + '^{commit}'], cwd=KOK, capture_output=True).returncode: subprocess.run(['git', 'fetch', '-q', '--depth=1', 'origin', sha], cwd=KOK, check=True)
        yer = pathlib.Path(tempfile.mkdtemp()); tar = subprocess.run(['git', 'archive', sha, 'src', 'tools', 'kaynak.html'], cwd=KOK, check=True, capture_output=True).stdout
        tarfile.open(fileobj=io.BytesIO(tar)).extractall(yer, filter='data')
        ortam['NODE_PATH'] = os.pathsep.join([str(KOK / 'tools' / 'node_modules'), ortam.get('NODE_PATH', '')])
        print('canlı donuk: ' + sha[:7] + ' kaynağından derleniyor')
    r = subprocess.run(['node', str(yer / 'tools' / 'derle.js'), '--canli'], capture_output=True, text=True, env=ortam)
    print(r.stdout.strip())
    if r.returncode: sys.exit('HATA: derleme başarısız:\n' + r.stderr)
    if yer != KOK:
        (KOK / 'index.html').write_bytes((yer / 'index.html').read_bytes())
        for f in (yer / 'canli-parca').iterdir(): (KOK / 'canli-parca' / f.name).write_bytes(f.read_bytes())
        shutil.rmtree(yer)
else: (KOK / 'index.html').write_bytes((KOK / 'kaynak.html').read_bytes())
if mod == 'bolunmus':
    r = subprocess.run(['node', str(KOK / 'tools' / 'bol.js'), str(KOK / 'index.html'), 'canli-parca'], capture_output=True, text=True)
    print(r.stdout.strip())
    if r.returncode: sys.exit('HATA: bölme başarısız:\n' + r.stderr)
if '--surum' in sys.argv:
    p = KOK / 'sw.js'; s = p.read_text(encoding='utf-8')
    s, n = re.subn(r"(const CACHE = 'dans-studio-v)(\d+)'", lambda m: f"{m[1]}{int(m[2]) + 1}'", s)
    if n != 1: sys.exit('HATA: sw.js CACHE satırı bulunamadı')
    p.write_text(s, encoding='utf-8'); print(re.search(r"dans-studio-v\d+", s)[0])
print('index.html üretildi, düzen:', mod)
