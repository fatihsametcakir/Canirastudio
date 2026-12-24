"""Ödeme düzenlerken ders sayısı etkisi (Fatih 24 Aralık 16:56: 'tarihi ileri ya da geri yaptığımız zaman ders sayısının nasıl değişeceğini uyarı olarak verelim').
1) Formda tarihin altında canlı kutu: 'Ders sayısı değişecek: 3 ders → 1 ders' (değişmiyorsa 'Ders sayısı değişmiyor').
2) Kaydet onayında aynı satır + başlık 'Ders Sayısı Değişecek'. 3) Onay talebinde ve öğrenci geçmişinde 'Ders sayısı' satırı.
Hesap kuralı DEĞİŞMEZ: kaydedilecek veri bellekte denenir, hesaplaKayit çağrılır, geri alınır."""


def _de(s, eski, yeni, n=1):
    assert s.count(eski) == n, (s.count(eski), eski[:90])
    return s.replace(eski, yeni)


BLOK = r"""
<style id="odeme-etki-css">
#od-etki{--k:var(--amber);margin:6px 0 10px;padding:9px 12px;font-size:13px;line-height:1.5;color:var(--text);border:1px solid color-mix(in srgb,var(--k) 40%,transparent);border-left:3px solid var(--k);border-radius:12px;background:color-mix(in srgb,var(--k) 9%,transparent)}
#od-etki.ayni{--k:var(--green)}
#od-etki .oe-bas{font-weight:600;color:var(--k)}
#od-etki .oe-sat b{font-size:15px;white-space:nowrap}
#od-etki .oe-alt{font-size:12px;color:var(--text2)}
</style>
<script id="odeme-etki-js">
/* Düzenlenen ödeme kaydedilseydi ders sayısı ne olurdu? (99zd) Yalnızca bellekte dener, veri yazmaz. */
function odemeEtki(orijinal,data){
  if(!orijinal||!data||!data.tarih)return [];
  var d=Object.assign({},data);try{cakismaTelafiUygula(orijinal,d);}catch(e){}
  var cift=[[orijinal.ogrenciId,orijinal.sinifId]];if(d.ogrenciId!==orijinal.ogrenciId||d.sinifId!==orijinal.sinifId)cift.push([d.ogrenciId,d.sinifId]);
  var oku=function(c){var si=S.siniflar.find(function(x){return x.id===c[1];}),k=si&&(si.kayitlar||[]).find(function(x){return x.ogrenciId===c[0];});if(!k||k.tip!=='paket')return null;
    var h=hesaplaKayit(c[0],c[1]);return h?{v:h.hak>0?h.hak:-(h.borc||0),bitis:h.hak>0?h.bitisTarih:''}:null;};
  var once=cift.map(oku),yedek=S.odemeler,sonra;
  try{S.odemeler=yedek.map(function(o){return o.id===orijinal.id?Object.assign({},o,d):o;});sonra=cift.map(oku);}finally{S.odemeler=yedek;}
  return cift.map(function(c,i){return once[i]&&sonra[i]?{ogId:c[0],siId:c[1],ad:cift.length>1?((S.ogrenciler.find(function(o){return o.id===c[0];})||{}).ad||'?')+' · '+((S.siniflar.find(function(x){return x.id===c[1];})||{}).ad||'?'):'',once:once[i],sonra:sonra[i],degisti:once[i].v!==sonra[i].v}:null;}).filter(Boolean);
}
function odEtkiSayi(v){return (v<0?'−'+(-v):v)+' '+t('ders');}
function odEtkiMetin(l){return l.filter(function(x){return x.degisti;}).map(function(x){return (x.ad?x.ad+': ':'')+odEtkiSayi(x.once.v)+' → '+odEtkiSayi(x.sonra.v);}).join('\n');}
function odEtkiGoster(){
  var el=document.getElementById('od-etki');if(!el)return;var html='',ayni=false;
  try{
    var o=EDIT_ODEME&&S.odemeler.find(function(x){return x.id===EDIT_ODEME;}),si=document.getElementById('od-sinif').value,og=document.getElementById('od-ogrenci').value;
    if(o&&si&&og){
      var d=odemeFormVeri(si,og,parseFloat(document.getElementById('od-tutar').value)||0);
      if(d.tarih&&onayFarklar(o,d).length){
        var l=odemeEtki(o,d),dg=l.filter(function(x){return x.degisti;});
        if(dg.length)html='<div class="oe-bas">⚠ '+L3('Ders sayısı değişecek','Lesson count will change','Число уроков изменится')+'</div>'+dg.map(function(x){return '<div class="oe-sat">'+(x.ad?waHtmlEsc(x.ad)+': ':'')+'<b>'+odEtkiSayi(x.once.v)+' → '+odEtkiSayi(x.sonra.v)+'</b>'+(x.sonra.bitis?'<div class="oe-alt">'+bitisKisa(x.sonra.bitis)+'</div>':'')+'</div>';}).join('');
        else if(l.length&&d.tarih!==o.tarih){ayni=true;html='<div class="oe-bas">✓ '+L3('Ders sayısı değişmiyor','Lesson count stays the same','Число уроков не меняется')+': '+odEtkiSayi(l[0].once.v)+'</div>'+(l[0].sonra.bitis!==l[0].once.bitis&&l[0].sonra.bitis?'<div class="oe-alt">'+bitisKisa(l[0].once.bitis)+' → '+bitisKisa(l[0].sonra.bitis).replace(/^[^:]*: /,'')+'</div>':'');}
      }
    }
  }catch(e){html='';}
  if(el.__h===html)return;el.__h=html;el.className=ayni?'ayni':'';el.innerHTML=html;el.style.display=html?'':'none';
}
(function(){
  var m=document.getElementById('m-odeme'),z=0;if(!m)return;
  var planla=function(){if(!EDIT_ODEME&&!(document.getElementById('od-etki')||{}).__h)return;clearTimeout(z);z=setTimeout(odEtkiGoster,30);};
  ['input','change','click'].forEach(function(o){m.addEventListener(o,planla);});
  var ac=window.openOdemeModal;window.openOdemeModal=function(){var r=ac.apply(this,arguments);odEtkiGoster();return r;};
})();
</script>
</body>
</html>"""


