JS = r'''
<script>
/* TEST: tek bildirim (toast) standardı — eski toastGoster artık showToast ile aynı kutuda, aynı süre ve aynı görünümle çıkar */
(function(){
if(typeof showToast!=='function')return;
window.toastGoster=function(msg){
  var m=String(msg==null?'':msg);
  var hata=/^(⚠|✕|✗|❌|🔒)|hata|başarısız|silinemedi|yazılamadı|olamaz|yetkiniz/i.test(m);
  showToast(m,hata?'error':'success');
};
})();
</script>
'''
def uygula(s):
    # Çan'daki Reddet geri alma çubuğu: uygulamanın ortak "Geri al" bildirimini (geriAlBildirimi) kullansın
    a=s.index("var el=document.createElement('div');el.className='bld-geri';")
    b_son="PEND={id:id,el:el,t:setTimeout(bitir,5000)};"
    b=s.index(b_son,a)+len(b_son)
    yeni=("var el={remove:function(){}};PEND={id:id,el:el,t:setTimeout(bitir,8000)};"
          "geriAlBildirimi(L('Talep reddedildi','Request rejected','Запрос отклонён'),async function(){"
          "if(!PEND||PEND.id!==id)throw new Error('süre doldu');clearTimeout(PEND.t);PEND=null;if(k)k.style.display='';});")
    s=s[:a]+yeni+s[b:]
    i=s.rindex('</body>')
    return s[:i]+JS+s[i:]
