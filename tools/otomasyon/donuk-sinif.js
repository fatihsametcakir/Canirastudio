// Dondurma işareti sınıf bazında (Fatih 22 Aralık): gruplu listede kar tanesi yalnızca donuk sınıfta, Pasife Al iki sınıfta da soluk;
// düz listede bir sınıfı donuk bir sınıfı açık öğrencide 'i' düğmesi ve sınıfların durumunu yazan pencere. TR/EN/RU × koyu/açık taşma denetimi.
const { tarayici, sayfaAc } = require('./ortak');
async function kos({ dosya = 'test.html' } = {}) {
  const b = await tarayici(); const hatalar = [];
  const bekle = (ad, g, d) => { if (JSON.stringify(g) !== JSON.stringify(d)) hatalar.push(`  ✗ ${ad}: beklenen ${JSON.stringify(d)}, gelen ${JSON.stringify(g)}`); };
  try {
    const p = await sayfaAc(b, dosya);
    await p.evaluate(() => {
      const K = (i, o, d) => ({ id: 'k' + i + o, ogrenciId: o, tip: 'paket', hak: 4, donduruldu: d });
      // o1: Çarşamba donuk + Ladies açık; o2: tek sınıf donuk; o3: iki sınıf da donuk; o4: hiç donuk değil; o5: uzun ad, karma
      S.ogrenciler = [['o1', 'Sonnur Özdemir'], ['o2', 'Tek Donuk'], ['o3', 'Hepsi Donuk'], ['o4', 'Normal'], ['o5', 'Abdurrahman Muhammet Karaosmanoğlugiller']].map(([id, ad]) => ({ id, ad, soyad: '', tel: '5', durum: 'aktif', cinsiyet: 'k' }));
      S.egitmenler = [{ id: 'e1', ad: 'E', basEgitmen: true }];
      const si = (id, ad, gun, kayitlar) => ({ id, ad, gun, saat: '20:00', durum: 'aktif', egitmenId: 'e1', kayitlar });
      S.siniflar = [si('s1', 'Can & Ira Çarşamba 20.00', 'Çarşamba', [K(1, 'o1', true), K(1, 'o2', true), K(1, 'o3', true), K(1, 'o4', false), K(1, 'o5', true)]),
        si('s2', 'Ira Ladies Perşembe 19:00', 'Perşembe', [K(2, 'o1', false), K(2, 'o3', true), K(2, 'o4', false), K(2, 'o5', false)])];
      S.odemeler = []; S.ozelPaketler = []; S.ozelSeanslar = []; S.ogrenciGecmisi = [];
      window._ogGrupAcik = new Set(S.siniflar.map(s => s.ad)); goTo('ogrenciler');
      window.__oku = async (gruplu, filtre) => {
        OG_GRUPLU = gruplu; OG_FILTER = filtre; renderOgrenciler(); await new Promise(r => setTimeout(r, 200));
        const oku = kok => { const o = {}; kok.querySelectorAll('.student-item').forEach(r => { const id = /'(o\d)'/.exec(r.innerHTML)[1]; const a = r.querySelector('button[onclick^="toggleOgrenciDurum"]');
          o[id] = (r.querySelector('.student-name [title]') ? 'D' : '-') + (r.querySelector('.donuk-i') ? 'i' : '-') + (a.classList.contains('dondur-kapali') ? 'S' : '-'); }); return o; };
        return gruplu ? [...document.querySelectorAll('#ogrenci-list .og-grup-liste')].map(oku) : oku(document.getElementById('ogrenci-list'));
      };
    });
    // D = kar tanesi, i = bilgi düğmesi, S = Pasife Al soluk
    bekle('gruplu', await p.evaluate(() => __oku(true, 'aktif')), [{ o5: 'D-S', o3: 'D-S', o4: '---', o1: 'D-S', o2: 'D-S' }, { o5: '--S', o3: 'D-S', o4: '---', o1: '--S' }]);
    bekle('gruplu + Donuk süzgeci', await p.evaluate(() => __oku(true, 'dondu')), [{ o5: 'D-S', o3: 'D-S', o1: 'D-S', o2: 'D-S' }, { o3: 'D-S' }]);
    bekle('düz liste', await p.evaluate(() => __oku(false, 'aktif')), { o5: 'DiS', o3: 'D-S', o4: '---', o1: 'DiS', o2: 'D-S' });
    for (const [dil, acik] of [['tr', 0], ['tr', 1], ['en', 0], ['en', 1], ['ru', 0], ['ru', 1]]) {
      const ad = dil + (acik ? ' açık' : ' koyu');
      const r = await p.evaluate(async ([dil, acik]) => {
        LANG = dil; applyLang(); temaUygula(acik ? 'white' : 'varsayilan'); await __oku(false, 'aktif'); const sorun = [];
        document.querySelectorAll('.donuk-i').forEach(d => { const r = d.getBoundingClientRect(), it = d.closest('.student-item'), a = it.querySelector('.student-actions').getBoundingClientRect(), h = it.querySelector('.og-hap').getBoundingClientRect(), kar = it.querySelector('.student-name>[title]').getBoundingClientRect();
          if (Math.round(r.width) !== 22 || Math.round(r.height) !== 22) sorun.push('düğme boyu ' + r.width + 'x' + r.height);
          if (r.right > a.left || h.right > kar.left + 1 || kar.right > r.left + 1) sorun.push('binme');
          d.scrollIntoView({ block: 'center' }); const q = d.getBoundingClientRect(); if (document.elementFromPoint(q.left + 11, q.top + 11) !== d) sorun.push('dokunma başka öğeye gidiyor'); });
        const yuk = [...new Set([...document.querySelectorAll('#ogrenci-list .student-item')].map(x => Math.round(x.offsetHeight)))]; if (Math.max(...yuk) - Math.min(...yuk) > 1) sorun.push('satır yüksekliği farklı ' + yuk);
        document.querySelector('.donuk-i[onclick*="o1"]').click(); await new Promise(r => setTimeout(r, 400));
        const m = document.getElementById('m-donuk-bilgi'); if (!m.classList.contains('open')) sorun.push('pencere açılmadı');
        if (document.getElementById('m-og-detay').classList.contains('open')) sorun.push('öğrenci detayı da açıldı');
        const sh = m.querySelector('.sheet').getBoundingClientRect();
        m.querySelectorAll('.db-satir,.db-ad,.db-hak,.badge,.db-not,.sheet-title').forEach(e => { const q = e.getBoundingClientRect(); if (q.right > sh.right || e.scrollWidth > e.clientWidth + 1) sorun.push('taşma ' + e.className); });
        const satir = [...m.querySelectorAll('.db-satir')].map(x => x.querySelector('.db-ad').textContent + ' = ' + x.querySelector('.badge').textContent.trim());
        const not = m.querySelector('.db-not').textContent; closeModal('m-donuk-bilgi'); return { sorun, satir, not };
      }, [dil, acik]);
      if (r.sorun.length) hatalar.push('  ✗ ' + ad + ': ' + [...new Set(r.sorun)].join(', '));
      const et = { tr: ['Donduruldu', 'Aktif'], en: ['Frozen', 'Active'], ru: ['Заморожен', 'Активен'] }[dil];
      if (r.satir.length !== 2 || !r.satir[0].includes(et[0]) || !/20\.00/.test(r.satir[0]) || !r.satir[1].includes(et[1]) || !/Ladies/.test(r.satir[1])) hatalar.push('  ✗ ' + ad + ' pencere: ' + r.satir.join(' | '));
      if (dil !== 'tr' && /[ğşı]/.test(r.not)) hatalar.push('  ✗ ' + ad + ' çevrilmemiş not');
    }
    if (p.hatalar.length) hatalar.push('  ✗ sayfa hatası: ' + p.hatalar[0]);
  } finally { await b.close(); }
  return { hatalar, ozet: 'gruplu, düz liste, pencere' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.hatalar.length ? r.hatalar.join('\n') : 'tamam'); process.exit(r.hatalar.length ? 1 : 0); });
