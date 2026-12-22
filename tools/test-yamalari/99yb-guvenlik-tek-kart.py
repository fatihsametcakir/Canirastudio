"""Güvenlik: 'Şifrem' ayrı kart değil; şifre sıfırlama 'Adım' kartının altında (Fatih 22 Aralık 12:58). Yalnızca yerleşim."""
import re
def uygula(s):
    i = s.index('<div class="page" id="pg-guvenlik">')
    a = s.index('  <div class="card"', i); b = s.index('  <div class="card"', a + 5); c = s.index('  <div class="card"', b + 5)
    sifre, ad = s[a:b], s[b:c]
    assert '🔑 Şifrem' in sifre and 'ben-ad-not' in ad
    acik = re.search(r'line-height:1\.5;">([^<]*)</div>', sifre).group(1)
    alt = ('        <div style="border-top:1px solid var(--border2);margin-top:10px;padding-top:12px;">\n'
           '          <button class="btn btn-accent" style="width:100%;" onclick="kendiSifremiSifirla()">Şifremi sıfırla (e-posta gönder)</button>\n'
           '          <div style="font-size:12px;color:var(--text3);margin-top:8px;line-height:1.5;">' + acik + '</div>\n        </div>\n')
    k = ad.rindex('  </div>')
    return s[:a] + ad[:k] + alt + ad[k:] + s[c:]
