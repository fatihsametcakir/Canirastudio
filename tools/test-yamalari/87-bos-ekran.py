"""Boş ekranlar (Fatih 14 Aralık; teknik adı: empty state design): 'Öğrenci yok', 'Sonuç bulunamadı', 'Henüz ödeme yok' gibi
38 boş ekranın simgesi soluk tek karakter yerine altın halkalı yuvarlak madalyon içinde (64px; küçük satır içi olanlar 44px),
metin ortalı, okunur renkte ve dar sütunda. Tek CSS standardı (`.empty`), koyu+açık tema. Yalnızca görünüm."""
CSS = """<style id="bos-ekran-css">
:root:root .empty{display:flex;flex-direction:column;align-items:center;gap:12px}
:root:root .empty-icon{width:64px;height:64px;border-radius:50%;display:flex;align-items:center;justify-content:center;margin:0!important;opacity:1!important;font-size:26px!important;line-height:1;color:#d9ac52;
 background:radial-gradient(circle at 50% 30%,rgba(217,172,82,.16),rgba(217,172,82,.04) 70%);border:1px solid rgba(217,172,82,.42);
 box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 0 0 6px rgba(217,172,82,.05)}
:root:root .empty-icon[style*="font-size"]{width:44px;height:44px;font-size:19px!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 0 0 4px rgba(217,172,82,.05)}
:root:root .empty-text{max-width:260px;font-size:13.5px;line-height:1.5;color:var(--text2)}
:root[data-acik="1"] .empty-icon{color:#9a6f1c;background:radial-gradient(circle at 50% 30%,rgba(154,111,28,.14),rgba(154,111,28,.03) 70%);border-color:rgba(154,111,28,.45);box-shadow:inset 0 1px 0 rgba(255,255,255,.9),0 0 0 6px rgba(154,111,28,.05)}
</style>
"""
def uygula(s):
    return s.replace('</head>', CSS + '</head>', 1)
