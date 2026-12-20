"""(1) Dil düğmesi (TR/EN/RU) artık döngü yerine seçicinin altında açılan combo box (Fatih 20 Aralık 23:12: 'dil seçimi butonunu combo box'a çevir;
basınca aşağıda 3 dil seçeneği çıksın'; YALNIZCA TEST; yalnızca etkileşim; teknik adı: anchored dropdown / combo box). Mevcut `acCombo` kullanılır
(gerçek select yerine seçenek listesi + seçili sıra veren küçük nesne); 5 düğme (yönetici, giriş, portal, eğitmen, asistan) aynı. Düğme yazısı noktalı
dönüşüm animasyonu aynen (metin değişince gözlemci tetikler; tıklamada başlatan dinleyici kalktı, çünkü seçim yapılmadan kapanırsa animasyon takılırdı).
(2) Öğrenciler satırında Dondur/Çöz düğmesi Aktif/Pasif düğmesiyle aynı boyda (Fatih 20 Aralık 23:11; yalnızca görünüm). Yeni metin yok."""

def _de(s, eski, yeni):
    assert s.count(eski) == 1, (s.count(eski), eski[:70])
    return s.replace(eski, yeni)

def uygula(s):
    # combo yardımcısı dışarı açılır
    s = _de(s, "  window.cbKapat=function(){if(ov){ov.remove();ov=null;}window.CB_ACIK=false;};",
"""  window.cbKapat=function(){if(ov){ov.remove();ov=null;}window.CB_ACIK=false;};
  window.dilCombo=function(btn){
    var D=['tr','en','ru'],AD=['Türkçe','English','Русский'];
    var sahte={options:AD.map(function(a){return {textContent:a};}),selectedIndex:Math.max(0,D.indexOf(LANG)),
      getBoundingClientRect:function(){return btn.getBoundingClientRect();},
      dispatchEvent:function(e){if(e.type==='change'){var y=D[sahte.selectedIndex];if(y&&y!==LANG){LANG=y;localStorage.setItem('appLang',LANG);applyLang();}}return true;}};
    acCombo(sahte);
  };""")
    # tıklama: menü yeniden kurulunca düğmeler yenilendiği için dinleyici belgeye (yakalama aşaması) bağlanır; düğmenin kendi onclick'i (cycleLang) hiç çalışmaz
    s = _de(s, "  window.dilCombo=function(btn){",
"  document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('#langBtn,#langBtnPortal,#langBtnEg,#langBtnAs,#langBtnLogin');if(!b)return;e.preventDefault();e.stopImmediatePropagation();window.dilCombo(b);},true);\n  window.dilCombo=function(btn){")
    # noktalı dönüşümü artık yalnızca metin değişimi (gözlemci) başlatır
    s = _de(s, "  b.addEventListener('click',function(){baslat(b,b.textContent);},true);\n", "")
    # düğmelerin onclick'i 'cycleLang()' kalır (menü sığdırıcıları onclick metnine bakıyor olabilir); işlev artık combo açar
    # Dondur boyu = Aktif/Pasif boyu
    s = _de(s, """style="padding:4px 8px;font-size:13px;line-height:1;" title="${_tt}" """,
                """style="padding:4px 8px;font-size:11px;min-width:46px;height:25px;box-sizing:border-box;" title="${_tt}" """)
    s = _de(s, """<button class="btn ${p?'btn-amber':'btn-green'} btn-sm" style="padding:4px 8px;font-size:11px;" onclick="toggleOgrenciDurum""",
                """<button class="btn ${p?'btn-amber':'btn-green'} btn-sm" style="padding:4px 8px;font-size:11px;min-width:46px;height:25px;box-sizing:border-box;" onclick="toggleOgrenciDurum""")
    return s
