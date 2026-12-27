
/* TEST: tek bildirim (toast) standardı — eski toastGoster artık showToast ile aynı kutuda, aynı süre ve aynı görünümle çıkar */
(function(){
if(typeof showToast!=='function')return;
window.toastGoster=function(msg){
  var m=String(msg==null?'':msg);
  var hata=/^(⚠|✕|✗|❌|🔒)|hata|başarısız|silinemedi|yazılamadı|olamaz|yetkiniz/i.test(m);
  showToast(m,hata?'error':'success');
};
})();
