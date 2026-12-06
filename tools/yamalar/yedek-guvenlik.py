#!/usr/bin/env python3
"""Yedek güvenliği: JSON yedek indirme / Excel indirme / yedekten geri yükleme için şifre onayı,
geri yükleme öncesi bozuk-boş dosya koruması ve özet, yedek indirmede ilerleme çubuğu.
geri-yukle-hizli.py'den SONRA uygulanır. Kullanım: python3 tools/yamalar/yedek-guvenlik.py <hedef.html>"""
import sys, re, pathlib
p = pathlib.Path(sys.argv[1]); s = p.read_text(encoding='utf-8')
def rep(a, b, c=1):
    global s
    assert s.count(a) == c, (s.count(a), a[:70]); s = s.replace(a, b)

# 1) İlerleme kartı başlığı parametreli
rep("function geriYukleIlerleme(){", "function geriYukleIlerleme(baslik){")
rep('>Yedek geri yükleniyor</div><div id="gy-metin"', '>\'+(baslik||\'Yedek geri yükleniyor\')+\'</div><div id="gy-metin"')

# 2) Şifre onay penceresi: yeniden tasarım
eski_modal = re.search(r'<div class="overlay" id="m-sifre-onay">.*?\n</div></div>\n', s, re.S)
assert eski_modal
yeni_modal = '''<div class="overlay" id="m-sifre-onay"><div class="confirm-sheet so-kart">
  <div class="so-ikon" id="so-onay-ikon">🔐</div>
  <div class="so-baslik" id="so-onay-baslik">Emin misiniz?</div>
  <div id="so-onay-mesaj" class="so-mesaj"></div>
  <div id="so-onay-liste" class="so-liste"></div>
  <div class="field"><label>Şifreniz</label><input id="so-onay-sifre" type="password" autocomplete="new-password" placeholder="Giriş şifrenizi yazın" onkeydown="if(event.key==='Enter')sifreliOnayUygula()"/></div>
  <div id="so-onay-hata" style="display:none;color:var(--accent);font-size:12.5px;margin:-2px 0 8px;"></div>
  <button class="btn btn-danger" style="width:100%;padding:13px;" id="so-onay-btn" onclick="sifreliOnayUygula()">Devam Et</button>
  <button class="btn btn-ghost" style="width:100%;padding:13px;margin-top:4px;" onclick="sifreliOnayVazgec()">Vazgeç</button>
</div></div>
'''
s = s[:eski_modal.start()] + yeni_modal + s[eski_modal.end():]
CSS = """.so-kart{text-align:center;}
.so-ikon{width:52px;height:52px;margin:0 auto 10px;border-radius:16px;display:flex;align-items:center;justify-content:center;font-size:26px;background:color-mix(in srgb,var(--gold,#c9a24b) 16%,transparent);border:1px solid color-mix(in srgb,var(--gold,#c9a24b) 55%,transparent);}
.so-kart.so-tehlike .so-ikon{background:color-mix(in srgb,var(--accent) 16%,transparent);border-color:color-mix(in srgb,var(--accent) 60%,transparent);}
.so-baslik{font-family:Fraunces,serif;font-size:19px;font-weight:700;color:var(--gold,#c9a24b);margin-bottom:6px;}
.so-mesaj{font-size:13.5px;line-height:1.55;color:var(--text2);margin-bottom:10px;}
.so-liste{display:flex;flex-direction:column;gap:4px;margin-bottom:12px;text-align:left;}
.so-liste:empty{display:none;}
.so-satir{font-size:12.5px;line-height:1.45;padding:8px 10px;border-radius:10px;border:1px solid var(--border2);background:var(--surface2);color:var(--text2);}
.so-satir.uyari{border-color:color-mix(in srgb,var(--accent) 55%,transparent);background:color-mix(in srgb,var(--accent) 10%,transparent);color:var(--text);font-weight:600;}
.so-kart .field{text-align:left;}
"""
rep(".confirm-sheet{background:var(--surface);", CSS + ".confirm-sheet{background:var(--surface);")

# 3) sifreliOnayAc: seçenekler
rep("""function sifreliOnayAc(baslik,mesaj,islem){
  if(typeof drawerKapat==='function')drawerKapat();
  _SIFRELI_ISLEM=islem;
  document.getElementById('so-onay-baslik').textContent=baslik;
  document.getElementById('so-onay-mesaj').textContent=mesaj;""",
"""function sifreliOnayAc(baslik,mesaj,islem,opts){
  opts=opts||{};
  if(typeof drawerKapat==='function')drawerKapat();
  _SIFRELI_ISLEM=islem;
  document.getElementById('so-onay-baslik').textContent=baslik;
  document.getElementById('so-onay-mesaj').textContent=mesaj;
  document.getElementById('so-onay-ikon').textContent=opts.ikon||'🔐';
  const kart=document.querySelector('#m-sifre-onay .so-kart');if(kart)kart.classList.toggle('so-tehlike',!!opts.tehlike);
  const liste=document.getElementById('so-onay-liste');liste.innerHTML='';
  (opts.satirlar||[]).forEach(x=>{const d=document.createElement('div');d.className='so-satir'+(x.uyari?' uyari':'');d.textContent=x.t;liste.appendChild(d);});
  const ob=document.getElementById('so-onay-btn');ob.textContent=opts.btn||'Devam Et';ob.className='btn '+(opts.tehlike?'btn-danger':'btn-cyan');""")

