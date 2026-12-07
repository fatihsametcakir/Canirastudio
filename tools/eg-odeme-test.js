// Kontrol: node tools/eg-odeme-test.js — eğitmen paneli ödeme durumu ve özel ders komisyonu yöneticiyle aynı mı
const assert = require('assert');
const { odemeDurumEkle, ozelPayAlirMi } = require('../functions/eg-odeme');
const sin = [{ id: 's1', ad: 'A', donemler: [
  { i: 0, bas: '2026-10-02', bitis: '2026-10-29', pay: 8820 },
  { i: 1, bas: '2026-10-30', bitis: '2026-11-26', pay: 7350 },
  { i: 2, bas: '2026-11-27', bitis: '2026-12-24', pay: 8820 },
  { i: 3, bas: '2026-12-25', bitis: '2027-01-21', pay: 0 } ] }];
const g = [{ egOdemeler: { 's1|0|e2': 1, 's1|1|e2': 1 }, egOdemeTutarlari: { 's1|0|e2': 8820, 's1|1|e2': 8820 } }];
const r = odemeDurumEkle(sin, 'e2', false, g, '2026-12-07')[0].donemler;
assert.deepStrictEqual([r[0].durum, r[0].fark], ['odendi', undefined]);          // ödendi, tutar aynı
assert.deepStrictEqual([r[1].durum, r[1].odenen, r[1].fark], ['odendi', 8820, -1470]); // iade sonrası fazla ödenmiş
assert.strictEqual(r[2].durum, undefined);                                         // dönem bitmedi
assert.strictEqual(r[3].durum, undefined);                                         // pay 0
const r2 = odemeDurumEkle(sin, 'e2', false, g, '2026-12-25')[0].donemler;
assert.strictEqual(r2[2].durum, 'bekliyor');                                       // ödeme günü geldi, ödenmedi
assert.strictEqual(odemeDurumEkle(sin, 'e1', true, g, '2026-12-25')[0].donemler[2].durum, undefined); // baş eğitmen: durum yok
// başka şubenin gider belgesindeki işaret de sayılır
assert.strictEqual(odemeDurumEkle(sin, 'e2', false, [{}, { egOdemeler: { 's1|2|e2': 1 } }], '2026-12-25')[0].donemler[2].durum, 'odendi');
// Özel ders komisyonu
const eg = { b: { id: 'b', basEgitmen: true }, x: { id: 'x', ozelPayPct: 40 }, y: { id: 'y', ozelPayPct: 50 }, z: { id: 'z' } };
assert.strictEqual(ozelPayAlirMi({ egitmenIds: ['x', 'y'] }, 'x', eg), true);
assert.strictEqual(ozelPayAlirMi({ egitmenIds: ['x', 'y'] }, 'y', eg), false);     // eskiden ikisi de alıyordu
assert.strictEqual(ozelPayAlirMi({ egitmenIds: ['z', 'y'] }, 'y', eg), true);      // yüzdesiz atlanır
assert.strictEqual(ozelPayAlirMi({ egitmenIds: ['x', 'b'] }, 'x', eg), false);     // baş eğitmen varsa kâr onun
assert.strictEqual(ozelPayAlirMi({ egitmenIds: ['x', 'b'] }, 'b', eg), true);
assert.strictEqual(ozelPayAlirMi({ egitmenIds: ['x'] }, 'b', eg), false);
console.log('eg-odeme: tüm kontroller geçti');
