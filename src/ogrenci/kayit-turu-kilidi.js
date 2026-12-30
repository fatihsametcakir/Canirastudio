import { S } from '../cekirdek/durum.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { L3 } from '../dil/ceviri.js';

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
