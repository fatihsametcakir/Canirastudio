// Kontrol: node tools/asistan-test.js — asistan paneli sunucu kuralları (sahte Firestore ile, ağ/Firebase gerekmez)
const assert = require('assert');
const crypto = require('crypto');
const Module = require('module');

// ── Bellek içi sahte Firestore ──
const DB = {};
let oto = 0;
const kol = (n) => (DB[n] = DB[n] || {});
function snapDoc(c, id) { const v = kol(c)[id]; return { id, exists: v !== undefined, data: () => (v === undefined ? undefined : JSON.parse(JSON.stringify(v))), ref: docRef(c, id) }; }
function docRef(c, id) {
  return {
    get: async () => snapDoc(c, id),
    set: async (v) => { kol(c)[id] = JSON.parse(JSON.stringify(v)); },
    update: async (v) => { kol(c)[id] = Object.assign(kol(c)[id] || {}, v); },
    delete: async () => { delete kol(c)[id]; },
  };
}
function sorgu(c, filtreler, lim) {
  const q = {
    where: (f, op, v) => sorgu(c, filtreler.concat([[f, v]]), lim),
    limit: (n) => sorgu(c, filtreler, n),
    get: async () => {
      let ids = Object.keys(kol(c)).filter((id) => filtreler.every(([f, v]) => kol(c)[id][f] === v));
      if (lim) ids = ids.slice(0, lim);
      const docs = ids.map((id) => snapDoc(c, id));
      return { docs, empty: docs.length === 0 };
    },
  };
  return q;
}
const fakeDb = {
  collection: (c) => Object.assign(sorgu(c, [], 0), { doc: (id) => docRef(c, id || 'oto' + (++oto)) }),
  batch: () => { const is = []; return { set: (r, v) => is.push(() => r.set(v)), delete: (r) => is.push(() => r.delete()), commit: async () => { for (const f of is) await f(); } }; },
  runTransaction: async (fn) => fn({ get: (r) => r.get(), set: (r, v) => r.set(v) }),
};
const orig = Module._load;
Module._load = function (req, ...a) {
  if (req === 'firebase-admin') return { initializeApp() {}, firestore: () => fakeDb };
  if (req === 'firebase-functions/v2/https') return { onRequest: (o, h) => h };
  return orig.call(this, req, ...a);
};
const { portal } = require('../functions/index.js');

async function cagir(govde, ip) {
  let kod = 200, cevap;
  const res = { status(k) { kod = k; return this; }, json(v) { cevap = v; return this; } };
  await portal({ method: 'POST', body: govde, ip: ip || '1.1.1.1', headers: {} }, res);
  return { kod, v: cevap };
}

// ── Veri ──
const trBugun = new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
const GUN = ['pazar', 'pazartesi', 'sali', 'carsamba', 'persembe', 'cuma', 'cumartesi'];
const bugunGun = GUN[new Date(trBugun + 'T00:00:00Z').getUTCDay()];
const baskaGun = GUN[(new Date(trBugun + 'T00:00:00Z').getUTCDay() + 2) % 7];
const tuz = 'tuz123', iter = 100000;
const ozet = (s) => crypto.pbkdf2Sync(s, tuz, iter, 32, 'sha256').toString('hex');
kol('asistan_hesaplar').a1 = { ad: 'Deniz', kullanici: 'deniz', hash: ozet('gizli123'), tuz, iter, aktif: true, surum: 1 };
kol('egitmenler').e1 = { ad: 'Can' };
kol('ogrenciler').o1 = { ad: 'Ali', soyad: 'Veli', cinsiyet: 'e', durum: 'aktif' };
kol('ogrenciler').o2 = { ad: 'Ayşe', soyad: 'Kaya', cinsiyet: 'k', durum: 'aktif' };
kol('ogrenciler').o3 = { ad: 'Pasif', soyad: 'Kişi', durum: 'pasif' };
kol('ogrenciler').o4 = { ad: 'Donuk', soyad: 'Kişi', durum: 'aktif' };
const kay = (id) => ({ ogrenciId: id });
kol('siniflar').s1 = { ad: 'Bugün 20:00', gun: bugunGun, saat: '20:00', egitmenId: 'e1', durum: 'aktif', kayitlar: [kay('o1'), kay('o2'), kay('o3'), kay('o4')] };
kol('siniflar').s0 = { ad: 'Bugün 19:00', gun: bugunGun, saat: '19:00', egitmenId: 'e1', durum: 'aktif', kayitlar: [kay('o1')] };
kol('siniflar').s2 = { ad: 'Başka gün', gun: baskaGun, saat: '20:00', egitmenId: 'e1', durum: 'aktif', kayitlar: [kay('o1')] };
kol('siniflar').s3 = { ad: 'Pasif sınıf', gun: bugunGun, saat: '18:00', egitmenId: 'e1', durum: 'pasif', kayitlar: [kay('o1')] };
kol('ogrenciGecmisi').g1 = { ogrenciId: 'o3', olay: 'pasif', tarih: '2020-01-01' };
kol('ogrenciGecmisi').g2 = { ogrenciId: 'o4', sinifId: 's1', olay: 'dondur', tarih: '2020-01-01' };

