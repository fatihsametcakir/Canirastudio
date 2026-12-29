// Kontrol: node tools/asistan-test.js — asistan paneli sunucu kuralları (sahte Firestore ile, ağ/Firebase gerekmez)
const assert = require('assert');
const crypto = require('crypto');
const Module = require('module');

// ── Bellek içi sahte Firestore ──
const DB = {};
let oto = 0;
const kol = (n) => (DB[n] = DB[n] || {});
// Gerçek veritabanı alan sırasını her okumada değiştirebilir: bir düz bir ters verilir
let tur = 0; const ters = (v) => (!v || typeof v !== 'object' ? v : Array.isArray(v) ? v.map(ters) : Object.fromEntries(Object.entries(v).reverse().map(([k, x]) => [k, ters(x)])));
const karis = (v) => (++tur % 2 ? ters(v) : v);
function snapDoc(c, id) { const v = kol(c)[id]; return { id, exists: v !== undefined, data: () => (v === undefined ? undefined : karis(JSON.parse(JSON.stringify(v)))), ref: docRef(c, id) }; }
function docRef(c, id) {
  return {
    id,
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
  batch: () => { const is = []; return { set: (r, v) => is.push(() => r.set(v)), delete: (r) => is.push(() => r.delete()), update: (r, v) => is.push(() => r.update(v)), create: (r, v) => is.push(() => r.create(v)), commit: async () => { for (const f of is) await f(); } }; },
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
// Aynı gün pasif → aktif → pasif (Gül, Fatih 26 Aralık 00:06): veritabanı karışık sırayla verir, son basılan geçerli
kol('ogrenciGecmisi').g1 = { ogrenciId: 'o3', olay: 'pasif', tarih: '2020-01-01', olusturma: 1 };
kol('ogrenciGecmisi').g1c = { ogrenciId: 'o3', olay: 'pasif', tarih: '2020-01-01', olusturma: 3 };
kol('ogrenciGecmisi').g1b = { ogrenciId: 'o3', olay: 'aktif', tarih: '2020-01-01', olusturma: 2 };
kol('ogrenciGecmisi').g2 = { ogrenciId: 'o4', sinifId: 's1', olay: 'dondur', tarih: '2020-01-01', olusturma: 3 };
kol('ogrenciGecmisi').g2b = { ogrenciId: 'o4', sinifId: 's1', olay: 'coz', tarih: '2020-01-01', olusturma: 2 };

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
  { const ik = Object.values(kol('islem_kayitlari')).find((x) => x.konu === 'yoklama'), d = JSON.parse(ik.deg); // İşlem Kayıtları: kişi, öğrenciler; öğrenci adı yazılmaz
    assert.deepStrictEqual([ik.kisi, ik.kisiAd, d.map((x) => [x.c, x.t, x.og, x.si, x.b.tarih]), !!ik.s.yoklama], ['asistan:a1', 'Deniz', [['yoklamalar', 'e', 'o1', 's1', trBugun], ['yoklamalar', 'e', 'o2', 's1', trBugun]], true]);
    assert.ok(!/Ali|Veli/.test(ik.deg)); assert.ok(Object.values(kol('islem_kayitlari')).some((x) => x.konu === 'giris' && x.kisi === 'asistan:a1')); }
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
  // aynı gün 2. saat (blok): AYRI kart, AYRI yoklama (Fatih 25 Aralık 17:16); normal ders iptalse tek kart, telafi saatiyle
  kol('siniflar').s1.telafiler = [{ id: 'b', tarih: trBugun, saat: '21:00', tur: 'blok' }];
  r = await cagir({ islem: 'a_bugun', token });
  assert.deepStrictEqual(r.v.siniflar.slice(1).map((s) => [s.id, s.ad, s.saat, s.telafi, s.durum]), [['s1', 'Bugün 20:00', '20:00', null, 'acik'], ['s1~21:00', 'Bugün 20:00', '21:00', { ek: false, saat: '21:00' }, 'acik']]);
  {
    const say = () => Object.values(kol('yoklamalar')).filter((y) => y.tarih === trBugun && String(y.sinifId).startsWith('s1')).map((y) => y.sinifId + ':' + y.ogrenciId).sort(), once1 = say().filter((x) => !x.includes('~'));
    const kart = async (id) => (await cagir({ islem: 'a_bugun', token })).v.siniflar.find((s) => s.id === id);
    const og = r.v.siniflar[2].ogrenciler.map((x) => x.id), n0 = (await kart('s1')).gelenler;
    assert.strictEqual((await cagir({ islem: 'a_kaydet', token, sinifId: 's1~21:00', gelenler: [og[0]] })).kod, 200);
    assert.deepStrictEqual(say(), once1.concat('s1~21:00:' + og[0]).sort());                       // normal dersin yoklaması değişmedi
    const y = Object.values(kol('yoklamalar')).find((x) => x.sinifId === 's1~21:00'); assert.deepStrictEqual([y.anaSinifId, y.telafi], ['s1', true]);
    assert.deepStrictEqual([(await kart('s1')).gelenler, (await kart('s1~21:00')).gelenler], [n0, [og[0]]]);
    assert.strictEqual((await cagir({ islem: 'a_kaydet', token, sinifId: 's1~22:00', gelenler: [] })).kod, 400); // olmayan telafi
    assert.strictEqual((await cagir({ islem: 'a_kaydet', token, sinifId: 's1~21:00', gelenler: [] })).kod, 200);
    assert.deepStrictEqual(say(), once1);
  }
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
  // aynı gün 2. saat: eğitmende de iki ayrı satır, ayrı kayıt
  kol('siniflar').s0.telafiler = [{ tarih: trBugun, saat: '21:30', tur: 'blok' }];
  const iki = async () => (await cagir({ islem: 'e_yoklama_liste', token: et, sinifId: 's0' })).v.tarihler.filter((x) => x.tarih === trBugun).map((x) => [x.ders, x.saat, x.telafi, x.gelenler]);
  const n = (await iki())[1][3];
  assert.deepStrictEqual(await iki(), [['21:30', '21:30', true, []], ['', '19:00', false, n]]);
  assert.strictEqual((await cagir({ islem: 'e_yoklama_kaydet', token: et, sinifId: 's0', tarih: trBugun, ders: '21:30', gelenler: ['o1'] })).kod, 200);
  assert.deepStrictEqual(await iki(), [['21:30', '21:30', true, ['o1']], ['', '19:00', false, n]]);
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

  // 6b) Şifremi Unuttum → geçici şifre → değiştirmeden panel açılmaz (Fatih 25 Aralık 15:47)
  const T = () => kol('sifre_talepleri'), istek = (tip, kimlik, ip) => cagir({ islem: 'sifre_talep', tip, kimlik }, ip || '5.5.5.5');
  kol('ogrenciler').o1.tel = '0532 111 22 33'; kol('ogrenciler').o2.tel = '+90 532 111 2233'; kol('egitmenler').e1.tel = '05551112233';
  for (const [t, v] of [['asistan', 'yokboyle'], ['ogrenci', '05990000000'], ['egitmen', '05321112233'], ['ogrenci', '05551112233']]) assert.strictEqual((await istek(t, v, '5.5.5.4')).kod, 404); // kayıtlı değil (ya da başka sekmenin numarası): talep gitmez
  kol('asistan_hesaplar').a1.aktif = false; assert.strictEqual((await istek('asistan', 'deniz', '5.5.5.4')).kod, 404); kol('asistan_hesaplar').a1.aktif = true; // kapalı hesap
  assert.strictEqual(Object.keys(T()).length, 0);
  assert.strictEqual((await istek('yonetici', 'x')).kod, 400); assert.strictEqual((await istek('ogrenci', '123')).kod, 400); assert.strictEqual((await istek('asistan', ' ')).kod, 400);
  assert.deepStrictEqual((await istek('asistan', ' DENIZ ')).v, { ok: true });
  await istek('ogrenci', '5321112233'); await istek('egitmen', '05551112233');
  assert.deepStrictEqual(Object.keys(T()).sort(), ['asistan_a1', 'egitmen_e1', 'ogrenci_o1', 'ogrenci_o2']); // aynı telefonlu iki kardeş ayrı talep
  assert.deepStrictEqual([T().asistan_a1.durum, T().asistan_a1.ad, T().asistan_a1.kimlik, T().ogrenci_o1.ad], ['bekliyor', 'Deniz', '@deniz', 'Ali Veli']);
  const z0 = T().asistan_a1.zaman = 5; await istek('asistan', 'deniz'); assert.strictEqual(T().asistan_a1.zaman, z0); // bekleyen varken ikinci talep açılmaz
  T().asistan_a1.durum = 'reddedildi'; await istek('asistan', 'deniz'); assert.strictEqual(T().asistan_a1.durum, 'bekliyor'); // redden sonra yeniden istenebilir
  let kl = 0; for (let i = 0; i < 14; i++) if ((await istek('asistan', 'deniz', '6.6.6.6')).kod === 429) kl++; assert.ok(kl >= 3); // art arda talep kilitlenir
  kl = 0; for (let i = 0; i < 14; i++) if ((await istek('ogrenci', '0599000' + (1000 + i), '6.6.6.7')).kod === 429) kl++; assert.ok(kl >= 3); // numara deneyen de kilitlenir
  // Yönetici geçici şifre verdi (tarayıcıdaki asSifreOzetle ile aynı özet)
  const gec = { hash: ozet('gecici1'), tuz, iter, gecici: true };
  Object.assign(kol('asistan_hesaplar').a1, gec, { surum: 9 });
  assert.strictEqual((await cagir({ islem: 'a_bugun', token: token2 })).kod, 401);           // eski oturum düştü
  assert.strictEqual((await cagir({ islem: 'asistan_giris', kullanici: 'deniz', sifre: 'gizli123' })).kod, 401);
  const gt = (await cagir({ islem: 'asistan_giris', kullanici: 'deniz', sifre: 'gecici1' })).v.token;
  assert.deepStrictEqual((await cagir({ islem: 'a_bugun', token: gt })).v, { ilkGiris: true, ad: 'Deniz' });
  assert.strictEqual((await cagir({ islem: 'a_kaydet', token: gt, sinifId: 's1', gelenler: ['o1'] })).kod, 403);
  assert.strictEqual((await cagir({ islem: 'a_sifre', token: gt, yeni: 'gecici1' })).kod, 400); // aynısı olamaz
  assert.strictEqual((await cagir({ islem: 'a_sifre', token: gt, yeni: 'benim123' })).kod, 200);
  assert.ok((await cagir({ islem: 'a_bugun', token: gt })).v.siniflar.length === 2);
  assert.strictEqual((await cagir({ islem: 'a_sifre', token: gt, yeni: 'baska123' })).kod, 401); // artık eski şifre şart
  Object.assign(kol('asistan_hesaplar').a1, { hash: ozet('gizli123'), tuz, iter });
  // Öğrenci ve eğitmen: aynı akış
  for (const [giris, col, id, tel, sifreIs, veriIs] of [['giris', 'ogrenci_hesaplar', 'o1', '5321112233', 'sifre', 'veri'], ['egitmen_giris', 'egitmen_hesaplar', 'e1', '5551112233', 'e_sifre', 'e_yoklama_liste']]) {
    kol(col)[id] = { ...gec };
    assert.strictEqual((await cagir({ islem: giris, tel, sifre: 'yanlis9' }, '7.7.7.7')).kod, 401);
    let g = await cagir({ islem: giris, tel, sifre: 'gecici1' }, '7.7.7.7'); assert.deepStrictEqual([g.kod, g.v.ilkGiris], [200, true]);
    const v1 = await cagir({ islem: veriIs, token: g.v.token, sinifId: 's1' }); assert.ok(v1.v.ilkGiris === true || v1.kod === 403);
    assert.strictEqual((await cagir({ islem: sifreIs, token: g.v.token, yeni: 'gecici1' })).kod, 400);
    assert.strictEqual((await cagir({ islem: sifreIs, token: g.v.token, yeni: 'benim123' })).kod, 200);
    assert.ok(!kol(col)[id].gecici && !kol(col)[id].iter);
    assert.strictEqual((await cagir({ islem: giris, tel, sifre: 'gecici1' }, '7.7.7.8')).kod, 401);
    g = await cagir({ islem: giris, tel, sifre: 'benim123' }, '7.7.7.8'); assert.deepStrictEqual([g.kod, g.v.ilkGiris], [200, false]);
  }

  // 7) Kaba kuvvet kilidi
  let kilit = 0;
  for (let i = 0; i < 6; i++) { const x = await cagir({ islem: 'asistan_giris', kullanici: 'deniz', sifre: 'yanlis' + i }, '9.9.9.' + i); if (x.kod === 429) kilit++; }
  assert.ok(kilit >= 1, 'kilit devreye girmedi');
  assert.strictEqual((await cagir({ islem: 'asistan_giris', kullanici: 'deniz', sifre: 'gizli123' }, '8.8.8.8')).kod, 429); // doğru şifre de kilitli
  console.log('asistan: tüm kontroller geçti');
})().catch((e) => { console.error(e); process.exit(1); });
