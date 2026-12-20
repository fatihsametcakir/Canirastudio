"""Öğrenci Detayı üst kart yerleşimi (Fatih 20 Aralık 23:45, ekran görüntüsüyle: 'öğrenci adı tek satırda olmalı, kayıt tarihi hapın içine sığmamış,
gerekirse Düzenle/Geçmiş küçült'; YALNIZCA TEST; yalnızca yerleşim, hesap/veri DEĞİŞMEZ; 99xzi'den sonra;
teknik adı: responsive layout / fit-to-width (text auto-shrink) / pill row): canlıdaki düzen (Fatih 23:47: 'canlıdaki görüntü gayet güzel'): ad tek satır + yanında yuvarlak ✏️ düğmesi, altında hap sütunu, sağda Geçmiş.
Yeni metin yok."""

def _de(s, eski, yeni):
    assert s.count(eski) == 1, (s.count(eski), eski[:70])
    return s.replace(eski, yeni)

def uygula(s):
    a = s.index("""      <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
        <div style="flex:1;min-width:0;">
          <div style="font-size:15px;font-weight:600;">${og.ad} ${og.soyad||''}</div>""")
    b = s.index("""      ${og.not?`<div style="font-size:13px;color:var(--amber)""", a)
    yeni = """      <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
        <div style="flex:1;min-width:0;">
          <div style="display:flex;align-items:center;gap:6px;min-width:0;">
            <div class="tek-satir-sigdir" style="flex:0 1 auto;min-width:0;font-size:15px;font-weight:600;line-height:1.3;">${og.ad} ${og.soyad||''}</div>
            <button class="btn btn-ghost btn-sm" title="${t('btn_duzenle_kisa')}" style="flex:none;width:28px;height:28px;min-height:0;padding:0;border-radius:50%;font-size:13px;line-height:1;" onclick="closeModal('m-og-detay');openOgrenciModal('${og.id}')">✏️</button>
          </div>
          <div class="bil-sutun" style="font-size:12px;"><span class="bil-hap">${og.tel||t('telefon_yok')}</span>
          ${og._ct?`<span class="bil-hap">${L3('Kayıt tarihi','Registered','Дата регистрации')}: ${new Date(og._ct).toLocaleDateString(LC(),{day:'numeric',month:'long',year:'numeric'})}</span>`:''}
          ${_durumSatirlari}</div>
        </div>
        <button class="btn btn-ghost btn-sm" style="flex-shrink:0;" onclick="openOgrenciGecmisi('${og.id}')">📜 ${t('gecmis')}</button>
      </div>
"""
    s = s[:a] + yeni + s[b:]
    # çizimden sonra ad satırı sığdırılır (modal içeriği yeniden çizilince)
    s = _de(s, """  el.innerHTML=html;

  // QR sekmesi açıksa canvas oluştur""", """  el.innerHTML=html;
  try{odemeSatirSigdir();}catch(e){}

  // QR sekmesi açıksa canvas oluştur""")
    return s
