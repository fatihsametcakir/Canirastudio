"""TEST ORTAMI: Jack & Jill, test.html'den açılınca test veritabanına (caniratest) bağlanır (`yarisma.html?proje=test`).
Canlı index.html'de yarisma.html'in varsayılanı kullanılır. Teknik adı: environment separation (test/prod)."""

def _de(s, eski, yeni):
    assert s.count(eski) == 1, (s.count(eski), eski[:60])
    return s.replace(eski, yeni)

def uygula(s):
    return _de(s, "window.open('./yarisma.html','_blank');", "window.open('./yarisma.html?proje=test','_blank');")
