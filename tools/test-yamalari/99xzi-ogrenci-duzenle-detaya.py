"""Öğrenciler listesinde '⋯' kalktı, 'Düzenle' düğmesi Öğrenci Detayı pop-up'ına taşındı (Fatih 20 Aralık 23:06: 'düzenleme butonunu öğrenci kartının
içine al, öğrencinin adına tıklayınca açılan pop-up'ta gelsin; 3 noktayı kaldıralım, gereksiz'; YALNIZCA TEST; yalnızca yerleşim, hesap/hak/veri DEĞİŞMEZ;
teknik adı: progressive disclosure / declutter (action relocation to detail view)). Liste satırında yalnız Dondur/Çöz ve Aktif/Pasif kalır (satır adına
dokunmak zaten detayı açar, ⋯ yinelenen girişti). Detay üst kartında '📜 Geçmiş'in yanına '✏️ Düzenle' (kapanış + öğrenci formu). Yeni metin yok
(mevcut btn_duzenle_kisa, TR/EN/RU)."""

def _de(s, eski, yeni):
    assert s.count(eski) == 1, (s.count(eski), eski[:70])
    return s.replace(eski, yeni)

def uygula(s):
    # 1) liste satırı: ⋯ ve ✏️ kalkar
    a = s.index("""        <button class="btn btn-ghost btn-sm" style="padding:4px 8px;font-size:15px;line-height:1;font-weight:700;" title="${t('btn_detay')}\"""")
    b = s.index("        ${dondurDugme}", a)
    s = s[:a] + s[b:]
    # 2) detay üst kart: Geçmiş + Düzenle yan yana
    s = _de(s, """        <button class="btn btn-ghost btn-sm" style="flex-shrink:0;" onclick="openOgrenciGecmisi('${og.id}')">📜 ${t('gecmis')}</button>""",
"""        <div style="display:flex;gap:var(--bosluk,4px);flex-shrink:0;">
          <button class="btn btn-ghost btn-sm" style="flex-shrink:0;padding-left:8px;padding-right:8px;" onclick="closeModal('m-og-detay');openOgrenciModal('${og.id}')">✏️ ${t('btn_duzenle_kisa')}</button>
          <button class="btn btn-ghost btn-sm" style="flex-shrink:0;padding-left:8px;padding-right:8px;" onclick="openOgrenciGecmisi('${og.id}')">📜 ${t('gecmis')}</button>
        </div>""")
    return s
