import { S } from '../cekirdek/durum.js';
import { ayDevamMi, bugunTarih } from '../cekirdek/tarih.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { egTutarFarklari } from '../hesap/egitmen-odemesi.js';
import { pratikCumartesileri, sinifAcikGun } from '../hesap/gider-bolusumu.js';
import { sinifDonemPayHesapla } from '../hesap/hak-edis.js';
import { pratikCumartesiSayisi, pratikKiraTarihte, sinifKiraTarihte } from '../hesap/kira.js';
import { egDonemIndex, egGuncelDonemIndex } from '../hesap/sinif-donemleri.js';
import { egFarkMetin, egSatirSinif, egSatirTik } from './egitmen-odemeleri.js';
import { egEsc } from '../ortak/metin.js';

// Eksi stüdyo kârının nedeni: gelir kira+pratiğe mi yetmedi, yoksa eğitmen ödemesi (4 haftalık dönem) mi eksiye düşürdü
/** @param {PayDagilimi} d */
export function zararNotu(d) {
  const gider = d.kira + d.pratikPay + (d.bolunenPay || 0),
    f = (/** @type {number} */ x) => Math.round(x).toLocaleString(LC()) + ' ₺';
  if (d.sinifGelir < gider) {
    // giren para kira+pratiğe yetmedi: ders ücretleri (hak ediş) karşılıyorsa zarar değil, ödeme zamanı farkı
    const a = f(gider - d.sinifGelir),
      h = f(d.hakedis || 0);
    return (
      L3(
        'Bu ay giren para kira ve pratiğe ' + a + ' yetmedi.',
        'Money in this month was ' + a + ' short of rent and practice.',
        'Поступлений за месяц не хватило на аренду и практику: ' + a + '.'
      ) +
      ' ' +
      ((d.hakedis || 0) >= gider
        ? L3(
            'Zarar değildir: bu ayki derslerin ücreti (' + h + ') giderleri karşılıyor.',
            "Not a loss: fees for this month's lessons (" + h + ') cover the costs.',
            'Это не убыток: оплата уроков месяца (' + h + ') покрывает расходы.'
          )
        : L3(
            'Bu ayki derslerin ücreti ' + h + '.',
            "Fees for this month's lessons: " + h + '.',
            'Оплата уроков месяца: ' + h + '.'
          ) +
          (ayDevamMi(/** @type {Ay} */ (d.donemIdx))
            ? ' ' +
              L3(
                'Ay bitmedi, yeni ödemelerle değişir.',
                'The month is not over; new payments will change this.',
                'Месяц не закончен, новые платежи изменят сумму.'
              )
            : ''))
    );
  }
  const n = (-d.basEgitmenKar).toLocaleString(LC()) + ' ₺';
  return L3(
    '(' + n + ' önceki aylarda giren paradan karşılandı)',
    '(' + n + ' covered by money received in earlier months)',
    '(' + n + ' покрыто деньгами прошлых месяцев)'
  );
}
// Pratik payının hesabı: '(43.200 ÷ 9 sınıf)'; sınıflar farklı gün açık kaldıysa '(43.200 × 31 ÷ 251 gün)'. Tutarı tam vermeyen açıklama yazılmaz
/** @param {Sinif} si @param {Date} bas @param {Date} bit @param {number} toplam @param {number} pay */
export function pratikHesapNot(si, bas, bit, toplam, pay) {
  const f = (/** @type {number} */ n) => n.toLocaleString(LC()),
    yaz = (/** @type {string} */ x) => ' <small>(' + f(Math.round(toplam)) + ' ' + x + ')</small>',
    tut = (/** @type {number} */ n) => Math.abs(n - pay) <= 1.01;
  if (!(toplam > 0) || !(pay > 0)) return '';
  {
    // '(3 Cumartesi × 8.400 ÷ 6 sınıf + 1 Cumartesi × 8.400 ÷ 7 sınıf)'
    const L = pratikCumartesileri(si, bas, bit),
      c = toplam / (L.length || 1),
      g = [];
    L.filter(x => x.ben).forEach(x => {
      const q = g.find(y => y.n === x.n);
      if (q) q.k++;
      else g.push({ n: x.n, k: 1 });
    });
    if (g.length && tut(g.reduce((a, x) => a + (x.k * c) / x.n, 0)))
      return (
        ' <small style="white-space:normal;">(' +
        g
          .map(
            (x, i) =>
              '<span style="white-space:nowrap;">' +
              (i ? '+ ' : '') +
              x.k +
              ' ' +
              L3('Cumartesi', x.k === 1 ? 'Saturday' : 'Saturdays', 'суб.') +
              ' × ' +
              f(Math.round(c)) +
              ' ÷ ' +
              x.n +
              ' ' +
              L3('sınıf', x.n === 1 ? 'class' : 'classes', 'гр.') +
              (i === g.length - 1 ? ')' : '') +
              '</span>'
          )
          .join(' ') +
        '</small>'
      );
  }
  const w = S.siniflar.map(c => ({ id: c.id, g: sinifAcikGun(c, bas, bit) })).filter(x => x.g > 0),
    sg = w.reduce((a, x) => a + x.g, 0),
    ben = (w.find(x => x.id === si.id) || {}).g || 0;
  /** @param {unknown} n */
  const bolum = n => '÷ ' + n + ' ' + L3('sınıf', n === 1 ? 'class' : 'classes', 'гр.');
  if (w.length && w.every(x => x.g === w[0].g) && tut(toplam / w.length)) return yaz(bolum(w.length));
  if (ben && tut((toplam * ben) / sg)) return yaz('× ' + ben + ' ÷ ' + f(sg) + ' ' + L3('gün', 'days', 'дн.'));
  const a = S.siniflar.filter(s => (s.durum || 'aktif') !== 'pasif').length;
  return a && tut(toplam / a) ? yaz(bolum(a)) : '';
}
/** @param {string} ad @param {number} tutar @param {boolean} [toplam] */
export function hesapSatir(ad, tutar, toplam) {
  // Sınıf Detayları hesap satırı: ad solda, tutar sağda
  const n = Math.round(tutar || 0);
  return `<div class="gider-satir hs-satir${toplam ? ' hs-top' : ''}"><span>${ad}</span><b${n < 0 ? ' style="color:var(--sr-neg);"' : ''}>${(n < 0 ? '−' : '') + Math.abs(n).toLocaleString(LC())} ₺</b></div>`;
}
// Dönemde eğitmene henüz pay çıkmıyorsa: ne toplandı, giderleri karşılamak için ne kadar daha gerekiyor (kutu gizlenince para kaybolmuş sanılıyordu)
/** @param {Sinif} si @param {number} idx @param {PayDagilimi} d @param {number} aylikKira */
function egPayYokHtml(si, idx, d, aylikKira) {
  /** @param {Date} x */
  const tarih = x =>
    x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  const fmt = (/** @type {Date} */ x) => x.toLocaleDateString(LC(), { day: 'numeric', month: 'long' }),
    tl = (/** @type {number} */ n) => Math.round(n).toLocaleString(LC()) + ' ₺';
  const bas = d.donemAralik.bas,
    bitis = d.donemAralik.bitis,
    bugun = bugunTarih(),
    bitti = tarih(bitis) < bugun;
  const eksik = d.kira + d.pratikPay + (d.bolunenPay || 0) - d.sinifGelir;
  if (!(eksik > 0) || (si.durum || 'aktif') === 'pasif' || (tarih(bas) > bugun && !d.sinifGelir)) return ''; // başlamamış ve ödemesi olmayan dönem yazılmaz
  const g = tl(d.sinifGelir),
    e = tl(eksik),
    p = pratikKiraTarihte(tarih(bas));
  const not = bitti
    ? L3(
        'Bu dönem için ' + g + ' toplandı. Giderleri karşılamaya ' + e + ' yetmedi, eğitmen payı çıkmadı.',
        'Collected for this period: ' + g + '. This was ' + e + ' short of the costs, so there is no instructor share.',
        'За период собрано ' + g + '. До покрытия расходов не хватило ' + e + ', доли преподавателя нет.'
      )
    : L3(
        'Şu ana kadar ' +
          g +
          ' toplandı. Giderleri karşılamak için ' +
          e +
          ' daha gerekiyor, üstü eğitmen payına ayrılır.',
        'Collected so far: ' +
          g +
          '. Another ' +
          e +
          ' is needed to cover the costs; the instructor share comes from what is above that.',
        'Пока собрано ' +
          g +
          '. Для покрытия расходов нужно ещё ' +
          e +
          ', доля преподавателя считается из суммы сверх этого.'
      );
  return `<div class="hs-kutu hs-payyok"><div class="hs-bas">${L3('Eğitmen Hak Edişi', 'Instructor Earnings', 'Заработок преподавателей')}</div><div class="hs-alt">${L3(idx + 1 + '. Dönem', 'Period ' + (idx + 1), 'Период ' + (idx + 1))} · ${fmt(bas)} – ${fmt(bitis)}</div>
      ${hesapSatir(L3('Toplanan Ders Ücreti', 'Lesson Fees Collected', 'Собрано за уроки'), d.sinifGelir)}
      ${hesapSatir(t('kira') + ' <small>(' + aylikKira.toLocaleString(LC()) + ' × 12 ÷ 13)</small>', -d.kira)}
      ${d.pratikPay > 0 ? hesapSatir(t('x_pratik_kira_payi') + pratikHesapNot(si, bas, bitis, (p.saat || 0) * (p.saatlikUcret || 0) * pratikCumartesiSayisi(bas, bitis), d.pratikPay), -d.pratikPay) : ''}
      ${(d.bolunenKalemler || []).map(k => hesapSatir(egEsc(k.ad), -k.tutar)).join('')}
      ${hesapSatir(L3('Eğitmen Payı', 'Instructor Share', 'Доля преподавателя'), 0, true)}
      <div class="hs-not">${not}</div></div>`;
}
/** @param {Sinif} si @param {string} ay */
export function egDonemBlokHtml(si, ay) {
  const eg1 = S.egitmenler.find(e => e.id === si.egitmenId),
    eg2 = S.egitmenler.find(e => e.id === si.egitmen2Id);
  const asist = [eg1, eg2].filter((e, i) => e && !e.basEgitmen && (i === 0 || (si.asistan2Pct || 0) > 0));
  if (!asist.length) return '';
  const [y, m] = ay.split('-').map(Number);
  /** @param {Date} x */
  const ds = x =>
    x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  const i1 = Math.max(0, egDonemIndex(si, ds(new Date(y, m - 1, 1))) - 1),
    i2 = Math.max(0, egDonemIndex(si, ds(new Date(y, m, 0))));
  const aktifSay = S.siniflar.filter(s => (s.durum || 'aktif') !== 'pasif').length;
  /** @param {Date} dt */
  const fmt = dt => dt.toLocaleDateString(LC(), { day: 'numeric', month: 'long' });
  let cikti = '';
  for (let idx = i1; idx <= i2; idx++) {
    let d;
    try {
      d = sinifDonemPayHesapla(si, idx, aktifSay);
    } catch (e) {
      continue;
    }
    if (!d) continue;
    const odemeGunu = new Date(d.donemAralik.bitis);
    odemeGunu.setDate(odemeGunu.getDate() + 1);
    if (ds(odemeGunu).slice(0, 7) !== ay) continue; // yalnız ödeme günü bu ayda olan dönemler
    const _aylikKira = sinifKiraTarihte(si, ds(d.donemAralik.bas));
    let h = '';
    /** @type {[Egitmen | undefined, number][]} */ ([
      [d.egitmen, d.asistanOdeme],
      [d.egitmen2, d.asistan2Odeme]
    ]).forEach(([eg, tutar]) => {
      if (!eg || eg.basEgitmen || !(tutar > 0)) return;
      h += `<div class="gider-satir${egSatirSinif(si.id, idx, eg.id, d.donemAralik.bitis, tutar)}" style="font-size:12px;">
        <span style="color:var(--text2);min-width:0;flex:1 1 auto;">👤 ${eg.ad}<br><span style="font-size:10.5px;color:var(--text3);">${L3('Ödeme Günü', 'Payment Day', 'День выплаты')}: ${fmt(odemeGunu)}</span></span>
        <span style="display:flex;align-items:center;gap:8px;flex:none;white-space:nowrap;"><span style="font-weight:600;white-space:nowrap;">${tutar.toLocaleString(LC())} ₺</span>${egSatirTik(si.id, idx, eg.id, d.donemAralik.bitis, tutar)}</span>
      </div>`;
      {
        const _f = egTutarFarklari().find(x => x.siId === si.id && x.idx === idx && x.egId === eg.id);
        if (_f)
          h += `<div style="font-size:10.5px;color:var(--amber);margin:-2px 0 6px;line-height:1.4;">⚠ ${egFarkMetin(_f)} <button type="button" class="btn btn-sm btn-ghost" style="padding:1px 8px;font-size:10.5px;" onclick="egTutarOnayla('${_f.k}')">Not edildi</button></div>`;
      }
    });
    if (!h) {
      cikti += egPayYokHtml(si, idx, d, _aylikKira);
      continue;
    }
    const _kalan = Math.max(0, d.sinifGelir - d.kira - d.pratikPay - (d.bolunenPay || 0));
    cikti += `<div class="hs-kutu"><div class="hs-bas">${L3('Eğitmen Hak Edişi', 'Instructor Earnings', 'Заработок преподавателей')}</div><div class="hs-alt">${L3(idx + 1 + '. Dönem', 'Period ' + (idx + 1), 'Период ' + (idx + 1))} · ${fmt(d.donemAralik.bas)} – ${fmt(d.donemAralik.bitis)}</div>
      ${hesapSatir(L3('Yapılan Derslerin Ücreti', 'Fees for Lessons Held', 'Оплата проведённых уроков'), d.sinifGelir)}
      ${hesapSatir(t('kira') + ' <small>(' + _aylikKira.toLocaleString(LC()) + ' × 12 ÷ 13)</small>', -d.kira)}
      ${d.pratikPay > 0 ? hesapSatir(t('x_pratik_kira_payi') + (p => pratikHesapNot(si, d.donemAralik.bas, d.donemAralik.bitis, (p.saat || 0) * (p.saatlikUcret || 0) * pratikCumartesiSayisi(d.donemAralik.bas, d.donemAralik.bitis), d.pratikPay))(pratikKiraTarihte(ds(d.donemAralik.bas))), -d.pratikPay) : ''}
      ${(d.bolunenKalemler || []).map(k => hesapSatir(egEsc(k.ad), -k.tutar)).join('')}
      ${hesapSatir(L3('Kalan', 'Left', 'Остаток'), _kalan, true)}
      ${h}
      ${hesapSatir(d.egitmen && d.egitmen.basEgitmen ? '⭐ ' + d.egitmen.ad : '⭐ ' + t('stuydo_kari'), d.basEgitmenKar, true)}
      <div class="hs-not">${L3('Eğitmen payı, yapılan derslerin ücretinin yüzdesidir. Kalan yetmezse kalan bölüşülür.', 'The instructor share is a percentage of the lesson fees. If what is left is not enough, it is split.', 'Доля преподавателя — процент от оплаты проведённых уроков. Если остатка не хватает, делится остаток.')}</div></div>`;
  }
  return cikti;
}
// Dönemi henüz bitmemiş (devam eden) asistan payları: giderlere dönem bitince yazılır, ama para şimdiden ayrılmalı
export function asistanBirikenHtml() {
  const aktifler = S.siniflar.filter(si => (si.durum || 'aktif') !== 'pasif');
  const bugun = bugunTarih();
  /** @param {Date} dt */
  const fmt = dt => dt.toLocaleDateString(LC(), { day: 'numeric', month: 'long' });
  const satirlar = [];
  let top = 0;
  aktifler.forEach(si => {
    const eg1 = S.egitmenler.find(e => e.id === si.egitmenId),
      eg2 = S.egitmenler.find(e => e.id === si.egitmen2Id);
    if (!((eg1 && !eg1.basEgitmen) || (eg2 && !eg2.basEgitmen && (si.asistan2Pct || 0) > 0))) return;
    let idx;
    try {
      idx = egGuncelDonemIndex(si);
    } catch (e) {
      return;
    }
    if (idx < 0) return;
    let d;
    try {
      d = sinifDonemPayHesapla(si, idx, aktifler.length);
    } catch (e) {
      return;
    }
    if (!d) return;
    const tutar = d.asistanOdeme + d.asistan2Odeme;
    if (!(tutar > 0)) return;
    const bitisStr =
      d.donemAralik.bitis.getFullYear() +
      '-' +
      String(d.donemAralik.bitis.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(d.donemAralik.bitis.getDate()).padStart(2, '0');
    if (bitisStr < bugun) return; // bitmiş dönem zaten gider yazıldı
    const odeme = new Date(d.donemAralik.bitis);
    odeme.setDate(odeme.getDate() + 1);
    if (odeme.getFullYear() + '-' + String(odeme.getMonth() + 1).padStart(2, '0') <= bugun.slice(0, 7)) return; // ödeme günü bu ay: bu ayın giderinde
    top += tutar;
    satirlar.push({ ad: si.ad, tutar, odeme: fmt(odeme), tarih: odeme, no: idx + 1 });
  });
  if (!(top > 0)) return '';
  // Ödeme günü hep bir sonraki aydadır. Tutar ders verildikçe değil, yeni ödeme girildikçe artar (dönemin 4 dersine düşen gelir baştan sayılır)
  const ayAd = (/** @type {Date} */ dt) => dt.toLocaleDateString(LC(), { month: 'long' }),
    simdi = new Date(+bugun.slice(0, 4), +bugun.slice(5, 7) - 1, 1),
    bu = ayAd(simdi),
    ay = ayAd(satirlar[0].tarih);
  const gunler = [...new Set(satirlar.map(x => x.odeme))],
    tek = gunler.length === 1 ? gunler[0] : '';
  const ek = ["'ta", "'ta", "'ta", "'da", "'ta", "'da", "'da", "'ta", "'de", "'de", "'da", "'ta"][
    satirlar[0].tarih.getMonth()
  ];
  const not = L3(
    bu +
      ' giderine dahil değil. ' +
      (tek ? tek + ek : ay + ' ayında') +
      ' ödenecek, ' +
      ay +
      ' giderine yazılacak. Yeni ödeme girildikçe artar.',
    'Not included in ' +
      bu +
      ' expenses. To be paid ' +
      (tek ? 'on ' + tek : 'in ' + ay) +
      ' and recorded in ' +
      ay +
      ' expenses. Grows as new payments are entered.',
    'Не входит в расходы за ' +
      bu +
      '. Выплата ' +
      (tek || 'за ' + ay) +
      ', войдёт в расходы за ' +
      ay +
      '. Растёт по мере новых оплат.'
  );
  return `<div class="gider-ozet-kart" id="gr-ayrilacak" style="background:linear-gradient(135deg,var(--amberbg),transparent);border:1px solid #fbbf2440;margin-bottom:10px;">
    <div style="display:grid!important;grid-template-columns:minmax(0,1fr) auto!important;justify-content:space-between;align-items:baseline;gap:8px;">
      <div class="tek-satir-sigdir" style="font-size:13px;font-weight:700;white-space:nowrap;min-width:0;">🧑‍🏫 ${L3('Eğitmenler İçin Ayrılacak Para', 'To Set Aside for Instructors', 'Отложить для преподавателей')}</div>
      <div style="font-size:16px;font-weight:700;color:var(--amber);white-space:nowrap;">${top.toLocaleString(LC())} ₺</div>
    </div>
    <div style="font-size:10.5px;color:var(--text3);margin:3px 0 6px;line-height:1.4;">${not}</div>
    ${satirlar.map(x => `<div class="gider-satir" style="font-size:12px;"><span style="color:var(--text2);">${x.ad} · ${L3(x.no + '. Dönem', 'Period ' + x.no, 'Период ' + x.no)}<br><span style="font-size:10.5px;color:var(--text3);">${L3('Ödeme: ', 'Payment: ', 'Выплата: ') + x.odeme}</span></span><span style="font-weight:600;">${x.tutar.toLocaleString(LC())} ₺</span></div>`).join('')}
  </div>`;
}
