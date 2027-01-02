/* İşlem kaydı: değişen alanların 'eski → yeni' satırları */
import { IK_ALAN, IK_SESSIZ, ikEvet, ikTar, ikTl, ikYon } from './islem-kaydi-alanlari.js';
import { L3 } from '../dil/ceviri.js';
import { IK_YOK, ikAlan, ikAyni, ikKiraOnceki, ikMap, ikSade } from './islem-kaydi-karsilastirma.js';
import { GIDER_AYARLARI, giderDocId } from '../parametre/gider-verisi.js';

/* Nesne değer (kira, ek gider, stüdyo…): ad · tutar · tarih */
function ikDeger(v) {
  if (v === null || v === undefined || v === '') return '';
  if (typeof v === 'boolean') return ikEvet(v);
  if (typeof v !== 'object') return String(v).length > 160 ? String(v).slice(0, 160) + '…' : String(v);
  if (Array.isArray(v)) return v.map(ikDeger).filter(Boolean).join(', ');
  const p = [
    v.ad,
    v.tutar !== undefined && v.tutar !== null && !v.gecmis ? ikTl(v.tutar) : '',
    v.saatlikUcret ? (v.saat || 0) + ' ' + L3('Saat', 'Hours', 'ч') + ' × ' + ikTl(v.saatlikUcret) : '',
    v.tarih ? ikTar(v.tarih) : '',
    v.aciklama,
    v.pasif ? L3('Pasif', 'Inactive', 'Неактивен') : ''
  ];
  if (v.gecmis)
    p.push(v.gecmis.map((/** @type {TarihliTutar} */ g) => ikItibar(g.tarih) + ' ' + ikTl(g.tutar)).join(', '));
  if (v.studyolar)
    p.push(v.studyolar.map(s => s.ad + (s.pasif ? ' (' + L3('Pasif', 'Inactive', 'Неактивен') + ')' : '')).join(', '));
  return p.filter(Boolean).join(' · ') || JSON.stringify(v).slice(0, 160);
}
/** @param {string} d */
const ikItibar = d => L3(ikTar(d) + ' itibarıyla', 'from ' + ikTar(d), 'с ' + ikTar(d));
/* Uzun metinde (WhatsApp şablonu, form metni) baştaki ve sondaki aynı kelimeler yazılmaz */
/** @param {string} e @param {string} y */
function ikKirp(e, y) {
  /** @param {string} v */
  const kes = v => (v.length > 160 ? v.slice(0, 160) + '…' : v);
  if (e.length < 60 || y.length < 60) return [kes(e), kes(y)];
  const E = e.split(' '),
    Y = y.split(' ');
  let b = 0,
    s = 0;
  while (b < E.length && b < Y.length && E[b] === Y[b]) b++;
  while (s < E.length - b && s < Y.length - b && E[E.length - 1 - s] === Y[Y.length - 1 - s]) s++;
  b = Math.max(0, b - 2);
  s = Math.max(0, s - 2);
  /** @param {string[]} L */
  const al = L => (b ? '… ' : '') + kes(L.slice(b, L.length - s).join(' ')) + (s ? ' …' : '');
  return [al(E), al(Y)];
}
/* İki hali de olan nesnede (kira, ek gider, ek gelir, taksit, şube, stüdyo…) YALNIZ değişen parça: [[alan, eski, yeni]…].
   Eski ve yeni halin tamamı yan yana yazılmaz (Fatih 29 Aralık 22:14) */
