#!/usr/bin/env python3
"""Yedekleme bölümüne 'Otomatik Yedek Durumu' takvimi (son 28 gün, GitHub Actions çalışmalarından). Kullanım: python3 tools/yamalar/yedek-takvim.py <hedef.html>"""
import sys, pathlib
p = pathlib.Path(sys.argv[1]); s = p.read_text(encoding='utf-8')
def rep(a, b, c=1):
    global s
    assert s.count(a) == c, (s.count(a), a[:70]); s = s.replace(a, b)

HTML = '''      <div class="acc-body" id="acc-yedek">
        <div class="yd-kart" id="yd-kart">
          <div class="yd-ust"><div class="yd-baslik">Otomatik Yedek Durumu</div><button class="yd-yenile" onclick="yedekDurumYukle(true)" aria-label="Yenile" title="Yenile">↻</button></div>
          <div class="yd-ozet" id="yd-ozet">Yükleniyor…</div>
          <div class="yd-hafta"><span>Pt</span><span>Sa</span><span>Ça</span><span>Pe</span><span>Cu</span><span>Ct</span><span>Pz</span></div>
          <div class="yd-grid" id="yd-grid"></div>
          <div class="yd-detay" id="yd-detay">Bir güne dokun, ayrıntısı burada görünür.</div>
          <div class="yd-efsane"><span><i class="yd-ok"></i>Başarılı</span><span><i class="yd-hata"></i>Başarısız</span><span><i class="yd-yok"></i>Alınmadı</span></div>
        </div>
        <div class="drawer-sep"></div>
'''
rep('      <div class="acc-body" id="acc-yedek">\n', HTML)

CSS = """.yd-kart{padding:6px 4px 2px;}
.yd-ust{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;}
.yd-baslik{font-family:Fraunces,serif;font-size:14px;font-weight:700;color:var(--gold,#c9a24b);}
.yd-yenile{border:1px solid var(--border2);background:var(--surface2);color:var(--text2);border-radius:10px;width:30px;height:30px;font-size:15px;cursor:pointer;}
.yd-ozet{font-size:12.5px;line-height:1.45;color:var(--text2);margin-bottom:8px;padding:8px 10px;border-radius:10px;border:1px solid var(--border2);background:var(--surface2);}
.yd-ozet.ok{border-color:color-mix(in srgb,var(--green) 55%,transparent);background:color-mix(in srgb,var(--green) 10%,transparent);color:var(--text);}
.yd-ozet.hata{border-color:color-mix(in srgb,var(--accent) 60%,transparent);background:color-mix(in srgb,var(--accent) 12%,transparent);color:var(--text);font-weight:600;}
.yd-hafta,.yd-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;}
.yd-hafta span{font-size:10px;text-align:center;color:var(--text3);letter-spacing:.04em;margin-bottom:2px;}
.yd-gun{aspect-ratio:1/1;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:600;border:1.5px solid transparent;padding:0;cursor:pointer;font-family:inherit;background:var(--surface2);color:var(--text3);}
.yd-gun.ok{background:color-mix(in srgb,var(--green) 28%,transparent);border-color:var(--green);color:var(--text);}
.yd-gun.hata{background:color-mix(in srgb,var(--accent) 30%,transparent);border-color:var(--accent);color:var(--text);}
.yd-gun.yok{background:transparent;border:1.5px dashed color-mix(in srgb,var(--accent) 70%,transparent);color:var(--text2);}
.yd-gun.bekle{background:transparent;border:1.5px dashed var(--border2);color:var(--text3);}
.yd-gun.bugun{box-shadow:0 0 0 2px var(--surface),0 0 0 3.5px var(--gold,#c9a24b);}
.yd-gun.sec{transform:scale(1.12);}
.yd-bos{visibility:hidden;}
.yd-detay{font-size:12px;color:var(--text2);margin:8px 2px 6px;min-height:18px;line-height:1.4;}
.yd-efsane{display:flex;gap:12px;font-size:11px;color:var(--text3);margin-bottom:4px;}
.yd-efsane i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px;vertical-align:-1px;}
.yd-efsane .yd-ok{background:var(--green);}.yd-efsane .yd-hata{background:var(--accent);}.yd-efsane .yd-yok{border:1.5px dashed var(--accent);box-sizing:border-box;}
"""
rep(".confirm-sheet{background:var(--surface);", CSS + ".confirm-sheet{background:var(--surface);")

rep("  if(acik&&id==='acc-guvenlik')", "  if(acik&&id==='acc-yedek'&&typeof yedekDurumYukle==='function')yedekDurumYukle();\n  if(acik&&id==='acc-guvenlik')")

