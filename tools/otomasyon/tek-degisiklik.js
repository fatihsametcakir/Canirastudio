// İşlem Kayıtları'nda YALNIZ değişen yazar (Fatih 29 Aralık 18:33; teknik adı: negative testing). Her belge türünde her alan TEK TEK değiştirilir:
// kayıtta o alandan başka hiçbir şey olmamalı. Sonra gerçek formlar açılıp hiçbir şeye dokunmadan kaydedilir: kayıt oluşmamalı.
// Sahte veritabanı gerçeği gibi alan sırasını okumadan okumaya değiştirir (ortak.js karisikSira + burada ters yazılmış belgeler).
const fs = require('fs'), path = require('path'); const { tarayici, sayfaAc, bugunKur } = require('./ortak');
async function kos({ dosya = 'test.html' } = {}) {
  const b = await tarayici(), H = []; let n = 0; const esit = (ad, v, bek) => { n++; if (JSON.stringify(v) !== JSON.stringify(bek)) H.push(`  ✗ ${ad}: ${JSON.stringify(v)} (beklenen ${JSON.stringify(bek)})`); };
  try {
    const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780 }); await bugunKur(p, '2026-12-28');
    if (!/^test/.test(dosya)) await p.evaluate(fs.readFileSync(path.join(__dirname, '../test-yamalari/99zy-test-islem-yerel.py'), 'utf8').match(/<script[^>]*>([\s\S]*?)<\/script>/)[1]);
    const r = await p.evaluate(async () => {
      const bek = ms => new Promise(z => setTimeout(z, ms)), kol = 'projects/' + FS_PROJECT + '/databases/(default)/documents/', V = {}, o = { alan: [], ekran: [], form: {} };
      _poll = () => {}; SAAT_ESIT = true; YETKI_SAHIP_MI = true; authToken = async () => 'x'; Object.assign(AUTH, { email: 'sidar@x.y' }); renderAll = () => {}; renderAllSonra = () => {}; onayGerekliMi = async () => false; toastGoster = showToast = () => {};
      window.fetch = async (u, a = {}) => { const g = a.body ? JSON.parse(a.body) : null, c = (s, x) => new Response(JSON.stringify(x), { status: s });
        if (u.includes(':batchGet')) return c(200, g.documents.map(x => (V[x] ? { found: { name: x, fields: V[x] } } : { missing: x })));
        if (u.includes(':commit')) { g.writes.forEach(w => { if (w.delete) delete V[w.delete]; else V[w.update.name] = w.updateMask ? { ...V[w.update.name], ...w.update.fields } : w.update.fields; }); return c(200, { writeResults: g.writes.map(() => ({})) }); }
        if (u.includes(':runQuery')) { const k = g.structuredQuery.from[0].collectionId, w = g.structuredQuery.where, sz = w ? (w.compositeFilter ? w.compositeFilter.filters : [w]).map(z => z.fieldFilter) : []; // yalnız eşitlik süzgeci
          return c(200, Object.keys(V).filter(x => x.startsWith(kol + k + '/') && sz.every(z => z.op !== 'EQUAL' || JSON.stringify(V[x][z.field.fieldPath]) === JSON.stringify(z.value))).map(x => ({ document: { name: x, fields: V[x] }, readTime: new Date().toISOString() }))); }
        const y = kol + (u.split('/documents/')[1] || '').split('?')[0]; if (V[y]) return c(200, { name: y, fields: V[y] }); const l = Object.keys(V).filter(x => x.startsWith(y + '/')); return y.split('/').length % 2 ? c(200, l.length ? { documents: l.map(x => ({ name: x, fields: V[x] })) } : {}) : c(404, {}); };
      const ters = v => (!v || typeof v !== 'object' ? v : Array.isArray(v) ? v.map(ters) : Object.fromEntries(Object.entries(v).reverse().map(([k, x]) => [k, ters(x)])));
      const kopya = v => JSON.parse(JSON.stringify(v)), kayit = () => JSON.parse(localStorage.getItem('test_islem') || '[]').map(x => ({ ...x, deg: JSON.parse(x.deg) })), temiz = () => { localStorage.setItem('test_islem', '[]'); IK.isZ = 0; IK.dokunus = Date.now(); };
      LANG = 'tr'; applyLang();
      const gec = [{ tarih: '2026-01-01', tutar: 100 }, { tutar: 200, tarih: '2026-10-01' }];
      const B = {
        ogrenciler: { ad: 'Ada', soyad: 'Kaya', tel: '5551112233', cinsiyet: 'k', durum: 'aktif', not: 'x', asistan: false, sadeceOzelDers: false },
        siniflar: { ad: 'Salı 20:00', gun: 'Salı', saat: '20:00', durum: 'aktif', egitmenId: 'e', egitmen2Id: '', asistanPct: 30, asistan2Pct: 0, paket: 2000, tekders: 500, seviye: seviyeListe()[2][0], dansTuru: 'bachata', donemBaslangic: '2026-12-01', acilisTarihi: '2026-12-01', iptalTarihleri: ['2026-12-08', '2026-12-15'], kayitlar: [{ id: 'k1', ogrenciId: 'o', tip: 'paket', donduruldu: false, manuelHak: 0 }, { id: 'k2', ogrenciId: 'o2', tip: 'paket', manuelGecmis: [{ tur: 'ekle', adet: 1, tarih: '2026-10-01' }] }], telafiler: [{ id: 't', tarih: '2027-01-05', saat: '18:00', tur: 'ayri' }] },
        odemeler: { ogrenciId: 'o', sinifId: 's', tutar: 2000, tarih: '2026-12-22', yontem: 'nakit', odTip: 'aylik', aylar: ['d1', 'd2'], hediye: false, not: '', dersSayisiOzel: 8 },
        ozelPaketler: { ogrenciId: 'o', egitmenIds: ['e'], toplamSaat: 10, yapilanSaat: 2, tutar: 9000, tarih: '2026-12-01', aktif: true, odemeler: [{ id: 'q1', tutar: 3000, tarih: '2026-12-01', yontem: 'nakit' }, { id: 'q2', tutar: 1000, tarih: '2026-12-10', yontem: 'kart' }] },
        ozelSeanslar: { ogrenciId: 'o', egitmenId: 'e', paketId: 'p', tarih: '2026-12-30', saat: '15:00', sure: 1, studyo: 1, dusuldu: false },
        egitmenler: { ad: 'Can', tel: '5550001122', basEgitmen: true, ozelPayPct: 40 },
        tatiller: { ad: 'Yılbaşı', tarih: '2027-01-01' },
        yoneticiler: { ad: 'Sidar', email: 's@x.y', kapali: false, islemKayit: false, yetkiler: { gizli: ['a', 'b'], yazma: { odeme: true, sinif: false } } },
        'ayarlar/giderAyarlari': { kira: 0, basEgitmenPayPct: 30, grupKiraGecmisi: gec, pratikKiraGecmisi: [{ tarih: '2026-01-01', saat: 3, saatlikUcret: 2800, bol: true }], pratikIptalTarihleri: ['2026-12-26'], pratikIptalAciklamalari: { '2026-12-26': 'a', '2026-12-19': 'b' }, ozelKiraGecmisi: gec.map(x => ({ ...x, bol: false })), ekGiderler: [{ id: 'g1', ad: 'Reklam', gecmis: gec }, { id: 'g2', ad: 'Kredi', gecmis: gec }], ekGelirler: [{ id: 'l1', ad: 'Latin', tutar: 80000, tarih: '2026-12-09' }], egOdemeler: { 's|0|e': '2026-12-28', 's|1|e': '2026-12-29' }, egOdemeTutarlari: { 's|0|e': 2250, 's|1|e': 100 } },
        'ayarlar/subeler': { liste: [{ id: 'a', ad: 'Kadıköy', studyolar: [{ id: 1, ad: 'Büyük' }] }, { id: 'b', ad: 'Ataşehir', studyolar: [] }] },
        'ayarlar/ozelStudyolar': { liste: [{ id: 1, ad: 'S1' }, { id: 2, ad: 'S2' }] }, 'ayarlar/danslar': { liste: [{ id: 'bachata', ad: 'Bachata' }, { id: 'salsa', ad: 'Salsa' }] }, 'ayarlar/onayAyarlari': { kapali: { odeme_sil: true, sinif: false } }
      };
      S.ogrenciler = [{ id: 'o', ...B.ogrenciler }, { id: 'o2', ad: 'Ece', soyad: 'Su', durum: 'aktif', tel: '5559990000', cinsiyet: 'k' }]; S.siniflar = [{ id: 's', ...kopya(B.siniflar) }]; S.egitmenler = [{ id: 'e', ...B.egitmenler }];
      // bir değeri türüne uygun biçimde değiştirir; listede ve haritada YALNIZ bir parçayı
      const degis = v => (Array.isArray(v) ? (v.length ? [degis(v[0]), ...v.slice(1)] : ['yeni']) : v && typeof v === 'object' ? (k => ({ ...v, [k]: degis(v[k]) }))(Object.keys(v).filter(k => k !== 'id').pop()) : typeof v === 'number' ? v + 1 : typeof v === 'boolean' ? !v : /^\d{4}-/.test(v) ? '2026-11-03' : v + 'z');
      for (const yer in B) { const [k, no] = yer.includes('/') ? yer.split('/') : [yer, 'x1'], ad = kol + k + '/' + no;
        V[ad] = ters(objToFields(B[yer])); temiz(); await db.collection(k).doc(no).update(kopya(B[yer])); if (kayit().length) o.alan.push(yer + ' hiç değişmedi ama yazdı: ' + JSON.stringify(kayit().map(x => x.deg)).slice(0, 200));
        for (const a in B[yer]) { V[ad] = ters(objToFields(B[yer])); temiz(); const y = kopya(B[yer]); y[a] = a === 'odTip' ? 'tekders' : a === 'seviye' ? seviyeListe()[3][0] : degis(y[a]); await db.collection(k).doc(no).update(y); const l = kayit(), f = l.length === 1 && l[0].deg.length === 1 ? l[0].deg[0] : null; o.say = (o.say || 0) + 1;
          if (!f || f.a.length !== 1 || f.a[0][0] !== a || (f.a[0][3] && f.a[0][3].length > (typeof y[a][0] === 'object' ? 1 : 2) && !/KiraGecmisi/.test(a))) { o.alan.push(yer + '.' + a + ': ' + JSON.stringify(l.map(x => x.deg)).slice(0, 260)); continue; }
          islemKayitAc(); ikKonuAc(l[0].konu); await bek(0); const s = [...document.querySelectorAll('#ik-liste .ik-sat')].map(x => x.textContent.replace(/\s+/g, ' ').trim()); // ekranda en çok bir satır, eski ile yeni aynı yazmaz
          const ayni = [...document.querySelectorAll('#ik-liste .ik-sat')].some(x => x.querySelector('s') && x.querySelector('s').textContent === x.querySelector('b').textContent); if (s.length > 1 || ayni) o.ekran.push(yer + '.' + a + ': ' + JSON.stringify(s)); } }
      // Gerçek formlar: aç, hiçbir şeye dokunma, kaydet
      const onayla = () => { confirm_ = (a, c, f) => { Promise.resolve().then(f); }; window.confirm = () => true; }; onayla();
      const kur = () => { for (const k in V) delete V[k]; S.odemeler = [{ id: 'd', ...kopya(B.odemeler), dersSayisiOzel: undefined, aylar: ['d1'] }]; S.ozelPaketler = [{ id: 'p', ...kopya(B.ozelPaketler) }]; S.ozelSeanslar = [{ id: 'z', ogrenciId: 'o', egitmenId: 'e', paketId: 'p', tarih: '2026-12-10', saat: '15:00', sure: 2, dusuldu: true }]; S.siniflar = [{ id: 's', ...kopya(B.siniflar), iptalTarihleri: [], telafiler: [] }]; S.ogrenciler = [{ id: 'o', ...kopya(B.ogrenciler) }, { id: 'o2', ad: 'Ece', soyad: 'Su', durum: 'aktif', tel: '5559990000', cinsiyet: 'k' }]; S.egitmenler = [{ id: 'e', ...B.egitmenler }]; S.ogrenciGecmisi = []; S.tatiller = [];
        for (const k of ['odemeler', 'ozelPaketler', 'siniflar', 'ogrenciler', 'egitmenler']) S[k].forEach(x => { const { id, ...y } = JSON.parse(JSON.stringify(x)); V[kol + k + '/' + id] = ters(objToFields(y)); }); temiz(); };
      const form = async (ad, ac, kaydet, oyna) => { kur(); try { await ac(); await bek(30); if (oyna) oyna(); await kaydet(); await bek(120); } catch (e) { o.form[ad] = 'HATA ' + e.message; return; } const l = kayit(); o.form[ad] = [];
        for (const k of new Set(l.map(x => x.konu))) { islemKayitAc(); ikKonuAc(k); await bek(20); o.form[ad].push(...[...document.querySelectorAll('#ik-liste .ik-sat')].map(x => x.textContent.replace(/\s+/g, ' ').trim())); } };
      const yaz = (i, v) => { const e = document.getElementById(i); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
      const F = [['öğrenci', () => openOgrenciModal('o'), saveOgrenci, 'og-soyad', 'Kara'], ['sınıf', () => openSinifModal('s'), saveSinif, 'si-paket', '2500'], ['ödeme', () => openOdemeModal('o', 's', 'd'), saveOdeme, 'od-tutar', '1900'], ['özel paket', () => openOzelPaketModal('o', 'p'), saveOzelPaket, 'op-tutar', '9500']];
      for (const [ad, ac, k, i, v] of F) { await form(ad, ac, k); await form(ad + ' tek alan', ac, k, () => yaz(i, v)); }
      o.hata = document.querySelector('.uyari-metin,#m-uyari.open') ? document.querySelector('.uyari-metin,#m-uyari.open').textContent.slice(0, 200) : ''; return o; });
    if (process.env.GOSTER) console.log(JSON.stringify(r, null, 1));
    esit('kayıtta yalnız değişen alan', r.alan, []); esit('ekranda yalnız değişen satır', r.ekran, []); esit('form açılıp dokunmadan kaydedilince', r.form, { öğrenci: [], 'öğrenci tek alan': ['Soyad: Değişti'], sınıf: [], 'sınıf tek alan': ['Paket ücreti: 2.000 ₺ → 2.500 ₺'], ödeme: [], 'ödeme tek alan': ['Tutar: 2.000 ₺ → 1.900 ₺'], 'özel paket': [], 'özel paket tek alan': ['Tutar: 9.000 ₺ → 9.500 ₺'] }); n += r.say - 1;
    p.hatalar.forEach(x => H.push('  ✗ sayfa hatası: ' + x));
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${n} denetim` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.hatalar.join('\n') + '\n' + r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
