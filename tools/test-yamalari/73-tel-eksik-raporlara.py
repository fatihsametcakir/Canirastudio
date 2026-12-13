"""Numarası Eksik Öğrenciler: hamburger → Veri Yönetimi düğmesi kalkar, Raporlar sayfasına kart olarak taşınır
(Pasif Öğrenciler kartının yanına; kart mevcut `openTelEksikModal` penceresini açar, içerik/mantık aynı). Yalnızca yerleşim."""
ESKI_BTN = '''        <button class="btn btn-cyan" style="width:100%;margin-bottom:10px;" onclick="openTelEksikModal()">📵 <span data-i18n="tel_eksik_btn">Numarası Eksik Öğrenciler</span></button>\n'''
ESKI_KART = '''        <div class="gg-card-baslik" data-i18n="devamsiz_tab_pasif">Pasif Öğrenciler</div>
        <div class="gg-card-ikon">💤</div>
      </button>
'''
YENI_KART = ESKI_KART + '''      <button class="gg-card" style="--gg-c:var(--cyan);" onclick="openTelEksikModal()">
        <div class="gg-card-baslik" data-i18n="tel_eksik_btn">Numarası Eksik Öğrenciler</div>
        <div class="gg-card-ikon">📵</div>
      </button>
'''
def uygula(s):
    assert s.count(ESKI_BTN) == 1 and s.count(ESKI_KART) == 1
    return s.replace(ESKI_BTN, '').replace(ESKI_KART, YENI_KART)
