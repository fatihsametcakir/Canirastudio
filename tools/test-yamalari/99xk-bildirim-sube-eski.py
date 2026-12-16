"""Bildirimler: yalnızca etkin şubenin hareketleri + 'Daha Eski Bildirimler' (Fatih 16 Aralık 21:13; teknik adı: data scoping / pagination (load more)).
1) `ogrenciGecmisi` şube süzgecinden geçmiyordu; 2+ şube olunca başka şubenin ödeme/öğrenci bildirimi de düşerdi. Artık sınıfı varsa sınıfın şubesine (`S.siniflar` süzülmüş),
   özel pakette paketin şubesine, değilse öğrencinin şubesine bakılır. Tek şubede süzgeç yok (görünüm aynı). Sayaç/rozet aynı işlevi kullanır.
2) Liste 60 kayıtla sınırlıydı ve son 14 günü gösteriyordu: listenin altında 'Daha Eski Bildirimler' düğmesi; basınca 60 kayıt daha, 14 gün sınırı kalkar (en eski: bildirim başlangıcı)."""
A_ESKI = """function bildirimOlaylari(tab){
  const ben=String(onayKendiEposta()||'').toLowerCase(),lim=Math.max(Date.now()-14*86400000,BILDIRIM_BASLANGIC);
  return (S.ogrenciGecmisi||[]).filter(g=>BILDIRIM_OLAYLAR[tab].includes(g.olay)&&(g.olusturma||0)>lim&&String(g.kullanici||'').toLowerCase()!==ben)
    .sort((a,b)=>(b.olusturma||0)-(a.olusturma||0)).slice(0,60);
}"""
A_YENI = """let BLD_LIM=60,BLD_ESKI=false;
function bildirimSubedeMi(g){
  if(!subeAktifMi())return true;
  try{
    if(g.sinifId&&(S_RAW.siniflar||[]).some(x=>x.id===g.sinifId))return S.siniflar.some(x=>x.id===g.sinifId);
    if(g.paketId&&(S_RAW.ozelPaketler||[]).some(x=>x.id===g.paketId))return S.ozelPaketler.some(x=>x.id===g.paketId);
    return S.ogrenciler.some(o=>o.id===g.ogrenciId);
  }catch(e){return true;}
}
function bildirimOlaylari(tab,sinirsiz){
  const ben=String(onayKendiEposta()||'').toLowerCase(),lim=BLD_ESKI?BILDIRIM_BASLANGIC:Math.max(Date.now()-14*86400000,BILDIRIM_BASLANGIC);
  const l=(S.ogrenciGecmisi||[]).filter(g=>BILDIRIM_OLAYLAR[tab].includes(g.olay)&&(g.olusturma||0)>lim&&String(g.kullanici||'').toLowerCase()!==ben&&bildirimSubedeMi(g))
    .sort((a,b)=>(b.olusturma||0)-(a.olusturma||0));
  return sinirsiz?l:l.slice(0,BLD_LIM);
}
function bildirimDahaEski(){BLD_ESKI=true;BLD_LIM+=60;try{bildirimlerAc(BILDIRIM_TAB);}catch(e){}}
function bildirimDahaEskiVarMi(tab){
  try{
    const ts=tab==='tumu'?['odeme','ogrenci']:[tab];let n=0;
    ts.forEach(x=>{n+=bildirimOlaylari(x,true).length;});
    if(n>BLD_LIM)return true;
    if(!BLD_ESKI){const _e=BLD_ESKI;BLD_ESKI=true;let m=0;ts.forEach(x=>{m+=bildirimOlaylari(x,true).length;});BLD_ESKI=_e;return m>n;}
  }catch(e){}
  return false;
}"""
B_ESKI = "liste=_tm?bildirimOlaylari('odeme').concat(bildirimOlaylari('ogrenci')).sort((a,b)=>(b.olusturma||0)-(a.olusturma||0)).slice(0,60):bildirimOlaylari(tab);"
B_YENI = "liste=_tm?bildirimOlaylari('odeme',true).concat(bildirimOlaylari('ogrenci',true)).sort((a,b)=>(b.olusturma||0)-(a.olusturma||0)).slice(0,BLD_LIM):bildirimOlaylari(tab);"
C_ESKI = "  }).join('');\n}\nfunction odSaltOkunur(on){"
C_YENI = "  }).join('')+(bildirimDahaEskiVarMi(tab)?'<button class=\"btn b-nt bld-eski\" onclick=\"bildirimDahaEski()\">'+L3('Daha Eski Bildirimler','Older Notifications','Более ранние уведомления')+'</button>':'');\n}\nfunction odSaltOkunur(on){"
CSS = """
<style id="bld-eski-css">
#bildirimler-sayfa-content .bld-eski{width:100%;min-height:44px;margin-top:var(--bosluk,4px);white-space:nowrap}
</style>
"""
def uygula(s):
    for a in (A_ESKI,B_ESKI,C_ESKI):
        assert s.count(a)==1,a[:60]
    assert 'id="bld-eski-css"' not in s
    s=s.replace(A_ESKI,A_YENI).replace(B_ESKI,B_YENI).replace(C_ESKI,C_YENI)
    i=s.rindex('</body>')
    return s[:i]+CSS+s[i:]
