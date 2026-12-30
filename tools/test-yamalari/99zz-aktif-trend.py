"""Aktif Öğrenci Trendi (Fatih 31 Aralık 00:54, onay bekliyor). Kod src/test/aktif-trend.js'tedir; karşılaştırma sayfasına oradan konur.
Onaylanınca: modül src/ana-sayfa/ altına taşınır, bu yamanın ürettiği betik kaynak.html'e yazılır, yama silinir."""
import pathlib, re
def uygula(s):
    m = (pathlib.Path(__file__).resolve().parents[2] / 'src/test/aktif-trend.js').read_text(encoding='utf-8')
    m = re.sub(r"^import .*\n", '', m, flags=re.M).replace('export function baslat()', 'function baslat()')
    adlar = re.findall(r'^export function (\w+)', m, flags=re.M)
    m = m.replace('export function', 'function')
    js = ("<script id=\"aktif-trend\">\n(function(){\nconst sarmala=(ad,yap)=>{window[ad]=yap(window[ad]);};\n" + m
          + ''.join(f'window.{a}={a};\n' for a in adlar) + "baslat();\n})();\n</script>\n")
    i = s.rindex('</body>')
    return s[:i] + js + s[i:]
