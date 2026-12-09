"""YALNIZCA TEST (Fatih onaylayınca index.html'e taşınır, bu dosya silinir): Öğrenci Detayı üst kartının altına işlem düğmeleri:
aktif öğrencide "Pasife Al" (mevcut iade/uyarı akışı, onay kuralları aynen), pasifte "Aktife Al"; aktif öğrencinin her açık sınıf kaydı için "Dondur" / dondurulmuşsa "Çöz"
(mevcut onay penceresi ve geçmişe yazma `toggleDondur` aynen). İşlem bitince detay yenilenir. TR/EN/RU `L3`. Yalnızca arayüz, hesap değişmedi."""
def rep(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:70]); return s.replace(a, b)

HESAP = r"""  // İşlem düğmeleri: Pasife Al / Aktife Al + sınıf bazlı Dondur / Çöz
  const _pasifMi=(og.durum||'aktif')==='pasif';
  const _acikSin=S.siniflar.filter(si=>(si.durum||'aktif')!=='pasif'&&(si.kayitlar||[]).some(k=>k.ogrenciId===og.id));
  let _eylem=`<button class="btn ${_pasifMi?'btn-green':'btn-amber'} btn-sm tek-satir-sigdir" style="flex:1 1 0;min-width:0;white-space:nowrap;" onclick="ogDetayDurumDegistir('${og.id}')">${_pasifMi?L3('Aktife Al','Make Active','В активные'):L3('Pasife Al','Make Inactive','В неактивные')}</button>`;
  if(!_pasifMi)_acikSin.forEach(si=>{
    const k=(si.kayitlar||[]).find(x=>x.ogrenciId===og.id);if(!k)return;
    const ad=_acikSin.length>1?' · '+si.ad:'';
    _eylem+=`<button class="btn ${k.donduruldu?'btn-green':'btn-ghost'} btn-sm tek-satir-sigdir" style="flex:1 1 0;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" onclick="ogDetayDondur('${si.id}','${k.id}')">${k.donduruldu?L3('▶ Çöz','▶ Unfreeze','▶ Разморозить'):L3('🥶 Dondur','🥶 Freeze','🥶 Заморозить')}${ad}</button>`;
  });
"""
JS = r"""
<script>
/* Öğrenci Detayı işlem düğmeleri (20-og-detay-islem-dugmeleri) */
function ogDetayDurumDegistir(id){toggleOgrenciDurum(id);}
function ogDetayDondur(siId,kayitId){
  var si=S.siniflar.find(function(x){return x.id===siId;});var k=si&&si.kayitlar.find(function(x){return x.id===kayitId;});if(!k)return;
  var og=S.ogrenciler.find(function(o){return o.id===k.ogrenciId;});
  confirm_(k.donduruldu?'Devam Ettir':'Dondur',(og?og.ad+' '+(og.soyad||''):'')+(k.donduruldu?' için kayıt yeniden başlatılacak.':' için kayıt dondurulacak (ara verilecek).'),async function(){
    CUR_SINIF=siId;CUR_KAYIT=kayitId;
    await toggleDondur();
    closeModal('m-kayit-islem');
    try{renderAll();renderOgDetay();}catch(e){}
  });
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
