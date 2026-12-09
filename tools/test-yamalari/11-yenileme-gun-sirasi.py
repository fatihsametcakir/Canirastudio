"""YALNIZCA TEST (Fatih onaylayınca index.html'e taşınır, bu dosya silinir): Ana Sayfa → Paket Yenileme → "Süreye Göre" grupları
(Paketi Bitti / Son Ders Kaldı) içinde öğrenciler sınıfın gününe göre Pazartesi→Pazar sıralanır (aynı günde saate, sonra ada göre);
yalnızca listede GERÇEKTEN bulunan günler için küçük gün başlığı çıkar (tüm günler konmaz). Günü olmayan sınıflar en sonda. Yalnızca gösterim sırası."""
def rep(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:80]); return s.replace(a, b)

HELP = r'''  // Gün sırası (Süreye Göre): Pazartesi→Pazar
  const YEN_GUNLER=['pazartesi','salı','çarşamba','perşembe','cuma','cumartesi','pazar'];
  function yenGunIdx(si){const i=YEN_GUNLER.indexOf(String((si&&si.gun)||'').toLocaleLowerCase('tr').trim());return i<0?99:i;}
  function yenGunSirala(items){
    return items.slice().sort((a,b)=>yenGunIdx(a.sinif)-yenGunIdx(b.sinif)
      ||String(a.sinif.saat||'').localeCompare(String(b.sinif.saat||''))
      ||String(a.sinif.ad||'').localeCompare(String(b.sinif.ad||''),'tr')
      ||(a.og.ad+' '+(a.og.soyad||'')).localeCompare(b.og.ad+' '+(b.og.soyad||''),'tr'));
  }
  function yenGunBaslikHtml(si,ilk){
    const g=yenGunIdx(si)<99?si.gun:L3('Gün belirtilmemiş','No day set','День не указан');
    return '<div class="yen-gun-baslik" style="display:flex;align-items:center;gap:8px;padding:'+(ilk?'0':'6px')+' 2px 4px;font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--text3);"><span>'+g+'</span><span style="flex:1;height:1px;background:color-mix(in srgb,var(--text) 18%,transparent);"></span></div>';
  }

'''
def uygula(s):
    s = rep(s, "  // Yenileme accordion helper\n", HELP + "  // Yenileme accordion helper\n")
    s = rep(s, "    const acik=YEN_ACIK.has(grupId);\n    const kartlar=items.map(({og,kayit,sinif,dl,hesap})=>{\n",
            "    const acik=YEN_ACIK.has(grupId);\n    const _gunlu=(grupId==='yen_bitti'||grupId==='yen_son');if(_gunlu)items=yenGunSirala(items);let _sonGun=null;\n    const kartlar=items.map(({og,kayit,sinif,dl,hesap})=>{\n      let _gb='';if(_gunlu){const _gi=yenGunIdx(sinif);if(_gi!==_sonGun){_gb=yenGunBaslikHtml(sinif,_sonGun===null);_sonGun=_gi;}}\n")
    s = rep(s, 'return `<div class="pay-alert ${cls}" style="margin-bottom:6px;padding:8px 10px;">', 'return _gb+`<div class="pay-alert ${cls}" style="margin-bottom:6px;padding:8px 10px;">')
    # Sınıfa Göre: sınıf kartları da güne (Pazartesi→Pazar), sonra saate, sonra ada göre
    s = rep(s, "Object.entries(sinifMap).sort((a,b)=>a[0].localeCompare(b[0],'tr')).forEach(",
            "Object.entries(sinifMap).sort((a,b)=>yenGunIdx(a[1].si)-yenGunIdx(b[1].si)||String(a[1].si.saat||'').localeCompare(String(b[1].si.saat||''))||a[0].localeCompare(b[0],'tr')).forEach(")
    s = rep(s, "/*TX_END*/", "[`Gün belirtilmemiş`,`No day set`,`День не указан`],\n/*TX_END*/")
    return s
