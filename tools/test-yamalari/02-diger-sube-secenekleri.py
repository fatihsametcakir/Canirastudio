"""TEST-only: taşıma listesinde (sınıf içi İşlemler paneli ve öğrenci detayı) diğer şubelerin aktif sınıfları da
"Diğer şubeler" grubu altında seçilebilir. Şube seçici/ayrı buton eklenmedi; yalnızca altyapıyı denemek için."""
def uygula(s):
    def r(a,b):
        assert s.count(a)==1,(s.count(a),a[:80])
        return s.replace(a,b)
    s=r("// Sınıfı şubeden bağımsız bulur","""// Taşıma listesi için: diğer şubelerin aktif sınıfları (2+ şube varsa)
function digerSubeSinifleri(){
  if(!(SUBE.liste.length>=2&&SUBE.aktif))return [];
  return ((S_RAW&&S_RAW.siniflar)||[]).filter(x=>sinifSubeIdsi(x)!==SUBE.aktif&&(x.durum||'aktif')!=='pasif');
}
// Aktif şubenin sınıfları: 2+ şube varsa şube adıyla gruplanır
function buSubeSecenekHtml(liste){
  const o=liste.map(x=>'<option value="'+x.id+'">'+x.ad+'</option>').join('');
  if(!(SUBE.liste.length>=2&&SUBE.aktif))return o;
  const b=SUBE.liste.find(z=>z.id===SUBE.aktif);
  return '<optgroup label="'+String(b?b.ad:'?').replace(/"/g,'&quot;')+' şubesi (bu şube)">'+o+'</optgroup>';
}
function subeAdiSinif(si){const b=SUBE.liste.find(z=>z.id===sinifSubeIdsi(si));return b?b.ad:'';}
function digerSubeSecenekHtml(){
  const l=digerSubeSinifleri();if(!l.length)return '';
  const by={};l.forEach(x=>{const b=SUBE.liste.find(z=>z.id===sinifSubeIdsi(x));const ad=b?b.ad:'?';(by[ad]=by[ad]||[]).push(x);});
  return Object.keys(by).map(ad=>'<optgroup label="'+String(ad).replace(/"/g,'&quot;')+' şubesi">'+by[ad].map(x=>'<option value="'+x.id+'">'+x.ad+'</option>').join('')+'</optgroup>').join('');
}
// Sınıfı şubeden bağımsız bulur""")
    s=r("const tasHTML=diger.length?`<div class=\"field\"><label>Taşınacak Sınıf</label><select id=\"ki-sinif\" onchange=\"document.getElementById('ki-tasi-btn').disabled=!this.value\"><option value=\"\" selected>Sınıf seçin…</option>${diger.map(s=>`<option value=\"${s.id}\">${s.ad}</option>`).join('')}</select>",
        "const tasHTML=(diger.length||digerSubeSinifleri().length)?`<div class=\"field\"><label>Taşınacak Sınıf</label><select id=\"ki-sinif\" onchange=\"document.getElementById('ki-tasi-btn').disabled=!this.value\"><option value=\"\" selected>Sınıf seçin…</option>${buSubeSecenekHtml(diger)}${digerSubeSecenekHtml()}</select>")
    s=r("const tasiSecenek=diger.map(x=>`<option value=\"${x.id}\">${x.ad}</option>`).join('');","const tasiSecenek=buSubeSecenekHtml(diger)+digerSubeSecenekHtml();")
    s=r(":(diger.length?`<div class=\"field\" style=\"margin:8px 0 6px;\">",":((diger.length||digerSubeSinifleri().length)?`<div class=\"field\" style=\"margin:8px 0 6px;\">")
    s=r("  const hedef=S.siniflar.find(s=>s.id===ctx.hedefId);\n  document.getElementById('og-ekle-sec-baslik')","  const hedef=sinifBulTum(ctx.hedefId);\n  document.getElementById('og-ekle-sec-baslik')")
    # onay penceresinde farklı şube uyarısı
    s=r("  document.getElementById('og-ekle-sec-baslik').textContent=(hedef?hedef.ad:'')+(ekSecenegi?' sınıfına ekle':' sınıfına taşı');",
"  const _farkliSube=SUBE.liste.length>=2&&hedef&&sinifSubeIdsi(hedef)!==SUBE.aktif;\n  document.getElementById('og-ekle-sec-baslik').textContent=(hedef?hedef.ad:'')+(_farkliSube?' ('+subeAdiSinif(hedef)+' şubesi)':'')+(ekSecenegi?' sınıfına ekle':' sınıfına taşı');")
    s=r("TASI_UYARI_METNI+'\\n\\n'+onayAciklama('ogrenci_tasi');","TASI_UYARI_METNI+(_farkliSube?'\\n\\n⚠ FARKLI ŞUBE: öğrenci '+subeAdiSinif(hedef)+' şubesindeki sınıfa geçecek. Verilmiş dersler bu şubede kalır, kalan dersler ve ödemenin kalan kısmı '+subeAdiSinif(hedef)+' şubesine geçer.':'')+'\\n\\n'+onayAciklama('ogrenci_tasi');")
    return s
