"""Takvim (Haftalık/Aylık) gün detayı: ders kartları yeni Yoklama kartı tasarımına (yk-kart) alındı:
sınıf adı üstte tek satır + standart ok, altında saat hapı · eğitmen · öğrenci sayısı · durum rozeti, Düzenle düğmesi.
Yalnızca görünüm; tıklama (yoklamaAlBaslat) aynı."""

def uygula(s):
    a = s.index("    html+=`<div class=\"takvim-ders-kart\"")
    b = s.index("  // Bugün veya gelecekse yoklama butonu")
    yeni = """    const durumRozet=(gecmis||tarih===bugun)?`<span class="badge ${yoklamaYapildi?'badge-green':'badge-gray'}">${yoklamaYapildi?`✓ ${gelenler.length} ${L3('katıldı','attended','пришли')}`:t('yoklama_henuz_alinmadi')}</span>`:'';
    html+=`<div class="yk-kart" style="--kc:${renk};" onclick="yoklamaAlBaslat('${si.id}','${tarih}')">
      <div class="yk-ust"><div class="yk-ad tek-satir-sigdir">${si.ad}</div><span class="chev-btn" style="--kart-renk:var(--k)">›</span></div>
      <div class="yk-orta"><span class="yk-saat">${si.saat}</span><span class="yk-say">${egitmen?egitmen.ad+' · ':''}${aktifOgList.length} ${t('lbl_ogrenci_kucuk')}</span>${durumRozet}</div>
      ${yoklamaYapildi?`<div class="yk-alt"><button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();yoklamaAlBaslat('${si.id}','${tarih}',true)">✎ ${t('duzenle')}</button></div>`:''}
    </div>`;
  });

"""
    return s[:a] + yeni + s[b:]
