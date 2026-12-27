#!/usr/bin/env python3
"""Canlı sayfayı (index.html) tek dosyalık kaynaktan (kaynak.html) üretir.
  python3 -B tools/canli-uret.py               kayıtlı düzene göre üretir (tools/canli-mod.txt)
  python3 -B tools/canli-uret.py --tek         GERİ DÖNÜŞ (rollback): canlı yeniden TEK DOSYA (index.html = kaynak.html, birebir)
  python3 -B tools/canli-uret.py --bolunmus    canlı yeniden bölünmüş (canli-parca/)
  --surum                                      sw.js CACHE sürümünü bir artırır
Geri dönüşte canli-parca/ SİLİNMEZ: telefonda önbellekte kalan bölünmüş sayfa dosyalarını bulmaya devam eder.
Veritabanına dokunmaz; geri dönüş sonradan eklenen özellikleri de geri almaz (kaynak aynı)."""
import pathlib, re, subprocess, sys
KOK = pathlib.Path(__file__).resolve().parent.parent
MOD = KOK / 'tools' / 'canli-mod.txt'
if '--tek' in sys.argv: MOD.write_text('tek\n')
elif '--bolunmus' in sys.argv: MOD.write_text('bolunmus\n')
mod = MOD.read_text().strip()
if mod not in ('tek', 'bolunmus'): sys.exit('HATA: tools/canli-mod.txt tek ya da bolunmus olmalı')
(KOK / 'index.html').write_bytes((KOK / 'kaynak.html').read_bytes())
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
