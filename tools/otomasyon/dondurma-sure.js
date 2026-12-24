// Süreli dondurma (Fatih 24 Aralık 23:04–23:31). Beklenen değerler KURALDAN elle türetildi:
// 12 ayda sınıf başına standart 4 ders tek seferde, öğrenci 8 ders bölünebilir (en az 2); tatil haktan düşmez; süre bitince kendiliğinden çözülür; hak sınıf değişince taşınır.
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
async function kos({ dosya = 'test.html' } = {}) {
  const b = await tarayici(); const hatalar = []; let n = 0;
  try {
    for (const [dil, en] of [['tr', 360], ['en', 360], ['ru', 360], ['tr', 390]]) {
      const p = await sayfaAc(b, dosya); const js = []; p.on('pageerror', e => js.push(e.message)); await p.setViewportSize({ width: en, height: 800 }); await bugunKur(p, '2026-12-28');
      if (!await p.evaluate(() => typeof donmaYaz === 'function')) return { hatalar, ozet: 'bu dosyada henüz yok (onay bekliyor)' };
      const r = await p.evaluate(async ({ dil, en }) => {
        const H = []; let n = 0; const esit = (ad, x, y) => { n++; if (JSON.stringify(x) !== JSON.stringify(y)) H.push(`  ✗ [${dil} ${en}] ${ad}: beklenen ${JSON.stringify(y)}, gelen ${JSON.stringify(x)}`); };
        LANG = dil; applyLang(); _poll = () => {}; const bekle = ms => new Promise(r => setTimeout(r, ms)), bos = () => bekle(30);
        const gercekDb = db; let no = 0, yaz = [], bozuk = false; const tost = []; showToast = m => tost.push(m); AUTH.email = 'a@b.c'; yazabilir = () => true;
        ['siniflar', 'ogrenciGecmisi', 'tatiller'].forEach(k => S_IMZA[k] = 'x');
        const bul = (c, id) => (S[c] || []).find(x => x.id === id);
        db = { atomik: async ops => { if (bozuk) throw new Error('ağ'); yaz.push(ops); return ops.map(o => { if (o.add) return o.id || 'n' + ++no; const x = bul(o.col, o.id); if (x) Object.assign(x, JSON.parse(JSON.stringify(o.update))); return o.id; }); },
          collection: c => ({ add: async () => ({ id: 'n' + ++no }), doc: id => ({ get: async () => { const x = bul(c, id); return { exists: !!x, data: () => JSON.parse(JSON.stringify(x)) }; }, update: async v => { yaz.push([c, id, v]); Object.assign(bul(c, id), v); } }) }) };
        const gun = t => { const [y, m, d] = t.split('-').map(Number); window.simdikiZaman = () => new Date(y, m - 1, d, 12); };
        let sa = Date.now(); Date.now = () => (sa += 1000);
        const kur = (tatil = [], ek = {}) => { gun('2026-12-28'); yaz = []; tost.length = 0; _DONMA_ISTE.clear();
          S.ogrenciler = [{ id: 'o', ad: 'Aleksandra', soyad: 'Karaosmanoğlu', durum: 'aktif', tel: '5551112233', _ct: new Date(2026, 9, 1, 12).getTime(), ...ek }]; S.tatiller = tatil.map((t, i) => ({ id: 't' + i, tarih: t, ad: 'Tatil' })); S.ogrenciGecmisi = []; S.yoklamalar = []; S.egitmenler = []; S.ozelPaketler = [];
          S.siniflar = [{ id: 's', ad: 'Can & Ira Çarşamba 20:00', gun: 'Çarşamba', saat: '20:00', durum: 'aktif', donemBaslangic: '2026-09-02', kayitlar: [{ id: 'k', ogrenciId: 'o', tip: 'paket' }] }, { id: 's2', ad: 'Yiğit Cuma 20:00', gun: 'Cuma', saat: '20:00', durum: 'aktif', donemBaslangic: '2026-09-04', kayitlar: [] }];
          // 16 ve 23 Aralık yapıldı, 30 Aralık + 6 Ocak kaldı
          S.odemeler = [{ id: 'p', ogrenciId: 'o', sinifId: 's', tarih: '2026-12-16', tutar: 2000, odTip: 'aylik', tip: 'grup', zincirDevam: true, sinir4: true, olusturma: 1, aylar: ['d1'] }]; };
        const k = () => S.siniflar[0].kayitlar[0], hp = () => { const h = hesaplaKayit('o', 's'); return [h.hak, h.bitisTarih]; };
        const pl = (bas, son, ogr) => donmaPlanla(S.siniflar[0], k(), bas, son, ogr);
        const don = async (bas, son, ogr, not) => { const r = pl(bas, son, ogr); if (r.hata) return r.hata; await donmaYaz('s', 'k', { bas, son: r.son, ders: r.ders, acik: r.acik, ogr, not }); return [r.ders, r.son, r.donus, r.sonra]; };
        const coz = async () => { CUR_SINIF = 's'; CUR_KAYIT = 'k'; _DONMA_COZ_ONAY = true; const e = openKayitIslem; openKayitIslem = () => {}; await toggleDondur(); openKayitIslem = e; };
        const es = async t => { gun(t); donmaEsitle(); await bos(); };
        const kal = () => { const u = donmaKullanim('o', 's'); return [u.ders, u.kalan]; };
        // standart, bitiş seçilmedi: 30, 6, 13, 20 donar; dönüş 27 Ocak; paket 27 Ocak + 3 Şubat
        kur(); esit('başta', hp(), [2, '2027-01-06']); esit('açık uçlu 4', await don('2026-12-28', '', false), [4, '2027-01-26', '2027-01-27', '2027-02-03']); esit('kayıttan sonra', hp(), [2, '2027-02-03']); esit('donuk', [k().donduruldu, kal()], [true, [4, 0]]);
        esit('tek istek', [yaz.length, yaz[0].map(o => o.col)], [1, ['siniflar', 'ogrenciler', 'ogrenciGecmisi']]);
        await es('2027-01-26'); esit('son gün hâlâ donuk', [k().donduruldu, S.ogrenciGecmisi.length], [true, 1]);
        await es('2027-01-27'); esit('kendiliğinden çözüldü', [k().donduruldu, k().donmaSon === undefined, S.ogrenciGecmisi.map(g => [g.olay, g.tarih, !!g.otomatik])], [false, true, [['dondur', '2026-12-28', false], ['coz', '2027-01-27', true]]]); esit('sabit numara', S.ogrenciGecmisi[1].id, 'coz_' + S.ogrenciGecmisi[0].id);
        await es('2027-01-27'); esit('ikinci kez yazmaz', S.ogrenciGecmisi.length, 2); esit('hak aynı', hp(), [2, '2027-02-03']); esit('standart ikinci kez donduramaz', typeof await don('2027-01-27', '', false), 'string');
        esit('öğrenci işaretlenince kalan 4', pl('2027-01-27', '', true).u.kalan, 4);
        gun('2027-01-28'); esit('ders işledi', hp(), [1, '2027-02-03']);
        // uygulama hiç açılmasa da hesap doğru
        kur(); await don('2026-12-28', '', false); gun('2027-02-04'); esit('kimse açmadan', hp()[0], 0); esit('yoklama', [kayitOTarihteDonukMu(S.siniflar[0], 'o', '2027-01-20'), kayitOTarihteDonukMu(S.siniflar[0], 'o', '2027-01-27')], [true, false]);
        // tarih geri alınınca (test tarihi / tarihi ileri olan cihaz) erken çözülen dondurma geri döner, gününde yeniden çözülür; hakkı bitende Dondur kapalı (Fatih 25 Aralık 01:12)
        { const c0 = db.collection; db.collection = c => { const x = c0.call(db, c); return { ...x, doc: i => ({ ...x.doc(i), delete: async () => { S[c] = S[c].filter(y => y.id !== i); } }) }; };
          kur(); esit('hak varken açık', dondurulabilirMi('o', 's'), true); await don('2026-12-28', '', false); const h0 = hp(); await es('2027-01-28'); esit('ileri: çözüldü', [k().donduruldu, S.ogrenciGecmisi.length, dondurulabilirMi('o', 's'), ogDondurDurum('o')], [false, 2, false, 'kapali']);
          tost.length = 0; ogDetayDondur('o'); CUR_SINIF = 's'; CUR_KAYIT = 'k'; await toggleDondur(); anaKayitDondur('s', 'k'); esit('nedeni yazar', [tost.length, tost.every(x => x === donmaHakBittiMetni('o', 's') && /2027/.test(x)), document.getElementById('m-dondur').classList.contains('open')], [3, true, false]); if (dil === 'tr') esit('uyarı', tost[0], 'Dondurma hakkı bitti. Yeni hak: 1 Ekim 2027');
          await es('2026-12-28'); await bos(); esit('geri: yine donuk', [k().donduruldu, k().donmaSon, S.ogrenciGecmisi.map(g => g.olay), hp()], [true, '2027-01-26', ['dondur'], h0]); await es('2027-01-27'); esit('gününde yeniden çözüldü', [k().donduruldu, S.ogrenciGecmisi.map(g => g.olay)], [false, ['dondur', 'coz']]);
          kur(); await don('2026-12-28', '2027-01-07', true); await es('2027-01-08'); esit('öğrencide hak var, açık', [dondurulabilirMi('o', 's'), ogDondurDurum('o')], [true, 'ok']); kur(); await don('2027-01-04', '', false); esit('planlıda düğme açık (iptal için)', dondurulabilirMi('o', 's'), true); db.collection = c0; }
        // tatil haktan düşmez: 30, 6, (13 tatil), 20, 27 → dönüş 3 Şubat, bitiş 10 Şubat
        kur(['2027-01-13']); esit('tatilli', await don('2026-12-28', '', false), [4, '2027-02-02', '2027-02-03', '2027-02-10']);
        kur(); await don('2026-12-28', '', false); S.tatiller = [{ id: 't', tarih: '2027-01-13' }]; await es('2026-12-29'); esit('sonradan tatil', [S.ogrenciGecmisi[0].donma.son, hp()[1]], ['2027-02-02', '2027-02-10']);
        // bitiş seçili: 30 ve 6 donar, 13 Ocak dönüş, bitiş 20 Ocak; kalan 2 yanar (tek sefer)
        kur(); esit('1 ders olmaz', typeof await don('2026-12-28', '2027-01-06', false), 'string'); esit('4 ders aşılmaz', typeof await don('2026-12-28', '2027-01-28', false), 'string'); esit('geçmiş olmaz', typeof await don('2026-12-27', '', false), 'string');
        esit('bitişli 2', await don('2026-12-28', '2027-01-07', false), [2, '2027-01-06', '2027-01-13', '2027-01-20']); await es('2027-01-07'); esit('bitişte çözüldü', [k().donduruldu, kal()], [false, [2, 0]]);
        // bitiş ders günü seçilirse o gün açılır ve ders sayılır (Fatih 25 Aralık 00:40): 30 Aralık – 13 Ocak = 2 ders
        kur(); gun('2026-12-30'); esit('çarşambadan çarşambaya', await don('2026-12-30', '2027-01-13', true), [2, '2027-01-12', '2027-01-13', '2027-01-20']); await es('2027-01-12'); esit('bir gün önce donuk', k().donduruldu, true); await es('2027-01-13'); esit('bitiş günü açık', [k().donduruldu, kayitOTarihteDonukMu(S.siniflar[0], 'o', '2027-01-13'), hp()], [false, false, [2, '2027-01-20']]); gun('2027-01-14'); esit('o günkü ders işledi', hp()[0], 1);
        kur(); esit('en geç = dönüş dersi', (await don('2026-12-28', '2027-01-27', false)).slice(0, 3), [4, '2027-01-26', '2027-01-27']);
        // öğrenci: 8 ders, parçalı
        kur(); esit('öğrenci 8', pl('2026-12-28', '', true).ders, 8); esit('öğrenci dönüş', [pl('2026-12-28', '', true).donus, pl('2026-12-28', '', true).sonra], ['2027-02-24', '2027-03-03']);
        await don('2026-12-28', '2027-01-07', true); esit('işaret kişide', S.ogrenciler[0].okulOgrencisi, true); await es('2027-01-08'); esit('kalan 6', kal(), [2, 6]); esit('ikinci parça', (await don('2027-01-08', '', true))[0], 6); await es('2027-03-01'); esit('bitti', kal(), [8, 0]);
        // erken çözme: 30 Aralık dondu, 31'inde çözüldü → standartta hak biter, öğrencide 7 kalır; hiç ders donmadıysa sayılmaz
        kur(); await don('2026-12-28', '', false); gun('2026-12-31'); await coz(); esit('erken standart', [k().donduruldu, kal(), hp()], [false, [1, 0], [2, '2027-01-13']]);
        kur(); await don('2026-12-28', '', true); gun('2026-12-31'); await coz(); esit('erken öğrenci', kal(), [1, 7]);
        kur(); await don('2026-12-28', '', false); gun('2026-12-29'); await coz(); esit('ders donmadan', [kal(), hp()], [[0, 4], [2, '2027-01-06']]);
        // planlı: 4 Ocak'tan; 30 Aralık yapılır, 6, 13, 20, 27 donar; 3 Şubat dönüş ve bitiş
        kur(); esit('planlı', await don('2027-01-04', '', false), [4, '2027-02-02', '2027-02-03', '2027-02-03']); esit('henüz donuk değil', [k().donduruldu, hp()], [false, [2, '2027-02-03']]); await es('2027-01-04'); esit('başladı', [k().donduruldu, hp()], [true, [1, '2027-02-03']]);
        kur(); esit('dersi biten tarihte olmaz', typeof await don('2027-01-07', '', false), 'string');
        kur(); await don('2027-01-04', '', false); dondurmaAc('s', 'k'); document.getElementById('confirm-ok').click(); await bekle(500); esit('plan iptal', [k().donmaSon === undefined, kal(), hp(), donmaAktif('o', 's')], [true, [0, 4], [2, '2027-01-06'], null]);
        // kayıtlı oturumla açılış (şifre girilmeden; e-posta yalnız oturum anahtarında) + gerçek yazma yolu: çözülür, kaydedilir, zilde görünür (Fatih 25 Aralık 00:37)
        { const sahte = db, ff = fsFetch, fe = window.fetch, istek = []; kur(); await don('2026-12-28', '', false); localStorage.clear(); AUTH.email = 'fatih@x.y'; bildirimYeniSayi('odeme'); bildirimYeniSayi('ogrenci'); // zil daha önce açılmış
          const jwt = 'x.' + btoa(JSON.stringify({ email: 'fatih@x.y' })) + '.z'; Object.assign(AUTH, { email: null, idToken: null, exp: 0, refresh: 'r' });
          window.fetch = async (u, o) => (o && typeof o.body === 'string' && /documents/.test(u) && istek.push(JSON.parse(o.body)), /securetoken/.test(u)) ? { ok: true, json: async () => ({ id_token: jwt, expires_in: 3600 }) } : { ok: true, status: 200, json: async () => { if (o && o.body) return {}; return { name: 'x/siniflar/s', fields: objToFields(S.siniflar[0]) }; } };
          await authToken(); esit('oturumdan kişi', AUTH.email, 'fatih@x.y'); db = gercekDb; gun('2027-01-28'); renderAll(); for (let i = 0; i < 100 && !S.ogrenciGecmisi.some(g => g.olay === 'coz'); i++) await bekle(50); await bekle(150);
          const w = istek.flatMap(x => x.writes || []), o = w.find(x => /ogrenciGecmisi\/coz_/.test(x.update.name)); esit('çözülme kaydedildi', [w.length, !!o, o && o.currentDocument, w[0] && w[0].update.fields.kayitlar.arrayValue.values[0].mapValue.fields.donduruldu], [2, true, { exists: false }, { booleanValue: false }]);
          notifBadgeGuncelle(); esit('zil sayısı', [bildirimYeniSayi('ogrenci'), document.getElementById('notif-badge').textContent], [1, '1']); const html = bildirimHareketHtml('tumu'); esit('zil satırı', html.includes({ tr: 'Dondurması Otomatik Çözüldü', en: 'Unfrozen Automatically', ru: 'Разморожен автоматически' }[dil]) && html.includes('Karaosmanoğlu'), true);
          window.fetch = fe; db = sahte; Object.assign(AUTH, { email: 'a@b.c', idToken: null, refresh: null }); }
        // elle çözme de zilde (başka yöneticinin yaptığı): 'Dondurması Manuel Çözüldü'; plan iptali zile düşmez (Fatih 25 Aralık 01:16)
        kur(); await don('2026-12-28', '', false); gun('2026-12-31'); await coz(); { const c = S.ogrenciGecmisi.find(g => g.olay === 'coz'); c.kullanici = 'baska@x.y'; const m = { tr: 'Dondurması Manuel Çözüldü', en: 'Unfrozen Manually', ru: 'Разморожен вручную' }[dil]; esit('zilde manuel', [bildirimHareketHtml('tumu').includes(m), bildirimHareketHtml('ogrenci').includes(m)], [true, true]); c.iptal = true; esit('iptal zilde yok', bildirimHareketHtml('tumu').includes(m), false); }
        // 12 ay: kayıt 1 Ekim 2026 → 1 Ekim 2027'de yenilenir
        kur(); await don('2026-12-28', '2027-01-07', false); esit('yenilenme', [donmaKullanim('o', 's', '2027-09-30').kalan, donmaKullanim('o', 's', '2027-10-01').kalan], [0, 4]); esit('diğer sınıf ayrı', donmaKullanim('o', 's2').kalan, 4);
        // eski dondurma: aynen sürer, hak yemez, kendiliğinden çözülmez
        kur(); k().donduruldu = true; S.ogrenciGecmisi = [{ id: 'e', ogrenciId: 'o', sinifId: 's', olay: 'dondur', tarih: '2026-12-01', olusturma: 1 }]; const eskiH = hp(); await es('2027-06-01'); esit('eski donuk', [k().donduruldu, S.ogrenciGecmisi.length, kal(), hp()[0]], [true, 1, [0, 4], eskiH[0]]);
        await coz(); esit('eski çözülür', [k().donduruldu, kal()], [false, [0, 4]]);
        // yazılamazsa hiçbir şey değişmez
        kur(); bozuk = true; let at = 0; try { await don('2026-12-28', '', false); } catch (e) { at = 1; } bozuk = false; esit('kopuk', [at, !!k().donduruldu, S.ogrenciGecmisi.length, S.ogrenciler[0].okulOgrencisi], [1, false, 0, undefined]);
        // sınıf değişikliği: 30 Aralık dondu, 31'inde Cuma'ya geçti → 3 ders daha donar (1, 8, 15 Ocak), 22 Ocak dönüş; kullanılan toplam 4
        kur(); await don('2026-12-28', '', false); gun('2026-12-31'); try { await ogrenciSinifTasiOrtak('o', 's', 's2', 'k'); } catch (e) { H.push('  ✗ taşıma: ' + e.message); }
        const g2 = donmaAktif('o', 's2'), k2 = S.siniflar[1].kayitlar[0] || {}; esit('taşındı', [g2 && [g2.tarih, g2.donma.ders, g2.donma.son], k2.donduruldu, k2.donmaSon, donmaKullanim('o', 's2').ders, donmaKullanim('o', 's2').kalan, donmaAktif('o', 's')], [['2026-12-31', 3, '2027-01-21'], true, '2027-01-21', 4, 0, null]);
        // rastgele: süreli dondurma = eski "dondur + o gün çöz"
        let t = 7; const rnd = m => (t = (t * 1103515245 + 12345) % 2147483648) % m, art = (g, d) => donmaGun(g, d); let fark = 0;
        for (let i = 0; i < 1500; i++) { kur(rnd(3) ? [] : [art('2026-12-20', rnd(70))]); const bas = art('2026-12-10', rnd(40)), son = art(bas, 5 + rnd(50)); S.odemeler[0].tarih = art('2026-11-20', rnd(30)); if (rnd(2)) S.odemeler.push({ ...S.odemeler[0], id: 'p2', tarih: art(S.odemeler[0].tarih, 10 + rnd(40)), aylar: ['d2'], olusturma: 2 });
          const olc = () => { const c = []; for (const g of [0, 20, 45, 80]) { gun(art('2026-12-20', g)); const h = hesaplaKayit('o', 's'); c.push([h.hak, h.borc || 0, h.bitisTarih, hesaplaOdemeDersTarihleri('o', 's').flatMap(z => z.tarihler)]); } return JSON.stringify(c); };
          const e = { ogrenciId: 'o', sinifId: 's' }; S.ogrenciGecmisi = [{ ...e, id: 'a', olay: 'dondur', tarih: bas, olusturma: 1, donma: { son, ders: 4 } }]; const y = olc(); S.ogrenciGecmisi = [{ ...e, id: 'a', olay: 'dondur', tarih: bas, olusturma: 1 }, { ...e, id: 'b', olay: 'coz', tarih: art(son, 1), olusturma: 2 }]; if (y !== olc()) fark++; n++; }
        esit('rastgele 1500', fark, 0);
        // pencere
        kur(); S.siniflar[0].kayitlar[0].donduruldu = false; dondurmaAc('s', 'k'); await bekle(900);
        const el = i => document.getElementById(i), oz = () => document.getElementById('dnm-ozet').innerText, dg = document.getElementById('dnm-kaydet'); const m = document.querySelector('#m-dondur .sheet');
        const tas = ad => { const kot = [...m.querySelectorAll('*')].filter(e => { const r = e.getBoundingClientRect(); return r.width && e.type !== 'checkbox' && (r.right > innerWidth + .5 || r.left < -.5 || (getComputedStyle(e).overflowX === 'hidden' && e.scrollWidth > e.clientWidth + 1)); }).map(e => e.id || e.className); esit('taşma ' + ad, kot, []); if (dil !== 'tr') esit('çeviri ' + ad, (m.innerText.match(/Dondur|Bitiş|Başlangıç|Öğrenci|Standart|Üye|Kalan|Aralık|Ocak/g) || []), []); };
        tas('açılış'); esit('tür seçilmeden bitiş kapalı', el('dnm-son').disabled, true); esit('seçim zorunlu', [dg.disabled, document.querySelectorAll('.dnm-tur.sec').length], [true, 0]); await dondurKaydet(); esit('seçimsiz kaydetmez', S.ogrenciGecmisi.length, 0); el('dnm-tur-std').click(); esit('tek seçim', [...document.querySelectorAll('.dnm-tur.sec')].map(e => e.id), ['dnm-tur-std']); tas('seçili'); esit('pencere açık', document.getElementById('m-dondur').classList.contains('open'), true); esit('sığar', m.scrollHeight <= innerHeight, true); if (dil === 'tr') esit('düğme', dg.textContent, '4 Ders Dondur');
        const bl = () => [...el('dnm-son').options].map(x => x.value); esit('bitiş yalnız ders günleri', bl(), ['', '2027-01-13', '2027-01-20', '2027-01-27']); if (dil === 'tr') esit('seçenek yazısı', [el('dnm-son').options[1].text, el('dnm-son').options[1].dataset.uzun], ['13 Ocak', '13 Ocak · 2 Ders']); document.getElementById('dnm-son').value = '2027-01-13'; donmaCiz(); tas('kısmi'); esit('seçim kalır', el('dnm-son').value, '2027-01-13'); if (dil === 'tr') { esit('düğme 2', dg.textContent, '2 Ders Dondur'); esit('tek sefer notu', /kalan 2 ders sonra kullanılamaz/.test(oz()), true); }
        el('dnm-tur-ogr').click(); esit('öğrenciye geçti', [...document.querySelectorAll('.dnm-tur.sec')].map(e => e.id), ['dnm-tur-ogr']); if (dil === 'tr') esit('öğrencide not yok', /kullanılamaz/.test(oz()), false); esit('öğrencide 7 gün, seçim korunur', [bl().length, el('dnm-son').value], [8, '2027-01-13']); S.tatiller = [{ id: 't', tarih: '2027-01-13' }]; donmaCiz(); esit('tatil listede yok', [bl()[1], el('dnm-son').value], ['2027-01-20', '']); S.tatiller = []; el('dnm-bas').value = '2027-01-08'; donmaCiz(); esit('hatada kapalı', [dg.disabled, el('dnm-son').disabled, bl()], [true, true, ['']]); tas('hata'); el('dnm-bas').value = '2026-12-28'; donmaCiz(); esit('geri açılır', [dg.disabled, el('dnm-son').disabled], [false, false]);
        document.getElementById('dnm-son').value = ''; el('dnm-tur-std').click(); document.getElementById('dnm-not').value = 'Seyahat'; donmaCiz(); await dondurKaydet(); await bekle(500); esit('tür kişide', S.ogrenciler[0].okulOgrencisi, false); openOgrenciModal('o'); esit('Öğrenci Düzenle’de görünür', ['std', 'ogr'].filter(x => el('og-uye-' + x).classList.contains('active')), ['std']); closeModal('m-ogrenci'); if (dil === 'tr') S.ogrenciler[0].okulOgrencisi = undefined; closeModal('m-dondur'); { const g = S.ogrenciGecmisi, d = k().donduruldu; S.ogrenciGecmisi = []; k().donduruldu = false; dondurmaAc('s', 'k'); esit('yeniden açılınca boş', document.querySelectorAll('.dnm-tur.sec').length, 0); S.ogrenciGecmisi = g; k().donduruldu = d; } esit('kaydet', [k().donduruldu, S.ogrenciGecmisi[0].ozet, tost.length], [true, 'Seyahat', 1]);
        // Öğrenci olarak dondurulmuş kişi: Öğrenci seçili gelir, Standart seçilemez (Fatih 25 Aralık 00:42)
        closeModal('m-dondur'); kur([], { okulOgrencisi: true }); dondurmaAc('s', 'k'); await bekle(500); const sec = () => [...document.querySelectorAll('.dnm-tur.sec')].map(e => e.id); esit('öğrenci hazır', [sec(), dg.disabled, el('dnm-tur-std').classList.contains('kapali')], [['dnm-tur-ogr'], false, true]);
        el('dnm-tur-std').click(); esit('standart seçilemez', [sec(), tost.length, DNM.tur], [['dnm-tur-ogr'], 1, 'ogr']); if (dil !== 'tr') esit('uyarı çevirisi', /kayıtlı/.test(tost[0]), false); tas('kilitli');
        closeModal('m-dondur'); kur(); dondurmaAc('s', 'k'); esit('başkasında kilit yok', [sec(), el('dnm-tur-std').classList.contains('kapali')], [[], false]);
        // Öğrenci Düzenle → Üye Türü (Fatih 25 Aralık 00:53): yanlış seçim buradan düzelir
        closeModal('m-dondur'); kur([], { okulOgrencisi: true, ad: 'Ada', soyad: 'Can', tel: '905551112233', cinsiyet: 'k' }); const gv = [], up0 = db.collection; db.collection = c => { const x = up0.call(db, c); if (c !== 'ogrenciler') return x; return { ...x, get: async () => ({ docs: [] }), doc: i => ({ ...x.doc(i), update: async v => { gv.push(v); } }) }; };
        const uy = () => ['std', 'ogr'].filter(x => el('og-uye-' + x).classList.contains('active')), acik = () => document.getElementById('m-ogrenci').classList.contains('open'), kay = async () => { await saveOgrenci(); await bekle(700); };
        openOgrenciModal('o'); await bekle(500); esit('düzenle: öğrenci seçili', [uy(), el('og-uye-alan').offsetHeight > 0], [['ogr'], true]);
        const mo = document.querySelector('#m-ogrenci .sheet'); esit('düzenle taşma', ['og-uye-std', 'og-uye-ogr', 'og-uye-et'].filter(i => { const e = el(i); return e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().height > 48; }), []); esit('düzenle eşit', el('og-uye-std').offsetWidth === el('og-uye-ogr').offsetWidth, true); if (dil !== 'tr') esit('düzenle çeviri', /Üye|Öğrenci|Standart/.test(el('og-uye-alan').innerText), false);
        await kay(); esit('dokunmadan kaydet', [gv.length, 'okulOgrencisi' in (gv[0] || {}), S.ogrenciGecmisi.length, S.ogrenciler[0].okulOgrencisi], [1, false, 0, true]);
        openOgrenciModal('o'); el('og-uye-std').click(); esit('seçim', uy(), ['std']); await kay(); const ug = S.ogrenciGecmisi.filter(g => g.olay === 'uye_turu_degisti'); esit('standart oldu', [acik(), S.ogrenciler[0].okulOgrencisi, gv[1] && gv[1].okulOgrencisi, ug.length, ug[0] && ug[0].uyeTuru], [false, false, false, 1, { eski: true, yeni: false }]);
        if (dil === 'tr') esit('geçmiş satırı', donmaOlayAlt(ug[0]), 'Öğrenci → Standart Üye'); openOgrenciGecmisi('o'); await bekle(400); { const yz = document.getElementById('m-ogrenci-gecmisi').innerText; esit('geçmişte', yz.includes({ tr: 'Üye türü değişti', en: 'Member type changed', ru: 'Тип участника изменён' }[dil]) && yz.includes(donmaOlayAlt(ug[0])), true); } closeModal('m-ogrenci-gecmisi');
        dondurmaAc('s', 'k'); esit('kilit kalktı', [sec(), el('dnm-tur-std').classList.contains('kapali')], [[], false]); closeModal('m-dondur');
        openOgrenciModal(); esit('yeni öğrencide yok', el('og-uye-alan').offsetHeight, 0); closeModal('m-ogrenci'); S.ogrenciler[0].okulOgrencisi = undefined; openOgrenciModal('o'); esit('seçilmemişte boş', uy(), []); closeModal('m-ogrenci'); db.collection = up0;
        return { H, n };
      }, { dil, en });
      hatalar.push(...r.H, ...js.map(x => `  ✗ [${dil}] sayfa hatası: ${x}`)); n += r.n; await p.close();
    }
  } finally { await b.close(); }
  return { hatalar, ozet: n + ' denetim' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.ozet); r.hatalar.forEach(h => console.log(h)); process.exit(r.hatalar.length ? 1 : 0); });
