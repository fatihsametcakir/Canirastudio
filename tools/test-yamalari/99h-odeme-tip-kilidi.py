"""Ödeme ekranında ödeme türü öğrencinin kayıt türüne kilitlenir (Fatih 14 Aralık; yalnızca arayüz/akış, hesap değişmez;
teknik adı: context-aware form / conditional fields):
- Yeni ödemede öğrenci + sınıf seçiliyse ve kaydı PAKET ise yalnızca 'Aylık Paket' (Tek Ders sekmesi gizli),
  kaydı TEK DERS ise yalnızca 'Tek Ders' (Paket sekmesi gizli; tutar sınıfın tek ders ücreti).
- Hediye işaretlenince altında 'Hediye dönem' / '1–3 hediye ders' seçimi çıkar (her iki kayıt türünde de); hediye kaldırılınca
  kayıt türüne döner. Öğrenci seçilmemişken ve ödeme DÜZENLEMEDE eski davranış (iki sekme de görünür).
TR/EN/RU L3."""
JS = r"""<script id="odeme-tip-kilidi">
(function(){
  window.OD_TIP_KILIT=null;
  function kayitTip(){
    const si=(document.getElementById('od-sinif')||{}).value,og=(document.getElementById('od-ogrenci')||{}).value;
    if(!si||!og)return null;const s=S.siniflar.find(x=>x.id===si);const k=s&&(s.kayitlar||[]).find(x=>x.ogrenciId===og);
    return k?(k.tip==='paket'?'aylik':'tekders'):null;
  }
  function el(id){return document.getElementById(id);}
  function turCiz(){
    let d=el('od-hediye-tur');
    if(!d){const sat=el('od-hediye-satir');if(!sat)return;d=document.createElement('div');d.id='od-hediye-tur';d.className='seg';d.style.cssText='margin:0 0 8px;';
      d.innerHTML='<div class="seg-btn" data-t="aylik"></div><div class="seg-btn" data-t="tekders"></div>';
      d.addEventListener('click',function(e){const b=e.target.closest('.seg-btn');if(!b)return;turSec(b.dataset.t);});
    }
    {const sat=el('od-hediye-satir');if(sat&&sat.nextSibling!==d)sat.parentNode.insertBefore(d,sat.nextSibling);}
    const b=d.querySelectorAll('.seg-btn');b[0].textContent=L3('Hediye dönem','Gift period','Подарочный период');b[1].textContent=L3('1–3 hediye ders','1–3 gift lessons','1–3 подарочных урока');
    const hc=el('od-hediye');const goster=!!(OD_TIP_KILIT&&hc&&hc.checked);
    d.style.display=goster?'':'none';
    b.forEach(x=>x.classList.toggle('active',x.dataset.t===OD_TIP));
    const hy=el('od-hediye-yazi');if(hy&&OD_TIP_KILIT)hy.textContent=L3('Hediye (ücretsiz, tutar 0)','Gift (free, amount 0)','Подарок (бесплатно, сумма 0)');
  }
  function turSec(tip){
    if(OD_TIP===tip)return;
    window.__odTurSec=true;
    try{setOdTip(tip); /* hediye işaretini kaldırır */
    const hc=el('od-hediye');if(hc){hc.checked=true;odHediyeDegisti();}}finally{window.__odTurSec=false;}
    turCiz();
  }
  function tekUcret(){const s=S.siniflar.find(x=>x.id===(el('od-sinif')||{}).value);return s?(s.tekders||''):'';}
  window.odTipKilitUygula=function(){
    const seg=el('od-tip-seg');
    if(EDIT_ODEME){OD_TIP_KILIT=null;if(seg)seg.style.display='';turCiz();return;}
    const tip=kayitTip();OD_TIP_KILIT=tip;
    if(seg)seg.style.display=tip?'none':'';
    const hc=el('od-hediye');const hed=hc&&hc.checked;
    if(tip&&!hed&&OD_TIP!==tip)setOdTip(tip);
    if(tip==='tekders'&&!hed){const tu=el('od-tutar');if(tu&&!tu.disabled)tu.value=tekUcret();}
    turCiz();
  };
  const oOg=window.odOgrenciChange;window.odOgrenciChange=function(){const r=oOg.apply(this,arguments);try{odTipKilitUygula();}catch(e){}return r;};
  const oAc=window.openOdemeModal;window.openOdemeModal=function(){const r=oAc.apply(this,arguments);try{if(!EDIT_ODEME&&!kayitTip()&&OD_TIP!=='aylik')setOdTip('aylik');odTipKilitUygula();}catch(e){}return r;};
  const oHd=window.odHediyeDegisti;window.odHediyeDegisti=function(){
    const r=oHd.apply(this,arguments);
    try{const hc=el('od-hediye');
      if(OD_TIP_KILIT&&hc&&!hc.checked&&!EDIT_ODEME&&!window.__odTurSec){
        if(OD_TIP!==OD_TIP_KILIT){setOdTip(OD_TIP_KILIT);}
        if(OD_TIP_KILIT==='tekders'){const tu=el('od-tutar');if(tu&&!tu.disabled)tu.value=tekUcret();}
      }
      turCiz();}catch(e){}
    return r;};
  const oSt=window.setOdTip;window.setOdTip=function(){const r=oSt.apply(this,arguments);try{turCiz();}catch(e){}return r;};
})();
</script>
"""
def uygula(s):
    i=s.rindex('</body>')
    return s[:i]+JS+s[i:]
