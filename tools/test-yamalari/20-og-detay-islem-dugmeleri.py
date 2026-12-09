"""YALNIZCA TEST (Fatih onaylayınca index.html'e taşınır, bu dosya silinir): Öğrenci Detayı üst kartının altına işlem düğmeleri:
aktif öğrencide "Pasife Al" (mevcut iade/uyarı akışı, onay kuralları aynen), pasifte "Aktife Al"; aktif öğrencinin her açık sınıf kaydı için "Dondur" / dondurulmuşsa "Çöz"
(mevcut onay penceresi ve geçmişe yazma `toggleDondur` aynen). İşlem bitince detay yenilenir. TR/EN/RU `L3`. Yalnızca arayüz, hesap değişmedi."""
def rep(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:70]); return s.replace(a, b)

HESAP = r"""  // İşlem düğmeleri: Pasife Al / Aktife Al + sınıf bazlı Dondur / Çöz
  const _pasifMi=(og.durum||'aktif')==='pasif';
  const _acikSin=S.siniflar.filter(si=>(si.durum||'aktif')!=='pasif'&&(si.kayitlar||[]).some(k=>k.ogrenciId===og.id));
  let _eylem=`<button class="btn ${_pasifMi?'btn-green':'btn-amber'} btn-sm tek-satir-sigdir" style="flex:1 1 0;min-width:0;white-space:nowrap;" onclick="ogDetayDurumDegistir('${og.id}')">${_pasifMi?L3('Aktife Al','Make Active','В активные'):L3('Pasife Al','Make Inactive','В неактивные')}</button>`;
  if(!_pasifMi&&_acikSin.length){
    const _kk=_acikSin.map(si=>(si.kayitlar||[]).find(x=>x.ogrenciId===og.id)).filter(Boolean);
    const _hepsiDonuk=_kk.length>0&&_kk.every(x=>x.donduruldu);
    _eylem+=`<button class="btn ${_hepsiDonuk?'btn-green':'btn-cyan'} btn-sm" style="flex:1 1 0;min-width:0;white-space:nowrap;" onclick="ogDetayDondur('${og.id}')">${_hepsiDonuk?L3('▶ Çöz','▶ Unfreeze','▶ Разморозить'):L3('🥶 Dondur','🥶 Freeze','🥶 Заморозить')}</button>`;
  }
"""
JS = r"""
<div class="overlay" id="m-dondur-sec"><div class="sheet">
  <div class="sheet-handle"></div>
  <button class="sheet-close" onclick="closeModal('m-dondur-sec')">✕</button>
  <div class="sheet-title" id="dondur-sec-baslik" style="padding-bottom:10px;margin-bottom:10px;white-space:nowrap;padding-right:44px;"></div>
  <div id="dondur-sec-liste" style="display:flex;flex-direction:column;gap:var(--bosluk,4px);padding:0 2px 6px;"></div>
</div></div>
<script>
/* Öğrenci Detayı işlem düğmeleri (20-og-detay-islem-dugmeleri) */
function ogDetayDurumDegistir(id){toggleOgrenciDurum(id);}
function ogDetayHak(ogId,siId){
  var h=hesaplaKayit(ogId,siId);if(!h)return '';
  var n=(h.hak||0);if(n<=0&&h.borc>0)return L3('Ödeme bekliyor (−'+h.borc+')','Payment due (−'+h.borc+')','Ждёт оплаты (−'+h.borc+')');
  return L3(n+' ders kaldı',n+' lesson'+(n===1?'':'s')+' left','Осталось занятий: '+n);
}
function ogDetayDondurKayit(siId,kayitId){
  var si=S.siniflar.find(function(x){return x.id===siId;});var k=si&&si.kayitlar.find(function(x){return x.id===kayitId;});if(!k)return;
  var og=S.ogrenciler.find(function(o){return o.id===k.ogrenciId;});
  confirm_(k.donduruldu?'Devam Ettir':'Dondur',(og?og.ad+' '+(og.soyad||''):'')+' · '+si.ad+'\n'+ogDetayHak(k.ogrenciId,siId)+'. '+(k.donduruldu?L3('Kayıt yeniden başlatılacak.','The registration will be resumed.','Участие будет возобновлено.'):L3('Kayıt dondurulacak.','The registration will be frozen.','Участие будет заморожено.')),async function(){
    CUR_SINIF=siId;CUR_KAYIT=kayitId;
    await toggleDondur();
    closeModal('m-kayit-islem');
    try{renderAll();renderOgDetay();}catch(e){}
  });
}
function ogDetayDondur(ogId){
  var liste=[];S.siniflar.forEach(function(si){if((si.durum||'aktif')==='pasif')return;var k=(si.kayitlar||[]).find(function(x){return x.ogrenciId===ogId;});if(k)liste.push({si:si,k:k});});
  if(!liste.length)return;
  if(liste.length===1){ogDetayDondurKayit(liste[0].si.id,liste[0].k.id);return;}
  document.getElementById('dondur-sec-baslik').textContent=L3('Hangi sınıf?','Which class?','Какая группа?');
  document.getElementById('dondur-sec-liste').innerHTML=liste.map(function(x){
    var d=!!x.k.donduruldu;
    return '<button class="btn '+(d?'btn-green':'btn-cyan')+'" style="width:100%;justify-content:space-between;display:flex;align-items:center;gap:10px;padding:12px 16px;min-height:48px;" onclick="closeModal(\'m-dondur-sec\');ogDetayDondurKayit(\''+x.si.id+'\',\''+x.k.id+'\')">'
      +'<span style="min-width:0;flex:1;text-align:left;display:flex;flex-direction:column;gap:2px;"><span class="tek-satir-sigdir" style="white-space:nowrap;">'+x.si.ad+'</span><span class="tek-satir-sigdir" style="white-space:nowrap;font-size:11px;opacity:.85;font-weight:500;">'+ogDetayHak(ogId,x.si.id)+'</span></span>'
      +'<span style="flex-shrink:0;white-space:nowrap;">'+(d?L3('▶ Çöz','▶ Unfreeze','▶ Разморозить'):L3('🥶 Dondur','🥶 Freeze','🥶 Заморозить'))+'</span></button>';
  }).join('');
  openModal('m-dondur-sec');
  try{odemeSatirSigdir();}catch(e){}
}
</script>
"""
def uygula(s):
    a = "  let html=`\n    <div class=\"og-ust-kart\""
    s = rep(s, a, HESAP + a)
    b = "\n    </div>\n    <div style=\"display:flex;gap:6px;margin-bottom:4px;\">\n      <span class=\"badge badge-green\">${siniflar.map(s=>s.ad).join(', ')||t('sinifsiz')}</span>"
    s = rep(s, b, "\n      <div class=\"og-eylem-satir\" style=\"display:flex;gap:var(--bosluk,4px);margin-top:8px;\">${_eylem}</div>" + b)
    # işlem bitince açık detay güncel hâliyle yeniden çizilir
    s = rep(s, "{const o=S.ogrenciler.find(z=>z.id===id);if(o)o.durum=y;}kayitIslemAcikysaYenile();});", "{const o=S.ogrenciler.find(z=>z.id===id);if(o)o.durum=y;}kayitIslemAcikysaYenile();try{renderAll();renderOgDetay();}catch(e){}});")
    s = rep(s, "    if(plan)_poll('odemeler');\n    renderAll();", "    if(plan)_poll('odemeler');\n    renderAll();try{renderOgDetay();}catch(e){}")
    j = s.rindex('</body>')
    return s[:j] + JS + s[j:]
