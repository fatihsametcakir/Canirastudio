import { kilitMetni, kullanimNedenleri } from './kullanim-nedenleri.js';
import { adet, esc, gunluk, ham, kisiAd, sahipUyari } from './silme-kilidi-metin.js';
import { S } from '../cekirdek/durum.js';
import { kayitCikar } from '../cekirdek/havuz.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { L3 } from '../dil/ceviri.js';
import { onayIste } from '../onay/onay-talebi.js';
import { showToast, toastGoster } from '../ortak/bildirim-kutusu.js';
import { closeModal, confirm_, openModal } from '../ortak/pencere.js';
import { dansAdCevir, dansListe, dansTuruId } from '../sinif/dans-turleri.js';
import { _VERI_SIL, veriSilSiniflar } from './silme-secimi.js';
import { drawerKapat } from '../ortak/yan-menu.js';
import { fsTumBelgeler } from '../cekirdek/firestore.js';
import { listeFarklari } from '../ortak/liste-farklari.js';

/* ── Öğrenci / Sınıf Sil ── */
export function veriSilListele() {
  const n = (/** @type {string} */ s) => String(s || '').toLocaleLowerCase('tr-TR'),
    q = n(document.getElementById('veri-sil-ara').value).trim(),
    og = _VERI_SIL.tur === 'ogrenci';
  const L = (
    og
      ? ham('ogrenciler').map((/** @type {Ogrenci} */ o) => ({
          id: o.id,
          ad: kisiAd(o),
          d: [
            (o.durum || 'aktif') === 'pasif' ? L3('Pasif', 'Inactive', 'Неактивен') : L3('Aktif', 'Active', 'Активен'),
            ham('siniflar')
              .filter((/** @type {Sinif} */ s) =>
                (s.kayitlar || []).some((/** @type {Kayit} */ k) => k.ogrenciId === o.id)
              )
              .map((/** @type {Sinif} */ s) => s.ad)
              .join(', ') || L3('Sınıfsız', 'No Class', 'Без группы')
          ]
        }))
      : veriSilSiniflar()
          .filter(s => _VERI_SIL.sinif === 'hepsi' || s.id === _VERI_SIL.sinif)
          .map(s => ({
            id: s.id,
            ad: s.ad,
            d: [
              (s.durum || 'aktif') === 'pasif' ? L3('Kapalı', 'Closed', 'Закрыта') : L3('Açık', 'Open', 'Открыта'),
              adet((s.kayitlar || []).length, L3('öğrenci', 'students', 'учеников'))
            ]
          }))
  )
    .filter((/** @type {{ ad: string, d: string[], id: string }} */ x) => !q || n(x.ad).includes(q))
    .map((/** @type {{ ad: string, d: string[], id: string }} */ x) => ({
      ...x,
      k: kullanimNedenleri(_VERI_SIL.tur, x.id)
    }))
    .sort(
      (
        /** @type {{ ad: string, d: string[], id: string, k: string[] }} */ a,
        /** @type {{ ad: string, d: string[], id: string, k: string[] }} */ b
      ) => !!a.k.length - !!b.k.length || a.ad.localeCompare(b.ad, 'tr')
    );
  document.getElementById('veri-sil-liste').innerHTML = L.length
    ? L.slice(0, 80)
        .map(
          (/** @type {{ ad: string, d: string[], id: string, k: string[] }} */ x) =>
            '<div class="th-satir' +
            (x.k.length ? ' th-kilit' : '') +
            '" onclick="veriSilSec(\'' +
            x.id +
            '\')"><b>' +
            esc(x.ad) +
            '</b><span>' +
            esc(x.k.length ? kilitMetni(x.k) : x.d.join(' · ')) +
            '</span></div>'
        )
        .join('') +
      (L.length > 80
        ? '<div class="th-yok">' +
          L3('Daha fazlası için isim arayın', 'Search by name for more', 'Ищите по имени') +
          ' (' +
          (L.length - 80) +
          ')</div>'
        : '')
    : '<div class="th-yok">' + L3('Sonuç bulunamadı', 'No results', 'Ничего не найдено') + '</div>';
}
export function veriSilSec(id) {
  const og = _VERI_SIL.tur === 'ogrenci',
    x = (og ? ham('ogrenciler') : veriSilSiniflar()).find((/** @type {Ogrenci} */ z) => z.id === id);
  if (!x) return;
  _VERI_SIL.id = id;
  const k = kullanimNedenleri(_VERI_SIL.tur, id),
    g = (/** @type {string} */ i) => document.getElementById(i),
    kay = og
      ? ham('siniflar').filter((/** @type {Sinif} */ s) =>
          (s.kayitlar || []).some((/** @type {Kayit} */ z) => z.ogrenciId === id)
        ).length
      : (x.kayitlar || []).length;
  g('veri-sil-ozet').innerHTML =
    '<div class="sk-bas">' +
    esc(og ? kisiAd(x) : x.ad) +
    '</div>' +
    (k.length
      ? '<div class="sk-metin">' +
        L3(
          'Kullanılmış kayıt silinemez:',
          'A used record cannot be deleted:',
          'Использованную запись удалить нельзя:'
        ) +
        '</div>' +
        k.map(z => '<div class="sk-satir engel"><span>' + esc(z) + '</span></div>').join('') +
        '<div class="sk-metin" style="margin-top:8px;">' +
        (og
          ? L3(
              'Bırakan öğrenciyi pasife alın.',
              'Make a student who leaves inactive.',
              'Ушедшего ученика сделайте неактивным.'
            )
          : L3(
              'Kullanılmayan sınıfı kapatın.',
              'Close a class you no longer use.',
              'Закройте неиспользуемую группу.'
            )) +
        '</div>' +
        (og && !x.yildizli
          ? '<button class="btn btn-ghost" style="width:100%;margin-top:8px;" id="yildizla-btn" onclick="ogrenciYildizla(\'' +
            id +
            '\')">' +
            L3('Bilgilerini Yıldızla', 'Mask Personal Details', 'Скрыть личные данные') +
            '</button>'
          : '')
      : '<div class="sk-metin">' +
        L3(
          'Hiç kullanılmamış, kalıcı olarak silinecek.',
          'Never used; it will be deleted permanently.',
          'Не использовалась, будет удалена навсегда.'
        ) +
        (kay
          ? ' ' +
            (og
              ? L3('Sınıf kaydı da kalkar: ', 'Class records also removed: ', 'Записи в группах: ')
              : L3('Öğrenci kaydı da kalkar: ', 'Student records also removed: ', 'Записи учеников: ')) +
            kay
          : '') +
        '</div>');
  g('veri-sil-sifre-alani').style.display = g('veri-sil-btn').style.display = k.length ? 'none' : 'block';
  g('veri-sil-liste-alani').style.display = 'none';
  g('veri-sil-onay-alani').style.display = 'block';
  g('veri-sil-sifre').value = '';
  g('veri-sil-hata').style.display = 'none';
}
/* ── Eğitmen / Asistan / Dans Türü / Kayıt Formu Sil (Tehlikeli İşlemler) ── */
let SK_TUR = '',
  /** @type {any[]} */ SK_L = [];
