import { L3, LC } from '../dil/ceviri.js';
import { ogDetayDondur } from './detay-islemleri.js';
import { _PASIF_CTX, ata__PASIF_CTX, ata_ogrenciPasifeAlTamam, ogrenciPasifeAlTamam } from './ogrenci-durumu.js';
import { closeModal, openModal } from '../ortak/pencere.js';
import { pasifHakListe, pasifHakSayi } from './pasif-metni.js';

/* TEST: iadesiz pasife alırken ders hakkı uyarısı */
let _pasifTamamOrij;
export function pasifUyariIadesizPasif() {
  closeModal('m-pasif-uyari');
  _pasifTamamOrij(false);
}
export async function pasifUyariDondur() {
  var c = _PASIF_CTX;
  closeModal('m-pasif-uyari');
  if (!c) return;
  closeModal('m-pasif-iade');
  ata__PASIF_CTX(null);
  ogDetayDondur(c.id);
}

export function baslat() {
  _pasifTamamOrij = ogrenciPasifeAlTamam;
  ata_ogrenciPasifeAlTamam(function (/** @type {boolean} */ iadeKaydet) {
    if (iadeKaydet) {
      return _pasifTamamOrij(true);
    }
    var c = _PASIF_CTX;
    if (!c) {
      return _pasifTamamOrij(false);
    }
    var hak = pasifHakListe(c.id)
      .map(function (x) {
        return x.ad + ': ' + pasifHakSayi(x.v) + ' ' + L3('ders', 'lessons', 'ур.');
      })
      .join(' · ');
    document.getElementById('pu-baslik').textContent = L3(
      'Öğrencinin ders hakkı var',
      'The student has lessons left',
      'У ученика есть оплаченные уроки'
    );
    document.getElementById('pu-metin').textContent = L3(
      'İade yapılmayacak ve ders hakları sıfırlanacaktır. Dersleri saklansın istiyorsanız dondurun.',
      'No refund will be made and the lessons will be reset to 0. Freeze to keep them.',
      'Возврата не будет, уроки обнулятся. Чтобы сохранить их, заморозьте.'
    );
    var _he = Math.round((c.plan && c.plan.toplam) || 0);
    document.getElementById('pu-hak').textContent =
      hak +
      (_he
        ? '.\n' +
          L3(
            'Kalan ' + _he.toLocaleString(LC()) + ' ₺ bugünün dönemine, eğitmen hak edişine yazılır.',
            'The remaining ' + _he.toLocaleString(LC()) + ' ₺ is credited to the instructor for today’s period.',
            'Остаток ' + _he.toLocaleString(LC()) + ' ₺ засчитывается педагогу в текущем периоде.'
          )
        : '');
    document.getElementById('pu-vazgec').textContent = L3('Vazgeç', 'Cancel', 'Отмена');
    document.getElementById('pu-dondur').textContent = '🥶 ' + L3('Dondur', 'Freeze', 'Заморозить');
    document.getElementById('pu-pasif').textContent =
      '⏸ ' + L3('İadesiz pasife al', 'Deactivate without refund', 'В пассив без возврата');
    openModal('m-pasif-uyari');
  });
}
