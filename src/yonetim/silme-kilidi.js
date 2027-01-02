import { iptalListeHtml } from './iptal-listesi.js';
import { kilitMetni, kullanimNedenleri } from './kullanim-nedenleri.js';
import { NEDEN, saf, sahipUyari, tl } from './silme-kilidi-metin.js';
import { S } from '../cekirdek/durum.js';
import { alanYaz, kayitCikar, kayitEkle } from '../cekirdek/havuz.js';
import { sarmala } from '../cekirdek/ekler.js';
import { FS_PROJECT } from '../cekirdek/ortam.js';
import { formatDate } from '../cekirdek/tarih.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { L3, t } from '../dil/ceviri.js';
import { TRANSLATIONS } from '../dil/sozluk.js';
import { ozelIadePlani, ozelPaketOdemeleri, ozelPaketSilinebilir } from '../hesap/ozel-ders.js';
import { ONAY_BASLIK_RENK } from '../onay/onay-ayarlari.js';
import { ONAY_ISLEM, OnayGecersiz } from '../onay/onay-islemleri.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { ozelDersIptalAc } from '../ozel-ders/ozel-ders-iptali.js';
import { OO_PAKET, ooYeniId } from '../ozel-ders/paket-odemesi.js';
import { ata__ozelKilitSon } from '../ozel-ders/saat-islemleri.js';
import { cakismadanYaz, paketleriIsle } from '../ozel-ders/dusum-kaydi.js';
import { DANS_TASLAK, dansListe } from '../sinif/dans-turleri.js';
import { ogrenciOlayKaydi } from '../ogrenci/olay-kaydi.js';
import { fmtSaat } from '../ortak/metin.js';
import { dersOzet, ozelDersKilitliMi } from '../ozel-ders/ders-durumu.js';
import { _VERI_SIL } from './silme-secimi.js';

export let TESTTE; // test veritabanının izin kuralları depodan güncellenmez; yıldızlamanın yarım kalmaması için
/** @param {string} f @param {string} kutu @param {Function} suz */
const ekle = (f, kutu, suz) => {
  sarmala(
    f,
    (/** @type {Function} */ o) =>
      function () {
        const r = o.apply(this, arguments),
          e = document.getElementById(kutu),
          a = arguments;
        if (e) {
          const h = iptalListeHtml((/** @type {GecmisOlay} */ g, /** @type {IptalKaydi} */ i) => suz(g, i, a));
          if (h) e.insertAdjacentHTML('beforeend', h);
        }
        return r;
      }
  );
};
/* ═══ YEDEKTEN GERİ YÜKLEME: yalnız sahip ═══ */
export function yedekGeriSec() {
  if (sahipUyari()) document.getElementById('restore-file').click();
}