(async () => {
  // 1) Giriş
  let r = await cagir({ islem: 'asistan_giris', kullanici: 'deniz', sifre: 'yanlis' });
  assert.strictEqual(r.kod, 401);
  r = await cagir({ islem: 'asistan_giris', kullanici: ' Deniz ', sifre: 'gizli123' }); // büyük/küçük harf ve boşluk yok sayılır
  assert.strictEqual(r.kod, 200); assert.strictEqual(r.v.ad, 'Deniz');
  const token = r.v.token;

  // 2) Bugünün dersleri
  r = await cagir({ islem: 'a_bugun', token });
  assert.strictEqual(r.kod, 200);
  assert.deepStrictEqual(r.v.siniflar.map((s) => s.ad), ['Bugün 19:00', 'Bugün 20:00']); // saate göre; başka gün ve pasif sınıf yok
  const s20 = r.v.siniflar[1];
  assert.deepStrictEqual(s20.ogrenciler.map((o) => o.id).sort(), ['o1', 'o2']);           // pasif ve dondurulmuş öğrenci listede yok
  assert.strictEqual(s20.alindi, false);
  assert.ok(!('tel' in s20.ogrenciler[0]));                                                // yalnızca ad, soyad, cinsiyet

  // 3) Yoklama kaydı (bugün); tarih istemciden alınmaz
  r = await cagir({ islem: 'a_kaydet', token, sinifId: 's1', gelenler: ['o1', 'o2'], tarih: '2020-01-01' });
  assert.strictEqual(r.kod, 200); assert.strictEqual(r.v.ekle, 2);
  const yk = Object.values(kol('yoklamalar'));
  assert.ok(yk.length === 2 && yk.every((y) => y.tarih === trBugun && y.kaydeden === 'asistan' && y.kaydedenAd === 'Deniz' && y.kaydedenId === 'a1'));
  assert.strictEqual(Object.values(kol('yoklama_log'))[0].kaydeden, 'asistan');
  // aynı gün güncelleme: Ayşe'yi çıkar
  r = await cagir({ islem: 'a_kaydet', token, sinifId: 's1', gelenler: ['o1'] });
  assert.deepStrictEqual([r.v.ekle, r.v.cikar], [0, 1]);
  assert.strictEqual(Object.keys(kol('yoklamalar')).length, 1);
  r = await cagir({ islem: 'a_bugun', token });
  const s20b = r.v.siniflar[1];
  assert.deepStrictEqual([s20b.alindi, s20b.gelenler, s20b.kaydeden], [true, ['o1'], 'Deniz']);

  // 4) Kapsam dışı istekler
  assert.strictEqual((await cagir({ islem: 'a_kaydet', token, sinifId: 's1', gelenler: ['o3'] })).kod, 400);   // pasif öğrenci
  assert.strictEqual((await cagir({ islem: 'a_kaydet', token, sinifId: 's1', gelenler: ['o4'] })).kod, 400);   // dondurulmuş öğrenci
  assert.strictEqual((await cagir({ islem: 'a_kaydet', token, sinifId: 's2', gelenler: ['o1'] })).kod, 400);   // başka günün sınıfı
  assert.strictEqual((await cagir({ islem: 'a_kaydet', token, sinifId: 's3', gelenler: ['o1'] })).kod, 404);   // pasif sınıf
  for (const islem of ['veri', 'e_veri', 'e_yoklama_liste', 'e_yoklama_kaydet', 'sifre', 'not']) {
    assert.strictEqual((await cagir({ islem, token, sinifId: 's1' })).kod, 403, islem);                         // asistan başka panele giremez
  }
  // eğitmen/öğrenci oturumu asistan işlemlerine giremez
  kol('portal_oturum')[crypto.createHash('sha256').update('x'.repeat(64)).digest('hex')] = { egitmenId: 'e1', exp: Date.now() + 1e6 };
  assert.strictEqual((await cagir({ islem: 'a_bugun', token: 'x'.repeat(64) })).kod, 403);

  // 5) Tatil günü
  kol('tatiller').t1 = { tarih: trBugun };
  r = await cagir({ islem: 'a_bugun', token });
  assert.ok(r.v.siniflar.every((s) => s.durum === 'tatil'));
  assert.strictEqual((await cagir({ islem: 'a_kaydet', token, sinifId: 's1', gelenler: ['o1'] })).kod, 400);
  delete kol('tatiller').t1;
  // sınıf iptal günü
  kol('siniflar').s0.iptalTarihleri = [trBugun];
  r = await cagir({ islem: 'a_bugun', token });
  assert.strictEqual(r.v.siniflar[0].durum, 'iptal');
  delete kol('siniflar').s0.iptalTarihleri;

  // 5b) Telafi dersi (Fatih 25 Aralık 15:43): başka güne konan telafi o gün panelde, telafi saatiyle
  kol('siniflar').s2.telafiler = [{ id: 't', tarih: trBugun, saat: '19:30', tur: 'ayri' }];
  r = await cagir({ islem: 'a_bugun', token });
  assert.deepStrictEqual(r.v.siniflar.map((s) => [s.ad, s.saat, s.telafi]), [['Bugün 19:00', '19:00', null], ['Başka gün', '19:30', { ek: false, saat: '19:30' }], ['Bugün 20:00', '20:00', null]]);
  assert.strictEqual(r.v.siniflar[1].durum, 'acik');
  assert.strictEqual((await cagir({ islem: 'a_kaydet', token, sinifId: 's2', gelenler: ['o1'] })).kod, 200);
  kol('tatiller').t1 = { tarih: trBugun }; // genel tatil günü bile telafi yapılır, diğerleri tatil
  r = await cagir({ islem: 'a_bugun', token });
  assert.deepStrictEqual(r.v.siniflar.map((s) => s.durum), ['tatil', 'acik', 'tatil']);
  delete kol('tatiller').t1;
  kol('siniflar').s2.telafiler[0].tarih = '2020-01-01'; // başka tarihin telafisi bugün görünmez
  assert.strictEqual((await cagir({ islem: 'a_bugun', token })).v.siniflar.length, 2);
  assert.strictEqual((await cagir({ islem: 'a_kaydet', token, sinifId: 's2', gelenler: [] })).kod, 400);
  delete kol('siniflar').s2.telafiler;
  // aynı gün 2. saat (blok): tek kart, normal saat, telafi saati ek bilgi; normal ders iptalse telafi saati
  kol('siniflar').s1.telafiler = [{ id: 'b', tarih: trBugun, saat: '21:00', tur: 'blok' }];
  r = await cagir({ islem: 'a_bugun', token });
  assert.deepStrictEqual([r.v.siniflar.length, r.v.siniflar[1].saat, r.v.siniflar[1].telafi], [2, '20:00', { ek: true, saat: '21:00' }]);
  kol('siniflar').s1.iptalTarihleri = [trBugun];
  r = await cagir({ islem: 'a_bugun', token });
  assert.deepStrictEqual([r.v.siniflar[1].saat, r.v.siniflar[1].durum], ['21:00', 'acik']);
  delete kol('siniflar').s1.iptalTarihleri; delete kol('siniflar').s1.telafiler;
  // Eğitmen paneli: telafi günü listede (yeniden eskiye), gelecekteki yok, kaydedilir
  const gunOnce = (n) => new Date(Date.parse(trBugun + 'T00:00:00Z') - n * 86400000).toISOString().slice(0, 10), et = 'x'.repeat(64);
  const once = (await cagir({ islem: 'e_yoklama_liste', token: et, sinifId: 's0' })).v.tarihler;
  assert.ok(once.length === 12 && once.every((x) => !x.telafi));
  kol('siniflar').s0.telafiler = [{ tarih: gunOnce(3), saat: '18:00', tur: 'ayri' }, { tarih: gunOnce(-3), saat: '18:00', tur: 'ayri' }];
  const sonra = (await cagir({ islem: 'e_yoklama_liste', token: et, sinifId: 's0' })).v.tarihler;
  assert.deepStrictEqual(sonra.map((x) => x.tarih), once.map((x) => x.tarih).concat(gunOnce(3)).sort().reverse());
  assert.deepStrictEqual(sonra.filter((x) => x.telafi).map((x) => x.tarih), [gunOnce(3)]);
  assert.strictEqual((await cagir({ islem: 'e_yoklama_kaydet', token: et, sinifId: 's0', tarih: gunOnce(3), gelenler: ['o1'] })).kod, 200);
  assert.strictEqual((await cagir({ islem: 'e_yoklama_kaydet', token: et, sinifId: 's0', tarih: gunOnce(2), gelenler: ['o1'] })).kod, 400);
  delete kol('siniflar').s0.telafiler;

  // 5c) Asistan kendi şifresini değiştirir: eski şifre şart, diğer cihaz düşer, bu cihaz kalır
  const diger = (await cagir({ islem: 'asistan_giris', kullanici: 'deniz', sifre: 'gizli123' })).v.token;
  assert.strictEqual((await cagir({ islem: 'a_sifre', token, eski: 'yanlis', yeni: 'yeni1234' })).kod, 401);
  assert.strictEqual((await cagir({ islem: 'a_sifre', token, eski: 'gizli123', yeni: '12345' })).kod, 400);
  assert.strictEqual((await cagir({ islem: 'a_sifre', token: et, eski: 'gizli123', yeni: 'yeni1234' })).kod, 403); // eğitmen oturumu
  assert.strictEqual((await cagir({ islem: 'a_sifre', token, eski: 'gizli123', yeni: 'yeni1234' })).kod, 200);
  assert.strictEqual((await cagir({ islem: 'a_bugun', token })).kod, 200);
  assert.strictEqual((await cagir({ islem: 'a_bugun', token: diger })).kod, 401);
  assert.strictEqual((await cagir({ islem: 'asistan_giris', kullanici: 'deniz', sifre: 'gizli123' })).kod, 401);
  assert.strictEqual((await cagir({ islem: 'asistan_giris', kullanici: 'deniz', sifre: 'yeni1234' })).kod, 200);
  assert.ok(!JSON.stringify(kol('asistan_hesaplar')).includes('yeni1234')); // düz şifre saklanmaz
  Object.assign(kol('asistan_hesaplar').a1, { hash: ozet('gizli123'), tuz, iter });

  // 6) Hesap kapanınca / şifre değişince oturum anında düşer
  kol('asistan_hesaplar').a1.surum = 5;
  r = await cagir({ islem: 'a_bugun', token });
  assert.strictEqual(r.kod, 401); assert.strictEqual(r.v.oturum, false);
  r = await cagir({ islem: 'asistan_giris', kullanici: 'deniz', sifre: 'gizli123' });
  const token2 = r.v.token;
  assert.strictEqual((await cagir({ islem: 'a_bugun', token: token2 })).kod, 200);
  kol('asistan_hesaplar').a1.aktif = false;
  assert.strictEqual((await cagir({ islem: 'a_bugun', token: token2 })).kod, 401);
  assert.strictEqual((await cagir({ islem: 'asistan_giris', kullanici: 'deniz', sifre: 'gizli123' })).kod, 403); // devre dışı
  kol('asistan_hesaplar').a1.aktif = true;

  // 7) Kaba kuvvet kilidi
  let kilit = 0;
  for (let i = 0; i < 6; i++) { const x = await cagir({ islem: 'asistan_giris', kullanici: 'deniz', sifre: 'yanlis' + i }, '9.9.9.' + i); if (x.kod === 429) kilit++; }
  assert.ok(kilit >= 1, 'kilit devreye girmedi');
  assert.strictEqual((await cagir({ islem: 'asistan_giris', kullanici: 'deniz', sifre: 'gizli123' }, '8.8.8.8')).kod, 429); // doğru şifre de kilitli
  console.log('asistan: tüm kontroller geçti');
})().catch((e) => { console.error(e); process.exit(1); });
