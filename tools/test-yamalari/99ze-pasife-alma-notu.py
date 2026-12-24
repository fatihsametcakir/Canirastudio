"""Pasife alırken 'Ders hakları sıfırlanacaktır' notu + öğrenci geçmişine ders sayısı ve iade bilgisi (Fatih 24 Aralık 17:42; yalnızca gösterim/kayıt).
1) Üç durumda da (artı+iadeli, artı+iadesiz, eksi) sınıf sınıf ders sayısı ve 'ders hakları sıfırlanacaktır' notu; eksi derste iade seçeneği yok.
2) Geçmiş: '+3 Dersi Varken Pasife Alındı' · 'İade yapıldı: 1.125 ₺' / 'İade yapılmadı' (olay türü yine 'pasif', ek alan pasifHak:{liste,iade}).
Hak kuralı DEĞİŞMEZ: sıfırlama 25 Aralık ve sonrası pasife almalar için canlıda zaten var."""


def _de(s, eski, yeni, n=1):
    assert s.count(eski) == n, (s.count(eski), eski[:90])
    return s.replace(eski, yeni)


JS = r"""/* Pasife alma anındaki dersler: açık sınıflardaki paket kayıtları, +N / −N (0 olanlar yok) */
function pasifHakListe(ogId){
  const r=[];S.siniflar.forEach(si=>{if((si.durum||'aktif')==='pasif')return;const k=(si.kayitlar||[]).find(x=>x.ogrenciId===ogId);if(!k||k.tip!=='paket')return;
    const h=hesaplaKayit(ogId,si.id);if(!h)return;const v=h.hak>0?h.hak:-(h.borc||0);if(v)r.push({sinifId:si.id,ad:si.ad||'',v});});return r;
}
function pasifHakSayi(v){return(v>0?'+':'−')+Math.abs(v);}
function pasifSifirMetni(l){ // onay penceresindeki not
  if(!l.length)return'';
  return L3('Ders hakları sıfırlanacaktır: ','Lessons will be reset to 0: ','Уроки будут обнулены: ')+l.map(x=>x.ad+' '+pasifHakSayi(x.v)+' '+t('ders')).join(' · ')+'.';
}
function pasifOlayMetin(g){ // geçmiş satırı
  const p=g.olay==='pasif'&&g.pasifHak;if(!p)return null;
  const l=p.liste||[],s=l.length===1?pasifHakSayi(l[0].v):'';
  const arti=l.some(x=>x.v>0),iade=p.iade>0?L3('İade yapıldı: ','Refunded: ','Возврат: ')+Number(p.iade).toLocaleString(LC())+' ₺':arti?L3('İade yapılmadı','No refund','Без возврата'):'';
  return{ikon:'✕',renk:'var(--accent)',baslik:s?L3(s+' Dersi Varken Pasife Alındı','Deactivated With '+s+' Lessons','Отключён с уроками: '+s):t('olay_genel_pasif'),
    alt:[l.map(x=>x.ad+(s?'':' '+pasifHakSayi(x.v)+' '+t('ders'))).join(' · '),iade,l.length?L3('Dersler sıfırlandı','Lessons reset','Уроки обнулены'):'',g.ozet||''].filter(Boolean).join(' · ')};
}
let _PASIF_CTX=null;"""


