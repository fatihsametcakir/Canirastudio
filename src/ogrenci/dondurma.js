import { L3, LANG, LC } from '../dil/ceviri.js';
import {
  donmaAktif,
  donmaDersSay,
  donmaDersYuru,
  donmaEnAz,
  donmaGun,
  donmaKullanim,
  donmaPlan,
  donmaSonu
} from '../hesap/dondurma-kurallari.js';
import { bugunTarih, formatDateTamYil, formatDateUzun } from '../cekirdek/tarih.js';
import { S } from '../cekirdek/durum.js';
import { YAZMA_RED_MESAJ, yazabilir } from '../yonetim/yetkiler.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { closeModal, confirm_, openModal } from '../ortak/pencere.js';
import { renderAll, setSyncing } from '../uygulama/veri-akisi.js';
import { donmaKaydet, donmaYaz } from './dondurma-kaydi.js';
import { ogrenciOlayKaydi } from './ogrenci-gecmisi.js';
import { ogDetayHak } from './detay-islemleri.js';
import { dersSiniri } from '../hesap/ders-saati.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';
import { _poll } from '../cekirdek/veritabani.js';
import { kayitIslemAcikysaYenile } from './kayit-islemleri.js';
import { renderOgDetay } from './ogrenci-detayi.js';
import { uyeTuruAd } from './uye-turu.js';

