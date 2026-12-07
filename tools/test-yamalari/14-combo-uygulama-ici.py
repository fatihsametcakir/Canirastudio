# Tüm açılır listeler (select): telefonun yerel penceresi yerine uygulama içi liste (üstte açılır, geri tuşuyla kapanır).
# Select öğesi yerinde kalır (değer ve onchange aynı çalışır); yalnızca açılış davranışı değişir. data-native ile atlanabilir.
CSS = r'''
select:not([data-native]){pointer-events:none!important}
#cb-ov{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.5);display:flex;align-items:flex-start;justify-content:center;padding:calc(env(safe-area-inset-top,0px) + 16px) 12px 12px}
#cb-ov .cb-panel{width:100%;max-width:420px;max-height:min(72vh,560px);display:flex;flex-direction:column;background:var(--surface);border:1px solid var(--border2);border-left:4px solid var(--b-dk-k,#c58d2f);border-radius:var(--kart-r,12px);box-shadow:0 18px 40px -12px rgba(0,0,0,.7);overflow:hidden}
#cb-ov .cb-bas{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 12px 12px 16px;border-bottom:1px solid var(--border2);font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--text2)}
#cb-ov .cb-bas span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#cb-ov .cb-x{flex:none;width:32px;height:32px;border-radius:50%;border:1px solid var(--border2);background:var(--surface2);color:var(--text);font-size:15px;line-height:1;cursor:pointer}
#cb-ov .cb-liste{overflow-y:auto;overscroll-behavior:contain;padding:4px}
#cb-ov .cb-op{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:48px;padding:0 14px;margin:0 0 var(--bosluk,4px);text-align:left;background:transparent;border:1px solid transparent;border-radius:10px;color:var(--text);font-size:15px;cursor:pointer}
#cb-ov .cb-op.sec{background:color-mix(in srgb,var(--b-ok,#2c7a5b) 18%,transparent);border-color:color-mix(in srgb,var(--b-ok-k,#3f9873) 50%,transparent);font-weight:700}
#cb-ov .cb-op:disabled{opacity:.4}
#cb-ov .cb-grup{padding:10px 14px 4px;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--text3)}
'''
JS = r"""
<script>
/* TEST: tüm select'ler için uygulama içi açılır liste */
(function(){
  window.CB_ACIK=false;
  var ov=null;
  function etiket(sel){
    var t=sel.getAttribute('aria-label');if(t)return t;
    var f=sel.closest&&sel.closest('.field,.form-group,.fld');
    var l=f&&f.querySelector('label');if(l&&l.textContent.trim())return l.textContent.trim();
    var p=sel.previousElementSibling;if(p&&p.tagName==='LABEL')return p.textContent.trim();
    return '';
  }
  window.cbKapat=function(){if(ov){ov.remove();ov=null;}window.CB_ACIK=false;};
  function sec(sel,idx){
    sel.selectedIndex=idx;
    try{sel.dispatchEvent(new Event('input',{bubbles:true}));}catch(e){}
    sel.dispatchEvent(new Event('change',{bubbles:true}));
    cbKapat();
  }
  function ac(sel){
    cbKapat();
    ov=document.createElement('div');ov.id='cb-ov';
    var h='<div class="cb-panel"><div class="cb-bas"><span></span><button type="button" class="cb-x" aria-label="Kapat">✕</button></div><div class="cb-liste"></div></div>';
    ov.innerHTML=h;
    ov.querySelector('.cb-bas span').textContent=etiket(sel);
    var liste=ov.querySelector('.cb-liste');
    var opts=sel.options,grup=null;
    for(var i=0;i<opts.length;i++){(function(i){
      var o=opts[i];
      if(o.parentNode&&o.parentNode.tagName==='OPTGROUP'&&o.parentNode!==grup){grup=o.parentNode;var g=document.createElement('div');g.className='cb-grup';g.textContent=grup.label;liste.appendChild(g);}
      else if(!(o.parentNode&&o.parentNode.tagName==='OPTGROUP'))grup=null;
      var b=document.createElement('button');b.type='button';b.className='cb-op'+(i===sel.selectedIndex?' sec':'');
      var s=document.createElement('span');s.textContent=o.textContent;b.appendChild(s);
      if(i===sel.selectedIndex){var c=document.createElement('span');c.textContent='✓';b.appendChild(c);}
      if(o.disabled)b.disabled=true;
      b.onclick=function(){sec(sel,i);};
      liste.appendChild(b);
    })(i);}
    ov.addEventListener('click',function(e){if(e.target===ov||e.target.classList.contains('cb-x'))cbKapat();});
    document.body.appendChild(ov);
    window.CB_ACIK=true;
    /* Geri tuşu için kendi geçmiş girdisi (kullanıcı dokunuşuyla eklenir): geri bu girdiyi tüketir, uygulamanın geri tamponu eksilmez */
    try{history.pushState({app:true,cb:1},'',location.href);}catch(e){}
    var s=liste.querySelector('.cb-op.sec');if(s&&s.scrollIntoView)s.scrollIntoView({block:'center'});
  }
  function uygunMu(el){return el&&el.tagName==='SELECT'&&!el.disabled&&!el.multiple&&!(el.size>1)&&!el.hasAttribute('data-native');}
  /* select'e doğrudan dokunma kapalı (CSS pointer-events:none) → yerel liste açılamaz; dokunuş üstteki öğeye düşer, altındaki select bulunup uygulama içi liste açılır */
  function altindakiSelect(e){
    var x=e.clientX,y=e.clientY,hedef=e.target;
    if(uygunMu(hedef))return hedef;
    var l=document.querySelectorAll('select');
    for(var i=0;i<l.length;i++){
      var s=l[i];if(!uygunMu(s))continue;
      var r=s.getBoundingClientRect();
      if(r.width<2||r.height<2||x<r.left||x>r.right||y<r.top||y>r.bottom)continue;
      if(hedef&&hedef.contains&&hedef.contains(s)&&hedef!==document.body&&hedef!==document.documentElement)return s;
    }
    return null;
  }
  document.addEventListener('click',function(e){
    if(window.CB_ACIK&&e.target.closest&&e.target.closest('#cb-ov'))return;
    var s=altindakiSelect(e);if(s){e.preventDefault();e.stopPropagation();ac(s);}
  },true);
  document.addEventListener('keydown',function(e){var el=e.target;if(uygunMu(el)&&(e.key==='Enter'||e.key===' '||e.key==='ArrowDown')){e.preventDefault();ac(el);}},true);
  ['showPage','goBack','drawerAc','drawerKapat','openModal','closeModal','goTo'].forEach(function(n){
    var f=window[n];if(typeof f!=='function')return;
    window[n]=function(){cbKapat();return f.apply(this,arguments);};
  });
  document.addEventListener('visibilitychange',cbKapat);
})();
</script>
"""
def uygula(s):
    a = "</style>\n<script>"
    assert s.count(a) == 1
    s = s.replace(a, CSS + a)
    e1 = "const vsAcik=(typeof VS_LISTE!=='undefined'&&VS_LISTE);"
    assert s.count(e1) == 1
    s = s.replace(e1, "const vsAcik=(typeof VS_LISTE!=='undefined'&&VS_LISTE)||window.CB_ACIK;")
    e2 = "      if(vsAcik){VS_LISTE='';renderVideolar();}"
    assert s.count(e2) == 1
    s = s.replace(e2, "      if(window.CB_ACIK){cbKapat();}\n      else if(vsAcik){VS_LISTE='';renderVideolar();}")
    e3 = "    if(typeof VS_LISTE!=='undefined'&&VS_LISTE){"
    assert s.count(e3) == 1
    s = s.replace(e3, "    if(window.CB_ACIK){cbKapat();geriTusuTamponDoldur(1);return;}\n"+e3)
    i = s.rfind('</body>')
    return s[:i] + JS + s[i:]
