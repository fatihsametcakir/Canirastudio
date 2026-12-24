"""Ders düzeltme Yönetim'e taşındı (Fatih 24 Aralık 16:02; ÖDEME/HAK KURALI → onaya kadar yalnızca test).
1) Kayıt İşlemleri'ndeki 'Hak düzeltme' (+1/−1) kartı kalkar. Ders EKLEME artık yalnızca ödeme ya da hediye dersle.
2) Hamburger → Yönetim → 'Ders Düşme': fazla dersi düşer (önce manuel, sonra ÜCRETLİ paket dersi, en son hediye: Fatih 24 Aralık 17:42; dersSayisiOzel), neden zorunlu,
   öğrenci geçmişine 'Ders Düşüldü' yazılır. Hesapta tek ek: dersleri TAMAMI düşülen ödeme (dersDusum alanlı) zincirde yerini korur;
   canlıya alırken hesap.js yeniden üretilir. Sonuç tam N ders azalmıyorsa hiçbir şey yazılmaz.
   Düşülen dersin ücreti, düşüldüğü günün dönemine eğitmen hak edişi olarak yazılır (ders başı ücret değişmez).
3) Pasiften aktife alınan öğrencinin dersi 0 değilse geçmişe '−1 Ders Hakkıyla Aktif Edildi' yazılır ve ortada uyarı: sınıf sınıf artı/eksi + 'Dersleri Sıfırla'."""


def _de(s, eski, yeni, n=1):
    assert s.count(eski) == n, (s.count(eski), eski[:90])
    return s.replace(eski, yeni)


