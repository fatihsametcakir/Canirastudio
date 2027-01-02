import { sinifAcikMi, telafiGectiMi, telafiKilitliMi } from './sinif-acilisi.js';
import { sinifOlayEkle } from './sinif-gecmisi.js';
import { S } from '../cekirdek/durum.js';
import { kayitYenile } from '../cekirdek/havuz.js';
import { AUTH } from '../cekirdek/oturum.js';
import { bugunTarih, formatDate, otTarihStr } from '../cekirdek/tarih.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { L3, LC } from '../dil/ceviri.js';
import { sinifGunNo, sinifGunTarihte } from '../hesap/sinif-gunleri.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { closeModal, openModal } from '../ortak/pencere.js';
import { renderAll, setSyncing } from '../cekirdek/cizim.js';
import { gecmisOnay, gecmiseEkleOnay } from '../yonetim/gecmis-kayit-izni.js';
import { telafiYazilari } from './telafi-aciklamasi.js';

/* TELAFİ DERSİ */
let _TEL = null;
/** @param {string} s */
function telafiHm(s) {
  const p = String(s || '').split(':');
  return { h: parseInt(p[0], 10) || 0, m: parseInt(p[1] || '0', 10) || 0 };
}
/** @param {string} s @param {number} dk */
function telafiSaatArti(s, dk) {
  const x = telafiHm(s);
  let t = x.h * 60 + x.m + dk;
  t = ((t % 1440) + 1440) % 1440;
  return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
}
/** @param {string} ts */
function telafiGunAd(ts) {
  try {
    const g = new Date(ts + 'T00:00:00').toLocaleDateString(LC(), { weekday: 'long' });
    return g.charAt(0).toLocaleUpperCase(LC()) + g.slice(1);
  } catch (e) {
    return '';
  }
}
/** @param {string} siId */
export function telafiAc(siId) {
  const si = S.siniflar.find(x => x.id === siId);
  if (!si || si.durum === 'pasif') return;
  if (sinifGunNo(si) < 0) {
    showToast(
      L3(
        'Sınıfın ders günü belirlenemedi',
        'The class day could not be determined',
        'Не удалось определить день занятия'
      ),
      'error'
    );
    return;
  }
  _TEL = { siId, tur: 'ayri' };
  telafiCiz();
  openModal('m-telafi');
  telafiYazilari();
}
/** @param {Sinif} si */
function telafiBlokTarihleri(si) {
  const bugun = bugunTarih();
  const tatil = new Set([...(S.tatiller || []).map(t => t.tarih), ...(si.iptalTarihleri || [])]);
  const liste = [];
  let d = new Date(bugun + 'T00:00:00');
  let g = 0;
  while (liste.length < 6 && g < 400) {
    const ts = otTarihStr(d);
    if (sinifGunTarihte(si, ts) === d.getDay() && sinifAcikMi(si, ts) && !tatil.has(ts)) liste.push(ts);
    d.setDate(d.getDate() + 1);
    g++;
  }
  return liste;
}
function telafiCiz() {
  const c = _TEL;
  if (!c) return;
  const si = S.siniflar.find(x => x.id === c.siId);
  if (!si) return;
  document.getElementById('tel-baslik').textContent =
    '⏱ ' + L3('Telafi Dersi', 'Make-up Lesson', 'Отработка') + ' — ' + si.ad;
  const iptalAdaylari = [...new Set([...(si.iptalTarihleri || []), ...(S.tatiller || []).map(t => t.tarih)])]
    .sort()
    .reverse()
    .slice(0, 10);
  const blok = telafiBlokTarihleri(si);
  const liste = (si.telafiler || []).slice().sort((a, b) => (b.tarih + b.saat).localeCompare(a.tarih + a.saat));
  /** @param {string} k @param {string} ad */
  const seg = (k, ad) =>
    '<button type="button" class="btn btn-sm ' +
    (c.tur === k ? 'btn-accent' : 'btn-ghost') +
    '" style="flex:1;padding:10px 6px;" onclick="telafiTur(\'' +
    k +
    '\')">' +
    ad +
    '</button>';
  document.getElementById('tel-icerik').innerHTML =
    '<div style="display:flex;gap:var(--bosluk,4px);margin-bottom:10px;">' +
    seg('ayri', L3('Başka Gün / Saat', 'Other Day / Time', 'Другой день / время')) +
    seg('blok', L3('Ders Günü 2 Saat', '2-Hour Block', '2 часа в день занятия')) +
    '</div>' +
    (c.tur === 'ayri'
      ? '<div class="field"><label>' +
        L3('Telafi tarihi', 'Make-up date', 'Дата отработки') +
        '</label><input id="tel-tarih" type="date" onchange="telafiOnizle()"/></div>' +
        '<div class="field"><label>' +
        L3('Saat', 'Time', 'Время') +
        '</label><input id="tel-saat" type="time" step="900" value="' +
        (si.saat || '19:00') +
        '" onchange="telafiOnizle()"/></div>'
      : blok.length
        ? '<div class="field"><label>' +
          L3('Ders günü', 'Class day', 'День занятия') +
          '</label><select id="tel-tarih" onchange="telafiOnizle()">' +
          blok
            .map(ts => '<option value="' + ts + '">' + telafiGunAd(ts) + ', ' + formatDate(ts) + '</option>')
            .join('') +
          '</select></div>' +
          '<div class="field"><label>' +
          L3('2. saatin başlangıcı', 'Start of the 2nd hour', 'Начало 2-го часа') +
          '</label><input id="tel-saat" type="time" step="900" value="' +
          telafiSaatArti(si.saat || '19:00', 60) +
          '" onchange="telafiOnizle()"/></div>'
        : '<div style="font-size:12.5px;color:var(--text3);margin:6px 0;">' +
          L3(
            'Önümüzdeki haftalarda uygun ders günü yok',
            'No suitable class day in the coming weeks',
            'Нет подходящих дней занятий в ближайшие недели'
          ) +
          '</div>') +
    (iptalAdaylari.length
      ? '<div class="field"><label>' +
        L3('Hangi dersin telafisi (isteğe bağlı)', 'Which lesson (optional)', 'Какое занятие (по желанию)') +
        '</label><select id="tel-iptal"><option value="">' +
        L3('Seçilmedi', 'Not selected', 'Не выбрано') +
        '</option>' +
        iptalAdaylari
          .map(ts => '<option value="' + ts + '">' + telafiGunAd(ts) + ', ' + formatDate(ts) + '</option>')
          .join('') +
        '</select></div>'
      : '') +
    (liste.length
      ? '<div style="font-size:13px;font-weight:600;margin:12px 0 6px;">' +
        L3('Planlı Telafiler', 'Planned Make-ups', 'Запланированные отработки') +
        '</div>' +
        liste
          .map(
            x =>
              '<div style="display:flex;align-items:center;gap:8px;padding:6px 10px;margin-bottom:var(--bosluk,4px);border-radius:var(--radius-sm);background:var(--surface2);font-size:12.5px;"><span style="flex:1;min-width:0;">⏱ ' +
              telafiGunAd(x.tarih) +
              ', ' +
              formatDate(x.tarih) +
              ' · ' +
              (x.saat || '') +
              '<span style="display:block;font-size:11px;color:var(--text3);">' +
              (x.tur === 'blok'
                ? L3('2 Saat Blok', '2-Hour Block', 'Блок 2 часа')
                : L3('Ayrı Gün', 'Separate Day', 'Отдельный день')) +
              '</span></span>' +
              (telafiKilitliMi(x)
                ? '<span class="tel-gecti" style="flex-shrink:0;font-size:11px;color:var(--text3);">' +
                  L3('Geçti', 'Past', 'Прошло') +
                  '</span>'
                : '<button class="btn btn-ghost btn-sm" style="flex-shrink:0;min-height:26px;padding:2px 9px;" onclick="telafiSil(\'' +
                  si.id +
                  "','" +
                  x.id +
                  '\')">✕</button>') +
              '</div>'
          )
          .join('')
      : '');
  telafiOnizle();
}
/** @param {unknown} k */
export function telafiTur(k) {
  if (!_TEL) return;
  _TEL.tur = k;
  telafiCiz();
}
/** @param {Sinif} si */
function telafiOgrenciSayisi(si) {
  return (si.kayitlar || []).filter(k => {
    const og = S.ogrenciler.find(o => o.id === k.ogrenciId);
    return (
      k.tip === 'paket' &&
      og &&
      (og.durum || 'aktif') !== 'pasif' &&
      !k.donduruldu &&
      S.odemeler.some(o => o.ogrenciId === k.ogrenciId && o.sinifId === si.id)
    );
  }).length;
}
export function telafiOnizle() {
  const c = _TEL;
  if (!c) return;
  const si = S.siniflar.find(x => x.id === c.siId);
  if (!si) return;
  const n = telafiOgrenciSayisi(si);
  const tarih = (document.getElementById('tel-tarih') || {}).value,
    saat = (document.getElementById('tel-saat') || {}).value;
  const btn = document.getElementById('tel-kaydet'),
    oz = document.getElementById('tel-ozet');
  const ok = !!(tarih && saat);
  btn.disabled = !ok;
  btn.style.opacity = ok ? '1' : '.5';
  oz.textContent = L3(
    n +
      ' paketli aktif öğrencinin hakkından 1 ders düşer ve paket bitişi 1 ders geri gelir. Eğitmen hak edişi değişmez.',
    n +
      ' active package students lose 1 lesson and their package end moves 1 lesson earlier. Instructor earnings do not change.',
    n +
      ' активных учеников с пакетом теряют 1 занятие, окончание пакета сдвигается на 1 занятие раньше. Заработок тренера не меняется.'
  );
}
/** @param {boolean} [onayli] */
export async function telafiKaydet(onayli) {
  const c = _TEL;
  if (!c) return;
  const tarih = (document.getElementById('tel-tarih') || {}).value,
    saat = (document.getElementById('tel-saat') || {}).value;
  const iptalTarih = (document.getElementById('tel-iptal') || {}).value || '';
  if (!tarih || !saat) return;
  if (onayli !== true && telafiGectiMi({ tarih, saat })) return gecmiseEkleOnay(() => telafiKaydet(true));
  setSyncing(true);
  try {
    const fresh = await db.collection('siniflar').doc(c.siId).get();
    if (!fresh.exists) throw new Error('Sınıf bulunamadı');
    const mevcut = fresh.data().telafiler || [];
    if (mevcut.some((/** @type {OzelSeans} */ x) => x.tarih === tarih && x.saat === saat)) {
      showToast(
        L3(
          'Bu tarih ve saatte telafi zaten var',
          'A make-up already exists at this date and time',
          'Отработка на эту дату и время уже есть'
        ),
        'error'
      );
      setSyncing(false);
      return;
    }
    const yeni = {
      id: 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      tarih,
      saat,
      tur: c.tur,
      iptalTarih,
      giris: bugunTarih(),
      olusturma: Date.now(),
      ekleyen: (typeof AUTH !== 'undefined' && AUTH && AUTH.email) || ''
    };
    const liste = [...mevcut, yeni].sort((a, b) => (a.tarih + a.saat).localeCompare(b.tarih + b.saat));
    await db.collection('siniflar').doc(c.siId).update({ telafiler: liste });
    sinifOlayEkle(c.siId, 'telafi', null, null, {
      ozet:
        formatDate(tarih) +
        ' ' +
        saat +
        ' ' +
        L3('telafi dersi eklendi', 'make-up lesson added', 'добавлена отработка') +
        (c.tur === 'blok' ? ' (' + L3('2 saat blok', '2-hour block', '2 часа') + ')' : '')
    });
    kayitYenile('siniflar', c.siId, { telafiler: liste });
    _poll('siniflar');
    renderAll();
    closeModal('m-telafi');
    showToast(L3('Telafi dersi eklendi ✓', 'Make-up lesson added ✓', 'Отработка добавлена ✓'), 'success');
  } catch (e) {
    alert('Hata: ' + e.message);
  }
  setSyncing(false);
}
/** @param {string} siId @param {string} id */
export function telafiSil(siId, id) {
  const _si = S.siniflar.find(x => x.id === siId) || /** @type {Partial<Sinif>} */ ({}),
    _t = (_si.telafiler || []).find(x => x.id === id) || {};
  gecmisOnay(
    telafiKilitliMi(_t),
    L3('Telafi Silinsin mi?', 'Delete Make-up?', 'Удалить отработку?'),
    L3(
      'Telafi kaldırılırsa öğrencilerin hakkına ve paket bitişine geri yansır (1 ders geri eklenir).',
      'If the make-up is removed, students’ lessons and package end revert (1 lesson is added back).',
      'Если отработку удалить, занятия и окончание пакета вернутся (1 занятие добавится обратно).'
    ),
    async () => {
      setSyncing(true);
      try {
        const fresh = await db.collection('siniflar').doc(siId).get();
        const eski = (fresh.exists && fresh.data().telafiler) || [];
        const hedef = eski.find(
          (
            /** @type {{ id: string, saat: string, tarih: Tarih, tur: string, ekleyen?: string, giris?: Tarih, iptalTarih?: string, olusturma?: number }} */ x
          ) => x.id === id
        );
        const liste = eski.filter(
          (
            /** @type {{ id: string, saat: string, tarih: Tarih, tur: string, ekleyen?: string, giris?: Tarih, iptalTarih?: string, olusturma?: number }} */ x
          ) => x.id !== id
        );
        await db.collection('siniflar').doc(siId).update({ telafiler: liste });
        if (hedef)
          sinifOlayEkle(siId, 'telafi', null, null, {
            ozet:
              formatDate(hedef.tarih) +
              ' ' +
              hedef.saat +
              ' ' +
              L3('telafi dersi silindi', 'make-up lesson deleted', 'отработка удалена')
          });
        kayitYenile('siniflar', siId, { telafiler: liste });
        _poll('siniflar');
        renderAll();
        if (_TEL) telafiCiz();
      } catch (e) {
        alert('Hata: ' + e.message);
      }
      setSyncing(false);
    }
  );
}
