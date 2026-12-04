#!/usr/bin/env python3
"""Yedekten Geri Yükle'yi hızlandırır: toplu yazma/silme (tek istekte 400 kayıt), yeniden deneme,
ilerleme çubuğu ve ekranın kapanmasını engelleme (wake lock).
Kullanım: python3 tools/yamalar/geri-yukle-hizli.py <hedef.html>   (hedefi yerinde değiştirir)"""
import sys, re, pathlib
p = pathlib.Path(sys.argv[1]); s = p.read_text(encoding='utf-8')

HELPER = r"""// ── Yedekten geri yükleme yardımcıları: toplu commit + ilerleme göstergesi ──
async function fsTopluCommit(writes){
  const url=`https://firestore.googleapis.com/v1/projects/${FS_PROJECT}/databases/(default)/documents:commit?key=${FS_KEY}`;
  let son=null;
  for(let d=0;d<4;d++){
    let kalici=false;
    try{
      const r=await fsFetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({writes})});
      if(r.ok)return;
      const j=await r.json().catch(()=>({}));
      son=new Error((j.error&&j.error.message)||('HTTP '+r.status));
      kalici=r.status>=400&&r.status<500&&r.status!==429; // yetki/format hatası: tekrar denemenin anlamı yok
    }catch(e){son=e;}
    if(kalici)throw son;
    await new Promise(z=>setTimeout(z,900*(d+1))); // kısa ağ kopmalarında yeniden dene
  }
  throw son||new Error('Toplu yazma başarısız');
}
function geriYukleIlerleme(){
  const el=document.createElement('div');
  el.style.cssText='position:fixed;left:50%;top:30px;transform:translateX(-50%);width:min(92vw,420px);z-index:2147482000;background:var(--surface2,#16161f);border:1px solid var(--gold,#c9a24b);border-radius:16px;padding:14px 16px 16px;box-shadow:0 12px 36px rgba(0,0,0,.55);font-family:inherit;color:var(--text,#fff);';
  el.innerHTML='<div style="font-weight:800;font-size:15px;color:var(--gold,#c9a24b);">Yedek geri yükleniyor</div><div id="gy-metin" style="font-size:13px;color:var(--text2,#bbb);margin:4px 0 10px;">Hazırlanıyor…</div><div style="height:8px;border-radius:99px;background:rgba(255,255,255,.12);overflow:hidden;"><div id="gy-bar" style="height:100%;width:0%;border-radius:99px;background:linear-gradient(90deg,var(--gold,#c9a24b),#e8c872);transition:width .25s;"></div></div><div style="font-size:11px;color:var(--text3,#888);margin-top:8px;">Ekranı kapatmayın, sekmeyi değiştirmeyin.</div>';
  document.body.appendChild(el);
  let kilit=null;try{if(navigator.wakeLock)navigator.wakeLock.request('screen').then(k=>{kilit=k;}).catch(()=>{});}catch(e){}
  return{
    guncelle(yapilan,toplam,metin){const b=el.querySelector('#gy-bar'),m=el.querySelector('#gy-metin');if(b)b.style.width=(toplam?Math.min(100,Math.round(yapilan*100/toplam)):100)+'%';if(m)m.textContent=metin+' · '+yapilan+' / '+toplam;},
    kapat(){try{if(kilit)kilit.release();}catch(e){}el.remove();}
  };
}
"""

a = "function geriYukle(input){"
assert s.count(a) == 1
s = s.replace(a, HELPER + a)

pat = re.compile(r"          for\(const k of mevcutKoleksiyonlar\)\{\n            await sildKoleksiyon\(k\);\n          \}\n          const yazBatch=async.*?          for\(const k of mevcutKoleksiyonlar\)\{\n            await yazBatch\(k,veri\[k\]\);\n          \}\n", re.S)
assert len(pat.findall(s)) == 1
YENI = r"""          const ilr=geriYukleIlerleme();
          try{
            // 1) Silinecek kayıtları bul, 2) toplu sil, 3) yedektekileri toplu yaz
            const silinecek=[];
            for(const k of mevcutKoleksiyonlar){
              ilr.guncelle(0,1,'Mevcut kayıtlar taranıyor: '+k);
              (await fsTumBelgeler(k)).forEach(d=>silinecek.push({k,id:d.id}));
            }
            const yazilacak=[];
            mevcutKoleksiyonlar.forEach(k=>(veri[k]||[]).forEach(item=>{const{id,...data}=item;yazilacak.push({k,id:id||('id'+Date.now()+Math.random().toString(36).slice(2,8)),data});}));
            const toplam=silinecek.length+yazilacak.length;let yapilan=0;
            const ad=(k,id)=>`projects/${FS_PROJECT}/databases/(default)/documents/${k}/${id}`;
            for(let i=0;i<silinecek.length;i+=400){
              const grup=silinecek.slice(i,i+400);
              await fsTopluCommit(grup.map(x=>({delete:ad(x.k,x.id)})));
              yapilan+=grup.length;ilr.guncelle(yapilan,toplam,'Eski kayıtlar siliniyor');
            }
            for(let i=0;i<yazilacak.length;i+=400){
              const grup=yazilacak.slice(i,i+400);
              await fsTopluCommit(grup.map(x=>({update:{name:ad(x.k,x.id),fields:objToFields(x.data)}})));
              yapilan+=grup.length;ilr.guncelle(yapilan,toplam,'Yedek yazılıyor');
            }
          }finally{ilr.kapat();}
"""
s = pat.sub(lambda m: YENI, s)
p.write_text(s, encoding='utf-8')
print('yama uygulandı:', p)
