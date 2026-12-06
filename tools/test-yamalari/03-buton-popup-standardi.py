"""TEST-only: buton standardı (işlev renkleri) + pop-up standardı (onay/uyarı/bilgi/hata/sil) + toast.
Butonlar etiket/sınıfa göre b-ok(yeşil) b-no(kırmızı) b-dk(amber) b-in(bilgi, soluk mavi) b-nt(nötr) olarak sınıflanır."""
CSS = r'''
/* Buton ve pop-up standardı (Aralık 2026) */
:root{--b-ok:#2c7a5b;--b-ok-k:#3f9873;--b-no:#a23a41;--b-no-k:#bd5057;--b-dk:#a8761f;--b-dk-k:#c58d2f;--b-in:#3f6b82;--b-in-k:#5f8fa6;--b-nt:rgba(238,232,218,.10);--b-nt-k:rgba(238,232,218,.30)}
:root[data-acik="1"]{--b-ok:#26694e;--b-ok-k:#1f5640;--b-no:#933038;--b-no-k:#7b252c;--b-dk:#8c620f;--b-dk-k:#71500b;--b-in:#2f5a70;--b-in-k:#274b5e;--b-nt:rgba(30,30,40,.06);--b-nt-k:rgba(30,30,40,.30)}
:root:root .btn.b-ok,:root:root .btn.b-no,:root:root .btn.b-dk,:root:root .btn.b-in,:root:root .btn.b-nt,:root:root .btn.b-vz{box-shadow:none!important;background-image:none!important;font-weight:600}
:root:root .btn.b-ok{background:var(--b-ok)!important;border:1px solid var(--b-ok-k)!important;color:#fff!important}
:root:root .btn.b-no{background:var(--b-no)!important;border:1px solid var(--b-no-k)!important;color:#fff!important}
:root:root .btn.b-dk{background:var(--b-dk)!important;border:1px solid var(--b-dk-k)!important;color:#fff!important}
:root:root .btn.b-in{background:var(--b-in)!important;border:1px solid var(--b-in-k)!important;color:#fff!important}
:root:root .btn.b-vz{background:color-mix(in srgb,var(--b-no) 14%,transparent)!important;border:1px solid var(--b-no-k)!important;color:var(--b-no-k)!important}
:root:root .btn.b-nt{background:var(--b-nt)!important;border:1px solid var(--b-nt-k)!important;color:var(--text)!important}
:root:root .sheet-close{color:var(--b-no-k)!important;border-color:color-mix(in srgb,var(--b-no-k) 55%,transparent)!important;background:color-mix(in srgb,var(--b-no) 12%,transparent)!important}
.confirm-sheet.tip{border-radius:16px!important;border:1px solid var(--border2)!important;border-left:4px solid var(--tc)!important;box-shadow:0 18px 40px -12px #000a!important;padding:22px 20px 20px 22px!important;background:var(--surface)!important}
.confirm-sheet.tip .sheet-handle{display:none}
.confirm-sheet.tip.t-onay{--tc:#b99a55}
.confirm-sheet.tip.t-uyari{--tc:var(--b-dk-k)}
.confirm-sheet.tip.t-bilgi{--tc:var(--b-in-k)}
.confirm-sheet.tip.t-hata,.confirm-sheet.tip.t-sil{--tc:var(--b-no-k)}
.confirm-sheet.tip .tip-satir{display:flex;align-items:center;gap:10px;margin-bottom:8px}
.confirm-sheet.tip .tip-ikon{flex:0 0 auto;width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:800;color:var(--tc);border:1.5px solid var(--tc);background:color-mix(in srgb,var(--tc) 14%,transparent)}
.confirm-sheet.tip .tip-satir>div:last-child{margin:0!important}
:root:root .toast{background:var(--surface2)!important;color:var(--text)!important;border:1px solid var(--border2)!important;border-left:4px solid var(--b-ok-k)!important;box-shadow:0 8px 20px -8px #000a!important;border-radius:12px!important}
:root:root .toast.toast-error{border-left-color:var(--b-no-k)!important}
'''
JS = r'''
/* Buton ve pop-up standardı sınıflayıcı */
(function(){
 const IK={onay:'?',uyari:'!',bilgi:'i',hata:'×',sil:'!'};
 const TEMIZ=t=>(t||'').trim().replace(/^[^\wÇĞİÖŞÜçğıöşü]+/,'');
 const NO=/^(Çıkış|Sil\b|Kalıcı|Reddet|Kaldır|Delete|Remove|Удалить)/i;
 const VZ=/^(İptal|Vazgeç|Kapat|Cancel|Close|Отмена|Закрыть)/i;
 const OK=/^(Kaydet|Onayla|Evet|Tamam|Ekle|Save|Confirm|Yes|Сохранить|Да)/i;
 function sinifla(kok){
  (kok&&kok.querySelectorAll?kok:document).querySelectorAll('button.btn,a.btn').forEach(b=>{
   if(b.dataset.fix)return;
   const t=TEMIZ(b.textContent);let k;
   if(VZ.test(t))k='vz';
   else if(b.classList.contains('btn-danger')||NO.test(t))k='no';
   else if(b.classList.contains('btn-green')||b.classList.contains('btn-accent')||OK.test(t))k='ok';
   else if(b.classList.contains('btn-amber'))k='dk';
   else if(b.classList.contains('btn-cyan')||b.classList.contains('btn-purple'))k='in';
   else k='nt';
   ['ok','no','dk','in','nt','vz'].forEach(x=>b.classList.remove('b-'+x));b.classList.add('b-'+k);
  });
 }
 function cerceve(sheet,tip,baslikEl){
  sheet.classList.remove('t-onay','t-uyari','t-bilgi','t-hata','t-sil');sheet.classList.add('tip','t-'+tip);
  if(!sheet.querySelector('.tip-satir')){const s=document.createElement('div');s.className='tip-satir';const ik=document.createElement('div');ik.className='tip-ikon';s.appendChild(ik);baslikEl.parentNode.insertBefore(s,baslikEl);s.appendChild(baslikEl);}
  sheet.querySelector('.tip-ikon').textContent=IK[tip];
 }
 const YIKICI=/(sil|kaldır|kalıcı|geri alınamaz|sıfırla|temizle|reddet|delete|remove)/i;
 const _c=window.confirm_;
 window.confirm_=function(title,desc,cb,a,okMetin){
  _c.apply(this,arguments);
  const sh=document.querySelector('#m-confirm .confirm-sheet'),ok=document.getElementById('confirm-ok');
  const sil=YIKICI.test((title||'')+' '+(okMetin||''));
  cerceve(sh,sil?'sil':'onay',document.getElementById('confirm-title'));
  const ip=sh.querySelector('button[onclick*=closeModal]');
  ip.dataset.fix=1;ok.dataset.fix=1;
  ip.className='btn b-vz';ok.className='btn '+(sil?'b-no':'b-ok');
  ok.style.flex=ip.style.flex='1';
 };
 const _u=window.uyariPencere;
 window.uyariPencere=function(o){
  const p=_u(o);
  setTimeout(()=>{
   const sh=document.querySelector('#m-uyari .confirm-sheet');if(!sh)return;
   const bel=document.getElementById('uyari-baslik'),ta=document.getElementById('uyari-tamam'),ip=document.getElementById('uyari-iptal');
   const bs=o.baslik||'';
   let tip=/hata/i.test(bs)?'hata':o.bilgi||/bilgi/i.test(bs)?'bilgi':(o.iptal||o.girdi)?'onay':'uyari';
   if(o.tip)tip=o.tip;
   if((o.iptal||o.girdi)&&YIKICI.test(bs+' '+(o.mesaj||'')))tip='sil';
   bel.textContent=bel.textContent.replace(/^[^\wÇĞİÖŞÜçğıöşü]+/,'');
   cerceve(sh,tip,bel);
   ip.dataset.fix=1;ta.dataset.fix=1;
   ip.className='btn b-vz';
   ta.className='btn '+({onay:'b-ok',sil:'b-no',hata:'b-no',uyari:'b-dk',bilgi:'b-in'}[tip]);
   ip.style.flex=ta.style.flex='1';ip.style.padding=ta.style.padding='13px';
  },20);
  return p;
 };
 let _bekle=false;
 new MutationObserver(()=>{if(_bekle)return;_bekle=true;requestAnimationFrame(()=>{_bekle=false;sinifla();});}).observe(document.body,{childList:true,subtree:true});
 sinifla();
})();
'''
def uygula(s):
    a='</style>\n<script>'
    assert s.count(a)==1
    s=s.replace(a,CSS+a)
    b='\n</script>\n</body>'
    assert s.count(b)==1
    return s.replace(b,'\n'+JS+b)
