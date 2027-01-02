// Özel ders saat hareketleri (Fatih 27 Aralık 23:56): son bakiye = ekrandaki kalan saat. Beklenen satırlar elle yazıldı. 360px, TR/EN/RU
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
async function kos({ dosya = 'test.html', resim } = {}) {
  const b = await tarayici(), H = [], e = JSON.stringify; let n = 0; const ok = (k, m) => { n++; if (!k) H.push('  ✗ ' + m); };
  try {
    for (const [dil, tema] of [['tr', 'varsayilan'], ['tr', 'white'], ['en', 'white'], ['ru', 'varsayilan']]) {
      const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780 }); await bugunKur(p, '2026-12-27');
      if (!await p.evaluate(() => typeof ozelHareketleri === 'function')) return { hatalar: ['  ✗ ozelHareketleri yok'], ozet: '' };
      await p.evaluate(([d, t]) => {
        _poll = () => {}; LANG = d; applyLang(); temaUygula(t);
        const og = (id, ad) => ({ id, ad, soyad: 'Karahasanoğlu', durum: 'aktif', tel: '5551112233' }), pk = (id, o, top, yap, x) => ({ id, ogrenciId: o, toplamSaat: top, yapilanSaat: yap, tutar: 10000, tarih: '2026-11-02', egitmenIds: ['e'], olusturma: 1, aktif: yap < top, odemeler: [{ id: 'x' + id, tarih: '2026-11-02', tutar: 10000, yontem: 'nakit' }], ...x });
        const se = (id, o, pid, tarih, saat, sure, dus, x) => ({ id, ogrenciId: o, paketId: pid, egitmenId: 'e', tarih, saat, sure, studyo: 1, dusuldu: !!dus, ...(dus ? { dusumler: dus.map(([paketId, s]) => ({ paketId, saat: s })) } : {}), ...x });
        S.ogrenciler = [og('a', 'Ayşegül Nur'), og('b', 'Burak'), og('c', 'Ceren'), og('d', 'Deniz')]; S.egitmenler = [{ id: 'e', ad: 'Can Yiğit', basEgitmen: true }, { id: 'f', ad: 'Yasemin' }]; S.siniflar = [{ id: 's', ad: 'Can & Ira Salı 21.00', gun: 'Salı', saat: '21:00', durum: 'aktif', egitmenId: 'e', donemBaslangic: '2026-12-01', acilisTarihi: '2026-12-01', kayitlar: [{ id: 'ka', ogrenciId: 'a', tip: 'paket' }] }]; S.odemeler = []; S.tatiller = []; S.yoklamalar = [];
        S.ozelPaketler = [
          pk('p1', 'a', 5, 5, { odemeler: [{ id: '1', tarih: '2026-11-02', tutar: 4000 }, { id: '2', tarih: '2026-11-20', tutar: 6000 }] }), pk('p2', 'a', 12, 1, { tarih: '2026-12-10', egitmenIds: ['e', 'f'], odemeler: [{ id: '3', tarih: '2026-12-10', tutar: 10000 }], saatGecmis: [{ tur: 'toplam', n: 2, tarih: '2026-12-12', olusturma: 5, kullanici: 'x@y.z' }] }),
          pk('p3', 'b', 10, 4), pk('p4', 'c', 2, 2)];
        S.ozelSeanslar = [se('1', 'a', 'p1', '2026-11-05', '19:00', 2, [['p1', 2]]), se('2', 'a', 'p1', '2026-11-12', '19:00', 1.5, [['p1', 1.5]]), se('3', 'a', 'p1', '2026-12-14', '20:00', 2.5, [['p1', 1.5], ['p2', 1]]), se('4', 'a', 'p2', '2026-12-30', '20:00', 1.5),
          { ...se('5', 'b', 'p3', '2026-11-09', null, 1), dusuldu: true }, { ...se('6', 'c', 'p4', '2026-11-09', '18:00', 1.5), dusuldu: true }, { ...se('7', 'c', 'p4', '2026-11-16', '18:00', 1), dusuldu: true }, se('8', 'c', null, '2026-12-01', '18:00', 1)];
        S.ogrenciGecmisi = [{ id: 'g1', ogrenciId: 'a', olay: 'ozel_ders_iptal', tarih: '2026-12-21', olusturma: 9, iptal: { tur: 'ozel_ders', paketId: 'p2', paketler: ['p2'], neden: 'Eğitmen gelmedi', veri: se('9', 'a', 'p2', '2026-12-18', '20:00', 1, [['p2', 1]]) } },
          { id: 'g2', ogrenciId: 'd', olay: 'ozel_paket_iptal', tarih: '2026-12-05', olusturma: 9, iptal: { tur: 'ozel_paket', paketId: 'px', neden: 'Yanlış öğrenci', veri: pk('px', 'd', 10, 0, { tarih: '2026-12-04' }) } }];
      }, [dil, tema]);
      const dok = (o, pid) => p.evaluate(([o, pid]) => { const z = ozelHareketleri(o, pid); return { L: z.satirlar.map(r => [r.t.slice(5), r.tur, r.n, r.b]), b: z.bakiye, kalan: z.kalan, pl: z.planli }; }, [o, pid]);
      const bak = (r, L, kalan, ad) => { ok(e(r.L) === e(L), `${dil} ${ad}\n      beklenen ${e(L)}\n      gelen    ${e(r.L)}`); ok(r.b === kalan && r.kalan === kalan, `${dil} ${ad} bakiye ${r.b} kalan ${r.kalan} ≠ ${kalan}`); };
      // İki paket, taksit, iki pakete bölünen ders, sonradan 2 saat ekleme, onayla iptal edilen ders
      const tum = await dok('a'); bak(tum, [['11-02', 'paket', 5, 5], ['11-05', 'ders', -2, 3], ['11-12', 'ders', -1.5, 1.5], ['11-20', 'taksit', 0, 1.5], ['12-10', 'paket', 10, 11.5], ['12-12', 'ekle', 2, 13.5], ['12-14', 'ders', -2.5, 11], ['12-18', 'ders', -1, 10], ['12-21', 'geri', 1, 11]], 11, 'tüm paketler'); ok(tum.pl === 1.5, 'planlı ' + tum.pl);
      bak(await dok('a', 'p1'), [['11-02', 'paket', 5, 5], ['11-05', 'ders', -2, 3], ['11-12', 'ders', -1.5, 1.5], ['11-20', 'taksit', 0, 1.5], ['12-14', 'ders', -1.5, 0]], 0, 'biten paket');
      bak(await dok('a', 'p2'), [['12-10', 'paket', 10, 10], ['12-12', 'ekle', 2, 12], ['12-14', 'ders', -1, 11], ['12-18', 'ders', -1, 10], ['12-21', 'geri', 1, 11]], 11, 'ikinci paket');
      bak(await dok('b'), [['11-02', 'paket', 10, 10], ['11-02', 'elleEski', -3, 7], ['11-09', 'ders', -1, 6]], 6, 'eskiden elle düşülmüş 3 saat');
      bak(await dok('c'), [['11-02', 'paket', 2, 2], ['11-09', 'ders', -1.5, 0.5], ['11-16', 'ders', -0.5, 0], ['12-01', 'ders', 0, 0]], 0, 'eski kayıt paket sonunda kırpılır, paketsiz ders 0');
      bak(await dok('d'), [['12-04', 'paket', 10, 10], ['12-05', 'paketIptal', -10, 0]], 0, 'iptal edilen paket');
      // Ekran
      const tara = s => p.evaluate(s => { const k = document.querySelector(s); return { L: [...k.querySelectorAll('.dhk-satir')].map(x => x.innerText.replace(/\s+/g, ' ')), son: (k.querySelector('.dhk-son') || {}).textContent, m: k.innerText, sec: [...k.querySelectorAll('.dhk-sec option')].length,
        kes: [...k.querySelectorAll('.dhk-n,.dhk-b,.dhk-hap,.dhk-son,.dhk-bitis,.dhk-ad,.dhk-sinif')].filter(x => { const r = x.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < 0 || x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== 'inline'); }).map(x => x.textContent) }; }, s);
      const trVar = m => dil !== 'tr' && /Paket|Ders\b|Saat|Bakiye|Taksit|İptal|Düş|Kalan|Hareket|kayıtlı/.test(m);
      await p.evaluate(() => { openOgDetay('a', 'hareket'); dersHareketSinif('__ozel'); }); await p.waitForTimeout(900); let r = await tara('#m-og-detay-content');
      ok(r.L.length === 9 && r.sec === 2 && !r.kes.length, `${dil} öğrenci detayı ${r.L.length} seçici ${r.sec} kesik ${e(r.kes)}`); ok(r.son === { tr: '11 Saat', en: '11 Hours', ru: '11 ч' }[dil], dil + ' ' + r.son);
      if (dil === 'tr') { ok(/^21 Ders İptali · Saat Geri Döndü .*Eğitmen gelmedi \+1 Bakiye 11$/.test(r.L[0]), r.L[0]); ok(/İptal Edildi.*−1 Bakiye 10$/.test(r.L[1]), r.L[1]); ok(/Özel Ders · 20:00 .*−2,5 Bakiye 11$/.test(r.L[2]), r.L[2]); ok(/Pakete Saat Eklendi x \+2 Bakiye 13,5/.test(r.L[3]), r.L[3]); ok(/Paket Alındı · 10\.000 ₺ .*Ödenen 4\.000 ₺ \+5 Bakiye 5$/.test(r.L[8]), r.L[8]); }
      ok(!trVar(r.L.slice(2).join(' ')), dil + ' Türkçe kalan ' + r.m.slice(0, 500)); if (resim) await p.screenshot({ path: `${resim}_${dil}_${tema}_detay.png` });
      await p.evaluate(() => { openOgDetay('b', 'hareket'); }); await p.waitForTimeout(400); r = await tara('#m-og-detay-content'); ok(r.L.length === 3 && r.sec === 0, dil + ' yalnız özel ders alan ' + r.L.length + '/' + r.sec);
      // Özel Dersler → paket → Hareketler düğmesi
      await p.evaluate(() => { closeModal('m-og-detay'); goTo('ozel'); ozelSekme('ogrenciler'); OZEL_OG_ACIK.add('a'); OG_PAKET_ACIK.add('p2'); OG_PAKET_ACIK.add('p1'); renderOzel(); }); await p.waitForTimeout(1800);
      const dg = await p.evaluate(() => [...document.querySelectorAll('#ozel-list .pk-btn')].map(x => { const r = x.getBoundingClientRect(); return { m: x.innerText.trim(), w: Math.round(r.width), h: Math.round(r.height), t: x.scrollWidth > x.clientWidth + 1, o: x.getAttribute('onclick') }; }));
      ok(dg.length === 12 && dg.every(x => !x.t && x.w === dg[0].w && x.h === dg[0].h), dil + ' paket düğmeleri ' + e(dg.map(x => [x.m, x.w, x.h, x.t]))); if (resim) await p.screenshot({ path: `${resim}_${dil}_${tema}_kart.png` });
      const du = await p.$('#ozel-list .pk-btn[onclick*="openOzelHareket(\'p2\')"]'); await du.scrollIntoViewIfNeeded(); await du.click(); await p.waitForTimeout(900); r = await tara('#m-ozel-hareket-content');
      ok(r.L.length === 5 && !r.kes.length && !trVar(r.L.slice(1).join(' ')), `${dil} paket penceresi ${r.L.length} ${e(r.kes)}`); if (resim) await p.screenshot({ path: `${resim}_${dil}_${tema}_paket.png` });
      // Öğrenci portalı (Fatih 28 Aralık 00:34 'Görebilir'): önizleme + gerçek giriş (veri yalnız sunucudan); neden ve kişi görünmez
      await p.evaluate(() => { document.querySelectorAll('.overlay.open').forEach(o => o.classList.remove('open')); PORTAL_OG_ID = 'a'; portalAc(); portalTab('odemeler'); portalOdeSec('hareket'); dersHareketSinif('__ozel'); }); await p.waitForTimeout(1200); r = await tara('#portal-icerik');
      ok(r.L.length === 9 && r.sec === 2 && !r.kes.length && r.son === { tr: '11 Saat', en: '11 Hours', ru: '11 ч' }[dil], `${dil} portal ${r.L.length} ${r.sec} ${r.son} ${e(r.kes)}`); ok(!/gelmedi|x@y/.test(r.m), dil + ' portalda iç bilgi'); ok(!trVar(r.L.join(' ')), dil + ' portal Türkçe kalan ' + r.m.slice(0, 400));
      if (resim) await p.screenshot({ path: `${resim}_${dil}_${tema}_portal.png` });
      const sv = await p.evaluate(async () => {
        const once = document.querySelector('#portal-icerik').innerHTML, yed = [S.ozelPaketler, S.ozelSeanslar, S.ogrenciGecmisi, S.siniflar, portalApi], bek = () => new Promise(r => setTimeout(r, 300));
        const v = JSON.parse(JSON.stringify({ paketler: yed[0], seanslar: yed[1], iptaller: yed[2].filter(g => g.iptal) })); ['paketler', 'seanslar', 'iptaller'].forEach(k => v[k] = v[k].filter(x => x.ogrenciId === 'a')); v.seanslar.forEach(x => x.studyoAd = 'Moda');
        portalApi = async () => ({ ogrenciler: S.ogrenciler, siniflar: [], odemeler: [], yoklamalar: [], ozelPaketler: [], ozelSeanslar: [], ogrenciGecmisi: [], tatiller: [], egitmenler: S.egitmenler, ozel: v });
        PORTAL_TOKEN = 'x'; await portalVeriYukle(); renderPortalIcerik(); await bek(); const k = document.querySelector('#portal-icerik'), a = [k.querySelectorAll('.dhk-satir').length, k.querySelector('.dhk-son').textContent, k.querySelectorAll('.dhk-sec').length, /Moda/.test(k.innerText), S.ozelPaketler.length];
        S._portalOzel = null; S._portalHareket = null; renderPortalIcerik(); await bek(); a.push(k.querySelectorAll('.dhk-satir').length); // sunucu göndermezse bölüm çıkmaz
        PORTAL_TOKEN = null; PORTAL_OG_ID = null; portalApi = yed[4]; [S.ozelPaketler, S.ozelSeanslar, S.ogrenciGecmisi, S.siniflar] = yed; document.getElementById('portal-screen').style.display = 'none'; return a;
      });
      ok(e(sv) === e([9, { tr: '11 Saat', en: '11 Hours', ru: '11 ч' }[dil], 0, true, 0, 0]), dil + ' gerçek giriş ' + e(sv));
      if (dil === 'tr' && tema === 'white') {
        // Gerçek akışlar: +1,5 saat ekle, elle düzeltme, ders düş, onayla iptal (sahte veritabanı)
        const g = await p.evaluate(async () => {
          closeModal('m-ozel-hareket'); const D = c => S[c]; let no = 0; window.alert = () => {}; confirm_ = (a, b, c) => c();
          db.collection = c => ({ add: async v => { const id = 'n' + (++no); D(c).push({ ...v, id }); return { id }; }, doc: id => ({ get: async () => { const x = D(c).find(y => y.id === id); return { exists: !!x, id, data: () => JSON.parse(JSON.stringify(x)) }; }, update: async v => Object.assign(D(c).find(y => y.id === id), JSON.parse(JSON.stringify(v))) }) });
          db.atomik = async ops => ops.map(o => { if (o.sil) { S[o.col] = S[o.col].filter(x => x.id !== o.id); return o.id; } if (o.update) { Object.assign(S[o.col].find(x => x.id === o.id), o.update); return o.id; } const id = o.id || 'n' + (++no); if (o.col === 'ozelSeanslar') D(o.col).push({ ...JSON.parse(JSON.stringify(o.add)), id }); return id; });
          const s = () => { const z = ozelHareketleri('b'); return z.satirlar.map(r => [r.t.slice(5), r.tur, r.n, r.b]).slice(3).concat([[z.bakiye, z.kalan]]); }, O = [];
          openOzelSaatModal('p3'); OS_VAL = 1.5; await osUygula(); O.push(s());
          openOzelPaketModal('b', 'p3'); document.getElementById('op-yapilan').value = '5'; opKaydetKontrol(); await saveOzelPaket(); await new Promise(r => setTimeout(r, 600)); O.push(s());
          openOzelSaatModal('p3'); document.getElementById('os-tarih').value = '2026-12-26'; OS_VAL = -2; await osUygula(); O.push(s());
          const y = S.ozelSeanslar.find(x => x.ogrenciId === 'b' && x.tarih === '2026-12-26'); await ONAY_ISLEM.ozel_ders_iptal({ id: y.id, neden: 'Deneme' }, {}); O.push(s()); return O;
        });
        ok(e(g[0]) === e([['12-27', 'ekle', 1.5, 7.5], [7.5, 7.5]]), 'saat ekle ' + e(g[0])); ok(e(g[1]) === e([['12-27', 'ekle', 1.5, 7.5], ['12-27', 'duzelt', -1, 6.5], [6.5, 6.5]]), 'elle düzeltme ' + e(g[1]));
        ok(e(g[2]) === e([['12-26', 'ders', -2, 4], ['12-27', 'ekle', 1.5, 5.5], ['12-27', 'duzelt', -1, 4.5], [4.5, 4.5]]), 'ders düş ' + e(g[2])); ok(e(g[3]) === e([['12-26', 'ders', -2, 4], ['12-27', 'ekle', 1.5, 5.5], ['12-27', 'duzelt', -1, 4.5], ['12-27', 'geri', 2, 6.5], [6.5, 6.5]]), 'iptal ' + e(g[3]));
        // Rastgele 3.000 öğrenci: son bakiye her zaman ekrandaki kalan saat, hiçbir kayıt değişmez
        const k = await p.evaluate(() => { let t = 7, k = []; const rn = m => (t = (t * 1103515245 + 12345) % 2147483648) % m; S.ogrenciGecmisi = [];
          for (let i = 0; i < 3000; i++) { S.ozelPaketler = []; S.ozelSeanslar = []; for (let j = 0; j <= rn(3); j++) { const top = 2 + rn(20) / 2; S.ozelPaketler.push({ id: 'r' + j, ogrenciId: 'a', toplamSaat: top, yapilanSaat: rn(top * 2 + 1) / 2, tarih: '2026-1' + rn(3) + '-05', tutar: 100, egitmenIds: [], ...(rn(3) ? {} : { saatGecmis: [{ tur: ['toplam', 'yapilan'][rn(2)], n: rn(5) / 2 - 1, tarih: '2026-12-1' + rn(9) }] }) }); }
            for (let j = 0; j < rn(8); j++) { const x = 'r' + rn(S.ozelPaketler.length), d = rn(4); S.ozelSeanslar.push({ id: 'q' + j, ogrenciId: 'a', paketId: x, tarih: '2026-1' + rn(3) + '-1' + rn(9), saat: rn(2) ? '1' + rn(9) + ':00' : null, sure: 1 + rn(3) / 2, dusuldu: d > 0, ...(d > 1 ? { dusumler: [{ paketId: x, saat: 0.5 }, { paketId: 'r0', saat: 0.5 }] } : {}) }); }
            const once = JSON.stringify([S.ozelPaketler, S.ozelSeanslar]); for (const pid of [undefined, 'r0']) { const z = ozelHareketleri('a', pid); if (z.bakiye !== z.kalan) k.push([i, pid, z.bakiye, z.kalan]); } if (once !== JSON.stringify([S.ozelPaketler, S.ozelSeanslar])) k.push([i, 'kayıt değişti']); }
          return k; });
        ok(!k.length, 'rastgele tutmayan ' + k.length + ' ' + e(k.slice(0, 3)));
      }
      H.push(...p.hatalar.map(x => `  ✗ ${dil} ${x}`)); await p.context().close();
    }
  } finally { await b.close(); }
  return { hatalar: H, ozet: n + ' denetim' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html', resim: process.argv[3] }).then(r => { console.log(r.ozet + '\n' + r.hatalar.join('\n')); process.exit(r.hatalar.length ? 1 : 0); });
