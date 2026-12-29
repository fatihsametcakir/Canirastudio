import { openPaketDersler } from './paket-dersleri.js';
import { fmtSaat, ozelPaketSilinebilir } from './paket-formu.js';
import { OO_PAKET, ooAdi, ooCiz } from './paket-odemesi.js';
import { otSeansGecmisMi } from './seans-detayi.js';
import { seansKisi } from './seans-kisi.js';
import { S } from '../cekirdek/durum.js';
import { formatDate } from '../cekirdek/tarih.js';
import { L3, t } from '../dil/ceviri.js';
import { ozelPaketAktifMi, ozelIadePlani, ozelPaketOdemeleri, ozelPaketOdenen } from '../hesap/ozel-ders.js';
import { onayKapaliMi } from '../onay/onay-ayarlari.js';
import { ONAY_LISTE, onayIste } from '../onay/onay-talebi.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { closeModal } from '../ortak/pencere.js';
import { nedenSor } from '../yonetim/iptal-nedeni.js';
import { NEDEN, kisiAd, tl } from '../yonetim/silme-kilidi-metin.js';

/* ═══ ÖZEL DERS: taksit, başlamamış paket, saati geçmiş ders ═══ */
export async function ooSil(id) {
  const p = S.ozelPaketler.find(x => x.id === OO_PAKET);
  if (!p) return;
  const L = ozelPaketOdemeleri(p),
    o = L.find(x => x.id === id);
  if (!o) return;
  if (L.length < 2) {
    showToast(
      ozelPaketSilinebilir(p)
        ? L3(
            'Tek ödeme iptal edilemez, paketi iptal edin.',
            'The only payment cannot be cancelled; cancel the package.',
            'Единственный платёж отменить нельзя, отмените пакет.'
          )
        : L3(
            'Tek ödeme iptal edilemez, düzenleyin.',
            'The only payment cannot be cancelled; edit it.',
            'Единственный платёж отменить нельзя, измените его.'
          ),
      'error'
    );
    return;
  }
  const oz = tl(o.tutar) + ' · ' + (o.tarih ? formatDate(o.tarih) : '—') + ' · ' + (o.yontem || '—');
  const n = await nedenSor({
    baslik: L3('Ödeme İptal Edilsin mi?', 'Cancel This Payment?', 'Отменить этот платёж?'),
    mesaj: ooAdi(p) + ' · ' + oz,
    satirlar: [
      L3(
        'Gelirden düşer. Listede "İptal Edildi" diye kalır.',
        'Removed from income. It stays in the list as "Cancelled".',
        'Вычитается из дохода. Остаётся в списке как «Отменён».'
      ),
      onayKapaliMi('ozel_odeme_sil') ? null : t('onay_gonderilecek')
    ]
  });
  if (n === null) return;
  if (
    await onayIste('ozel_odeme_sil', p.id + ':' + id, ooAdi(p), [oz, NEDEN() + ': ' + n], [], {
      paketId: p.id,
      odemeId: id,
      sil: true,
      neden: n
    })
  )
    try {
      ooCiz();
    } catch (e) {}
}
export async function silOzelPaket(id) {
  const p = S.ozelPaketler.find(x => x.id === id);
  if (!p) return;
  if (!ozelPaketSilinebilir(p)) {
    showToast(
      ozelPaketAktifMi(p)
        ? L3(
            'Devam eden paket iptal edilemez.',
            'A package in progress cannot be cancelled.',
            'Начатый пакет отменить нельзя.'
          )
        : L3(
            'Biten paket iptal edilemez.',
            'A finished package cannot be cancelled.',
            'Завершённый пакет отменить нельзя.'
          ),
      'error'
    );
    return;
  }
  const ders = S.ozelSeanslar.filter(s => s.paketId === id).length;
  const n = await nedenSor({
    baslik: L3('Paket İptal Edilsin mi?', 'Cancel This Package?', 'Отменить этот пакет?'),
    mesaj: ooAdi(p) + ' · ' + fmtSaat(p.toplamSaat) + ' ' + t('saatlik_paket'),
    satirlar: [
      {
        a: L3('Gelirden Düşecek', 'Removed From Income', 'Вычтется из дохода'),
        b: tl(ozelPaketOdenen(p)),
        uyari: ozelPaketOdenen(p) > 0
      },
      ders ? { a: L3('Kalkacak Planlı Ders', 'Planned Lessons Removed', 'Снимется занятий'), b: String(ders) } : null,
      onayKapaliMi('ozel_paket_sil') ? null : t('onay_gonderilecek')
    ]
  });
  if (n === null) return;
  if (
    await onayIste(
      'ozel_paket_sil',
      id,
      ooAdi(p) + ' · ' + tl(p.tutar),
      [L3('Planlı ders', 'Planned lessons', 'Запланировано занятий') + ': ' + ders, NEDEN() + ': ' + n],
      [],
      { id, neden: n }
    )
  )
    closeModal('m-ozel-saat');
}
// Saati geçmiş ders: silinmez, HER ZAMAN başka yöneticinin onayıyla iptal edilir (Onay Ayarları'ndan bağımsız)
export const ozelDersKilitliMi = s => !!s && (!!s.dusuldu || otSeansGecmisMi(s));
export const ozelDersBekliyorMu = id =>
  ONAY_LISTE.some(x => x.durum === 'bekliyor' && x.anahtar === 'ozel_ders_iptal:' + id);
export const dersOzet = s =>
  (s.tarih ? formatDate(s.tarih) : '—') + (s.saat ? ' ' + s.saat : '') + ' · ' + fmtSaat(s.sure || 1) + ' ' + t('saat');
export async function ozelDersIptalAc(id) {
  const s = S.ozelSeanslar.find(x => x.id === id);
  if (!s) return;
  if (ozelDersBekliyorMu(id)) {
    showToast(
      L3(
        'Bu ders için iptal talebi onay bekliyor.',
        'A cancel request for this lesson awaits approval.',
        'Запрос на отмену этого урока ждёт подтверждения.'
      ),
      'error'
    );
    return;
  }
  const saat = ozelIadePlani(s).reduce((a, d) => a + d.saat, 0),
    ad = kisiAd(seansKisi(s.ogrenciId));
  const n = await nedenSor({
    baslik: L3('Yapılmayan Ders İptal Edilsin mi?', 'Cancel This Missed Lesson?', 'Отменить несостоявшееся занятие?'),
    mesaj: ad + ' · ' + dersOzet(s),
    ornek: L3(
      'Örn. eğitmen gelmedi, iptal unutuldu',
      'E.g. instructor absent, not cancelled in time',
      'Напр. преподаватель не пришёл'
    ),
    satirlar: [
      s.dusuldu
        ? {
            a: L3('Pakete Geri Dönecek', 'Returned To Package', 'Вернётся в пакет'),
            b: fmtSaat(Math.round(saat * 10) / 10) + ' ' + t('saat')
          }
        : null,
      {
        a: L3(
          'Başka bir yönetici onaylayınca iptal olur.',
          'It is cancelled once another manager approves.',
          'Отменится после подтверждения другим руководителем.'
        ),
        b: '',
        uyari: true
      }
    ]
  });
  if (n === null) return;
  if (await onayIste('ozel_ders_iptal', id, ad, [dersOzet(s), NEDEN() + ': ' + n], [], { id, neden: n })) {
    ONAY_LISTE.push({ durum: 'bekliyor', anahtar: 'ozel_ders_iptal:' + id });
    closeModal('m-seans-detay');
    if (document.querySelector('#m-paket-dersler.open') && s.paketId) openPaketDersler(s.paketId);
  }
}
