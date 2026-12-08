const {chromium}=require('playwright');const fs=require('fs');
const LANGS=(process.argv[2]||'en').split(',');
(async()=>{const b=await chromium.launch();
for(const L of LANGS){
const ctx=await b.newContext({viewport:{width:390,height:900}});const p=await ctx.newPage();
await p.route('**/*',r=>{const u=r.request().url();if(u.startsWith('file:'))return r.continue();if(/fonts\.googleapis/.test(u))return r.fulfill({contentType:'text/css',body:fs.readFileSync('/tmp/claude-0/fonts/fonts.css','utf8')});return r.abort()});
let DLG=[];p.on('dialog',d=>{DLG.push(d.message());d.dismiss().catch(()=>{})});
p.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,160)));await p.goto('file:///home/claude/canirastudio/test.html');await p.addStyleTag({content:'*{animation:none!important;transition:none!important}'});await p.waitForTimeout(1500);
await p.evaluate((L)=>{
 ['splash','login-screen'].forEach(i=>{const e=document.getElementById(i);if(e)e.style.display='none'});document.getElementById('app').style.display='block';
 const bug=new Date().toISOString().slice(0,10);const gun=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
 S.egitmenler=[{id:'e1',ad:'Alpha Boss',bas:true,durum:'aktif',yuzde:100,ozelYuzde:100,tel:'5550000001'},{id:'e2',ad:'Beta Asst',durum:'aktif',yuzde:30,ozelYuzde:50,tel:'5550000002'}];
 S.siniflar=[{id:'s1',ad:'Class A',gun:'Çarşamba',saat:'20:00',egitmenId:'e1',egitmenId2:'e2',durum:'aktif',ucret:2000,kira:5000,acilis:gun(-90),donemBas:gun(-90),kapasite:20,tarih:gun(-90)},{id:'s2',ad:'Class B',gun:'Perşembe',saat:'19:00',egitmenId:'e1',durum:'aktif',ucret:2000,acilis:gun(-60),donemBas:gun(-60),tarih:gun(-60)},{id:'s3',ad:'Old C',gun:'Salı',saat:'18:00',egitmenId:'e1',durum:'pasif',ucret:2000,acilis:gun(-200),donemBas:gun(-200)}];
 S.ogrenciler=[];for(let i=1;i<=8;i++)S.ogrenciler.push({id:'o'+i,ad:'Stu'+i,soyad:'Fam',tel:'55500000'+(10+i),sinifIds:i<6?['s1']:['s2'],sinifId:i<6?'s1':'s2',durum:i==7?'pasif':'aktif',kayit:gun(-80),olusturma:i,cinsiyet:i%2?'k':'e'});
 S.ogrenciler.push({id:'o9',ad:'Priv',soyad:'Stu',tel:'5559999999',ozelDers:true,durum:'aktif'});
 S.siniflar[0].kayitlar=S.ogrenciler.slice(0,5).map((o,i)=>({id:'k'+i,ogrenciId:o.id,tip:'paket',hak:i-1,tarih:gun(-80),bitisTarih:gun(i*3-2)}));
 S.siniflar[1].kayitlar=S.ogrenciler.slice(5,8).map((o,i)=>({id:'q'+i,ogrenciId:o.id,tip:'tek',hak:2,tarih:gun(-40),bitisTarih:gun(10)}));
 S.odemeler=S.ogrenciler.slice(0,6).map((o,i)=>({id:'d'+i,ogrenciId:o.id,sinifId:'s1',tutar:2000,tarih:gun(-i*10),aylar:['d'+i],olusturma:i,yontem:i%2?'nakit':'havale',not:i==1?'Sınıf değişikliği (28 Eki): 6 ders eski, 6 ders yeni sınıfta.':'',iade:i==2?500:0}));
 S.ozelPaketler=[{id:'p1',ogrenciId:'o9',toplamSaat:4,tutar:30000,odemeler:[{id:'x',tutar:10000,tarih:bug}],olusturma:1,egitmenId:'e1'}];
 S.tatiller=[{id:'t1',baslangic:gun(5),bitis:gun(7),ad:'Holiday'}];
 if(L!=='tr'){cycleLang();if(L==='ru')cycleLang();}
 try{renderAll()}catch(e){}
},L);
const TR=/[çğıöşüÇĞİÖŞÜ]|\b(ve|ile|için|bir|bu|şu|ders|dersi|sınıf|öğrenci|kira|dönem|gider|gelir|ödeme|eğitmen|tutar|kalan|toplam|yok|henüz|lütfen|seçin|girin|kaydet|iptal|düzenle|tüm|hiç|veya|olarak|göre|tarih|saat|paket|hak|yoklama|kart|nakit|hafta|gün|dondur|pasif|aktif|devam|onayla|vazgeç|kapat|seç|tamam|bitti|başla|yeni|ücret|hediye|iade|borç|geç|bekliyor|ödendi|eksik|fazla|şube|stüdyo|gelir|giderler|rapor|bildirim|mesaj|telefon|soyad|cinsiyet|kadın|erkek|bugün|yarın|dün|haftalık|aylık|günlük)\b/i;
const toplayici=`(()=>{const out=new Set();const tr=${TR};
 const nrm=x=>String(x).replace(/\\s+/g,' ').trim();
 if(!window.__trSet){const S0=new Set();try{const en=TRANSLATIONS.en,ru=TRANSLATIONS.ru,t0=TRANSLATIONS.tr;for(const k in t0){if(typeof t0[k]==='string'&&t0[k].length>=3&&(t0[k]!==en[k]||t0[k]!==ru[k]))S0.add(nrm(t0[k]))}
  if(!TX.built)txKur();TX.en.forEach((v,k)=>{if(k!==v&&k.length>=3)S0.add(nrm(k))});}catch(e){}window.__trSet=S0;}
 const trVar=t=>{const n=nrm(t);if(window.__trSet.has(n))return true;const m=/^[^\\p{L}\\p{N}]*([\\s\\S]*?)[^\\p{L}\\p{N}]*$/u.exec(n);return !!(m&&m[1]&&window.__trSet.has(m[1]));};
 const gorunur=e=>{for(let x=e;x&&x!==document.body;x=x.parentElement){const c=getComputedStyle(x);if(c.display==='none'||c.visibility==='hidden')return false;}return e.getClientRects().length>0;};
 const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
 while(n=w.nextNode()){const t=n.nodeValue.replace(/\\s+/g,' ').trim();if(!t||t.length<2)continue;const e=n.parentElement;if(!e||/SCRIPT|STYLE|NOSCRIPT/.test(e.tagName))continue;if(!gorunur(e))continue;if(tr.test(t)||trVar(t))out.add(t);}
 document.querySelectorAll('[placeholder],[title],[aria-label]').forEach(e=>{if(!gorunur(e))return;['placeholder','title','aria-label'].forEach(a=>{const v=e.getAttribute(a);if(v&&(tr.test(v)||trVar(v)))out.add('@'+a+': '+v)})});
 return [...out];})()`;
