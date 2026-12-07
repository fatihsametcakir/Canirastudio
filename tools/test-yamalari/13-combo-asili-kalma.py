# Tüm açılır listeler (select): liste açıkken sayfa yenilenir/ekran değişirse liste ekranda asılı kalıyordu.
# 1) Bir öğe yeniden çizilirken (innerHTML) içinde odaklı select varsa önce odağı bırakılır (liste kapanır).
# 2) Ekran/menü/pencere değişiminde, uygulama arka plana gidip dönünce, geri tuşunda odaklı select'in odağı bırakılır.
JS = r"""
<script>
/* TEST: açılır liste (combo box) asılı kalma düzeltmesi */
(function(){
  function blurSel(){var a=document.activeElement;if(a&&a.tagName==='SELECT'){try{a.blur();}catch(e){}}}
  try{
    var d=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');
    if(d&&d.set&&d.configurable){
      Object.defineProperty(Element.prototype,'innerHTML',{get:d.get,configurable:true,enumerable:d.enumerable,set:function(v){
        var a=document.activeElement;if(a&&a.tagName==='SELECT'&&a!==this&&this.contains(a)){try{a.blur();}catch(e){}}
        return d.set.call(this,v);}});
    }
  }catch(e){}
  ['showPage','goBack','drawerAc','drawerKapat','openModal','closeModal','goTo'].forEach(function(n){
    var f=window[n];if(typeof f!=='function')return;
    window[n]=function(){blurSel();return f.apply(this,arguments);};
  });
  document.addEventListener('visibilitychange',blurSel);
  window.addEventListener('pagehide',blurSel);
  window.addEventListener('pageshow',blurSel);
  window.addEventListener('popstate',blurSel);
  window.addEventListener('blur',blurSel);
  document.addEventListener('touchstart',function(e){var a=document.activeElement;if(a&&a.tagName==='SELECT'&&e.target!==a&&!(e.target.closest&&e.target.closest('select'))){try{a.blur();}catch(x){}}},{passive:true,capture:true});
})();
</script>
"""
def uygula(s):
    i = s.rfind('</body>')
    return s[:i] + JS + s[i:]
