"""DERS İPTAL PENCERESİ DÜZENİ (Fatih 17 Aralık: 'Burayı daha düzenli yap'; yalnızca görünüm, hesap/veri değişmez;
teknik adı: grid layout / consistent list row / visual hierarchy).
 - Başlık tek satır ('Ders İptal Et'), sınıf adı altında ayrı gri satır (uzun ad 2 satıra düşmüyordu).
 - Tarihler: eşit boyda 2 sütunlu ızgara (önceden içeriğe göre değişen, dengesiz hap dizisi); geçmiş tarih soluk + sağda 'Geçti' etiketi;
   tatil olan tarih kesikli çerçeve + 'Tatil' etiketi; seçili tarih altın çerçeveli.
 - 'İptal edilmiş dersler', 'Aynı gün diğer sınıflar' ve '+hak düş' listeleri aynı satır standardında (44px, tam genişlik, 4px aralık).
 - Özet metni sade bilgi kutusunda.
 - '+hak düş' bölümü KALDIRILDI (Fatih 17 Aralık: artık iptal için +hak verilmiyor, bilgi gereksiz). Açıklama metninden 'Elle +1 hak vermen gerekmez' cümlesi de çıktı.
   Mevcut manuel haklara dokunulmaz (kırmızı çizgi); kaydetme kodu aynen (işaretli kutu olmadığından düşüm hiç çalışmaz)."""

CSS = r"""
<style id="iptal-duzen-css">
#m-ders-iptal .ip-bol{font-size:13px;font-weight:600;margin:12px 0 6px;}
#m-ders-iptal .ip-bol:first-child{margin-top:4px;}
#m-ders-iptal .ip-izgara{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:6px;row-gap:var(--bosluk);}
#m-ders-iptal .ip-liste{display:flex;flex-direction:column;gap:var(--bosluk);}
#m-ders-iptal .ip-hucre,#m-ders-iptal .ip-satir{display:flex;align-items:center;gap:10px;min-height:44px;box-sizing:border-box;padding:0 12px;margin:0;border:1px solid var(--border2);border-radius:var(--radius-sm);background:var(--surface2);font-size:13px;line-height:1.25;cursor:pointer;min-width:0;}
#m-ders-iptal .ip-hucre:has(input:checked),#m-ders-iptal .ip-satir:has(input:checked){border-color:#d9ac52;background:#d9ac5214;}
#m-ders-iptal .ip-gecti{opacity:.62;}
#m-ders-iptal .ip-tatil{border-style:dashed;background:transparent;cursor:default;color:var(--text3);}
#m-ders-iptal .ip-ad{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
#m-ders-iptal .ip-etiket{flex-shrink:0;margin-left:auto;font-size:11px;color:var(--text3);white-space:nowrap;}
#m-ders-iptal .ip-satir.ip-var{cursor:default;}
#m-ders-iptal .ip-satir .btn{min-height:30px!important;padding:0 12px;margin-left:auto;}
html:not([lang="tr"]) #m-ders-iptal .ip-izgara .ip-hucre{gap:8px;padding:0 9px;font-size:12px;}
html:not([lang="tr"]) #m-ders-iptal .ip-izgara .ip-etiket{font-size:10px;}
#m-ders-iptal #iptal-ozet:not(:empty){padding:10px 12px;border-radius:var(--radius-sm);background:var(--surface2);border:1px solid var(--border);}
</style>
"""

