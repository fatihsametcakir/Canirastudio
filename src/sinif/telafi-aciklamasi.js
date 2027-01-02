import { sarmala } from '../cekirdek/ekler.js';
import { L3 } from '../dil/ceviri.js';

export function baslat() {
  sarmala(
    'telafiAc',
    (/** @type {Function} */ o) =>
      function (/** @type {string} */ id) {
        o(id);
        var a = document.getElementById('tel-aciklama');
        if (a)
          a.textContent = L3(
            'Gününde yapılamayan ders için önce sınıfa tatil gir (paket 1 hafta uzar). Telafi derse öğrencinin hakkından 1 ders düşer ve paket bitişi 1 ders geri gelir.',
            'First set the cancelled lesson as a class holiday (package extends 1 week). A make-up lesson uses 1 lesson from each student and moves the package end back 1 lesson.',
            'Сначала отмените занятие как выходной класса (пакет продлевается на неделю). Отработка списывает 1 занятие и сдвигает окончание пакета на 1 занятие назад.'
          );
        document.getElementById('tel-kaydet').textContent = L3(
          'Telafiyi Kaydet',
          'Save Make-up',
          'Сохранить отработку'
        );
        document.getElementById('tel-vazgec').textContent = L3('Vazgeç', 'Cancel', 'Отмена');
      }
  );
}
