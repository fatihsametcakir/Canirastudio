#!/usr/bin/env python3
"""yarisma.html'den TEST kopyasını (yarisma-test.html) üretir: tools/yarisma-yamalari/*.py (uygula(s)) uygulanır.
NOT: Jack & Jill kendi Firebase projesini (bachata-jj) kullanır; ayrı test projesi yoktur. Test kopyası aynı veriyi OKUR;
tasarım kontrolü için kullanılır, canlı yarışmada kayıt/puan girmeyin. Depolama anahtarları 'test_' önekiyle ayrılır.
Canlıya alma: yamalar yarisma.html'e uygulanır, yama dosyaları silinir."""
import re, sys, pathlib, importlib.util
KOK = pathlib.Path(__file__).resolve().parent.parent
s = (KOK / 'yarisma.html').read_text(encoding='utf-8')
SHIM = """<script>/* TEST: depolama anahtarları ayrı */(function(){var P='test_';function K(k){return /^jj_/.test(k)?P+k:k;}['localStorage','sessionStorage'].forEach(function(n){try{var S=window[n];if(!S)return;var g=S.getItem.bind(S),s=S.setItem.bind(S),r=S.removeItem.bind(S);Object.defineProperty(S,'getItem',{value:function(k){return g(K(k));}});Object.defineProperty(S,'setItem',{value:function(k,v){return s(K(k),v);}});Object.defineProperty(S,'removeItem',{value:function(k){return r(K(k));}});}catch(e){}});})();</script>
"""
ROZET = """<style>#test-rozet{position:fixed;top:0;left:50%;transform:translateX(-50%);z-index:2147483000;background:#e00000;color:#fff;font:700 10px/1 system-ui,sans-serif;letter-spacing:.12em;padding:3px 10px 4px;border-radius:0 0 8px 8px;pointer-events:none;box-shadow:0 2px 6px rgba(0,0,0,.4);}</style>
<div id="test-rozet">TEST ORTAMI</div>
"""
m = re.search(r'<head[^>]*>', s); s = s[:m.end()] + '\n' + SHIM + s[m.end():]
s = s.replace('<title>', '<title>[TEST] ', 1)
m = re.search(r'<body[^>]*>', s); s = s[:m.end()] + '\n' + ROZET + s[m.end():]
for yp in sorted((KOK / 'tools' / 'yarisma-yamalari').glob('*.py')):
    spec = importlib.util.spec_from_file_location(yp.stem.replace('-', '_'), yp)
    mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
    s = mod.uygula(s); print('yama uygulandı:', yp.name)
(KOK / 'yarisma-test.html').write_text(s, encoding='utf-8')
print('yarisma-test.html üretildi:', len(s), 'bayt')