const SKB = () => ({
  egitmen: L3('Eğitmen Sil', 'Delete Instructor', 'Удалить преподавателя'),
  asistan: L3('Asistan Sil', 'Delete Assistant', 'Удалить ассистента'),
  dans: L3('Dans Türü Sil', 'Delete Dance Type', 'Удалить тип танца'),
  form: L3('Kayıt Formu Sil', 'Delete Registration Form', 'Удалить анкету')
});
/** @param {string} tur */
export async function skSilAc(tur) {
  if (!sahipUyari()) return;
  try {
    drawerKapat();
  } catch (e) {}
  SK_TUR = tur;
  SK_L = /** @type {any} */ (null);
  document.getElementById('th-baslik').textContent = SKB()[tur];
  document.getElementById('th-not').textContent =
    tur === 'form'
      ? L3(
          'Öğrenci olan kişinin formu silinemez.',
          'A form that became a student cannot be deleted.',
          'Анкету, ставшую учеником, удалить нельзя.'
        )
      : L3(
          'Yalnızca hiç kullanılmamış kayıt silinir. Silinen geri alınamaz.',
          'Only never-used records can be deleted. This cannot be undone.',
          'Удаляются только неиспользованные записи. Отменить нельзя.'
        );
  document.getElementById('th-liste').innerHTML = '<div class="th-yok">…</div>';
  openModal('m-th-sec');
  try {
    if (tur === 'egitmen')
      SK_L = ham('egitmenler').map((/** @type {Egitmen} */ e) => ({
        id: e.id,
        ad: e.ad,
        k: kullanimNedenleri('egitmen', e.id)
      }));
    else if (tur === 'dans')
      SK_L = dansListe().map((/** @type {{ ad: string, id: string }} */ d) => {
        const n = ham('siniflar').filter((/** @type {Sinif} */ s) => dansTuruId(s) === String(d.id)).length;
        return {
          id: String(d.id),
          ad: dansAdCevir(d.ad),
          k: n
            ? [adet(n, L3('sınıf', 'classes', 'групп'))]
            : dansListe().length < 2
              ? [L3('en az bir tür kalmalı', 'at least one must remain', 'должен остаться один')]
              : []
        };
      });
    else if (tur === 'asistan') {
      const [a, l] = await Promise.all([fsTumBelgeler('asistan_hesaplar'), fsTumBelgeler('yoklama_log')]);
      SK_L = a.map(h => {
        const n = l.filter(x => x.kaydedenId === h.id).length;
        const k = kullanimNedenleri('asistan', h.id);
        return {
          id: h.id,
          ad: h.ad + ' (@' + h.kullanici + ')',
          k: k.length ? k : n ? [adet(n, L3('yoklama', 'attendance', 'посещений'))] : []
        };
      });
    } else
      SK_L = (await fsTumBelgeler('kayit_basvurulari'))
        .sort((a, b) => (b.olusturma || 0) - (a.olusturma || 0))
        .map(b => {
          const u =
            b.durum === 'onaylandi' || ham('ogrenciler').some((/** @type {Ogrenci} */ o) => o.kayitBasvuruId === b.id);
          return {
            id: b.id,
            ad: kisiAd(b.ogrenci),
            alt:
              b.durum === 'reddedildi'
                ? L3('Reddedildi', 'Rejected', 'Отклонена')
                : L3('Bekliyor', 'Pending', 'Ожидает'),
            k: u ? [L3('öğrenci olarak eklendi', 'added as a student', 'добавлен как ученик')] : []
          };
        });
  } catch (e) {
    SK_L = [];
    showToast(e.message, 'error');
  }
  if (SK_TUR === tur) skCiz();
}
function skCiz() {
  SK_L.sort((a, b) => !!a.k.length - !!b.k.length);
  document.getElementById('th-liste').innerHTML = SK_L.length
    ? SK_L.map(
        (x, i) =>
          '<div class="th-satir' +
          (x.k.length ? ' th-kilit' : '') +
          '" onclick="skSec(' +
          i +
          ')"><b>' +
          esc(x.ad) +
          '</b><span>' +
          esc(x.k.length ? kilitMetni(x.k) : x.alt || L3('Hiç kullanılmamış', 'Never used', 'Не использовалась')) +
          '</span></div>'
      ).join('')
    : '<div class="th-yok">' + L3('Kayıt yok', 'No records', 'Нет записей') + '</div>';
}
/** @param {SayiYaziOlabilir} i */
export function skSec(i) {
  const x = SK_L[i],
    tur = SK_TUR;
  if (!x) return;
  if (x.k.length) {
    showToast(kilitMetni(x.k), 'error');
    return;
  }
  confirm_(
    L3('Kalıcı Olarak Silinsin mi?', 'Delete Permanently?', 'Удалить навсегда?'),
    x.ad,
    async () => {
      try {
        if (tur === 'dans') {
          const l = dansListe(),
            y = l.filter(d => String(d.id) !== x.id);
          if (
            await onayIste(
              'dans_ayar',
              'danslar',
              L3('Dans türü değişikliği talebi', 'Dance type change request', 'Запрос на изменение типов танца'),
              [],
              listeFarklari(l, y, L3('Dans türü', 'Dance type', 'Тип танца')),
              { liste: y }
            )
          )
            closeModal('m-th-sec');
          return;
        }
        await db
          .collection({ egitmen: 'egitmenler', asistan: 'asistan_hesaplar', form: 'kayit_basvurulari' }[tur])
          .doc(x.id)
          .delete();
        gunluk(L3('Silindi', 'Deleted', 'Удалено') + ': ' + x.ad, [SKB()[tur]]);
        SK_L = SK_L.filter(z => z !== x);
        skCiz();
        toastGoster('✓ ' + L3('Silindi', 'Deleted', 'Удалено'));
        if (tur === 'egitmen') {
          kayitCikar('egitmenler', e => e.id === x.id);
          _poll('egitmenler');
        }
      } catch (e) {
        showToast(e.message, 'error');
      }
    },
    false,
    L3('Sil', 'Delete', 'Удалить')
  );
}