JS = r"""// ── Otomatik yedek durumu (son 28 gün): GitHub Actions 'backup.yml' çalışmalarından ──
const YEDEK_REPO='fatihsametcakir/Canirastudio';
let _YD={zaman:0,gunler:{}};
function ydTrTarih(iso){return new Date(iso).toLocaleDateString('sv-SE',{timeZone:'Europe/Istanbul'});}
function ydTrSaat(iso){return new Date(iso).toLocaleTimeString('tr-TR',{timeZone:'Europe/Istanbul',hour:'2-digit',minute:'2-digit'});}
async function yedekDurumYukle(zorla){
  const ozet=document.getElementById('yd-ozet'),grid=document.getElementById('yd-grid');
  if(!ozet||!grid)return;
  if(!zorla&&_YD.zaman&&Date.now()-_YD.zaman<120000){yedekDurumCiz();return;}
  ozet.className='yd-ozet';ozet.textContent='Yükleniyor…';
  try{
    const r=await fetch(`https://api.github.com/repos/${YEDEK_REPO}/actions/workflows/backup.yml/runs?per_page=100`,{headers:{Accept:'application/vnd.github+json'}});
    if(!r.ok)throw new Error('GitHub '+r.status);
    const d=await r.json();
    const gunler={};
    (d.workflow_runs||[]).forEach(run=>{
      const g=ydTrTarih(run.created_at);
      const durum=run.status!=='completed'?'bekle':run.conclusion==='success'?'ok':'hata';
      (gunler[g]=gunler[g]||[]).push({durum,saat:ydTrSaat(run.created_at),tur:run.event==='workflow_dispatch'?'elle':'otomatik'});
    });
    _YD={zaman:Date.now(),gunler};
    yedekDurumCiz();
  }catch(e){
    ozet.className='yd-ozet hata';ozet.textContent='Yedek durumu alınamadı ('+e.message+'). İnternet bağlantını kontrol edip ↻ ile yeniden dene.';
  }
}
function yedekDurumCiz(){
  const ozet=document.getElementById('yd-ozet'),grid=document.getElementById('yd-grid');if(!ozet||!grid)return;
  const bugun=bugunTarih(),G=_YD.gunler,GUN=28;
  const gunler=[];
  for(let i=GUN-1;i>=0;i--){const d=new Date(bugun+'T12:00:00');d.setDate(d.getDate()-i);gunler.push(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'));}
  const durumDe=t=>{const l=G[t];if(!l)return t===bugun?'bekle':'yok';if(l.some(x=>x.durum==='ok'))return 'ok';if(l.some(x=>x.durum==='bekle'))return 'bekle';return 'hata';};
  const ilkHaftaGunu=(new Date(gunler[0]+'T12:00:00').getDay()+6)%7; // Pazartesi=0
  let h='';for(let i=0;i<ilkHaftaGunu;i++)h+='<span class="yd-gun yd-bos"></span>';
  let ok=0,hata=0,yok=0;
  gunler.forEach(t=>{
    const du=durumDe(t);if(du==='ok')ok++;else if(du==='hata')hata++;else if(du==='yok')yok++;
    h+=`<button class="yd-gun ${du}${t===bugun?' bugun':''}" data-t="${t}" onclick="yedekDurumGun('${t}')" aria-label="${t}">${+t.slice(8)}</button>`;
  });
  grid.innerHTML=h;
  // En son başarılı yedek
  const hepsi=[];Object.keys(G).forEach(t=>G[t].forEach(x=>{if(x.durum==='ok')hepsi.push(t+' '+x.saat);}));
  hepsi.sort();const son=hepsi[hepsi.length-1];
  let metin,sinif='';
  if(!son){metin='Başarılı yedek bulunamadı!';sinif='hata';}
  else{
    const [st,ss]=son.split(' ');
    const fark=Math.round((new Date(bugun+'T12:00:00')-new Date(st+'T12:00:00'))/86400000);
    const gunMetin=fark===0?'bugün':fark===1?'dün':fark+' gün önce';
    metin='Son başarılı yedek: '+gunMetin+' '+ss+'. Son '+GUN+' günde '+ok+' gün başarılı'+(hata?', '+hata+' gün başarısız':'')+(yok?', '+yok+' gün yedek alınmadı':'')+'.';
    sinif=(fark>=2||hata>0)?'hata':'ok';
    if(fark>=2)metin='⚠ Son başarılı yedek '+gunMetin+' alındı! '+metin.split('. ').slice(1).join('. ');
  }
  ozet.className='yd-ozet '+sinif;ozet.textContent=metin;
}
function yedekDurumGun(t){
  document.querySelectorAll('#yd-grid .yd-gun').forEach(b=>b.classList.toggle('sec',b.dataset.t===t));
  const l=_YD.gunler[t],el=document.getElementById('yd-detay');if(!el)return;
  const ad=new Date(t+'T12:00:00').toLocaleDateString('tr-TR',{day:'numeric',month:'long',weekday:'long'});
  if(!l){el.textContent=ad+': '+(t===bugunTarih()?'bugünkü yedek henüz alınmadı.':'bu gün yedek alınmadı.');return;}
  el.textContent=ad+': '+l.map(x=>(x.durum==='ok'?'✓ başarılı':x.durum==='hata'?'✕ başarısız':'⏳ sürüyor')+' ('+x.saat+', '+x.tur+')').join(' · ');
}
"""
rep("let _SIFRELI_ISLEM=null;", JS + "\nlet _SIFRELI_ISLEM=null;")
p.write_text(s, encoding='utf-8'); print('yama uygulandı')
