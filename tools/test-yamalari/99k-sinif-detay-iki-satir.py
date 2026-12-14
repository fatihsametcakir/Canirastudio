"""Sınıf detayı öğrenci kartı 2 satır (Fatih 14 Aralık; yalnızca görünüm; teknik adı: inline overflow menu / compact card):
⋯ düğmesi ayrı sütundan çıkıp sağ üstte P/T ve kalan ders rozetinin yanına küçük yuvarlak düğme olarak taşındı (kartın tamamı zaten
basınca açılıyor); bilgi hapları kartın tam genişliğinde: 'Bitiş: 6 Ocak' + 'Ders Detayı: 2 Paket + 1 Manuel' (sığmazsa alt satıra
geçer). Tek ders kaydında eski paket bitiş tarihi (ör. '24 Nisan') yerine 'Son Ödeme: 12 Aralık' (bu sınıftaki son ödeme; yoksa hap
yok). 99i/99j'den sonra uygulanır. TR/EN/RU."""
A = '<span class="badge ${bc}" style="font-size:${hicOdemeYok?\'10\':\'11\'}px;">${badgeText}</span></span></div>\n        <div class="bil-satir" style="font-size:11px;">${donduruldu?\'<span class="bil-hap">\'+t(\'donduruldu\')+\'</span>\':\'<span class="bil-hap">\'+(hicOdemeYok?t(\'henuz_odeme_yok\'):k.tip===\'paket\'?bitisKisa(gb):formatDate(gb))+\'</span>\'}</div>\n        ${manuelKisa(h)&&k.tip===\'paket\'?\'<div class="bil-satir" style="font-size:10.5px;"><span class="bil-hap">\'+L3(\'Ders Detayı\',\'Lesson Breakdown\',\'Состав уроков\')+\': \'+manuelKisa(h)+\'</span></div>\':\'\'}\n      </div>\n      <div style="display:flex;align-items:center;flex-shrink:0;">\n        <button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();openKayitIslem(\'${si.id}\',\'${k.id}\')">⋯</button>\n      </div>'
B = '<span class="badge ${bc}" style="font-size:${hicOdemeYok?\'10\':\'11\'}px;">${badgeText}</span><button class="cs-menu" aria-label="${L3(\'İşlemler\',\'Actions\',\'Действия\')}" onclick="event.stopPropagation();openKayitIslem(\'${si.id}\',\'${k.id}\')">⋯</button></span></div>\n        <div class="bil-satir bil-sar" style="font-size:11px;">${donduruldu?\'<span class="bil-hap">\'+t(\'donduruldu\')+\'</span>\':hicOdemeYok?\'<span class="bil-hap">\'+t(\'henuz_odeme_yok\')+\'</span>\':k.tip===\'paket\'?\'<span class="bil-hap">\'+bitisKisa(gb)+\'</span>\':(()=>{const _so=S.odemeler.filter(o=>o.ogrenciId===og.id&&o.sinifId===siId&&o.tarih).map(o=>o.tarih).sort().pop();return _so?\'<span class="bil-hap">\'+L3(\'Son Ödeme\',\'Last Payment\',\'Последняя оплата\')+\': \'+new Date(_so+\'T00:00:00\').toLocaleDateString(LC(),{day:\'numeric\',month:\'long\'})+\'</span>\':\'\';})()}${manuelKisa(h)&&k.tip===\'paket\'?\'<span class="bil-hap">\'+L3(\'Ders Detayı\',\'Lesson Breakdown\',\'Состав уроков\')+\': \'+manuelKisa(h)+\'</span>\':\'\'}</div>\n      </div>'
CSS = """<style id="cs-menu-css">
.cs-item .cs-menu{flex:none;width:28px;height:28px;margin-left:2px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;padding:0;font-size:15px;line-height:1;color:var(--text2);background:color-mix(in srgb,var(--text) 6%,transparent);border:1px solid color-mix(in srgb,var(--text) 22%,transparent);cursor:pointer}
.cs-item .cs-menu:active{transform:scale(.92)}
</style>
"""
def uygula(s):
    assert s.count(A)==1,s.count(A)
    s=s.replace(A,B)
    return s.replace('</head>',CSS+'</head>',1)