BLOK = r"""
<style id="ders-dus-css">
#pg-ders-dus .dd-not{font-size:12.5px;line-height:1.5;color:var(--text2);margin:2px 2px 8px}
#pg-ders-dus .search-wrap{margin-bottom:var(--bosluk,4px)}
#dd-ara{width:100%;box-sizing:border-box;padding:11px 36px;font-size:14px;color:var(--text);background:var(--surface2);border:1.5px solid #d9ac52a6;border-radius:var(--radius-sm)}
#dd-liste{display:flex;flex-direction:column;gap:var(--bosluk,4px)}
.dd-satir{--k:var(--cyan);display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;padding:9px 12px;text-align:left;font:inherit;color:var(--text);cursor:pointer;border:1px solid color-mix(in srgb,var(--k) 35%,transparent);border-left:3px solid var(--k);border-radius:12px;background:color-mix(in srgb,var(--k) 7%,transparent)}
.dd-orta{flex:1;min-width:0}
.dd-ad{font-size:14.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dd-alt{font-size:12px;color:var(--text2);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dd-satir .badge,.dd-uy .badge{flex:none;white-space:nowrap}
.dd-satir .badge,.dd-uy .badge{min-width:66px;justify-content:center;text-align:center;box-sizing:border-box}
.dd-ok{flex:none;width:var(--ok-boy,28px);height:var(--ok-boy,28px);box-sizing:border-box;border-radius:50%;border:1.5px solid color-mix(in srgb,var(--k) 55%,transparent);color:var(--k);display:inline-flex;align-items:center;justify-content:center;font-size:16px;line-height:1}
.dd-kutu{border:1px solid var(--border2);border-radius:12px;background:var(--surface2);padding:10px 12px;margin-bottom:var(--bosluk,4px)}
.dd-say{display:flex;align-items:center;justify-content:center;gap:18px}
.dd-say button{width:46px;height:46px;min-height:0;padding:0;font-size:22px;line-height:1}
.dd-say b{min-width:44px;text-align:center;font-size:28px;font-weight:600;font-variant-numeric:tabular-nums}
.dd-fark{display:flex;justify-content:space-between;gap:10px;font-size:13px;color:var(--text2);padding:3px 0}
.dd-fark b{color:var(--text);font-weight:600;text-align:right}
.dd-et{font-size:12px;color:var(--text2);margin:0 0 6px}
.dd-uy{--k:var(--amber);display:flex;align-items:center;gap:10px;padding:9px 12px;margin-bottom:var(--bosluk,4px);border:1px solid color-mix(in srgb,var(--k) 35%,transparent);border-left:3px solid var(--k);border-radius:12px;background:color-mix(in srgb,var(--k) 8%,transparent)}
</style>
<div class="overlay" id="m-ders-dus"><div class="sheet">
  <div class="sheet-handle"></div>
  <button class="sheet-close" onclick="closeModal('m-ders-dus')">✕</button>
  <div class="sheet-title tek-satir-sigdir" id="dd-baslik" style="padding-bottom:10px;margin-bottom:10px;white-space:nowrap;margin-right:44px;"></div>
  <div id="dd-icerik"></div>
</div></div>
<div class="overlay" id="m-aktif-hak"><div class="confirm-sheet">
  <div class="sheet-handle"></div>
  <div class="tek-satir-sigdir" id="ah-baslik" style="font-size:17px;font-weight:600;margin-bottom:6px;white-space:nowrap;"></div>
  <div id="ah-icerik"></div>
</div></div>
<script id="ders-dus-js">
/* Ders düşme (99zc): fazla ders yalnızca buradan düşülür. Ödemenin ders sayısını azaltır. */
var DD={liste:[],lim:15,sec:null,n:1,mesgul:false};
function ddAd(og){return ((og.ad||'')+' '+(og.soyad||'')).trim();}
function tlDd(n){return Number(n).toLocaleString(LC())+' ₺';}
function ddDers(n){return n+' '+t('ders');}
// Önce bellekte dener; hak tam n azalmıyorsa uygun:false
function dersDusPlan(siId,ogId,n){var p=ddPlan(siId,ogId,n,true);return p&&!p.uygun?ddPlan(siId,ogId,n,false):p;} // önce ücretli paket dersi, sonra hediye; o sırayla tam tutmazsa sondan
function ddPlan(siId,ogId,n,paketOnce){
  var si=S.siniflar.find(function(x){return x.id===siId;}),k=si&&(si.kayitlar||[]).find(function(x){return x.ogrenciId===ogId;});
  if(!k||k.tip!=='paket')return null;
  var once=hesaplaKayit(ogId,siId);n=Math.floor(Number(n));
  if(!once||!(n>=1)||n>(once.hak||0))return null;
  var man=Math.min(n,Math.max(0,once.manuel||0)),kal=n-man,bugun=bugunTarih(),eskiK=si.kayitlar,eskiO=S.odemeler,ods=[],sonra=null,ucret=0,hed=0;
  var kayitlar=!man?eskiK:eskiK.map(function(x){return x!==k?x:Object.assign({},x,{manuelHak:(x.manuelHak||0)-man,manuelGecmis:(x.manuelGecmis||[]).concat([{tur:'cikar',adet:-man,tarih:bugun,zaman:Date.now(),sinifId:siId,sinifAdi:si.ad,ekleyen:onayKendiEposta()||null}])});});
  try{
    si.kayitlar=kayitlar;
    var sira=hesaplaOdemeDersTarihleri(ogId,siId).slice().reverse();if(paketOnce)sira=sira.filter(function(x){return !x.od.hediye;}).concat(sira.filter(function(x){return x.od.hediye;}));
    sira.forEach(function(x){
      if(kal<=0)return;
      var al=Math.min(kal,x.tarihler.filter(function(d){return d>=bugun;}).length);if(!al)return;if(x.od.hediye)hed+=al;
      ucret+=(x.od.tutar||0)*al/(x.tarihler.length+(x.dusum?x.dusum.length:0));ods.push({id:x.od.id,al:al,yeni:x.tarihler.length+((x.od.iade&&x.od.iade.ders)||0)-al});kal-=al;
    });
    S.odemeler=eskiO.map(function(o){var p=ods.find(function(q){return q.id===o.id;});return p?Object.assign({},o,{dersSayisiOzel:p.yeni,dersDusum:(o.dersDusum||[]).concat([{adet:p.al,tarih:bugun}])}):o;});
    sonra=hesaplaKayit(ogId,siId);
  }finally{si.kayitlar=eskiK;S.odemeler=eskiO;}
  return {si:si,k:k,n:n,man:man,once:once,sonra:sonra,kayitlar:kayitlar,ods:ods,hed:hed,ucret:Math.round(ucret),uygun:kal===0&&!!sonra&&(sonra.hak||0)===once.hak-n&&!(sonra.borc>0)};
}
async function dersDusYaz(siId,ogId,n,neden){
  var p=dersDusPlan(siId,ogId,n);if(!p||!p.uygun)throw new Error(L3('ders sayısı tutmadı, hiçbir şey değiştirilmedi','the count did not match, nothing was changed','число уроков не сошлось, ничего не изменено'));
  var geri=[],kim=onayKendiEposta()||null;
  try{
    for(var i=0;i<p.ods.length;i++){
      var q=p.ods[i],o=S.odemeler.find(function(z){return z.id===q.id;});
      var ek={dersSayisiOzel:q.yeni,dersDusum:(o.dersDusum||[]).concat([{adet:q.al,tarih:bugunTarih(),zaman:Date.now(),kim:kim,neden:neden}])};
      await db.collection('odemeler').doc(q.id).update(ek);
      geri.push([q.id,{dersSayisiOzel:o.dersSayisiOzel!=null?o.dersSayisiOzel:null,dersDusum:o.dersDusum||null}]);q.ek=ek;
    }
    if(p.man)await db.collection('siniflar').doc(siId).update({kayitlar:p.kayitlar});
  }catch(e){for(var j=0;j<geri.length;j++){try{await db.collection('odemeler').doc(geri[j][0]).update(geri[j][1]);}catch(_){}}throw e;}
  S.odemeler=S.odemeler.map(function(o){var q=p.ods.find(function(z){return z.id===o.id;});return q?Object.assign({},o,q.ek):o;});
  if(p.man)p.si.kayitlar=p.kayitlar;
  var ok=await ogrenciOlayEkle(ogId,siId,p.si.ad,'ders_dusuldu',null,null,Object.assign({dusum:{adet:n,once:p.once.hak,sonra:p.sonra.hak||0,neden:neden,paket:n-p.man-p.hed,hediye:p.hed}},p.man?{manuel:{tur:'cikar',adet:-p.man}}:{}));
  if(!ok)showToast(L3('Ders düşüldü ama geçmişe yazılamadı','Lessons removed but not written to history','Уроки списаны, но не записаны в историю'),'error');
  _poll('odemeler');_poll('siniflar');
  return p;
}
function ddTur(p){var u=p.n-p.man-p.hed;return [u?u+' '+L3('paket','paid','платных'):'',p.hed?p.hed+' '+L3('hediye','gift','подарочных'):'',p.man?p.man+' '+L3('manuel','manual','ручных'):''].filter(Boolean).join(' + ');}
function dersDusAc(){DD.lim=15;openRaporSayfa('ders-dus','ders_dus_baslik',renderDersDus);}
function renderDersDus(){
  var el=document.getElementById('ders-dus-content');if(!el)return;
  var l=[];
  S.siniflar.forEach(function(si){if((si.durum||'aktif')==='pasif')return;(si.kayitlar||[]).forEach(function(k){
    if(k.tip!=='paket')return;var og=S.ogrenciler.find(function(o){return o.id===k.ogrenciId;});if(!og||(og.durum||'aktif')!=='aktif')return;
    var h=hesaplaKayit(og.id,si.id);if(h&&h.hak>=1)l.push({og:og,si:si,hak:h.hak,donuk:!!k.donduruldu});});});
  l.sort(function(a,b){return b.hak-a.hak||ddAd(a.og).localeCompare(ddAd(b.og),'tr');});DD.liste=l;
  if(!document.getElementById('dd-ara')||el.dataset.dil!==LANG){el.dataset.dil=LANG;
    el.innerHTML='<div class="dd-not">'+L3('Fazla dersi olan öğrenciyi seçin. Ders eklemek için Ödeme Ekle’den hediye ders girin.','Pick the student with extra lessons. To add lessons, enter gift lessons in Add Payment.','Выберите ученика с лишними уроками. Чтобы добавить уроки, внесите подарочные через оплату.')+'</div>'
      +'<div class="search-wrap"><input id="dd-ara" type="text" autocomplete="off" placeholder="'+L3('İsim / telefon ara','Search name / phone','Поиск по имени / телефону')+'" oninput="DD.lim=15;ddListe();toggleClear(\'dd-ara-clear\',this.value)"/><button type="button" class="search-clear" id="dd-ara-clear" aria-label="✕" onclick="document.getElementById(\'dd-ara\').value=\'\';toggleClear(\'dd-ara-clear\',\'\');ddListe()">✕</button><span style="position:absolute;left:11px;top:50%;transform:translateY(-50%);font-size:14px;pointer-events:none;">🔍</span></div><div id="dd-liste"></div>';}
  ddListe();
}
function ddNorm(x){return String(x||'').toLocaleLowerCase('tr').replace(/ı/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'');}
function ddListe(){
  var el=document.getElementById('dd-liste');if(!el)return;
  var q=ddNorm(document.getElementById('dd-ara').value).trim(),r=q.replace(/\D/g,'');
  var l=DD.liste.filter(function(x){return !q||ddNorm(ddAd(x.og)).indexOf(q)>=0||(r.length>=3&&String(x.og.tel||'').replace(/\D/g,'').indexOf(r)>=0);});
  if(!l.length){el.innerHTML='<div class="empty" style="padding:28px 0;"><div class="empty-icon">📋</div><div class="empty-text">'+L3('Dersi olan öğrenci bulunamadı','No student with lessons found','Ученики с уроками не найдены')+'</div></div>';return;}
  el.innerHTML=l.slice(0,DD.lim).map(function(x){var c=x.og.cinsiyet;
    return '<button type="button" class="dd-satir" onclick="dersDusSec(\''+x.si.id+'\',\''+x.og.id+'\')"><span class="dd-orta"><span class="dd-ad og-ad-r '+(c==='e'?'og-ad-e':c==='k'?'og-ad-k':'')+'" style="display:block;">'+waHtmlEsc(ddAd(x.og))+'</span><span class="dd-alt" style="display:block;">'+waHtmlEsc(x.si.ad)+(x.donuk?' · '+t('donduruldu'):'')+'</span></span><span class="badge badge-cyan">'+ddDers(x.hak)+'</span><span class="dd-ok">›</span></button>';}).join('')
    +(l.length>DD.lim?'<button class="btn btn-sm" style="width:100%;" onclick="DD.lim+=30;ddListe()">'+L3('Daha Fazla Göster','Show More','Показать ещё')+' ('+(l.length-DD.lim)+')</button>':'');
}
function dersDusSec(siId,ogId){
  if(!yazabilir('odeme')){showToast(YAZMA_RED_MESAJ,'error');return;}
  DD.sec=[siId,ogId];DD.n=1;var og=S.ogrenciler.find(function(o){return o.id===ogId;}),si=S.siniflar.find(function(x){return x.id===siId;});if(!og||!si)return;
  document.getElementById('dd-baslik').textContent=ddAd(og);
  document.getElementById('dd-icerik').innerHTML='<div class="dd-et">'+waHtmlEsc(si.ad)+'</div>'
    +'<div class="dd-kutu"><div class="dd-et" style="text-align:center;">'+L3('Kaç ders düşülsün?','How many lessons to remove?','Сколько уроков списать?')+'</div><div class="dd-say"><button type="button" class="btn btn-ghost" id="dd-az" aria-label="−" onclick="ddAdet(-1)">−</button><b id="dd-n">1</b><button type="button" class="btn btn-ghost" id="dd-cok" aria-label="+" onclick="ddAdet(1)">+</button></div></div>'
    +'<div class="dd-kutu" id="dd-ozet"></div>'
    +'<div class="field" style="margin-top:8px;"><label for="dd-neden">'+L3('Neden','Reason','Причина')+'</label><input id="dd-neden" type="text" maxlength="120" autocomplete="off" placeholder="'+L3('Örn. fazla ders yazılmış','E.g. extra lesson was entered','Напр. записан лишний урок')+'"/></div>'
    +'<button class="btn btn-accent" id="dd-kaydet" style="width:100%;padding:13px;margin-top:8px;" onclick="dersDusKaydet()"></button>';
  ddAdet(0);openModal('m-ders-dus');
}
function ddAdet(d){
  var s=DD.sec,h=hesaplaKayit(s[1],s[0]),mx=(h&&h.hak)||0;DD.n=Math.max(1,Math.min(mx,DD.n+d));
  var p=dersDusPlan(s[0],s[1],DD.n),b=function(x,hak){return ddDers(hak)+(hak>0?' · '+bitisKisa(x.bitisTarih):'');};
  document.getElementById('dd-n').textContent=DD.n;document.getElementById('dd-az').disabled=DD.n<=1;document.getElementById('dd-cok').disabled=DD.n>=mx;
  document.getElementById('dd-ozet').innerHTML=p&&p.uygun?'<div class="dd-fark"><span>'+L3('Şu an','Now','Сейчас')+'</span><b>'+b(p.once,p.once.hak)+'</b></div><div class="dd-fark"><span>'+L3('Yeni','After','Станет')+'</span><b style="color:var(--amber);">'+b(p.sonra,p.sonra.hak||0)+'</b></div>'+'<div class="dd-fark"><span>'+L3('Düşecek ders','Removed from','Спишется')+'</span><b>'+ddTur(p)+'</b></div>'+(p.ucret?'<div class="dd-et" style="margin:6px 0 0;line-height:1.45;">'+L3('Düşülen dersin ücreti ('+tlDd(p.ucret)+') bugünün dönemine, eğitmen hak edişine yazılır.','The fee for the removed lessons ('+tlDd(p.ucret)+') is credited to the instructor for today’s period.','Оплата списанных уроков ('+tlDd(p.ucret)+') засчитывается педагогу в текущем периоде.')+'</div>':'')
    :'<div class="dd-fark"><span>'+L3('Bu sayıda ders düşülemiyor.','This many lessons cannot be removed.','Столько уроков списать нельзя.')+'</span></div>';
  var k=document.getElementById('dd-kaydet');k.disabled=!(p&&p.uygun);k.textContent=L3(DD.n+' Ders Düş','Remove '+DD.n+' Lesson'+(DD.n>1?'s':''),'Списать уроков: '+DD.n);
}
function dersDusKaydet(){
  var s=DD.sec,neden=document.getElementById('dd-neden').value.trim();
  if(!neden){showToast(L3('Neden yazın','Enter a reason','Укажите причину'),'error');document.getElementById('dd-neden').focus();return;}
  var p=dersDusPlan(s[0],s[1],DD.n);if(!p||!p.uygun)return;
  var og=S.ogrenciler.find(function(o){return o.id===s[1];});
  confirm_(L3('Ders Düşülsün mü?','Remove Lessons?','Списать уроки?'),ddAd(og)+' · '+p.si.ad+'\n'+ddDers(p.once.hak)+' → '+ddDers(p.sonra.hak||0),async function(){
    if(DD.mesgul)return;DD.mesgul=true;setSyncing(true);
    try{await dersDusYaz(s[0],s[1],p.n,neden);closeModal('m-ders-dus');renderAll();renderDersDus();showToast(L3('Ders düşüldü ✓','Lessons removed ✓','Уроки списаны ✓'),'success');}
    catch(e){showToast(L3('Düşülemedi: ','Not removed: ','Не удалось: ')+e.message,'error');}
    setSyncing(false);DD.mesgul=false;
  },false,L3('Ders Düş','Remove','Списать'));
}
/* Pasiften dönen: açık sınıflardaki paket kayıtlarında ders 0 değilse uyarı */
function aktifHakListe(ogId){
  var r=[];S.siniflar.forEach(function(si){if((si.durum||'aktif')==='pasif')return;var k=(si.kayitlar||[]).find(function(x){return x.ogrenciId===ogId;});if(!k||k.tip!=='paket')return;
    var h=hesaplaKayit(ogId,si.id);if(!h)return;var v=h.hak>0?h.hak:-(h.borc||0);if(v)r.push({si:si,v:v});});return r;
}
function aktifHakKaydet(ogId){aktifHakListe(ogId).forEach(function(x){ogrenciOlayEkle(ogId,x.si.id,x.si.ad,'aktif_hak',null,null,{aktifHak:x.v});});} // geçmişe: −1 dersle aktif edildi
function aktifHakUyari(ogId){
  var l=aktifHakListe(ogId),og=S.ogrenciler.find(function(o){return o.id===ogId;});if(!l.length||!og)return false;
  var arti=l.some(function(x){return x.v>0;}),eksi=l.some(function(x){return x.v<0;});
  document.getElementById('ah-baslik').textContent='⚠ '+L3('Ders Sayısı 0 Değil','Lessons Are Not 0','Число уроков не 0');
  document.getElementById('ah-icerik').innerHTML='<div class="dd-not" style="font-size:13px;line-height:1.5;color:var(--text2);margin-bottom:10px;"><b style="color:var(--text);">'+waHtmlEsc(ddAd(og))+'</b> '+L3('aktife alındı. Pasiften dönenin dersi 0 olmalı.','is active again. A returning student should have 0 lessons.','снова активен. У вернувшегося должно быть 0 уроков.')+'</div>'
    +l.map(function(x){return '<div class="dd-uy" style="--k:var('+(x.v>0?'--amber':'--accent')+')"><span class="dd-orta"><span class="dd-ad tek-satir-sigdir" style="display:block;">'+waHtmlEsc(x.si.ad)+'</span></span><span class="badge '+(x.v>0?'badge-amber':'badge-red')+'">'+(x.v>0?'+':'−')+ddDers(Math.abs(x.v))+'</span></div>';}).join('')
    +'<div class="dd-not" style="font-size:12.5px;line-height:1.5;color:var(--text2);margin-top:8px;">'+L3('Ders hakkı hatalıysa düzeltin: ','If this is wrong, correct it: ','Если число неверно, исправьте: ')+[eksi?L3('eksik ders için hediye ders ekleyin','add gift lessons for missing ones','недостающие добавьте как подарочные'):'',arti?L3('fazla dersi düşün','remove the extra lessons','лишние спишите'):''].filter(Boolean).join(', ')+'.</div>'
    +(arti?'<button class="btn btn-amber" style="width:100%;padding:13px;margin-top:10px;" onclick="aktifHakSifirla(\''+ogId+'\')">'+L3('Dersleri Sıfırla','Reset Lessons','Обнулить уроки')+'</button>':'')
    +'<button class="btn btn-ghost" style="width:100%;padding:13px;margin-top:8px;" onclick="closeModal(\'m-aktif-hak\')">'+(arti?L3('Böyle Kalsın','Keep As Is','Оставить так'):L3('Tamam','OK','Хорошо'))+'</button>';
  openModal('m-aktif-hak');return true;
}
async function aktifHakSifirla(ogId){
  if(!yazabilir('odeme')){showToast(YAZMA_RED_MESAJ,'error');return;}
  if(DD.mesgul)return;DD.mesgul=true;setSyncing(true);
  try{var l=aktifHakListe(ogId).filter(function(x){return x.v>0;});for(var i=0;i<l.length;i++)await dersDusYaz(l[i].si.id,ogId,l[i].v,L3('Pasiften dönüş','Returned from inactive','Возврат из неактивных'));
    showToast(L3('Dersler sıfırlandı ✓','Lessons reset ✓','Уроки обнулены ✓'),'success');}
  catch(e){showToast(L3('Sıfırlanamadı: ','Not reset: ','Не удалось: ')+e.message,'error');}
  setSyncing(false);DD.mesgul=false;closeModal('m-aktif-hak');renderAll();try{kayitIslemAcikysaYenile();renderOgDetay();}catch(e){}
}
</script>
</body>
</html>"""


