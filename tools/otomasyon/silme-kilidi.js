// Kayıt silme kilidi (Fatih 26 Aralık 01:37–01:47): kullanılmış kayıt silinmez, iptal/pasif/yıldız. Sahte veritabanıyla; 360px, TR/EN/RU
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
async function kos({ dosya = 'test.html', resim } = {}) {
  const b = await tarayici(), H = []; let n = 0; const e = JSON.stringify, ok = (k, m) => { n++; if (!k) H.push('  ✗ ' + m); };
  try {
    for (const [dil, tema] of [['tr', 'varsayilan'], ['en', 'white'], ['ru', 'varsayilan']]) {
      const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780 }); await bugunKur(p, '2026-12-26');
      if (!await p.evaluate(() => typeof kullanimNedenleri === 'function')) { await p.context().close(); return { hatalar: H, ozet: 'bu dosyada henüz yok (onay bekliyor)' }; }
      const es = (ad, x, y) => ok(e(x) === e(y), `${dil} ${ad}: gelen ${e(x)} beklenen ${e(y)}`);
      await p.evaluate(([d, t]) => {
        LANG = d; applyLang(); temaUygula(t); _poll = () => {}; let no = 0; YETKI_SAHIP_MI = true; onayKendiEposta = () => 'fatih@x'; SUBE.liste = []; SUBE.aktif = null;
        const K = window.K = {}, kol = c => K[c] || (K[c] = []), kop = x => JSON.parse(JSON.stringify(x)), bul = (c, i) => kol(c).find(x => x.id === i);
        const kur = (c, L) => { K[c] = kop(L); if (c in S) { S[c] = kop(L); S_RAW[c] = S[c]; } };
        db = { atomik: async ops => { ops.forEach(o => { if (!o.add && !bul(o.col, o.id)) throw new Error('yok ' + o.col + '/' + o.id); }); return ops.map(o => { if (o.sil) { K[o.col] = kol(o.col).filter(x => x.id !== o.id); return o.id; } if (o.add) { const id = 'n' + ++no; kol(o.col).push({ ...kop(o.add), id }); return id; } Object.assign(bul(o.col, o.id), kop(o.update)); return o.id; }); },
          collection: c => ({ add: async v => { const id = 'n' + ++no; kol(c).push({ ...kop(v), id }); return { id }; }, get: async () => ({ docs: kol(c).map(x => ({ id: x.id, data: () => kop(x) })) }), doc: id => ({ get: async () => { const x = bul(c, id); return { exists: !!x, data: () => kop(x) }; }, update: async v => { Object.assign(bul(c, id), kop(v)); }, set: async v => { K[c] = kol(c).filter(x => x.id !== id).concat({ ...kop(v), id }); }, delete: async () => { K[c] = kol(c).filter(x => x.id !== id); } }) }) };
        fsTumBelgeler = async c => kop(kol(c)); giderAyarlariTazele = async () => true;
        const og = (id, ad, soyad, x) => ({ id, ad, soyad, cinsiyet: 'k', durum: 'aktif', tel: '905321234567', ...x }), kay = (o, x) => ({ id: 'k' + o, ogrenciId: o, tip: 'paket', ...x });
        kur('ogrenciler', [og('a', 'Işıl', 'Çelik'), og('b', 'Deneme', 'Kayıt', { tel: '905000000000' }), og('c', 'İrem Su', 'Şahin', { durum: 'pasif', tel: '905449876543', not: 'Annesi Şahin Hanım', kayitBasvuruId: 'f1' }), og('d', 'Özel', 'Dersli', { tel: '905551110000' })]);
        kur('egitmenler', [{ id: 'e0', ad: 'Fatih', basEgitmen: true }, { id: 'e1', ad: 'Sidar', ozelPayPct: 40 }, { id: 'e2', ad: 'Boş' }]);
        kur('siniflar', [{ id: 's1', ad: 'Fatih & Sidar Cuma 20.00', gun: 'Cuma', saat: '20:00', durum: 'aktif', egitmenId: 'e1', asistanPct: 50, donemBaslangic: '2026-11-13', acilisTarihi: '2026-11-13', kayitlar: [kay('a'), kay('b')], telafiler: [], iptalTarihleri: ['2026-12-11', '2027-01-08'] },
          { id: 's2', ad: 'Boş Sınıf', gun: 'Salı', saat: '19:00', durum: 'aktif', egitmenId: 'e0', donemBaslangic: '2026-12-01', acilisTarihi: '2026-12-01', kayitlar: [] }]);
        const od = (id, o, t, x) => ({ id, ogrenciId: o, sinifId: 's1', tarih: t, tutar: 2000, yontem: 'nakit', odTip: 'aylik', aylar: [id], zincirDevam: true, sinir4: true, olusturma: 1, not: '', ...x });
        kur('odemeler', [od('o1', 'a', '2026-11-13'), od('o2', 'a', '2026-12-18', { olusturma: 2 }), od('o3', 'c', '2026-11-13', { not: 'Şahin İrem Su elden verdi' })]);
        kur('ozelPaketler', [{ id: 'p1', ogrenciId: 'd', tutar: 5000, toplamSaat: 10, yapilanSaat: 3, aktif: true, tarih: '2026-12-01', yontem: 'nakit', egitmenIds: ['e1'], odemeler: [{ id: 'x1', tarih: '2026-12-01', tutar: 3000, yontem: 'nakit' }, { id: 'x2', tarih: '2026-12-10', tutar: 1000, yontem: 'kart' }] }, { id: 'p2', ogrenciId: 'd', tutar: 900, toplamSaat: 2, yapilanSaat: 0, aktif: true, tarih: '2026-12-20', yontem: 'nakit', egitmenIds: ['e0'] }]);
        const se = (id, t, x) => ({ id, ogrenciId: 'd', egitmenId: 'e1', paketId: 'p1', tarih: t, saat: '18:00', sure: 1.5, studyo: 1, ...x });
        kur('ozelSeanslar', [se('d1', '2026-12-05', { dusuldu: true, dusumler: [{ paketId: 'p1', saat: 1.5 }] }), se('d2', '2026-12-12', { dusuldu: true, dusumler: [{ paketId: 'p1', saat: 1.5 }] }), se('d3', '2026-12-30'), se('d4', '2026-12-31', { paketId: 'p2', egitmenId: 'e0' })]);
        kur('yoklamalar', [{ id: 'y1', sinifId: 's1', ogrenciId: 'a', tarih: '2026-12-18', kaydeden: 'asistan', kaydedenId: 'as1' }]);
        kur('ogrenciGecmisi', [{ id: 'g1', ogrenciId: 'c', olay: 'ogrenci_eklendi', tarih: '2026-11-01', ozet: 'İrem Su Şahin', kullanici: 'sahin@x.com' }, { id: 'g2', ogrenciId: 'c', olay: 'tel_degisti', tarih: '2026-11-02', eskiDeger: '905449876543', yeniDeger: '0544 987 65 43' }, { id: 'g3', ogrenciId: 'c', olay: 'pasif', tarih: '2026-12-25', olusturma: 5 }]);
        kur('sinifGecmisi', [{ id: 'sg', sinifId: 's1', olay: 'x', tarih: '2026-11-01', ozet: 'İREM SU ŞAHİN eklendi' }]); kur('tatiller', [{ id: 't1', ad: 'Eski Tatil', tarih: '2026-11-20' }, { id: 't2', ad: 'Yılbaşı', tarih: '2027-01-01' }]);
        K.kayit_basvurulari = [{ id: 'f1', durum: 'onaylandi', ogrenciId: 'c', ogrenci: { ad: 'İrem Su', soyad: 'Şahin', tel: '5449876543', dogum: '1990-01-01', eposta: 'i@x.com', acil: 'Ayla 5551112233' }, kanit: { ip: '1.2.3.4', userAgent: 'UA', sunucuZamaniISO: 'z' }, olusturma: 1 }, { id: 'f2', durum: 'reddedildi', ogrenci: { ad: 'Sahte', soyad: 'Biri' }, olusturma: 2 }];
        K.kayit_linkleri = [{ id: 'l1', not: 'İrem Su Şahin için' }]; K.ogrenci_notlar = [{ id: 'm1', ogrenciId: 'c', ad: 'İrem Su Şahin', mesaj: 'Ben İrem' }]; K.ogrenci_hesaplar = [{ id: 'c', hash: 'h' }]; K.portal_oturum = [{ id: 'po', ogrenciId: 'c' }, { id: 'pe', egitmenId: 'e1' }]; K.portal_kilit = []; K.sifre_talepleri = [];
        K.onay_talepleri = [{ id: 'q1', tip: 'genel', islem: 'ogrenci_tasi', hedefAd: 'İrem Su Şahin', args: { ogId: 'c' }, satirlar: ['İrem taşınacak'], talepEden: 'x@y', durum: 'onaylandi' }]; K.asistan_hesaplar = [{ id: 'as1', ad: 'Ada', kullanici: 'ada' }, { id: 'as2', ad: 'Yeni', kullanici: 'yeni' }]; K.yoklama_log = [];
        K.yoneticiler = [{ id: 'u1', ad: 'İrina', email: 'i@x.com' }]; GIDER_AYARLARI = { kira: 0, basEgitmenPayPct: 30, grupKiraGecmisi: [{ tarih: '2026-01-01', tutar: 0 }], pratikKiraGecmisi: [], pratikIptalTarihleri: [], ozelKiraGecmisi: [], egOdemeler: {}, egOdemeTutarlari: {} }; GIDER_AYARLARI_YUKLENDI = true; K.ayarlar = [{ id: 'onayAyarlari', kapali: Object.fromEntries(ONAY_TURLER.map(x => [x.k, true])) }, { id: 'giderAyarlari' }]; ONAY_KAPALI_ONBELLEK = K.ayarlar[0].kapali; ONAY_LISTE = [];
      }, [dil, tema]);
      const bek = () => p.waitForTimeout(450);
      // Açık pencere: taşma, kesik yazı, düğme sığması, çevrilmemiş metin
      const ekran = async ad => { await bek(); if (resim) await p.screenshot({ path: `${resim}_${dil}_${ad}.png` });
        const r = await p.evaluate(() => { const u = [...document.querySelectorAll('.overlay.open')].pop() || document.querySelector('.page.active'), o = []; u.querySelectorAll('*').forEach(x => { if (x.closest('svg')) return; const q = x.getBoundingClientRect(); if (!q.width) return; if (q.right > innerWidth + 1 || q.left < -1) o.push('dışarıda ' + (x.id || x.className)); if (x.matches('button,.ipt-hap,.badge') && x.textContent.trim().length > 1) { const g = document.createRange(); g.selectNodeContents(x); const w = g.getBoundingClientRect(); if (w.width > q.width + 1 || w.height > 40) o.push('sığmıyor ' + x.textContent.trim()); } }); return { o: [...new Set(o)].slice(0, 4), m: u.innerText }; });
        es(ad + ' yerleşim', r.o, []); if (dil !== 'tr') { const m = (r.m.replace(/Işıl|Çelik|Şahin|İrem|Kayıt|Fatih & Sidar[^\n·]*|Boş( Sınıf)?|İrina|Özel Dersli|Yılbaşı|Eski Tatil|elden verdi|yanlış \S+|eğitmen gelmedi|[^\n]*\*{4}[^\n]*/g, '').match(/[^\n]*(?:[ğışİŞĞ]|Neden|İptal|Ders\b|Ödeme|Öğrenci|Pasif)[^\n]*/g) || []); es(ad + ' çeviri', m.slice(0, 3), []); } return r.m; };
      const neden = async (x = 'yanlış giriş') => { await p.fill('#nd-neden', x); await p.click('#nd-tamam'); await bek(); };
      const ek = () => p.evaluate(() => ({ od: K.odemeler.map(x => x.id), g: K.ogrenciGecmisi.filter(x => x.iptal).map(x => x.iptal.tur) }));

      // 1) Nedenler + Öğrenci/Sınıf Sil
      es('nedenler', await p.evaluate(() => ['a', 'b', 'c', 'd'].map(i => kullanimNedenleri('ogrenci', i).length).concat(['s1', 's2'].map(i => kullanimNedenleri('sinif', i).length), ['e1', 'e2'].map(i => kullanimNedenleri('egitmen', i).length), ['as1', 'as2'].map(i => kullanimNedenleri('asistan', i).length))), [2, 0, 2, 2, 2, 0, 3, 0, 1, 0]);
      await p.evaluate(() => veriSilAcGercek('ogrenci')); await ekran('ogrenci_sil');
      es('silinebilen üstte', await p.evaluate(() => [...document.querySelectorAll('#veri-sil-liste .th-satir')].map(x => x.classList.contains('th-kilit'))), [false, true, true, true]);
      await p.evaluate(() => veriSilSec('a')); await ekran('ogrenci_kilit'); es('kilitlide sil düğmesi yok', await p.evaluate(() => getComputedStyle(document.getElementById('veri-sil-btn')).display), 'none');
      await p.evaluate(() => { _VERI_SIL.id = 'a'; return veriSilOnayla(); }); es('kilitli silinmedi', await p.evaluate(() => K.ogrenciler.length), 4);
      await p.evaluate(() => closeModal('m-veri-sil')); await p.evaluate(() => veriSilAcGercek('sinif')); await ekran('sinif_sil'); await p.evaluate(() => closeModal('m-veri-sil'));

      // 2) Ödeme iptali: 2 paket (8 ders) → 1 paket. 13,20(tatil),27 Kas,4,11(iptal),18,25 Ara = 5 ders yapıldı
      const hak = () => p.evaluate(() => { const h = hesaplaKayit('a', 's1'); return h.hak > 0 ? h.hak : -(h.borc || 0); });
      const h0 = await hak(), beklenen = await p.evaluate(() => { const l = S.odemeler; S.odemeler = l.filter(x => x.id !== 'o2'); const h = hesaplaKayit('a', 's1'); S.odemeler = l; return h.hak > 0 ? h.hak : -(h.borc || 0); });
      es('hak 3', h0, 3); await p.evaluate(() => { openOdemeModal('a', 's1', 'o2'); }); await bek(); p.evaluate(() => { silOdeme(); }); await ekran('odeme_iptal');
      await p.click('#nd-tamam'); await bek(); es('nedensiz iptal olmaz', (await ek()).od.length, 3); await neden();
      es('ödeme iptal', await ek(), { od: ['o1', 'o3'], g: ['odeme'] }); es('iptalden sonra hak = eskiden silince çıkan', await hak(), beklenen);
      es('iptal kaydı bilgisi', await p.evaluate(() => { const g = K.ogrenciGecmisi.find(x => x.iptal); return [g.olay, g.iptal.neden, g.iptal.veri.tutar, g.iptal.veri.id, g.iptal.veri.iptalNeden || null]; }), ['odeme_iptal', 'yanlış giriş', 2000, 'o2', null]);
      await p.evaluate(() => { document.querySelectorAll('.onay-pop-ov').forEach(x => x.remove()); openOgDetay('a', 'odemeler'); }); await ekran('detay_iptal'); es('listede duruyor', await p.evaluate(() => document.querySelectorAll('#m-og-detay .ipt-satir').length), 1);
      await p.evaluate(() => { closeModal('m-og-detay'); openOdemeDetay('a', 's1'); }); await ekran('gecmis_iptal'); es('ödeme geçmişinde', await p.evaluate(() => document.querySelectorAll('#m-odeme-detay .ipt-satir').length), 1); await p.evaluate(() => closeModal('m-odeme-detay'));

      // 3) Özel ders ödemesi + başlamamış paket
      p.evaluate(() => { openOzelOdemeModal('p1'); ooSil('x2'); }); await ekran('taksit_iptal'); await neden();
      es('taksit', await p.evaluate(() => [ozelPaketOdenen(S.ozelPaketler[0]), K.ozelPaketler[0].odemeler.map(x => x.id), document.querySelectorAll('#oo-liste .ipt-satir').length]), [3000, ['x1'], 1]);
      p.evaluate(() => ooSil('x1')); await bek(); es('son taksit iptal edilmez', await p.evaluate(() => [K.ozelPaketler[0].odemeler.length, !!document.querySelector('#m-neden.open')]), [1, false]); await p.evaluate(() => closeModal('m-ozel-odeme'));
      p.evaluate(() => silOzelPaket('p1')); await bek(); es('başlamış paket iptal edilmez', await p.evaluate(() => !!document.querySelector('#m-neden.open')), false);
      p.evaluate(() => silOzelPaket('p2')); await ekran('paket_iptal'); await neden(); es('paket + planlı dersi', await p.evaluate(() => [K.ozelPaketler.map(x => x.id), K.ozelSeanslar.map(x => x.id), K.ogrenciGecmisi.filter(x => x.iptal).pop().iptal.dersler.length]), [['p1'], ['d1', 'd2', 'd3'], 1]);

      // 4) Geçmiş özel ders: ayar kapalı olsa da HER ZAMAN onay. Planlı ders eskisi gibi onaysız silinir
      await p.evaluate(() => openPaketDersler('p1')); await ekran('paket_dersler'); p.evaluate(() => dersKaydiSil('d2')); await ekran('ders_iptal'); await neden('eğitmen gelmedi');
      es('onay bekliyor, ders duruyor', await p.evaluate(() => { const q = K.onay_talepleri.filter(x => x.durum === 'bekliyor'); return [q.length, q[0].islem, K.ozelSeanslar.length, K.ozelPaketler[0].yapilanSaat]; }), [1, 'ozel_ders_iptal', 3, 3]);
      await p.evaluate(() => { document.querySelectorAll('.onay-pop-ov').forEach(x => x.remove()); otSeansDetay('d2'); }); await ekran('ders_bekliyor'); await p.evaluate(() => closeModal('m-seans-detay'));
      p.evaluate(() => otSeansSil('d2')); await bek(); es('ikinci talep açılmaz', await p.evaluate(() => !!document.querySelector('#m-neden.open')), false);
      const qid = await p.evaluate(() => K.onay_talepleri.find(x => x.durum === 'bekliyor').id); await p.evaluate(q => onayKarar(q, 'onayla'), qid); es('kendi isteğini onaylayamaz', await p.evaluate(() => K.ozelSeanslar.length), 3);
      const kart = await p.evaluate(() => { const d = document.createElement('div'); onayKendiEposta = () => 'irina@x'; d.innerHTML = onayKartHtml(K.onay_talepleri.find(x => x.durum === 'bekliyor'), true); return d.textContent; }); ok(!/onay_i_/.test(kart) && /eğitmen gelmedi/.test(kart), dil + ' onay kartı ' + kart);
      await p.evaluate(q => onayKarar(q, 'onayla'), qid); es('onaylanınca saat döner', await p.evaluate(() => [K.ozelSeanslar.map(x => x.id), K.ozelPaketler[0].yapilanSaat, K.onay_talepleri.find(x => x.islem === 'ozel_ders_iptal').durum]), [['d1', 'd3'], 1.5, 'onaylandi']);
      await p.evaluate(() => { onayKendiEposta = () => 'fatih@x'; document.querySelectorAll('.overlay.open').forEach(x => x.classList.remove('open')); openPaketDersler('p1'); }); await ekran('dersler_iptalli'); es('iptal ders listede', await p.evaluate(() => document.querySelectorAll('#m-paket-dersler .ipt-satir').length), 1); await p.evaluate(() => closeModal('m-paket-dersler'));
      await p.evaluate(() => otSeansSil('d3')); await bek(); es('planlı ders: normal onay penceresi', await p.evaluate(() => [!!document.querySelector('#m-confirm.open'), !!document.querySelector('#m-neden.open')]), [true, false]); await p.evaluate(() => closeModal('m-confirm'));

      // 5) Geçmiş tatil / ders iptali: yalnız sahip + neden; gelecek eskisi gibi
      await p.evaluate(() => { YETKI_SAHIP_MI = false; return tatilSil('t1'); }); es('yönetici geçmişi kaldıramaz', await p.evaluate(() => K.tatiller.length), 2);
      p.evaluate(() => { YETKI_SAHIP_MI = true; tatilSil('t1'); }); await ekran('tatil_iptal'); await neden(); await p.evaluate(() => tatilSil('t2')); es('tatil', await p.evaluate(() => K.tatiller.length), 0);
      await p.evaluate(() => dersIptalKaldir('s1', '2026-12-11')); await bek(); es('geçmiş ders iptali sahip dahil kaldırılmaz', await p.evaluate(() => [K.siniflar[0].iptalTarihleri.length, !!document.querySelector('#m-neden.open')]), [2, false]); await p.evaluate(() => dersIptalKaldir('s1', '2027-01-08')); await bek(); es('gelecek iptalde neden sorulmaz', await p.evaluate(() => [K.siniflar[0].iptalTarihleri, !!document.querySelector('#m-confirm.open')]), [['2026-12-11', '2027-01-08'], true]); await p.evaluate(() => closeModal('m-confirm'));
      es('geçmiş kayıtların izi', await p.evaluate(() => K.onay_talepleri.filter(x => x.islem === 'kayit_silindi').length), 1);

      // 6) Tehlikeli İşlemler listeleri
      for (const [t, kilit, sil] of [['egitmen', [false, true, true], 'egitmenler'], ['asistan', [false, true], 'asistan_hesaplar'], ['form', [false, true], 'kayit_basvurulari']]) {
        await p.evaluate(x => skSilAc(x), t); await ekran('sil_' + t); es(t + ' kilit', await p.evaluate(() => [...document.querySelectorAll('#th-liste .th-satir')].map(x => x.classList.contains('th-kilit'))), kilit);
        const once = await p.evaluate(c => K[c].length, sil); await p.evaluate(() => skSec(1)); await bek(); es(t + ' kilitli sorulmaz', await p.evaluate(() => !!document.querySelector('#m-confirm.open')), false);
        await p.evaluate(() => skSec(0)); await bek(); await p.click('#confirm-ok'); await bek(); es(t + ' silindi', await p.evaluate(c => K[c].length, sil), once - 1); await p.evaluate(() => closeModal('m-th-sec')); }
      await p.evaluate(() => skSilAc('dans')); await ekran('sil_dans'); await p.evaluate(() => closeModal('m-th-sec'));

      // 7) Eğitmen pasife: engel → kapanan sınıfın borcu → ödendi. s1: 13 Kas dönemi 2.000 ₺'nin payı; 11 Ara dönemi bitmedi
      await p.evaluate(() => egitmenPasifAc('e1')); await ekran('eg_engel'); es('açık sınıf + paket engeli', await p.evaluate(() => [document.querySelectorAll('#ep-icerik .engel').length, !!document.getElementById('ep-tamam')]), [2, false]);
      es('başka eğitmene verirken borç engeli', await p.evaluate(() => egOdemeBekleyenler().filter(x => x.siId === 's1').length > 0), true);
      await p.evaluate(() => { closeModal('m-eg-pasif'); const o = { id: 'o4', ogrenciId: 'a', sinifId: 's1', tarih: '2026-12-18', tutar: 2000, yontem: 'nakit', odTip: 'aylik', aylar: ['z'], zincirDevam: true, sinir4: true, olusturma: 3 }; S.odemeler.push(o); K.odemeler.push(o); });
      const acik = await p.evaluate(() => JSON.stringify(egOdemeBekleyenler().map(x => [x.siId, x.idx, x.kisiler[0].tutar])));
      await p.evaluate(() => { Object.assign(S.siniflar[0], { durum: 'pasif', kapanisTarihi: '2026-12-26' }); }); es('kapanınca borç uyarıda kalır', await p.evaluate(() => JSON.stringify(egOdemeBekleyenler().map(x => [x.siId, x.idx, x.kisiler[0].tutar]))), acik);
      es('eski kapanan sınıf uyarı vermez', await p.evaluate(() => { S.siniflar[0].kapanisTarihi = '2026-12-20'; const x = egOdemeBekleyenler().length; S.siniflar[0].kapanisTarihi = '2026-12-26'; return x; }), 0);
      await p.evaluate(() => egBekleyenPopupAc()); await ekran('eg_borc'); es('kapalı sınıfta Ödendi düğmesi', await p.evaluate(() => document.querySelectorAll('#eg-pp-icerik .btn-green').length > 0), true); await p.evaluate(() => closeModal('m-eg-bekleyen'));
      await p.evaluate(() => { S.ozelPaketler[0].yapilanSaat = 10; S.ozelSeanslar = S.ozelSeanslar.filter(x => x.id !== 'd3'); S_RAW.ozelSeanslar = S.ozelSeanslar; return egitmenPasifAc('e1'); }); await ekran('eg_alacak');
      const al = await p.evaluate(() => egitmenAlacak('e1').map(x => [x.idx, x.surer, x.tutar])); // 1. dönem: 13,27 Kas (+tatil kalktı: 20 Kas), 4 Ara = 4 ders; iki öğrenci (a, c) 4.000 → 2.000. 2. dönem: 11 Ara iptal (kaldırılamaz), 18,25 Ara verildi, 4 dersin 2'si 1.000 → 500
      es('alacak', al, [[0, false, 2000], [1, true, 500]]); es('kutu işaretlenmeden kapalı', await p.evaluate(() => document.getElementById('ep-tamam').disabled), true);
      await p.click('#ep-ozel'); await p.click('#ep-tamam'); await bek(); es('pasife alındı', await p.evaluate(() => [K.egitmenler.find(x => x.id === 'e1').durum, Object.keys(GIDER_AYARLARI.egOdemeler), Object.values(GIDER_AYARLARI.egOdemeTutarlari), egOdemeBekleyenler().length, K.portal_oturum.map(x => x.id)]), ['pasif', ['s1|0|e1', 's1|1|e1'], [2000, 500], 0, ['po']]);
      es('yeni sınıfta seçilemez, kendi eski sınıfında görünür', await p.evaluate(() => { const v = i => [...document.querySelectorAll('#' + i + ' option')].some(o => o.value === 'e1'); openSinifModal(); const a = v('si-egitmen'); openSinifModal('s1'); const b = v('si-egitmen'); closeModal('m-sinif'); return [a, b]; }), [false, true]);
      es('tek baş eğitmen', await p.evaluate(async () => { S.siniflar[1].durum = 'pasif'; await egitmenPasifAc('e0'); const x = !!document.getElementById('ep-tamam'); closeModal('m-eg-pasif'); return x; }), false);
      await p.evaluate(() => { EGL_ACIK.add('e1'); showPage('egitmenler'); renderEgitmenlerSayfa(); }); await ekran('egitmenler');

      // 8) Yıldızlama: kalan izi arayan tarama
      await p.evaluate(() => { veriSilAcGercek('ogrenci'); veriSilSec('c'); }); await ekran('yildiz_dugme'); await p.evaluate(() => ogrenciYildizla('c')); await ekran('yildiz_onay'); await p.evaluate(() => closeModal('m-sifre-onay'));
      const tutar0 = await p.evaluate(() => S.odemeler.reduce((a, x) => a + x.tutar, 0)); await p.evaluate(() => yildizUygula(S.ogrenciler.find(x => x.id === 'c')));
      es('yıldızlı', await p.evaluate(() => { const o = K.ogrenciler.find(x => x.id === 'c'); return [o.ad, o.soyad, o.tel, o.not]; }), ['İ****', 'Ş****', '0544 *** ** **', '']);
      es('hiçbir belgede ad/numara kalmadı', await p.evaluate(() => Object.entries(K).flatMap(([c, L]) => L.filter(x => /irem|şahin|987\s?65|1990-01|i@x\.com.*Sah|1\.2\.3\.4/i.test(JSON.stringify(x).replace(/\b1[78]\d{11}\b/g, '') /* saat damgası numara sanılmasın */.toLocaleLowerCase('tr-TR')) && c !== 'yoneticiler').map(x => c + '/' + x.id))), []);
      es('yöneticinin e-postası ve tutarlar aynı', await p.evaluate(() => [K.ogrenciGecmisi.find(x => x.id === 'g1').kullanici, S.odemeler.reduce((a, x) => a + x.tutar, 0), K.ogrenci_hesaplar.length, K.portal_oturum.length, K.kayit_linkleri.length]), ['sahin@x.com', tutar0, 0, 0, 0]);
      await p.evaluate(() => toggleOgrenciDurum('c')); es('yıldızlı aktife alınmaz', await p.evaluate(() => S.ogrenciler.find(x => x.id === 'c').durum), 'pasif'); es('kalan dersi olan yıldızlanmaz', await p.evaluate(() => { S.ogrenciler.find(x => x.id === 'a').durum = 'pasif'; ogrenciYildizla('a'); S.ogrenciler.find(x => x.id === 'a').durum = 'aktif'; return !!document.querySelector('#m-sifre-onay.open'); }), false);

      // 9) Yönetici erişimi
      await p.evaluate(async () => { AUTH.refresh = 'x'; await kullaniciListele(); const k = document.getElementById('kullanici-liste'); kullaniciErisim('u1'); }); await ekran('erisim'); await p.click('#confirm-ok'); await bek(); es('erişim kapalı, kayıt duruyor', await p.evaluate(() => [K.yoneticiler[0].kapali, K.yoneticiler.length]), [true, 1]);
      es('yedekten geri yükleme yalnız sahip', await p.evaluate(() => { YETKI_SAHIP_MI = false; const i = { value: 'x', files: [] }; geriYukle(i); YETKI_SAHIP_MI = true; return i.value; }), '');
      H.push(...p.hatalar.map(x => `  ✗ ${dil} sayfa hatası ${x}`)); await p.context().close();
    }
  } catch (x) { H.push('  ✗ test yarıda kaldı: ' + String(x.stack).slice(0, 500)); } finally { await b.close(); }
  return { hatalar: H, ozet: n + ' denetim' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html', resim: process.argv[3] }).then(r => { console.log(r.ozet + '\n' + r.hatalar.join('\n')); process.exit(r.hatalar.length ? 1 : 0); });
