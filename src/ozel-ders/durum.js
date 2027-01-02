// Özel Dersler sayfası iki sekmeli: Haftalık Takvim (varsayılan, her açılışta) ve Öğrenciler listesi.
// Arama çubuğu ve "Yeni Özel Ders" butonu iki sekmede de yerinde kalır.
export let OZEL_SEKME = 'takvim';

/** @param {string} v */
export function ata_OZEL_SEKME(v) {
  return (OZEL_SEKME = v);
}
