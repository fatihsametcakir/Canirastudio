"""TEST: Tekrarlı (mükerrer) veri girişini önleme — kayıt yapan bütün ekranlar.
1) Çift basma kilidi: Kaydet/Ekle düğmesine basılınca işlem bitene kadar ikinci basış yok sayılır, düğme soluklaşır.
2) Kaydetmeden hemen önce veritabanından TAZE kontrol (ekrandaki veri birkaç saniye eski olabilir; başka cihaz/yönetici
   az önce aynı kaydı girmiş olabilir):
   - Ödeme: aynı dönem başka ödemede yazılıysa engellenir; aynı öğrenci+sınıf+gün+tutar varsa "yine de?" sorulur
   - Yeni öğrenci: aynı telefon → engel; aynı ad soyad → engel
   - Yeni sınıf: aynı adda aktif sınıf → "yine de?"
   - Özel ders paketi: aynı öğrenciye aynı gün aynı saatlik paket → "yine de?"; taksit: aynı gün aynı tutar → "yine de?"
   - Özel ders planı: aynı öğrenciye aynı gün aynı saatte ders → engel
   - Eğitmen: aynı telefon → engel; tatil: aynı tarih → engel
   - Kira/gider ayarları: başka cihazda değiştiyse üzerine yazılmaz, ekran güncellenir, tekrar kaydetmesi istenir
Taze okuma başarısız olursa (ağ) kayıt eskisi gibi devam eder (kaydetmeyi engellemez)."""
CSS = r"""
/* ===== TEST: kaydediliyor (çift basma kilidi) ===== */
button.kaydediliyor{opacity:.55!important;pointer-events:none!important}
"""
JS = r"""
<script>
/* TEST: tekrarlı veri girişini önleme (çift basma kilidi + kaydetmeden önce taze kontrol) */
(function(){
  // Tek alana göre taze sorgu (Firestore runQuery)
  async function fsSorgu(col,alan,deger){
    const r=await fsFetch(`${FS_API}:runQuery?key=${FS_KEY}`,{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({structuredQuery:{from:[{collectionId:col}],where:{fieldFilter:{field:{fieldPath:alan},op:'EQUAL',value:toFS(deger)}}}})});
    if(!r.ok)throw new Error('sorgu '+r.status);
    const d=await r.json();
    return (Array.isArray(d)?d:[]).filter(x=>x.document).map(x=>({...docToObj(x.document),id:x.document.name.split('/').pop()}));
  }
  window.fsSorgu=fsSorgu;window.kayitKilidiSar=(ad,k)=>sar(ad,k);
  const tl=n=>(Number(n)||0).toLocaleString(LC())+' ₺';
  const tarihY=s=>{try{return new Date(s+'T00:00:00').toLocaleDateString(LC(),{day:'numeric',month:'long',year:'numeric'});}catch(e){return s;}};
  const KILIT={},ONAYLI={};
  // Sorulu devam: kullanıcı "Evet" derse aynı işlev kontrol atlanarak yeniden çağrılır
  function sor(ad,args,baslik,mesaj){
    confirm_(baslik,mesaj,()=>{ONAYLI[ad]=true;window[ad].apply(null,args);});
    return false;
  }
  function engel(mesaj){showToast(mesaj,'error');return false;}
  function sar(ad,kontrol){
    const f=window[ad];if(typeof f!=='function')return;
    window[ad]=async function(){
      const ev=window.event,kullanici=!!(ev&&ev.isTrusted&&(ev.type==='click'||ev.type==='touchend'));
      if(kullanici&&KILIT[ad])return; // çift basma
      const btn=kullanici&&ev.target&&ev.target.closest?ev.target.closest('button'):null;
      if(kullanici){KILIT[ad]=true;if(btn)btn.classList.add('kaydediliyor');}
      const args=arguments;
      try{
        if(kontrol&&!ONAYLI[ad]){
          let sonuc=true;
          try{sonuc=await kontrol.apply(this,args);}catch(e){console.warn('taze kontrol yapılamadı',ad,e);sonuc=true;}
          if(sonuc===false)return;
        }
        ONAYLI[ad]=false;
        return await f.apply(this,args);
      }finally{
        if(kullanici)setTimeout(()=>{KILIT[ad]=false;if(btn)btn.classList.remove('kaydediliyor');},700);
      }
    };
  }
  // ── Ödeme (yeni) ──
  sar('saveOdemeDevam',async function(siId,ogId,tutar){
    if(EDIT_ODEME)return true;
    const data=odemeFormVeri(siId,ogId,tutar);
    const taze=(await fsSorgu('odemeler','ogrenciId',ogId)).filter(o=>o.sinifId===siId);
    if(OD_TIP==='aylik'){
      const var_=new Set();taze.forEach(o=>(o.aylar||[]).filter(a=>/^d\d+$/.test(a)).forEach(a=>var_.add(a)));
      const cak=(data.aylar||[]).filter(a=>var_.has(a));
      if(cak.length){try{_poll('odemeler');}catch(e){}return engel(cak.map(a=>ogDonemNo(a,ogId,siId)).join(', ')+' başka bir ödemede zaten yazılı (az önce başka bir cihazdan girilmiş olabilir). Liste yenilendi, kontrol edin.');}
    }
    const ayni=taze.find(o=>o.tarih===data.tarih&&Number(o.tutar)===Number(data.tutar));
    if(ayni)return sor('saveOdemeDevam',arguments,'Aynı ödeme zaten var',`Bu öğrenciye bu sınıf için ${tarihY(data.tarih)} tarihinde ${tl(data.tutar)} ödeme zaten girilmiş${S.odemeler.some(o=>o.id===ayni.id)?'':' (başka bir cihazdan, az önce)'}. Yine de yeni ödeme eklensin mi?`);
    return true;
  });
  // ── Öğrenci (yeni) ──
  sar('saveOgrenci',async function(){
    if(EDIT_OG)return true;
    const ad=document.getElementById('og-ad').value.trim(),so=document.getElementById('og-soyad').value.trim(),tel=telFormuBirlestir();
    if(!ad)return true;
    if(tel){
      const nt=telNormalizeEt(tel),adaylar=[...new Set([tel,nt,'0'+nt.slice(-10),'90'+nt.slice(-10),nt.slice(-10),'+90'+nt.slice(-10)])];
      let t=null;for(const v of adaylar){t=(await fsSorgu('ogrenciler','tel',v))[0];if(t)break;}
      if(t)return engel('Bu numara "'+t.ad+' '+(t.soyad||'')+'" adına kayıtlı (az önce eklenmiş olabilir). Aynı numarayla ikinci öğrenci eklenemez.');
    }
    const a=(await fsSorgu('ogrenciler','ad',ad)).find(o=>(o.soyad||'').toLowerCase()===so.toLowerCase());
    if(a)return engel('"'+ad+' '+so+'" adında öğrenci zaten var (az önce eklenmiş olabilir).');
    return true;
  });
  // ── Sınıf (yeni) ──
  sar('saveSinif',async function(){
    if(EDIT_SINIF)return true;
    const ad=document.getElementById('si-ad').value.trim();if(!ad)return true;
    const v=(await fsSorgu('siniflar','ad',ad)).find(x=>(x.durum||'aktif')!=='pasif');
    if(v)return sor('saveSinif',arguments,'Aynı adda sınıf var','"'+ad+'" adında aktif bir sınıf zaten var. Yine de yeni sınıf eklensin mi?');
    return true;
  });
  // ── Özel ders paketi (yeni) ──
  sar('saveOzelPaket',async function(){
    if(EDIT_OZEL_PAKET||!CUR_OZEL_OG)return true;
    const toplam=parseFloat(document.getElementById('op-toplam').value);
    const tarih=document.getElementById('op-tarih').value;
    const v=(await fsSorgu('ozelPaketler','ogrenciId',CUR_OZEL_OG)).find(p=>Number(p.toplamSaat)===toplam&&(p.tarih===tarih||(p.olusturma&&Date.now()-p.olusturma<10*60*1000)));
    if(v)return sor('saveOzelPaket',arguments,'Benzer paket zaten var','Bu öğrenciye aynı gün '+toplam+' saatlik bir özel ders paketi zaten eklenmiş. Yine de yeni paket eklensin mi?');
    return true;
  });
  // ── Özel ders taksiti (yeni) ──
  sar('ooKaydet',async function(){
    if(OO_EDIT||!OO_PAKET)return true;
    const tutar=parseFloat(document.getElementById('oo-tutar').value),tarih=document.getElementById('oo-tarih').value;
    const d=await db.collection('ozelPaketler').doc(OO_PAKET).get();if(!d.exists)return true;
    const p=d.data(),liste=Array.isArray(p.odemeler)?p.odemeler:[];
    if(liste.some(o=>o.tarih===tarih&&Number(o.tutar)===tutar))return sor('ooKaydet',arguments,'Aynı ödeme zaten var','Bu pakete '+tarihY(tarih)+' tarihinde '+tl(tutar)+' ödeme zaten girilmiş. Yine de eklensin mi?');
    return true;
  });
  // ── Özel ders planı: aynı gün aynı stüdyoda saat çakışması (taze) ──
  sar('saveDersPlan',async function(){
    const saat=document.getElementById('dp-saat').value,sure=parseFloat(document.getElementById('dp-sure').value),studyo=parseInt(document.getElementById('dp-studyo').value);
    if(!saat||!studyo||!DP_TARIH||!dpKisiId())return true;
    const dk=x=>{const m=/^(\d{1,2}):(\d{2})/.exec(x||'');return m?(+m[1])*60+(+m[2]):null;};
    const bas=dk(saat),bit=bas+Math.round((sure||1)*60);
    const v=(await fsSorgu('ozelSeanslar','tarih',DP_TARIH)).find(x=>x.id!==EDIT_DERS_PLAN&&x.saat!=null&&String(x.studyo||1)===String(studyo)&&(()=>{const b0=dk(x.saat);if(b0==null)return false;return bas<b0+Math.round((x.sure||1)*60)&&b0<bit;})());
    if(v){try{_poll('ozelSeanslar');}catch(e){}return engel('Bu saatte '+studyoAd(studyo)+' için az önce başka bir özel ders planlanmış ('+v.saat+'). Takvim yenilendi, kontrol edin.');}
    return true;
  });
  // ── Eğitmen (yeni) ──
  sar('egitmenKaydet',async function(){
    if(EDIT_EGITMEN)return true;
    const t10=(document.getElementById('eg-tel')?.value||'').replace(/\D/g,'').slice(-10);if(!t10)return true;
    const v=(await db.collection('egitmenler').get()).docs.map(d=>d.data()).find(e=>String(e.tel||'').replace(/\D/g,'').slice(-10)===t10);
    if(v)return engel(t('egf_tel_cakisma'));
    return true;
  });
  // ── Tatil ──
  sar('tatilEkle',async function(){
    const tarih=document.getElementById('tatil-tarih').value;if(!tarih)return true;
    if((await fsSorgu('tatiller','tarih',tarih)).length)return engel('Bu tarih zaten ekli (az önce eklenmiş olabilir).');
    return true;
  });
  // ── Kira / gider ayarları: başka cihazda değiştiyse üzerine yazma ──
  function ayarKontrol(alan){
    return async function(){
      const d=await db.collection('ayarlar').doc(giderDocId()).get();if(!d.exists)return true;
      const taze=d.data()[alan]||[],yerel=(GIDER_AYARLARI&&GIDER_AYARLARI[alan])||[];
      if(JSON.stringify(taze)===JSON.stringify(yerel))return true;
      Object.assign(GIDER_AYARLARI,d.data());
      ['renderGaGrupKiraListe','renderGaOzelKiraListe','renderGaPratikKiraListe','renderGaPratikIptalListe','renderEkGiderListe','renderAll'].forEach(f=>{try{if(typeof window[f]==='function')window[f]();}catch(e){}});
      return engel('Bu ayar başka bir cihazda az önce değiştirildi. Ekran güncellendi; kontrol edip tekrar kaydedin.');
    };
  }
  sar('gaGrupKiraKaydetListe',ayarKontrol('grupKiraGecmisi'));
  sar('gaOzelKiraKaydetListe',ayarKontrol('ozelKiraGecmisi'));
  sar('gaPratikKiraKaydetListe',ayarKontrol('pratikKiraGecmisi'));
  sar('ekGiderKaydetListe',ayarKontrol('ekGiderler'));
  sar('gaPratikIptalKaydet',ayarKontrol('pratikIptalTarihleri'));
  // ── Yalnızca çift basma kilidi ──
  ['saveOdeme','silOdeme','saveSinifOgrenci','saveVideoSinif','dersIptalKaydet','hakEkle','hakSnapKaydet','ozStdKaydet','studyoKaydet','subeKaydet',
   'waSablonKaydet','kayitMetinKaydet','kayitBasvuruEkle','yetkiKaydet','benimAdimiKaydet','kullaniciAdKaydet','kullaniciEkle','yoklamaAlKaydet',
   'ogDetaySinifEkleYap','gaGrupKiraKaydet','gaOzelKiraKaydet','gaPratikKiraKaydet','ekGiderKaydet','gaPratikIptalKaydetForm','egitmenAyarKaydet',
   'egSifreKaydet','egYoklamaKaydet','egDersKaydet','portalSifreKaydet','portalNotGonder'].forEach(ad=>sar(ad));
})();
</script>
"""
def uygula(s):
    a = "</style>\n<script>"
    assert s.count(a) == 1
    s = s.replace(a, CSS + a)
    i = s.rfind('</body>')
    return s[:i] + JS + s[i:]
