"""HASTALIK (RAPORLU) hediye ders: ödeme ekranında 1–3 hediye derste ayrı sebep; 1 ders, her 4 derslik pakette bir kez. Hesap hediye dersle AYNI (yeni ders hesabı yok), yalnız giriş kuralı + etiket.
(Fatih 24 Aralık 23:37 "yap"; teknik adı: reason code / quota guard)"""
def _de(s, eski, yeni, n=1):
    assert s.count(eski) == n, (s.count(eski), eski[:90])
    return s.replace(eski, yeni)

JS = r"""
// ── Hastalık (raporlu) hediye ders ── her 4 derslik pakette 1 kez; paket, ödeme tarihinden önceki (ya da o günkü) son derse göre bulunur
function hastaPaketi(ogId,siId,tarih){ // [ilk ders, son ders] ya da null
  const p=[];hesaplaOdemeDersTarihleri(ogId,siId).forEach(x=>{if(x.od.odTip==='tekders')return;for(let i=0;i<x.tarihler.length;i+=4)p.push(x.tarihler.slice(i,i+4));});
  p.sort((a,b)=>a[0].localeCompare(b[0]));
  const g=p.filter(x=>x[0]<=tarih);const q=g.length?g[g.length-1]:null;return q?[q[0],q[q.length-1]]:null;
}
function hastaDurum(ogId,siId,tarih,haric){ // {paket, eski: aynı pakette daha önce verilen}
  const paket=hastaPaketi(ogId,siId,tarih);
  const eski=paket&&S.odemeler.find(o=>o.hastalik&&o.id!==haric&&o.ogrenciId===ogId&&o.sinifId===siId&&(hastaPaketi(ogId,siId,o.tarih)||[])[0]===paket[0]);
  return{paket,eski:eski||null};
}
function hastaEngel(ogId,siId,tarih,haric){
  const d=hastaDurum(ogId,siId,tarih,haric);
  if(!d.paket)return L3('Bu tarihte başlamış bir paketi yok.','No package has started by this date.','К этой дате нет начатого пакета.');
  if(d.eski)return L3('Bu pakette hastalık hakkı kullanıldı: ','Sick allowance already used in this package: ','В этом пакете право по болезни использовано: ')+formatDateUzun(d.eski.tarih);
  return '';
}
function odHastaCiz(){
  const sat=document.getElementById('od-hasta-satir'),h=document.getElementById('od-hasta'),hed=document.getElementById('od-hediye');if(!sat||!h||!hed)return;
  const siId=document.getElementById('od-sinif').value,ogId=document.getElementById('od-ogrenci').value,si=S.siniflar.find(x=>x.id===siId),k=si&&(si.kayitlar||[]).find(x=>x.ogrenciId===ogId);
  const goster=hed.checked&&OD_TIP==='tekders'&&(h.checked||(!!k&&k.tip==='paket'));
  sat.style.display=goster?'flex':'none';if(!goster)h.checked=false;
  const ad=document.getElementById('od-th-adet-satir');if(ad)ad.style.display=hed.checked&&OD_TIP==='tekders'&&!h.checked?'flex':'none';
  if(h.checked)odThAdetSec(1);if(!goster)return;
  const e=hastaEngel(ogId,siId,document.getElementById('od-tarih').value||bugunTarih(),EDIT_ODEME);
  sat.querySelector('b').textContent=L3('Hastalık (Raporlu)','Sick (With Report)','Болезнь (со справкой)');
  const n=sat.querySelector('small');n.textContent=e||L3('1 ders. Her 4 derslik pakette bir kez.','1 lesson. Once per 4-lesson package.','1 урок. Один раз за пакет из 4 уроков.');n.classList.toggle('od-hasta-yok',!!e);
}
let OD_HEDIYE_ONCEKI_TUTAR='';"""

SATIR = """<label class="bol-kutu" id="od-hasta-satir" for="od-hasta" style="display:none;"><input type="checkbox" id="od-hasta" onchange="odHastaCiz()"/><span class="bol-ik"></span><span class="bol-metin"><b></b><small></small></span></label>
<style id="od-hasta-css">#od-hasta-satir{margin:0 0 6px}#od-hasta-satir .od-hasta-yok{color:var(--amber)}</style>
"""

