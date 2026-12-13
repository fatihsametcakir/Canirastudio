"""Öğrenci satırı kaydırma işlemleri (swipe actions; Fatih 13 Aralık; yalnızca arayüz, test'te onay bekler): Öğrenciler listesinde satırı SOLA çekince sağdan hızlı işlem düğmeleri açılır:
WhatsApp (telefonu varsa), Dondur / Çöz (aktif öğrenci ve açık sınıf kaydı varsa; mevcut `ogDetayDondur` akışı), Pasife Al / Aktife Al (mevcut `toggleOgrenciDurum` akışı, onay/iade pencereleri aynen).
Satırdaki mevcut düğmeler (⋯ ✏️ 🥶 Aktif/Pasif) yerinde kalır. Yarıdan fazla çekilince ya da hızlı fırlatınca açık kalır, yoksa kapanır; açıkken başka yere dokununca kapanır.
Sekmeler arası yana kaydırma, satır kaydırılırken devreye girmez. TR/EN/RU `L3`."""
JS = r"""
<style id="sw-stil">
.student-item.og-sw{position:relative;overflow:hidden;touch-action:pan-y;}
.og-sw .student-info,.og-sw .student-actions{transform:translateX(var(--sw-x,0px));}
.og-sw.sw-anim .student-info,.og-sw.sw-anim .student-actions,.og-sw.sw-anim .og-sw-panel{transition:transform .26s cubic-bezier(.2,.8,.2,1);}
.og-sw-panel{position:absolute;top:0;right:0;bottom:0;display:flex;transform:translateX(calc(100% + var(--sw-x,0px)));}
.og-sw-b{flex:0 0 62px;width:62px;border:0;border-left:1px solid color-mix(in srgb,var(--text) 14%,transparent);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:0;margin:0;font-family:inherit;cursor:pointer;color:var(--sw-c);background:color-mix(in srgb,var(--sw-c) 20%,var(--surface));}
.og-sw-b:active{background:color-mix(in srgb,var(--sw-c) 34%,var(--surface));}
.og-sw-b i{font-style:normal;font-size:15px;line-height:1;}
.og-sw-b span{font-size:9.5px;font-weight:700;line-height:1;white-space:nowrap;}
.og-sw-wa{--sw-c:var(--green);}.og-sw-dn{--sw-c:var(--cyan);}.og-sw-ps{--sw-c:var(--amber);}.og-sw-ak{--sw-c:var(--green);}
</style>
<script id="sw-js">
(function(){
  window.ogSwPanelHtml=function(og,pasif){
    var b='';
    if(og.tel)b+='<button type="button" class="og-sw-b og-sw-wa" onclick="ogSwIslem(\''+og.id+'\',\'wa\')"><i>💬</i><span>WhatsApp</span></button>';
    if(!pasif){
      var kk=S.siniflar.filter(function(x){return (x.durum||'aktif')!=='pasif';}).map(function(x){return (x.kayitlar||[]).find(function(k){return k.ogrenciId===og.id;});}).filter(Boolean);
      if(kk.length){var hd=kk.every(function(k){return k.donduruldu;});
        b+='<button type="button" class="og-sw-b og-sw-dn" onclick="ogSwIslem(\''+og.id+'\',\'dn\')"><i>'+(hd?'▶':'🥶')+'</i><span>'+(hd?L3('Çöz','Unfreeze','Разморозка'):L3('Dondur','Freeze','Заморозка'))+'</span></button>';}
    }
    b+='<button type="button" class="og-sw-b '+(pasif?'og-sw-ak':'og-sw-ps')+'" onclick="ogSwIslem(\''+og.id+'\',\'ds\')"><i>'+(pasif?'✅':'⏸')+'</i><span>'+(pasif?L3('Aktife Al','Activate','В актив'):L3('Pasife Al','Deactivate','В пассив'))+'</span></button>';
    return '<div class="og-sw-panel">'+b+'</div>';
  };
  var acik=null;
  function kapat(it,anim){if(!it)return;if(anim!==false)it.classList.add('sw-anim');it.style.setProperty('--sw-x','0px');if(acik===it)acik=null;it.__swAcik=false;setTimeout(function(){it.classList.remove('sw-anim');},300);}
  window.ogSwIslem=function(id,tip){
    var og=(S.ogrenciler||[]).find(function(o){return o.id===id;});
    if(acik)kapat(acik);
    if(!og)return;
    if(tip==='wa'){try{window.open(waLink(og.tel,''),'_blank');}catch(e){}}
    else if(tip==='dn'){ogDetayDondur(id);}
    else if(tip==='ds'){toggleOgrenciDurum(id);}
  };
  var m=null;
  document.addEventListener('touchstart',function(e){
    var it=e.target.closest&&e.target.closest('.student-item.og-sw');
    if(acik&&acik!==it&&!(e.target.closest&&e.target.closest('.og-sw-panel')))kapat(acik);
    m=null;
    if(!it||e.touches.length!==1)return;
    var t=e.touches[0],w=window.innerWidth||360;
    if(t.clientX<14||t.clientX>w-14)return;
    var pn=it.querySelector('.og-sw-panel');if(!pn)return;
    m={it:it,x0:t.clientX,y0:t.clientY,t0:Date.now(),mod:'bekle',pw:pn.offsetWidth,x:it.__swAcik?-pn.offsetWidth:0,bas:it.__swAcik?-pn.offsetWidth:0,sonX:t.clientX,sonT:Date.now(),v:0};
    it.classList.remove('sw-anim');
  },{capture:true,passive:true});
  document.addEventListener('touchmove',function(e){
    if(!m||m.mod==='iptal')return;
    var t=e.touches[0],dx=t.clientX-m.x0,dy=t.clientY-m.y0;
    if(m.mod==='bekle'){
      if(Math.abs(dx)<8&&Math.abs(dy)<8)return;
      var yatay=Math.abs(dx)>Math.abs(dy)*1.2;
      if(yatay&&(dx<0||m.it.__swAcik)){m.mod='surukle';if(acik&&acik!==m.it)kapat(acik);}
      else{m.mod='iptal';return;}
    }
    e.stopPropagation();if(e.cancelable)e.preventDefault();
    var n=Date.now(),dt=Math.max(1,n-m.sonT);m.v=(t.clientX-m.sonX)/dt;m.sonX=t.clientX;m.sonT=n;
    var x=m.bas+dx;
    if(x>0)x=x/4;                       // sağa taşma: direnç
    if(x<-m.pw)x=-m.pw+(x+m.pw)/4;      // sola taşma: direnç
    m.x=x;m.it.style.setProperty('--sw-x',x.toFixed(1)+'px');
  },{capture:true,passive:false});
  function bitir(iptal){
    if(!m)return;var k=m;m=null;
    if(k.mod!=='surukle')return;
    var it=k.it;it.classList.add('sw-anim');
    var ac=!iptal&&((k.x<-k.pw/2&&k.v<=.3)||k.v<-.5);
    if(k.v>.5)ac=false;
    if(ac){it.style.setProperty('--sw-x',(-k.pw)+'px');it.__swAcik=true;acik=it;}
    else{it.style.setProperty('--sw-x','0px');it.__swAcik=false;if(acik===it)acik=null;}
    it.__swSon=Date.now();
    setTimeout(function(){it.classList.remove('sw-anim');},300);
  }
  document.addEventListener('touchend',function(e){var s=m&&m.mod==='surukle';bitir(false);if(s)e.stopPropagation();},{capture:true,passive:true});
  document.addEventListener('touchcancel',function(){bitir(true);},{capture:true,passive:true});
  // Satır açıkken (ya da kaydırma biter bitmez) satır içeriğine dokunuş tıklama olmasın: önce satır kapanır
  document.addEventListener('click',function(e){
    var it=e.target.closest&&e.target.closest('.student-item.og-sw');
    if(!it)return;
    if(e.target.closest('.og-sw-panel'))return;
    if(it.__swAcik||(it.__swSon&&Date.now()-it.__swSon<350)){e.stopPropagation();e.preventDefault();if(it.__swAcik)kapat(it);}
  },true);
})();
</script>
"""
def uygula(s):
    assert 'id="sw-js"' not in s
    a1 = "    return `<div class=\"student-item${p?' pasif':''}${renk?' og-satir':''}\""
    assert s.count(a1) == 1, s.count(a1)
    s = s.replace(a1, "    const _swp=(typeof ogSwPanelHtml==='function')?ogSwPanelHtml(og,p):'';\n    return `<div class=\"student-item${_swp?' og-sw':''}${p?' pasif':''}${renk?' og-satir':''}\"")
    a2 = "${p?t('filter_pasif'):t('filter_aktif')}</button>\n      </div>\n    </div>`;"
    assert s.count(a2) == 1, s.count(a2)
    s = s.replace(a2, "${p?t('filter_pasif'):t('filter_aktif')}</button>\n      </div>\n      ${_swp}\n    </div>`;")
    i = s.rindex('</body>')
    return s[:i] + JS + s[i:]
