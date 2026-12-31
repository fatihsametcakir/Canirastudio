"""Alt menü geçişi grafik işlemcisinde (Fatih 31 Aralık 11:57, onay bekliyor). Kod src/test/alt-menu-gpu.js'tedir; karşılaştırma sayfasına oradan konur.
Onaylanınca: dosya src/ekran/alt-menu.js'in yerine geçer, kaynak.html'deki menü betiği bununla değişir, giris-test.js satırı ve bu yama silinir."""
import pathlib
def uygula(s):
    m = (pathlib.Path(__file__).resolve().parents[2] / 'src/test/alt-menu-gpu.js').read_text(encoding='utf-8')
    m = m.replace('export function baslat()', 'function baslat()')
    i = s.index('function navKur(nav){'); a = s.rindex('<script', 0, i); a = s.index('>', a) + 1; b = s.index('</script>', i)
    return s[:a] + '\n(function(){\n' + m + 'baslat();\n})();\n' + s[b:]
