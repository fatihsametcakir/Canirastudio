import { LANG } from './ceviri.js';
import { TX_EKSTRA } from './ek-sozluk.js';
import { TRANSLATIONS } from './sozluk.js';

export const TX = {
  built: false,
  en: new Map(),
  ru: new Map(),
  pat: { en: [], ru: [] },
  frag: { en: null, ru: null },
  fragList: /** @type {any[]} */ ([])
};
/** @param {string} s */
export function txNorm(s) {
  return String(s).replace(/\s+/g, ' ').trim();
}
export function txKur() {
  if (TX.built) return;
  TX.built = true;
  if (!TX.rev) TX.rev = new Map();
  /** @param {string} x */
  const esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  /** @param {string} tr @param {string} en @param {string} ru */
  const ekle = (tr, en, ru) => {
    // İkon sistemi baştaki emojiyi SVG'ye çeviriyor; ekranda kalan metin emojisiz: emojisiz eşini de sözlüğe ekle
    try {
      const ON = /^[^\p{L}\p{N}"'(«{\[]+/u;
      if (typeof tr === 'string' && ON.test(tr)) {
        /** @param {string} x */
        const s2 = x => (typeof x === 'string' ? x.replace(ON, '') : x);
        const t2 = s2(tr);
        if (t2 && t2 !== tr) ekle(t2, s2(en), s2(ru));
      }
    } catch (e) {}
    const k = txNorm(tr);
    if (!k || !/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(k)) return;
    [
      ['en', en],
      ['ru', ru]
    ].forEach(([l, v]) => {
      if (v === undefined || v === null) return;
      if (k.includes('{}')) {
        const re = new RegExp('^' + k.split('{}').map(esc).join('([\\s\\S]*?)') + '$');
        const parca = k
          .split('{}')
          .map(x => x.trim())
          .filter(x => x.length >= 3);
        TX.pat[l].push([
          re,
          (/** @type {string[]} */ m) => {
            if (
              m
                .slice(1)
                .some(g => g && (parca.some(x => g.includes(x)) || / · | — |[.!?] \p{Lu}\p{Ll}+ \p{Ll}/u.test(g)))
            )
              return undefined; // '3. Dönem, 4. Dönem' gibi listeyi tek kalıp sanıp yutmasın
            let i = 0;
            return v.replace(/\{(\d*)\}/g, (_, n) => {
              const g = n ? m[+n] : m[++i];
              return g === undefined ? '' : g;
            });
          }
        ]);
      } else {
        if (!TX[l].has(k)) TX[l].set(k, v);
      }
    });
    if (!k.includes('{}') && k.length >= 3) {
      TX.fragList.push([k, en, ru]);
      [en, ru].forEach(v => {
        if (typeof v === 'string') {
          const q = txNorm(v);
          if (q && q !== k && !TX.rev.has(q)) TX.rev.set(q, k);
        }
      });
    }
  };
  const D = TRANSLATIONS;
  Object.keys(D.tr).forEach(key => {
    const v = D.tr[key];
    if (typeof v === 'string') ekle(v, D.en[key], D.ru[key]);
  });
  TX_EKSTRA.forEach(a => ekle(a[0], a[1], a[2]));
  ['en', 'ru'].forEach((l, ix) => {
    const liste = TX.fragList
      .map(f => [f[0], f[ix + 1]])
      .filter(f => f[1] !== undefined && f[0] !== f[1])
      .sort((a, b) => b[0].length - a[0].length);
    const mp = new Map(/** @type {[any, any][]} */ (liste));
    if (liste.length)
      TX.frag[l] = {
        re: new RegExp(
          liste
            .filter(f => f[0].length >= 4)
            .map(f => esc(f[0]))
            .join('|'),
          'g'
        ),
        mp
      };
  });
}
/** @param {string} s @param {any} [lang] */
export function txCevir(s, lang) {
  lang = lang || LANG;
  if (lang === 'tr' || !s || typeof s !== 'string') return s;
  if (!TX.built) txKur();
  const m = /** @type {RegExpExecArray} */ (/^(\s*)([\s\S]*?)(\s*)$/.exec(s));
  const core = txNorm(m[2]);
  if (!core || !/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(core)) return s;
  let r = TX[lang].get(core);
  if (r === undefined) {
    for (const p of TX.pat[lang]) {
      const mm = p[0].exec(core);
      if (mm) {
        r = p[1](mm);
        if (r !== undefined) break;
      }
    }
  }
  if (r === undefined && (/ · | — /.test(core) || (core.includes(', ') && !/[.!?] \S/.test(core)))) {
    // " · ", " — " ve ", " ile ayrılmış parçaları tek tek çevir
    const sep = core.includes(' · ') ? ' · ' : core.includes(' — ') ? ' — ' : ', ';
    const ps = core.split(sep);
    const ts = ps.map(x => txCevir(x, lang));
    if (ts.some((x, i) => x !== ps[i])) r = ts.join(sep);
  }
  if (r === undefined && /[.!?:;] \S/.test(core)) {
    // birden çok cümle: cümle cümle çevir (karışık TR/EN uyarılar dahil)
    // önce cümlelere, cümle tek başına çevrilemiyorsa ':' ve ';' parçalarına (cümle içinden bölünen metin sözlükte bulunamıyordu)
    const ps = core.split(/[.!?] \S/.test(core) ? /(?<=[.!?]) +/ : /(?<=[:;]) +/);
    if (ps.length > 1) {
      const ts = ps.map(x => txCevir(x, lang));
      if (ts.some((x, i) => x !== ps[i])) r = ts.join(' ');
    }
  }
  if (r === undefined) {
    // baştaki/sondaki simgeleri (＋ ✓ ⚠ …) ayırıp dene
    const mm = /^([^\p{L}\p{N}{]*)([\s\S]*?)([^\p{L}\p{N}}.!?:)]*)$/u.exec(core);
    if (mm && mm[2] && (mm[1] || mm[3]) && mm[2] !== core) {
      const t2 = txCevir(mm[2], lang);
      if (t2 !== mm[2]) r = mm[1] + t2 + mm[3];
    }
  }
  if (r === undefined) {
    // gün ve ay adları (kelime olarak)
    const x = core.replace(TX_SOZ_RE, (q, pre, w) => pre + ((TX_SOZ[lang] || {})[w] || w));
    if (x !== core) r = x;
  }
  if (r === undefined) r = txGiderAd(core, lang); // kullanıcının girdiği ek gider adları (Ev Kirası, Reklam Gideri…)
  if (r !== undefined)
    r = r.replace(
      /(\d{1,2}) (Oca|Şub|Mar|Nis|May|Haz|Tem|Ağu|Eyl|Eki|Kas|Ara)(?![\p{L}])/gu,
      (/** @type {string} */ q, /** @type {string} */ d, /** @type {string} */ a) =>
        d + ' ' + ((TX_KISA_AY[lang] || {})[a] || a)
    );
  return r === undefined ? s : m[1] + r + m[3];
}
const TX_GIDER_SOZ = {
  ev: ['House', 'жилья'],
  kira: ['Rent', 'Аренда'],
  kirası: ['Rent', 'Аренда'],
  kirasi: ['Rent', 'Аренда'],
  reklam: ['Advertising', 'Реклама'],
  gideri: ['Expense', 'Расходы'],
  gider: ['Expense', 'Расходы'],
  giderleri: ['Expenses', 'Расходы'],
  kredi: ['Loan', 'Кредит'],
  ödeme: ['Payment', 'Платёж'],
  ödemesi: ['Payment', 'Платёж'],
  odeme: ['Payment', 'Платёж'],
  odemesi: ['Payment', 'Платёж'],
  maaş: ['Salary', 'Зарплата'],
  maaşı: ['Salary', 'Зарплата'],
  maas: ['Salary', 'Зарплата'],
  taksit: ['Installment', 'Взнос'],
  taksiti: ['Installment', 'Взнос'],
  fatura: ['Bill', 'Счёт'],
  faturası: ['Bill', 'Счёт'],
  elektrik: ['Electricity', 'Электричество'],
  su: ['Water', 'Вода'],
  doğalgaz: ['Gas', 'Газ'],
  internet: ['Internet', 'Интернет'],
  sigorta: ['Insurance', 'Страховка'],
  vergi: ['Tax', 'Налог'],
  muhasebe: ['Accounting', 'Бухгалтерия'],
  temizlik: ['Cleaning', 'Уборка'],
  bakım: ['Maintenance', 'Обслуживание'],
  malzeme: ['Supplies', 'Материалы'],
  ekipman: ['Equipment', 'Оборудование'],
  aidat: ['Dues', 'Взнос'],
  ek: ['Extra', 'Доп.'],
  telefon: ['Phone', 'Телефон'],
  ofis: ['Office', 'Офис'],
  stüdyo: ['Studio', 'Студия'],
  ses: ['Sound', 'Звук'],
  müzik: ['Music', 'Музыка'],
  lisans: ['License', 'Лицензия'],
  abonelik: ['Subscription', 'Подписка'],
  yemek: ['Food', 'Питание'],
  ulaşım: ['Transport', 'Транспорт'],
  diğer: ['Other', 'Прочее'],
  gelir: ['Income', 'Доход'],
  geliri: ['Income', 'Доход'],
  bağış: ['Donation', 'Пожертвование'],
  bağışı: ['Donation', 'Пожертвование'],
  etkinlik: ['Event', 'Мероприятие'],
  satış: ['Sales', 'Продажи'],
  satışı: ['Sales', 'Продажи'],
  sponsor: ['Sponsor', 'Спонсор'],
  sponsorluk: ['Sponsorship', 'Спонсорство'],
  workshop: ['Workshop', 'Воркшоп'],
  kurs: ['Course', 'Курс'],
  kayıt: ['Registration', 'Регистрация'],
  ücreti: ['Fee', 'Плата'],
  ücret: ['Fee', 'Плата'],
  katkı: ['Contribution', 'Вклад'],
  katkısı: ['Contribution', 'Вклад']
};
/** @param {string} core @param {string} lang */
function txGiderAd(core, lang) {
  if (lang !== 'en' && lang !== 'ru') return undefined;
  const i = lang === 'en' ? 0 : 1;
  /** @param {string} x */
  const lc = x => x.toLocaleLowerCase('tr');
  let mm = /^(.+?)['’](?:n?[ıiuü]n|n?[ıiuü]) (ödemesi|odemesi|maaşı|maası|faturası|taksiti)$/i.exec(core);
  if (mm) {
    const k = TX_GIDER_SOZ[lc(mm[2])];
    if (!k) return undefined;
    return i === 0
      ? mm[1] + "'s " + k[0]
      : k[1] + ' ' + (lc(mm[2]).startsWith('maa') ? '' : '') + mm[1].replace(/$/, '') + (lang === 'ru' ? '' : '');
  }
  const w = core.split(/\s+/);
  if (w.length > 4) return undefined;
  const o = [];
  for (const x of w) {
    const k = TX_GIDER_SOZ[lc(x)];
    if (!k) return undefined;
    o.push(k[i]);
  }
  if (
    lang === 'ru' &&
    o.length === 2 &&
    TX_GIDER_SOZ[lc(w[0])] &&
    ['ev', 'ek', 'stüdyo', 'ofis'].indexOf(lc(w[0])) >= 0
  )
    return o[1] + ' ' + o[0];
  return o.join(' ');
}
const TX_KISA_AY = {
  en: {
    Oca: 'Jan',
    Şub: 'Feb',
    Mar: 'Mar',
    Nis: 'Apr',
    May: 'May',
    Haz: 'Jun',
    Tem: 'Jul',
    Ağu: 'Aug',
    Eyl: 'Sep',
    Eki: 'Oct',
    Kas: 'Nov',
    Ara: 'Dec'
  },
  ru: {
    Oca: 'янв',
    Şub: 'фев',
    Mar: 'мар',
    Nis: 'апр',
    May: 'мая',
    Haz: 'июн',
    Tem: 'июл',
    Ağu: 'авг',
    Eyl: 'сен',
    Eki: 'окт',
    Kas: 'ноя',
    Ara: 'дек'
  }
};
const TX_SOZ = {
  en: {
    Pazartesi: 'Monday',
    Salı: 'Tuesday',
    Çarşamba: 'Wednesday',
    Perşembe: 'Thursday',
    Cuma: 'Friday',
    Cumartesi: 'Saturday',
    Pazar: 'Sunday',
    Pzt: 'Mon',
    Sal: 'Tue',
    Çar: 'Wed',
    Per: 'Thu',
    Cum: 'Fri',
    Cmt: 'Sat',
    Paz: 'Sun',
    Ocak: 'January',
    Şubat: 'February',
    Mart: 'March',
    Nisan: 'April',
    Mayıs: 'May',
    Haziran: 'June',
    Temmuz: 'July',
    Ağustos: 'August',
    Eylül: 'September',
    Ekim: 'October',
    Kasım: 'November',
    Aralık: 'December'
  },
  ru: {
    Pazartesi: 'Понедельник',
    Salı: 'Вторник',
    Çarşamba: 'Среда',
    Perşembe: 'Четверг',
    Cuma: 'Пятница',
    Cumartesi: 'Суббота',
    Pazar: 'Воскресенье',
    Pzt: 'Пн',
    Sal: 'Вт',
    Çar: 'Ср',
    Per: 'Чт',
    Cum: 'Пт',
    Cmt: 'Сб',
    Paz: 'Вс',
    Ocak: 'Январь',
    Şubat: 'Февраль',
    Mart: 'Март',
    Nisan: 'Апрель',
    Mayıs: 'Май',
    Haziran: 'Июнь',
    Temmuz: 'Июль',
    Ağustos: 'Август',
    Eylül: 'Сентябрь',
    Ekim: 'Октябрь',
    Kasım: 'Ноябрь',
    Aralık: 'Декабрь'
  }
};
const TX_SOZ_RE =
  /(^|[^\p{L}\p{N}])(Pazartesi|Salı|Çarşamba|Perşembe|Cumartesi|Cuma|Pazar|Pzt|Sal|Çar|Per|Cum|Cmt|Paz|Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık)(?![\p{L}\p{N}])/gu;
export const TX_ORJ = new WeakMap(),
  TX_ATTR = ['placeholder', 'title', 'aria-label'];
let TX_MESGUL = false;
// Metin zaten seçili dildeki bir çeviriyse (ör. kısa etiket 'Неакт.') yeniden çevrilmez; yoksa uzun haline dönüp kutudan taşıyordu
/** @param {string} core */
function txHazir(core) {
  if (!TX.hazir || TX.hazir.l !== LANG)
    TX.hazir = {
      l: LANG,
      s: new Set(
        Object.values(TRANSLATIONS[LANG] || {})
          .filter(v => typeof v === 'string')
          .map(txNorm)
      )
    };
  return TX.hazir.s.has(core);
}
function txMetin(n) {
  const v = n.nodeValue,
    o = TX_ORJ.get(n);
  if (o && v === o.out) return;
  let r = LANG === 'tr' ? v : txCevir(v);
  if (r !== v) {
    TX_ORJ.set(n, { tr: v, out: r });
    n.nodeValue = r;
  } else {
    if (LANG !== 'tr' && !o) {
      const m = /** @type {RegExpExecArray} */ (/^(\s*)([\s\S]*?)(\s*)$/.exec(v));
      const k = TX.rev && TX.rev.get(txNorm(m[2]));
      if (k) {
        const r2 = txHazir(txNorm(m[2])) ? v : txCevir(m[1] + k + m[3]);
        TX_ORJ.set(n, { tr: m[1] + k + m[3], out: r2 });
        if (r2 !== v) n.nodeValue = r2;
        return;
      }
    }
    if (o) TX_ORJ.delete(n);
  }
}
/** @param {string | null} a */
function txOznitelik(e, a) {
  const v = e.getAttribute(a);
  if (v == null) return;
  const k = '_txa_' + a,
    o = e[k];
  if (o && v === o.out) return;
  const r = LANG === 'tr' ? v : txCevir(v);
  if (r !== v) {
    e[k] = { tr: v, out: r };
    e.setAttribute(a, r);
  } else if (o) e[k] = null;
}
/** @param {HTMLElement} kok */
function txGez(kok) {
  if (!kok) return;
  if (kok.nodeType === 3) {
    const p = kok.parentElement;
    if (p && !/^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName) && !p.closest('[translate="no"]')) txMetin(kok);
    return;
  }
  if (kok.nodeType !== 1 || /^(SCRIPT|STYLE)$/.test(kok.tagName)) return;
  const w = document.createTreeWalker(kok, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let n = w.currentNode;
  const isle = x => {
    if (x.nodeType === 3) {
      const p = x.parentElement;
      if (p && !/^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName) && !p.closest('[translate="no"]')) txMetin(x);
    } else if (x.nodeType === 1 && x.attributes.length)
      TX_ATTR.forEach(a => {
        if (x.hasAttribute(a)) txOznitelik(x, a);
      });
  };
  isle(n);
  while ((n = /** @type {any} */ (w.nextNode()))) isle(n);
}
// Dil değişince: önce Türkçe asıllarına dön, sonra yeni dile çevir
export function txYenidenUygula() {
  TX_MESGUL = true;
  try {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n = w.currentNode;
    const geri = x => {
      if (x.nodeType === 3) {
        const o = TX_ORJ.get(x);
        if (o && x.nodeValue === o.out) x.nodeValue = o.tr;
        TX_ORJ.delete(x);
      } else if (x.nodeType === 1)
        TX_ATTR.forEach(a => {
          const o = x['_txa_' + a];
          if (o && x.getAttribute(a) === o.out) x.setAttribute(a, o.tr);
          x['_txa_' + a] = null;
        });
    };
    geri(n);
    while ((n = /** @type {any} */ (w.nextNode()))) geri(n);
    if (LANG !== 'tr') txGez(document.body);
  } finally {
    TX_MESGUL = false;
  }
  try {
    TX_GOZ.takeRecords();
  } catch (e) {}
}
const TX_GOZ = new MutationObserver(ml => {
  if (TX_MESGUL || LANG === 'tr') return;
  TX_MESGUL = true;
  try {
    ml.forEach(m => {
      if (m.type === 'childList') m.addedNodes.forEach(txGez);
      else if (m.type === 'characterData') txGez(m.target);
      else if (m.type === 'attributes') txOznitelik(m.target, m.attributeName);
    });
  } finally {
    TX_MESGUL = false;
  }
  try {
    TX_GOZ.takeRecords();
  } catch (e) {}
});

export function baslat() {
  TX_GOZ.observe(document.documentElement, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: TX_ATTR
  });
  // Yerel pencereler (alert/confirm/prompt) de çevrilsin
  ['alert', 'confirm', 'prompt'].forEach(fn => {
    const o = window[fn].bind(window);
    window[fn] = function (/** @type {unknown} */ m, ...r) {
      return o(txCevir(String(m == null ? '' : m)), ...r);
    };
  });
}
