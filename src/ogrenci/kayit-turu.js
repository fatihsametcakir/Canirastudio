import { CUR_KAYIT, CUR_SINIF, S } from '../cekirdek/durum.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { L3 } from '../dil/ceviri.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';
import { dersSiniri } from '../hesap/ders-saati.js';
import { openKayitIslem } from './kayit-islemleri.js';
import { ogrenciOlayEkle } from './ogrenci-gecmisi.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { confirm_ } from '../ortak/pencere.js';
import { renderAll, setSyncing } from '../uygulama/veri-akisi.js';

export let __ktOk;

// Kayıt türünü (4 haftalık paket ↔ tek ders) değiştirir. Tek ders kayıtları ana sayfada "bekleyen ödeme" sayılmaz. Ödeme/hak verisine dokunmaz.
/** @param {string} ogId @param {string} siId */
export function kayitTurKilitli(ogId, siId) {
  // paketinde ders hakkı varken tür değişmez; 0/eksi ve tek ders serbest
  const si = S.siniflar.find(s => s.id === siId),
    k = si && (si.kayitlar || []).find(x => x.ogrenciId === ogId);
  if (!k || k.tip !== 'paket') return false;
  const h = hesaplaKayit(ogId, siId);
  return !!h && (h.hak || 0) >= 1;
}
export function kayitTurKilitUyari() {
  showToast(
    L3(
      'Paketinde dersi var: kayıt türü değiştirilemez.',
      'Package has lessons left: type can’t be changed.',
      'В пакете есть занятия: тип изменить нельзя.'
    ),
    'error'
  );
}
export function kayitTipDegistir() {
  const si = S.siniflar.find(s => s.id === CUR_SINIF);
  const k = si && (si.kayitlar || []).find(x => x.id === CUR_KAYIT);
  if (!k) return;
  if (kayitTurKilitli(k.ogrenciId, CUR_SINIF)) {
    kayitTurKilitUyari();
    return;
  }
  const yeni = k.tip === 'paket' ? 'tekders' : 'paket';
  const og = S.ogrenciler.find(o => o.id === k.ogrenciId);
  confirm_(
    'Kayıt türü değişsin mi?',
    `${og ? og.ad + ' ' + (og.soyad || '') : ''} · ${si.ad}\n${k.tip === 'paket' ? L3('4 Haftalık Paket', '4-Week Package', '4-недельный пакет') : L3('Tek Ders', 'Single Lesson', 'Разовое занятие')} → ${yeni === 'paket' ? L3('4 Haftalık Paket', '4-Week Package', '4-недельный пакет') : L3('Tek Ders', 'Single Lesson', 'Разовое занятие')}\n\n${L3('Ödemelere dokunulmaz.', 'Payments are not affected.', 'Платежи не затрагиваются.')}`,
    async () => {
      __ktOk = 1;
      setSyncing(true);
      try {
        const kayitlar = si.kayitlar.map(x =>
          x.id !== CUR_KAYIT ? x : { ...x, tip: yeni, paketeGecis: yeni === 'paket' ? dersSiniri(si) : null }
        );
        await db.collection('siniflar').doc(CUR_SINIF).update({ kayitlar });
        si.kayitlar = /** @type {Kayit[]} */ (kayitlar);
        ogrenciOlayEkle(k.ogrenciId, CUR_SINIF, si.ad, 'hak_degisti', null, null, {
          ozet: 'Kayıt türü: ' + (yeni === 'paket' ? 'Tek Ders → Paket' : 'Paket → Tek Ders')
        });
        _poll('siniflar');
        try {
          renderAll();
        } catch (_) {}
        showToast('Kayıt türü güncellendi ✓', 'success');
      } catch (e) {
        showToast('Güncellenemedi: ' + e.message, 'error');
      }
      setSyncing(false);
      openKayitIslem(CUR_SINIF, CUR_KAYIT);
    }
  );
}

// Başka modüllerden değiştirilebilen değerler
/** @param {number} v */
export function ata___ktOk(v) {
  return (__ktOk = v);
}
