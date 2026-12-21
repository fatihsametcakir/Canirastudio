// Dondurulmuş öğrencide 'Pasife Al' düğmeleri soluk (Fatih 22 Aralık): Öğrenciler satırı, Öğrenci Detayı, Kayıt İşlemleri.
// Dondurulmamış ya da zaten pasif öğrencide ('Aktife Al') düğme açık kalır; basınca pasife alma başlamaz, uyarı çıkar; çözünce düğme açılır.
const { tarayici, sayfaAc } = require('./ortak');
async function kos({ dosya = 'test.html' } = {}) {
  const b = await tarayici(); const hatalar = [];
  try {
    const p = await sayfaAc(b, dosya);
    const r = await p.evaluate(async () => {
      const bek = () => new Promise(r => setTimeout(r, 150));
      const K = (i, o, d) => ({ id: 'k' + i + o, ogrenciId: o, tip: 'paket', hak: 4, donduruldu: d });
      S.ogrenciler = [['o1', 'aktif'], ['o2', 'aktif'], ['o3', 'pasif'], ['o4', 'aktif'], ['o5', 'aktif']].map(([id, durum]) => ({ id, ad: 'Ad' + id, soyad: 'T', tel: '555' + id, durum, cinsiyet: 'k' }));
      const sinif = (id, gun, durum, kayitlar) => ({ id, ad: id, gun, saat: '20:00', durum, egitmenId: 'e1', kayitlar });
      S.egitmenler = [{ id: 'e1', ad: 'E', basEgitmen: true }];
      // o1 donuk; o2 normal; o3 pasif + donuk; o4 iki sınıfta, biri donuk; o5 yalnız KAPALI sınıfta donuk
      S.siniflar = [sinif('s1', 'Pazartesi', 'aktif', [K(1, 'o1', true), K(1, 'o2', false), K(1, 'o3', true), K(1, 'o4', false)]),
        sinif('s2', 'Salı', 'aktif', [K(2, 'o4', true), K(2, 'o5', false)]), sinif('s3', 'Salı', 'pasif', [K(3, 'o5', true)])];
      S.odemeler = []; S.ozelPaketler = []; S.ozelSeanslar = []; S.ogrenciGecmisi = [];
      const s = {}; const soluk = el => el ? el.classList.contains('dondur-kapali') : 'yok';
      goTo('ogrenciler'); OG_GRUPLU = false; OG_FILTER = 'hepsi'; renderOgrenciler(); await bek();
      document.querySelectorAll('button[onclick^="toggleOgrenciDurum("]').forEach(x => { const m = /'(o\d)'/.exec(x.getAttribute('onclick')); if (m && x.closest('.student-actions')) s['satir ' + m[1]] = soluk(x); });
      for (const o of ['o1', 'o2', 'o3', 'o4', 'o5']) { openOgDetay(o); await bek(); s['detay ' + o] = soluk(document.querySelector(`#m-og-detay button[onclick="ogDetayDurumDegistir('${o}')"]`)); closeModal('m-og-detay'); }
      for (const [si, k, o] of [['s1', 'k1o1', 'o1'], ['s1', 'k1o2', 'o2'], ['s1', 'k1o4', 'o4']]) { openKayitIslem(si, k); await bek(); s['islem ' + o] = soluk(document.getElementById('btn-pasife-al')); }
      const say = () => document.querySelectorAll('.overlay.open').length;
      openKayitIslem('s1', 'k1o1'); await bek(); const once = say(); let uyari = ''; const _st = window.showToast; window.showToast = m => { uyari = m; };
      document.getElementById('btn-pasife-al').click(); await bek(); window.showToast = _st;
      s.uyari = /pasife alınamaz/.test(uyari) && say() === once;
      S.siniflar[0].kayitlar[0].donduruldu = false; openKayitIslem('s1', 'k1o1'); await bek(); s['cozulunce o1'] = soluk(document.getElementById('btn-pasife-al'));
      return s;
    });
    const bekle = { 'detay o1': true, 'detay o2': false, 'detay o3': false, 'detay o4': true, 'detay o5': false, 'islem o1': true, 'islem o2': false, 'islem o4': true, uyari: true, 'cozulunce o1': false,
      'satir o1': true, 'satir o2': false, 'satir o3': false, 'satir o4': true, 'satir o5': false };
    for (const k in bekle) if (r[k] !== bekle[k]) hatalar.push(`  ✗ ${k}: beklenen ${bekle[k]}, gelen ${r[k]}`);
    if (p.hatalar.length) hatalar.push('  ✗ sayfa hatası: ' + p.hatalar[0]);
  } finally { await b.close(); }
  return { hatalar, ozet: 'liste, detay, kayıt işlemleri' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.hatalar.length ? r.hatalar.join('\n') : 'tamam'); process.exit(r.hatalar.length ? 1 : 0); });
