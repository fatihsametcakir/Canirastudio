"""TEST: Raporlar alt başlıklarının yetkileri ayrı (Fatih 21 Aralık 10:26, 'Raporlar sekmesinin alt başlıklarının yetkilerini de ayırsana').
Yalnızca arayüz yetkisi (gizleme), hesap/veri DEĞİŞMEZ. Kullanıcılar → Yetkiler'e 9 yeni satır: Aylık Gelir, Gider Raporu, Sınıf Detayları,
Aylık Gelir Trendi, Öğrenci Tutma Oranı, Haftalık Doluluk, Dans Türüne Göre Gelir, Pasif Öğrenciler, Numarası Eksik Öğrenciler.
Eski kayıtlarda bu anahtarlar yok = görünür, kimse kısıtlanmaz. 'Raporlar' ana yetkisi kapalıysa sekmenin tamamı yine gizli. 'Tüm Şubeler' zaten yalnızca sahibe açık.
Gizleme data-yetki işaretiyle (onclick seçicisi kırılgan; id atamak da pırpır doğurmuştu). Teknik adı: granular permissions (fine-grained access control) / permission hierarchy."""

KARTLAR = [
    ("rp_aylik",   "📊 Raporlar → Aylık Gelir",                  "📊 Reports → Monthly Income",              "📊 Отчёты → Доход за месяц",
     '<button class="gg-card" style="--gg-c:var(--green);" onclick="openAylikGelir()">'),
    ("rp_gider",   "💰 Raporlar → Gider Raporu",                 "💰 Reports → Expense Report",              "💰 Отчёты → Отчёт о расходах",
     '<button class="gg-card" style="--gg-c:var(--accent);" onclick="openGiderRaporu()">'),
    ("rp_sinif",   "🎓 Raporlar → Sınıf Detayları",              "🎓 Reports → Class Details",               "🎓 Отчёты → Детали групп",
     '<button class="gg-card gg-sinif" style="--gg-c:var(--purple);position:relative;" onclick="openSinifDetaylari()">'),
    ("rp_trend",   "📈 Raporlar → Aylık Gelir Trendi",           "📈 Reports → Monthly Income Trend",        "📈 Отчёты → Динамика дохода",
     '<button class="gg-card" style="--gg-c:var(--cyan);" onclick="openAylikGelirTrend()">'),
    ("rp_tutma",   "📉 Raporlar → Öğrenci Tutma Oranı",          "📉 Reports → Student Retention Rate",      "📉 Отчёты → Удержание учеников",
     '<button class="gg-card" style="--gg-c:#3b82f6;" onclick="openTutmaOrani()">'),
    ("rp_doluluk", "📅 Raporlar → Haftalık Doluluk",             "📅 Reports → Weekly Occupancy",            "📅 Отчёты → Недельная загрузка",
     '<button class="gg-card" id="gg-doluluk" style="--gg-c:var(--cyan,#22d3ee);" onclick="openDoluluk()">'),
    ("rp_dans",    "💃 Raporlar → Dans Türüne Göre Gelir",       "💃 Reports → Income by Dance Type",        "💃 Отчёты → Доход по видам танца",
     '<button class="gg-card" id="gg-dans-gelir" style="--gg-c:var(--purple);" onclick="openDansGelir()">'),
    ("rp_pasif",   "💤 Raporlar → Pasif Öğrenciler",             "💤 Reports → Inactive Students",           "💤 Отчёты → Неактивные ученики",
     '<button class="gg-card" style="--gg-c:var(--amber);" onclick="openPasifOgrRapor()">'),
    ("rp_telek",   "📵 Raporlar → Numarası Eksik Öğrenciler",    "📵 Reports → Students Missing a Number",   "📵 Отчёты → Ученики без номера",
     '<button class="gg-card" style="--gg-c:var(--cyan);" onclick="openTelEksikRapor()">'),
]

def _de(s, eski, yeni):
    assert s.count(eski) == 1, (s.count(eski), eski[:70])
    return s.replace(eski, yeni)

def uygula(s):
    # 1) Kartlara işaret
    for k, tr, en, ru, btn in KARTLAR:
        s = _de(s, btn, btn.replace('<button class="gg-card', '<button data-yetki="%s" class="gg-card' % k, 1))
    # 2) Yetki listesi: ana 'Raporlar' satırının hemen altına
    satirlar = "".join("{k:'%s',ad:'%s'}," % (k, tr) for k, tr, *_ in KARTLAR)
    ana = "Stüdyolar)'},"
    assert s.count(ana) == 1
    s = _de(s, ana, ana + satirlar)
    # 3) Gizleme (CSS özgüllüğü: kart grid !important olduğundan ts-gizli kuralı gibi yükseltilir)
    s = _de(s, ":root:root:root:root #pg-gelirgider .gg-card.ts-gizli{display:none!important}",
               ":root:root:root:root #pg-gelirgider .gg-card.ts-gizli,:root:root:root:root #pg-gelirgider .gg-card.yetki-gizli{display:none!important}")
    s = _de(s, "  const gg=gizli.has('gelirgider');\n",
               "  const gg=gizli.has('gelirgider');\n"
               "  document.querySelectorAll('#pg-gelirgider .gg-card[data-yetki]').forEach(e=>e.classList.toggle('yetki-gizli',gizli.has(e.getAttribute('data-yetki'))));\n")
    # 4) Gizli alt sayfadaysa Raporlar listesine dön
    s = _de(s, "goTo('anasayfa',document.querySelector('.nav-item'));}\n}\nasync function yetkiYukle",
               "goTo('anasayfa',document.querySelector('.nav-item'));}\n"
               "  else if(!gg){const _rp={'aylik-gelir':'rp_aylik','gider-rapor':'rp_gider','sinif-detaylari':'rp_sinif','gelir-trend':'rp_trend','tutma-orani':'rp_tutma','doluluk':'rp_doluluk','dans-gelir':'rp_dans','pasif-ogr':'rp_pasif','tel-eksik':'rp_telek'};\n"
               "    if(_rp[PAGE]&&gizli.has(_rp[PAGE])){goTo('gelirgider',document.querySelector('.nav-item.c-gg'));}}\n}\nasync function yetkiYukle")
    # 5) Çeviriler
    eski = "[`💰 Raporlar ve Yönetim bölümü (rapor sekmesi,"
    yeni = "".join("[`%s`,`%s`,`%s`],\n" % (tr, en, ru) for k, tr, en, ru, _ in KARTLAR) + eski
    s = _de(s, eski, yeni)
    return s
