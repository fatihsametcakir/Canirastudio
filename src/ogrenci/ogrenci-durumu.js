import { S } from '../cekirdek/durum.js';
import { bugunTarih, formatDate } from '../cekirdek/tarih.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { L3, LC } from '../dil/ceviri.js';
import { dersYapilanlar } from '../hesap/ders-saati.js';
import { ogrenciIadeHesapla } from '../hesap/iade.js';
import { kayitIslemAcikysaYenile } from './kayit-islemleri.js';
import { ONAY_ISLEM, OnayGecersiz } from '../onay/onay-islemleri.js';
import { onayIste, onayMesaji } from '../onay/onay-talebi.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { manuelHakEtiketi } from '../ortak/hak-metni.js';
import { closeModal, confirm_, openModal } from '../ortak/pencere.js';
import { ogOzelPasifNotu } from './ozel-ders-kapsami.js';
import { ekraniCiz, renderAll, setSyncing } from '../cekirdek/cizim.js';
import { aktifHakKaydet, aktifHakUyari } from '../yonetim/aktif-hak-uyarisi.js';
import { durumTekKayit, ogrenciOlayKaydi } from './olay-kaydi.js';
import { pasifHakListe, pasifSifirMetni } from './pasif-metni.js';
import { waHtmlEsc } from '../ortak/metin.js';
import { donukPasifEngel } from './dondur-pasif-engeli.js';

