
const iptalTutari=g=>iptalOdemeleri(g).reduce((t,o)=>t+o.tutar,0).toLocaleString(LC())+' ₺';
const iptalTurAdi=g=>String(g.olay).startsWith('ozel')?L3('Özel Ders','Private','Частный'):L3('Grup Dersi','Group','Группа');
/* Düzenleme kayıtları (Fatih 28 Aralık 17:17, Hannah: 17,5 ₺ → 17.500 ₺): grup/özel ders ödemesi, özel ders paketi, ders düşme */
const DUZENLE_OLAY=['odeme_duzenlendi','ozel_odeme_duzenlendi','ozel_paket_duzenlendi','ders_dusuldu'];
const duzenlemeMi=g=>DUZENLE_OLAY.includes(g.olay);
const duzenleAdi=g=>g.olay==='ders_dusuldu'?L3('Ders Düşüldü','Lessons Removed','Уроки списаны'):g.olay==='ozel_paket_duzenlendi'?L3('Paket Düzenlendi','Package Edited','Пакет изменён'):L3('Ödeme Düzenlendi','Payment Edited','Платёж изменён');
/* Kayıt, yazanın dilinde durur; ekranda bakanın dilinde gösterilir */
const DZ_SOZ=[['Toplam saat','Total hours','Всего часов'],['Yapılan saat','Hours used','Проведено часов'],['Eğitmen','Instructor','Преподаватель'],['Ders sayısı','Lesson count','Число уроков'],['nakit','Cash','Наличные'],['kart','Card','Карта'],['havale','Bank transfer','Перевод'],['Evet','Yes','Да'],['Hayır','No','Нет'],['Tek ders','Single lesson','Разовый урок'],['Aylık paket','Monthly package','Месячный пакет']];
function dzCevir(m){
  m=String(m==null?'—':m);const s=DZ_SOZ.find(x=>x.includes(m));
  if(LANG!=='tr'&&/^[−-]?\d+ ders$/.test(m))return m.slice(0,-5);
  if(s)return m==='nakit'||m==='kart'||m==='havale'?L3(m[0].toUpperCase()+m.slice(1),s[1],s[2]):L3(...s);
  const k=Object.keys(TRANSLATIONS.tr).find(k=>k.startsWith('onay_a_')&&['tr','en','ru'].some(d=>TRANSLATIONS[d][k]===m));
  return k?t(k):m.replace(/Sınıf dönemi (\d+)/g,(_,n)=>L3('Sınıf dönemi','Class period','Период группы')+' '+n);
}
function duzenleDetay(g){
  if(g.dusum)return [{ad:L3('Kalan ders','Lessons left','Осталось уроков'),eski:String(g.dusum.once),yeni:String(g.dusum.sonra)}];
  return (Array.isArray(g.detay)?g.detay:[]).map(d=>({ad:dzCevir(d.ad),eski:dzCevir(d.eski),yeni:dzCevir(d.yeni)}));
}
const duzenleTutari=g=>{const d=duzenleDetay(g).find(d=>/₺/.test(d.eski)&&/₺/.test(d.yeni));return d?d.yeni:'';};
const duzenleSatir=d=>waHtmlEsc(d.ad)+': <s>'+waHtmlEsc(d.eski)+'</s> → <b>'+waHtmlEsc(d.yeni)+'</b>';
const duzenleNedeni=g=>g.dusum&&g.dusum.neden||'';
function bildirimDuzenleAc(g){
  const og=S.ogrenciler.find(o=>o.id===g.ogrenciId),ad=og?(og.ad+' '+(og.soyad||'')).trim():'—',kisa=k=>k?kisiAdi(k):'—';
  const kim=bildirimBenden(g)?L3('Siz','You','Вы'):kisa(g.kullanici),tt=duzenleTutari(g),ned=duzenleNedeni(g);
  bildirimDetayAc(duzenleAdi(g),bdHero('✎','var(--amber)',tt?waHtmlEsc(tt):duzenleAdi(g),waHtmlEsc(ad)+' · '+iptalTurAdi(g))+
    '<div class="bd-kart">'+duzenleDetay(g).map(d=>bdBilgi('✎',waHtmlEsc(d.ad),'<s style="opacity:.7;">'+waHtmlEsc(d.eski)+'</s> → '+waHtmlEsc(d.yeni))).join('')+
    (g.sinifAdi?bdBilgi('🏫',L3('Sınıf','Class','Группа'),waHtmlEsc(g.sinifAdi)):'')+(ned?bdBilgi('📝',L3('Neden','Reason','Причина'),waHtmlEsc(ned)):'')+
    bdBilgi('👤',L3('Düzenleyen','Edited By','Изменил(а)'),waHtmlEsc(g.talepEden&&!g.onaysiz?kisa(g.talepEden)+' · '+L3('Onaylayan','Approved by','Одобрил(а)')+': '+kim:kim)+(g.olusturma?' · '+new Date(g.olusturma).toLocaleString(LC(),{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}):''))+'</div>');
}
function bildirimIptalAc(g){
  const v=(g.iptal&&g.iptal.veri)||{},og=S.ogrenciler.find(o=>o.id===g.ogrenciId),ad=og?(og.ad+' '+(og.soyad||'')).trim():'—';
  const kim=bildirimBenden(g)?L3('Siz','You','Вы'):g.kullanici?kisiAdi(g.kullanici):'—';
  const ne=g.olay==='ozel_paket_iptal'?L3('Paket İptal Edildi','Package Cancelled','Пакет отменён'):L3('Ödeme İptal Edildi','Payment Cancelled','Платёж отменён');
  bildirimDetayAc(ne,bdHero('✕','var(--accent)','<s>'+iptalTutari(g)+'</s>',waHtmlEsc(ad)+' · '+iptalTurAdi(g))+
    '<div class="bd-kart">'+(g.sinifAdi?bdBilgi('🏫',L3('Sınıf','Class','Группа'),waHtmlEsc(g.sinifAdi)):'')+bdBilgi('📅',L3('Ödeme Tarihi','Payment Date','Дата платежа'),v.tarih?formatDateTamYil(v.tarih):'—')+
    bdBilgi('📝',L3('İptal Nedeni','Reason','Причина отмены'),waHtmlEsc(g.iptal&&g.iptal.neden||'—'))+
    bdBilgi('👤',L3('İptal Eden','Cancelled By','Отменил(а)'),waHtmlEsc(kim)+(g.olusturma?' · '+new Date(g.olusturma).toLocaleString(LC(),{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}):''))+'</div>'+
    '<div style="font-size:12.5px;color:var(--text3);margin-top:8px;">'+L3('Bu tutar gelire dahil değildir.','This amount is not included in income.','Эта сумма не входит в доход.')+'</div>');
}
function bildirimDahaEski(){BLD_ESKI=true;BLD_LIM+=60;try{bildirimlerAc(BILDIRIM_TAB);}catch(e){}}
function bildirimDahaEskiVarMi(tab){
  try{
    const ts=tab==='tumu'?['odeme','ogrenci']:[tab];let n=0;
    ts.forEach(x=>{n+=bildirimOlaylari(x,true).length;});
    if(n>BLD_LIM)return true;
    if(!BLD_ESKI){const _e=BLD_ESKI;BLD_ESKI=true;let m=0;ts.forEach(x=>{m+=bildirimOlaylari(x,true).length;});BLD_ESKI=_e;return m>n;}
  }catch(e){}
  return false;
}
function bildirimYeniSayi(tab){try{const g=bildirimGoruldu(tab);return bildirimOlaylari(tab,true).filter(x=>(x.olusturma||0)>g&&!bildirimBenden(x)).length;}catch(e){return 0;}}
function bildirimHareketHtml(tab){
  const _tm=tab==='tumu',g0=_tm?0:bildirimGoruldu(tab),liste=_tm?bildirimOlaylari('odeme',true).concat(bildirimOlaylari('ogrenci',true)).sort((a,b)=>(b.olusturma||0)-(a.olusturma||0)).slice(0,BLD_LIM):bildirimOlaylari(tab);
  if(!liste.length)return '<div class="empty" style="padding:24px 0;"><div class="empty-text">'+t('bld_yok')+'</div></div>';
  const bilgi={odeme_eklendi:['👥',L3('Grup dersi ödemesi eklendi','Group lesson payment added','Платёж за групповое занятие добавлен'),'var(--green)'],ozel_odeme_eklendi:['🎓',t('olay_ozel_odeme_eklendi'),'var(--cyan)'],ogrenci_eklendi:['🥳',t('olay_ogrenci_eklendi'),'var(--green)'],pasif:['⏸',t('olay_genel_pasif'),'var(--accent)'],dondur:['🥶',t('olay_dondur'),'var(--amber)'],aktif:['✅',t('olay_genel_aktif'),'var(--green)']};
  const _ipt=bildirimIptalHaritasi(),_dzm=bildirimDuzenHaritasi();
  return liste.map(g=>{
    const og=S.ogrenciler.find(o=>o.id===g.ogrenciId),ad=og?(og.ad+' '+(og.soyad||'')).trim():'—',_ip=g.iptal&&bildirimOdemeMi(g),_dz=!_ip&&duzenlemeMi(g),_edildi=!_ip&&_ipt.has(g.id),_dzn=!_ip&&!_dz&&!_edildi&&g.odemeId&&bildirimOdemeMi(g)?_dzm.get(g.odemeId):null;
    const b=_ip?['✕',g.olay==='ozel_paket_iptal'?L3('Paket İptal Edildi','Package Cancelled','Пакет отменён'):L3('Ödeme İptal Edildi','Payment Cancelled','Платёж отменён'),'var(--accent)']:_dz?['✎',duzenleAdi(g),'var(--amber)']:_edildi?[bilgi[g.olay][0],bilgi[g.olay][1],'var(--text3)']:g.olay==='coz'?['▶',donmaCozAd(g),'var(--green)']:bilgi[g.olay]||['•',g.olay,'var(--text3)'],yeni=!bildirimBenden(g)&&(g.olusturma||0)>(_tm?bildirimGoruldu(bildirimOdemeMi(g)?'odeme':'ogrenci'):g0);
    const kim=bildirimBenden(g)?L3('Siz','You','Вы'):g.kullanici?kisiAdi(g.kullanici):'';
    const zaman=g.olusturma?new Date(g.olusturma).toLocaleString(LC(),{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}):'';
    const tik=(bildirimOdemeMi(g)?'bildirimOdemeAc':'bildirimOgrenciAc')+"('"+g.id+"')";
    const _od=bildirimOdemeMi(g),_v=_ip?g.iptal.veri||{}:null,_ch=(_ip?[_v.tarih?formatDate(_v.tarih):'',_v.yontem]:_od&&!_dz&&g.ozet?String(g.ozet).split(' · '):[]).filter(Boolean);
    const _ti=_ch.findIndex(c=>c.indexOf('₺')>=0),_tutar=_ip?iptalTutari(g):_dz?duzenleTutari(g):_ti>=0?_ch.splice(_ti,1)[0]:'';
    const _tip=g.olay==='ozel_odeme_eklendi'?L3('Özel Ders','Private','Частный'):L3('Grup Dersi','Group','Группа');
    const _hp=(m,c)=>'<span class="bld-hp'+(c?' bld-hp-r':'')+'">'+m+'</span>';
    let _h=_ip||_dz?_hp(b[1],1)+_hp(iptalTurAdi(g)):_od?_hp(_tip,1):_hp(b[1],1);
    if(_edildi)_h+='<span class="bld-hp bld-hp-i">'+L3('İptal Edildi','Cancelled','Отменён')+'</span>';
    const _dznT=_dzn&&_dzn.tutar&&_dzn.tutar!==_tutar?_dzn.tutar:'';if(_dzn)_h+='<span class="bld-hp bld-hp-a">'+L3('Düzenlendi','Edited','Изменено')+'</span>';
    if(_od&&g.sinifAdi)_h+=_hp(waHtmlEsc(g.sinifAdi));
    _ch.forEach(c=>{_h+=_hp(waHtmlEsc(c));});
    let _hedEt='';
    if(g.olay==='odeme_eklendi'){ // hediye ödeme: paket mi (dönem) tek ders mi belirt
      const _o=g.odemeId?(S.odemeler||[]).find(x=>x.id===g.odemeId):null;
      const _hd=_o?!!_o.hediye:(_tutar&&parseFloat(String(_tutar).replace(/[^0-9]/g,''))===0);
      if(_hd){
        const _ders=_o&&_o.odTip==='tekders'?(parseInt(_o.dersSayisiOzel,10)||1):0;
        _hedEt='🎁 '+(_o&&_o.hastalik?L3('1 Ders','1 Lesson','1 урок'):_ders?L3('Hediye '+_ders+' Ders','Gift: '+_ders+(_ders>1?' Lessons':' Lesson'),'Подарок: '+_ders+' '+(_ders>1?'урока':'урок')):L3('Hediye Paket','Gift Package','Подарочный пакет'));
      }
    }
    if(g.odemeTarih&&g.odemeTarih>bugunTarih())_h+='<span class="bld-hp bld-hp-a">⏳ '+L3('İleri Tarihli','Future-Dated','Будущая дата')+'</span>';
    return `<div class="portal-not-item${yeni?' bld-yeni':''}" style="cursor:pointer;--k:${b[2]};" onclick="${tik}"><div class="bld-ust"><span class="bld-ik">${b[0]}</span><div class="bld-ad">${waHtmlEsc(ad)}</div>${_tutar?'<div class="bld-tutar">'+(_hedEt?'<span class="bld-hed">'+_hedEt+'</span>':'')+(_ip||_edildi||_dznT?'<s>'+waHtmlEsc(_tutar)+'</s>':waHtmlEsc(_tutar))+'</div>':''}${yeni?'<span class="badge badge-purple" style="font-size:10px;flex:none;">'+t('yeni')+'</span>':''}</div><div class="bld-haplar">${_h}</div>${_ip&&g.iptal.neden?'<div class="bld-neden">'+L3('Neden','Reason','Причина')+': '+waHtmlEsc(g.iptal.neden)+'</div>':''}${_dznT?'<div class="bld-neden">'+L3('Yeni tutar','New amount','Новая сумма')+': <b>'+waHtmlEsc(_dznT)+'</b></div>':''}${_dz?duzenleDetay(g).map(d=>'<div class="bld-neden">'+duzenleSatir(d)+'</div>').join('')+(duzenleNedeni(g)?'<div class="bld-neden">'+L3('Neden','Reason','Причина')+': '+waHtmlEsc(duzenleNedeni(g))+'</div>':''):''}<div class="bld-alt">${zaman}${kim?' · '+waHtmlEsc(kim):''}</div></div>`;
  }).join('')+(bildirimDahaEskiVarMi(tab)?'<button class="btn b-nt bld-eski" onclick="bildirimDahaEski()">'+L3('Daha Eski Bildirimler','Older Notifications','Более ранние уведомления')+'</button>':'');
}
function odSaltOkunur(on){
  const m=document.getElementById('m-odeme');if(!m)return;
  m.classList.toggle('od-salt-okunur',!!on);
  const kayit=document.getElementById('btn-save-od'),sil=document.getElementById('od-edit-sil-row'),iptal=m.querySelector('.form-actions .btn-ghost');
  if(on){
    m.querySelectorAll('input,select,textarea').forEach(e=>{e.disabled=true;});
    if(kayit)kayit.style.display='none';if(sil)sil.style.display='none';if(iptal)iptal.textContent='Kapat';
    const bs=document.getElementById('m-odeme-title');if(bs)bs.textContent='Ödeme Detayı';
  }else{
    if(kayit)kayit.style.display='';if(iptal)iptal.textContent=t('btn_iptal');
  }
}
function bildirimOlay(gid){return (S.ogrenciGecmisi||[]).find(x=>x.id===gid);}
function bildirimDetayAc(baslik,html){document.getElementById('m-bld-detay-title').textContent=baslik;document.getElementById('m-bld-detay-content').innerHTML=html;openModal('m-bld-detay');}
function bildirimSatir(et,deg){return '<div style="display:flex;gap:8px;padding:7px 0;border-bottom:1px solid var(--border2);font-size:13px;"><span style="color:var(--text3);flex:0 0 38%;">'+et+'</span><span style="flex:1;font-weight:600;word-break:break-word;">'+deg+'</span></div>';}
function bildirimOdemeAc(gid){
  const g=bildirimOlay(gid);if(!g)return;
  if(g.iptal){bildirimIptalAc(g);return;}
  if(duzenlemeMi(g)){bildirimDuzenleAc(g);return;}
  {const ip=bildirimIptalHaritasi().get(g.id);if(ip){bildirimIptalAc(ip);return;}} // sonradan iptal edilen ödeme: iptal ayrıntısı
  if(g.olay==='ozel_odeme_eklendi'){bildirimOzelOdemeAc(g);return;}
  let od=g.odemeId?S.odemeler.find(o=>o.id===g.odemeId):null;
  if(!od){
    od=S.odemeler.filter(o=>o.ogrenciId===g.ogrenciId&&(!g.sinifId||o.sinifId===g.sinifId)&&(!g.odemeTarih||o.tarih===g.odemeTarih))
      .sort((a,b)=>Math.abs((a.olusturma||0)-(g.olusturma||0))-Math.abs((b.olusturma||0)-(g.olusturma||0)))[0];
  }
  if(!od){showToast('Ödeme kaydı bulunamadı (silinmiş ya da değiştirilmiş olabilir).','error');return;}
  openOdemeModal(od.ogrenciId,od.sinifId,od.id);
  odSaltOkunur(true);
}
function bdHero(emoji,renk,baslik,alt,sag){
  return '<div class="bd-hero" style="--bd-c:'+renk+';"><div class="bd-emoji">'+emoji+'</div><div style="flex:1;min-width:0;"><div class="bd-hero-baslik">'+baslik+'</div><div class="bd-hero-alt">'+alt+'</div></div>'+(sag||'')+'</div>';
}
function bdBilgi(ikon,et,deg){return '<div class="bd-bilgi"><span class="bd-bilgi-ikon">'+ikon+'</span><div style="min-width:0;flex:1;"><div class="bd-bilgi-et">'+et+'</div><div class="bd-bilgi-deg">'+deg+'</div></div></div>';}
function bildirimOzelOdemeAc(g){
  const og=S.ogrenciler.find(o=>o.id===g.ogrenciId),ad=og?(og.ad+' '+(og.soyad||'')).trim():'—';
  let paket=g.paketId?S.ozelPaketler.find(x=>x.id===g.paketId):null,od=null;
  if(paket)od=ozelPaketOdemeleri(paket).find(o=>o.id===g.odemeId)||null;
  if(!od)for(const pk of S.ozelPaketler.filter(x=>x.ogrenciId===g.ogrenciId)){const o=ozelPaketOdemeleri(pk).find(x=>!g.odemeTarih||x.tarih===g.odemeTarih);if(o){paket=pk;od=o;break;}}
  if(!od||!paket){showToast('Ödeme kaydı bulunamadı (silinmiş ya da değiştirilmiş olabilir).','error');return;}
  const tl=n=>(Number(n)||0).toLocaleString(LC())+' ₺',yontemAd={nakit:'💵 Nakit',kart:'💳 Kart',havale:'🏦 Havale/EFT'};
  const toplam=Number(paket.tutar)||0,odenen=ozelPaketOdenen(paket),kalan=Math.max(0,toplam-odenen),yuzde=toplam>0?Math.min(100,Math.round(odenen/toplam*100)):100;
  bildirimDetayAc('Özel Ders Ödemesi',
    bdHero('🎓','var(--cyan)',tl(od.tutar),waHtmlEsc(ad)+' · '+formatDateTamYil(od.tarih))+
    '<div class="bd-baslik">Ödeme</div><div class="bd-kart">'+bdBilgi('📅','Tarih',formatDateTamYil(od.tarih))+bdBilgi('💰','Yöntem',yontemAd[od.yontem]||od.yontem||'—')+'</div>'+
    '<div class="bd-baslik">Paket</div><div class="bd-kart"><div style="font-size:14px;font-weight:600;">'+fmtSaat(paket.toplamSaat)+' saatlik paket · '+tl(toplam)+'</div>'+
    '<div class="bd-bar"><div style="width:'+yuzde+'%;"></div></div><div style="display:flex;justify-content:space-between;font-size:12.5px;"><span style="color:var(--green);font-weight:600;">Ödenen '+tl(odenen)+'</span><span style="color:'+(kalan>0?'var(--accent)':'var(--text3)')+';font-weight:600;">Kalan '+tl(kalan)+'</span></div></div>');
}
function bildirimOgrenciAc(gid){
  const g=bildirimOlay(gid);if(!g)return;
  const og=S.ogrenciler.find(o=>o.id===g.ogrenciId);
  if(!og){showToast('Öğrenci kaydı bulunamadı (silinmiş olabilir).','error');return;}
  const pasif=(og.durum||'aktif')!=='aktif';
  const siniflar=S.siniflar.filter(s=>(s.kayitlar||[]).some(k=>k.ogrenciId===og.id));
  const ad=(og.ad+' '+(og.soyad||'')).trim();
  const zaman=g.olusturma?new Date(g.olusturma).toLocaleString(LC(),{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'}):'';
  const kim=g.kullanici?kisiAdi(g.kullanici):'';
  const olay={ogrenci_eklendi:['🥳','Yeni öğrenci eklendi','var(--green)'],pasif:['⏸','Pasife alındı','var(--accent)'],dondur:['🥶','Kayıt donduruldu','var(--cyan)'],coz:['▶',donmaCozAd(g),'var(--green)'],aktif:['✅',t('olay_genel_aktif'),'var(--green)']}[g.olay]||['•',g.olay,'var(--text3)'];
  const rozet=pasif?'<span class="badge badge-red">Pasif</span>':'<span class="badge badge-green">Aktif</span>';
  let sinifHtml;
  if(!siniflar.length)sinifHtml='<div class="bd-bos">Henüz bir sınıfa eklenmemiş</div>';
  else sinifHtml=siniflar.map(si=>{
    const k=(si.kayitlar||[]).find(x=>x.ogrenciId===og.id);let h=null;try{h=hesaplaKayit(og.id,si.id);}catch(e){}
    const dnd=!!(k&&k.donduruldu),paketMi=!!(k&&k.tip==='paket'&&h);
    return '<div class="bd-kart bd-sinif"><div style="display:flex;align-items:center;gap:8px;"><div style="flex:1;min-width:0;"><div style="font-size:14px;font-weight:700;">'+waHtmlEsc(si.ad)+'</div><div style="font-size:12px;color:var(--text3);">'+waHtmlEsc(si.gun||'')+(si.saat?' · '+waHtmlEsc(si.saat):'')+'</div></div>'
      +(dnd?'<span class="badge badge-cyan">🥶 Donduruldu</span>':'')+'<span class="badge '+(paketMi?'badge-green':'badge-purple')+'">'+(paketMi?'Paket':'Tek ders')+'</span></div>'
      +(paketMi?'<div class="bd-hak"><span class="bd-hak-sayi">'+hakGoster(h,h.hak)+'</span><span style="font-size:12.5px;color:var(--text2);"> ders kaldı</span>'+(dnd?'':'<div style="font-size:12px;color:var(--text3);margin-top:2px;">'+bitisCumle(h.bitisTarih)+'</div>')+'</div>':'')+'</div>';
  }).join('');
  bildirimDetayAc('Öğrenci Bilgisi',
    bdHero(olay[0],olay[2],olay[1],(zaman||'')+(kim?' · '+waHtmlEsc(kim):'')) +
    '<div class="bd-kimlik"><div style="flex:1;min-width:0;"><div class="bd-ad">'+waHtmlEsc(ad)+'</div></div>'+rozet+'</div>'+
    '<div class="bd-kart">'+bdBilgi('📞','Telefon',og.tel?'<a href="tel:'+waHtmlEsc(og.tel)+'" style="color:inherit;text-decoration:none;">'+waHtmlEsc(og.tel)+'</a>':'<span style="color:var(--text3);font-weight:400;">Girilmemiş</span>')+(og.not?bdBilgi('📝','Not',waHtmlEsc(og.not)):'')+'</div>'+
    '<div class="bd-baslik">Kayıtlı sınıflar</div>'+sinifHtml);
}
function notifBadgeGuncelle(){
  sifreTalepBasla();const sayi=stBekleyen().length+_NOTIF_N+_NOTIF_B+_NOTIF_O+bildirimYeniSayi('odeme')+bildirimYeniSayi('ogrenci'),badge=document.getElementById('notif-badge');
  if(badge){const _bd=sayi>0?'flex':'none',_bt=String(sayi>9?'9+':sayi);if(badge.style.display!==_bd)badge.style.display=_bd;if(badge.textContent!==_bt)badge.textContent=_bt;}
  const _nb=document.getElementById('notif-btn');if(_nb)_nb.classList.toggle('notif-yanip',sayi>0);
}

function bildirimlerAcBas(){
  let tab='notlar';
  if(stBekleyen().length)tab='onay';
  else if(bildirimYeniSayi('odeme')+bildirimYeniSayi('ogrenci')>0)tab='tumu';
  else if(_NOTIF_N+_NOTIF_B>0)tab='notlar';
  else if(_NOTIF_O>0)tab='onay';
  else if(bildirimYeniSayi('odeme')>0)tab='odeme';
  else if(bildirimYeniSayi('ogrenci')>0)tab='ogrenci';
  bildirimlerAc(tab);
}
function closeDrawerIfOpen(){const d=document.getElementById('drawer');if(d&&d.classList.contains('open')&&typeof drawerKapat==='function')drawerKapat(true);}
async function bildirimlerAc(tab){
  if(typeof tab==='string')BILDIRIM_TAB=tab;
  const tumNotlar=await fsTumBelgeler('ogrenci_notlar');
  const notlar=tumNotlar.filter(n=>!n.okundu&&!n.arsiv)
    .sort((a,b)=>b.olusturma-a.olusturma).slice(0,50);
  let bekleyenBasvuru=0;
  try{bekleyenBasvuru=(await fsTumBelgeler('kayit_basvurulari')).filter(b=>(b.durum||'beklemede')==='beklemede').length;}catch(e){}
  const basvuruKart=bekleyenBasvuru?`<div class="portal-not-item" style="--k:var(--amber);cursor:pointer;" onclick="closeModal('m-bildirimler');drawerSayfaAc('kayit-taslak',{textContent:'📝 Kayıt Formu'})"><div style="display:flex;align-items:center;gap:8px;"><div style="font-size:13px;font-weight:600;flex:1;">📥 ${bekleyenBasvuru} yeni kayıt başvurusu bekliyor</div><span class="badge badge-purple" style="font-size:10px;">${t('yeni')}</span><span style="color:var(--text3);">›</span></div><div style="font-size:12px;color:var(--text2);margin-top:4px;">Kayıt Formu sayfasında incelemek için dokunun.</div></div>`:'';

  let html=basvuruKart;
  if(!notlar.length&&!bekleyenBasvuru){
    html='<div class="empty" style="padding:24px 0;"><div class="empty-text">Okunmamış mesaj yok ✓</div></div>';
  } else {
    html+=notlar.map(n=>`<div class="portal-not-item${!n.okundu?' bld-yeni':''}" style="${!n.okundu?'--k:var(--purple);':''}">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
        <div style="font-size:13px;font-weight:600;flex:1;">${waHtmlEsc(n.ad)}</div>
        ${!n.okundu?`<span class="badge badge-purple" style="font-size:10px;">${t('yeni')}</span>`:''}
        <span style="font-size:11px;color:var(--text3);">${formatDate(n.tarih)}</span>
      </div>
      <div style="font-size:13px;color:var(--text2);line-height:1.5;">${waHtmlEsc(n.mesaj)}</div>
      <div class="bld-ok"><button class="btn b-nt" onclick="ogrMesajOkundu('${n.id}')">✓ Okundu</button></div>
    </div>`).join('');
  }

  const okunmamis=notlar.filter(n=>!n.okundu).length;
  const ust=okunmamis?`<button class="btn b-dk" style="width:100%;margin-bottom:var(--bosluk);" id="bildirim-okundu-btn" onclick="bildirimlerOkunduYap()">✓ ${t('okundu_yap')} (${okunmamis})</button>`:'';
  const sekme=(k,ad,n)=>`<button class="btn btn-sm" style="flex:1;${BILDIRIM_TAB===k?'background:var(--accent);color:#fff;':'background:var(--surface2);color:var(--text2);'}" onclick="bildirimlerAc('${k}')">${ad}${n>0?'<span class="bld-n">'+n+'</span>':''}</button>`;
  const sekmeler=`<div class="bld-sekmeler" style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:12px;"><div style="display:flex;gap:4px;flex:1 1 100%;">${sekme('tumu',L3('Tümü','All','Все'),bildirimYeniSayi('odeme')+bildirimYeniSayi('ogrenci'))}${sekme('odeme',t('bld_odemeler'),bildirimYeniSayi('odeme'))}${sekme('ogrenci',t('bld_ogrenciler'),bildirimYeniSayi('ogrenci'))}</div><div style="display:flex;gap:4px;flex:1 1 100%;">${sekme('notlar',t('ogrenci_notlari'),_NOTIF_N+_NOTIF_B)}${sekme('onay',t('onay_bildirimleri'),_NOTIF_O+stBekleyen().length)}</div><div style="display:flex;gap:4px;flex:1 1 100%;">${sekme('bekleyenlerim',t('onay_bekleyenler'),ONAY_LISTE.filter(x=>x.durum==='bekliyor'&&x.talepEden===onayKendiEposta()).length)}${sekme('onaygecmis',t('onay_gecmisi'),0)}</div></div>`;
  let icerik=ust+html+'<button class="btn b-nt" style="width:100%;min-height:48px;margin-top:var(--bosluk,4px);" onclick="ogrMesajSayfaAc()">Tüm öğrenci mesajlarını yönet ›</button>';
  if(BILDIRIM_TAB==='onay'){const st=sifreTalepHtml(),o=await onayPanelHtml();icerik=st+(st&&!ONAY_LISTE.length?'':o);}
  if(BILDIRIM_TAB==='onaygecmis'){const st=sifreTalepGecmisHtml(),o=await onayGecmisiHtml();icerik=st+(st&&!ONAY_LISTE.some(x=>x.durum!=='bekliyor')?'':o);}
  if(BILDIRIM_TAB==='bekleyenlerim')icerik=await onayBekleyenlerimHtml();
  if(BILDIRIM_TAB==='odeme'||BILDIRIM_TAB==='ogrenci'||BILDIRIM_TAB==='tumu'){icerik=(BILDIRIM_TAB==='tumu'?sifreTalepHtml():'')+bildirimHareketHtml(BILDIRIM_TAB);}
  document.getElementById('bildirimler-sayfa-content').innerHTML=sekmeler+icerik;
  if(PAGE!=='bildirimler'){ // modal yerine tam ekran sayfa olarak aç (geri → önceki ekran)
    closeDrawerIfOpen();
    PREV_PAGE=PAGE;PAGE='bildirimler';showPage('bildirimler');setTopbar(true,t('bildirimler_baslik'));
    const fab=document.getElementById('mainFab');if(fab)fab.style.display='none';
    window.scrollTo(0,0);
  }
  if(BILDIRIM_TAB==='odeme'||BILDIRIM_TAB==='ogrenci'){bildirimGoruldu_isaretle(BILDIRIM_TAB);notifBadgeGuncelle();}
  if(BILDIRIM_TAB==='tumu'){bildirimGoruldu_isaretle('odeme');bildirimGoruldu_isaretle('ogrenci');notifBadgeGuncelle();} // bu kullanıcı için okundu; diğerlerinde kalır
}
async function bildirimlerOkunduYap(){
  const btn=document.getElementById('bildirim-okundu-btn');if(btn)btn.disabled=true;
  try{
    const tum=await fsTumBelgeler('ogrenci_notlar');
    const okunmayan=tum.filter(n=>!n.okundu);
    if(okunmayan.length){
      const batch=db.batch();
      okunmayan.forEach(n=>batch.update(db.collection('ogrenci_notlar').doc(n.id),{okundu:true}));
      await batch.commit();
    }
    _NOTIF_N=0;notifBadgeGuncelle();
    bildirimlerAc();
    toastGoster('✓ '+t('okundu_yapildi'));
  }catch(e){alert(t('hata')+': '+e.message);if(btn)btn.disabled=false;}
}
function notiOkundu(id,el){
  el.style.setProperty('--k','var(--sade-g)');el.classList.remove('bld-yeni');const yeni=el.querySelector('.badge-purple');if(yeni)yeni.remove();
  db.collection('ogrenci_notlar').doc(id).update({okundu:true}).catch(()=>{});
}

// Görünür yükseklik (iOS adres çubuğu / klavye): 1vh yerine --vh kullanılır
(function(){
  function vhAyarla(){try{const h=(window.visualViewport&&window.visualViewport.height)||window.innerHeight;document.documentElement.style.setProperty('--vh',(h/100)+'px');}catch(e){}}
  vhAyarla();
  window.addEventListener('resize',vhAyarla);window.addEventListener('orientationchange',vhAyarla);
  if(window.visualViewport){window.visualViewport.addEventListener('resize',vhAyarla);}
  // Klavye açılınca odaklanan alan pencerenin içinde görünür kalsın
  document.addEventListener('focusin',e=>{
    const el=e.target;
    if(!el||!el.closest||!el.matches||!el.matches('input,select,textarea'))return;
    if(!el.closest('.overlay.open'))return;
    setTimeout(()=>{try{el.scrollIntoView({block:'center',behavior:'smooth'});}catch(_){}},350);
  });
})();

// Başlangıç
applyLang();
giderAyarlariniOnbellekleYukle();
waSablonYukle();
temaUygula(AKTİF_TEMA); // Kayıtlı temayı uygula
// Oturum denetimi hemen yapılır (giriş ekranı görünüp kaybolmasın); veri ve ekran çizimi ise sayfadaki BÜTÜN betikler
// yüklendikten sonra başlar: yavaş ağda veri erken gelip aşağıda tanımlı işlevler yokken çizim yapılırsa 'x is not defined' oluyordu
(function(){
  const hazirOlunca=f=>{if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',f);else f();};
  if(asistanLoginKontrol())hazirOlunca(asistanBaslat);
  else if(egitmenLoginKontrol())hazirOlunca(egitmenBaslat);
  else if(portalLoginKontrol())hazirOlunca(portalOturumBaslat); // yalnızca kendi verisini sunucudan alır, sonra portalı açar
  else if(loginKontrol()){
    document.getElementById('loading').style.display='flex';document.getElementById('app').style.display='none';
    const basla=startListeners;hazirOlunca(()=>{basla();urlYoklamaKontrol();});
  }
})();
// Özel ders saat düşme kontrolünü sayfa görünümünden bağımsız, düzenli aralıklarla da çalıştır
setInterval(()=>{if(!PORTAL_OG_ID&&!_paused&&typeof S!=='undefined'&&S.ozelSeanslar)otOtoDusKontrol();},20000);

// ── PWA KURULUM ────────────────────────────────────────
// Android Chrome'da "Ana ekrana ekle" banner'ı yakala
let pwaInstallPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{
  e.preventDefault();
  pwaInstallPrompt=e;
  // Ayarlar sayfasında buton göster
  const btn=document.getElementById('pwa-install-btn');
  if(btn)btn.style.display='flex';
});
window.addEventListener('appinstalled',()=>{
  pwaInstallPrompt=null;
  const btn=document.getElementById('pwa-install-btn');
  if(btn)btn.style.display='none';
});
function pwaKur(){
  if(pwaInstallPrompt){pwaInstallPrompt.prompt();}
}

// Service Worker — offline cache
if('serviceWorker' in navigator){
  navigator.serviceWorker.register('./sw.js').catch(()=>{});
}

let SO_MUSAIT=[],SO_SECILEN=[];
// ── ORTAK TAŞIMA MANTIĞI ───────────────────────────────
// Hem "Öğrenciler > detay > Sınıfa ekle" hem de "Sınıf > öğrenci > Taşı"
// aynı akışı kullanır: öğrenci eski sınıftan çıkarılır, kaydı yeni sınıfa
// kopyalanır, ödemeler verilmiş/verilmemiş derslere göre eski ve yeni sınıfa
// (eski ve yeni eğitmene) bölünür.
let _TASI_CTX=null;
const TASI_UYARI_METNI=' zaten başka bir sınıfta kayıtlı. Taşırsan kalan dersler ve ödemenin o kısmı yeni sınıfa (yeni eğitmene) geçer; verilmiş derslerin payı eski sınıfta kalır.';
// Öğrenci bu sınıfa başka bir sınıftan taşınmış mı? (aynı gün başka sınıftan çıkış + bu sınıfa giriş kaydı; eski kayıtlarda giriş kaydı yoksa çıkış yeter)
function ogTasinmisMi(ogId,siId){
  try{
    const g=(S.ogrenciGecmisi||[]).filter(e=>e.ogrenciId===ogId);
    const cik=g.filter(e=>e.olay==='cikis'&&e.sinifId&&e.sinifId!==siId);
    if(!cik.length)return false;
    const gir=g.filter(e=>e.olay==='giris'&&e.sinifId===siId);
    return gir.length?gir.some(e=>cik.some(c=>c.tarih===e.tarih)):false;
  }catch(e){return false;}
}
function tuAdimlar(){return '<div class="tu-adim"><div><b>1.</b> Yeni sınıftaki kalan ders sayısını kontrol edin.</div><div><b>2.</b> Yanlışsa ödemeyi düzenleyip ödeme tarihini güncelleyin.</div></div>';}
function tuKiyas(solEt,solSayi,solSinif,sagEt,sagSayi,sagSinif){
  return '<div class="tu-kiyas"><div class="tu-kart"><div class="tu-et">'+solEt+'</div><div class="tu-sayi">'+solSayi+'</div><div class="tu-ders">ders</div><div class="tu-sinif">'+waHtmlEsc(solSinif)+'</div></div>'
    +'<div class="tu-ok">→</div><div class="tu-kart yeni"><div class="tu-et">'+sagEt+'</div><div class="tu-sayi">'+sagSayi+'</div><div class="tu-ders">ders</div><div class="tu-sinif">'+waHtmlEsc(sagSinif)+'</div></div></div>';
}
function tuGoster(renk,ikon,baslik,alt,govde){
  const sh=document.getElementById('tu-sheet');sh.style.setProperty('--tu-c',renk);
  document.getElementById('tu-icerik').innerHTML='<div class="tu-hero"><div class="tu-ikon">'+ikon+'</div><div style="min-width:0;"><div class="tu-baslik">'+baslik+'</div><div class="tu-alt">'+alt+'</div></div></div>'+govde;
  openModal('m-tasima-uyari');
}
function tasimaUyariAc(ogAd,eskiAd,yeniAd,eskiHak,yeniHak){
  const fark=eskiHak!==yeniHak,d=yeniHak-eskiHak;
  tuGoster(fark?'#ff4d4d':'#d9ac52',fark?'⚠':'🔎',fark?'Kalan ders sayısı değişti':'Ders sayısını kontrol edin',waHtmlEsc(ogAd),
    tuKiyas('Taşımadan önce',eskiHak,eskiAd,'Şimdi',yeniHak,yeniAd)
    +'<div class="tu-fark">'+(fark?(d>0?'+':'−')+Math.abs(d)+' ders fark var':'Kalan ders sayısı aynı ✓')+'</div>'+tuAdimlar());
}
// Yeni sınıftaki taşınmış ödemenin ℹ düğmesi: uyarıyı tekrar gösterir (veriye dokunmaz)
function tasimaBilgiAc(odId){
  const od=S.odemeler.find(o=>o.id===odId);if(!od)return;
  const og=S.ogrenciler.find(o=>o.id===od.ogrenciId),si=S.siniflar.find(s=>s.id===od.sinifId);
  let h=null;try{h=hesaplaKayit(od.ogrenciId,od.sinifId);}catch(e){}
  tuGoster('#d9ac52','ℹ','Taşınmış ödeme',waHtmlEsc(og?(og.ad+' '+(og.soyad||'')).trim():''),
    tuKiyas('Taşımayla geçen',od.dersSayisiOzel!=null?od.dersSayisiOzel:'—',si?si.ad:'','Şu an kalan',h?hakGoster(h,h.hak):'—',si?si.ad:'')
    +(od.not?'<div style="font-size:12px;color:var(--text3);margin-bottom:10px;line-height:1.4;">'+waHtmlEsc(od.not)+'</div>':'')+tuAdimlar());
}
async function ogrenciSinifTasiOrtak(ogId,eskiSiId,yeniSiId,eskiKayitId,ek){
  const eski=S.siniflar.find(s=>s.id===eskiSiId);
  const yeni=sinifBulTum(yeniSiId);
  const _subeArasi=SUBE.liste.length>=2&&!!eski&&!!yeni&&sinifSubeIdsi(eski)!==sinifSubeIdsi(yeni);
  let eskiKayit=eski&&(eski.kayitlar||[]).find(k=>eskiKayitId?k.id===eskiKayitId:k.ogrenciId===ogId);
  if(!eski||!yeni||!eskiKayit)throw new Error('Eski sınıf kaydı bulunamadı');
  let _eskiHak=null;try{const _h0=hesaplaKayit(ogId,eskiSiId);_eskiHak=_h0?_h0.hak:null;
    if(eskiKayit.tip==='paket'&&eskiKayit.manuelHak>0&&_h0&&_h0.manuel>=0&&_h0.manuel<eskiKayit.manuelHak){ // günü geçmiş manueller yeni sınıfta yeniden canlanmasın
      const _kul=eskiKayit.manuelHak-_h0.manuel;
      eskiKayit={...eskiKayit,manuelHak:_h0.manuel,manuelGecmis:[...(eskiKayit.manuelGecmis||[]),{tur:'kullanildi',adet:-_kul,tarih:bugunTarih(),zaman:Date.now(),sinifId:eskiSiId,sinifAdi:eski.ad}]};
    }}catch(e){}
  // Yerel S, ödeme bölme bitene kadar eski durumda kalır (bölme fonksiyonu
  // eski sınıftaki kaydı oradan okur).
  const freshHedef=await db.collection('siniflar').doc(yeniSiId).get();
  const hedefKayitlar=freshHedef.exists?(freshHedef.data().kayitlar||[]):(yeni.kayitlar||[]);
  const eskiKalan=(eski.kayitlar||[]).filter(k=>k.id!==eskiKayit.id);
  // Öğrenci hedef sınıfta zaten kayıtlıysa İKİNCİ kayıt açılmaz (tekrarlı kayıt hak/ödeme hesabını bozuyordu);
  // eski kaydın manuel hakkı mevcut kayda eklenir.
  const _dnm=donmaAktif(ogId,eskiSiId),_dnmIds=donmaKullanim(ogId,eskiSiId).ids,_snE=dersSiniri(eski),_snY=[_snE,dersSiniri(yeni)].sort()[1],_dnmBas=_dnm&&(_dnm.tarih>_snY?_dnm.tarih:_snY),_dnmN=_dnm?Math.max(0,(_dnm.donma.ders||0)-donmaDersSay(eski,_dnm.tarih,_snE)):0,_dnmSon=_dnmN?donmaSonu(yeni,_dnmBas,_dnmN):'';
  if(_dnm){const{donmaBas,donmaSon,..._ky}=eskiKayit;eskiKayit={..._ky,donduruldu:!!_dnmN&&_dnmBas<=bugunTarih(),...(_dnmN?{donmaBas:_dnmBas,donmaSon:_dnmSon}:{})};}
  const hedefYeni=hedefKayitlar.some(k=>k.ogrenciId===eskiKayit.ogrenciId)
    ?hedefKayitlar.map(k=>k.ogrenciId===eskiKayit.ogrenciId?{...k,manuelHak:(k.manuelHak||0)+(eskiKayit.manuelHak||0),manuelGecmis:[...(k.manuelGecmis||[]),...(eskiKayit.manuelGecmis||[])]}:k)
    :[...hedefKayitlar,{...eskiKayit,id:'k'+Date.now()}];
  await db.collection('siniflar').doc(eskiSiId).update({kayitlar:eskiKalan});
  await db.collection('siniflar').doc(yeniSiId).update({kayitlar:hedefYeni});
  await ogrenciOlayEkle(ogId,eskiSiId,eski.ad,'cikis',null,null,_snE>bugunTarih()?{...(ek||{}),dersYapildi:true}:ek);
  await ogrenciOlayEkle(ogId,yeniSiId,yeni.ad,'giris',null,null,_dnmIds.length?{...(ek||{}),donmaDevir:_dnmIds}:ek);
  if(eskiKayit.manuelHak>0)await ogrenciOlayEkle(ogId,yeniSiId,yeni.ad,'hak_degisti',null,null,{...(ek||{}),ozet:eskiKayit.manuelHak+' manuel ders taşındı: '+eski.ad+' → '+yeni.ad,manuel:{tur:'tasi',adet:eskiKayit.manuelHak,eskiSinifId:eskiSiId,eskiSinif:eski.ad}});
  // Dondurulmuş öğrenci taşınıyorsa dondurma yeni sınıfta da sürsün: dondurma tarihçesi
  // sınıfa bağlı tutulduğundan yeni sınıfa taşıma gününden geçerli bir 'dondur' olayı yazılır
  // (yoksa kayıt "donduruldu" görünür ama dersler saymaya devam eder).
  if((eskiKayit.donduruldu||_dnm)&&!hedefKayitlar.some(k=>k.ogrenciId===eskiKayit.ogrenciId)){
    if(!_dnm)await ogrenciOlayEkle(ogId,yeniSiId,yeni.ad,'dondur',null,null,ek);
    else if(_dnmN>0)await ogrenciOlayEkle(ogId,yeniSiId,yeni.ad,'dondur',null,null,{...(ek||{}),tarih:_dnmBas,donma:{..._dnm.donma,ders:_dnmN,acik:true,son:_dnmSon}});
  }
  const bolSonuc=await ogrenciSinifDegistirOdemeleriBol(ogId,eskiSiId,yeniSiId,_snE,_snY);
  if(_subeArasi){ // öğrenci kartı ortak kalır; hedef şube de kartın şubeleri arasına eklenir
    try{const og0=S.ogrenciler.find(o=>o.id===ogId);const hs=sinifSubeIdsi(yeni);
      if(og0&&Array.isArray(og0.subeIds)&&!og0.subeIds.includes(hs)){const ni=[...og0.subeIds,hs];await db.collection('ogrenciler').doc(ogId).update({subeIds:ni});og0.subeIds=ni;
        const ro=((S_RAW&&S_RAW.ogrenciler)||[]).find(o=>o.id===ogId);if(ro)ro.subeIds=ni;}
    }catch(e){console.warn('subeIds güncellenemedi',e);}
  }
  const iE=S.siniflar.findIndex(x=>x.id===eskiSiId);
  if(iE>=0)S.siniflar[iE]={...S.siniflar[iE],kayitlar:eskiKalan};
  const iH=S.siniflar.findIndex(x=>x.id===yeniSiId);
  if(iH>=0)S.siniflar[iH]={...S.siniflar[iH],kayitlar:hedefYeni};
  _poll('siniflar');_poll('odemeler');
  const tasindiMi=bolSonuc.tasinanTam+bolSonuc.bolunen>0;
  showToast(tasindiMi?'Öğrenci taşındı, kalan ders hakkı da yeni sınıfa geçti ✓':'Öğrenci taşındı ✓','success');
  try{ // taşıma sonrası uyarı: yeni sınıftaki kalan ders sayısını kontrol ettirir (veriye dokunmaz)
    if(tasindiMi&&_eskiHak!==null){const _h1=hesaplaKayit(ogId,yeniSiId);if(_h1){const _og=S.ogrenciler.find(o=>o.id===ogId);tasimaUyariAc(_og?(_og.ad+' '+(_og.soyad||'')).trim():'',eski.ad,yeni.ad,_eskiHak,_h1.hak);}}
  }catch(e){}
}
// Taşıma onay penceresi. ekSecenegi=true ise (öğrenci detayı) "Ek sınıf olarak
// ekle" seçeneği de gösterilir; sınıf içi taşımada gösterilmez.
function tasimaOnayAc(ctx,mevcutlar,ekSecenegi){
  _TASI_CTX=ctx;
  const og=S.ogrenciler.find(o=>o.id===ctx.ogId);
  const hedef=sinifBulTum(ctx.hedefId);
  const _farkliSube=SUBE.liste.length>=2&&hedef&&sinifSubeIdsi(hedef)!==SUBE.aktif;
  document.getElementById('og-ekle-sec-baslik').textContent=(hedef?hedef.ad:'')+(_farkliSube?' ('+subeAdiSinif(hedef)+' şubesi)':'')+(ekSecenegi?' sınıfına ekle':' sınıfına taşı');
  document.getElementById('og-ekle-sec-desc').textContent=txCevir(((og&&og.ad)||'Öğrenci')+TASI_UYARI_METNI)+(_farkliSube?'\n\n⚠ FARKLI ŞUBE: öğrenci '+subeAdiSinif(hedef)+' şubesindeki sınıfa geçecek. Verilmiş dersler bu şubede kalır, kalan dersler ve ödemenin kalan kısmı '+subeAdiSinif(hedef)+' şubesine geçer.':'')+'\n\n'+onayAciklama('ogrenci_tasi');
  document.getElementById('og-ekle-sec-btns').innerHTML=mevcutlar.map(m=>`<button class="btn btn-accent" style="width:100%;padding:13px;" onclick="tasimaOnayKabul('${m.id}')">${m.ad} sınıfından taşı</button>`).join('')
    +(ekSecenegi?`<button class="btn btn-ghost" style="width:100%;padding:13px;border:1px solid var(--border2);" onclick="tasimaOnayKabul(null)">Ek sınıf olarak ekle (ödemeler değişmez)</button>`:'');
  openModal('m-og-ekle-sec');
}
function tasimaOnayKabul(eskiSiId){
  closeModal('m-og-ekle-sec');
  const c=_TASI_CTX;_TASI_CTX=null;
  if(!c)return;
  if(c.kaynak==='sinif')tasiKayitYap(c);
  else ogDetaySinifEkleYap(c.hedefId,eskiSiId||null);
}
// Öğrenci detayından sınıfa ekleme. Öğrenci başka bir sınıfta zaten kayıtlıysa
// bunun TAŞIMA mı yoksa EK SINIF mı olduğu sorulur. Taşıma seçilirse sınıf
// içindeki "Taşı" ile birebir aynı akış çalışır. Ek sınıf seçilirse hiçbir
// ödeme değişmez.
function ogDetaySinifEkle(siId){
  const og=S.ogrenciler.find(o=>o.id===CUR_OG_DETAY);
  if(!og)return;
  if((og.durum||'aktif')!=='aktif'){showToast('Önce öğrenciyi aktif edin','error');return;}
  const si=S.siniflar.find(s=>s.id===siId);
  if(!si)return;
  const mevcutlar=S.siniflar.filter(s=>s.id!==siId&&(s.kayitlar||[]).some(k=>k.ogrenciId===og.id));
  if(!mevcutlar.length){ogDetaySinifEkleYap(siId,null);return;}
  tasimaOnayAc({kaynak:'detay',ogId:og.id,hedefId:siId},mevcutlar,true);
}
async function ogDetaySinifEkleYap(siId,tasinacakSiId){
  const og=S.ogrenciler.find(o=>o.id===CUR_OG_DETAY);
  if(!og)return;
  const si=S.siniflar.find(s=>s.id===siId);
  if(!si)return;
  setSyncing(true);
  try{
    if(!tasinacakSiId){
      const bas=bugunTarih();
      const bit=addDays(bas,28);
      const yeniKayit={id:'k'+Date.now(),ogrenciId:og.id,tip:'paket',hak:4,basTarih:bas,bitisTarih:bit};
      const fresh=await db.collection('siniflar').doc(siId).get();
      const mevcutKayitlar=fresh.exists?(fresh.data().kayitlar||[]):(si.kayitlar||[]);
      const kayitlar=mevcutKayitlar.some(k=>k.ogrenciId===og.id)?mevcutKayitlar:[...mevcutKayitlar,yeniKayit];
      await db.collection('siniflar').doc(siId).update({kayitlar});
      const idx=S.siniflar.findIndex(s=>s.id===siId);
      if(idx>=0)S.siniflar[idx]={...S.siniflar[idx],kayitlar};
      _poll('siniflar');renderAll();renderOgDetay();
      showToast(si.ad+' sınıfına eklendi ✓','success');
    } else {
      await ogrenciTasiOnayaGonder(og.id,tasinacakSiId,siId,null);
    }
  }catch(e){alert('Hata: '+e.message);}
  setSyncing(false);
}
function ogDetaySinifTasi(siId){
  const og=S.ogrenciler.find(o=>o.id===CUR_OG_DETAY);if(!og)return;
  if((og.durum||'aktif')!=='aktif'){showToast('Önce öğrenciyi aktif edin','error');return;}
  const hId=(document.getElementById('ogt-sel-'+siId)||{}).value;
  if(!hId){showToast('Önce taşınacak sınıfı seçin','error');return;}
  const si=S.siniflar.find(s=>s.id===siId);if(!si)return;
  tasimaOnayAc({kaynak:'detay',ogId:og.id,hedefId:hId},[si],false);
}
async function ogDetaySinifSil(siId,kayitId){
  const si=S.siniflar.find(s=>s.id===siId);
  const k=si&&(si.kayitlar||[]).find(x=>x.id===kayitId);
  if(!k)return;
  confirm_('Sınıftan Çıkar',onayMesaji(sinifCikarUyariMetni(k.ogrenciId,siId),'sinif_cikar'),()=>sinifCikarOnayaGonder(siId,k));
}
function soAra(q){
  const liste=document.getElementById('so-liste');
  const filtre=q.trim().toLowerCase();
  const secilenIds=new Set(SO_SECILEN.map(o=>o.id));
  const sonuc=(filtre?SO_MUSAIT.filter(o=>(o.ad+' '+(o.soyad||'')).toLowerCase().includes(filtre)):SO_MUSAIT).filter(o=>!secilenIds.has(o.id));
  if(!sonuc.length){liste.innerHTML='<div style="padding:10px;text-align:center;font-size:13px;color:var(--text3);">'+(SO_MUSAIT.length?'Bulunamadı':'Eklenebilir öğrenci yok')+'</div>';return;}
  liste.innerHTML=sonuc.map(o=>`<div onclick="soSec('${o.id}','${(o.ad+' '+(o.soyad||'')).replace(/'/g,"\'")}')" style="padding:9px 12px;border-radius:6px;cursor:pointer;font-size:14px;" onmouseover="this.style.background='var(--surface3)'" onmouseout="this.style.background=''">${o.ad} ${o.soyad||''}</div>`).join('');
}
function soSec(id,ad){
  if(SO_SECILEN.find(o=>o.id===id))return;
  SO_SECILEN.push({id,ad});
  document.getElementById('so-search').value='';
  soChipsRender();soAra('');
}
function soChipSil(id){SO_SECILEN=SO_SECILEN.filter(o=>o.id!==id);soChipsRender();soAra(document.getElementById('so-search').value);}
function soChipsRender(){
  const el=document.getElementById('so-chips');
  if(!SO_SECILEN.length){el.style.display='none';el.innerHTML='';return;}
  el.style.display='flex';
  el.innerHTML=SO_SECILEN.map(o=>`<div style="display:inline-flex;align-items:center;gap:5px;background:var(--purplebg);border:1px solid #a78bfa40;border-radius:20px;padding:4px 10px;font-size:13px;font-weight:600;color:var(--purple);">${o.ad}<button onclick="soChipSil('${o.id}')" style="background:none;border:none;color:var(--purple);cursor:pointer;font-size:14px;padding:0 0 0 2px;">✕</button></div>`).join('');
}
function tatilEkleAc(){document.getElementById('tatil-tarih').value=bugunTarih();document.getElementById('tatil-ad').value='';openModal('m-tatil');}
async function tatilEkle(){
  const tarih=document.getElementById('tatil-tarih').value;
  const ad=document.getElementById('tatil-ad').value.trim();
  if(!tarih){alert('Tarih seçin.');return;}
  if(S.tatiller.find(t=>t.tarih===tarih)){alert('Bu tarih zaten ekli.');return;}
  setSyncing(true);
  try{
    const result=await db.collection('tatiller').add({tarih,ad:ad||'Tatil',olusturma:Date.now()});
    S.tatiller.push({tarih,ad:ad||'Tatil',id:result.id});
    document.getElementById('tatil-tarih').value='';
    document.getElementById('tatil-ad').value='';
    closeModal('m-tatil');renderTatilListe();renderAll();
  }catch(e){alert('Hata: '+e.message);}
  setSyncing(false);
}
function renderTatilListe(){
  const el=document.getElementById('tatil-liste');
  if(!el)return;
  const sirali=[...S.tatiller].sort((a,b)=>a.tarih.localeCompare(b.tarih));
  if(!sirali.length){el.innerHTML='<div style="font-size:13px;color:var(--text3);text-align:center;padding:8px;">'+t('tatil_gunu_eklenmedi')+'</div>';return;}
  el.innerHTML=sirali.map(tt=>{
    const d=new Date(tt.tarih+'T00:00:00');
    const fmt=d.toLocaleDateString(LC(),{weekday:'long',day:'numeric',month:'long',year:'numeric'});
    const gecti=d<simdikiZaman();
    return `<div style="display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--border);">
      <div style="flex:1;">
        <div style="font-size:13px;font-weight:600;${gecti?'color:var(--text3)':''}">${tt.ad}</div>
        <div style="font-size:11px;color:var(--text3);">${fmt}${gecti?' · '+t('gecti'):''}</div>
      </div>
      <button onclick="tatilSil('${tt.id}')" style="background:none;border:none;color:var(--accent);cursor:pointer;font-size:18px;padding:4px;">✕</button>
    </div>`;
  }).join('');
}
function demoAra(q){
  const liste=document.getElementById('demo-liste');
  const aktifler=S.ogrenciler.filter(ogSayilanAktifMi);
  const filtre=q.trim().toLowerCase();
  const sonuclar=filtre?aktifler.filter(o=>(o.ad+' '+(o.soyad||'')).toLowerCase().includes(filtre)):aktifler;
  let html=`<div onclick="demoOgrenciSec(null)" style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:var(--radius-sm);border:1px solid var(--border2);background:var(--surface2);cursor:pointer;">
    <div style="width:36px;height:36px;border-radius:50%;background:var(--purplebg);display:flex;align-items:center;justify-content:center;font-size:16px;flex-shrink:0;">🎭</div>
    <div><div style="font-size:14px;font-weight:600;">${t('demo_mod')}</div><div style="font-size:12px;color:var(--text3);">${t('gercek_veri_yok')}</div></div>
  </div>`;
  html+=sonuclar.map(og=>{
    const initials=(og.ad[0]+(og.soyad?og.soyad[0]:'')).toUpperCase();
    const siniflar=S.siniflar.filter(s=>(s.kayitlar||[]).some(k=>k.ogrenciId===og.id));
    return `<div onclick="demoOgrenciSec('${og.id}')" style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:var(--radius-sm);border:1px solid var(--border2);background:var(--surface);cursor:pointer;">
      <div><div style="font-size:14px;font-weight:600;"><span class="og-ad-r og-ad-${og.cinsiyet||''}">${og.ad} ${og.soyad||''}</span></div><div style="font-size:12px;color:var(--text3);">${siniflar.map(s=>s.ad).join(', ')||t('sinif_yok')}</div></div>
    </div>`;
  }).join('');
  liste.innerHTML=html;
}
// ── ÇAKIŞAN ÖDEMELER (aynı öğrenci, farklı sınıf, çakışan aylar) ────────
let SO_TIP='hafta', SO_ARAMA='';
function openSonOdemelerModal(){SO_ARAMA='';{const i=document.getElementById('so-arama-input');if(i)i.value='';}sonOdemelerFiltre('hafta');openModal('m-son-odemeler');}
function soAramaDegisti(val){
  SO_ARAMA=val;
  sonOdemelerFiltre(SO_TIP);
  const inp=document.getElementById('so-arama-input');
  if(inp){inp.focus();inp.setSelectionRange(inp.value.length,inp.value.length);}
}
function soAramaTemizle(){SO_ARAMA='';const i=document.getElementById('so-arama-input');if(i){i.value='';i.focus();}sonOdemelerFiltre(SO_TIP);}
function sonOdemelerFiltre(tip){
  SO_TIP=tip;
  ['hafta','ay','tumu'].forEach(t=>{
    const b=document.getElementById('so-'+t+'-btn');
    if(b){b.className='btn btn-'+(tip===t?'accent':'ghost')+' btn-sm';b.style.flex='1';}
  });
  const temizleBtn=document.getElementById('so-arama-temizle');
  if(temizleBtn)temizleBtn.style.display=SO_ARAMA?'block':'none';
  const simdi=Date.now();
  const limit=tip==='hafta'?7*24*60*60*1000:tip==='ay'?30*24*60*60*1000:null;
  // Grup ödemeleri + özel ders paket ödemeleri tek listede, zamana göre yeni → eski
  const _ozelZaman=(o,p)=>{
    if(o.olusturma)return{ts:o.olusturma,saatli:true};
    const m=/^od([0-9a-z]{8})/.exec(o.id||'');if(m){const v=parseInt(m[1],36);if(v>1e12&&v<4e12)return{ts:v,saatli:true};}
    const t0=new Date((o.tarih||p.tarih||'')+'T12:00:00').getTime();return{ts:isNaN(t0)?0:t0,saatli:false};
  };
  let liste=S.odemeler.map(o=>{ // 'olusturma' alanı olmayan (eski/başka yoldan girilmiş) ödemeler de listelenir: zaman ödeme tarihinden alınır
    const ts=o.olusturma||(o.tarih?new Date(o.tarih+'T12:00:00').getTime():0);
    return ts&&!isNaN(ts)?{...o,_ts:ts,_saatli:!!o.olusturma,_tarih:o.tarih||''}:null;
  }).filter(Boolean);
  S.ozelPaketler.forEach(p=>ozelPaketOdemeleri(p).forEach(o=>{const z=_ozelZaman(o,p);if(!z.ts)return;liste.push({id:o.id,tutar:o.tutar,yontem:o.yontem,ogrenciId:p.ogrenciId,_ozel:true,_paket:p,_ts:z.ts,_saatli:z.saatli,_tarih:o.tarih||p.tarih||''});}));
  if(limit)liste=liste.filter(o=>(simdi-o._ts)<=limit);
  liste.sort((a,b)=>(b._tarih||'').localeCompare(a._tarih||'')||b._ts-a._ts); // ödeme tarihine göre yeni → eski, aynı günde girilme sırasına göre
  const aramaKucuk=SO_ARAMA.trim().toLocaleLowerCase('tr');
  if(aramaKucuk){
    liste=liste.filter(od=>{
      const og=S.ogrenciler.find(o=>o.id===od.ogrenciId);
      return og&&(og.ad+' '+(og.soyad||'')).toLocaleLowerCase('tr').includes(aramaKucuk);
    });
  }
  const el=document.getElementById('son-odemeler-liste');
  if(!liste.length){el.innerHTML='<div class="empty"><div class="empty-icon">◎</div><div class="empty-text">'+(aramaKucuk?`"${SO_ARAMA}" ile eşleşen ödeme bulunamadı.`:t('bu_donemde_odeme_yok'))+'</div></div>';return;}
  el.innerHTML=liste.map(od=>{
    const og=S.ogrenciler.find(o=>o.id===od.ogrenciId);
    const si=S.siniflar.find(s=>s.id===od.sinifId);
    // Görünen tarih (grup ve özel ders), ödemenin girilen "Ödeme Tarihi"dir (ödeme ekranıyla aynı); saat, girildiği güne denk geliyorsa eklenir
    let tarihFmt;
    if(od._tarih){
      const gun=new Date(od._tarih+'T12:00:00');
      const ayniGun=od._saatli&&new Date(od._ts).toDateString()===gun.toDateString();
      tarihFmt=ayniGun?new Date(od._ts).toLocaleDateString(LC(),{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}):gun.toLocaleDateString(LC(),{day:'numeric',month:'long'});
    }else tarihFmt=new Date(od._ts).toLocaleDateString(LC(),{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});
    const ayFmt=[...new Set((od.aylar||[]).map(a=>ogDonemNoG(a,od.ogrenciId,od.sinifId)))].join(', ');
    const siIdx=si?S.siniflar.indexOf(si):-1;
    const kRenk=siIdx>=0?RENK_BAR[siIdx%RENK_BAR.length]:'var(--purple)'; // sınıf rengi; sınıfsız (özel ders vb.) mor
    const odTikla=od._ozel?`openOzelOdemeModal('${od._paket.id}')`:`openOdemeModal('${od.ogrenciId}','${od.sinifId}','${od.id}')`;
    const odAlt=od._ozel?(t('ozel_dersler')+' · '+fmtSaat(Number(od._paket.toplamSaat)||0)+' '+t('saatlik_paket')):((si?si.ad:'—')+(ayFmt?' · '+ayFmt:''));
    return `<div class="odeme-gecmis-item" style="cursor:pointer;--k:${kRenk};background:linear-gradient(135deg,color-mix(in srgb,var(--k) 15%,var(--surface2)),color-mix(in srgb,var(--k) 4%,var(--surface)) 75%);border:1px solid color-mix(in srgb,var(--k) 45%,var(--border2));border-left:3px solid var(--k);border-radius:var(--radius-sm);padding:10px 12px;margin-bottom:8px;" onclick="${odTikla}">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:3px;">
        <div style="font-size:14px;font-weight:600;">${og?og.ad+' '+(og.soyad||''):'—'}</div>
        <span style="color:var(--green);font-size:15px;font-weight:700;">${odTutarMetni(od)}</span>
      </div>
      <div style="font-size:12px;color:var(--text3);">${odAlt}</div>
      <div style="font-size:11px;color:var(--text3);margin-top:2px;">${tarihFmt} · ${od.yontem||'—'}${od._tarih&&od._tarih>bugunTarih()?' <span class="badge badge-amber" style="font-size:10px;margin-left:4px;">⏳ İleri tarihli</span>':''}</div>
    </div>`;
  }).join('');
}
