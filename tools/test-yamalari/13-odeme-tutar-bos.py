"""YALNIZCA TEST (Fatih onaylayınca index.html'e taşınır, bu dosya silinir): Grup dersi ödeme formunda (#od-tutar) yeni ödemede tutar BOŞ gelir
(sınıf paket ücreti otomatik yazılmaz), solukta "Tutar giriniz". Düzenlemede mevcut tutar aynen kalır. Hediye işaretlenip kaldırılınca da boş döner.
Sınıf değişince kullanıcının yazdığı tutar silinmez. Hesap/kayıt mantığı değişmez; yalnızca ön doldurma."""
def rep(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:80]); return s.replace(a, b)
JS = r"""
<script>
/* TEST: grup ödemesinde tutar boş gelir */
(function(){
  var tu=function(){return document.getElementById('od-tutar');};
  var _open=window.openOdemeModal;
  window.openOdemeModal=function(preOg,preSi,editId){var r=_open.apply(this,arguments);if(!editId){var e=tu();if(e)e.value='';}return r;};
  var _sc=window.odSinifChange;
  window.odSinifChange=function(){var e=tu(),cur=e?e.value:'';var r=_sc.apply(this,arguments);e=tu();if(e&&!EDIT_ODEME&&!e.disabled)e.value=cur;return r;};
  var _hd=window.odHediyeDegisti;
  window.odHediyeDegisti=function(){var e=tu(),oncekiDisabled=e&&e.disabled,prev=OD_HEDIYE_ONCEKI_TUTAR;var r=_hd.apply(this,arguments);e=tu();
    if(e&&oncekiDisabled&&!e.disabled&&!EDIT_ODEME&&!(prev&&prev!=='0'))e.value='';return r;};
})();
</script>
"""
TX = ('Tutar giriniz', 'Enter amount', 'Введите сумму')
def uygula(s):
    s = rep(s, '<input id="od-tutar" type="number" placeholder="800"/>', '<input id="od-tutar" type="number" placeholder="Tutar giriniz"/>')
    s = rep(s, "/*TX_END*/", "[`%s`,`%s`,`%s`],\n/*TX_END*/" % TX)
    i = s.rindex('</body>')
    return s[:i] + JS + s[i:]
