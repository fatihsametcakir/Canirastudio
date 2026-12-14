"""Ödemeler öğrenci kartı (Fatih 14 Aralık; yalnızca görünüm):
(1) Paket/Tek, 'N ders kaldı · tarih' ve manuel hapları RENKSİZ (nötr hap; teknik adı: neutral chip).
(2) Sağdaki durum rozeti (Paketi bitti / Ödendi / Bekliyor…) ve tutar HER ZAMAN sağ üstte, isimle aynı satırda
    (satır dikey ortalama yerine üste hizalı; teknik adı: top alignment).
(3) Hap titremesi düzeltmesi (teknik adı: layout shift / FOUC): bilgi haplarının sığdırması 150 ms gecikmeli çalışıyordu;
    liste yeniden çizilince haplar bir an tam boy görünüp küçülüyordu. Artık yeni eklenen satır boyanmadan ÖNCE sığdırılır
    (MutationObserver içinde hemen); tüm sayfa taraması gecikmeli kalır. Bu düzeltme bütün ekranlardaki bilgi haplarına işler."""
A1 = """<span class="bil-hap bil-bitis">'+hakGoster(h,gh)+' '+t('ders_kaldi')+(!donduruldu&&k.tip==='paket'&&h?.bitisTarih"""
B1 = """<span class="bil-hap">'+hakGoster(h,gh)+' '+t('ders_kaldi')+(!donduruldu&&k.tip==='paket'&&h?.bitisTarih"""
A2 = """${manuelHakEtiketi(h)?'<div class="bil-satir" style="font-size:10.5px;"><span class="bil-hap bil-manuel">'+manuelHakEtiketi(h)"""
B2 = """${manuelHakEtiketi(h)?'<div class="bil-satir" style="font-size:10.5px;"><span class="bil-hap">'+manuelHakEtiketi(h)"""
A3 = """        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;">
            <div style="min-width:0;flex:1;"><div class="oc-ad\""""
B3 = """        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">
          <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;">
            <div style="min-width:0;flex:1;"><div class="oc-ad\""""
A4 = """  obs=new MutationObserver(zamanla);
  obs.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['style','class']});"""
B4 = """  obs=new MutationObserver(function(ms){
    /* yeni eklenen bilgi satırları boyanmadan önce sığdırılır (titreme olmasın) */
    for(var i=0;i<ms.length;i++){var a=ms[i].addedNodes;if(!a)continue;for(var j=0;j<a.length;j++){var n=a[j];if(!n||n.nodeType!==1)continue;
      try{if(n.matches('.bil-satir,.bil-sutun'))sigdir(n);var r=n.querySelectorAll('.bil-satir,.bil-sutun');for(var q=0;q<r.length;q++)sigdir(r[q]);}catch(e){}}}
    zamanla();
  });
  obs.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['style','class']});"""
def uygula(s):
    for a,b in ((A1,B1),(A2,B2),(A3,B3),(A4,B4)):
        assert s.count(a)==1,a[:60]
        s=s.replace(a,b)
    return s
