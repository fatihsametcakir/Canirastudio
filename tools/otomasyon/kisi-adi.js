// Yönetici işlemlerinde kullanıcı adı değil açık ad (Fatih 29 Aralık 14:54): İşlem Kayıtları, bildirim, öğrenci geçmişi. 360px
const { tarayici, sayfaAc } = require('./ortak');
async function kos({ dosya = 'test.html', resim } = {}) {
  const b = await tarayici(), H = [], e = JSON.stringify; let n = 0; const es = (a, c, m) => { n++; if (e(a) !== e(c)) H.push(`  ✗ ${m}\n      beklenen ${e(c)}\n      gelen    ${e(a)}`); };
  try {
    for (const sahip of [true, false]) {
      const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780 });
      const r = await p.evaluate(async sahip => {
        _poll = () => {}; const z = Date.now(), bek = ms => new Promise(r => setTimeout(r, ms));
        AUTH.email = sahip ? 'fatihsametcakir@gmail.com' : 'gayesidary@gmail.com'; localStorage.removeItem('kisi_adlari');
        const ilk = kisiAdi('gayesidary@gmail.com');
        let liste = 0; fsTumBelgeler = async c => (liste++, c === 'yoneticiler' ? [{ id: 'u', email: 'GayeSidary@gmail.com', ad: 'Sidar Yıldız' }] : []);
        db.collection = () => ({ doc: () => ({ get: async () => ({ exists: true, data: () => ({ ad: 'Fatih Samet Çakır' }) }) }) });
        IK.izin = true; ikDepo.getir = async () => [{ id: '1', konu: 'ozel', kisi: 'gayesidary@gmail.com', zaman: z, deg: '[]', imlec: '1' }, { id: '2', konu: 'ozel', kisi: 'fatihsametcakir@gmail.com', zaman: z - 9, deg: '[]', imlec: '2' }];
        islemKayitAc(); ikKonuAc('ozel'); await bek(500); await kisiAdlariYukle(sahip, 'fatihsametcakir@gmail.com'); await bek(300); // ekran açıkken gelen ad da yerine geçer
        const sec = [...document.querySelectorAll('select')].find(s => (s.getAttribute('onchange') || '').includes('ikKisi'));
        S.ogrenciler = [{ id: 'a', ad: 'Ada', soyad: 'Kara', durum: 'aktif' }]; S.ogrenciGecmisi = [{ id: 'g', ogrenciId: 'a', olay: 'pasif', tarih: '2026-12-29', olusturma: z, kullanici: 'gayesidary@gmail.com' }, { id: 'h', ogrenciId: 'a', olay: 'aktif', tarih: '2026-12-29', olusturma: z - 5, kullanici: 'fatihsametcakir@gmail.com' }];
        openOgrenciGecmisi('a'); await bek(300);
        const gec = document.querySelector('.overlay.open').innerText.match(/(Sidar Yıldız|Fatih Samet Çakır|gayesidary|fatihsametcakir)/g);
        return { ilk, sec: [...sec.options].slice(1).map(o => o.textContent).sort(), gec, liste, bilinmeyen: kisiAdi('yeni@x.com'), bos: kisiAdi(''), ad: kisiAdi('Can Yiğit') };
      }, sahip);
      es(r, sahip ? { ilk: 'gayesidary', sec: ['Sidar Yıldız', 'Siz'], gec: ['Sidar Yıldız', 'Fatih Samet Çakır'], liste: 1, bilinmeyen: 'yeni', bos: '', ad: 'Can Yiğit' } : { ilk: 'gayesidary', sec: ['Fatih Samet Çakır', 'Siz'], gec: ['gayesidary', 'Fatih Samet Çakır'], liste: 0, bilinmeyen: 'yeni', bos: '', ad: 'Can Yiğit' }, sahip ? 'sahip' : 'diğer yönetici');
      if (resim) await p.screenshot({ path: `${resim}_${sahip}.png` });
      H.push(...p.hatalar.map(x => '  ✗ ' + x)); await p.context().close();
    }
  } finally { await b.close(); }
  return { hatalar: H, ozet: n + ' denetim' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html', resim: process.argv[3] }).then(r => { console.log(r.ozet + '\n' + r.hatalar.join('\n')); process.exit(r.hatalar.length ? 1 : 0); });
