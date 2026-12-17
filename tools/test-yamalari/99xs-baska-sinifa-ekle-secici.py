"""Öğrenci Detayı → 'Başka Sınıfa Ekle' listesi, 'Taşınacak Sınıf' gibi seçici + düğme olur
(Fatih 17 Aralık 22:58; yalnızca görünüm, ekleme/ödeme/hak akışı aynı `ogDetaySinifEkle`;
teknik adı: dropdown selector + primary action / consistent pattern)."""
ESKI = r"""      html+=diger.map(si=>`<div style="display:flex;align-items:center;gap:10px;padding:10px 12px;background:var(--surface);border-radius:var(--radius-sm);margin-bottom:6px;border:1px solid var(--border2);">
        <div style="flex:1;min-width:0;">
          <div style="font-size:14px;font-weight:600;">${si.ad}</div>
          <div style="font-size:12px;color:var(--text3);">${si.gun} · ${si.saat}</div>
        </div>
        <button onclick="ogDetaySinifEkle('${si.id}')" class="btn btn-accent btn-sm" style="flex-shrink:0;"${(og.durum||'aktif')==='aktif'?'':' disabled title="Önce öğrenciyi aktif edin"'}>${t('btn_ekle')}</button>
      </div>`).join('');"""
YENI = r"""      {const _ogA=(og.durum||'aktif')==='aktif';
      html+=`<div class="og-sinif-kart" style="padding:10px 12px;background:var(--surface2);border-radius:var(--radius-sm);margin-bottom:6px;border:1px solid var(--border2);"><div class="field" style="margin:0 0 6px;"><label>${L3('Eklenecek Sınıf','Class to Add','Класс для добавления')}</label><select id="oge-sel" onchange="document.getElementById('oge-btn').disabled=!this.value"${_ogA?'':' disabled'}><option value="" selected>${L3('Sınıf seçin…','Select a class…','Выберите класс…')}</option>${buSubeSecenekHtml(diger)}</select></div><button class="btn btn-green" id="oge-btn" disabled style="width:100%;" onclick="ogDetaySinifEkleSec()">${L3('Bu Sınıfa Ekle →','Add to This Class →','Добавить в этот класс →')}</button></div>`;}"""
JS = r"""
<script>
/* Başka sınıfa ekle: seçiciden */
function ogDetaySinifEkleSec(){
  var v=(document.getElementById('oge-sel')||{}).value;
  if(!v){showToast(L3('Önce eklenecek sınıfı seçin','Select a class first','Сначала выберите класс'),'error');return;}
  ogDetaySinifEkle(v);
}
</script>
"""
def uygula(s):
    assert s.count(ESKI)==1
    s=s.replace(ESKI,YENI)
    i=s.rindex('</body>')
    return s[:i]+JS+s[i:]