def uygula(s):
    s = _de(s, "let _PASIF_CTX=null;", JS)
    # iade yok penceresi (yalnız hediye / eksi / 0 ders)
    i = s.index("    const kalanHaklar=(plan.digerler||[]).map(")
    j = s.index("'ogrenci_pasif'),(n)=>pasifOnayaGonder(id,null,n),true);", i)
    assert j - i < 900
    s = s[:i] + ("    const _l=pasifHakListe(id),_eksi=_l.length&&_l.every(x=>x.v<0);\n"
                 "    confirm_('Pasife Al',onayMesaji(L3('Öğrenci pasif yapılacak.','The student will be made inactive.','Ученик будет сделан неактивным.')+(_l.length?'\\n'+pasifSifirMetni(_l)+'\\n'+(_eksi?L3('Dersi eksi olduğu için iade yok.','No refund: the student owes lessons.','Возврата нет: у ученика долг по урокам.'):L3('Ödemesi alınmış ders kalmadığı için iade yok. Dersleri saklamak için dondurun.','No refund: no paid lessons left. Freeze to keep the lessons.','Возврата нет: оплаченных уроков не осталось. Чтобы сохранить уроки, заморозьте.')):''),") + s[j:]
    # iade penceresi
    i = s.index("  document.getElementById('pasif-iade-desc').textContent=L3('Pasife alınca iadeli")
    j = s.index("\n", i)
    s = s[:i] + ("  document.getElementById('pasif-iade-desc').innerHTML='<div class=\"pasif-sifir-not\" style=\"border:1px solid color-mix(in srgb,var(--amber) 40%,transparent);border-left:3px solid var(--amber);border-radius:12px;background:color-mix(in srgb,var(--amber) 9%,transparent);padding:9px 12px;color:var(--text);overflow-wrap:anywhere;\">'+waHtmlEsc(pasifSifirMetni(pasifHakListe(id)))+'<div style=\"color:var(--text2);margin-top:3px;\">'+L3('İadeli de iadesiz de sıfırlanır. Saklamak için dondurun.','This happens with or without a refund. Freeze to keep them.','И с возвратом, и без. Чтобы сохранить, заморозьте.')+'</div></div>';") + s[j:]
    # iadesiz ikinci adım
    s = _de(s, "L3('Pasife alırsanız kalan bütün dersleri sıfırlanır. Dersleri saklansın istiyorsanız dondurun.','If you deactivate, all remaining lessons are reset. Freeze to keep them.','При отключении все оставшиеся уроки обнулятся. Чтобы сохранить их, заморозьте.')",
            "L3('İade yapılmayacak ve ders hakları sıfırlanacaktır. Dersleri saklansın istiyorsanız dondurun.','No refund will be made and the lessons will be reset to 0. Freeze to keep them.','Возврата не будет, уроки обнулятся. Чтобы сохранить их, заморозьте.')")
    s = _de(s, "  var hak=(c.plan&&c.plan.siniflar||[]).map(function(x){return x.si.ad+': '+x.toplamHak+' '+L3('ders','lessons','ур.');}).join(' · ');",
            "  var hak=pasifHakListe(c.id).map(function(x){return x.ad+': '+pasifHakSayi(x.v)+' '+L3('ders','lessons','ур.');}).join(' · ');")
    # onay talebinde de görünsün
    s = _de(s, "' ₺':'İade yok'].concat(aciklama?", "' ₺':'İade yok'].concat(pasifHakListe(id).length?[pasifSifirMetni(pasifHakListe(id))]:[]).concat(aciklama?")
    # geçmiş kaydı: iade yazılmadan ÖNCEKİ dersler
    s = _de(s, "async function ogrenciPasifeAlYap(id,plan,ek,aciklama){\n  setSyncing(true);\n  try{\n", "async function ogrenciPasifeAlYap(id,plan,ek,aciklama){\n  setSyncing(true);\n  try{\n    const _pasifHak={liste:pasifHakListe(id),iade:plan?Math.round(plan.toplam||0):0};\n")
    s = _de(s, "await ogrenciOlayEkle(id,null,null,'pasif',null,null,aciklama?{...(ek||{}),ozet:'Açıklama: '+aciklama}:ek);", "await ogrenciOlayEkle(id,null,null,'pasif',null,null,{...(ek||{}),pasifHak:_pasifHak,...(aciklama?{ozet:'Açıklama: '+aciklama}:{})});")
    # 99zc bu satırı '…:manuelOlayMetin(g);' olarak değiştirir; bu yama ondan sonra çalışır
    s = _de(s, "manuelOlayMetin(g);\n    const bilgi=", "(pasifOlayMetin(g)||manuelOlayMetin(g));\n    const bilgi=")
    return s
