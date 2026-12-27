"""ÖZEL DERS SAAT HAREKETLERİ (Fatih 27 Aralık 23:56 'özel ders saat paketleri için olanı teste koyabilirsin'; ledger / account statement).
Öğrenci Detayı → Hareketler seçicisinde 'Özel Dersler' + Özel Dersler → paket → 'Hareketler' penceresi. Hesap DEĞİŞMEZ.
Tek yeni yazılan veri: pakete elle saat ekleme/düzeltme `ozelPaketler.saatGecmis:[{tur:'toplam'|'yapilan',n,tarih,olusturma,kullanici}]`."""
CSS = """<style id="ozel-hareket-css">
#m-ozel-hareket .sheet{height:calc(var(--vh,1vh)*80);max-height:calc(var(--vh,1vh)*80);display:flex;flex-direction:column;overflow:hidden}
#m-ozel-hareket-title{flex-shrink:0;padding-bottom:10px;margin-bottom:10px;border-bottom:1.5px solid #d9ac52a6}
:root[data-acik="1"] #m-ozel-hareket-title{border-bottom-color:#9a6f1c80}
#m-ozel-hareket-content{flex:1;min-height:0;overflow-y:auto;padding-right:8px}
</style>
<div class="overlay" id="m-ozel-hareket"><div class="sheet">
  <div class="sheet-handle"></div><button class="sheet-close" onclick="closeModal('m-ozel-hareket')">✕</button>
  <div class="sheet-title" id="m-ozel-hareket-title"></div>
  <div id="m-ozel-hareket-content"></div>
</div></div>
"""
JS = r"""<script id="ozel-hareket-js">
(function(){
  var esc=function(x){return waHtmlEsc(String(x==null?'':x));},y1=function(n){return Math.round((Number(n)||0)*10)/10;};
  var sy=function(n){return Math.abs(y1(n)).toLocaleString(LC());},tl=function(n){return (Number(n)||0).toLocaleString(LC())+' ₺';};
  var saat=function(n){return sy(n)+' '+L3('Saat',Math.abs(y1(n))===1?'Hour':'Hours','ч');};
  var egAd=function(id){var e=S.egitmenler.find(function(x){return x.id===id;});return e?e.ad:'';};
  var SIRA={paket:0,elleEski:1,ekle:2,duzelt:2,ders:3,taksit:4,geri:5,paketIptal:6};
  // Elle yapılan saat değişikliğinin izi (n: kalan saate etkisi); eski değişikliklerin izi yok
  window.ozelSaatIz=function(p,tur,n){var L=(p&&p.saatGecmis||[]).slice();n=y1(n);if(n)L.push({tur:tur,n:n,tarih:bugunTarih(),olusturma:Date.now(),kullanici:onayKendiEposta()||null});return L;};
  function paketDus(s,pid){ // düşülmüş dersin bu paketten yediği saat; eski kayıtta (dusumler yok) dersin süresi
    if(Array.isArray(s.dusumler))return s.dusumler.reduce(function(a,d){return a+(d.paketId===pid?Number(d.saat)||0:0);},0);
    return s.paketId===pid?(Number(s.sure)||1):0;
  }
  // Tek paketin ya da (pid yoksa) öğrencinin bütün paketlerinin saat hareketleri. Son bakiye = ekrandaki kalan saat.
  window.ozelHareketleri=function(ogId,pid){
    var P=S.ozelPaketler.filter(function(p){return pid?p.id===pid:p.ogrenciId===ogId;}),R=[],G=(S.ogrenciGecmisi||[]).filter(function(g){return g.iptal&&g.ogrenciId===ogId;}),planli=0;
    var ids=new Set(P.map(function(p){return p.id;})),ders={}; // ders numarası → satır (bir ders iki paketten düşmüşse tek satır)
    P.forEach(function(p){
      var iz=p.saatGecmis||[],od=ozelPaketOdemeleri(p).slice().sort(function(a,b){return (a.tarih||'').localeCompare(b.tarih||'');}),ilk=od.filter(function(o){return (o.tarih||'')<=(p.tarih||'');}),top=0;
      var ekle=function(x){x.pid=p.id;top+=x.n||0;R.push(x);};
      ekle({t:p.tarih||'',tur:'paket',n:y1((Number(p.toplamSaat)||0)-iz.reduce(function(a,x){return a+(x.tur==='toplam'?Number(x.n)||0:0);},0)),tutar:Number(p.tutar)||0,odenen:ilk.reduce(function(a,o){return a+(Number(o.tutar)||0);},0),eg:(p.egitmenIds||[]).map(egAd).filter(Boolean).join(' & ')});
      iz.forEach(function(x){ekle({t:x.tarih||'',tur:x.tur==='toplam'?'ekle':'duzelt',n:y1(x.n),o:x.olusturma||0,kisi:x.kullanici||''});});
      od.filter(function(o){return ilk.indexOf(o)<0;}).forEach(function(o){ekle({t:o.tarih,tur:'taksit',n:0,tutar:Number(o.tutar)||0});});
      var bos=Number(p.toplamSaat)||0; // eski sürümde paket sonunda ders kırpılırdı: eski kayıtlar paketi aşmaz
      S.ozelSeanslar.filter(function(s){return s.dusuldu&&paketDus(s,p.id)>0;}).sort(function(a,b){return ((a.tarih||'')+(a.saat||'')).localeCompare((b.tarih||'')+(b.saat||''));}).forEach(function(s){
        var n=paketDus(s,p.id);if(!Array.isArray(s.dusumler))n=Math.max(0,Math.min(n,bos));bos-=n;top-=n;
        if(ders[s.id])ders[s.id].n=y1(ders[s.id].n-n);else R.push(ders[s.id]={t:s.tarih||'',tur:'ders',n:-y1(n),s:s});
      });
      // Onayla iptal edilen ders: düştüğü gün ve geri döndüğü gün ayrı satır (toplamı 0)
      G.forEach(function(g){var v=g.iptal.veri||{};if(g.iptal.tur!=='ozel_ders'||!v.dusuldu)return;var n=paketDus(v,p.id);if(!(n>0))return;
        var k='i'+g.id;if(ders[k]){ders[k][0].n=y1(ders[k][0].n-n);ders[k][1].n=y1(ders[k][1].n+n);return;}
        ders[k]=[{t:v.tarih||'',tur:'ders',n:-y1(n),s:v,ipt:true},{t:g.tarih||'',tur:'geri',n:y1(n),s:v,o:g.olusturma||0,neden:g.iptal.neden||''}];R.push(ders[k][0],ders[k][1]);});
      var fark=y1(ozelPaketKalan(p)-top);if(fark)R.push({t:p.tarih||'',tur:'elleEski',n:fark,pid:p.id});
    });
    // Bu öğrencinin hiçbir paketten düşülmemiş dersleri
    S.ozelSeanslar.forEach(function(s){
      var bu=pid?s.paketId===pid:(s.ogrenciId===ogId||ids.has(s.paketId));if(!bu||ders[s.id])return;
      if(!s.dusuldu&&!otSeansGecmisMi(s)){planli=y1(planli+(Number(s.sure)||1));return;}
      R.push({t:s.tarih||'',tur:'ders',n:0,s:s,bosta:true});
    });
    if(!pid)G.forEach(function(g){var i=g.iptal,v=i.veri||{};if(i.tur!=='ozel_paket')return;var n=y1(v.toplamSaat);
      R.push({t:v.tarih||'',tur:'paket',n:n,tutar:Number(v.tutar)||0,odenen:Number(v.tutar)||0,ipt:true,eg:(v.egitmenIds||[]).map(egAd).filter(Boolean).join(' & ')},{t:g.tarih||'',tur:'paketIptal',n:-n,o:g.olusturma||0,neden:i.neden||''});});
    R.forEach(function(x,i){x.i=i;});
    R.sort(function(a,b){return a.t.localeCompare(b.t)||SIRA[a.tur]-SIRA[b.tur]||((a.s&&a.s.saat)||'').localeCompare((b.s&&b.s.saat)||'')||(a.o||0)-(b.o||0)||a.i-b.i;});
    var b=0;R.forEach(function(x){b=y1(b+x.n);x.b=b;});
    return {satirlar:R,bakiye:b,planli:planli,kalan:y1(P.reduce(function(a,p){return a+ozelPaketKalan(p);},0))};
  };
  function ad(x){
    switch(x.tur){
      case 'paket':return L3('Paket Alındı','Package Bought','Куплен пакет')+' · '+tl(x.tutar);
      case 'ekle':return x.n>0?L3('Pakete Saat Eklendi','Hours Added To Package','В пакет добавлены часы'):L3('Paket Saati Azaltıldı','Package Hours Reduced','Часы пакета уменьшены');
      case 'duzelt':return L3('Yapılan Saat Düzeltildi','Completed Hours Corrected','Исправлены проведённые часы');
      case 'elleEski':return x.n>0?L3('Elle Eklenen Saat','Manually Added Hours','Часы, добавленные вручную'):L3('Elle Düşülen Saat','Manually Deducted Hours','Часы, списанные вручную');
      case 'taksit':return L3('Taksit','Instalment','Взнос')+' · '+tl(x.tutar);
      case 'geri':return L3('Ders İptali · Saat Geri Döndü','Lesson Cancelled · Hours Returned','Урок отменён · часы возвращены');
      case 'paketIptal':return L3('Paket İptal Edildi','Package Cancelled','Пакет отменён');
    }return L3('Özel Ders','Private Lesson','Частный урок')+(x.s.saat?' · '+x.s.saat:'');
  }
  function alt(x){
    var h=[],p=function(m,s){if(m)h.push('<span class="dhk-hap'+(s?' '+s:'')+'">'+esc(m)+'</span>');},s=x.s;
    if(x.ipt)p(L3('İptal Edildi','Cancelled','Отменён'),'k');
    if(x.tur==='paket'){p(x.eg);if(x.odenen<x.tutar)p(L3('Ödenen','Paid','Оплачено')+' '+tl(x.odenen));}
    if(x.tur==='ders'){
      p(egAd(s.egitmenId));if(s.studyo)p(studyoAd(s.studyo));
      if(x.bosta)p(L3('Paketten Düşmedi','Not Deducted','Не списано'),'k');
      else if(Math.abs(-x.n-(Number(s.sure)||1))>0.01)p(L3('Ders ','Lesson ','Урок ')+saat(Number(s.sure)||1));
      if(!x.bosta&&Number(s.fazla)>0)p(saat(s.fazla)+' '+L3('Paketsiz','Without Package','без пакета'),'k');
    }
    if(x.tur==='geri'&&s.tarih)h.push('<span>'+esc(L3('Dersin tarihi','Lesson date','Дата урока')+': '+formatDate(s.tarih))+'</span>');
    if(x.tur==='elleEski')h.push('<span>'+L3('Tarihi kayıtlı değil','Date not recorded','Дата не записана')+'</span>');
    [x.neden,x.kisi].forEach(function(m){if(m)h.push('<div style="overflow-wrap:anywhere;">'+esc(m)+'</div>');});
    return h.length?'<div class="dhk-alt">'+h.join(' ')+'</div>':'';
  }
  window.ozelHareketHtml=function(ogId,pid,lim,daha){
    var H=ozelHareketleri(ogId,pid),b=H.bakiye,p=pid&&S.ozelPaketler.find(function(x){return x.id===pid;}),ay='';
    var html='<div class="dhk-ozet"><div style="min-width:0;flex:1;"><div class="dhk-sinif">'+esc(p?saat(p.toplamSaat)+' · '+tl(p.tutar):t('ozel_dersler'))+'</div><div class="dhk-bitis">'+(H.planli?L3('Planlı','Planned','Запланировано')+': '+saat(H.planli):L3('Kalan Saat','Hours Left','Осталось часов'))+'</div></div>'
      +'<div class="dhk-son '+(b>0?'arti':b<0?'eksi':'')+'">'+(b<0?'−':'')+saat(b)+'</div></div>';
    if(!H.satirlar.length)return html+'<div class="empty" style="padding:24px 0;"><div class="empty-text">'+L3('Hareket yok','No activity','Нет операций')+'</div></div>';
    var R=H.satirlar.slice().reverse();
    html+=R.slice(0,lim).map(function(x){
      var bas='',a=x.t.slice(0,7);if(a!==ay){ay=a;if(a)bas='<div class="dhk-ay">'+new Date(x.t+'T00:00:00').toLocaleDateString(LC(),{month:'long',year:'numeric'})+'</div>';}
      return bas+'<div class="dhk-satir'+(x.n?'':' sifir')+'" data-tur="'+x.tur+'"><div class="dhk-gun">'+(x.t&&x.tur!=='elleEski'?+x.t.slice(8):'·')+'</div><div class="dhk-orta"><div class="dhk-ad">'+esc(ad(x))+'</div>'+alt(x)+'</div>'
        +'<div class="dhk-sag"><div class="dhk-n '+(x.n>0?'arti':x.n<0?'eksi':'')+'">'+(x.n>0?'+':x.n<0?'−':'')+sy(x.n)+'</div><div class="dhk-b">'+L3('Bakiye','Balance','Остаток')+' '+(x.b<0?'−':'')+sy(x.b)+'</div></div></div>';
    }).join('');
    if(R.length>lim)html+='<button class="btn btn-sm" style="width:100%;margin-top:4px;" onclick="'+daha+'">'+L3('Daha Fazla Göster','Show More','Показать ещё')+' ('+(R.length-lim)+')</button>';
    return html;
  };
  // Öğrencinin özel paketi (iptal edilmiş olsa da) var mı: Hareketler seçicisinde 'Özel Dersler' çıkar
  window.ozelHareketVar=function(ogId){return S.ozelPaketler.some(function(p){return p.ogrenciId===ogId;})||(S.ogrenciGecmisi||[]).some(function(g){return g.ogrenciId===ogId&&g.iptal&&g.iptal.tur==='ozel_paket';});};
  var ac=null;
  function ciz(){var p=S.ozelPaketler.find(function(x){return x.id===ac.pid;});if(p)document.getElementById('m-ozel-hareket-content').innerHTML=ozelHareketHtml(p.ogrenciId,p.id,ac.lim,'ozelHareketDaha()');}
  window.openOzelHareket=function(pid){
    var p=S.ozelPaketler.find(function(x){return x.id===pid;});if(!p)return;var og=S.ogrenciler.find(function(o){return o.id===p.ogrenciId;});
    ac={pid:pid,lim:15};document.getElementById('m-ozel-hareket-title').textContent=og?(og.ad+' '+(og.soyad||'')).trim():L3('Hareketler','Activity','Движение');
    ciz();document.getElementById('m-ozel-hareket-content').scrollTop=0;openModal('m-ozel-hareket');
  };
  window.ozelHareketDaha=function(){ac.lim+=20;ciz();};
})();
</script>
"""
def uygula(s):
    def d(e, y):
        nonlocal s
        if s.count(e) != 1: raise SystemExit(f'99zv: {s.count(e)} eşleşme: {e[:80]}')
        s = s.replace(e, y)
    # Elle saat ekleme / düzeltmenin izi
    d("update({toplamSaat:yeniToplam,aktif:true});", "update({toplamSaat:yeniToplam,aktif:true,saatGecmis:p.saatGecmis=ozelSaatIz(p,'toplam',miktar)});")
    d("alanlar.bazSaat=Math.round((yapilan-dsum)*10)/10;} // elle düzeltme: otomatik onarım bunu ezmesin",
      "alanlar.bazSaat=Math.round((yapilan-dsum)*10)/10;} // elle düzeltme: otomatik onarım bunu ezmesin\n"
      "      if(mevcut){const iz=ozelSaatIz({saatGecmis:ozelSaatIz(mevcut,'toplam',toplam-(Number(mevcut.toplamSaat)||0))},'yapilan',(Number(mevcut.yapilanSaat)||0)-yapilan);if(iz.length>(mevcut.saatGecmis||[]).length)alanlar.saatGecmis=iz;} // kim, ne zaman, kaç saat")
    # Paket kartı: Hareketler | İptal Et
    d("""<div style="grid-column:1/-1;display:flex;">${ozelPaketSilinebilir(p)?""",
      """<button class="btn pk-btn btn-sm" onclick="event.stopPropagation();openOzelHareket('${p.id}')">📜 ${L3('Hareketler','Activity','Движение')}</button>
          <div style="display:flex;">${ozelPaketSilinebilir(p)?""")
    # Öğrenci Detayı → Hareketler seçicisi
    d("L.push({id:s.id,ad:s.ad+' · '+L3('Eski Sınıf','Former Class','Бывшая группа')});});\n    return L;",
      "L.push({id:s.id,ad:s.ad+' · '+L3('Eski Sınıf','Former Class','Бывшая группа')});});\n    if(!portal&&ozelHareketVar(ogId))L.push({id:'__ozel',ad:t('ozel_dersler')});\n    return L;")
    d("(S._portalHareket||{})[DHK.si]:dersHareketleri(ogId,DHK.si),html='';", "(S._portalHareket||{})[DHK.si]:DHK.si==='__ozel'?null:dersHareketleri(ogId,DHK.si),html='';")
    d("    if(!H)return html+'<div class=\"empty\" style=\"padding:24px 0;\"><div class=\"empty-text\">'+L3('Hareket yok'", "    if(DHK.si==='__ozel')return html+ozelHareketHtml(ogId,null,DHK.lim,'dersHareketDaha()');\n    if(!H)return html+'<div class=\"empty\" style=\"padding:24px 0;\"><div class=\"empty-text\">'+L3('Hareket yok'")
    i = s.index('<script id="ders-hareket-js">')
    return s[:i] + CSS + JS + s[i:]