/** @param {string} [ozet] @param {string} id */
export async function ogrenciAktifeAlYap(id, ozet) {
  setSyncing(true);
  try {
    await durumTekKayit(id, { durum: 'aktif' }, [
      ogrenciOlayKaydi(id, null, null, 'aktif', null, null, {
        dersYapildi: dersYapilanlar(id),
        ...(ozet ? { ozet } : {})
      })
    ]);
  } catch (e) {
    setSyncing(false);
    alert(
      ozet
        ? L3(
            'Paket kaydedildi ama öğrenci aktife alınamadı. Paketi yeniden girmeyin, öğrenciyi listeden aktife alın.',
            'The package was saved, but the student could not be activated. Do not add the package again; activate the student from the list.',
            'Пакет сохранён, но активировать ученика не удалось. Не вводите пакет снова, активируйте ученика из списка.'
          )
        : e.message
    );
    return false;
  }
  _poll('ogrenciler');
  setSyncing(false);
  kayitIslemAcikysaYenile();
  try {
    renderAll();
    ekraniCiz('ogrenci-detayi');
  } catch (e) {}
  aktifHakKaydet(id);
  aktifHakUyari(id);
  return true;
}
/** @param {string} id */
export async function toggleOgrenciDurum(id) {
  const og = S.ogrenciler.find(o => o.id === id);
  if (!og) return;
  const y = og.durum === 'aktif' ? 'pasif' : 'aktif';
  if (y === 'pasif') {
    ogrenciPasifeAlAkis(id);
    return;
  }
  confirm_('Aktife Al', 'Öğrenci aktif yapılacak.', () => ogrenciAktifeAlYap(id));
}
/** @type {any} */
export let _PASIF_CTX = null;
/** @param {string} id */
export function ogrenciPasifeAlAkis(id) {
  const og = S.ogrenciler.find(o => o.id === id);
  if (!og || donukPasifEngel(og)) return;
  const plan = ogrenciIadeHesapla(id);
  if (!plan.toplam) {
    const _l = pasifHakListe(id),
      _eksi = _l.length && _l.every(x => x.v < 0);
    confirm_(
      'Pasife Al',
      onayMesaji(
        L3('Öğrenci pasif yapılacak.', 'The student will be made inactive.', 'Ученик будет сделан неактивным.') +
          (_l.length
            ? '\n' +
              pasifSifirMetni(_l) +
              '\n' +
              (_eksi
                ? L3(
                    'Dersi eksi olduğu için iade yok.',
                    'No refund: the student owes lessons.',
                    'Возврата нет: у ученика долг по урокам.'
                  )
                : L3(
                    'Ödemesi alınmış ders kalmadığı için iade yok. Dersleri saklamak için dondurun.',
                    'No refund: no paid lessons left. Freeze to keep the lessons.',
                    'Возврата нет: оплаченных уроков не осталось. Чтобы сохранить уроки, заморозьте.'
                  ))
            : '') +
          (ogOzelPasifNotu(id) ? '\n' + ogOzelPasifNotu(id) : ''),
        'ogrenci_pasif'
      ),
      (/** @type {string} */ n) => pasifOnayaGonder(id, null, n),
      true
    );
    return;
  }
  _PASIF_CTX = { id, plan };
  document.getElementById('pasif-not').value = '';
  /** @param {number} n */
  const fmt = n => Math.round(n).toLocaleString('tr-TR');
  document.getElementById('pasif-iade-baslik').textContent =
    '⏸ ' + ((og.ad || '') + ' ' + (og.soyad || '')).trim() + ' pasife alınıyor';
  document.getElementById('pasif-iade-desc').innerHTML =
    '<div class="pasif-sifir-not" style="border:1px solid color-mix(in srgb,var(--amber) 40%,transparent);border-left:3px solid var(--amber);border-radius:12px;background:color-mix(in srgb,var(--amber) 9%,transparent);padding:9px 12px;color:var(--text);overflow-wrap:anywhere;">' +
    waHtmlEsc(pasifSifirMetni(pasifHakListe(id))) +
    '<div style="color:var(--text2);margin-top:3px;">' +
    L3(
      'İadeli de iadesiz de sıfırlanır. Saklamak için dondurun.',
      'This happens with or without a refund. Freeze to keep them.',
      'И с возвратом, и без. Чтобы сохранить, заморозьте.'
    ) +
    '</div>' +
    (ogOzelPasifNotu(id)
      ? '<div class="pasif-ozel-not" style="margin-top:3px;">' + waHtmlEsc(ogOzelPasifNotu(id)) + '</div>'
      : '') +
    '</div>';
  document.getElementById('pasif-iade-icerik').innerHTML =
    plan.siniflar
      .map(c => {
        const satirlar = c.kalemler
          .map(
            x =>
              `<div style="font-size:12px;color:var(--text2);padding:3px 0;">${x.odemeTarih ? formatDate(x.odemeTarih) : 'tarihsiz'} ödemesi: ${fmt(x.odemeTutar)} ₺ ÷ ${x.toplamDers} ders = ${fmt(x.dersBasi)} ₺ × ${x.kalanDers} kalan ders = <b>${fmt(x.tutar)} ₺</b></div>`
          )
          .join('');
        return `<div style="border:1px solid var(--border2);border-radius:var(--radius-sm);padding:10px 12px;margin-bottom:8px;">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;"><span style="font-size:14px;font-weight:600;">${c.si.ad}</span><span style="font-size:15px;font-weight:600;color:var(--amber);">${fmt(c.tutar)} ₺</span></div>
      <div style="font-size:12px;color:var(--text3);margin:2px 0 4px;">${c.si.gun || ''} ${c.si.saat || ''} · ${L3(c.toplamHak + ' ders kalan', c.toplamHak + ' lessons left', 'осталось уроков: ' + c.toplamHak)}${manuelHakEtiketi({ hak: c.toplamHak, manuel: c.manuel })}</div>
      ${c.manuel ? `<div style="font-size:11.5px;color:var(--text3);margin:0 0 4px;">İade yalnızca ödemesi alınmış ${c.kalanDers} ders için hesaplandı, manuel haklar iadeye dahil değil.</div>` : ''}
      ${satirlar}
    </div>`;
      })
      .join('') +
    (plan.digerler || [])
      .map(
        c => `<div style="border:1px dashed var(--border2);border-radius:var(--radius-sm);padding:10px 12px;margin-bottom:8px;">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;"><span style="font-size:14px;font-weight:600;">${c.si.ad}</span><span style="font-size:13px;color:var(--text3);">iade yok</span></div>
      <div style="font-size:12px;color:var(--text3);margin-top:2px;">${c.si.gun || ''} ${c.si.saat || ''} · ${c.hak} ders kalan${manuelHakEtiketi({ hak: c.hak, manuel: c.manuel })} · ödemesi alınmış kalan ders yok</div>
    </div>`
      )
      .join('') +
    `<div style="display:flex;justify-content:space-between;font-size:15px;font-weight:600;padding:6px 2px;"><span>Toplam iade</span><span style="color:var(--amber);">${fmt(plan.toplam)} ₺</span></div>`;
  openModal('m-pasif-iade');
}
/** @param {boolean} iadeKaydet */
export function ogrenciPasifeAlTamam(iadeKaydet) {
  const c = _PASIF_CTX;
  const not = (document.getElementById('pasif-not').value || '').trim();
  closeModal('m-pasif-iade');
  if (!c) return;
  _PASIF_CTX = null;
  pasifOnayaGonder(c.id, iadeKaydet ? c.plan : null, not);
}
/** @param {{ digerler: any, siniflar: IadeSinifi[], toplam: number }} plan */
function pasifPlanSade(plan) {
  return {
    toplam: plan.toplam,
    siniflar: plan.siniflar.map(c => ({
      si: { id: c.si.id, ad: c.si.ad },
      kalemler: c.kalemler.map(x => ({ odemeId: x.odemeId, tutar: x.tutar, kalanDers: x.kalanDers }))
    }))
  };
}
/** @param {string} id @param {{ digerler: any, siniflar: IadeSinifi[], toplam: number } | null} plan @param {string} aciklama */
async function pasifOnayaGonder(id, plan, aciklama) {
  const og = S.ogrenciler.find(o => o.id === id);
  if (!og) return;
  const ad = ((og.ad || '') + ' ' + (og.soyad || '')).trim();
  const sade = plan ? pasifPlanSade(plan) : null;
  const ok = await onayIste(
    'ogrenci_pasif',
    id,
    ad,
    [sade ? 'İade kaydedilecek: ' + Math.round(sade.toplam).toLocaleString(LC()) + ' ₺' : 'İade yok']
      .concat(pasifHakListe(id).length ? [pasifSifirMetni(pasifHakListe(id))] : [])
      .concat(aciklama ? ['Açıklama: ' + aciklama] : []),
    [],
    { id, plan: sade, aciklama: aciklama || '' }
  );
  return ok;
}
/** @param {string} id @param {{ digerler?: { hak: number, manuel: number, si: Sinif }[], siniflar: IadeSinifi[], toplam: number } | null} plan @param {string} [aciklama] */
export async function ogrenciPasifeAlYap(id, plan, ek, aciklama) {
  setSyncing(true);
  try {
    {
      const _d = await db.collection('ogrenciler').doc(id).get();
      if (_d.exists && _d.data().durum === 'pasif') {
        _poll('ogrenciler');
        _poll('ogrenciGecmisi');
        throw new Error(
          L3('Bu öğrenci zaten pasife alınmış.', 'This student is already inactive.', 'Этот ученик уже неактивен.')
        );
      }
    } // başka cihazda alınmışsa iade ikinci kez yazılmasın
    const _pasifHak = {
      liste: pasifHakListe(id),
      iade: plan ? Math.round(plan.toplam || 0) : 0,
      hakedis: plan ? 0 : Math.round(ogrenciIadeHesapla(id).toplam || 0)
    };
    const _olay = [],
      _iade = [];
    if (plan) {
      const bugunStr = bugunTarih();
      for (const c of plan.siniflar) {
        for (const x of c.kalemler) {
          const od0 = await db.collection('odemeler').doc(x.odemeId).get();
          const o = od0.exists ? od0.data() : null;
          const onceki = (o && o.iade) || { tutar: 0, ders: 0 };
          // Aynı ödemeye ikinci kez iade yapılırsa (aktife alınıp tekrar pasife alınırsa) birikir
          const yeni = {
            tarih: bugunStr,
            tutar: (onceki.tutar || 0) + x.tutar,
            ders: (onceki.ders || 0) + x.kalanDers
          };
          _iade.push({ id: x.odemeId, iade: yeni });
          _olay.push(
            ogrenciOlayKaydi(id, c.si.id, c.si.ad, 'odeme_iade', null, null, {
              ...(ek || {}),
              ozet: '−' + (x.tutar || 0).toLocaleString('tr-TR') + ' ₺ · ' + x.kalanDers + ' ders'
            })
          );
        }
      }
    }
    _olay.push(
      ogrenciOlayKaydi(id, null, null, 'pasif', null, null, {
        ...(ek || {}),
        dersYapildi: dersYapilanlar(id),
        pasifHak: _pasifHak,
        ...(aciklama ? { ozet: 'Açıklama: ' + aciklama } : {})
      })
    );
    await durumTekKayit(id, { durum: 'pasif', pasifTarih: Date.now() }, _olay, _iade);
    _poll('ogrenciler');
    if (plan) _poll('odemeler');
    renderAll();
    try {
      ekraniCiz('ogrenci-detayi');
    } catch (e) {}
    kayitIslemAcikysaYenile();
    if (plan)
      showToast(
        'Pasife alındı, iade kaydedildi: ' + Math.round(plan.toplam).toLocaleString('tr-TR') + ' ₺ ✓',
        'success'
      );
  } catch (e) {
    if (ek) {
      setSyncing(false);
      throw e;
    }
    alert('Hata: ' + e.message);
  }
  setSyncing(false);
}

// Başka modüllerden değiştirilebilen değerler
/** @param {typeof _PASIF_CTX} v */
export function ata__PASIF_CTX(v) {
  return (_PASIF_CTX = v);
}
/** @param {Function} v */
export function ata_ogrenciPasifeAlTamam(v) {
  return (ogrenciPasifeAlTamam = v);
}

export function baslat() {
  ONAY_ISLEM.ogrenci_pasif = async (
    /** @type {{ aciklama: string, id: string, plan: { siniflar: any, toplam: number } | null }} */ a,
    /** @type {unknown} */ ek
  ) => {
    const d = await db.collection('ogrenciler').doc(a.id).get();
    if (!d.exists) throw new OnayGecersiz();
    if ((d.data().durum || 'aktif') === 'pasif') throw new OnayGecersiz();
    await ogrenciPasifeAlYap(a.id, a.plan, ek, a.aciklama);
  };
}
