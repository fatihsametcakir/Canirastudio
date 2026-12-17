"""Kayıt İşlemleri → Dondur / Pasife Al düğmeleri Öğrenci Detayı kartındaki gibi
(Fatih 17 Aralık 23:30, ekran görüntüsüyle: 'Pasife al Dondur butonları öğrenci kartındaki gibi olsun aynı tasarım';
yalnızca görünüm, işlev aynı; teknik adı: design consistency / unified component): özet bilgi kutusunun İÇİNDE (Öğrenci Detayı üst kartı gibi) yan yana iki eşit düğme,
Pasife Al (amber) + Dondur (cyan, ❄ simgeli) / Çöz (yeşil); aynı sınıflar (`btn btn-sm`), aynı etiketler (TR/EN/RU `L3`)."""
ESKI1 = r"""  const dondurBtn=donduruldu
    ?`<button class="btn btn-green" style="width:100%;margin-bottom:10px;" onclick="toggleDondur()">▶ Devam Ettir</button>`
    :`<button class="btn" style="width:100%;margin-bottom:10px;background:linear-gradient(135deg,#3b82f6,#1d4ed8);border-color:#60a5fa;color:#fff;font-weight:600;" onclick="toggleDondur()">🥶 Dondur (Ara Ver)</button>`;"""
YENI1 = r"""  const _kiPasifMi=((S.ogrenciler.find(o=>o.id===k.ogrenciId)||{}).durum||'aktif')==='pasif';
  const dondurBtn=(_kiPasifMi&&!donduruldu)?'':`<button class="btn ${donduruldu?'btn-green':'btn-cyan'} btn-sm" style="flex:1 1 0;min-width:0;white-space:nowrap;" onclick="toggleDondur()">${donduruldu?L3('▶ Çöz','▶ Unfreeze','▶ Разморозить'):L3('🥶 Dondur','🥶 Freeze','🥶 Заморозить')}</button>`;"""
ESKI2 = r"""    <div class="divider"></div>
    ${dondurBtn}
    <button class="btn btn-amber" id="btn-pasife-al" style="width:100%;margin-bottom:8px;" onclick="kayitOgrenciPasife()">⏸ Öğrenciyi Pasife Al</button>`;"""
YENI2 = r"""`;"""
ESKI2B = r"""    </div>
    ${tasHTML}"""
YENI2B = r"""      <div class="ki-eylem" style="display:flex;gap:8px;margin-top:10px;"><button class="btn btn-amber btn-sm tek-satir-sigdir" id="btn-pasife-al" style="flex:1 1 0;min-width:0;white-space:nowrap;" onclick="kayitOgrenciPasife()">${L3('Pasife Al','Make Inactive','В неактивные')}</button>${dondurBtn}</div>
    </div>
    ${tasHTML}"""
ESKI3 = r"""pasifeBtn.textContent=aktif?'⏸ Öğrenciyi Pasife Al':'✓ Öğrenciyi Aktife Al';pasifeBtn.className='btn '+(aktif?'btn-amber':'btn-green')+' btn-sm';pasifeBtn.style.width='100%';pasifeBtn.style.marginBottom='8px';"""
YENI3 = r"""pasifeBtn.textContent=aktif?L3('Pasife Al','Make Inactive','В неактивные'):L3('Aktife Al','Make Active','В активные');pasifeBtn.className='btn '+(aktif?'btn-amber':'btn-green')+' btn-sm tek-satir-sigdir';"""
def uygula(s):
    for e,y in ((ESKI1,YENI1),(ESKI2B,YENI2B),(ESKI2,YENI2),(ESKI3,YENI3)):
        assert s.count(e)==1,e[:60]
        s=s.replace(e,y)
    return s