def uygula(s):
    s = _de(s, '<input id="od-tarih" type="date"/></div>\n', '<input id="od-tarih" type="date"/></div>\n    <div id="od-etki" style="display:none;"></div>\n')
    s = _de(s, "    confirm_(onayBaslik('odeme_duzenle'),uyari+onayAciklama('odeme_duzenle','onay_duzenle_desc'),()=>saveOdemeDevam(siId,ogId,tutar));",
            """    const _etki=odEtkiMetin(odemeEtki(orijinal,odemeFormVeri(siId,ogId,tutar)));
    if(_etki)uyari+=L3('Kalan ders: ','Lessons left: ','Осталось уроков: ')+(_etki.includes('\\n')?'\\n':'')+_etki+'\\n\\n';
    confirm_(_etki?L3('Ders Sayısı Değişecek','Lesson Count Will Change','Число уроков изменится'):onayBaslik('odeme_duzenle'),uyari+onayAciklama('odeme_duzenle','onay_duzenle_desc'),()=>saveOdemeDevam(siId,ogId,tutar));""")
    # talepte ve geçmişte 'Ders sayısı' satırı (yazmadan önce hesaplanır)
    s = _de(s, "async function onayTalepGonder(tip,od,yeni){\n  try{\n",
            """async function onayTalepGonder(tip,od,yeni){
  try{
    const _farklar=tip==='odeme_duzenle'?onayFarklar(od,yeni).concat(odemeEtki(od,yeni).filter(x=>x.degisti).map(x=>({ad:L3('Ders sayısı','Lesson count','Число уроков')+(x.ad?' ('+x.ad+')':''),eski:odEtkiSayi(x.once.v),yeni:odEtkiSayi(x.sonra.v)}))):[];
""")
    s = _de(s, "{...ek,detay:onayFarklar(od,yeni)});", "{...ek,detay:_farklar});")
    s = _de(s, "      farklar:tip==='odeme_duzenle'?onayFarklar(od,yeni):[],", "      farklar:_farklar,")
    assert s.rstrip().endswith("</body>\n</html>")
    return s.rstrip()[:-len("</body>\n</html>")] + BLOK.lstrip("\n") + "\n"