def uygula(s):
    # 1) eski +1/−1 kartı ve onayı kalkar
    i = s.index('    <div class="ki-kart" id="ki-hak-kart">')
    j = s.index("    <div class=\"ki-kart\">\n      <div class=\"ki-baslik\">${L3('Kayıt türü'", i)
    assert j - i < 1600
    s = s[:i] + s[j:]
    i = s.index("function hakDuzeltOnay(n){")
    j = s.index("async function hakEkle(n){", i)
    assert j - i < 500
    s = s[:i] + s[j:]
    s = _de(s, "'hakEkle','hakDuzeltOnay',", "'hakEkle',")
    s = _de(s, "odeme:['openOdemeModal',", "odeme:['dersDusSec','dersDusKaydet','aktifHakSifirla','openOdemeModal',")
    s = _de(s, "dondur, hak ekle, portal şifre sıfırla", "dondur, portal şifre sıfırla", 2)
    s = _de(s, "freeze, add credits, reset portal password", "freeze, reset portal password")
    s = _de(s, "💳 Ödeme gir/düzenle/sil, iade", "💳 Ödeme gir/düzenle/sil, iade, ders düşme", 2)
    s = _de(s, "`💳 Enter/edit/delete payments, refunds`", "`💳 Enter/edit/delete payments, refunds, remove lessons`")
    s = _de(s, "`💳 Ввод/изменение/удаление платежей, возвраты`", "`💳 Ввод/изменение/удаление платежей, возвраты, списание уроков`")
    # Dersleri TAMAMI düşülen ödeme zincirde yerini korur (0 ders): sonraki gecikme/ödeme oradan sayılır. dersDusum alanı olmayan ödemelerde kod yolu hiç çalışmaz.
    s = _de(s, "    if(dersSayisi<=0)continue; // tamamen iade edilmiş ödeme\n", "    const _bosDus=dersSayisi===0&&!!od.dersDusum; // dersleri elle tamamen düşülmüş\n    if(dersSayisi<=0&&!_bosDus)continue; // tamamen iade edilmiş ödeme\n")
    s = _de(s, "    let donemBitis=nDersSonra(donemBas,dersSayisi);\n", "    if(_bosDus){zincirBitis=toplamBitis=dusBosBitis(donemBas,gecersiz,dateStr);continue;}\n    let donemBitis=nDersSonra(donemBas,dersSayisi);\n")
    s = _de(s, "    if(dersSayisi<=0)continue; // tamamen iade edilmiş ödeme: ders de gelir de yok\n", "    const _bosDus=dersSayisi===0&&!!od.dersDusum;\n    if(dersSayisi<=0&&!_bosDus)continue; // tamamen iade edilmiş ödeme: ders de gelir de yok\n")
    s = _de(s, "    let{liste,sonTarih}=nDersTarihleri(donemBas,dersSayisi);\n", "    const _dus=od.dersDusum?od.dersDusum.flatMap(x=>Array(x.adet||0).fill(x.tarih)):null; // elle düşülen dersler: ücreti düşüldüğü günün dönemine yazılır\n    if(_bosDus){sonuc.push({od:(iadeUygula&&od.iade)?{...od,tutar:(od.tutar||0)-(od.iade.tutar||0)}:od,tarihler:[],dusum:_dus});zincirBitis=dusBosBitis(donemBas,gecersiz,dateStr);continue;}\n    let{liste,sonTarih}=nDersTarihleri(donemBas,dersSayisi);\n")
    s = _de(s, "function hesaplaKayit(ogId,siId,manuelYok){", "function dusBosBitis(bas,gecersizFn,dsFn){ // 0 derslik ödemenin bitişi: başlangıcından önceki son geçerli ders günü\n  let g=0;const d=new Date(bas.getFullYear(),bas.getMonth(),bas.getDate()-7);while(g++<200&&gecersizFn(dsFn(d)))d.setDate(d.getDate()-7);return d;\n}\nfunction hesaplaKayit(ogId,siId,manuelYok){")
    s = _de(s, "{...od,tutar:(od.tutar||0)-(od.iade.tutar||0)}:od,tarihler:liste});", "{...od,tutar:(od.tutar||0)-(od.iade.tutar||0)}:od,tarihler:liste,...(_dus?{dusum:_dus}:{})});")
    # Hak ediş: düşülen dersin ücreti, düşüldüğü günün dönemine/ayına yazılır (Fatih 24 Aralık 17:00). Alan yoksa hesap birebir aynı.
    s = _de(s, "dagilim.forEach(({od,tarihler})=>{\n      if(!tarihler.length)return;", "dagilim.forEach(({od,tarihler,dusum})=>{\n      if(dusum)tarihler=tarihler.concat(dusum);\n      if(!tarihler.length)return;", 2)
    s = _de(s, "hesaplaOdemeDersTarihleri(ogId,si.id,iadeUygula).forEach(({od,tarihler})=>{\n", "hesaplaOdemeDersTarihleri(ogId,si.id,iadeUygula).forEach(({od,tarihler,dusum})=>{\n        if(dusum)tarihler=tarihler.concat(dusum);\n")
    s = _de(s, "hesaplaOdemeDersTarihleri(ogId,si.id).forEach(({od,tarihler})=>{\n      if(!tarihler.length)return;\n      const pay=", "hesaplaOdemeDersTarihleri(ogId,si.id).forEach(({od,tarihler,dusum})=>{\n      if(dusum)tarihler=tarihler.concat(dusum);\n      if(!tarihler.length)return;\n      const pay=")
    # İade: ders başı ücret düşmeden önceki gibi kalır
    s = _de(s, "hesaplaOdemeDersTarihleri(ogId,si.id).forEach(({od,tarihler})=>{\n      if(!tarihler.length)return;\n      const kalan=", "hesaplaOdemeDersTarihleri(ogId,si.id).forEach(({od,tarihler,dusum})=>{\n      if(!tarihler.length)return;\n      const _top=tarihler.length+(dusum?dusum.length:0);\n      const kalan=")
    s = _de(s, "const dersBasi=(od.tutar||0)/tarihler.length;", "const dersBasi=(od.tutar||0)/_top;")
    s = _de(s, "const tutar=kalan===tarihler.length?(od.tutar||0)", "const tutar=kalan===_top?(od.tutar||0)")
    s = _de(s, "odemeTutar:od.tutar||0,toplamDers:tarihler.length,", "odemeTutar:od.tutar||0,toplamDers:_top,")
    # Sınıf değişikliği: düşülen dersin ücreti eski sınıfta kalır
    s = _de(s, "  for(const{od,tarihler} of dagilim){\n    if(od.iade){sonuc.dokunulmayan++;continue;}", "  for(const{od,tarihler,dusum} of dagilim){\n    const _dn=dusum?dusum.length:0;\n    if(_dn&&!od.paketTipi&&!tarihler.length){await db.collection('odemeler').doc(od.id).update({paketTipi:true});const _i=S.odemeler.findIndex(o=>o.id===od.id);if(_i>=0)S.odemeler[_i]={...S.odemeler[_i],paketTipi:true};}\n    if(od.iade){sonuc.dokunulmayan++;continue;}")
    s = _de(s, "    if(!gecmis.length){\n", "    if(!gecmis.length&&!_dn){\n")
    s = _de(s, "Math.round((od.tutar||0)*gecmis.length/tarihler.length);", "Math.round((od.tutar||0)*(gecmis.length+_dn)/(tarihler.length+_dn));")
    # 2) sayfa + menü
    s = _de(s, '<div class="page" id="pg-ozel-saat">', '<div class="page" id="pg-ders-dus">\n  <div id="ders-dus-content"></div>\n</div>\n\n<div class="page" id="pg-ozel-saat">')
    s = _de(s, "const RAPOR_SAYFA_ID_LISTESI=['yedek',", "const RAPOR_SAYFA_ID_LISTESI=['ders-dus','yedek',")
    for a, b in (("Özel Paket Saatleri", "Ders Düşme"), ("Private Package Hours", "Remove Lessons"), ("Часы частных пакетов", "Списание уроков")):
        s = _de(s, "ozel_saat_baslik:'%s'," % a, "ozel_saat_baslik:'%s', ders_dus_baslik:'%s'," % (a, b))
    btn = '        <button class="btn" id="drawerBtnAsistan"'
    s = _de(s, btn, '        <button class="btn" style="width:100%;margin-bottom:10px;background:var(--amberbg);color:var(--amber);border:1px solid #fbbf2445;" onclick="yonetimSayfaAc(dersDusAc)">📋 <span data-i18n="ders_dus_baslik">Ders Düşme</span></button>\n' + btn)
    s = _de(s, " r_onay:['Onay kuralları',", " r_dersdus:['Fazla dersi düzeltir','Corrects extra lessons','Исправляет лишние уроки'],\n r_onay:['Onay kuralları',")
    s = _de(s, "['onayAyarAc','r_onay'],", "['dersDusAc','r_dersdus'],['onayAyarAc','r_onay'],")
    # 3) geçmiş satırı
    s = _de(s, "    const _mo=manuelOlayMetin(g);\n", "    const _mo=g.dusum?{ikon:'−',renk:'var(--accent)',baslik:L3('Ders Düşüldü: −','Lessons Removed: −','Уроки списаны: −')+g.dusum.adet,alt:L3('Kalan ders: ','Lessons left: ','Осталось уроков: ')+g.dusum.once+' → '+g.dusum.sonra+(g.dusum.hediye?' · '+(g.dusum.paket?g.dusum.paket+' '+L3('paket','paid','платных')+' + ':'')+g.dusum.hediye+' '+L3('hediye','gift','подарочных'):'')+(g.dusum.neden?' · '+L3('Neden','Reason','Причина')+': '+g.dusum.neden:'')}:g.olay==='aktif_hak'?{ikon:'⚠',renk:'var(--amber)',baslik:L3((g.aktifHak<0?'−'+-g.aktifHak:'+'+g.aktifHak)+' Ders Hakkıyla Aktif Edildi','Activated With '+(g.aktifHak<0?'−'+-g.aktifHak:'+'+g.aktifHak)+' Lessons','Активирован с уроками: '+(g.aktifHak<0?'−'+-g.aktifHak:'+'+g.aktifHak)),alt:''}:manuelOlayMetin(g);\n")
    s = _de(s, "siniflar:Object.keys(sinif).map(c=>sinif[c]).filter(x=>x.n)}", "siniflar:Object.keys(sinif).map(c=>sinif[c]).filter(x=>x.n>0)}")
    # 4) aktife alınca uyarı
    s = _de(s, "kayitIslemAcikysaYenile();try{renderAll();renderOgDetay();}catch(e){}});\n}\n\n// ── SINIF ──", "kayitIslemAcikysaYenile();try{renderAll();renderOgDetay();}catch(e){}aktifHakKaydet(id);aktifHakUyari(id);});\n}\n\n// ── SINIF ──")
    assert s.rstrip().endswith("</body>\n</html>")
    s = s.rstrip()[:-len("</body>\n</html>")] + BLOK.lstrip("\n") + "\n"
    return s