/** @param {string} k @param {string} ad */
export function ikIc(k, ad, e, y) {
  const r = [],
    kira = /KiraGecmisi$/.test(k),
    ait = (/** @type {string} */ x) => [ad, x].filter(Boolean).join(' · '),
    kim = y.ad || (kira ? ikTar(y.tarih) : ''),
    alan = (/** @type {unknown} */ a) => ait([kim, a].filter(Boolean).join(' · ')),
    yok = L3('Kaldırıldı', 'Removed', 'Удалено'),
    bolMu = x => (x.bol === undefined || x.bol === null ? k === 'pratikKiraGecmisi' : !!x.bol),
    bol = (/** @type {unknown} */ x) =>
      bolMu(x)
        ? L3('Sınıflara Bölünür', 'Split Across Classes', 'Делится на группы')
        : L3('Sınıflara Bölünmez', 'Not Split', 'Не делится'),
    bosMu = (/** @type {number | string | undefined} */ v) => v === undefined || v === null || v === '',
    tek = (/** @type {string} */ z, /** @type {string} */ a, /** @type {Function} */ f) => {
      if (!ikAyni(e[z], y[z]))
        r.push([a, bosMu(e[z]) ? '' : f(e[z]), bosMu(y[z]) ? (bosMu(e[z]) ? '' : yok) : f(y[z])]);
    };
  tek('ad', ad, String);
  if (e.gecmis || y.gecmis) {
    /** @param {TarihliTutar[]} l */
    const sirala = l => [...(l || [])].sort((p, q) => (p.tarih < q.tarih ? -1 : 1));
    let E = sirala(e.gecmis).filter(g => !(y.gecmis || []).some((/** @type {TarihliTutar} */ q) => ikAyni(g, q))),
      Y = sirala(y.gecmis).filter(g => !(e.gecmis || []).some((/** @type {TarihliTutar} */ q) => ikAyni(g, q)));
    /** @param {TarihliTutar} p @param {TarihliTutar} q */
    const al = (p, q) => {
      E = E.filter(g => g !== p);
      Y = Y.filter(g => g !== q);
    };
    Y.slice().forEach(q => {
      const p = E.find(g => g.tarih === q.tarih);
      if (!p) return;
      al(p, q);
      if (Number(p.tutar) !== Number(q.tutar)) r.push([alan(ikItibar(q.tarih)), ikTl(p.tutar), ikTl(q.tutar)]);
      if (bolMu(p) !== bolMu(q)) r.push([alan(ikItibar(q.tarih)), bol(p), bol(q)]);
    });
    Y.slice().forEach(q => {
      const p = E.find(g => Number(g.tutar) === Number(q.tutar) && bolMu(g) === bolMu(q));
      if (!p) return;
      al(p, q);
      r.push([alan(L3('Başlangıç tarihi', 'Start date', 'Дата начала')), ikTar(p.tarih), ikTar(q.tarih)]);
    });
    E.forEach(p => r.push([alan(ikItibar(p.tarih)), ikTl(p.tutar), yok]));
    Y.forEach(q => {
      const p = sirala(e.gecmis)
        .filter(g => g.tarih < q.tarih)
        .pop();
      r.push([alan(ikItibar(q.tarih)), p ? ikTl(p.tutar) : '', ikTl(q.tutar)]);
    });
  }
  const TUT = L3(...IK_ALAN.tutar);
  tek('tutar', kim ? alan('') : alan(TUT), ikTl);
  tek('saat', alan(kira ? L3('Süre (saat)', 'Duration (hours)', 'Длительность (ч)') : L3(...IK_ALAN.saat)), String);
  tek('saatlikUcret', alan(L3('Saat ücreti', 'Hourly rate', 'Цена часа')), ikTl);
  if (!ikAyni(e.tarih, y.tarih) && kira)
    r.push([ait(L3('Başlangıç tarihi', 'Start date', 'Дата начала')), ikTar(e.tarih), ikTar(y.tarih)]);
  else tek('tarih', alan(L3(...IK_ALAN.tarih)), ikTar);
  tek('yontem', alan(L3(...IK_ALAN.yontem)), ikYon);
  tek('aciklama', alan(L3('Açıklama', 'Note', 'Примечание')), String);
  if ((kira || k === 'ekGiderler') && !e.gecmis && bolMu(e) !== bolMu(y)) r.push([alan(''), bol(e), bol(y)]);
  if (!!e.pasif !== !!y.pasif) {
    /** @param {{ ad: string, id: string, studyolar: { ad: string, id: number }[], pasif?: boolean }} x */
    const d = x => L3(...(x.pasif ? ['Pasif', 'Inactive', 'Неактивно'] : ['Aktif', 'Active', 'Активно']));
    r.push([alan(L3(...IK_ALAN.durum)), d(e), d(y)]);
  }
  if (!ikAyni(e.studyolar, y.studyolar)) {
    const a = alan(L3('Stüdyo', 'Studio', 'Студия')),
      f = ikAlan('ayarlar', 'studyolar', e.studyolar, y.studyolar);
    /** @type {any[]} */ ((f && f[3]) || []).forEach((/** @type {({ ad: string, id: number } | null)[]} */ x) =>
      r.push(...ikCift('studyolar', a, x[0], x[1]))
    );
  }
  return r.length ? r : [[alan(''), '', L3('Değişti', 'Changed', 'Изменено')]];
}
/* Listedeki bir satır: eklendi, kaldırıldı ya da içinden bir parçası değişti */
/** @param {string} k @param {string} ad @param {any} [once] @param {unknown} e */
function ikCift(k, ad, e, y, once) {
  if (ikMap(e) && ikMap(y)) return ikIc(k, ad, e, y);
  const kira = /KiraGecmisi$/.test(k),
    v = y || e;
  if (!ikMap(v)) return [[ad, ikDeger(e), ikDeger(y) || L3('Kaldırıldı', 'Removed', 'Удалено')]];
  if (kira) {
    const deger = ikDeger({ ...v, tarih: '' }),
      p = y && ikKiraOnceki(once, v.tarih);
    if (p && ikDeger({ ...p, tarih: '' }) !== deger) {
      const kim = { tarih: v.tarih, ad: ikItibar(v.tarih) };
      return ikIc(k, ad, { ...p, ...kim }, { ...v, ...kim });
    }
    return [
      y
        ? [ad + ' · ' + ikItibar(v.tarih), '', deger]
        : [ad + ' · ' + ikItibar(v.tarih), deger, L3('Kaldırıldı', 'Removed', 'Удалено')]
    ];
  }
  if (!y) return [[ad, ikDeger(e), L3('Kaldırıldı', 'Removed', 'Удалено')]];
  return [[[ad, L3('Eklendi', 'Added', 'Добавлено')].filter(Boolean).join(' · '), '', ikDeger(y)]];
}
/* Kira / gider onay isteğinde de aynı satırlar: fark isteğin içinde durur, bakan kişinin dilinde yazılır */
/** @param {GiderAyarlari} eski @param {GiderAyarlari} yeni @param {string[]} alanlar */
export function giderFarki(eski, yeni, alanlar) {
  return alanlar.map(k => ikAlan('ayarlar', k, eski[k], yeni[k])).filter(Boolean);
}
export function giderFarkSatirlari(x) {
  const f = x && x.islem === 'gider_ayar' && x.args && x.args.fark;
  if (!f) return null;
  const o = ikSade({ t: 'd', a: typeof f === 'string' ? JSON.parse(f) : f });
  return o ? ikSatirlar(o).map(([ad, eski, yeni]) => ({ ad, eski, yeni })) : null;
}
/** @param {string[]} [atla] */
export function ikSatirlar(o, atla) {
  const r = [];
  o.a.forEach(([k, e, y, l, onceki]) => {
    // Önceki tutarı saklanmamış eski kayıtta o şubenin kira listesine bakılır
    const once = onceki || (/KiraGecmisi$/.test(k) && o.id && o.id === giderDocId() ? GIDER_AYARLARI[k] : null);
    if (IK_SESSIZ.includes(k) || IK_YOK.includes(k) || (atla || []).includes(k)) return;
    const al = IK_ALAN[k],
      ad = k === 'liste' ? '' : al ? L3(al[0], al[1], al[2]) : k,
      f = (/** @type {boolean | number | string | null} */ v) =>
        v === null || v === undefined || v === ''
          ? ''
          : al && al[3] && typeof v !== 'object'
            ? String(al[3](v))
            : ikDeger(v);
    if (l) {
      if (
        l.every(
          (/** @type {string} */ x) =>
            x.length === 2 && (typeof x[0] !== 'object' || x[0] === null) && (typeof x[1] !== 'object' || x[1] === null)
        )
      ) {
        const bir = (/** @type {number} */ i) =>
            l
              .map((/** @type {(string | null)[]} */ x) => x[i])
              .filter((/** @type {string | null} */ x) => x !== null)
              .map(f)
              .map((/** @type {string} */ x, /** @type {number} */ n) =>
                k === 'aylar' && n ? x.replace(/^.* (?=\d+$)/, '') : x
              ) // 'Sınıf dönemi 4, 5, 6'
              .join(', '),
          es = bir(0),
          yn = bir(1);
        r.push(o.t === 's' ? [ad, '', es] : [ad, es, yn || L3('Kaldırıldı', 'Removed', 'Удалено')]);
      } else
        l.forEach((/** @type {string} */ x) => {
          const a = ad + (x[2] ? ' · ' + (/^\d{4}-/.test(x[2]) ? ikTar(x[2]) : x[2]) : '');
          if (typeof x[0] === 'string' && typeof x[1] === 'string' && !(al && al[3]))
            r.push([a, ...ikKirp(x[0], x[1])]);
          else if (ikMap(x[0]) || ikMap(x[1])) r.push(...ikCift(k, a, x[0], x[1], once));
          else r.push([a, f(x[0]), f(x[1]) || L3('Kaldırıldı', 'Removed', 'Удалено')]);
        });
      return;
    }
    if (e && e === y) r.push([ad, '', L3('Değişti', 'Changed', 'Изменено')]);
    else if (typeof e === 'string' && typeof y === 'string' && !(al && al[3])) r.push([ad, ...ikKirp(e, y)]);
    else if (o.t !== 's' && !(o.t === 'e' && (y === false || y === 0))) r.push([ad, f(e), f(y)]);
    else if (o.t === 's' && e !== false && e !== 0) r.push([ad, '', f(e)]);
  });
  return r;
}