def uygula(s):
    s = _de(s, "\nlet OD_HEDIYE_ONCEKI_TUTAR='';", JS)
    i = s.index('    <div id="od-th-adet-satir"'); j = s.index('\n', i)
    s = s[:j+1] + SATIR + s[j+1:]
    s = _de(s, "?'flex':'none';}odThAdetSec();\n", "?'flex':'none';}odThAdetSec();odHastaCiz();\n")
    s = _de(s, "od.dersSayisiOzel)));}odHediyeDegisti();}}}", "od.dersSayisiOzel)));}document.getElementById('od-hasta').checked=!!od.hastalik;odHediyeDegisti();}}}")
    s = _de(s, "OD_HEDIYE_ONCEKI_TUTAR='';}OD_BOS=", "OD_HEDIYE_ONCEKI_TUTAR='';const _hs=document.getElementById('od-hasta');if(_hs)_hs.checked=false;}OD_BOS=")
    s = _de(s, "function odOgrenciChange(){", "function odOgrenciChange(){try{odHastaCiz();}catch(e){}")
    s = _de(s, '<input id="od-tarih" type="date"', '<input id="od-tarih" onchange="odHastaCiz()" type="date"')
    s = _de(s, "['od-hediye-satir','od-th-adet-satir']", "['od-hediye-satir','od-th-adet-satir','od-hasta-satir']")
    # kayıt
    s = _de(s, "||{}).value,10)||1}:{}),ogrenciId:ogId", "||{}).value,10)||1}:{}),...((_hed&&OD_TIP==='tekders'&&document.getElementById('od-hasta').checked)?{hastalik:true,dersSayisiOzel:1}:(EDIT_ODEME&&(S.odemeler.find(o=>o.id===EDIT_ODEME)||{}).hastalik)?{hastalik:false}:{}),ogrenciId:ogId")
    s = _de(s, "    eksikTemizle('m-odeme');\n    // Aynı dönem", "    eksikTemizle('m-odeme');\n    if(document.getElementById('od-hasta').checked&&OD_TIP==='tekders'){const _he=hastaEngel(ogId,siId,document.getElementById('od-tarih').value||bugunTarih(),EDIT_ODEME);if(_he){showToast(_he,'error');return;}}\n    // Aynı dönem")
    s = _de(s, "?('h:'+(x.dersSayisiOzel", "?('h:'+(x.hastalik?'r':'')+(x.dersSayisiOzel")
    # etiketler
    s = _de(s, "return od&&od.hediye?'🎁 Hediye':", "return od&&od.hastalik?'🎁 '+L3('Hastalık (Raporlu)','Sick (With Report)','Болезнь (со справкой)'):od&&od.hediye?'🎁 Hediye':")
    s = _de(s, "f:v=>v?'Evet':'Hayır',eq:(x,y)=>!!x===!!y},\n];", "f:v=>v?'Evet':'Hayır',eq:(x,y)=>!!x===!!y},\n  {k:'hastalik',a:'onay_a_hasta',f:v=>v?'Evet':'Hayır',eq:(x,y)=>!!x===!!y},\n];")
    for a, y in (("onay_a_hediye:'Hediye',", "onay_a_hasta:'Hastalık (Raporlu)',"), ("onay_a_hediye:'Gift',", "onay_a_hasta:'Sick (With Report)',"), ("onay_a_hediye:'Подарок',", "onay_a_hasta:'Болезнь (со справкой)',")):
        s = _de(s, a, a + ' ' + y)
    s = _de(s, "function onayOdemeOzet(od){return [onayTL(od.tutar),", "function onayOdemeOzet(od){return [onayTL(od.tutar),od.hastalik?'Hastalık (Raporlu)':null,")
    s = _de(s, "_hedEt='🎁 '+(_ders?", "_hedEt='🎁 '+(_o&&_o.hastalik?L3('1 Ders','1 Lesson','1 урок'):_ders?")
    return _de(s, "TX_EKSTRA=[", "TX_EKSTRA=[\n  ['Hastalık (Raporlu)','Sick (With Report)','Болезнь (со справкой)'],")
