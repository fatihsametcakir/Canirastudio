#!/usr/bin/env python3
"""kaynak.html'den TEST ortamı sayfasını (test.html) üretir.
Kullanım:  python3 tools/test-uret.py [kaynak.html] [--tek]   (varsayılan: kaynak.html; --tek = bölme yok)

Test sayfası canlı veritabanına ASLA dokunmaz:
  - Firestore projesi  : caniratest (canlı: canirinastudio)
  - Sunucu fonksiyonu  : kapalı (portal/eğitmen girişleri test'te çalışmaz)
  - Tarayıcı depolaması: tüm anahtarlar 'test_' önekiyle ayrılır (aynı adreste canlı oturumu bozmasın)
  - Service worker     : kaydedilmez
  - Köşede kırmızı TEST rozeti, sekme başlığında [TEST]
"""
import re, sys, pathlib
KOK = pathlib.Path(__file__).resolve().parent.parent
_arg = [a for a in sys.argv[1:] if not a.startswith('--')]
TEK = '--tek' in sys.argv   # --tek: bölme aşamasını atla (karşılaştırma için tek dosyalık test.html)
kaynak = pathlib.Path(_arg[0]) if _arg else KOK / 'kaynak.html'
s = kaynak.read_text(encoding='utf-8')

def degistir(eski, yeni, adet=1):
    global s
    if s.count(eski) != adet:
        sys.exit(f'HATA: beklenen {adet} eşleşme, bulunan {s.count(eski)}: {eski[:60]}')
    s = s.replace(eski, yeni)

degistir("const FS_PROJECT='canirinastudio';", "const FS_PROJECT='caniratest';")
degistir("const FS_KEY='AIzaSyCzk-_5P70Xd6wBgOVZwkfQO8zn6_Vk2gY';", "const FS_KEY='AIzaSyBRiPIkZfgrZ7OiKNrZ8y3QrMHi763I7B8';")
degistir("const PORTAL_API='https://europe-west1-canirinastudio.cloudfunctions.net/portal';", "const PORTAL_API='https://test-ortami-sunucu-fonksiyonu-yok.invalid/portal';")
degistir("navigator.serviceWorker.register('./sw.js').catch(()=>{});", "/* test ortamı: service worker kaydedilmez */")

# Depolama ayrımı: ilk çalışan script olmalı
SHIM = """<script>
/* TEST ORTAMI: localStorage/sessionStorage anahtarları 'test_' önekiyle ayrılır (canlı uygulamanın oturumuna dokunmaz) */
(function(){var P='test_';
['localStorage','sessionStorage'].forEach(function(n){try{var S=window[n];if(!S)return;
var g=S.getItem.bind(S),s=S.setItem.bind(S),r=S.removeItem.bind(S);
Object.defineProperty(S,'getItem',{value:function(k){return g(P+k);}});
Object.defineProperty(S,'setItem',{value:function(k,v){return s(P+k,v);}});
Object.defineProperty(S,'removeItem',{value:function(k){return r(P+k);}});
}catch(e){}});})();
</script>
"""
ROZET = """<style>#test-rozet{position:fixed;top:0;left:50%;transform:translateX(-50%);z-index:2147483000;background:#e00000;color:#fff;font:700 10px/1 system-ui,sans-serif;letter-spacing:.12em;padding:3px 10px 4px;border-radius:0 0 8px 8px;pointer-events:none;box-shadow:0 2px 6px rgba(0,0,0,.4);}</style>
<div id="test-rozet">TEST ORTAMI</div>
"""
m = re.search(r'<head[^>]*>', s)
if not m: sys.exit('HATA: <head> bulunamadı')
s = s[:m.end()] + '\n' + SHIM + s[m.end():]
s = s.replace('<title>', '<title>[TEST] ', 1)  # ilk <title> head içindeki
m = re.search(r'<body[^>]*>', s)
if not m: sys.exit('HATA: <body> bulunamadı')
s = s[:m.end()] + '\n' + ROZET + s[m.end():]

# TEST'e özel yamalar (canlıya henüz alınmamış değişiklikler): tools/test-yamalari/*.py -> uygula(s)
import importlib.util
for yp in sorted((KOK / 'tools' / 'test-yamalari').glob('*.py')):
    spec = importlib.util.spec_from_file_location(yp.stem.replace('-', '_'), yp)
    mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
    s = mod.uygula(s)
    print('yama uygulandı:', yp.name)

kalan = [x for x in re.findall(r'.{0,50}canirinastudio.{0,30}', s)]
if kalan:
    sys.exit('HATA: canlı proje adı hâlâ geçiyor:\n' + '\n'.join(kalan))
(KOK / 'test.html').write_text(s, encoding='utf-8')
print('test.html üretildi:', len(s), 'bayt, kaynak:', kaynak)

# Mekanik bölme (yalnızca test): satır içi script/stil blokları test-parca/ klasörüne çıkarılır (tools/bol.js)
if not TEK:
    import subprocess
    r = subprocess.run(['node', str(KOK / 'tools' / 'bol.js'), str(KOK / 'test.html')], capture_output=True, text=True)
    print(r.stdout.strip())
    if r.returncode != 0:
        sys.exit('HATA: bölme başarısız:\n' + r.stderr)
else:
    import shutil; shutil.rmtree(KOK / 'test-parca', ignore_errors=True)
