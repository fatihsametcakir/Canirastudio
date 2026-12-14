"""Ödeme ekranında 'Son ödeme' notu (Fatih 14 Aralık; yalnızca gösterim/ön doldurma yardımı, hesap değişmez; teknik adı: smart defaults / contextual hint):
yeni ödemede öğrenci + sınıf seçiliyken, öğrencinin bu sınıftaki aynı türdeki (paket/tek ders) son ücretli ödemesi tutar alanındaki
değerden farklıysa alanın altında 'Son ödeme: 3.000 ₺ (12 Kasım) · Bunu kullan' notu çıkar; 'Bunu kullan' tutarı doldurur.
Düzenlemede, hediyede, öğrenci seçili değilken ya da tutarlar aynıyken görünmez. TR/EN/RU."""
A = '<div class="field"><label data-i18n="lbl_tutar">Tutar (₺)</label><input id="od-tutar" type="number" placeholder="Tutar giriniz"/></div>'
B = '<div class="field"><label data-i18n="lbl_tutar">Tutar (₺)</label><input id="od-tutar" type="number" placeholder="Tutar giriniz"/><div id="od-son-not" style="display:none;"></div></div>'
JS = r"""<style id="od-son-not-css">
#od-son-not{margin-top:5px;font-size:12px;color:var(--text2);display:flex;align-items:center;gap:8px;flex-wrap:wrap;line-height:1.3}
#od-son-not b{color:var(--text);font-weight:600;font-variant-numeric:tabular-nums}
#od-son-not .od-son-kullan{border:1px solid color-mix(in srgb,var(--text) 22%,transparent);background:color-mix(in srgb,var(--text) 6%,transparent);color:var(--text);border-radius:999px;padding:2px 10px;font-size:11.5px;font-family:inherit;cursor:pointer;white-space:nowrap}
</style>
<script id="od-son-not-js">
(function(){
  function el(i){return document.getElementById(i);}
  function guncelle(){
    var n=el('od-son-not');if(!n)return;
    var gizle=function(){n.style.display='none';n.innerHTML='';};
    try{
      if(window.EDIT_ODEME)return gizle();
      var h=el('od-hediye');if(h&&h.checked)return gizle();
      var siId=(el('od-sinif')||{}).value,ogId=(el('od-ogrenci')||{}).value;if(!siId||!ogId)return gizle();
      var tip=(typeof OD_TIP!=='undefined'&&OD_TIP==='tekders')?'tekders':'aylik';
      var ods=(S.odemeler||[]).filter(function(o){return o.ogrenciId===ogId&&o.sinifId===siId&&!o.hediye&&(o.tutar||0)>0&&o.tarih&&((o.odTip==='tekders'?'tekders':'aylik')===tip);});
      if(!ods.length)return gizle();
      ods.sort(function(a,b){return a.tarih<b.tarih?1:a.tarih>b.tarih?-1:0;});
      var son=ods[0],tu=el('od-tutar'),cur=Number(tu&&tu.value||0);
      if(Number(son.tutar)===cur)return gizle();
      var tut=Number(son.tutar).toLocaleString('tr-TR')+' ₺';
      var tar=new Date(son.tarih+'T00:00:00').toLocaleDateString(LC(),{day:'numeric',month:'long'});
      n.innerHTML='<span>'+L3('Son ödeme','Last payment','Последняя оплата')+': <b>'+tut+'</b> ('+tar+')</span><button type="button" class="od-son-kullan" data-t="'+son.tutar+'">'+L3('Bunu Kullan','Use This','Использовать')+'</button>';
      n.style.display='flex';
    }catch(e){gizle();}
  }
  window.odSonNotGuncelle=guncelle;
  document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.od-son-kullan');if(!b)return;var tu=el('od-tutar');if(tu){tu.value=b.getAttribute('data-t');tu.dispatchEvent(new Event('input',{bubbles:true}));}guncelle();});
  document.addEventListener('input',function(e){if(e.target&&e.target.id==='od-tutar')guncelle();});
  ['openOdemeModal','odSinifChange','odOgrenciChange','setOdTip','odHediyeDegisti'].forEach(function(f){
    var o=window[f];if(typeof o!=='function')return;
    window[f]=function(){var r=o.apply(this,arguments);try{setTimeout(guncelle,0);}catch(e){}return r;};
  });
})();
</script>
"""
def uygula(s):
    assert s.count(A)==1
    s=s.replace(A,B)
    i=s.rindex('</body>')
    return s[:i]+JS+s[i:]
