// İşlem Kayıtları (Fatih 28 Aralık 19:45): her veritabanı yazması, aynı istekte (atomic commit) eski → yeni kaydıyla birlikte gider.
// Sahte Firestore: yazma isteklerini gerçek biçimiyle alır; kayıt sunucuya gidecek biçimde yakalanır.
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
async function kos({ dosya = 'test.html' } = {}) {
  const b = await tarayici(), H = []; let n = 0; const esit = (ad, v, bek) => { n++; if (JSON.stringify(v) !== JSON.stringify(bek)) H.push(`  ✗ ${ad}: ${JSON.stringify(v)} (beklenen ${JSON.stringify(bek)})`); };
  try { const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780 }); await bugunKur(p, '2026-12-28');
    const r = await p.evaluate(async () => {
      localStorage.clear(); _poll = () => { }; SAAT_ESIT = true; YETKI_SAHIP_MI = true; authToken = async () => 'x'; Object.assign(AUTH, { email: 'sidar@x.y' }); IK.dokunus = Date.now();
      const V = window.V = {}, ist = window.IST = [], kol = 'projects/' + FS_PROJECT + '/databases/(default)/documents/'; window.BOZ = false;
      window.fetch = async (u, o = {}) => {
        const g = o.body ? JSON.parse(o.body) : null, c = (s, x) => new Response(JSON.stringify(x), { status: s });
        if (u.includes(':batchGet')) return c(200, g.documents.map(n => V[n] ? { found: { name: n, fields: V[n] } } : { missing: n }));
        if (u.includes(':commit')) {
          ist.push(g.writes); if (BOZ) return c(403, { error: { status: 'PERMISSION_DENIED', message: 'izin yok' } });
          for (const w of g.writes) if (w.update && w.currentDocument && w.currentDocument.exists === false && V[w.update.name]) return c(409, { error: { status: 'ALREADY_EXISTS', message: 'var' } });
          g.writes.forEach(w => { if (w.delete) delete V[w.delete]; else V[w.update.name] = w.updateMask ? { ...V[w.update.name], ...w.update.fields } : w.update.fields; }); return c(200, { writeResults: g.writes.map(() => ({})) });
        }
        if (!o.method || o.method === 'GET') { const n = kol + u.split('/documents/')[1].split('?')[0]; return V[n] ? c(200, { name: n, fields: V[n] }) : c(404, {}); }
        ist.push('AYRI ' + (o.method || 'GET') + ' ' + u.split('/documents')[1]); return c(200, { name: 'a/b' + ist.length });
      };
      const koy = (k, id, v) => { V[kol + k + '/' + id] = objToFields(v); }, D = db.collection.bind(db), K = window.K = () => islemKaydi();
      const islemKaydi = () => JSON.parse(localStorage.getItem('test_islem') || '[]').map(x => ({ ...x, deg: JSON.parse(x.deg) }));
      S.egitmenler = [{ id: 'e', ad: 'Can' }]; S.ogrenciler = [{ id: 'o', ad: 'Ada', soyad: 'Kaya', durum: 'aktif', tel: '5551112233' }]; S.siniflar = [{ id: 's', ad: 'Salı 20:00', gun: 'Salı', saat: '20:00', durum: 'aktif', kayitlar: [{ id: 'k', ogrenciId: 'o', tip: 'paket' }] }]; ['ogrenciler', 'siniflar', 'egitmenler'].forEach(k => { S_RAW[k] = S[k]; });
      const o = {}, son = () => K()[0];
      // 1) düzenleme: tek istek, eski → yeni
      koy('odemeler', 'p', { ogrenciId: 'o', sinifId: 's', tutar: 2, tarih: '2026-12-28', yontem: 'nakit', aylar: ['d1'] });
      await D('odemeler').doc('p').update({ tutar: 2000, aylar: ['d2'], yontem: 'nakit' }); o.duz = [ist.length, ist[0].length, son().konu, son().kisi, son().deg[0].a]; o.yazildi = fromFS(V[kol + 'odemeler/p'].tutar);
      // 2) ekleme, silme
      const y = await D('tatiller').add({ ad: 'Yılbaşı', tarih: '2027-01-01' }); o.ekle = [!!V[kol + 'tatiller/' + y.id], son().konu, son().deg[0].t]; await D('tatiller').doc(y.id).delete(); o.sil = [!!V[kol + 'tatiller/' + y.id], son().deg[0].t, son().deg[0].b];
      // 3) reddedilirse ne işlem ne kayıt
      const once = K().length; BOZ = true; let hata = ''; try { await D('odemeler').doc('p').update({ tutar: 5 }); } catch (e) { hata = 'hata'; } BOZ = false; o.red = [hata, K().length - once, fromFS(V[kol + 'odemeler/p'].tutar)];
      // 4) değişiklik yoksa kayıt yok; kişisel bilgi ve şifre maskeli
      await D('odemeler').doc('p').update({ tutar: 2000 }); o.ayni = K().length - once; koy('ogrenciler', 'o', { ad: 'Ada', soyad: 'Kaya', tel: '5551112233', not: 'gizli' }); await D('ogrenciler').doc('o').update({ tel: '5559998877', not: 'başka', soyad: 'Kara' }); o.maske = son().deg[0].a; o.sizinti = /5559998877|gizli|başka|Kara/.test(localStorage.getItem('test_islem'));
      koy('asistan_hesaplar', 'a', { ad: 'Ece', hash: 'AAA', tuz: 'BBB' }); await fsFetch(FS_API + '/asistan_hesaplar/a?updateMask.fieldPaths=hash&updateMask.fieldPaths=tuz&key=' + FS_KEY, { method: 'PATCH', body: JSON.stringify({ fields: objToFields({ hash: 'CCC', tuz: 'DDD' }) }) }); o.sifre = [son().konu, /AAA|BBB|CCC|DDD/.test(localStorage.getItem('test_islem'))];
      // 5) konular: sınıf kaydı öğrencide, ücret sınıfta, eğitmen ödemesi eğitmende
      koy('siniflar', 's', { ad: 'Salı 20:00', durum: 'aktif', paket: 2000, kayitlar: [{ id: 'k', ogrenciId: 'o', tip: 'paket', donduruldu: false }] });
      await D('siniflar').doc('s').update({ kayitlar: [{ id: 'k', ogrenciId: 'o', tip: 'paket', donduruldu: true }] }); const k1 = son().konu; await D('siniflar').doc('s').update({ paket: 2500 }); const k2 = son().konu;
      koy('ayarlar', 'giderAyarlari', { egOdemeler: {}, egOdemeTutarlari: {}, ekGiderler: [] }); await D('ayarlar').doc('giderAyarlari').update({ egOdemeler: { 's|0|e': '2026-12-28' }, egOdemeTutarlari: { 's|0|e': 2250 } }); const k3 = son().konu; await D('ayarlar').doc('giderAyarlari').update({ ekGiderler: [{ id: 'g', ad: 'Reklam', gecmis: [{ tarih: '2026-12-01', tutar: 500 }] }] }); o.konu = [k1, k2, k3, son().konu];
      // 6) günlük ve geçmiş koleksiyonları kendileri kaydedilmez, eskisi gibi ayrı yazılır
      const m = K().length, im = ist.length; await D('hata_log').add({ a: 1 }); await D('ogrenciGecmisi').add({ ogrenciId: 'o', olay: 'x' }); o.atla = [K().length - m, ist.slice(im).filter(x => typeof x === 'string').length];
      koy('ogrenciGecmisi', 'g1', { ogrenciId: 'o', olay: 'x' }); await D('ogrenciGecmisi').doc('g1').delete(); o.gecSil = [K().length - m, son().deg[0].c, son().deg[0].t];
      // 7) toplu kayıt (atomik) tek istekte kalır; otomatik iş kişiye yazılmaz; onaylı işlemde isteyen de yazar
      const it = ist.length; await db.atomik([{ col: 'ogrenciler', id: 'o', update: { durum: 'pasif' } }, { col: 'ogrenciGecmisi', add: { ogrenciId: 'o', olay: 'pasif' } }]); o.atomik = [ist.length - it, son().deg.length, son().deg[0].a];
      { const j = { ogrenciId: 'o', id: 'k' }; await donmaIsle({ si: S.siniflar[0], k: j, g: { id: 'g', tarih: '2026-12-01', donma: { son: '2026-12-20' } }, donuk: false, doldu: true }).catch(() => { }); o.cozOto = K().some(x => x.oto && x.deg[0].c === 'siniflar'); IK.dokunus = Date.now(); } IK.dokunus = 0; await D('ogrenciler').doc('o').update({ durum: 'aktif' }); o.oto = son().oto; IK.dokunus = Date.now(); IK.talep = 'can@x.y'; await D('odemeler').doc('p').delete(); o.talep = [son().talep, son().deg[0].t]; IK.talep = '';
      await D('yoklamalar').add({ ogrenciId: 'o', sinifId: 's', tarih: '2026-12-28' }); await ikOlay('giris'); o.giris = [son().konu, son().deg[0].id];
      // sunucuya gidecek kayıt biçimi
      o.bicim = (() => { const w = ist.flat().filter(x => x && x.update && /islem_kayitlari/.test(x.update.name)); return w.length; })(); return o; });
    esit('düzenleme tek istekte', r.duz.slice(0, 4), [1, 1, 'odeme', 'sidar@x.y']); esit('eski → yeni', r.duz[4], [['tutar', 2, 2000], ['aylar', null, null, [['d1', null], [null, 'd2']]]]); esit('asıl yazma', r.yazildi, 2000);
    esit('ekleme', r.ekle, [true, 'sinif', 'e']); esit('silme', r.sil, [false, 's', { tarih: '2027-01-01', ad: 'Yılbaşı' }]); esit('reddedilen işlem: ne yazma ne kayıt', r.red, ['hata', 0, 2000]); esit('değişiklik yoksa kayıt yok', r.ayni, 0);
    esit('kişisel bilgi maskeli', r.maske, [['soyad', 'K•••', 'K•••'], ['tel', '•••2233', '•••8877'], ['not', '•••', '•••']]); esit('sızıntı', r.sizinti, false); esit('şifre yazılmaz', r.sifre, ['yetki', false]);
    esit('konular', r.konu, ['ogrenci', 'sinif', 'egitmen', 'gider']); esit('günlükler atlanır', r.atla, [0, 2]); esit('geçmiş satırı silmek yazılır', r.gecSil, [1, 'ogrenciGecmisi', 's']); esit('atomik', r.atomik, [1, 1, [['durum', null, 'pasif']]]); esit('otomatik', [r.oto, r.cozOto], [true, true]); esit('onay isteyen', r.talep, ['can@x.y', 's']); esit('giriş', r.giris, ['giris', 'giris']); esit('testte sunucuya kayıt gitmez', r.bicim, 0);
    // Ekran: konular ayrı, kartlar anlaşılır, üç dil, taşma yok
    const e = await p.evaluate(async () => {
      const bek = ms => new Promise(r => setTimeout(r, ms)), o = {}; for (const l of ['tr', 'en', 'ru']) { LANG = l; applyLang(); goTo('anasayfa', document.querySelector('.nav-item')); islemKayitAc(); await bek(80); const el = document.getElementById('islem-content'), x = o[l] = { konu: [...el.querySelectorAll('.ik-konu b')].map(b => b.textContent), kart: {} };
        for (const [k] of IK_KONU) { ikKonuAc(k); await bek(40); x.kart[k] = [...el.querySelectorAll('.ik-kart')].map(c => [c.querySelector('.ik-ust b').textContent, (c.querySelector('.ik-ad') || {}).textContent || '', [...c.querySelectorAll('.ik-sat')].map(s => s.textContent).join(' ; ')]); x.tas = (x.tas || 0) + (document.documentElement.scrollWidth > 360 ? 1 : 0) + [...el.querySelectorAll('.ik-kart,.ik-ust,.ik-sat')].filter(q => q.scrollWidth > q.clientWidth + 1).length; goBack(); await bek(20); x.geri = PAGE + IK.konu; } goBack(); x.son = PAGE; }
      LANG = 'tr'; applyLang(); islemKayitAc(); ikKonuAc('ogrenci'); await bek(40); const say = () => document.querySelectorAll('#ik-liste .ik-kart').length; const t = say(); ikAra('dondur'); o.ara = [t > 1, say()]; ikAra(''); { const T = n => new Date(Date.now() + 10800000 - n * 864e5).toISOString().slice(0, 10), H = JSON.parse(localStorage.getItem('test_islem')), Y = n => ({ ...H.find(x => x.konu === 'ogrenci'), id: 'e' + n, is: 'e' + n, zaman: Date.now() - n * 864e5 });
        localStorage.setItem('test_islem', JSON.stringify([...H, Y(6), Y(7), Y(29), Y(30), Y(364), Y(365)])); const kac = () => IK.kayit.filter(x => /^e\d+$/.test(x.id)).map(x => x.id).join(), al = async f => { f(); await bek(60); return [kac(), IK.bas, IK.bit]; };
        o.var = [IK.bas === T(6), IK.bit === T(0), document.querySelector('#ik-hazir .act').textContent]; o.aralik = [(await al(() => ikSon(7)))[0], (await al(() => ikSon(1)))[0], (await al(() => ikSon(30)))[0], (await al(() => ikSon(365)))[0]];
        const a = await al(() => ikAralik('bas', T(500))); o.enCok = [a[1] === T(500), a[2] === T(136), document.getElementById('ik-bit').value === T(136)]; const b = await al(() => ikAralik('bit', T(0))); o.enCok2 = [b[1] === T(364), b[2] === T(0)]; const c = await al(() => ikAralik('bas', T(-5))); o.ileri = [c[1] === T(0), c[2] === T(0)]; ikAralik('bas', ''); o.bosTarih = document.getElementById('ik-bas').value === T(0);
        // 250 kayıtta arama, ilk 100'le yetinmez
        localStorage.setItem('test_islem', JSON.stringify([...Array(250)].map((x, i) => ({ ...Y(0), id: 'z' + i, is: 'z' + i, deg: JSON.stringify([{ c: 'ogrenciler', id: 'o', og: 'o', t: 'd', a: [['durum', 'aktif', i === 240 ? 'pasif' : 'aktif']] }]) })))); await al(() => ikSon(1)); const ilk = IK.kayit.length; ikAra('pasife'); await bek(120); o.derin = [ilk, IK.kayit.length, say()]; ikAra(''); } goBack(); goBack(); YETKI_SAHIP_MI = false; IK.izin = false; ikMenu(); const m1 = document.getElementById('drawerBtnIslem').style.display; islemKayitAc(); const m2 = PAGE; IK.izin = true; ikMenu(); o.yetki = [m1, m2 !== 'islem', document.getElementById('drawerBtnIslem').style.display]; return o; });
    esit('konular ayrı', e.tr.konu, ['Öğrenciler', 'Ödemeler ve Paketler', 'Sınıflar', 'Özel Dersler', 'Yoklama', 'Eğitmenler', 'Kira ve Giderler', 'Ayarlar', 'Kullanıcılar ve Yetkiler', 'Girişler ve Yedek']);
    esit('ödeme kartı', e.tr.kart.odeme, [['Ödeme İptal Edildi', 'Ada Kaya', 'Tutar: 2.000 ₺ ; Tarih: 28 Aralık 2026 ; Yöntem: Nakit ; Dönem: Sınıf dönemi 3'], ['Ödeme Düzenlendi', 'Ada Kaya', 'Tutar: 2 ₺ → 2.000 ₺ ; Dönem: Sınıf dönemi 2 → Sınıf dönemi 3']]);
    esit('eğitmen ve gider', [e.tr.kart.egitmen, e.tr.kart.gider.map(x => x[0])], [[['Eğitmen Ödemesi Yapıldı', 'Can', 'Tutar: 2.250 ₺']], ['Kira / Gider Değişti']]); esit('öğrenci', e.tr.kart.ogrenci.map(x => x[0]), ['Aktife Alındı', 'Çözüldü', 'Pasife Alındı', 'Geçmiş Satırı Silindi', 'Donduruldu', 'Öğrenci Bilgisi Değişti']);
    esit('sınıf', e.tr.kart.sinif, [['Sınıf Düzenlendi', 'Salı 20:00', 'Paket ücreti: 2.000 ₺ → 2.500 ₺'], ['Tatil Silindi', 'Yılbaşı', ''], ['Tatil Eklendi', 'Yılbaşı', '']]); esit('yoklama', e.tr.kart.yoklama, [['Yoklama Kaydedildi', 'Salı 20:00', 'Geldi: Ada Kaya']]);
    for (const l of ['tr', 'en', 'ru']) esit('taşma ve geri ' + l, [e[l].tas, e[l].geri, e[l].son !== 'islem'], [0, 'islem', true]);
    const turkce = l => JSON.stringify([e[l].konu, e[l].kart]).replace(/Yılbaşı|Salı 20:00|Can|Ada Kaya|Reklam/g, '').match(/[ğışİ]|Nakit|Tutar/g); esit('EN/RU Türkçe kalmadı', [turkce('en'), turkce('ru')], [null, null]);
    esit('arama', e.ara, [true, 1]); esit('varsayılan 7 gün', e.var, [true, true, '7 Gün']); esit('aralıklar', e.aralik, ['e6', '', 'e6,e7,e29', 'e6,e7,e29,e30,e364']); esit('en çok 1 yıl', [e.enCok, e.enCok2], [[true, true, true], [true, true]]); esit('ileri tarih ve boş', [e.ileri, e.bosTarih], [[true, true], true]); esit('arama tüm aralıkta', e.derin, [100, 250, 1]); esit('yetki', e.yetki, ['none', true, '']);
    // Bildirim: sonradan düzenlenen ödemenin eski kartı
    const d = await p.evaluate(() => { S.ogrenciGecmisi = [{ id: 'a', ogrenciId: 'o', olay: 'odeme_eklendi', odemeId: 'x', ozet: '2 ₺ · 28 Aralık · nakit', olusturma: Date.now() - 9 }, { id: 'c', ogrenciId: 'o', olay: 'odeme_eklendi', odemeId: 'z', ozet: '5 ₺ · 28 Aralık · nakit', olusturma: Date.now() - 8 }, { id: 'b', ogrenciId: 'o', olay: 'odeme_duzenlendi', odemeId: 'x', detay: [{ ad: 'Tutar', eski: '2 ₺', yeni: '2.000 ₺' }], olusturma: Date.now() }]; const v = document.createElement('div'); v.innerHTML = bildirimHareketHtml('odeme'); return [...v.querySelectorAll('.portal-not-item')].map(c => [(c.querySelector('.bld-tutar s') || {}).textContent || '', /Düzenlendi/.test([...c.querySelectorAll('.bld-hp-a')].map(x => x.textContent).join()), [...c.querySelectorAll('.bld-neden')].map(x => x.textContent).join()]); });
    esit('eski kart Düzenlendi', d, [['', false, 'Tutar: 2 ₺ → 2.000 ₺'], ['', false, ''], ['2 ₺', true, 'Yeni tutar: 2.000 ₺']]);
    p.hatalar.forEach(x => H.push('  ✗ sayfa hatası: ' + x));
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${n} denetim` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.hatalar.join('\n') + '\n' + r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
