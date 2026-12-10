"""TEST (Fatih onaylayınca canlıya; yalnızca görünüm, veri/hesap değişmez): Kaydet düğmesinden çıkan kutlama animasyonu.
- Yeni öğrenci kaydedilince: 🥳 (ve birkaç 🎉) düğmeden saçılır.
- Yeni ödeme (grup dersi ya da özel ders) kaydedilince: 💵/💰/💸 düğmeden saçılır (hediye/0 ₺ ve düzenleme/onaya giden işlemlerde yok).
Hafif: tek canvas, ≈16 parçacık, emojiler bir kez küçük resme çizilir, ≈1,3 sn sonra canvas kalkar; hareket azaltma açıkken çalışmaz.
Başarı, işlem sonunda pencerenin kapanmasından (özel ders ödemesinde kayıt sayısının artmasından) anlaşılır; hatalı/eksik kayıtta çıkmaz."""

def rep(s, eski, yeni, adet=1):
    if s.count(eski) != adet:
        raise SystemExit(f'HATA 50: beklenen {adet}, bulunan {s.count(eski)}: {eski[:70]}')
    return s.replace(eski, yeni)

BLOK = r"""
<script id="kaydet-kutlama-js">
(function(){
var rm=false;try{rm=matchMedia('(prefers-reduced-motion:reduce)').matches;}catch(e){}
if(rm)return;
var SPR={};
function sprite(em){
  if(SPR[em])return SPR[em];var c=document.createElement('canvas');c.width=c.height=64;var x=c.getContext('2d');
  x.font='46px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(em,32,35);
  return SPR[em]=c;
}
var CV=null;
function patlat(rect,liste){
  if(!rect)return;
  var DP=Math.min(2,window.devicePixelRatio||1),W=innerWidth,H=innerHeight;
  if(CV&&CV.parentNode)CV.parentNode.removeChild(CV);
  var cv=document.createElement('canvas');CV=cv;cv.width=Math.round(W*DP);cv.height=Math.round(H*DP);
  cv.style.cssText='position:fixed;left:0;top:0;width:'+W+'px;height:'+H+'px;pointer-events:none;z-index:2147483000';
  document.body.appendChild(cv);var ctx=cv.getContext('2d');
  var cx=rect.left+rect.width/2,cy=rect.top+rect.height*.4,P=[];
  for(var i=0;i<16;i++){
    var a=-Math.PI/2+(Math.random()-.5)*2.1,v=260+Math.random()*340;
    P.push({s:sprite(liste[i%liste.length]),x:cx+(Math.random()-.5)*rect.width*.5,y:cy,vx:Math.cos(a)*v*.7,vy:Math.sin(a)*v,r:(Math.random()-.5)*5,w:(Math.random()-.5)*8,z:20+Math.random()*14,dl:Math.random()*.12});
  }
  var t0=performance.now(),D=1350,son=t0;
  (function kare(now){
    var t=(now-t0)/1000,dt=Math.min(.05,(now-son)/1000);son=now;
    if(!cv.isConnected||now-t0>D){if(cv.parentNode)cv.parentNode.removeChild(cv);return;}
    ctx.clearRect(0,0,cv.width,cv.height);
    for(var i=0;i<P.length;i++){
      var p=P[i];if(t<p.dl)continue;
      p.vy+=900*dt;p.vx*=1-1.6*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=p.w*dt;
      var al=Math.max(0,Math.min(1,(D/1000-t)/.4));if(al<=0)continue;
      ctx.globalAlpha=al;ctx.save();ctx.translate(p.x*DP,p.y*DP);ctx.rotate(p.r*.35);
      var s=p.z*DP;ctx.drawImage(p.s,-s/2,-s/2,s,s);ctx.restore();
    }
    ctx.globalAlpha=1;requestAnimationFrame(kare);
  })(t0);
}
function rectDe(id){var e=document.getElementById(id);if(!e)return null;var r=e.getBoundingClientRect();return r.width?{left:r.left,top:r.top,width:r.width,height:r.height}:null;}
function bekle(kosul,bitince,ms){
  var t0=Date.now(),iv=setInterval(function(){
    var ok=false;try{ok=kosul();}catch(e){}
    if(ok){clearInterval(iv);try{bitince();}catch(e){}}
    else if(Date.now()-t0>(ms||8000))clearInterval(iv);
  },120);
}
function sar(ad,hazirla){
  var o=window[ad];if(typeof o!=='function')return;
  window[ad]=function(){var h=null;try{h=hazirla();}catch(e){}var r=o.apply(this,arguments);if(h)try{h();}catch(e){}return r;};
}
function modalAcik(id){var e=document.getElementById(id);return !!(e&&e.classList.contains('open'));}
sar('saveOgrenci',function(){
  if(EDIT_OG||!modalAcik('m-ogrenci'))return null;var r=rectDe('btn-save-og');
  return function(){bekle(function(){return !modalAcik('m-ogrenci');},function(){patlat(r,['🥳','🥳','🥳','🎉']);});};
});
sar('saveOdeme',function(){
  if(EDIT_ODEME||!modalAcik('m-odeme'))return null;
  var tu=parseFloat((document.getElementById('od-tutar')||{}).value),hd=(document.getElementById('od-hediye')||{}).checked;
  if(!(tu>0)||hd)return null;var r=rectDe('btn-save-od');
  return function(){bekle(function(){return !modalAcik('m-odeme');},function(){patlat(r,['💵','💰','💸','💵']);});};
});
sar('ooKaydet',function(){
  if(typeof OO_EDIT!=='undefined'&&OO_EDIT)return null;
  var p=S.ozelPaketler.find(function(x){return x.id===OO_PAKET;});if(!p)return null;
  var tu=parseFloat((document.getElementById('oo-tutar')||{}).value);if(!(tu>0))return null;
  var once=ozelPaketOdemeleri(p).length,r=rectDe('oo-kaydet'),pid=p.id;
  return function(){bekle(function(){var q=S.ozelPaketler.find(function(x){return x.id===pid;});return q&&ozelPaketOdemeleri(q).length>once;},function(){patlat(r,['💵','💰','💸','💵']);});};
});
})();
</script>
"""

def uygula(s):
    i = s.rindex("</body>")
    return s[:i] + BLOK + s[i:]
