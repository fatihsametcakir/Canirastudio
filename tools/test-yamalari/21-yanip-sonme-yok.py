# TEST: Ekrandaki "yanıp sönen" (sonsuz) animasyonlar kapatılır: zil, "Dağılımı gör", alt menü "!" rozeti, bekleyen ödeme/eğitmen uyarıları,
# canlı nokta, uyarı rozetleri. Renk ve rozetler olduğu gibi kalır, yalnızca yanıp sönme gider.
# Kalanlar: açılış ekranı, yükleniyor çarkı, senkron sırasındaki nokta, yenilemek için çek göstergesi.
CSS = r'''
/* ===== TEST: yanıp sönme yok ===== */
:root:root :is(.sync-dot:not(.syncing),.gd-red,.hafta-gun-nokta,.nav-item.active .nav-icon-wrap,.gg-card.eg-uyari,.egitmen-pay-kart.eg-kart-uyari,.eg-bekleyen-ad,.eg-bekleyen-tutar,.gider-satir.eg-satir-yan>span:first-child,.gider-satir.eg-satir-yan>span:last-child>span,button.eg-geri-yan,.eg-donem-unlem2,.eg-rozet-nav,.eg-rozet,.og-bilgi-pil,.notif-btn,.notif-btn.notif-yanip,.eksik-alan,.yen-bolum .badge-red,.badge-red,.badge-amber){animation:none!important}
'''
def uygula(s):
    a = '</style>\n<script>'
    assert s.count(a) == 1, 'CSS çapası bulunamadı'
    return s.replace(a, CSS + a)