# 4) Yedek indirme: şifre kapısı + ilerleme
rep("async function yedekal(){\n  const btn=document.getElementById('yedek-indir-btn');",
"""function yedekal(){
  sifreliOnayAc('Yedek indirme','Devam etmek için şifrenizi girmeniz gerekmektedir.',()=>yedekalGercek(),{ikon:'💾',btn:'Yedeği İndir',satirlar:[{t:'Yedek dosyası tüm öğrenci, ödeme ve ayar bilgilerini içerir. Güvenli bir yerde saklayın, kimseyle paylaşmayın.'}]});
}
async function yedekalGercek(){
  const _ilr=geriYukleIlerleme('Yedek hazırlanıyor');
  const btn=document.getElementById('yedek-indir-btn');""")
rep("""    for(const col of TUM_KOLEKSIYONLAR){
      try{veri[col]=await fsTumBelgeler(col);}""","""    let _kI=0;
    for(const col of TUM_KOLEKSIYONLAR){
      _ilr.guncelle(_kI++,TUM_KOLEKSIYONLAR.length,'Okunuyor: '+col);
      try{veri[col]=await fsTumBelgeler(col);}""")
rep("""  }catch(e){alert('Hata: '+e.message);}
  if(btn){btn.disabled=false;btn.textContent=t('json_yedek_indir');}
  setSyncing(false);
}""","""  }catch(e){alert('Hata: '+e.message);}
  _ilr.kapat();
  if(btn){btn.disabled=false;btn.textContent=t('json_yedek_indir');}
  setSyncing(false);
}""")

# 5) Excel: şifre kapısı
rep("function excelIndir(){", """function excelIndir(){
  sifreliOnayAc('Excel indirme','Devam etmek için şifrenizi girmeniz gerekmektedir.',()=>excelIndirGercek(),{ikon:'📊',btn:'Excel İndir',satirlar:[{t:'Dosya öğrenci, ödeme ve gelir bilgilerini içerir. Güvenli bir yerde saklayın, kimseyle paylaşmayın.'}]});
}
function excelIndirGercek(){""")

# 6) Geri yükleme: doğrulama + özet + şifre
rep("""      const veri=JSON.parse(e.target.result);
      const mevcutKoleksiyonlar=TUM_KOLEKSIYONLAR.filter(k=>Array.isArray(veri[k]));
      if(!mevcutKoleksiyonlar.length){alert(t('gecersiz_yedek'));return;}
      const kayitSayisi=mevcutKoleksiyonlar.reduce((s,k)=>s+veri[k].length,0);""",
"""      const veri=JSON.parse(e.target.result);
      if(!veri||typeof veri!=='object'||Array.isArray(veri)){alert(t('gecersiz_yedek'));input.value='';return;}
      const mevcutKoleksiyonlar=TUM_KOLEKSIYONLAR.filter(k=>Array.isArray(veri[k]));
      if(!mevcutKoleksiyonlar.length){alert(t('gecersiz_yedek'));input.value='';return;}
      // Boş / bozuk dosya koruması: temel koleksiyonlar dolu olmalı, kayıtlar nesne olmalı
      const TEMEL=[['ogrenciler','öğrenci'],['siniflar','sınıf'],['odemeler','ödeme']];
      const eksik=TEMEL.filter(([k])=>!Array.isArray(veri[k])||!veri[k].length).map(([,ad])=>ad);
      if(eksik.length){alert('Bu yedek dosyası boş ya da eksik görünüyor ('+eksik.join(', ')+' kaydı yok). Yanlış dosya olabilir; mevcut veriler korunması için geri yükleme durduruldu.');input.value='';return;}
      const bozuk=mevcutKoleksiyonlar.filter(k=>veri[k].some(x=>!x||typeof x!=='object'||Array.isArray(x)));
      if(bozuk.length){alert('Yedek dosyası bozuk görünüyor ('+bozuk.join(', ')+' içinde geçersiz kayıt var). Geri yükleme durduruldu.');input.value='';return;}
      const kayitSayisi=mevcutKoleksiyonlar.reduce((s,k)=>s+veri[k].length,0);""")
rep("      confirm_(t('yedekten_geri_yukle_baslik'),t('yedekten_geri_yukle_aciklama').replace('{n}',kayitSayisi).replace('{k}',mevcutKoleksiyonlar.length),async()=>{",
"""      const ozet=[{t:'Bu işlem GERİ ALINAMAZ. Şu anki tüm veriler silinip yerine yedekteki veriler yazılır.',uyari:true}];
      if(veri.tarih){try{ozet.push({t:'Yedek tarihi: '+new Date(veri.tarih).toLocaleString(LC(),{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'})});}catch(_){}}
      ozet.push({t:'Yedekte '+kayitSayisi+' kayıt, '+mevcutKoleksiyonlar.length+' koleksiyon var.'});
      [['ogrenciler','Öğrenci'],['siniflar','Sınıf'],['odemeler','Ödeme']].forEach(([k,ad])=>{
        const su=(S_RAW[k]||S[k]||[]).length,yd=veri[k].length;
        ozet.push({t:ad+': şu an '+su+' → yedekte '+yd,uyari:yd<su});
      });
      sifreliOnayAc('Yedekten geri yükle','Devam etmek için şifrenizi girmeniz gerekmektedir.',async()=>{""")
# kapanış: confirm_ ... }); → sifreliOnayAc ... },{opts});
rep("""        }catch(err){setSyncing(false);alert('Hata: '+err.message);}
      });
    }catch(err){alert('Hata: '+err.message);}
    input.value='';""","""        }catch(err){setSyncing(false);alert('Hata: '+err.message);}
      },{ikon:'⚠️',btn:'Geri Yükle',tehlike:true,satirlar:ozet});
    }catch(err){alert('Hata: '+err.message);}
    input.value='';""")
p.write_text(s, encoding='utf-8')
print('yama uygulandı')
