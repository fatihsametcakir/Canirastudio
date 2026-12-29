// Süren özel ders paketi olan öğrenci aktif olur (Fatih 29 Aralık 15:53). Beklenenler elle yazıldı. 360px, TR/EN/RU
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
async function kos({ dosya = 'test.html', resim } = {}) {
  const b = await tarayici(), H = [], e = JSON.stringify; let n = 0; const ok = (k, m) => { n++; if (!k) H.push('  ✗ ' + m); }, es = (a, c, m) => ok(e(a) === e(c), `${m}\n      beklenen ${e(c)}\n      gelen    ${e(a)}`);
  try {
    for (const [dil, tema] of [['tr', 'varsayilan'], ['en', 'white'], ['ru', 'varsayilan']]) {
      const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780 }); await bugunKur(p, '2026-12-29');
      await p.evaluate(([d, t]) => {
        _poll = () => {}; LANG = d; applyLang(); temaUygula(t); window.alert = m => { throw Error(m); };
        const og = (id, ad, x) => ({ id, ad, soyad: 'Kara', durum: 'pasif', cinsiyet: 'e', tel: '5551112233', pasifTarih: +new Date('2026-11-20'), ...x });
        const pk = (id, o, top, yap) => ({ id, ogrenciId: o, toplamSaat: top, yapilanSaat: yap, tutar: 5000, tarih: '2026-10-01', egitmenIds: ['e'], olusturma: 1, aktif: yap < top, odemeler: [{ id: id + 'x', tarih: '2026-10-01', tutar: 5000, yontem: 'nakit' }] });
        // a pasif, sınıfsız · g pasif, açık sınıfta · z aktif, 3,5+2 saati var, sınıfsız · q aktif, 1 saat, sınıfta ödenmiş dersi var · w pasif, paketi bitmiş · m pasif, yıldızlı · k pasif, yalnız kapalı sınıfta
        S.ogrenciler = [og('a', 'Ata', { sadeceOzelDers: true }), og('g', 'Gül'), og('z', 'Zeki', { durum: 'aktif' }), og('q', 'Koray', { durum: 'aktif' }), og('w', 'Volkan'), og('m', 'Mert', { yildizli: true }), og('k', 'Kaan')];
        S.egitmenler = [{ id: 'e', ad: 'Can', basEgitmen: true }];
        const si = (id, ad, durum, L) => ({ id, ad, gun: 'Salı', saat: '21:00', durum, egitmenId: 'e', donemBaslangic: '2026-12-22', acilisTarihi: '2026-12-22', kayitlar: L.map(o => ({ id: 'k' + o, ogrenciId: o, tip: 'paket' })) });
        S.siniflar = [si('s', 'Can 21.00', 'aktif', ['g', 'q']), si('s2', 'Eski 19.00', 'pasif', ['k'])];
        S.tatiller = []; S.yoklamalar = []; S.ogrenciGecmisi = []; S.ozelSeanslar = [];
        S.odemeler = [{ id: 'o1', ogrenciId: 'q', sinifId: 's', tarih: '2026-12-22', tutar: 2000, yontem: 'Nakit', aylar: [], olusturma: 1 }];
        S.ozelPaketler = [pk('p1', 'z', 5, 1.5), pk('p2', 'z', 2, 0), pk('p3', 'z', 5, 5), pk('p4', 'q', 5, 4), pk('p5', 'w', 5, 5), pk('p6', 'g', 5, 1)];
        window.Y = []; window.HATA = ''; db.atomik = async o => { if (HATA) throw Error(HATA); Y.push(...o.map(x => x.update ? [x.col, x.id, x.update] : [x.col, x.add.olay, x.add.ozet || ''])); return o.map((x, i) => 'n' + Y.length + i); };
        const c0 = db.collection; db.collection = c => ({ add: async v => ({ id: 'y' + Math.random() }), doc: id => ({ update: async v => {}, get: async () => ({ exists: false }) }) });
        window.PAKET = async o => { Y.length = 0; openOzelPaketModal(o); await new Promise(r => setTimeout(r, 250)); for (const [i, v] of [['op-toplam', '5'], ['op-tutar', '5000'], ['op-odenen', '5000'], ['op-tarih', '2026-12-29']]) document.getElementById(i).value = v; document.querySelector('.op-egitmen-cb').checked = true; await saveOzelPaket(); await new Promise(r => setTimeout(r, 900)); return [Y.slice(), S.ogrenciler.find(x => x.id === o).durum]; };
      }, [dil, tema]);
      const onay = () => p.evaluate(() => { const c = document.getElementById('confirm-title'), o = c.closest('.overlay'); if (!o.classList.contains('open')) return null; const s = c.closest('.confirm-sheet') || c.parentElement, q = s.getBoundingClientRect(); return { b: c.textContent, m: document.getElementById('confirm-desc').textContent, sig: q.left >= 0 && q.right <= innerWidth && s.scrollWidth <= s.clientWidth + 1 }; });
      const AKT = (id, oz) => [['ogrenciler', id, { durum: 'aktif' }], ['ogrenciGecmisi', 'aktif', oz]];
      // Sınıfı olmayan (ya da yalnız kapalı sınıfta olan) pasif: kendiliğinden aktif, sormadan
      let r = await p.evaluate(() => PAKET('a')); es(r.slice(0, 2), [AKT('a', 'Yeni özel ders paketi, otomatik'), 'aktif'], dil + ' Ata'); es(await onay(), null, dil + ' Ata sorulmaz');
      r = await p.evaluate(() => PAKET('k')); es(r[1], 'aktif', dil + ' kapalı sınıftaki');
      // Aktife alma yazılamazsa: paketin kaydedildiği söylenir (ikinci kez girilmesin), öğrenci pasif kalır
      r = await p.evaluate(async () => { const a0 = window.alert; let m = ''; window.alert = x => { m = x; }; HATA = 'kopuk'; const w = await PAKET('w'); HATA = ''; window.alert = a0; return [w[1], m]; }); ok(r[0] === 'pasif' && /Paket kaydedildi|package was saved|Пакет сохранён/.test(r[1]), dil + ' yazılamadı ' + e(r));
      // Zaten aktif ve yıldızlı: dokunulmaz
      r = await p.evaluate(() => PAKET('z')); es(r[0], [], dil + ' zaten aktif'); r = await p.evaluate(() => PAKET('m')); es(r.slice(0, 2), [[], 'pasif'], dil + ' yıldızlı');
      // Açık sınıfı olan: sorar; onaylanmadan değişmez
      r = await p.evaluate(() => PAKET('g')); es(r.slice(0, 2), [[], 'pasif'], dil + ' sınıflı: önce sorar'); let o = await onay();
      ok(o && o.sig && o.m.includes('Can 21.00') && o.b === { tr: 'Aktife Alınsın mı?', en: 'Activate the Student?', ru: 'Активировать ученика?' }[dil], dil + ' soru ' + e(o)); if (resim) { await p.waitForTimeout(400); await p.screenshot({ path: `${resim}_${dil}_soru.png` }); }
      await p.evaluate(() => document.getElementById('confirm-ok').click()); await p.waitForTimeout(500); es(await p.evaluate(() => [Y.slice(0, 2), S.ogrenciler.find(x => x.id === 'g').durum]), [AKT('g', 'Yeni özel ders paketi'), 'aktif'], dil + ' sınıflı: onaylandı');
      await p.evaluate(() => { document.querySelectorAll('.overlay.open').forEach(x => closeModal(x.id)); S.ogrenciler.find(x => x.id === 'g').durum = 'pasif'; });
      // Pasife alma uyarısı: 3,5 + 2 = 5,5 saat
      await p.evaluate(() => toggleOgrenciDurum('z')); await p.waitForTimeout(500); o = await onay(); ok(o && o.sig && /5[.,]5 (saat|h)|: 5[.,]5 ч/.test(o.m), dil + ' pasif uyarı ' + e(o)); ok(dil === 'tr' || !/[ğşıİ]|saat/.test(o.m), dil + ' Türkçe kalan'); if (resim) await p.screenshot({ path: `${resim}_${dil}_pasif.png` });
      await p.evaluate(() => closeModal(document.querySelector('.overlay.open').id)); await p.evaluate(() => toggleOgrenciDurum('q')); await p.waitForTimeout(600);
      o = await p.evaluate(() => { const x = document.querySelector('#m-pasif-iade.open .pasif-ozel-not'); return x && [x.textContent, x.scrollWidth <= x.clientWidth + 1]; }); ok(o && o[1] && /1 (saat|h)|: 1 ч/.test(o[0]), dil + ' iade penceresi ' + e(o)); if (resim) await p.screenshot({ path: `${resim}_${dil}_iade.png` });
      await p.evaluate(() => { closeModal('m-pasif-iade'); S.ozelPaketler = S.ozelPaketler.filter(x => x.id !== 'p4'); toggleOgrenciDurum('q'); }); await p.waitForTimeout(400); es(await p.evaluate(() => document.querySelectorAll('.pasif-ozel-not').length), 0, dil + ' paketi yoksa not yok'); await p.evaluate(() => closeModal('m-pasif-iade'));
      // Veri Kontrolü: yalnız pasif + saati kalan
      es(await p.evaluate(() => veriKontrolHesapla().ozelPasif.map(x => [x.ad, x.sinif, x.not])), [['Gül Kara', 'Can 21.00', { tr: '4 saat kaldı', en: '4 h left', ru: 'осталось 4 ч' }[dil]]], dil + ' Veri Kontrolü');
      H.push(...p.hatalar.map(x => `  ✗ ${dil} ${x}`)); await p.context().close();
    }
  } finally { await b.close(); }
  return { hatalar: H, ozet: n + ' denetim' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html', resim: process.argv[3] }).then(r => { console.log(r.ozet + '\n' + r.hatalar.join('\n')); process.exit(r.hatalar.length ? 1 : 0); });
