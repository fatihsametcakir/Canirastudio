// Fatih 30 Aralık 21:29 / 2 Ocak 06:20: özel ders saati iki kez düşmesin (race condition / atomic write + optimistic concurrency).
// İki ayrı telefon (sayfa) aynı sahte veritabanına bağlanır. Veritabanı gerçeği gibi davranır: her belgenin sürümü (updateTime) vardır, toplu yazma
// ya tamamen olur ya hiç olmaz, sürümü tutmayan yazma reddedilir; cevaplar rastgele gecikir, bazen yazdıktan sonra kaybolur.
// KURAL: paketin yapılan saati = o paketten düşülmüş, duran derslerin saat toplamı. Hiçbir sıra bunu bozamaz.
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
function sunucu(rnd) {
  const V = new Map(), C = { kayip: 0, hep: false, yazma: 0 }; let z = 0;
  const KOK = n => n.slice(n.indexOf('/documents/') + 11), zaman = () => new Date(Date.UTC(2026, 11, 1) + ++z * 1000).toISOString();
  const uyar = (w, n) => { const v = V.get(n), s = w.currentDocument || {}; if (s.exists === false && v) return [409, 'ALREADY_EXISTS']; if (s.exists === true && !v) return [404, 'NOT_FOUND']; if (s.updateTime && (!v || v.updateTime !== s.updateTime)) return [400, 'FAILED_PRECONDITION']; };
  const yaz = (n, f, mask) => { const v = V.get(n), y = { ...((mask && v && v.fields) || {}) }; (mask || []).forEach(k => delete y[k]); V.set(n, { fields: { ...y, ...f }, createTime: (v && v.createTime) || zaman(), updateTime: zaman() }); };
  const isle = (url, m, g) => {
    const yol = KOK(url.split('?')[0] + (url.includes(':commit') || url.includes(':batchGet') ? '' : '')), q = new URLSearchParams(url.split('?')[1] || '');
    if (url.includes(':batchGet')) return [200, g.documents.map(n => (V.has(KOK(n)) ? { found: { name: n, ...V.get(KOK(n)) } } : { missing: n }))];
    if (url.includes(':commit')) {
      for (const w of g.writes) { const h = uyar(w, KOK(w.delete || w.update.name)); if (h) return [h[0], { error: { status: h[1], message: h[1] } }]; }
      C.yazma++; g.writes.forEach(w => (w.delete ? V.delete(KOK(w.delete)) : yaz(KOK(w.update.name), w.update.fields, w.updateMask && w.updateMask.fieldPaths))); return [200, { writeResults: [] }];
    }
    const ad = 'projects/x/databases/(default)/documents/' + yol;
    if (m === 'GET') return V.has(yol) ? [200, { name: ad, ...V.get(yol) }] : [404, { error: { status: 'NOT_FOUND' } }];
    if (m === 'DELETE') { V.delete(yol); return [200, {}]; }
    if (m === 'POST') { const i = yol + '/y' + ++z; yaz(i, g.fields); return [200, { name: 'projects/x/databases/(default)/documents/' + i }]; }
    const mask = q.getAll('updateMask.fieldPaths'); yaz(yol, g.fields, mask.length ? mask : null); return [200, { name: ad, ...V.get(yol) }];
  };
  const bekle = () => new Promise(r => setTimeout(r, rnd() < .2 ? 20 + rnd() * 70 : rnd() * 8)); // mobil ağ gibi: çoğu hızlı, arada biri çok geç
  return { V, C, iste: async (url, m, govde) => {
    if (!C.sira) await bekle(); const r = isle(url, m, govde ? JSON.parse(govde) : null); if (!C.sira) await bekle(); else { const a = m + ' ' + KOK(url.split('?')[0]), k = (C.sira.say[a] = (C.sira.say[a] || 0) + 1); await new Promise(z => setTimeout(z, C.sira.tut[a + '#' + k] || 1)); }
    if (r[0] === 200 && m !== 'GET' && !url.includes(':batchGet') && C.kayip > 0) { C.kayip--; return [0]; } return r; } };
}
async function kos({ dosya = 'test.html', tur = 40 } = {}) {
  const b = await tarayici(), H = []; let n = 0, tohum = 7;
  const rnd = () => (tohum = (tohum * 48271) % 2147483647) / 2147483647, db = sunucu(rnd), e = JSON.stringify;
  const bek = (ad, x, y) => { n++; if (e(x) !== e(y)) H.push(`  ✗ ${ad}: beklenen ${e(y)}, gelen ${e(x)}`); };
  try {
    const T = [];
    for (let i = 0; i < 2; i++) {
      const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780 }); await bugunKur(p, '2027-01-02'); await p.exposeFunction('__sunucu', db.iste);
      await p.evaluate(() => {
        _poll = () => {}; SAAT_ESIT = true; YETKI_SAHIP_MI = true; authToken = async () => 'x'; Object.assign(AUTH, { email: 'a@b.c' }); yazabilir = () => true; renderAll = () => {}; alert = m => { window.__uyari = String(m); };
        // Bağlantı kopunca uygulama 0,9 sn'den uzun bekler: testte kısa
        const st = window.setTimeout; window.setTimeout = (f, t, ...a) => st(f, t >= 900 && t <= 4000 ? 15 : t > 100 && t < 900 ? t / 20 : t, ...a);
        window.fetch = async (u, o = {}) => { if (!String(u).includes('firestore')) return new Response('{}'); const [k, g] = await __sunucu(String(u), (o.method || 'GET').toUpperCase(), o.body || ''); if (!k) throw new TypeError('Failed to fetch'); return new Response(JSON.stringify(g), { status: k }); };
        window.__ileri = 0; const sd = Date.now.bind(Date); Date.now = () => sd() + window.__ileri; // iptalden sonraki 25 sn'lik bekleme testte beklenmez
        S.ogrenciler = [{ id: 'a', ad: 'Ayşe', soyad: 'Işık', durum: 'aktif' }]; S.egitmenler = [{ id: 'e', ad: 'Can' }];
      }); T.push(p);
    }
    const F = { stringValue: x => ({ stringValue: x }), i: x => (Number.isInteger(x) ? { integerValue: String(x) } : { doubleValue: x }) };
    const al = v => (v === null ? { nullValue: null } : typeof v === 'string' ? F.stringValue(v) : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? F.i(v) : Array.isArray(v) ? { arrayValue: { values: v.map(al) } } : { mapValue: { fields: nes(v) } });
    const nes = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, al(v)]));
    const coz = v => ('integerValue' in v ? +v.integerValue : 'doubleValue' in v ? v.doubleValue : 'booleanValue' in v ? v.booleanValue : 'arrayValue' in v ? (v.arrayValue.values || []).map(coz) : 'mapValue' in v ? ac(v.mapValue.fields) : 'nullValue' in v ? null : v.stringValue);
    const ac = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, coz(v)]));
    let sv = 0; const koy = (k, id, v) => db.V.set(k + '/' + id, { fields: nes(v), createTime: '2026-11-01T00:00:00Z', updateTime: new Date(Date.UTC(2026, 10, 1) + ++sv * 1000).toISOString() });
    const liste = k => [...db.V].filter(([a]) => a.startsWith(k + '/')).map(([a, v]) => ({ id: a.split('/')[1], ...ac(v.fields) }));
    const kur = (paketler, dersler) => { db.V.clear(); db.C.kayip = 0; Object.entries(paketler).forEach(([i, v]) => koy('ozelPaketler', i, { ogrenciId: 'a', tarih: '2026-12-0' + i.slice(1), egitmenIds: ['e'], tutar: 100, aktif: true, yapilanSaat: 0, ...v })); Object.entries(dersler).forEach(([i, v]) => koy('ozelSeanslar', i, { ogrenciId: 'a', egitmenId: 'e', saat: '10:00', sure: 1, dusuldu: false, paketId: 'p1', ...v })); };
    // Telefonun 30 sn'lik yenilemesi: istenen listeleri veritabanındaki hale getirir (ikisi ayrı ayrı yenilenebilir)
    const yenile = (p, ...k) => p.evaluate(([d]) => { Object.assign(S, d); OT_ISLENEN.clear(); }, [Object.fromEntries((k.length ? k : ['ozelPaketler', 'ozelSeanslar']).map(x => [x, liste(x)]))]);
    const IS = {
      oto: p => p.evaluate(async () => { window.__ileri += 30000; otOtoDusKontrol(); for (let i = 0; i < 400 && OT_ISLENEN.size; i++) await new Promise(r => requestAnimationFrame(r)); }),
      onar: p => p.evaluate(async () => { window.__ileri += 30000; await ozelPaketTutarlilikOnar(); }),
      iptal: (p, id) => p.evaluate(async i => { try { await ONAY_ISLEM.ozel_ders_iptal({ id: i, neden: 'deneme' }, {}); return 'oldu'; } catch (x) { return x instanceof OnayGecersiz ? 'geçersiz' : 'HATA ' + x.message; } }, id),
      elle: (p, pk, saat) => p.evaluate(async ([i, s]) => { window.__uyari = ''; openOzelSaatModal(i); if (CUR_OZEL_PAKET !== i) return 'açılmadı'; OS_VAL = -s; document.getElementById('os-tarih').value = '2027-01-02'; try { await osUygula(); } catch (x) { return 'HATA ' + x.message; } return __uyari || 'oldu'; }, [pk, saat])
    };
    const durum = () => { const d = liste('ozelSeanslar').filter(x => x.dusuldu); return liste('ozelPaketler').map(p => [p.id, p.yapilanSaat, Math.round(d.reduce((t, x) => t + (x.dusumler || []).filter(y => y.paketId === p.id).reduce((a, y) => a + y.saat, 0), 0) * 10) / 10, p.aktif === p.yapilanSaat < p.toplamSaat]); };
    const saglam = ad => durum().forEach(([i, y, d, a]) => { n++; if (y !== d || !a) H.push(`  ✗ ${ad}: ${i} paketinde yapılan ${y}, derslerin toplamı ${d}${a ? '' : ', aktif işareti yanlış'}`); });
    // 1) iki telefon aynı dersi aynı anda düşer
    for (let i = 0; i < 12; i++) { kur({ p1: { toplamSaat: 5, yapilanSaat: 0 } }, { d1: { tarih: '2027-01-02' } }); await Promise.all(T.map(p => yenile(p))); await Promise.all(T.map(IS.oto)); bek(`aynı anda düşme ${i}`, durum(), [['p1', 1, 1, true]]); }
    // 2) biri düşerken diğeri eşitler: listesi ders işaretlendikten hemen sonra yenilenir
    for (let i = 0; i < 12; i++) { kur({ p1: { toplamSaat: 5 } }, { d1: { tarih: '2027-01-02' } }); await Promise.all(T.map(p => yenile(p))); let bitti = false; const x = IS.oto(T[0]).then(() => { bitti = true; }); while (!bitti) { await yenile(T[1]); await IS.onar(T[1]); } await x; await yenile(T[1]); await IS.onar(T[1]); bek(`düşme + eşitleme ${i}`, durum(), [['p1', 1, 1, true]]); }
    // 3) başka telefonda silinen ya da ileri alınan ders eski ekrandan düşmez; silinen ders geri gelmez
    kur({ p1: { toplamSaat: 5 } }, { d1: { tarih: '2027-01-02' }, d2: { tarih: '2027-01-02' } }); await yenile(T[0]); db.V.delete('ozelSeanslar/d1'); koy('ozelSeanslar', 'd2', { ogrenciId: 'a', egitmenId: 'e', saat: '18:00', sure: 1, dusuldu: false, paketId: 'p1', tarih: '2027-01-05' }); await IS.oto(T[0]);
    bek('silinen ve ileri alınan ders', [durum(), liste('ozelSeanslar').map(x => [x.id, x.dusuldu])], [[['p1', 0, 0, true]], [['d2', false]]]);
    // 4) iki pakete bölünen ders; aynı anda iki ders
    for (let i = 0; i < 6; i++) { kur({ p1: { toplamSaat: 2, yapilanSaat: 1 }, p2: { toplamSaat: 5 } }, { d0: { tarih: '2026-12-20', dusuldu: true, dusumler: [{ paketId: 'p1', saat: 1 }] }, d1: { tarih: '2027-01-02', sure: 2 }, d2: { tarih: '2027-01-02', saat: '11:30' } }); await Promise.all(T.map(p => yenile(p))); await Promise.all(T.map(IS.oto)); bek(`bölünen ders ${i}`, durum(), [['p1', 2, 2, true], ['p2', 2, 2, true]]); }
    // 4b) tek telefonda üç ders birlikte düşer: geç gelen eski okuma, diğer dersin hesabına karışmaz (ekrandaki ortak kopya değil okunan değer esas)
    for (let i = 0; i < 40; i++) { kur({ p1: { toplamSaat: 9 }, p2: { toplamSaat: 9 } }, { d1: { tarih: '2027-01-02', saat: '05:00' }, d2: { tarih: '2027-01-02', saat: '06:00', sure: 1.5 }, d3: { tarih: '2027-01-02', saat: '08:00', sure: .5 } }); await yenile(T[0]); await IS.oto(T[0]); bek(`üç ders birlikte ${i}`, durum(), [['p1', 3, 3, true], ['p2', 0, 0, true]]); }
    // 4c) aynısının kesin sırası: 2. dersin p1 cevabı (eski) tutulur; yeniden deneyen ders p1'i yeni okumuş, p2'yi beklerken eski cevap gelir
    kur({ p1: { toplamSaat: 9 }, p2: { toplamSaat: 9 } }, { d1: { tarih: '2027-01-02', saat: '05:00' }, d2: { tarih: '2027-01-02', saat: '06:00', sure: 1.5 }, d3: { tarih: '2027-01-02', saat: '08:00', sure: .5 } }); await yenile(T[0]);
    db.C.sira = { say: {}, tut: { 'GET ozelPaketler/p1#2': 150, 'GET ozelPaketler/p2#3': 250, 'GET ozelPaketler/p2#4': 400 } }; await IS.oto(T[0]); db.C.sira = null; bek('geç gelen eski cevap', durum(), [['p1', 3, 3, true], ['p2', 0, 0, true]]);
    // 5) iptal: iki yönetici aynı anda onaylasa da saat bir kez döner, ikincisi 'geçersiz' alır
    for (let i = 0; i < 8; i++) { kur({ p1: { toplamSaat: 5, yapilanSaat: 2 } }, { d1: { tarih: '2026-12-20', dusuldu: true, dusumler: [{ paketId: 'p1', saat: 1 }] }, d2: { tarih: '2026-12-21', dusuldu: true, dusumler: [{ paketId: 'p1', saat: 1 }] } }); await Promise.all(T.map(p => yenile(p))); const s = await Promise.all(T.map(p => IS.iptal(p, 'd1'))); bek(`çift iptal ${i}`, [durum(), s.sort(), liste('ogrenciGecmisi').length], [[['p1', 1, 1, true]], ['geçersiz', 'oldu'], 1]); }
    // 6) cevap yazıldıktan sonra kaybolur: yeniden deneme ikinci kez düşürmez, iptal hata vermez
    for (const [ad, is, son] of [['düşme', () => IS.oto(T[0]), 1], ['elle düşme', () => IS.elle(T[0], 'p1', 1), 2], ['iptal', () => IS.iptal(T[0], 'd1'), 1]]) { if (ad === 'düşme') kur({ p1: { toplamSaat: 5 } }, { d1: { tarih: '2027-01-02' } }); await yenile(T[0]); db.C.kayip = 1; const s = await is(); db.C.kayip = 0; bek('cevap kayboldu: ' + ad, [durum(), s || 'oldu'], [[['p1', son, son, true]], 'oldu']); }
    // 7) karışık: iki telefon rastgele işler yapar, listeler rastgele eskir
    for (let i = 0; i < tur; i++) {
      kur({ p1: { toplamSaat: 4 }, p2: { toplamSaat: 6 } }, Object.fromEntries([1, 2, 3, 4, 5].map(k => ['d' + k, { tarih: k < 4 ? '2027-01-02' : '2027-01-09', saat: '0' + (4 + k) + ':00', sure: [1, 1.5, 0.5, 2, 1][k - 1] }])));
      const iz = []; await Promise.all(T.map(p => yenile(p)));
      await Promise.all(T.map(async (p, t) => { for (let k = 0; k < 4; k++) { const z = rnd(), ad = z < .35 ? 'oto' : z < .6 ? 'onar' : z < .8 ? 'iptal' : 'elle'; if (rnd() < .5) await yenile(p, ...(rnd() < .5 ? [] : ['ozelSeanslar'])); if (rnd() < .15) db.C.kayip = 1; iz.push(t + ad); await (ad === 'iptal' ? IS.iptal(p, 'd' + (1 + Math.floor(rnd() * 3))) : ad === 'elle' ? IS.elle(p, 'p' + (1 + Math.floor(rnd() * 2)), .5) : IS[ad](p)); } }));
      saglam(`karışık ${i} (${iz.join(' ')})`); db.C.kayip = 0;
    }
    T.forEach(p => p.hatalar.forEach(h => H.push('  ✗ sayfa hatası: ' + h)));
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${n} denetim, 2 telefon` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] }).then(r => { console.log(r.hatalar.slice(0, 25).join('\n') || 'tamam', '\n' + r.hatalar.length + ' hata', r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
