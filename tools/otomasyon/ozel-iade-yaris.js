// Fatih 30 Aralık 20:59: onaylanan özel ders iptalinde saat pakete dönüyor, ama ders listesi henüz yenilenmemiş ikinci telefon
// 'paket saati derslerle eşitlendi' deyip saati geri alıyordu (race condition / stale read). Beklenen değerler kuraldan elle yazıldı.
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
async function kos({ dosya = 'test.html' } = {}) {
  const b = await tarayici(), H = []; let n = 0; const e = JSON.stringify;
  try {
    const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780 }); await bugunKur(p, '2026-12-30');
    // vt: veritabanındaki gerçek hal, ekran: telefondaki (eski olabilen) hal
    const dene = (paket, dersler, ekranDers, ekranPaket, ag) => p.evaluate(async ([pk, vtD, ekD, ekP, ag]) => {
      _poll = () => {}; yazabilir = () => true; let yaz = [];
      const vt = { ozelPaketler: { p: { ogrenciId: 'a', toplamSaat: 3, aktif: true, ...pk } }, ozelSeanslar: {} };
      const ders = i => ({ id: i, ogrenciId: 'a', paketId: 'p', tarih: '2026-12-0' + i, saat: '10:00', sure: 1, dusuldu: true, dusumler: [{ paketId: 'p', saat: 1 }] });
      vtD.forEach(i => { vt.ozelSeanslar[i] = ders(i); });
      db = { collection: c => ({ add: async v => { yaz.push([c, v.olay]); return { id: 'n' }; }, doc: i => ({ get: async () => { if (ag && c === 'ozelSeanslar') throw new Error('Failed to fetch'); const x = (vt[c] || {})[i]; return { exists: !!x, data: () => ({ ...x }) }; }, update: async v => { yaz.push([c, v.yapilanSaat]); Object.assign(vt[c][i], v); } }) }), atomik: async ops => ops.map(o => { yaz.push([o.col, (o.update || o.add).yapilanSaat]); if (o.update) Object.assign(vt[o.col][o.id], o.update); return o.id || 'n'; }) };
      S.ogrenciler = [{ id: 'a', ad: 'Ayşe', soyad: 'Işık', durum: 'aktif' }]; S.ogrenciGecmisi = [];
      S.ozelPaketler = [{ id: 'p', ogrenciId: 'a', toplamSaat: 3, aktif: true, ...pk, ...ekP }]; S.ozelSeanslar = ekD.map(ders);
      await ozelPaketTutarlilikOnar(); return [vt.ozelPaketler.p.yapilanSaat, ozelPaketKalan(S.ozelPaketler[0]), S.ozelSeanslar.length, yaz.filter(x => x[0] === 'ozelPaketler').length];
    }, [paket, dersler, ekranDers, ekranPaket || {}, !!ag]);
    const bek = (ad, x, y) => { n++; if (e(x) !== e(y)) H.push(`  ✗ ${ad}: beklenen ${e(y)}, gelen ${e(x)}`); };
    // [veritabanında yapılan, ekranda kalan, ekrandaki ders sayısı, pakete yazma sayısı]
    bek('başka telefonda iptal edilen ders saati geri almaz', await dene({ yapilanSaat: 2, aktif: true }, [1, 2], [1, 2, 3]), [2, 1, 2, 0]);
    bek('tek dersli pakette de', await dene({ yapilanSaat: 0 }, [], [3]), [0, 3, 0, 0]);
    bek('eksik işlenmiş ders yine tamamlanır', await dene({ yapilanSaat: 2 }, [1, 2, 3], [1, 2, 3]), [3, 0, 3, 1]);
    bek('elle düzeltme payı (bazSaat) korunur', await dene({ yapilanSaat: 1, bazSaat: 1 }, [1], [1]), [2, 1, 1, 1]);
    bek('internet koparsa hiçbir şey yazılmaz', await dene({ yapilanSaat: 2 }, [1, 2], [1, 2, 3], {}, true), [2, 1, 3, 0]);
    await p.close();
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${n} denetim` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] }).then(r => { console.log(r.hatalar.join('\n') || 'tamam', r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