// ── Dondurma penceresi ──
/** @type {any} */ export let DNM = null;
function donmaTarihUzun(d) {
  return new Date(d + 'T00:00:00').toLocaleDateString(LC(), { day: 'numeric', month: 'long', weekday: 'long' });
}
/** @param {number} n */
function donmaDersYaz(n) {
  return LANG === 'en' ? n + ' Lesson' + (n === 1 ? '' : 's') : LANG === 'ru' ? n + ' ур.' : n + ' Ders';
}
/** @param {string} ogId @param {string} siId */
export function donmaKisa(ogId, siId) {
  // hap metni: donuksa/planlıysa tarihleri
  const g = donmaAktif(ogId, siId);
  if (!g) return '';
  return (
    (g.tarih > bugunTarih()
      ? L3('Planlı Dondurma', 'Planned Freeze', 'План заморозки')
      : L3('Dondurma', 'Freeze', 'Заморозка')) +
    ': ' +
    formatDateUzun(g.tarih) +
    ' – ' +
    formatDateUzun(donmaGun(/** @type {Donma} */ (g.donma).son, 1))
  );
}
/** @param {string} ogId @param {string} siId */
export function donmaHakMetni(ogId, siId) {
  const u = donmaKullanim(ogId, siId);
  return (
    L3('Dondurma Hakkı', 'Freeze Allowance', 'Право на заморозку') +
    ': ' +
    (u.kalan > 0 ? donmaDersYaz(u.kalan) + (u.ders ? ' / ' + u.hak : '') : L3('Kullanıldı', 'Used', 'Использовано'))
  );
}
// Dondurma hakkı bitmişse (planlı dondurma iptal edilebilir kalır) düğme kapanır
/** @param {string} ogId @param {string} siId */
export function donmaHakBittiMi(ogId, siId) {
  return donmaKullanim(ogId, siId).kalan < 1 && !donmaPlan(ogId, siId);
}
/** @param {string} ogId @param {string} siId */
export function donmaHakBittiMetni(ogId, siId) {
  return (
    L3(
      'Dondurma hakkı bitti. Yeni hak: ',
      'No freeze allowance left. Renews on: ',
      'Права на заморозку больше нет. Обновится: '
    ) + formatDateTamYil(donmaKullanim(ogId, siId).donem.bit)
  );
}
/** @param {string} siId @param {string | null} kayitId */
export function dondurmaAc(siId, kayitId) {
  const si = S.siniflar.find(s => s.id === siId),
    k = si && (si.kayitlar || []).find(x => x.id === kayitId);
  if (!k) return;
  if (!yazabilir('ogrenci')) {
    showToast(YAZMA_RED_MESAJ, 'error');
    return;
  }
  const og = S.ogrenciler.find(o => o.id === k.ogrenciId) || /** @type {Partial<Ogrenci>} */ ({}),
    plan = donmaPlan(k.ogrenciId, siId);
  if (plan) {
    confirm_(
      L3('Planlı dondurma iptal edilsin mi?', 'Cancel the planned freeze?', 'Отменить план заморозки?'),
      (og.ad || '') + ' ' + (og.soyad || '') + ' · ' + si.ad + '\n' + donmaKisa(k.ogrenciId, siId),
      async () => {
        setSyncing(true);
        try {
          await donmaKaydet(
            siId,
            kayitId,
            x => {
              const { donmaBas, donmaSon, ...kal } = x;
              return { ...kal, donduruldu: false };
            },
            ogrenciOlayKaydi(k.ogrenciId, siId, si.ad, 'coz', null, null, { tarih: plan.tarih, iptal: true })
          );
          showToast(
            L3('Planlı dondurma iptal edildi ✓', 'Planned freeze cancelled ✓', 'План заморозки отменён ✓'),
            'success'
          );
        } catch (e) {
          showToast(L3('İşlem tamamlanamadı: ', 'Could not complete: ', 'Не удалось: ') + e.message, 'error');
        }
        setSyncing(false);
        donmaSonrasi();
      }
    );
    return;
  }
  DNM = { siId, kayitId, ogId: k.ogrenciId };
  document.getElementById('dnm-baslik').textContent = ((og.ad || '') + ' ' + (og.soyad || '')).trim();
  document.getElementById('dnm-alt').textContent = si.ad + ' · ' + ogDetayHak(k.ogrenciId, siId);
  donmaTurSec(null);
  if (og.okulOgrencisi) donmaTurSec('ogr'); // Öğrenci olarak dondurulmuş kişi hep Öğrenci'dir; diğerlerinde seçim zorunlu
  document.getElementById('dnm-tur-et').textContent = L3(
    'Üye Türü (Zorunlu)',
    'Member Type (Required)',
    'Тип участника (обязат.)'
  );
  [
    [
      'std',
      L3('Standart Üye', 'Standard Member', 'Обычный участник'),
      L3('4 ders, tek seferde', '4 lessons, one time', '4 урока, один раз')
    ],
    [
      'ogr',
      L3('Öğrenci', 'Student', 'Учащийся'),
      L3('8 ders, bölünebilir', '8 lessons, can be split', '8 уроков, частями')
    ]
  ].forEach(x => {
    const e = document.getElementById('dnm-tur-' + x[0]);
    e.querySelector('b').textContent = x[1];
    e.querySelector('small').textContent = x[2];
  });
  document.getElementById('dnm-bas-et').textContent = L3('Başlangıç', 'Start', 'Начало');
  document.getElementById('dnm-son-et').textContent = L3('Bitiş (opsiyonel)', 'End (optional)', 'Конец (необяз.)');
  document.getElementById('dnm-not-et').textContent = L3(
    'Açıklama (opsiyonel)',
    'Note (optional)',
    'Комментарий (необяз.)'
  );
  document.getElementById('dnm-not').value = '';
  const b = document.getElementById('dnm-bas'),
    s = document.getElementById('dnm-son');
  b.min = dersSiniri(si);
  b.value = dersSiniri(si);
  s.value = '';
  donmaCiz();
  openModal('m-dondur');
}
/** @param {Sinif} si @param {Kayit} k @param {string} son @param {any} ogr */
export function donmaPlanla(si, k, bas, son, ogr) {
  // seçimin sonucu; hata varsa yalnız {hata,...}
  const bugun = bugunTarih(),
    sinir = dersSiniri(si),
    u = donmaKullanim(k.ogrenciId, si.id, bas || sinir, ogr),
    r = { u };
  if (ogr == null)
    return {
      ...r,
      secimYok: true,
      hata: L3(
        'Önce üye türünü seçin: Standart Üye ya da Öğrenci.',
        'First pick the member type: Standard Member or Student.',
        'Сначала выберите тип: обычный участник или учащийся.'
      )
    };
  if (!bas) return { ...r, hata: L3('Başlangıç tarihi seçin.', 'Pick a start date.', 'Выберите дату начала.') };
  if (bas < bugun)
    return {
      ...r,
      hata: L3(
        'Başlangıç geçmiş bir tarih olamaz.',
        'The start can’t be in the past.',
        'Начало не может быть в прошлом.'
      )
    };
  if (bas < sinir)
    return {
      ...r,
      hata: L3(
        'Bugünkü dersin saati geçti, yapılmış sayılır. Dondurma en erken yarın başlar.',
        'Today’s lesson time has passed, it counts as done. The freeze can start tomorrow at the earliest.',
        'Время сегодняшнего урока прошло, он засчитан. Заморозка возможна только с завтрашнего дня.'
      )
    };
  if (u.kalan < 1)
    return {
      ...r,
      hata:
        L3(
          'Bu dönem için dondurma hakkı kalmadı. Yeni hak: ',
          'No freeze allowance left. Renews on: ',
          'Права на заморозку больше нет. Обновится: '
        ) + formatDateTamYil(u.donem.bit)
    };
  if (k.tip === 'paket') {
    const h = hesaplaKayit(k.ogrenciId, si.id);
    if (!h || donmaDersSay(si, sinir, bas) >= (h.hak || 0))
      return {
        ...r,
        hata: L3(
          'Bu tarihte dersi kalmıyor, dondurulamaz.',
          'No lessons will be left by that date.',
          'К этой дате уроков не останется.'
        )
      };
  }
  // Bitiş = yeniden açıldığı gün; o günkü derse girer. En geç: hak dolunca dönülen ders günü; en erken: 2. donan dersin ertesi günü
  r.enGec = donmaGun(donmaSonu(si, bas, u.kalan), 1);
  r.enErken = donmaGun(donmaSonu(si, bas, donmaEnAz(u.kalan) - 1), 2);
  if (son) {
    if (son < r.enErken)
      return {
        ...r,
        hata:
          L3(
            'En az 2 ders dondurulur. En erken bitiş: ',
            'At least 2 lessons. Earliest end: ',
            'Минимум 2 урока. Самый ранний конец: '
          ) + formatDateUzun(r.enErken)
      };
    if (son > r.enGec)
      return {
        ...r,
        hata:
          L3(
            'En fazla ' + u.kalan + ' ders dondurulur. En geç bitiş: ',
            'At most ' + u.kalan + ' lessons. Latest end: ',
            'Максимум уроков: ' + u.kalan + '. Самый поздний конец: '
          ) + formatDateUzun(r.enGec)
      };
  }
  r.son = donmaGun(son || r.enGec, -1);
  r.acik = !son;
  r.ders = donmaDersSay(si, bas, donmaGun(r.son, 1));
  r.donus = donmaDersYuru(si, donmaGun(r.son, 1), () => true);
  if (k.tip === 'paket') {
    // yeni bitiş: olay bellekte denenir, hemen geri alınır
    const h0 = hesaplaKayit(k.ogrenciId, si.id),
      g = {
        id: '_dene',
        ogrenciId: k.ogrenciId,
        sinifId: si.id,
        olay: 'dondur',
        tarih: bas,
        olusturma: Date.now() + 1e6,
        donma: { son: r.son }
      };
    S.ogrenciGecmisi.push(g);
    let h1;
    try {
      h1 = hesaplaKayit(k.ogrenciId, si.id);
    } finally {
      S.ogrenciGecmisi.pop();
    }
    r.once = h0 && h0.bitisTarih;
    r.sonra = h1 && h1.bitisTarih;
  }
  return r;
}
/** @param {string | null} t */
export function donmaTurSec(t) {
  // 'std' | 'ogr' | null
  const kilit = !!(
    DNM && (S.ogrenciler.find(o => o.id === DNM.ogId) || /** @type {Partial<Ogrenci>} */ ({})).okulOgrencisi
  );
  if (kilit && t === 'std') {
    showToast(
      L3(
        'Öğrenci olarak kayıtlı. Öğrenci Düzenle’den değişir.',
        'Registered as Student. Change it in Edit Student.',
        'Записан как учащийся. Меняется в карточке.'
      ),
      'error'
    );
    return;
  }
  ['std', 'ogr'].forEach(x => {
    const e = document.getElementById('dnm-tur-' + x);
    e.classList.toggle('sec', x === t);
    e.setAttribute('aria-checked', x === t ? 'true' : 'false');
    e.classList.toggle('kapali', kilit && x === 'std');
  });
  if (DNM) DNM.tur = t;
}
function donmaOku() {
  const v = id => document.getElementById(id).value;
  return {
    bas: v('dnm-bas'),
    son: v('dnm-son'),
    ogr: DNM && DNM.tur ? DNM.tur === 'ogr' : null,
    not: v('dnm-not').trim()
  };
}
// Bitiş takviminde yalnızca ders günleri açık: en az sayıdan kalan hakka kadar, her biri yeniden derse girdiği gün
/** @param {Sinif} si @param {number} kalan */
export function donmaBitisGunleri(si, bas, kalan) {
  const l = [];
  for (let n = donmaEnAz(kalan); n <= kalan; n++) l.push(donmaGun(donmaSonu(si, bas, n), 1));
  return l;
}
/** @param {Sinif} si @param {Kayit} k */
function donmaBitisListesi(si, k) {
  const s = document.getElementById('dnm-son'),
    o = donmaOku(),
    r = donmaPlanla(si, k, o.bas, '', o.ogr),
    l = r.hata ? [] : donmaBitisGunleri(si, o.bas, r.u.kalan),
    h = l.join(',');
  if (s.getAttribute('data-gunler') !== h) s.setAttribute('data-gunler', h);
  if (s.value && !l.includes(s.value)) s.value = '';
  if (s.disabled !== !l.length) s.disabled = !l.length;
}
export function donmaCiz() {
  if (!DNM) return;
  const si = S.siniflar.find(s => s.id === DNM.siId),
    k = si && si.kayitlar.find(x => x.id === DNM.kayitId);
  if (!k) return;
  donmaBitisListesi(si, k);
  const o = donmaOku(),
    r = donmaPlanla(si, k, o.bas, o.son, o.ogr);
  const sat = (a, b) => '<div class="dnm-sat"><span>' + a + '</span><b>' + b + '</b></div>';
  document.getElementById('dnm-ozet').className = 'dnm-ozet' + (r.hata ? ' hatali' : '');
  document.getElementById('dnm-ozet').innerHTML =
    (r.secimYok
      ? ''
      : sat(
          L3('Kalan dondurma hakkı', 'Freeze allowance left', 'Осталось права на заморозку'),
          r.u.kalan > 0 ? donmaDersYaz(r.u.kalan) : L3('Yok', 'None', 'Нет')
        )) +
    (r.hata
      ? '<div class="dnm-uyari">' + r.hata + '</div>'
      : sat(L3('Dondurulacak', 'To freeze', 'Заморозится'), donmaDersYaz(r.ders)) +
        sat(L3('Dönüş dersi', 'First lesson back', 'Первый урок после'), donmaTarihUzun(r.donus)) +
        (r.sonra
          ? sat(
              L3('Paket bitişi', 'Package ends', 'Конец пакета'),
              (r.once !== r.sonra ? formatDateUzun(r.once) + ' → ' : '') + formatDateUzun(r.sonra)
            )
          : '') +
        '<div class="dnm-not">' +
        (dersSiniri(si) > bugunTarih()
          ? L3(
              'Bugünkü dersin saati geçti, yapılmış sayılır. ',
              'Today’s lesson time has passed, it counts as done. ',
              'Время сегодняшнего урока прошло, он засчитан. '
            )
          : '') +
        (r.acik
          ? L3(
              'Bitiş seçmediniz: hakkı dolunca kendiliğinden çözülür.',
              'No end picked: it unfreezes by itself when the allowance is used.',
              'Конец не выбран: разморозится сама, когда право закончится.'
            )
          : L3(
              'Bitiş günü kendiliğinden çözülür, o gün ders varsa girer.',
              'It unfreezes by itself on the end date, that day’s lesson counts.',
              'Разморозится сама в день окончания, урок в этот день засчитывается.'
            )) +
        (!r.u.ogr && r.ders < r.u.kalan
          ? ' ' +
            L3(
              'Standart hak tek seferdir: kalan ' + (r.u.kalan - r.ders) + ' ders sonra kullanılamaz.',
              'The standard allowance is one-time: the other ' + (r.u.kalan - r.ders) + ' can’t be used later.',
              'Стандартное право разовое: оставшиеся уроки (' + (r.u.kalan - r.ders) + ') потом использовать нельзя.'
            )
          : '') +
        '</div>');
  const b = document.getElementById('dnm-kaydet');
  b.disabled = !!r.hata;
  b.textContent = r.hata
    ? L3('Dondur', 'Freeze', 'Заморозить')
    : L3(r.ders + ' Ders Dondur', 'Freeze ' + donmaDersYaz(r.ders), 'Заморозить: ' + donmaDersYaz(r.ders));
}
export async function dondurKaydet() {
  if (!DNM || DNM.mesgul) return;
  const c = DNM,
    si = S.siniflar.find(s => s.id === c.siId),
    k = si && si.kayitlar.find(x => x.id === c.kayitId);
  if (!k) return;
  const o = donmaOku(),
    r = donmaPlanla(si, k, o.bas, o.son, o.ogr);
  if (r.hata) {
    donmaCiz();
    return;
  }
  c.mesgul = true;
  setSyncing(true);
  try {
    await donmaYaz(c.siId, c.kayitId, { bas: o.bas, son: r.son, ders: r.ders, acik: r.acik, ogr: o.ogr, not: o.not });
    closeModal('m-dondur');
    _poll('siniflar');
    _poll('ogrenciGecmisi');
    showToast(
      o.bas > bugunTarih()
        ? L3('Dondurma planlandı ✓', 'Freeze planned ✓', 'Заморозка запланирована ✓')
        : L3('Dondurma uygulandı ✓', 'Freeze applied ✓', 'Заморозка применена ✓'),
      'success'
    );
    donmaSonrasi();
  } catch (e) {
    showToast(L3('Kaydedilemedi: ', 'Not saved: ', 'Не сохранено: ') + (e.message || e), 'error');
  }
  setSyncing(false);
  c.mesgul = false;
}
function donmaSonrasi() {
  try {
    renderAll();
  } catch (e) {}
  try {
    kayitIslemAcikysaYenile();
  } catch (e) {}
  try {
    const m = document.getElementById('m-og-detay');
    if (m && m.classList.contains('open')) renderOgDetay();
  } catch (e) {}
}
export const donmaCozAd = g =>
  g.otomatik
    ? L3('Dondurması Otomatik Çözüldü', 'Unfrozen Automatically', 'Разморожен автоматически')
    : L3('Dondurması Manuel Çözüldü', 'Unfrozen Manually', 'Разморожен вручную'); // zil
/** @param {GecmisOlay} g */
export function donmaOlayAlt(g) {
  // öğrenci geçmişi satırı
  if (g.olay === 'uye_turu_degisti' && g.uyeTuru) return uyeTuruAd(g.uyeTuru.eski) + ' → ' + uyeTuruAd(g.uyeTuru.yeni);
  if (g.olay === 'dondur' && g.donma)
    return (
      formatDateTamYil(g.tarih) +
      ' – ' +
      formatDateTamYil(donmaGun(g.donma.son, 1)) +
      ' · ' +
      donmaDersYaz(/** @type {number} */ (g.donma.ders)) +
      (g.donma.ogr ? ' · ' + L3('Öğrenci', 'Student Status', 'Учащийся') : '')
    );
  if (g.olay === 'coz' && g.otomatik)
    return L3(
      'Süresi doldu, kendiliğinden çözüldü',
      'Time was up, unfrozen automatically',
      'Срок истёк, разморожено автоматически'
    );
  if (g.olay === 'coz' && g.iptal)
    return L3('Planlı dondurma iptal edildi', 'Planned freeze cancelled', 'План заморозки отменён');
  return '';
}
