import { S } from '../cekirdek/durum.js';
import { alanYaz, kayitEkle } from '../cekirdek/havuz.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { L3 } from '../dil/ceviri.js';
import { ozelPaketAktifMi } from '../hesap/ozel-ders.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { closeModal } from '../ortak/pencere.js';
import { renderAll, setSyncing } from '../cekirdek/cizim.js';
import { sifreliOnayAc } from '../yonetim/sifreli-onay.js';
import { ham, kisiAd, sahipUyari } from '../yonetim/silme-kilidi-metin.js';
import { TESTTE } from '../yonetim/silme-kilidi.js';
import { hakSayi } from '../odeme/odeme-iptal-kaydi.js';
import { fsTumBelgeler } from '../cekirdek/firestore.js';
import { ogrenciOlayKaydi } from './olay-kaydi.js';

/* ═══ BİLGİLERİ YILDIZLAMA (data masking): kayıtlı veride, geri dönüşü yok ═══ */
const yAd = s => {
  s = String(s || '').trim();
  return s ? [...s][0].toLocaleUpperCase('tr-TR') + '****' : '';
};
const yTel = s => {
  let d = String(s || '')
    .replace(/\D/g, '')
    .slice(-10);
  return d.length === 10 ? '0' + d.slice(0, 3) + ' *** ** **' : s ? '****' : '';
};
/** @param {string} s */
const kacis = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** @param {Ogrenci} og */
function yildizFn(og) {
  // (değer, kendi belgesi mi) → adı ve numarası yıldızlanmış kopya
  const ad = String(og.ad || '').trim(),
    so = String(og.soyad || '').trim(),
    d = String(og.tel || '')
      .replace(/\D/g, '')
      .slice(-10),
    h = (/** @type {string} */ s) =>
      [...s]
        .map(c => {
          const a = new Set([c, c.toLocaleLowerCase('tr-TR'), c.toLocaleUpperCase('tr-TR')]);
          return a.size > 1 ? '[' + [...a].map(kacis).join('') + ']' : /\s/.test(c) ? '\\s+' : kacis(c);
        })
        .join('');
  const S1 = '(?<![\\p{L}])',
    S2 = '(?![\\p{L}])',
    L = [];
  if (ad && so) L.push([new RegExp(S1 + h(ad + ' ' + so) + S2, 'gu'), yAd(ad) + ' ' + yAd(so)]);
  if (d.length === 10) L.push([new RegExp('(?:\\+?90|0)?[\\s(-]*' + [...d].join('[\\s()-]*'), 'g'), yTel(d)]);
  const K = [ad, so, ...ad.split(/\s+/)].filter(x => x.length > 1).map(x => [new RegExp(S1 + h(x) + S2, 'gu'), yAd(x)]),
    ATLA = new Set([
      'kullanici',
      'talepEden',
      'onaylayan',
      'kisi',
      'id',
      'ogrenciId',
      'sinifId',
      'sinifAdi',
      'sinifAd',
      'olay',
      'tur',
      'tarih'
    ]);
  /** @param {boolean} k @param {unknown} v */
  const yaz = (v, k) =>
    typeof v === 'string'
      ? [...L, ...(k ? K : [])].reduce((a, [r, y]) => a.replace(r, y), v)
      : Array.isArray(v)
        ? v.map(x => yaz(x, k))
        : v && typeof v === 'object'
          ? Object.fromEntries(Object.entries(v).map(([a, x]) => [a, ATLA.has(a) ? x : yaz(x, k)]))
          : v;
  return yaz;
}
/** @param {string} id */
export function ogrenciYildizla(id) {
  if (!sahipUyari()) return;
  const og = ham('ogrenciler').find((/** @type {Ogrenci} */ o) => o.id === id);
  if (!og) return;
  if ((og.durum || 'aktif') !== 'pasif') {
    showToast(
      L3('Önce öğrenciyi pasife alın.', 'Make the student inactive first.', 'Сначала сделайте ученика неактивным.'),
      'error'
    );
    return;
  }
  if (
    ham('ozelPaketler').some((/** @type {OzelPaket} */ p) => p.ogrenciId === id && ozelPaketAktifMi(p)) ||
    ham('siniflar').some(
      (/** @type {Sinif} */ s) =>
        (s.kayitlar || []).some((/** @type {Kayit} */ k) => k.ogrenciId === id) && (hakSayi(id, s.id) || 0) > 0
    )
  ) {
    showToast(
      L3('Kalan dersi var, yıldızlanamaz.', 'Lessons remain; cannot mask.', 'Остались уроки, скрыть нельзя.'),
      'error'
    );
    return;
  }
  closeModal('m-veri-sil');
  sifreliOnayAc(
    L3('Bilgiler Yıldızlansın mı?', 'Mask These Details?', 'Скрыть данные?'),
    kisiAd(og) + ' → ' + yAd(og.ad) + ' ' + yAd(og.soyad) + (og.tel ? '\n' + yTel(og.tel) : ''),
    async () => {
      setSyncing(true);
      try {
        await yildizUygula(og);
        showToast(L3('Bilgiler yıldızlandı', 'Details masked', 'Данные скрыты'), 'success');
      } catch (e) {
        showToast(
          L3('Tamamlanamadı, tekrar deneyin: ', 'Not finished, try again: ', 'Не завершено, повторите: ') +
            (e.message || e),
          'error'
        );
      }
      setSyncing(false);
    },
    {
      tehlike: true,
      ikon: '✱',
      btn: L3('Yıldızla', 'Mask', 'Скрыть'),
      satirlar: [
        { t: L3('Bu işlem GERİ ALINAMAZ.', 'This CANNOT be undone.', 'Это НЕЛЬЗЯ отменить.'), uyari: true },
        {
          t: L3(
            'Kayıt formu, geçmiş ve notlar da yıldızlanır, portal girişi kapanır.',
            'The form, history and notes are masked too; portal sign-in closes.',
            'Анкета, история и заметки тоже скрываются, вход закрывается.'
          )
        },
        {
          t: L3(
            'Ödemeler ve raporlar değişmez.',
            'Payments and reports do not change.',
            'Платежи и отчёты не меняются.'
          )
        }
      ]
    }
  );
}
/** @param {Ogrenci} og */
export async function yildizUygula(og) {
  const y = yildizFn(og),
    id = og.id,
    degis = [],
    fark = (col, x, kendi, ozel) => {
      const { id: bid, _ct, ...v } = x,
        n = ozel ? { ...y(v, kendi), ...ozel } : y(v, kendi),
        u = {};
      Object.keys(n).forEach(k => {
        if (JSON.stringify(n[k]) !== JSON.stringify(v[k])) u[k] = n[k];
      });
      if (Object.keys(u).length) degis.push([col, bid, u]);
    };
  const [gec, sg, on, no, ba, li, od, op, os] = await Promise.all(
    [
      'ogrenciGecmisi',
      'sinifGecmisi',
      'onay_talepleri',
      'ogrenci_notlar',
      'kayit_basvurulari',
      'kayit_linkleri',
      'odemeler',
      'ozelPaketler',
      'ozelSeanslar'
    ].map(k =>
      fsTumBelgeler(k).catch(e => {
        if (TESTTE) return [];
        throw e;
      })
    )
  );
  gec.forEach(g => fark('ogrenciGecmisi', g, g.ogrenciId === id));
  sg.forEach(g => fark('sinifGecmisi', g, false));
  const ilgili = x => x.ogrenciId === id || JSON.stringify(x.args || {}).includes('"' + id + '"');
  const onay = [];
  {
    const b = degis.length;
    on.forEach(x => fark('onay_talepleri', x, ilgili(x)));
    onay.push(...degis.splice(b));
  }
  no.filter(n => n.ogrenciId === id).forEach(n =>
    fark('ogrenci_notlar', n, true, { ad: yAd(og.ad) + ' ' + yAd(og.soyad), mesaj: '****' })
  );
  ba.filter(b => b.id === og.kayitBasvuruId || b.ogrenciId === id).forEach(b => {
    const o = b.ogrenci || {},
      v = b.veli,
      k = b.kanit || {};
    fark('kayit_basvurulari', b, true, {
      ogrenci: {
        ad: yAd(o.ad),
        soyad: yAd(o.soyad),
        cinsiyet: o.cinsiyet || '',
        tel: yTel(o.tel),
        dogum: '****',
        eposta: '',
        acil: o.acil ? '****' : ''
      },
      veli: v ? { ad: '****', tel: yTel(v.tel), yakinlik: v.yakinlik || '' } : null,
      kanit: {
        ...(k.sunucuZamaniISO ? { sunucuZamaniISO: k.sunucuZamaniISO } : {}),
        ...(k.metinSurum ? { metinSurum: k.metinSurum } : {}),
        ...(k.ozetler ? { ozetler: k.ozetler } : {}),
        ip: '****',
        userAgent: '****'
      }
    });
  });
  [
    ['odemeler', od],
    ['ozelPaketler', op],
    ['ozelSeanslar', os]
  ].forEach(([c, L]) => /** @type {any[]} */ (L).filter(x => x.ogrenciId === id).forEach(x => fark(c, x, true)));
  const yazGrup = async L => {
    for (let i = 0; i < L.length; i += 300)
      await db.atomik(L.slice(i, i + 300).map(([col, bid, update]) => ({ col, id: bid, update })));
  };
  await yazGrup(degis);
  for (const l of li)
    if (y(l.not || '', false) !== (l.not || '')) await db.collection('kayit_linkleri').doc(l.id).delete();
  let onayOk = true;
  try {
    await yazGrup(onay);
  } catch (e) {
    onayOk = false;
  }
  const t10 = String(og.tel || '')
    .replace(/\D/g, '')
    .slice(-10);
  try {
    await db.collection('ogrenci_hesaplar').doc(id).delete();
    for (const o of (await fsTumBelgeler('portal_oturum')).filter(o => o.ogrenciId === id))
      await db.collection('portal_oturum').doc(o.id).delete();
    if (t10)
      await db
        .collection('portal_kilit')
        .doc('tel_' + t10)
        .delete();
    await db
      .collection('sifre_talepleri')
      .doc('ogrenci_' + id)
      .delete();
  } catch (e) {}
  // En son öğrenci belgesi: yarıda kalırsa ad hâlâ bilindiği için yeniden denenebilir
  const v = { ad: yAd(og.ad), soyad: yAd(og.soyad), tel: yTel(og.tel), not: '', yildizli: true };
  ['eposta', 'email', 'dogum', 'acil', 'adres'].forEach(k => {
    if (og[k]) v[k] = '';
  });
  if (!onayOk && !TESTTE)
    throw new Error(
      L3('Onay Geçmişi güncellenemedi', 'Approval history not updated', 'История подтверждений не обновлена')
    );
  const g = ogrenciOlayKaydi(id, null, null, 'bilgi_yildizlandi', null, null, {});
  const ids = await db.atomik([
    { col: 'ogrenciler', id, update: v },
    { col: 'ogrenciGecmisi', add: g }
  ]);
  [S.ogrenciler, ham('ogrenciler')].forEach(L => {
    const o = L.find((/** @type {Ogrenci} */ x) => x.id === id);
    if (o) alanYaz(o, v);
  });
  degis.forEach(([c, b, u]) =>
    [S[c], ham(c)].forEach(L => {
      const o = (L || []).find(x => x.id === b);
      if (o) alanYaz(o, u);
    })
  );
  kayitEkle('ogrenciGecmisi', { ...g, id: ids[1] });
  ['ogrenciler', 'ogrenciGecmisi', 'sinifGecmisi', 'odemeler'].forEach(k => _poll(k));
  try {
    renderAll();
  } catch (e) {}
}
