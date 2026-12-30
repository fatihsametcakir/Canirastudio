// Sağ alttaki + düğmesi: açık sayfaya göre yeni kayıt
import { CUR_SINIF, PAGE } from '../cekirdek/durum.js';
import { openOgrenciModal } from '../ogrenci/ogrenci-formu.js';
import { openSinifModal } from '../sinif/sinif-formu.js';
import { openSinifOgrenci } from '../sinif/ogrenci-ekle.js';
import { ozelEkleBaslat } from '../ozel-ders/ogrenci-ekle.js';
import { openOdemeModal } from '../odeme/odeme-formu.js';

export function fabAction() {
  if (PAGE === 'ogrenciler') openOgrenciModal();
  else if (PAGE === 'siniflar') openSinifModal();
  else if (PAGE === 'sinif-detay') openSinifOgrenci(CUR_SINIF);
  else if (PAGE === 'ozel') ozelEkleBaslat();
  else if (PAGE === 'odemeler') openOdemeModal();
  else openOgrenciModal();
}
