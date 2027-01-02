/* Veri Kontrolü: ödeme ve dönem denetimleri (hiçbir şeyi değiştirmez) */
import { S } from '../cekirdek/durum.js';
import { sinifGunNo } from '../hesap/sinif-gunleri.js';
import { ogAsistanMi } from '../ogrenci/ogrenci-bilgi.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';
import { L3, t } from '../dil/ceviri.js';
import { formatDate, formatDateTamYil } from '../cekirdek/tarih.js';
import { txCevir } from '../dil/otomatik-ceviri.js';
import { belirliAnda } from '../cekirdek/saat.js';
import { ogAd } from './hak-denetimleri.js';
import { ogDonemNo } from '../hesap/ogrenci-donemleri.js';
import { egTutarFarklari } from '../hesap/egitmen-odemesi.js';
import { egFarkMetin } from '../rapor/egitmen-odemeleri.js';

// İlk ödemesi ders gününden farklı güne girilenler
export function ilkOdemeGunuDenetimi(r, _zincirMap) {
  // İlk (en eski) paket ödemesinin haftanın günü sınıf gününden farklı olanlar
  S.siniflar.forEach(si => {
    if ((si.durum || 'aktif') === 'pasif') return;
    const gn = sinifGunNo(si);
    if (gn < 0) return;
    (si.kayitlar || [])
      .filter((k, i, a) => a.findIndex(x => x.ogrenciId === k.ogrenciId) === i)
      .forEach(k => {
        const o = S.ogrenciler.find(x => x.id === k.ogrenciId);
        if (!o || (o.durum || 'aktif') !== 'aktif' || ogAsistanMi(o)) return;
        const ods = S.odemeler
          .filter(x => x.ogrenciId === k.ogrenciId && x.sinifId === si.id && x.odTip !== 'tekders' && x.tarih)
          .sort((x, y) => x.tarih.localeCompare(y.tarih));
        if (!ods.length) return;
        const d = new Date(ods[0].tarih + 'T00:00:00');
        if (isNaN(d.getTime()) || d.getDay() === gn) return;
        /** @param {Date} dt */
        const gunAd = dt => dt.toLocaleDateString('tr-TR', { weekday: 'long' });
        // Haftayı Pazartesi'den başlatıp ödeme gününü sınıf gününe göre "önce/sonra" ayır
        const _odG = (d.getDay() + 6) % 7,
          _snG = (gn + 6) % 7;
        let _hak = null;
        try {
          const _h = hesaplaKayit(k.ogrenciId, si.id);
          _hak = _h ? _h.hak : null;
        } catch (e) {}
        const _devam = _hak == null || _hak > 0; // paketi henüz bitmemiş mi
        let _ek = '';
        // Bu liste İLK ödemeleri kapsar (öncesinde paket yok). Ödemeden önceki son ders günü paketten düşülmez; öğrenci o derse girdiyse hak FAZLA görünür.
        const _pg = new Date(d);
        do {
          _pg.setDate(_pg.getDate() - 1);
        } while (_pg.getDay() !== gn);
        const _pgS =
          _pg.getFullYear() +
          '-' +
          String(_pg.getMonth() + 1).padStart(2, '0') +
          '-' +
          String(_pg.getDate()).padStart(2, '0');
        const _yon =
          _odG < _snG
            ? L3('Ödeme ders gününden ÖNCE', 'Payment is BEFORE the lesson day', 'Платёж ДО дня занятий')
            : L3('Ödeme ders gününden SONRA', 'Payment is AFTER the lesson day', 'Платёж ПОСЛЕ дня занятий');
        const _tatil = (S.tatiller || []).some(x => x.tarih === _pgS) || (si.iptalTarihleri || []).includes(_pgS);
        if (!_devam)
          _ek =
            ' · ' +
            _yon +
            L3(
              '; paketi bitmiş, etkisi kalmamış.',
              '; the package has ended and no effect remains.',
              '; пакет завершён, влияния не осталось.'
            );
        else if (si.acilisTarihi && _pgS < si.acilisTarihi)
          _ek =
            ' · ' +
            _yon +
            L3(
              '; önceki ders günü (' + formatDate(_pgS) + ') sınıf açılmadan önce, fark yok.',
              '; the previous lesson day (' + formatDate(_pgS) + ') is before the class opened, no difference.',
              '; предыдущий день занятий (' + formatDate(_pgS) + ') был до открытия класса, разницы нет.'
            );
        else if (_tatil)
          _ek =
            ' · ' +
            _yon +
            L3(
              '; önceki ders günü (' + formatDate(_pgS) + ') tatil/iptal, fark yok.',
              '; the previous lesson day (' + formatDate(_pgS) + ') is a holiday/cancelled, no difference.',
              '; предыдущий день занятий (' + formatDate(_pgS) + ') — праздник/отмена, разницы нет.'
            );
        else if ((S.yoklamalar || []).some(y => y.sinifId === si.id && y.ogrenciId === k.ogrenciId && y.tarih === _pgS))
          _ek =
            ' · ' +
            _yon +
            L3(
              '. ⚠ Önceki ders günü (' +
                formatDate(_pgS) +
                ') yoklamada GELDİ görünüyor ama paketten düşülmedi → ders hakkı 1 FAZLA görünüyor.',
              '. ⚠ The previous lesson day (' +
                formatDate(_pgS) +
                ') shows ATTENDED in the roll call but was not deducted from the package → the lesson balance shows 1 too MANY.',
              '. ⚠ Предыдущий день занятий (' +
                formatDate(_pgS) +
                ') отмечен в журнале как ПРИШЁЛ, но не списан из пакета → остаток занятий показан на 1 БОЛЬШЕ.'
            );
        else
          _ek =
            ' · ' +
            _yon +
            L3(
              '. ℹ Önceki ders günü (' +
                formatDate(_pgS) +
                ') için geldi kaydı yok; o derse ödemeden girdiyse ders hakkı 1 FAZLA görünür.',
              '. ℹ There is no attendance record for the previous lesson day (' +
                formatDate(_pgS) +
                '); if the student attended it before paying, the lesson balance shows 1 too MANY.',
              '. ℹ Для предыдущего дня занятий (' +
                formatDate(_pgS) +
                ') нет отметки о посещении; если ученик был на нём до оплаты, остаток занятий показан на 1 БОЛЬШЕ.'
            );
        const _zf = _zincirMap[k.ogrenciId + '|' + si.id];
        _ek += _zf
          ? ' · ' +
            L3(
              '⚠ Sonraki ödemelerde de fark var (bkz. aşağıdaki "Eski kuralla hesaplanan ödeme" maddesi).',
              '⚠ There is also a difference in later payments (see the "Payment calculated with the old rule" item below).',
              '⚠ В последующих платежах тоже есть разница (см. пункт «Платёж, рассчитанный по старому правилу» ниже).'
            )
          : ' · ' +
            L3(
              'Sonraki ödemelerde fark yok.',
              'No difference in later payments.',
              'В последующих платежах различий нет.'
            );
        r.ilkOdemeGun.push({
          ad: ((o.ad || '') + ' ' + (o.soyad || '')).trim(),
          sinif: si.ad,
          not:
            'ilk ödeme ' +
            formatDateTamYil(ods[0].tarih) +
            ' ' +
            txCevir(gunAd(d)) +
            ' · sınıf günü ' +
            txCevir(si.gun || '?') +
            _ek
        });
      });
  });
}
// Dondurulmuşken taşınan kayıtlar
export function tasinmisDonukDenetimi(r) {
  // Dondurulmuş görünen ama bu sınıfta 'dondur' olayı olmayan kayıtlar (dondurulmuşken taşınanlar):
  // dondurma işlemediği için ders hakkı yanıyor olabilir. Bilgi amaçlı, veriye dokunulmaz.
  S.siniflar.forEach(si => {
    if ((si.durum || 'aktif') === 'pasif') return;
    (si.kayitlar || []).forEach(k => {
      if (!k.donduruldu) return;
      const o = S.ogrenciler.find(x => x.id === k.ogrenciId);
      if (!o || (o.durum || 'aktif') !== 'aktif') return;
      const olaylar = S.ogrenciGecmisi.filter(g => g.ogrenciId === k.ogrenciId && g.sinifId === si.id);
      if (olaylar.some(g => g.olay === 'dondur')) return;
      const gir = olaylar.filter(g => g.olay === 'giris' && g.tarih).sort((x, y) => y.tarih.localeCompare(x.tarih))[0];
      let simdi = null,
        tasimada = null;
      try {
        const h = hesaplaKayit(k.ogrenciId, si.id);
        simdi = h ? h.hak : null;
      } catch (e) {}
      if (gir) {
        try {
          const h = belirliAnda(gir.tarih + 'T00:00:00', () => hesaplaKayit(k.ogrenciId, si.id));
          tasimada = h ? h.hak : null;
        } catch (e) {}
      }
      r.tasinmisDonuk.push({
        ad: ((o.ad || '') + ' ' + (o.soyad || '')).trim(),
        sinif: si.ad,
        islem: gir ? "tasinmisDonukDuzelt('" + k.ogrenciId + "','" + si.id + "','" + gir.tarih + "')" : '',
        islemEtiket: 'Dondurmayı taşıma gününe işle',
        not:
          (gir
            ? 'taşındı ' +
              formatDateTamYil(gir.tarih) +
              ' · taşındığında yaklaşık ' +
              (tasimada == null ? '?' : tasimada) +
              ' ders'
            : 'sınıfa giriş kaydı yok') +
          ' · şimdi ' +
          (simdi == null ? '?' : simdi) +
          ' ders'
      });
    });
  });
}
// Aynı dönemi kapsayan birden çok ödeme
export function tekrarDonemDenetimi(r) {
  // aynı öğrenci+sınıf için aynı dönem anahtarı birden fazla ödemede (ya da aynı ödemede iki kez)
  const grup = {};
  S.odemeler.forEach(od => {
    if (od.ogrenciId && od.sinifId)
      (grup[od.ogrenciId + '|' + od.sinifId] = grup[od.ogrenciId + '|' + od.sinifId] || []).push(od);
  });
  // Geçmiş kaydı olmayan eski taşımalar: öğrenci şu an başka bir sınıfta kayıtlı ve orada, bu sınıftaki son ödemesinden SONRA/AYNI günde ödemesi var
  /** @param {string} ogId @param {string} siId @param {Odeme[]} ods */
  const _baskaSinifaGecmis = (ogId, siId, ods) => {
    const son =
      ods
        .map(x => x.tarih)
        .filter(Boolean)
        .sort()
        .pop() || '';
    return S.siniflar.some(
      s2 =>
        s2.id !== siId &&
        (s2.kayitlar || []).some(k => k.ogrenciId === ogId) &&
        (S.odemeler.some(x => x.ogrenciId === ogId && x.sinifId === s2.id && (x.tarih || '') >= son) ||
          (S.ogrenciGecmisi || []).some(
            e => e.ogrenciId === ogId && e.olay === 'giris' && e.sinifId === s2.id && (e.tarih || '') >= son
          ))
    );
  };
  Object.keys(grup).forEach(g => {
    const [ogId, siId] = g.split('|');
    const si = S.siniflar.find(x => x.id === siId);
    const harita = {};
    grup[g].forEach((/** @type {Odeme} */ od) =>
      (od.aylar || []).forEach((/** @type {string} */ a) => {
        (harita[a] = harita[a] || []).push(od.tarih || '?');
      })
    );
    const cift = Object.keys(harita).filter(a => harita[a].length > 1);
    if (cift.length)
      r.tekrarDonem.push({
        ad: ogAd(ogId),
        sinif: si ? si.ad : '(silinmiş sınıf)',
        not: cift
          .map(
            a =>
              ogDonemNo(a, ogId, siId) +
              ' (' +
              harita[a].map((/** @type {string} */ t) => formatDate(t)).join(' + ') +
              ')'
          )
          .join(', ')
      });
    if (
      si &&
      !(si.kayitlar || []).some(k => k.ogrenciId === ogId) &&
      !(S.ogrenciGecmisi || []).some(
        e =>
          e.ogrenciId === ogId &&
          e.olay === 'cikis' &&
          (e.sinifId === siId || (!e.sinifId && e.sinifAdi && e.sinifAdi === si.ad))
      ) &&
      !_baskaSinifaGecmis(ogId, siId, grup[g]) &&
      S.ogrenciler.some(o => o.id === ogId && (o.durum || 'aktif') === 'aktif')
    )
      r.kayitsizOdeme.push({ ad: ogAd(ogId), sinif: si.ad, not: grup[g].length + ' ödeme var, sınıfta kaydı yok' });
  });
}
// Sonradan değişen eğitmen tutarları
export function egitmenTutarDenetimi(r) {
  try {
    egTutarFarklari().forEach(f =>
      r.egTutar.push({ ad: f.ad, sinif: f.siAd + ' · ' + (f.idx + 1) + '. dönem', not: egFarkMetin(f) })
    );
  } catch (e) {}
}
