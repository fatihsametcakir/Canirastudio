CSS = r'''
/* ── Yoklama: büyük dokunma alanları, tek dokunuşla işaretleme, sade renkler ── */
#yoklama-content .btn[onclick^="yokTarihDegistir"]{width:56px!important;height:44px;font-size:22px;padding:0}
#yoklama-content .grad-card .btn-sm{min-height:44px;font-size:14px}
#yoklama-content .card .btn-sm{min-height:40px;font-size:13px;padding:0 12px}
#yoklama-content .card{--k:var(--sade-g)}
#yal-liste{display:flex;flex-direction:column;gap:var(--bosluk)}
#yal-liste .eg-check-row{min-height:56px;padding:0 14px!important;border:1px solid color-mix(in srgb,var(--sade-g) 26%,var(--border2))!important;border-left:4px solid color-mix(in srgb,var(--sade-g) 56%,var(--sade-g))!important;border-radius:var(--kart-r);background:color-mix(in srgb,var(--sade-g) 9%,var(--surface));font-size:16px;font-weight:600;gap:14px;cursor:pointer}
#yal-liste .eg-check-row input[type=checkbox]{width:28px;height:28px;accent-color:var(--b-ok)}
#yal-liste .eg-check-row:has(input:checked){border-color:color-mix(in srgb,var(--b-ok-k) 55%,var(--border2))!important;border-left-color:var(--b-ok-k)!important;background:color-mix(in srgb,var(--b-ok) 16%,var(--surface))}
.yal-ust{display:flex;align-items:center;gap:var(--bosluk);margin-bottom:var(--bosluk)}
.yal-ust .yal-say{flex:1;min-height:46px;display:flex;align-items:center;padding:0 14px;border-radius:var(--kart-r);border:1px solid var(--border2);background:color-mix(in srgb,var(--sade-g) 9%,var(--surface));font-size:15px;font-weight:700}
.yal-ust button{flex:0 0 auto;min-height:46px;padding:0 16px;border-radius:var(--kart-r);background:var(--b-nt);border:1px solid var(--b-nt-k);color:var(--text);font-size:14px;font-weight:700;cursor:pointer}
#m-kayit-islem-content .yg-satir{min-height:56px;padding:0 14px!important;margin-bottom:var(--bosluk)!important;border-radius:var(--kart-r)!important;border:1px solid color-mix(in srgb,var(--sade-g) 26%,var(--border2))!important;border-left:4px solid var(--sade-g)!important;background:color-mix(in srgb,var(--sade-g) 9%,var(--surface))!important}
#m-kayit-islem-content .yg-satir.geldi{border-color:color-mix(in srgb,var(--b-ok-k) 45%,var(--border2))!important;border-left-color:var(--b-ok-k)!important;background:color-mix(in srgb,var(--b-ok) 14%,var(--surface))!important}
#m-kayit-islem-content .yg-satir.gelmedi{border-color:color-mix(in srgb,var(--b-no-k) 45%,var(--border2))!important;border-left-color:var(--b-no-k)!important;background:color-mix(in srgb,var(--b-no) 14%,var(--surface))!important}
#m-kayit-islem-content .yg-satir>span:first-child{color:var(--text)!important;font-size:16px!important}
#m-kayit-islem-content .yg-satir>span:last-child{width:30px!important;height:30px!important;color:#fff!important}
#m-kayit-islem-content .yg-satir.geldi>span:last-child{background:var(--b-ok)!important}
#m-kayit-islem-content .yg-satir.gelmedi>span:last-child{background:var(--b-no)!important}
#yal-kaydet-btn{min-height:50px}
'''
JS = r'''
<script>
(function(){
var L=function(tr,en,ru){return (typeof LANG!=='undefined'&&LANG==='en')?en:(LANG==='ru'?ru:tr);};
var _y=window.yoklamaAlBaslat;
if(_y)window.yoklamaAlBaslat=function(){
  var r=_y.apply(this,arguments);
  try{var l=document.getElementById('yal-liste');if(l&&!document.getElementById('yal-ust')){
    var cb=function(){return [].slice.call(l.querySelectorAll('.yal-cb'));};
    if(!cb().length)return r;
    var u=document.createElement('div');u.className='yal-ust';u.id='yal-ust';
    u.innerHTML='<div class="yal-say"></div><button type="button"></button>';
    l.parentNode.insertBefore(u,l);
    var say=u.firstChild,btn=u.lastChild;
    var guncelle=function(){var a=cb(),n=a.filter(function(x){return x.checked;}).length;
      say.textContent=n+' / '+a.length+' '+L('geldi','present','пришли');
      btn.textContent=(n===a.length)?L('Hiçbiri','None','Никто'):L('Hepsi geldi','All present','Все пришли');};
    btn.onclick=function(){var a=cb(),hepsi=a.every(function(x){return x.checked;});a.forEach(function(x){x.checked=!hepsi;});guncelle();};
    l.addEventListener('change',guncelle);guncelle();
  }}catch(e){}
  return r;};
})();
</script>
'''
def uygula(s):
    assert s.count('</style>\n<script>')==1
    s=s.replace('</style>\n<script>',CSS+'</style>\n<script>')
    a="""<div onclick="closeModal('m-kayit-islem');openOgDetay('${og.id}','yoklama')" style=\""""
    assert s.count(a)==1
    s=s.replace(a,"""<div class="yg-satir ${geldi?'geldi':'gelmedi'}" onclick="closeModal('m-kayit-islem');openOgDetay('${og.id}','yoklama')" style=\"""")
    i=s.rindex('</body>')
    return s[:i]+JS+s[i:]