def uygula(s):
    def rep(a,b):
        nonlocal s
        assert s.count(a)==1,(s.count(a),a[:70])
        s=s.replace(a,b)

    # 1) Başlık + sınıf adı satırı
    rep('''<div style="font-size:17px;font-weight:600;margin-bottom:4px;" id="iptal-baslik">🚫 Ders İptal Et</div>''',
        '''<div class="tek-satir-sigdir" style="font-size:20px;font-weight:600;" id="iptal-baslik">🚫 Ders İptal Et</div><div class="tek-satir-sigdir" style="font-size:13px;color:var(--text2);margin:2px 0 8px;" id="iptal-sinif-ad"></div>''')
    rep('''<div id="iptal-ozet" style="font-size:12.5px;color:var(--text2);margin:10px 0 0;line-height:1.5;"></div>''',
        '''<div id="iptal-ozet" style="font-size:12.5px;color:var(--text2);margin:8px 0 0;line-height:1.5;"></div>''')

    # 2) dersIptalCiz: başlık
    rep('''document.getElementById('iptal-baslik').textContent='🚫 Ders İptal Et — '+si.ad;''',
        '''document.getElementById('iptal-baslik').textContent='🚫 '+L3('Ders İptal Et','Cancel Lesson','Отменить урок');
  document.getElementById('iptal-sinif-ad').textContent=si.ad;''')

    # 3) Tarih hücresi
    a=s.index("  const chip=(ts)=>{\n    const gecti=ts<bugun;")
    b=s.index("  // Aynı gün başka sınıflar")
    s=s[:a]+r"""  const chip=(ts)=>{
    const gecti=ts<bugun;
    if(iptalli.has(ts))return '';
    if(tatilli.has(ts))return `<div class="ip-hucre ip-tatil"><span class="ip-ad">${formatDate(ts)}</span><span class="ip-etiket">${L3('Tatil','Holiday','Праздник')}</span></div>`;
    return `<label class="ip-hucre${gecti?' ip-gecti':''}"><input type="checkbox" class="iptal-tarih" data-tarih="${ts}" onchange="dersIptalOnizle()"/><span class="ip-ad">${formatDate(ts)}</span>${gecti?'<span class="ip-etiket">'+L3('Geçti','Past','Прошло')+'</span>':''}</label>`;
  };
  const mevcut=[...iptalli].sort().map(ts=>`<div class="ip-satir ip-var"><span>🚫</span><span class="ip-ad">${formatDate(ts)}</span><button class="btn btn-ghost btn-sm" onclick="dersIptalKaldir('${si.id}','${ts}')">Kaldır</button></div>`).join('');
"""+s[b:]

    # 4) İçerik gövdesi
    a=s.index("  kutu.innerHTML=`<div style=\"font-size:13px;font-weight:600;margin:4px 0 6px;\">İptal edilecek tarih(ler)</div>")
    b=s.index("  dersIptalOnizle();\n}\n// Seçili sınıf(lar)")
    s=s[:a]+r"""  kutu.innerHTML=`<div class="ip-bol">İptal edilecek tarih(ler)</div>
    <div class="ip-izgara">${dersIptalAdayTarihleri(si).map(chip).join('')||`<span style="font-size:12.5px;color:var(--text3);">${L3('Seçilebilir tarih yok','No dates available','Нет доступных дат')}</span>`}</div>
    ${digerler.length?`<div class="ip-bol">Aynı gün diğer sınıflar da iptal olsun mu?</div>
      <div class="ip-liste">${digerler.map(x=>`<label class="ip-satir"><input type="checkbox" class="iptal-sinif" data-sinif="${x.id}" onchange="dersIptalOnizle()"/><span class="ip-ad">${x.ad}${x.saat&&String(x.ad).indexOf(String(x.saat).replace(':','.'))<0&&String(x.ad).indexOf(x.saat)<0?' · '+x.saat:''}</span></label>`).join('')}</div>`:''}
    <div id="iptal-telafi"></div>
    ${mevcut?`<div class="ip-bol">${L3('İptal edilmiş dersler','Cancelled lessons','Отменённые уроки')}</div><div class="ip-liste">${mevcut}</div>`:''}`;
"""+s[b:]

    # 5) '+hak düş' bölümü kaldırılır
    a=s.index("  // Daha önce telafi olarak +hak verilmiş olabilecek öğrenciler")
    b=s.index("  // Özet\n  let etkilenen=0;")
    s=s[:a]+"  tBox.innerHTML='';\n"+s[b:]
    # açıklama metni: +1 hak cümlesi çıkar (L3 ile üç dil)
    rep('''<div style="font-size:12.5px;color:var(--text2);margin-bottom:10px;line-height:1.5;">İptal edilen hafta tatil gibi atlanır: öğrencilerin ders zinciri, kalan ders, bitiş tarihi, iade ve eğitmen hakedişi otomatik buna göre hesaplanır. Elle +1 hak vermen gerekmez.</div>''',
        '''<div id="iptal-aciklama" style="font-size:12.5px;color:var(--text2);margin-bottom:10px;line-height:1.5;"></div>''')
    rep("  document.getElementById('iptal-sinif-ad').textContent=si.ad;",
        "  document.getElementById('iptal-sinif-ad').textContent=si.ad;\n  document.getElementById('iptal-aciklama').textContent=L3('İptal edilen hafta tatil gibi atlanır: öğrencilerin ders zinciri, kalan ders, bitiş tarihi, iade ve eğitmen hakedişi otomatik buna göre hesaplanır.','The cancelled week is skipped like a holiday: students\\' lesson chain, remaining lessons, end date, refund and instructor earnings are recalculated automatically.','Отменённая неделя пропускается как праздник: цепочка занятий, остаток, дата окончания, возврат и оплата преподавателя пересчитываются автоматически.');")

    i=s.rindex('</body>')
    return s[:i]+CSS+s[i:]
