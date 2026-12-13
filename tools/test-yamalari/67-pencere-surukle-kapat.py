"""Pencereyi sürükleyerek kapatma (swipe-to-dismiss sheet; Fatih 13 Aralık; yalnızca görünüm/davranış, test'te onay bekler): ÜSTTE açılan pencereleri (`.overlay>.sheet`)
başlık bölgesinden (üstteki ≈72 px) parmakla YUKARI çekince pencere parmağı izler (hafif solar); yeterince çekilirse (≈70 px ya da hızlı fırlatma) kapanır, yoksa yaylanarak yerine döner.
Kapanış mevcut `closeModal` ile yapılır (geri tuşu/geçmiş akışı aynı). Onay pencereleri (`.confirm-sheet`, ortada) kapsam dışı; form alanı/seçici üstünden başlayan hareket sayılmaz;
içerik kaydırması etkilenmez (yalnızca başlık bölgesi). Pencerenin üstünde küçük tutamaç çizgisi (grab handle) hareketi ipucu verir."""
JS = r"""
<style id="sd-stil">
.overlay>.sheet::before{content:"";position:absolute;top:7px;left:50%;width:34px;height:4px;margin-left:-17px;border-radius:99px;background:color-mix(in srgb,var(--text) 22%,transparent);pointer-events:none;}
.overlay>.sheet.sd-surukle{will-change:transform,opacity;}
</style>
<script id="sd-js">
(function(){
  var ESIK=70,HIZ=.5,BOLGE=72;
  var m=null; // {sheet,ov,x0,y0,t0,mod:'bekle'|'surukle'|'iptal',dy}
  function sheetBul(t){
    if(!t||!t.closest)return null;
    var s=t.closest('.overlay.open>.sheet');if(!s)return null;
    var ov=s.parentElement;
    if(getComputedStyle(ov).alignItems!=='flex-start')return null; // ortadaki/alttaki pencereler kapsam dışı
    return s;
  }
  function temizle(s){s.style.transition='';s.style.transform='';s.style.opacity='';s.classList.remove('sd-surukle');}
  document.addEventListener('touchstart',function(e){
    m=null;
    if(e.touches.length!==1)return;
    var t=e.touches[0],s=sheetBul(e.target);if(!s)return;
    if(e.target.closest&&e.target.closest('input,textarea,select,[contenteditable="true"],canvas'))return;
    var r=s.getBoundingClientRect();
    if(t.clientY-r.top>BOLGE)return;
    m={sheet:s,ov:s.parentElement,x0:t.clientX,y0:t.clientY,t0:Date.now(),mod:'bekle',dy:0,sonY:t.clientY,sonT:Date.now(),v:0};
  },{capture:true,passive:true});
  document.addEventListener('touchmove',function(e){
    if(!m||m.mod==='iptal')return;
    if(e.touches.length!==1){bitir(true);return;}
    var t=e.touches[0],dx=t.clientX-m.x0,dy=t.clientY-m.y0;
    if(m.mod==='bekle'){
      if(Math.abs(dx)<8&&Math.abs(dy)<8)return;
      if(dy<0&&Math.abs(dy)>Math.abs(dx)*1.2){m.mod='surukle';m.sheet.classList.add('sd-surukle');m.sheet.style.transition='none';}
      else{m.mod='iptal';return;}
    }
    if(e.cancelable)e.preventDefault();
    var n=Date.now(),dt=Math.max(1,n-m.sonT);m.v=(t.clientY-m.sonY)/dt;m.sonY=t.clientY;m.sonT=n;
    m.dy=Math.min(0,dy);
    m.sheet.style.transform='translateY('+m.dy+'px)';
    m.sheet.style.opacity=String(Math.max(.4,1-Math.abs(m.dy)/260));
  },{capture:true,passive:false});
  function bitir(iptal){
    if(!m)return;var k=m;m=null;
    if(k.mod!=='surukle'){return;}
    var s=k.sheet,id=k.ov.id;
    var kapat=!iptal&&(k.dy<-ESIK||k.v<-HIZ);
    if(kapat){
      var h=s.getBoundingClientRect().height+60;
      s.style.transition='transform .18s cubic-bezier(.4,0,1,1),opacity .18s linear';
      s.style.transform='translateY('+(-h)+'px)';s.style.opacity='0';
      setTimeout(function(){
        try{closeModal(id);}catch(x){}
        setTimeout(function(){temizle(s);},60);
      },180);
    }else{
      s.style.transition='transform .3s cubic-bezier(.2,1.25,.35,1),opacity .2s linear';
      s.style.transform='translateY(0)';s.style.opacity='1';
      setTimeout(function(){temizle(s);},320);
    }
  }
  document.addEventListener('touchend',function(){bitir(false);},{capture:true,passive:true});
  document.addEventListener('touchcancel',function(){bitir(true);},{capture:true,passive:true});
})();
</script>
"""
def uygula(s):
    assert 'id="sd-js"' not in s
    i = s.rindex('</body>')
    return s[:i] + JS + s[i:]