const bulgu=new Map();
const topla=async(bag)=>{await p.evaluate((L)=>{if(LANG!==L){LANG=L;try{applyLang()}catch(e){}}},L).catch(()=>{});try{const r=await p.evaluate(toplayici);r.forEach(t=>{if(!bulgu.has(t))bulgu.set(t,bag)});}catch(e){if(!global.__e){global.__e=1;console.log('TOPLA ERR',e.message.slice(0,300))}}};
const sifirla=async(pg)=>{await p.evaluate((pg)=>{document.querySelectorAll('.overlay.open,.overlay.show,.modal.open').forEach(x=>x.classList.remove('open','show'));try{closeDrawer&&closeDrawer()}catch(e){};try{showPage(pg)}catch(e){}},pg).catch(()=>{});};
const sayfalar=await p.evaluate(()=>[...document.querySelectorAll('.page')].map(x=>x.id));
const modaller=await p.evaluate(()=>[...document.querySelectorAll('.overlay[id]')].map(x=>x.id));
for(const pg of (process.env.SKIPPAGES?[]:sayfalar)){
  const id=pg.replace('pg-','');
  await p.evaluate((id)=>{try{showPage(id)}catch(e){}},id);await p.waitForTimeout(400);
  await topla('page:'+id);
  for(let r=0;r<2;r++){await p.evaluate((pg)=>{const r=document.getElementById(pg);[...r.querySelectorAll('[onclick^="toggle"],[onclick*="Toggle"],[onclick^="yenToggle"],.chev-btn,.odeme-card[onclick],.gg-card[onclick],.kart-acc-bas')].slice(0,40).forEach(e=>{try{e.click()}catch(x){}})},pg).catch(()=>{});await p.waitForTimeout(250);await topla('expand:'+id);}
  const n=await p.evaluate((pg)=>{const r=document.getElementById(pg);return [...r.querySelectorAll('button,[onclick],.btn,summary')].filter(e=>e.offsetWidth&&!/cikis|logout|reload|signOut|cycleLang|setLang/i.test(e.getAttribute('onclick')||'')).length},pg);
  for(let i=0;i<Math.min(n,70);i++){
    await p.evaluate(({pg,i})=>{const r=document.getElementById(pg);const l=[...r.querySelectorAll('button,[onclick],.btn,summary')].filter(e=>e.offsetWidth&&!/cikis|logout|reload|signOut|cycleLang|setLang/i.test(e.getAttribute('onclick')||''));try{l[i]&&l[i].click()}catch(e){}},{pg,i}).catch(()=>{});
    await p.waitForTimeout(120);await topla('click:'+id+'#'+i);
    const alt=await p.evaluate(()=>{const o=[...document.querySelectorAll('.overlay.open,.overlay.show')].pop();return o?[...o.querySelectorAll('button,[onclick],summary')].filter(e=>e.offsetWidth&&!/closeModal|cikis|logout|cycleLang/.test(e.getAttribute('onclick')||'')).length:0}).catch(()=>0);
    for(let j=0;j<Math.min(alt,14);j++){
      await p.evaluate(({pg,i,j})=>{const o=[...document.querySelectorAll('.overlay.open,.overlay.show')].pop();const l=[...o.querySelectorAll('button,[onclick],summary')].filter(e=>e.offsetWidth&&!/closeModal|cikis|logout|cycleLang/.test(e.getAttribute('onclick')||''));try{l[j]&&l[j].click()}catch(e){}},{pg,i,j}).catch(()=>{});
      await p.waitForTimeout(100);await topla('click2:'+id+'#'+i+'.'+j);
      await p.evaluate(({pg,i})=>{document.querySelectorAll('.overlay.open,.overlay.show').forEach(x=>x.classList.remove('open','show'));const r=document.getElementById(pg);const l=[...r.querySelectorAll('button,[onclick],.btn,summary')].filter(e=>e.offsetWidth&&!/cikis|logout|reload|signOut|cycleLang|setLang/i.test(e.getAttribute('onclick')||''));try{l[i]&&l[i].click()}catch(e){}},{pg,i}).catch(()=>{});
      await p.waitForTimeout(100);
    }
    await p.evaluate((id)=>{document.querySelectorAll('.overlay.open,.overlay.show').forEach(x=>x.classList.remove('open','show'));try{showPage(id)}catch(e){}},id).catch(()=>{});
  }
}
for(const mod of ['portal','eg']){
  await p.evaluate((mod)=>{try{document.querySelectorAll('.overlay.open').forEach(x=>x.classList.remove('open'));if(mod==='portal'){demoOgrenciSec('o1')}else{testEgOnizle()};document.getElementById('app').style.display='none';}catch(e){}},mod).catch(()=>{});await p.evaluate((L)=>{try{LANG=L;try{localStorage.setItem('appLang',L)}catch(e){};applyLang();}catch(e){}},L).catch(()=>{});await p.waitForTimeout(600);
  const tabs=mod==='portal'?['bilgiler','takvim','odemeler','yoklama','not']:['ogrenciler','siniflar','ozel','gelir'];
  for(const tb of tabs){
    await p.evaluate(({mod,tb})=>{try{mod==='portal'?portalTab(tb):egTab(tb)}catch(e){}},{mod,tb}).catch(()=>{});await p.waitForTimeout(400);await topla(mod+':'+tb);
    const root=mod==='portal'?'portal-screen':'egitmen-screen';
    const n=await p.evaluate((root)=>[...document.getElementById(root).querySelectorAll('button,[onclick],summary')].filter(e=>e.offsetWidth&&!/cikis|logout|reload|cycleLang/i.test(e.getAttribute('onclick')||'')).length,root).catch(()=>0);
    for(let i=0;i<Math.min(n,60);i++){
      await p.evaluate(({root,i})=>{const l=[...document.getElementById(root).querySelectorAll('button,[onclick],summary')].filter(e=>e.offsetWidth&&!/cikis|logout|reload|cycleLang/i.test(e.getAttribute('onclick')||''));try{l[i]&&l[i].click()}catch(e){}},{root,i}).catch(()=>{});
      await p.waitForTimeout(120);await topla(mod+':'+tb+'#'+i);
      await p.evaluate(({mod,tb})=>{document.querySelectorAll('.overlay.open,.overlay.show').forEach(x=>x.classList.remove('open','show'));try{mod==='portal'?portalTab(tb):egTab(tb)}catch(e){}},{mod,tb}).catch(()=>{});
    }
  }
}
const dogrudan=[["openSonOdemelerModal()"],["openOdemeModal('o1','s1')"],["openOdemeModal('o2','s1')"],["openOdemeDetay('o1','s1')"],["openOdemeDetay('o2','s1')"],["openOgDetay('o1','siniflar')"],["openOgDetay('o1','odemeler')"],["openOgDetay('o2','yoklama')"],["openOgDetay('o3','qr')"],["openKayitIslem('s1','k0')"],["openKayitIslem('s1','k1')"],["openKayitIslem('s2','q0')"],["openOgrenciModal()"],["openOgrenciModal('o1')"]];
for(const [js] of dogrudan){
  await p.evaluate((js)=>{document.querySelectorAll('.overlay.open').forEach(x=>x.classList.remove('open'));try{showPage('anasayfa')}catch(e){};try{eval(js)}catch(e){}},js).catch(()=>{});await p.waitForTimeout(350);await topla('direct:'+js);
  const n=await p.evaluate(()=>{const o=[...document.querySelectorAll('.overlay.open,.overlay.show')].pop();return o?[...o.querySelectorAll('button,[onclick],summary,select')].filter(e=>e.offsetWidth&&!/closeModal|cikis|logout|cycleLang/.test(e.getAttribute('onclick')||'')).length:0}).catch(()=>0);
  for(let i=0;i<Math.min(n,30);i++){
    await p.evaluate(({i})=>{const o=[...document.querySelectorAll('.overlay.open,.overlay.show')].pop();if(!o)return;const l=[...o.querySelectorAll('button,[onclick],summary')].filter(e=>e.offsetWidth&&!/closeModal|cikis|logout|cycleLang/.test(e.getAttribute('onclick')||''));try{l[i]&&l[i].click()}catch(e){}},{i}).catch(()=>{});
    await p.waitForTimeout(120);await topla('direct:'+js+'#'+i);
    await p.evaluate((js)=>{document.querySelectorAll('.overlay.open').forEach(x=>x.classList.remove('open'));try{eval(js)}catch(e){}},js).catch(()=>{});await p.waitForTimeout(150);
  }
}
for(const m of (process.env.SKIPPAGES?[]:modaller)){
  await p.evaluate((m)=>{try{showPage('anasayfa')}catch(e){};document.querySelectorAll('.overlay.open').forEach(x=>x.classList.remove('open'));try{openModal(m)}catch(e){}},m);await p.waitForTimeout(200);await topla('modal:'+m);
  const n=await p.evaluate((m)=>{const r=document.getElementById(m);return [...r.querySelectorAll('button,[onclick],select,summary')].filter(e=>e.offsetWidth).length},m);
  for(let i=0;i<Math.min(n,25);i++){
    await p.evaluate(({m,i})=>{const r=document.getElementById(m);const l=[...r.querySelectorAll('button,[onclick],summary')].filter(e=>e.offsetWidth&&!/closeModal|cikis/.test(e.getAttribute('onclick')||''));try{l[i]&&l[i].click()}catch(e){}},{m,i}).catch(()=>{});
    await p.waitForTimeout(100);await topla('modalclick:'+m+'#'+i);
    await p.evaluate((m)=>{document.querySelectorAll('.overlay.open').forEach(x=>x.classList.remove('open'));try{openModal(m)}catch(e){}},m).catch(()=>{});
  }
}
// hamburger
await p.evaluate(()=>{try{openDrawer()}catch(e){}});await p.waitForTimeout(300);await topla('drawer');
DLG.forEach(m=>{if(TR.test(m))bulgu.set('(dialog) '+m,'dialog')});fs.writeFileSync('/tmp/cr-'+L+'.json',JSON.stringify([...bulgu.entries()],null,0));
console.log(L,'bulunan',bulgu.size);
await ctx.close();}
await b.close()})();
