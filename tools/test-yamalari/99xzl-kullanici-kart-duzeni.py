"""Hamburger → Yönetim → Kullanıcılar kartı düzeni (Fatih 21 Aralık 00:03, ekran görüntüsüyle: 'Burası çok kötü görünüyor, butonları düzgünce ve kullanıcı dostu ayarla'; yalnızca görünüm, işlev/veri/hesap DEĞİŞMEZ).
ESKİ: 4 düğme (✎ Ad, Yetkiler, Şifre e-postası, Kaldır) farklı boyda, serbest akışla alt alta dağılıyordu; Ad düğmesi sağ üstte büyük duruyordu.
YENİ: üstte ad + e-posta (solda), sağda 28px yuvarlak ✏️ (Öğrenci Detayı ile aynı); altında tam genişlik 'Yetkiler' (ana işlem); onun altında eşit iki sütun 'Şifre e-postası' + 'Kaldır'. Hepsi aynı yükseklikte (36px), tek satır (sığmazsa yazı küçülür). Dikey boşluk 4px.
EK (Fatih 21 Aralık 00:04: 'bu güvenlik butonu hamburger menüde açılmasın, ekran olarak açılsın'): hamburger → Güvenlik satırı artık akordeon açmaz, tam ekran sayfa açar (`pg-guvenlik`, `guvenlikSayfaAc`, başlık 'Güvenlik', geri tuşu hamburger menüye döner). İçerik (Şifrem, Adım, Kullanıcılar) üç ayrı kartta; işlev aynı.
(teknik adı: action hierarchy / primary-secondary-destructive button grouping, grid layout)"""

def _de(s, eski, yeni):
    assert s.count(eski) == 1, (s.count(eski), eski[:60])
    return s.replace(eski, yeni)

ESKI = """      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        <div style="flex:1;min-width:140px;"><div style="font-size:13px;font-weight:600;">${waHtmlEsc(k.ad||'—')}</div><div style="font-size:11px;color:var(--text3);overflow:hidden;text-overflow:ellipsis;">${waHtmlEsc(k.email||'')}</div></div>
        <button class="btn btn-ghost btn-sm" onclick="kullaniciAdDuzenle('${k.id}')">✎ Ad</button>
        <button class="btn btn-purple btn-sm" onclick="yetkiPanelAc('${k.id}')">Yetkiler</button>
        <button class="btn btn-ghost btn-sm" onclick="kullaniciSifreSifirla('${k.id}')">Şifre e-postası</button>
        <button class="btn btn-danger btn-sm" onclick="kullaniciKaldir('${k.id}')">Kaldır</button>
      </div>
"""
YENI = """      <div style="display:flex;align-items:center;gap:8px;">
        <div style="flex:1;min-width:0;"><div class="tek-satir-sigdir" style="font-size:14px;font-weight:600;line-height:1.3;">${waHtmlEsc(k.ad||'—')}</div><div class="tek-satir-sigdir" style="font-size:11px;color:var(--text3);line-height:1.3;">${waHtmlEsc(k.email||'')}</div></div>
        <button class="btn btn-ghost btn-sm" title="${t('btn_duzenle_kisa')}" style="flex:none;width:28px;height:28px;min-height:0;padding:0;border-radius:50%;font-size:13px;line-height:1;" onclick="kullaniciAdDuzenle('${k.id}')">✏️</button>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:8px;">
        <button class="btn btn-purple btn-sm" style="grid-column:1/-1;width:100%;min-height:0;height:36px;padding:0 8px;font-size:13px;" onclick="yetkiPanelAc('${k.id}')">Yetkiler</button>
        <button class="btn btn-ghost btn-sm" style="width:100%;min-height:0;height:36px;padding:0 6px;font-size:12px;white-space:nowrap;overflow:hidden;" onclick="kullaniciSifreSifirla('${k.id}')"><span class="tek-satir-sigdir">Şifre e-postası</span></button>
        <button class="btn btn-danger btn-sm" style="width:100%;min-height:0;height:36px;padding:0 6px;font-size:12px;white-space:nowrap;overflow:hidden;" onclick="kullaniciKaldir('${k.id}')"><span class="tek-satir-sigdir">Kaldır</span></button>
      </div>
"""

def uygula(s):
    s = _de(s, ESKI, YENI)
    s = _de(s, """<div class="acc-head" onclick="accToggle('acc-guvenlik')">""", """<div class="acc-head" onclick="yonetimSayfaAc(guvenlikSayfaAc)">""")
    bas = '      <div class="acc-body" id="acc-guvenlik">\n'
    assert s.count(bas) == 1
    i = s.index(bas)
    j = s.index('\n    <!-- Ödeme Bilgileri -->', i)
    bolge = s[i + len(bas):j]
    son = '      </div>\n    </div>'
    assert bolge.rstrip().endswith(son)
    ic = bolge.rstrip()[:-len(son)]
    ayrac = '        <div style="height:1px;background:var(--border2);margin:14px 0;"></div>\n'
    parcalar = ic.split(ayrac)
    assert len(parcalar) == 3, len(parcalar)
    kartlar = ''.join('  <div class="card" style="padding:14px;">\n' + x.rstrip('\n') + '\n  </div>\n' for x in parcalar)
    s = s[:i] + '      <div class="acc-body" id="acc-guvenlik"></div>\n    </div>\n' + s[j:]
    sayfa = '<div class="page" id="pg-guvenlik">\n' + kartlar + '</div>\n\n'
    s = _de(s, '<div class="page" id="pg-subeler">', sayfa + '<div class="page" id="pg-subeler">')
    assert '#acc-guvenlik' in s
    s = s.replace('#acc-guvenlik', '#pg-guvenlik')
    s = _de(s, "const RAPOR_SAYFA_ID_LISTESI=['doluluk',", "const RAPOR_SAYFA_ID_LISTESI=['guvenlik','doluluk',")
    s = _de(s, "function kullaniciEkleAc(ac){", "function guvenlikSayfaAc(){openRaporSayfa('guvenlik','acc_guvenlik',function(){try{benimAdimiDoldur();}catch(e){}try{kullaniciListele();}catch(e){}});}\nfunction kullaniciEkleAc(ac){")
    return s
