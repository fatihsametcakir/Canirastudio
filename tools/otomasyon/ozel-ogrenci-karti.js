// Özel Ders Öğrencileri kartı, öğrenci detayının kapsamı, otomatik işaret (Fatih 29 Aralık 14:39). Beklenenler elle yazıldı. 360px, TR/EN/RU
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
async function kos({ dosya = 'test.html', resim } = {}) {
  const b = await tarayici(), H = [], e = JSON.stringify; let n = 0; const ok = (k, m) => { n++; if (!k) H.push('  ✗ ' + m); }, es = (a, c, m) => ok(e(a) === e(c), `${m}\n      beklenen ${e(c)}\n      gelen    ${e(a)}`);
  try {
    for (const [dil, tema] of [['tr', 'varsayilan'], ['tr', 'white'], ['en', 'white'], ['ru', 'varsayilan']]) {
      const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780 }); await bugunKur(p, '2026-12-29');
      if (!await p.evaluate(() => typeof ogDetayHepsi === 'function')) { await p.context().close(); return { hatalar: [], ozet: 'özellik bu sayfada yok (testte)' }; }
      await p.evaluate(([d, t]) => {
        _poll = () => {}; LANG = d; applyLang(); temaUygula(t);
        const og = (id, ad, x) => ({ id, ad, soyad: 'Kara', durum: 'aktif', cinsiyet: 'k', tel: '5551112233', ...x });
        const pk = (id, o, top, yap, od, x) => ({ id, ogrenciId: o, toplamSaat: top, yapilanSaat: yap, tutar: 10000, tarih: od[0][0], egitmenIds: ['e'], olusturma: 1, aktif: yap < top, odemeler: od.map(([tarih, tutar], i) => ({ id: id + i, tarih, tutar, yontem: 'nakit' })), ...x });
        const si = (id, ad, durum, L) => ({ id, ad, gun: 'Salı', saat: '21:00', durum, egitmenId: 'f', donemBaslangic: '2026-12-01', acilisTarihi: '2026-12-01', kayitlar: L.map(o => ({ id: 'k' + id + o, ogrenciId: o, tip: 'paket' })) });
        // a yalnız özel, süren paket · b yalnız özel, paketi bitmiş · c grup + süren paket · d grup + bitmiş paket · g yalnız grup · h pasif + süren paket · i işaretli, paketi yok · j eski grup ödemesi olan özel · k asistan · y hiçbiri
        S.ogrenciler = [og('a', 'Ada'), og('b', 'Burcu'), og('c', 'Ceren Nur', { soyad: 'Karahasanoğlu Yıldırım' }), og('d', 'Deniz'), og('g', 'Gül'), og('h', 'Hale', { durum: 'pasif' }), og('i', 'Irmak', { sadeceOzelDers: true }), og('j', 'Jale'), og('k', 'Kaya', { asistan: true }), og('y', 'Yeliz')];
        S.egitmenler = [{ id: 'e', ad: 'Can Yiğit', basEgitmen: true }, { id: 'f', ad: 'Yasemin' }]; S.siniflar = [si('s', 'Can & Ira 21.00', 'aktif', ['c', 'd', 'g'])]; S.tatiller = []; S.yoklamalar = []; S.ogrenciGecmisi = []; S.ozelSeanslar = [];
        const gr = (id, o, tarih, tutar) => ({ id, ogrenciId: o, sinifId: 's', tarih, tutar, yontem: 'Nakit', aylar: [], olusturma: +new Date(tarih) });
        S.odemeler = [gr('o1', 'c', '2026-12-01', 2000), gr('o2', 'd', '2026-12-01', 2000), gr('o3', 'g', '2026-12-01', 2000), gr('o4', 'j', '2026-06-01', 1500)];
        S.ozelPaketler = [pk('p1', 'a', 10, 4, [['2026-11-02', 4000], ['2026-12-05', 3000]]), pk('p2', 'b', 5, 5, [['2026-10-02', 10000]]), pk('p3', 'c', 10, 1, [['2026-12-10', 5000]]), pk('p4', 'd', 5, 5, [['2026-09-10', 9000]]), pk('p5', 'h', 5, 1, [['2026-09-10', 9000]]), pk('p6', 'j', 5, 1, [['2026-12-12', 8000]]), pk('p7', 'k', 5, 1, [['2026-12-12', 8000]])];
        OG_FILTER = 'aktif'; OG_GRUPLU = true; goTo('ogrenciler');
      }, [dil, tema]);
      const AD = { tr: 'Özel Ders Öğrencileri', en: 'Private Lesson Students', ru: 'Ученики частных уроков' }[dil], GR = { tr: 'Grup Dersi', en: 'Group Class', ru: 'В группе' }[dil];
      const liste = (f, gruplu = true) => p.evaluate(([f, gruplu]) => {
        setOgGruplu(gruplu); setOgDurum(f); if (gruplu) { _ogSiraArr.forEach((x, i) => { if (!document.querySelectorAll('#ogrenci-list .og-gruplar-kutu>div')[i].querySelector('.student-item')) toggleOgGrupByIdx(i); }); }
        const k = document.getElementById('ogrenci-list'), S1 = r => [...r.querySelectorAll('.student-item')].map(x => x.querySelector('.og-hap').textContent.split(' ')[0] + (x.querySelector('.og-grup-roz') ? '+' : '') + (x.querySelector('.badge-gray:not(.og-grup-roz)') ? '-' : ''));
        const R = {}; if (gruplu) k.querySelectorAll('.og-gruplar-kutu>div').forEach(x => { if (x.querySelector('.student-item')) R[x.firstElementChild.firstElementChild.textContent.replace('✦', '').trim()] = S1(x); }); else [...k.children].forEach((x, i) => { if (x.classList.contains('card')) R[k.children[i - 1].firstChild.textContent] = S1(x); });
        return { R, say: Object.fromEntries([...document.querySelectorAll('#og-seg-durum button')].map(x => [x.dataset.k, +x.querySelector('.n').textContent])) };
      }, [f, gruplu]);
      const SF = { tr: 'Sınıfsız', en: 'No Class', ru: 'Без класса' }; let r = await liste('aktif'); const sinifsiz = Object.keys(r.R).find(x => x !== AD && x !== 'Can & Ira 21.00');
      // Aktif: süren paketi olanlar (işaretli olup paketi girilmemiş olan dahil), en altta paketi bitenler, etiketsiz (Fatih 30 Aralık 22:45); + = grup dersine de geliyor
      es(r.R[AD], ['Ada', 'Ceren+', 'Irmak', 'Jale', 'Burcu', 'Deniz+'], dil + ' aktif kart'); es(r.R['Can & Ira 21.00'], ['Ceren', 'Deniz', 'Gül'], dil + ' aktif sınıf'); es(r.R[sinifsiz], ['Yeliz'], dil + ' sınıfsız'); es(r.say, { aktif: 8, pasif: 1, dondu: 0, hepsi: 9 }, dil + ' sayılar');
      r = await liste('pasif'); es(r.R, { [AD]: ['Hale-'] }, dil + ' pasif'); // yalnız gerçekten pasif öğrenci (Fatih 30 Aralık 14:43); paketi bitmiş ama aktif olan Aktif'te
      r = await liste('hepsi'); es(r.R[AD], ['Ada', 'Ceren+', 'Hale-', 'Irmak', 'Jale', 'Burcu', 'Deniz+'], dil + ' tümü'); es(r.R['Can & Ira 21.00'], ['Ceren', 'Deniz', 'Gül'], dil + ' tümü sınıf');
      r = await liste('aktif', false); es(r.R[AD], ['Ada', 'Burcu', 'Ceren+', 'Deniz+', 'Irmak', 'Jale'], dil + ' düz liste'); if (resim) await p.screenshot({ path: `${resim}_${dil}_${tema}_duz.png` });
      const eg = async (x, f) => { await p.evaluate(x => setOgEgitmen(x), x); const z = await liste(f); await p.evaluate(() => setOgEgitmen('hepsi')); return z.R; };
      es(await eg('e', 'aktif'), { [AD]: ['Ada', 'Ceren+', 'Jale', 'Burcu', 'Deniz+'] }, dil + ' eğitmen Can'); es(Object.keys(await eg('f', 'aktif')), ['Can & Ira 21.00'], dil + ' eğitmen Yasemin');
      await liste('aktif'); await p.waitForTimeout(900);
      es(await p.evaluate(() => { const s = [...document.querySelectorAll('#ogrenci-list .student-item')].find(x => x.textContent.includes('Deniz') && x.querySelector('.og-grup-roz')), h = s.querySelector('.og-hap').getBoundingClientRect(), r = s.querySelector('.og-grup-roz').getBoundingClientRect(); return [r.left >= h.right, Math.abs((r.top + r.bottom) - (h.top + h.bottom)) < 6]; }), [true, true], dil + ' Grup Dersi adın yanında, aynı satırda');
      const tas = await p.evaluate(() => [...document.querySelectorAll('#ogrenci-list .student-item, #ogrenci-list .student-item .badge, #ogrenci-list .og-grup-bas>div')].filter(x => { const q = x.getBoundingClientRect(); return q.width && (q.right > innerWidth || x.classList.contains('badge') && x.scrollWidth > x.clientWidth + 1); }).map(x => x.textContent)); es(tas, [], dil + ' taşma'); es(await p.evaluate(() => { const r = document.querySelector('.og-grup-roz'), q = r.getBoundingClientRect(), s = r.closest('.student-item'), a = s.querySelector('.student-actions').getBoundingClientRect(), h = s.querySelector('.og-hap').getBoundingClientRect(); return [r.textContent, q.right <= a.left && q.left >= h.right, q.width > 30, r.closest('.student-info').getBoundingClientRect().right >= q.right]; }), [GR, true, true, true], dil + ' uzun adda Grup Dersi rozeti');
      if (resim) { await p.evaluate(() => [...document.querySelectorAll('.og-grup-bas')].pop().scrollIntoView({ block: 'center' })); await p.waitForTimeout(300); await p.screenshot({ path: `${resim}_${dil}_${tema}_kart.png` }); }
      const det = async () => { await p.waitForTimeout(500); return p.evaluate(() => { const k = document.getElementById('m-og-detay-content'); return { sek: [...k.querySelectorAll('.detay-tab')].map(x => (x.getAttribute('onclick').match(/'(.*)'/) || [])[1]), hap: [...k.querySelectorAll('.badge-green,.badge-cyan')].slice(0, 2).map(x => x.textContent.trim()), od: [...k.querySelectorAll('.odeme-gecmis-item')].map(x => (x.dataset.ozel ? 'Ö' : 'G') + x.querySelector('.bil-tutar').textContent.replace(/[^\d]/g, '')), sec: k.querySelectorAll('.dhk-sec option').length, sat: k.querySelectorAll('.dhk-satir').length, m: k.innerText,
        kes: [...k.querySelectorAll('.detay-tab,.badge,.bil-hap,button')].filter(x => { const q = x.getBoundingClientRect(); return q.width && x.textContent.trim() && (q.right > innerWidth || x.scrollWidth > x.clientWidth + 1); }).map(x => x.textContent) }; }); };
      const bas = (kart, ad) => p.evaluate(([kart, ad]) => { closeModal('m-og-detay'); const g = [...document.querySelectorAll('.og-gruplar-kutu>div')].find(x => x.firstElementChild.textContent.includes(kart)); if (!g) throw Error(kart + ' yok: ' + document.getElementById('ogrenci-list').innerText); [...g.querySelectorAll('.student-item')].find(x => x.textContent.includes(ad)).querySelector('.student-info').click(); }, [kart, ad]);
      const OZ = { tr: 'Özel Ders', en: 'Private Lessons', ru: 'Частные уроки' }[dil];
      await bas(AD, 'Ada'); let q = await det(); es([q.sek, q.od, q.kes], [['odemeler', 'hareket', 'qr'], ['Ö3000', 'Ö4000'], []], dil + ' Ada'); ok(q.hap[0] === OZ && /^7[.,\s]000/.test(q.hap[1]) && !q.m.includes(sinifsiz), dil + ' Ada hap ' + e(q.hap)); if (resim) await p.screenshot({ path: `${resim}_${dil}_${tema}_detay.png` });
      ok(dil === 'tr' || !/Özel|Ders\b|Saat|Nakit|Eski|Toplam/.test(q.m), dil + ' Türkçe kalan ' + q.m);
      const EK = () => p.evaluate(() => [...document.querySelectorAll('#m-og-detay-content .badge-red')].map(x => x.textContent.replace(/(\d)\D(\d{3})/, '$1$2').replace(/\s+/g, ' ')));
      es(await EK(), ['3000 ₺ ' + { tr: 'Eksik', en: 'Due', ru: 'Долг' }[dil]], dil + ' eksik ödeme'); // 10.000 − 7.000
      await p.evaluate(() => ogDetayTab('hareket')); q = await det(); ok(q.sec === 0 && q.sat === 3, dil + ' Ada hareket ' + q.sec + '/' + q.sat); // paket, taksit, elle düşülmüş 4 saat
      // Hem grup hem özel: açıldığı karta göre
      await bas(AD, 'Ceren'); q = await det(); es([q.sek, q.od], [['odemeler', 'hareket', 'qr'], ['Ö5000']], dil + ' Ceren özel'); ok(!q.m.includes('🥶') && !await p.evaluate(() => !!document.querySelector('#m-og-detay [onclick^="ogDetayDondur("]')), dil + ' özelde Dondur yok');
      await p.evaluate(() => ogDetayTab('hareket')); q = await det(); ok(q.sec === 0 && !q.m.includes('Can & Ira 21.00'), dil + ' Ceren özel hareket');
      await bas('Can & Ira 21.00', 'Ceren'); q = await det(); es([q.sek, q.od], [['odemeler', 'hareket', 'siniflar', 'yoklama', 'qr'], ['G2000']], dil + ' Ceren grup'); es(await EK(), [], dil + ' grupta özel ders eksiği yazmaz'); ok(q.hap[0] === 'Can & Ira 21.00' && /^2[.,\s]000/.test(q.hap[1]), dil + ' Ceren grup hap ' + e(q.hap)); await p.evaluate(() => ogDetayTab('hareket')); q = await det(); ok(q.sec === 0, dil + ' Ceren grup hareket seçici');
      await p.evaluate(() => { closeModal('m-og-detay'); openOgDetay('c'); }); q = await det(); es([q.sek.length, q.od], [5, ['Ö5000', 'G2000']], dil + ' Ceren aramadan: hepsi');
      // Eski grup ödemesi saklanmaz, düğmeyle açılır
      await bas(AD, 'Jale'); q = await det(); es(q.od, ['Ö8000'], dil + ' Jale'); await p.evaluate(() => document.querySelector('#m-og-detay [onclick="ogDetayHepsi()"]').click()); q = await det(); es([q.sek, q.od], [['odemeler', 'hareket', 'siniflar', 'qr'], ['Ö8000', 'G1500']], dil + ' Jale hepsi'); ok(q.hap[0] === OZ, dil + ' Jale hap');
      await p.evaluate(() => { closeModal('m-og-detay'); openOgDetay('y'); }); q = await det(); es([q.sek.length, q.hap[0]], [5, sinifsiz], dil + ' Yeliz eskisi gibi');
      if (dil === 'tr' && tema === 'varsayilan') {
        // Satıra basınca o taksit düzenlemede açılır
        await bas(AD, 'Ada'); await p.waitForTimeout(500); await p.evaluate(() => document.querySelector('#m-og-detay .odeme-gecmis-item').click()); await p.waitForTimeout(700); es(await p.evaluate(() => [OO_PAKET, OO_EDIT, document.getElementById('oo-tutar').value, document.getElementById('m-ozel-odeme').classList.contains('open')]), ['p1', 'p11', '3000', true], 'taksit düzenleme');
        // Yeni paket: sınıfı yoksa işaretlenir; sınıfı varsa, asistansa, zaten işaretliyse yazılmaz
        const y = await p.evaluate(async () => {
          closeModal('m-ozel-odeme'); window.alert = m => { throw Error(m); }; const Y = []; ogrenciOlayEkle = () => {};
          const db0 = db.collection; db.collection = c => ({ add: async v => ({ id: 'yeni' }), doc: id => ({ update: async v => Y.push([c, id, v]), get: async () => ({ exists: false }) }) });
          for (const o of ['y', 'g', 'k', 'i']) { openOzelPaketModal(o); await new Promise(r => setTimeout(r, 250)); for (const [i, v] of [['op-toplam', '5'], ['op-tutar', '5000'], ['op-odenen', '5000'], ['op-tarih', '2026-12-29']]) document.getElementById(i).value = v; document.querySelector('.op-egitmen-cb').checked = true; await saveOzelPaket(); await new Promise(r => setTimeout(r, 700)); }
          db.collection = db0; const f = o => { openOgrenciModal(o); const c = document.getElementById('og-sadece-ozel').checked; closeModal('m-ogrenci'); return c; };
          S.ogrenciler.find(x => x.id === 'g').sadeceOzelDers = true; // işaretliyken sınıfa girmiş
          return [Y.filter(x => x[0] === 'ogrenciler'), ['a', 'b', 'c', 'g', 'i', 'k'].map(f)];
        });
        es(y, [[['ogrenciler', 'y', { sadeceOzelDers: true }]], [true, true, false, false, true, false]], 'otomatik işaret');
      }
      H.push(...p.hatalar.map(x => `  ✗ ${dil} ${x}`)); await p.context().close();
    }
  } finally { await b.close(); }
  return { hatalar: H, ozet: n + ' denetim' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html', resim: process.argv[3] }).then(r => { console.log(r.ozet + '\n' + r.hatalar.join('\n')); process.exit(r.hatalar.length ? 1 : 0); });
