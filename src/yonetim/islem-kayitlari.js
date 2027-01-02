import { ikDepo, ikYaz } from './islem-kaydi-yazma.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { setTopbar } from '../ortak/gezinme.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { kisiAdi } from './kisi-adi.js';
import { ikEg, ikOg } from './islem-kaydi-alanlari.js';
import { ikAnlat } from './islem-kaydi-anlatimi.js';
import { farkSatiri } from '../ortak/fark-satiri.js';
import { TRANSLATIONS } from '../dil/sozluk.js';
import { sarmala } from '../cekirdek/ekler.js';
import { PAGE } from '../cekirdek/durum.js';
import { YETKI_SAHIP_MI } from '../cekirdek/yetki.js';
import { IK, IK_EN_COK, IK_GUN, ikBugun, ikGunEkle, ikHazir, ikSonGunler } from './islem-kaydi-durumu.js';
import { openRaporSayfa } from '../ortak/tam-sayfa.js';
import { onayKendiEposta } from '../cekirdek/oturum.js';
import { ikSade } from './islem-kaydi-karsilastirma.js';
import { waHtmlEsc } from '../ortak/metin.js';

/* ── 2) Ekran ── */
export const IK_KONU = [
  [
    'ogrenci',
    '🎓',
    'var(--green)',
    ['Öğrenciler', 'Students', 'Ученики'],
    [
      'Bilgi, sınıf, dondurma, pasif ve aktif',
      'Details, class, freeze, inactive and active',
      'Данные, группа, заморозка, статус'
    ]
  ],
  [
    'odeme',
    '💳',
    'var(--amber)',
    ['Ödemeler ve Paketler', 'Payments & Packages', 'Платежи и пакеты'],
    [
      'Grup ve özel ders ödemeleri, iptal, iade',
      'Group and private payments, cancellations, refunds',
      'Платежи, отмены, возвраты'
    ]
  ],
  [
    'sinif',
    '🎵',
    'var(--cyan)',
    ['Sınıflar', 'Classes', 'Группы'],
    ['Ücret, gün, saat, eğitmen, tatil, telafi', 'Price, day, time, instructor, holidays', 'Цена, время, выходные']
  ],
  [
    'ozel',
    '⭐',
    'var(--cyan)',
    ['Özel Dersler', 'Private Lessons', 'Частные уроки'],
    ['Planlama, saat değişikliği, silme', 'Planning, time changes, deletions', 'Планирование, перенос, удаление']
  ],
  [
    'yoklama',
    '✅',
    'var(--green)',
    ['Yoklama', 'Attendance', 'Посещаемость'],
    ['Kim eklendi, kim çıkarıldı', 'Who was added or removed', 'Кто добавлен, кто убран']
  ],
  [
    'egitmen',
    '👨‍🏫',
    'var(--purple)',
    ['Eğitmenler', 'Instructors', 'Преподаватели'],
    ['Bilgi, yüzde ve ödemeleri', 'Details, rates and payouts', 'Данные, ставки и выплаты']
  ],
  [
    'gider',
    '🧾',
    'var(--accent)',
    ['Kira ve Giderler', 'Rent & Expenses', 'Аренда и расходы'],
    ['Kira, pratik, ek gider, ek gelir', 'Rent, practice, other costs and income', 'Аренда, практика, прочее']
  ],
  [
    'ayar',
    '⚙️',
    'var(--amber)',
    ['Ayarlar', 'Settings', 'Настройки'],
    ['Şube, stüdyo, dans türü, metinler', 'Branch, studio, dance styles, texts', 'Филиал, студия, стили, тексты']
  ],
  [
    'yetki',
    '🔒',
    'var(--accent)',
    ['Kullanıcılar ve Yetkiler', 'Users & Permissions', 'Пользователи и права'],
    ['Yetki, onay ayarları, şifre işlemleri', 'Permissions, approvals, passwords', 'Права, подтверждения, пароли']
  ],
  [
    'giris',
    '🔑',
    'var(--purple)',
    ['Girişler ve Yedek', 'Sign-Ins & Backup', 'Входы и копии'],
    [
      'Giriş, yedek indirme, geri yükleme, Excel',
      'Sign-in, backup, restore, Excel',
      'Вход, копии, восстановление, Excel'
    ]
  ]
];
export const ikGorebilir = () => !!(YETKI_SAHIP_MI || IK.izin);
export function islemKayitAc() {
  if (!ikGorebilir()) return;
  Object.assign(IK, { konu: '', ...ikSonGunler(IK_GUN) });
  openRaporSayfa('islem', 'ik_baslik', ikCiz);
}
function ikCiz() {
  const el = document.getElementById('islem-content');
  if (!el) return;
  if (IK.konu) return ikKonuCiz(el);
  el.innerHTML =
    '<div class="dd-not ik-not">' +
    L3(
      'Bir konu seçin. Bu kayıtlar silinemez ve değiştirilemez.',
      'Pick a topic. These records cannot be deleted or changed.',
      'Выберите тему. Эти записи нельзя удалить или изменить.'
    ) +
    '</div><div class="ik-konular">' +
    IK_KONU.map(
      k =>
        '<button class="ik-konu" style="--k:' +
        k[2] +
        ';" onclick="ikKonuAc(\'' +
        k[0] +
        '\')"><span class="ik-ik">' +
        k[1] +
        '</span><span class="ik-tx"><b>' +
        L3(...k[3]) +
        '</b><small>' +
        L3(...k[4]) +
        '</small></span><span class="ik-ok">›</span></button>'
    ).join('') +
    '</div>';
}
/** @param {string} k */
export function ikKonuAc(k) {
  Object.assign(IK, { konu: k, kayit: [], son: null, bitti: false, ara: '', kisi: '', yuk: false, hata: '' });
  setTopbar(true, L3(.../** @type {any} */ (IK_KONU.find(x => x[0] === k))[3]));
  ikCiz();
  window.scrollTo(0, 0);
  ikYukle();
}
/** @param {HTMLElement} el */
function ikKonuCiz(el) {
  el.innerHTML =
    '<div class="search-wrap"><input id="ik-ara" type="text" autocomplete="off" placeholder="' +
    L3('İsim, sınıf ya da işlem ara', 'Search name, class or action', 'Поиск: имя, группа, действие') +
    '" oninput="ikAra(this.value)"/><button type="button" class="search-clear" id="ik-ara-clear" aria-label="✕" onclick="document.getElementById(\'ik-ara\').value=\'\';ikAra(\'\')">✕</button><span style="position:absolute;left:11px;top:50%;transform:translateY(-50%);font-size:14px;pointer-events:none;">🔍</span></div>' +
    '<div class="ik-hazir" id="ik-hazir"></div><div class="ik-suz"><div class="field"><label>' +
    L3('Başlangıç', 'From', 'С') +
    '</label><input type="date" id="ik-bas" onchange="ikAralik(\'bas\',this.value)"/></div><div class="field"><label>' +
    L3('Bitiş', 'To', 'По') +
    '</label><input type="date" id="ik-bit" onchange="ikAralik(\'bit\',this.value)"/></div></div><div class="field ik-kisi"><select id="ik-kisi" aria-label="' +
    L3('Kişi', 'Person', 'Кто') +
    '" onchange="ikKisi(this.value)"></select></div><div id="ik-liste"></div>';
  ikTarihYaz();
  ikListe();
}
function ikTarihYaz() {
  ['bas', 'bit'].forEach(k => {
    const e = document.getElementById('ik-' + k);
    if (!e) return;
    e.max = ikBugun();
    if (e.value !== IK[k]) e.value = IK[k];
  });
  const h = document.getElementById('ik-hazir');
  if (h)
    h.innerHTML = ikHazir()
      .map(([n, ad]) => {
        const a = ikSonGunler(n);
        return `<button type="button" class="${a.bas === IK.bas && a.bit === IK.bit ? 'act' : ''}" onclick="ikSon(${n})">${ad}</button>`;
      })
      .join('');
}
/** @param {{ bas: Tarih, bit: Tarih }} a */
function ikAralikKur(a) {
  Object.assign(IK, a, { kayit: [], son: null, bitti: false });
  ikTarihYaz();
  ikYukle();
}
/** @param {number} n */
export const ikSon = n => ikAralikKur(ikSonGunler(n));
/** @param {string} hangi @param {Tarih} v */
export function ikAralik(hangi, v) {
  if (!v) return ikTarihYaz(); // tarih boş bırakılamaz
  const a = { bas: IK.bas, bit: IK.bit };
  a[hangi] = v > ikBugun() ? ikBugun() : v;
  if (a.bas > a.bit) a[hangi === 'bas' ? 'bit' : 'bas'] = a[hangi];
  if (ikGunEkle(a.bas, IK_EN_COK - 1) < a.bit) {
    if (hangi === 'bas') a.bit = ikGunEkle(a.bas, IK_EN_COK - 1);
    else a.bas = ikGunEkle(a.bit, 1 - IK_EN_COK);
    showToast(L3('En fazla 1 yıl seçilebilir', 'Up to 1 year can be selected', 'Не более 1 года'), 'error');
  }
  ikAralikKur(a);
}
export function ikKisi(v) {
  IK.kisi = v;
  ikListe();
  ikTamamla();
}
/* Arama ve kişi seçimi, aralığın henüz inmemiş kayıtlarında da arasın */
function ikTamamla() {
  if ((IK.ara.trim() || IK.kisi) && IK.konu && !IK.yuk && !IK.hata && !IK.bitti && IK.kayit.length < 3000) ikYukle();
}
/** @param {string} v */
export function ikAra(v) {
  IK.ara = v;
  const c = document.getElementById('ik-ara-clear');
  if (c) c.style.display = v ? 'block' : 'none';
  ikListe();
  ikTamamla();
}
export async function ikYukle() {
  const konu = IK.konu,
    { bas, bit } = IK,
    is = konu + bas + bit;
  if (IK.yuk === is) return;
  IK.yuk = is;
  IK.hata = '';
  ikListe();
  let l = null;
  try {
    l = await ikDepo.getir(konu, IK.son, bas, bit);
  } catch (e) {
    l = null;
  }
  if (IK.yuk !== is) return;
  IK.yuk = false;
  if (!l) IK.hata = 1;
  else {
    const var_ = new Set(IK.kayit.map(x => x.id));
    IK.kayit = IK.kayit.concat(l.filter(x => !var_.has(x.id)));
    IK.bitti = l.length < 100;
    if (l.length) IK.son = l[l.length - 1].imlec;
  }
  ikListe();
  ikTamamla();
}
/** @param {string} x */
const ikNorm = x =>
  String(x || '')
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
/* Yönetici e-postayla, panelden girenler 'egitmen:<id>' / 'asistan:<id>' / 'ogrenci:<id>' ile yazılır (sunucu: functions/islem-kaydi.js) */
/** @param {string} k */
const ikKisiAd = k => {
  if (!k) return '—';
  const [, tip, id] = /^(egitmen|asistan|ogrenci):(.+)$/.exec(k) || [];
  if (!tip) return k === String(onayKendiEposta() || '').toLowerCase() ? L3('Siz', 'You', 'Вы') : kisiAdi(k);
  const ad = (IK.kayit.find(x => x.kisi === k && x.kisiAd) || {}).kisiAd;
  if (tip === 'ogrenci') return ikOg(id) + ' (' + L3('Öğrenci', 'Student', 'Ученик') + ')';
  if (tip === 'asistan') return (ad || '—') + ' (' + L3('Asistan', 'Assistant', 'Ассистент') + ')';
  return (ad || ikEg(id)) + ' (' + L3('Eğitmen', 'Instructor', 'Преподаватель') + ')';
};
function ikKartlar() {
  const r = [],
    grup = []; // aynı işlemin parçaları (ör. bir yoklamadaki öğrenciler) birlikte anlatılır
  IK.kayit.forEach(k => {
    if (IK.kisi && k.kisi !== IK.kisi) return;
    /** @type {any[]} */ let l = [];
    try {
      l = JSON.parse(k.deg || '[]')
        .map(ikSade)
        .filter(Boolean);
      l.forEach(f => (f.z = k.zaman));
    } catch (e) {}
    if (!l.length) return;
    const son = grup[grup.length - 1];
    if (son && k.is && son.k.is === k.is && !son.k.oto === !k.oto) son.l = l.concat(son.l);
    else grup.push({ k, l });
  });
  grup.forEach(({ k, l }) =>
    ikAnlat(l)
      .reverse()
      .forEach(x => r.push({ ...x, k }))
  );
  const q = ikNorm(IK.ara).trim();
  return q
    ? r.filter(x =>
        ikNorm(
          [x.is, x.ad, ...(x.hap || []), ...x.sat.map((/** @type {string[]} */ s) => s.join(' '))].join(' ')
        ).includes(q)
      )
    : r;
}
export function ikListe() {
  const el = document.getElementById('ik-liste');
  if (!el || !IK.konu) return;
  const ks = document.getElementById('ik-kisi');
  if (ks) {
    const h =
      '<option value="">' +
      L3('Tüm Kişiler', 'Everyone', 'Все сотрудники') +
      '</option>' +
      [...new Set(IK.kayit.map(x => x.kisi).filter(Boolean))]
        .sort()
        .map(x => '<option value="' + waHtmlEsc(x) + '">' + waHtmlEsc(ikKisiAd(x)) + '</option>')
        .join('');
    if (ks.dataset.h !== h) {
      ks.innerHTML = h;
      ks.dataset.h = h;
      ks.value = IK.kisi;
    }
  }
  const l = ikKartlar();
  let gun = '';
  const renk = /** @type {any} */ (IK_KONU.find(x => x[0] === IK.konu))[2];
  el.innerHTML =
    l
      .map(x => {
        const z = new Date(x.k.zaman),
          g = z.toLocaleDateString(LC(), {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            timeZone: 'Europe/Istanbul'
          }),
          bas = g !== gun ? '<div class="ik-gun">' + g + '</div>' : '';
        gun = g;
        const kim = x.k.oto
          ? L3('Otomatik', 'Automatic', 'Автоматически')
          : ikKisiAd(x.k.kisi) +
            (x.k.talep && x.k.talep !== x.k.kisi
              ? ' · ' + L3('İsteyen', 'Requested by', 'Запросил(а)') + ': ' + ikKisiAd(x.k.talep)
              : '');
        return (
          bas +
          '<div class="ik-kart" style="--k:' +
          (x.renk || renk) +
          ';"><div class="ik-ust"><b>' +
          waHtmlEsc(x.is) +
          '</b><span>' +
          z.toLocaleTimeString(LC(), { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' }) +
          '</span></div>' +
          (x.ad ? '<div class="ik-ad">' + waHtmlEsc(x.ad) + '</div>' : '') +
          (x.hap && x.hap.length
            ? '<div class="ik-haplar bld-haplar">' +
              x.hap.map((/** @type {string} */ h) => '<span>' + waHtmlEsc(h) + '</span>').join('') +
              '</div>'
            : '') +
          x.sat.map(([a, e, y]) => '<div class="ik-sat">' + farkSatiri(a, e, y) + '</div>').join('') +
          '<div class="ik-alt">' +
          waHtmlEsc(kim) +
          '</div></div>'
        );
      })
      .join('') +
    (IK.yuk
      ? '<div class="ik-bos">' + t('yukleniyor') + '</div>'
      : IK.hata
        ? '<div class="ik-bos">' +
          L3('Kayıtlar okunamadı.', 'Records could not be loaded.', 'Не удалось загрузить записи.') +
          '</div><button class="btn b-nt ik-daha" onclick="ikYukle()">' +
          L3('Yeniden Dene', 'Try Again', 'Повторить') +
          '</button>'
        : (l.length
            ? ''
            : '<div class="empty" style="padding:28px 0;"><div class="empty-icon">📋</div><div class="empty-text">' +
              L3('Bu tarihlerde kayıt yok', 'No records in these dates', 'За эти даты записей нет') +
              '</div></div>') +
          (IK.bitti || !IK.kayit.length
            ? ''
            : '<button class="btn b-nt ik-daha" onclick="ikYukle()">' +
              L3('Daha Eski Kayıtlar', 'Older Records', 'Более ранние записи') +
              '</button>'));
}
export function ikMenu() {
  const b = document.getElementById('drawerBtnIslem');
  if (b) b.style.display = ikGorebilir() ? '' : 'none';
}

export function baslat() {
  [
    ['tr', 'İşlem Kayıtları'],
    ['en', 'Activity Log'],
    ['ru', 'Журнал действий']
  ].forEach(([d, v]) => (TRANSLATIONS[d].ik_baslik = v));
  ['pointerdown', 'keydown'].forEach(o =>
    document.addEventListener(o, () => (IK.dokunus = Date.now()), { capture: true, passive: true })
  );
  sarmala(
    'fsFetch',
    (/** @type {Function} */ asil) =>
      (/** @type {string} */ url, /** @type {{ body?: string, headers?: any, method: string } | undefined} */ opts) =>
        ikYaz(asil, url, opts)
  );
  ['donmaIsle', 'ozelPaketAktifOnar', 'ozelPaketTutarlilikOnar'].forEach(ad =>
    sarmala(
      ad,
      (/** @type {Function} */ asil) =>
        function () {
          IK.oto++;
          let r;
          try {
            r = asil.apply(this, arguments);
          } finally {
            if (!(r && r.then)) IK.oto--;
          }
          return r && r.then ? r.finally(() => IK.oto--) : r;
        }
    )
  );
  sarmala(
    'onayKarar',
    (/** @type {Function} */ asil) =>
      async function () {
        try {
          return await asil.apply(this, arguments);
        } finally {
          IK.talep = '';
        }
      }
  );
  sarmala(
    'goBack',
    (/** @type {Function} */ asil) =>
      function () {
        if (PAGE === 'islem' && IK.konu) {
          IK.konu = '';
          setTopbar(true, t('ik_baslik'));
          ikCiz();
          window.scrollTo(0, 0);
          return;
        }
        return asil.apply(this, arguments);
      }
  );
  sarmala(
    'applyLang',
    (/** @type {Function} */ asil) =>
      function () {
        const r = asil.apply(this, arguments);
        if (PAGE === 'islem') {
          setTopbar(
            true,
            IK.konu ? L3(.../** @type {any} */ (IK_KONU.find(x => x[0] === IK.konu))[3]) : t('ik_baslik')
          );
          ikCiz();
        }
        return r;
      }
  );
  sarmala(
    'yetkiUygula',
    (/** @type {Function} */ asil) =>
      function () {
        const r = asil.apply(this, arguments);
        ikMenu();
        return r;
      }
  );
}
