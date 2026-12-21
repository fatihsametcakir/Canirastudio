"""Kayıt türü kilidi (Fatih 22 Aralık 00:43): paketinde ders hakkı (1+) olan kaydın türü değiştirilemez, anahtar soluk;
hakkı 0 / eksi olan paket ve tek ders kaydı her zaman değiştirilebilir. Yalnızca engel; hesap ve mevcut haklar değişmez.
Teknik adı: business rule / guard clause (precondition) + disabled state."""

def _de(s, eski, yeni):
    assert s.count(eski) == 1, (s.count(eski), eski[:60])
    return s.replace(eski, yeni)

def uygula(s):
    s = _de(s, "function kayitTipDegistir(){\n", """function kayitTurKilitli(ogId,siId){ // paketinde ders hakkı varken tür değişmez; 0/eksi ve tek ders serbest
  const si=S.siniflar.find(s=>s.id===siId),k=si&&(si.kayitlar||[]).find(x=>x.ogrenciId===ogId);
  if(!k||k.tip!=='paket')return false;
  const h=hesaplaKayit(ogId,siId);return !!h&&(h.hak||0)>=1;
}
function kayitTurKilitUyari(){showToast(L3('Paketinde dersi var: kayıt türü değiştirilemez.','Package has lessons left: type can’t be changed.','В пакете есть занятия: тип изменить нельзя.'),'error');}
function kayitTipDegistir(){
""")
    s = _de(s, "const yeni=k.tip==='paket'?'tekders':'paket';\n", "if(kayitTurKilitli(k.ogrenciId,CUR_SINIF)){kayitTurKilitUyari();return;}\n  const yeni=k.tip==='paket'?'tekders':'paket';\n")
    s = _de(s, "  const donduruldu=!!k.donduruldu;\n  const _kiPasifMi=", "  const turKilit=kayitTurKilitli(k.ogrenciId,siId);\n  const donduruldu=!!k.donduruldu;\n  const _kiPasifMi=")
    s = _de(s, """<div class="kt-sw${k.tip==='paket'?'':' kt-tek'}" id="kt-sw" role="switch" """, """<div class="kt-sw${k.tip==='paket'?'':' kt-tek'}${turKilit?' kt-kilit':''}" id="kt-sw" role="switch" aria-disabled="${turKilit}" """)
    s = _de(s, "<div class=\"kt-not\">${L3('Kaydırın", "<div class=\"kt-not\">${turKilit?L3('Paketinde ders hakkı var. Tür, dersler bitince değiştirilebilir.','The package still has lessons. The type can be changed once they are used.','В пакете ещё есть занятия. Тип можно изменить, когда они закончатся.'):L3('Kaydırın")
    s = _de(s, ".kt-sw:active{cursor:grabbing}\n", ".kt-sw:active{cursor:grabbing}\n.kt-sw.kt-kilit{opacity:.4;filter:saturate(.5);cursor:default;}\n")
    s = _de(s, "if(!sw||sw._bekle||e.button>0)return;\n", "if(!sw||sw._bekle||e.button>0||sw.classList.contains('kt-kilit'))return;\n")
    s = _de(s, "function bitir(sw,tgt){\n", "function bitir(sw,tgt){\n  if(sw.classList.contains('kt-kilit')){kayitTurKilitUyari();return;}\n")
    s = _de(s, "var kok=document.getElementById('m-kayit-islem-content');if(!kok)return;\n", "var kok=document.getElementById('m-kayit-islem-content');if(!kok)return;\nkok.addEventListener('click',function(e){var sw=e.target.closest&&e.target.closest('.kt-sw.kt-kilit');if(sw)kayitTurKilitUyari();});\n")
    # eski hata: yeni çizilen anahtarın başlangıç konumu bilinmiyordu (_p boş = sol); tek ders kaydında ilk dokunuş boşa gidiyordu
    s = _de(s, "  sw._id=(sw._id||0)+1;\n  var W=", "  if(sw._p==null)sw._p=+sw.dataset.p;\n  sw._id=(sw._id||0)+1;\n  var W=")
    s = _de(s, "  var orig=+sw.dataset.p;\n", "  var orig=+sw.dataset.p;if(sw._p==null)sw._p=orig;\n")
    return s
