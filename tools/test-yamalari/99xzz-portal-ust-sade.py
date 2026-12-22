"""Öğrenci portalı ana ekranı sadeleşti (Fatih 22 Aralık 01:57): ad/cinsiyet/durum kartı ve İletişim kartı kalktı, 'Merhaba, Ad'ın altında
sınıf adı yerine telefon (yoksa satır boş), kartlar arası 4px. Teknik adı: redundant information removal / information hierarchy."""

def _de(s, eski, yeni):
    assert s.count(eski) == 1, (s.count(eski), eski[:60])
    return s.replace(eski, yeni)

def uygula(s):
    s = _de(s, "textContent=ogId?siniflar.map(s=>s.ad).join(' · '):t('portal_demo');", "textContent=ogId?(og.tel||''):t('portal_demo');")
    s = _de(s, "document.getElementById('portal-siniflar').textContent=siniflar.length?siniflar.map(s=>s.ad).join(' · '):t('portal_henuz_sinif_yok');",
            "document.getElementById('portal-siniflar').textContent=og.tel||'';")
    a = s.index("function renderPortalBilgiler(el,og){")
    b = s.index("async function renderPortalOdemeler(", a)
    f = s[a:b]
    i = f.index('    <div class="portal-card" style="background:linear-gradient(135deg,#a78bfa18')
    j = f.index("`;\n\n  // Kayıtlı sınıflar", i)  # İletişim kartı da kalkar (telefon üstte yazıyor; Fatih 22 Aralık 09:11)
    f = f[:i].rstrip('\n') + f[j:]
    f = _de(f, """  const cinsiyet=og.cinsiyet==='e'?t('erkek'):og.cinsiyet==='k'?t('kadin'):'—';
  const durum=(og.durum||'aktif')==='aktif'?t('filter_aktif'):t('filter_pasif');
""", "")
    f = f.replace('class="portal-card" style="margin-bottom:12px;', 'class="portal-card" style="margin-bottom:var(--bosluk,4px);')
    return s[:a] + f + s[b:]
