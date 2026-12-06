"""TEST-only: Ödemeler > öğrenci geçmişi (openOdemeDetay) yeni görünüm: kart standardı, tarih bloğu, ikonlu düzenle."""
CSS = r'''
/* Ödeme geçmişi yeni görünüm (Aralık 2026) */
#m-odeme-detay .odg-ozet{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;margin-bottom:var(--bosluk);border-radius:var(--kart-r);--k:color-mix(in srgb,var(--green) 56%,var(--sade-g));background:color-mix(in srgb,var(--k) 9%,var(--surface))!important;border:1px solid color-mix(in srgb,var(--k) 26%,var(--border2))!important;border-left:4px solid var(--k)!important;box-shadow:none!important}
#m-odeme-detay .odg-buyuk{font-size:24px;color:color-mix(in srgb,var(--green) 85%,var(--text))}
#m-odeme-detay .gk{display:grid;grid-template-columns:50px 1fr auto;gap:10px;align-items:start;padding:10px 10px 10px 12px;margin:0 0 var(--bosluk)!important;--k:color-mix(in srgb,var(--green) 56%,var(--sade-g));border-radius:var(--kart-r)!important;background:color-mix(in srgb,var(--k) 9%,var(--surface))!important;border:1px solid color-mix(in srgb,var(--k) 26%,var(--border2))!important;border-left:4px solid var(--k)!important;box-shadow:none!important}
#m-odeme-detay .gk.iade{--k:color-mix(in srgb,var(--amber) 56%,var(--sade-g))}
#m-odeme-detay .gk-tarih{text-align:center;line-height:1.1;padding-top:1px}
#m-odeme-detay .gk-gun{font-family:Fraunces,serif;font-size:22px;font-weight:600;color:var(--text)}
#m-odeme-detay .gk-ay{font-size:11px;font-weight:600;color:var(--text2);margin-top:2px}
#m-odeme-detay .gk-yil{font-size:10px;color:var(--text3)}
#m-odeme-detay .gk-orta{min-width:0}
#m-odeme-detay .gk-tutar{font-family:Fraunces,serif;font-size:19px;font-weight:600;color:var(--text);line-height:1.2}
#m-odeme-detay .gk-meta{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;margin-top:3px;font-size:12px;color:var(--text2)}
#m-odeme-detay .gk-donem{font-size:11px;font-weight:600;padding:1px 8px;border-radius:99px;color:var(--text2);border:1px solid var(--border2);background:transparent}
#m-odeme-detay .gk-iade{margin-top:5px;font-size:12px;font-weight:600;color:var(--amber)}
#m-odeme-detay .gk-not{margin-top:5px;padding-left:8px;border-left:2px solid var(--border2);font-size:12px;line-height:1.4;color:var(--text2)}
#m-odeme-detay .gk-tas{margin-top:5px;padding:2px 10px!important;font-size:11.5px!important;border-radius:99px!important}
#m-odeme-detay .gk-duz{width:36px;height:36px;padding:0!important;border-radius:50%!important;font-size:15px}
'''
JS = r'''
window.openOdemeDetay=function(ogId,siId){
  const og=S.ogrenciler.find(o=>o.id===ogId),si=S.siniflar.find(s=>s.id===siId);
  const list=ogSiOd(ogId,siId).sort((a,b)=>b.olusturma-a.olusturma);
  document.getElementById('m-odeme-detay-title').textContent=(og?(og.ad+' '+(og.soyad||'')).trim():'')+(si?' · '+si.ad:'');
  const el=document.getElementById('m-odeme-detay-content');
  const tl=n=>(Number(n)||0).toLocaleString(LC())+' ₺',yontemAd={nakit:'💵 Nakit',kart:'💳 Kart',havale:'🏦 Havale/EFT'};
  const AY=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
  const net=list.reduce((t,o)=>t+(o.tutar||0),0)-odemelerIadeToplami(list);
  const sonTarih=list.map(o=>o.tarih||'').sort().pop();
  const _ilkOdId=([...list].sort((x,y)=>(x.tarih||'').localeCompare(y.tarih||''))[0]||{}).id;
  const ozet='<div class="odg-ozet"><div><div class="odg-et">Toplam ödenen</div><div class="odg-buyuk">'+tl(net)+'</div></div><div style="text-align:right;"><div class="odg-et">'+list.length+' ödeme</div><div class="odg-kucuk">Son: '+(sonTarih?formatDateTamYil(sonTarih):'—')+'</div></div></div>';
  el.innerHTML=ozet+list.map(od=>{
    const _sonrasiYok=!list.some(x=>x.id!==od.id&&((x.olusturma||0)>(od.olusturma||0)||(x.tarih||'')>(od.tarih||'')));
    const tasima=_sonrasiYok&&(((od.not||'').indexOf('Sınıf değişikliği')>=0&&si&&(od.not||'').indexOf('→ '+si.ad)>=0)||(od.id===_ilkOdId&&ogTasinmisMi(ogId,siId)));
    const dn=(od.aylar&&od.aylar.length)?[...new Set(od.aylar.map(a=>ogDonemNo(a,ogId,siId)))].map(x=>'<span class="gk-donem">'+x+'</span>').join(''):'';
    const d=(od.tarih||'').split('-');const gun=d[2]?+d[2]:'',ay=d[1]?AY[+d[1]-1]:'',yil=d[0]||'';
    return '<div class="odeme-gecmis-item gk'+(od.iade?' iade':'')+'">'
     +'<div class="gk-tarih"><div class="gk-gun">'+gun+'</div><div class="gk-ay">'+ay+'</div><div class="gk-yil">'+yil+'</div></div>'
     +'<div class="gk-orta"><div class="gk-tutar">'+odTutarMetni(od)+'</div>'
     +'<div class="gk-meta"><span>'+(yontemAd[od.yontem]||od.yontem||'—')+'</span>'+dn+'</div>'
     +(od.iade?'<div class="gk-iade">↩ İade: −'+tl(od.iade.tutar)+' · '+od.iade.ders+' ders · '+formatDate(od.iade.tarih)+'</div>':'')
     +(od.not?'<div class="gk-not">'+waHtmlEsc(od.not)+'</div>':'')
     +(tasima?'<button class="btn btn-sm btn-ghost gk-tas" onclick="tasimaBilgiAc(\''+od.id+'\')">ℹ Taşıma bilgisi</button>':'')
     +'</div>'
     +'<button class="btn btn-ghost gk-duz" aria-label="Düzenle" title="Düzenle" onclick="closeModal(\'m-odeme-detay\');openOdemeModal(\''+ogId+'\',\''+siId+'\',\''+od.id+'\')">✎</button>'
     +'</div>';
  }).join('');
  openModal('m-odeme-detay');
};
'''
def uygula(s):
    a='</style>\n<script>'
    assert s.count(a)==1
    s=s.replace(a,CSS+a)
    b='\n</script>\n</body>'
    assert s.count(b)==1
    return s.replace(b,'\n'+JS+b)