export function baslat() {
  TESTTE = FS_PROJECT === 'caniratest';
  ONAY_ISLEM.ozel_odeme_sil = async (
    /** @type {{ neden: string, odemeId: string, paketId: string, sil?: boolean }} */ a,
    /** @type {OnayEki} */ ek
  ) => {
    const pd = await db.collection('ozelPaketler').doc(a.paketId).get();
    if (!pd.exists) throw new OnayGecersiz();
    const p = { ...pd.data(), id: a.paketId },
      L = ozelPaketOdemeleri(p),
      o = L.find(x => x.id === a.odemeId);
    if (!o || L.length < 2) throw new OnayGecersiz();
    const kalan = L.filter(x => x.id !== o.id).map(x => ({ ...x, id: x.id === 'legacy' ? ooYeniId() : x.id })),
      tarih = kalan.map(x => x.tarih || '').sort()[0];
    const g = ogrenciOlayKaydi(p.ogrenciId, null, null, 'ozel_odeme_iptal', null, null, {
      ...ek,
      ozet:
        tl(o.tutar) +
        ' · ' +
        (o.tarih ? formatDate(o.tarih) : '—') +
        ' · ' +
        (o.yontem || '—') +
        (a.neden ? ' · ' + NEDEN() + ': ' + a.neden : ''),
      iptal: { tur: 'ozel_odeme', paketId: p.id, neden: a.neden || '', veri: saf(o) }
    });
    const ids = await db.atomik([
      { col: 'ozelPaketler', id: p.id, update: { odemeler: kalan, tarih } },
      { col: 'ogrenciGecmisi', add: g }
    ]);
    const lp = S.ozelPaketler.find(x => x.id === p.id);
    if (lp) alanYaz(lp, { odemeler: kalan, tarih });
    kayitEkle('ogrenciGecmisi', { ...g, id: ids[1] });
    _poll('ozelPaketler');
  };
  ONAY_ISLEM.ozel_paket_sil = async (/** @type {{ id: string, neden: string }} */ a, /** @type {OnayEki} */ ek) => {
    const pd = await db.collection('ozelPaketler').doc(a.id).get();
    if (!pd.exists) throw new OnayGecersiz();
    const p = { ...pd.data(), id: a.id };
    if (!ozelPaketSilinebilir(p)) throw new OnayGecersiz();
    const ds = S.ozelSeanslar.filter(s => s.paketId === p.id);
    const g = ogrenciOlayKaydi(p.ogrenciId, null, null, 'ozel_paket_iptal', null, null, {
      ...ek,
      ozet:
        tl(p.tutar) +
        ' · ' +
        fmtSaat(p.toplamSaat) +
        ' ' +
        t('saatlik_paket') +
        (ds.length ? ' · ' + ds.length + ' ' + L3('planlı ders', 'planned lessons', 'запл. занятий') : '') +
        (a.neden ? ' · ' + NEDEN() + ': ' + a.neden : ''),
      iptal: { tur: 'ozel_paket', paketId: p.id, neden: a.neden || '', veri: saf(p), dersler: ds.map(saf) }
    });
    const ids = await db.atomik([
      { col: 'ozelPaketler', id: p.id, sil: true },
      ...ds.map(s => ({ col: 'ozelSeanslar', id: s.id, sil: true })),
      { col: 'ogrenciGecmisi', add: g }
    ]);
    kayitCikar('ozelPaketler', x => x.id === p.id);
    kayitCikar('ozelSeanslar', s => s.paketId === p.id);
    kayitEkle('ogrenciGecmisi', { ...g, id: ids[ids.length - 1] });
    _poll('ozelPaketler');
    _poll('ozelSeanslar');
  };
  ONAY_ISLEM.ozel_ders_iptal = async (/** @type {{ id: string, neden: string }} */ a, /** @type {OnayEki} */ ek) => {
    const olayNo = 'oi' + ooYeniId() + Date.now().toString(36);
    let ilk = true;
    const is = await cakismadanYaz(async () => {
      const d = await db.collection('ozelSeanslar').doc(a.id).get();
      if (!d.exists) {
        // Cevabı kaybolan denememiz yazılmışsa iş bitmiştir; değilse dersi başkası iptal etmiş
        if (!ilk && (await db.collection('ogrenciGecmisi').doc(olayNo).get()).exists) return null;
        throw new OnayGecersiz();
      }
      ilk = false;
      const s = { ...d.data(), id: a.id },
        ops = [],
        plan = s.dusuldu ? ozelIadePlani(s) : [];
      ata__ozelKilitSon(Date.now() + 25000);
      for (const x of plan) {
        const pd = await db.collection('ozelPaketler').doc(x.paketId).get();
        if (!pd.exists) continue;
        const v = pd.data(),
          y = Math.round(Math.max(0, (Number(v.yapilanSaat) || 0) - x.saat) * 10) / 10;
        ops.push({
          col: 'ozelPaketler',
          id: x.paketId,
          surum: pd.surum,
          update: { yapilanSaat: y, aktif: y < (Number(v.toplamSaat) || 0) }
        });
      }
      const g = ogrenciOlayKaydi(s.ogrenciId, null, null, 'ozel_ders_iptal', null, null, {
        ...ek,
        ozet: dersOzet(s) + (a.neden ? ' · ' + NEDEN() + ': ' + a.neden : ''),
        iptal: {
          tur: 'ozel_ders',
          paketId: s.paketId || null,
          paketler: plan.map(x => x.paketId),
          neden: a.neden || '',
          veri: saf(s)
        }
      });
      ops.push(
        { col: 'ozelSeanslar', id: s.id, surum: d.surum, sil: true },
        { col: 'ogrenciGecmisi', id: olayNo, add: g }
      );
      return { ops, g };
    });
    if (is) {
      paketleriIsle(is.ops);
      kayitEkle('ogrenciGecmisi', { ...is.g, id: olayNo });
    }
    kayitCikar('ozelSeanslar', x => x.id === a.id);
    _poll('ozelPaketler');
    _poll('ozelSeanslar');
  };
  ['otSeansSil', 'dersKaydiSil'].forEach(f => {
    sarmala(
      f,
      (/** @type {Function} */ o) =>
        function (/** @type {string} */ id) {
          const s = S.ozelSeanslar.find(x => x.id === id);
          return ozelDersKilitliMi(s) ? ozelDersIptalAc(id) : o.apply(this, arguments);
        }
    );
  });
  ekle(
    'openOdemeDetay',
    'm-odeme-detay-content',
    (/** @type {GecmisOlay} */ g, /** @type {IptalKaydi} */ i, a) =>
      i.tur === 'odeme' && g.ogrenciId === a[0] && g.sinifId === a[1]
  );
  ekle(
    'ooCiz',
    'oo-liste',
    (/** @type {GecmisOlay} */ g, /** @type {IptalKaydi} */ i) => i.tur === 'ozel_odeme' && i.paketId === OO_PAKET
  );
  ekle(
    'openPaketDersler',
    'm-paket-dersler-content',
    (/** @type {GecmisOlay} */ g, /** @type {IptalKaydi} */ i, a) =>
      i.tur === 'ozel_ders' && (i.paketId === a[0] || (i.paketler || []).includes(a[0]))
  );
  sarmala(
    'veriSilAc',
    (/** @type {Function} */ _ac) =>
      function () {
        if (sahipUyari()) _ac.apply(this, arguments);
      }
  );
  sarmala(
    'veriSilOnayla',
    (/** @type {Function} */ _on) =>
      function () {
        const k = _VERI_SIL.id ? kullanimNedenleri(_VERI_SIL.tur, _VERI_SIL.id) : [];
        if (!sahipUyari()) return;
        if (k.length) {
          showToast(kilitMetni(k), 'error');
          return;
        }
        return _on.apply(this, arguments);
      }
  );
  sarmala(
    'dansCiz',
    (/** @type {Function} */ _dc) =>
      function () {
        // kayıtlı türde ✕ yok: silme Tehlikeli İşlemler'de
        _dc.apply(this, arguments);
        const el = document.getElementById('dans-liste'),
          kay = new Set(dansListe().map((/** @type {{ ad: string, id: string }} */ d) => String(d.id)));
        if (el)
          [...el.children].forEach((r, i) => {
            const b = r.querySelectorAll('button');
            if (DANS_TASLAK[i] && kay.has(String(DANS_TASLAK[i].id)) && b.length > 1) b[b.length - 1].remove();
          });
      }
  );
  sarmala(
    'geriYukle',
    (/** @type {Function} */ _gy) =>
      function (/** @type {{ files: any, value: string }} */ i) {
        if (!sahipUyari()) {
          i.value = '';
          return;
        }
        return _gy.apply(this, arguments);
      }
  );
  ['openOgrenciModal', 'toggleOgrenciDurum'].forEach(f => {
    sarmala(
      f,
      (/** @type {Function} */ o) =>
        function (/** @type {string | undefined} */ id) {
          const x = id && S.ogrenciler.find(z => z.id === id);
          if (x && x.yildizli) {
            showToast(
              L3(
                'Bilgileri yıldızlanmış öğrenci değiştirilemez.',
                'A masked student cannot be changed.',
                'Скрытого ученика изменить нельзя.'
              ),
              'error'
            );
            return;
          }
          return o.apply(this, arguments);
        }
    );
  });
  [
    ['tr', 0],
    ['en', 1],
    ['ru', 2]
  ].forEach(([d, i]) =>
    Object.assign(TRANSLATIONS[d], {
      onay_i_ozel_ders_iptal: [
        'Yapılmayan özel ders iptal talebi',
        'Missed private lesson cancel request',
        'Запрос на отмену несостоявшегося урока'
      ][i]
    })
  );
  ONAY_BASLIK_RENK.ozel_ders_iptal = 'var(--accent)';
}
