import { sarmala } from '../cekirdek/ekler.js';
import { S } from '../cekirdek/durum.js';
import { L3, t } from '../dil/ceviri.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { closeModal, openModal } from '../ortak/pencere.js';
import { renderPortalIcerik } from './portal.js';
import { PORTAL_YOKLAMA_YEREL } from '../test/portal-yoklama.js';
import { srvMsg } from '../ortak/sunucu.js';
import { PORTAL_OG_ID, PORTAL_TOKEN } from './durum.js';
import { portalApi, portalVeriYukle } from './portal-sunucu.js';

/* Öğrencinin kendi yoklaması: portal oturumu kimliği belirler; kamera sınıf QR'ını okur, sunucu bugünü/saati/kaydı denetler */
let PQ = { akim: /** @type {any} */ (null), tim: /** @type {any} */ (null), mesgul: false, yaz: '' };
let PQ_SRV = {
  'Bugün bu sınıfın dersi yok.': [
    'Bugün bu sınıfın dersi yok.',
    'This class has no lesson today.',
    'Сегодня у этой группы нет занятия.'
  ],
  'Bu sınıfa kayıtlı görünmüyorsunuz.': [
    'Bu sınıfa kayıtlı görünmüyorsunuz.',
    'You do not appear to be enrolled in this class.',
    'Вы не числитесь в этой группе.'
  ],
  'Yoklama, ders saatinden 1 saat önce açılır ve 2 saat sonra kapanır.': [
    'Yoklama, ders saatinden 1 saat önce açılır ve 2 saat sonra kapanır.',
    'Check-in opens 1 hour before the class and closes 2 hours after it starts.',
    'Отметка открывается за 1 час до занятия и закрывается через 2 часа после его начала.'
  ],
  'Sınıf bulunamadı.': ['Sınıf bulunamadı.', 'Class not found.', 'Группа не найдена.'],
  'Sınıf aktif değil.': ['Sınıf aktif değil.', 'This class is not active.', 'Группа не активна.']
};
function pqMsg(m) {
  var x = PQ_SRV[m];
  if (x) return L3(x[0], x[1], x[2]);
  return srvMsg(m);
}
/** @param {string} msg @param {string} tur */
function pqSonuc(msg, tur) {
  // değer aynıysa DOM'a yazmaz (pırpır yasağı)
  var e = document.getElementById('pq-sonuc');
  if (!e) return;
  var anahtar = tur + '|' + msg;
  if (PQ.yaz === anahtar) return;
  PQ.yaz = anahtar;
  e.textContent = msg;
  e.style.color = tur === 'hata' ? 'var(--accent)' : tur === 'ok' ? 'var(--green)' : 'var(--text3)';
}
function pqDurdur() {
  if (PQ.tim) {
    clearInterval(PQ.tim);
    PQ.tim = null;
  }
  if (PQ.akim) {
    try {
      PQ.akim.getTracks().forEach(function (x) {
        x.stop();
      });
    } catch (e) {}
    PQ.akim = null;
  }
  var v = document.getElementById('pq-video');
  if (v) {
    try {
      v.srcObject = null;
    } catch (e) {}
  }
  PQ.mesgul = false;
}
export function portalYoklamaKapat() {
  pqDurdur();
  closeModal('m-portal-qr');
}
export async function portalYoklamaAc() {
  pqDurdur();
  PQ.yaz = '';
  document.getElementById('pq-baslik').textContent = L3('Yoklamaya Katıl', 'Join Attendance', 'Отметиться на занятии');
  document.getElementById('pq-aciklama').textContent = L3(
    'Sınıftaki QR kodu kameraya göster. Yoklaman senin adına otomatik alınır.',
    'Show the class QR code to the camera. Your attendance is recorded under your name automatically.',
    'Покажите QR-код группы камере. Ваша посещаемость будет отмечена автоматически.'
  );
  openModal('m-portal-qr');
  pqSonuc(t('kamera_baslatiliyor'), '');
  try {
    PQ.akim = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
    });
    var v = document.getElementById('pq-video');
    v.srcObject = PQ.akim;
    var oyn = v.play();
    if (oyn && oyn.catch) oyn.catch(function () {});
    pqSonuc(t('qr_kamera_tutun'), '');
    PQ.tim = setInterval(portalQrTara, 250);
  } catch (e) {
    pqSonuc(t('kamera_erisim_yok') + (e && e.message ? ': ' + e.message : ''), 'hata');
  }
}
/** @param {string} sinifId */
async function portalYoklamaGonder(sinifId) {
  if (PORTAL_TOKEN) return await portalApi('o_yoklama', { sinifId: sinifId });
  if (typeof PORTAL_YOKLAMA_YEREL === 'function') return await PORTAL_YOKLAMA_YEREL(sinifId, PORTAL_OG_ID);
  throw new Error(
    L3(
      'Önizleme modunda yoklama kaydedilmez.',
      'Attendance is not saved in preview mode.',
      'В режиме просмотра посещаемость не сохраняется.'
    )
  );
}
function portalQrTara() {
  if (PQ.mesgul) return;
  var v = document.getElementById('pq-video'),
    c = document.getElementById('pq-canvas');
  if (!v || !c || !v.videoWidth || typeof jsQR !== 'function') return;
  c.width = v.videoWidth;
  c.height = v.videoHeight;
  var ctx = c.getContext('2d');
  ctx.drawImage(v, 0, 0, c.width, c.height);
  var im = ctx.getImageData(0, 0, c.width, c.height);
  var kod = jsQR(im.data, im.width, im.height);
  if (!kod || !kod.data) return;
  var sinifId = '';
  try {
    sinifId = new URL(kod.data).searchParams.get('yoklama') || '';
  } catch (e) {}
  if (!sinifId) {
    pqSonuc(t('qr_kod_gecersiz'), 'hata');
    return;
  }
  PQ.mesgul = true;
  pqSonuc(t('kontrol_ediliyor'), '');
  portalYoklamaGonder(sinifId)
    .then(function (r) {
      portalYoklamaKapat();
      showToast(
        r && r.zatenVar
          ? L3('Yoklaman zaten alınmış', 'Your attendance is already recorded', 'Посещаемость уже отмечена')
          : L3('✓ Yoklaman alındı', '✓ Attendance recorded', '✓ Посещаемость отмечена')
      );
      if (PORTAL_TOKEN) {
        portalVeriYukle()
          .then(function () {
            renderPortalIcerik();
          })
          .catch(function () {});
      } else renderPortalIcerik();
    })
    .catch(function (e) {
      pqSonuc(pqMsg(e && e.message), 'hata');
      setTimeout(function () {
        PQ.mesgul = false;
      }, 3000); // aynı hatayı saniyede 4 kez göndermesin
    });
}
// pencere başka yoldan kapanırsa (dışına dokunma, geri tuşu) kamera da kapanır
function izle() {
  var m = document.getElementById('m-portal-qr');
  if (!m) return;
  new MutationObserver(function () {
    if (!m.classList.contains('open') && (PQ.akim || PQ.tim)) pqDurdur();
  }).observe(m, { attributes: true, attributeFilter: ['class'] });
}
let OG_QR_KAYIT = {}; // öğrenci başına bir kez üretilir (yeniden çizimde aynı görüntü: kıpırdama yok)
/** @param {string} ogId */
function ogrenciQrGorsel(ogId) {
  // yönetici 'QR Tara' ekranının okuduğu bağlantı: ?ogQR=<öğrenci>
  if (OG_QR_KAYIT[ogId]) return OG_QR_KAYIT[ogId];
  try {
    var d = document.createElement('div');
    new QRCode(d, {
      text: location.href.split(/[?#]/)[0] + '?ogQR=' + encodeURIComponent(ogId),
      width: 600,
      height: 600,
      colorDark: '#000000',
      colorLight: '#ffffff',
      correctLevel: QRCode.CorrectLevel.M
    });
    var c = d.querySelector('canvas');
    return c ? (OG_QR_KAYIT[ogId] = c.toDataURL('image/png')) : '';
  } catch (e) {
    return '';
  }
}

// Bilgilerim: Kayıtlı Sınıflar'ın altında tek kart, kamera düğmesi + öğrencinin QR'ı; tek innerHTML yazımı (aynı içerikse yeniden çizilmez)

export function baslat() {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', izle);
  else izle();
  sarmala(
    'renderPortalBilgiler',
    (/** @type {Function} */ _o) =>
      function (/** @type {HTMLElement} */ el, /** @type {Ogrenci} */ og) {
        var tmp = document.createElement('div');
        _o(tmp, og);
        var kayitli = S.siniflar.some(function (s) {
          return (s.kayitlar || []).some(function (k) {
            return k.ogrenciId === og.id;
          });
        });
        var src = ogrenciQrGorsel(og.id);
        var kart =
          '<div class="portal-card" id="portal-yoklama-kart" style="margin-bottom:var(--bosluk,4px);">' +
          '<div style="font-family:Inter,sans-serif;font-size:16px;font-weight:600;margin-bottom:4px;">' +
          L3('Yoklamaya Katıl', 'Join Attendance', 'Отметиться на занятии') +
          '</div>' +
          '<div style="font-size:12.5px;color:var(--text2);line-height:1.45;margin-bottom:12px;">' +
          (kayitli
            ? L3(
                'Derse geldiğinde kameranı açıp sınıftaki QR kodu okutabilir ya da aşağıdaki kendi kodunu görevliye gösterebilirsin.',
                'When you arrive, you can scan the QR code in the room with your camera or show your own code below to the staff.',
                'Придя на занятие, отсканируйте камерой QR-код в зале или покажите сотруднику свой код ниже.'
              )
            : L3(
                'Derse geldiğinde aşağıdaki kodunu görevliye gösterebilirsin.',
                'When you arrive, you can show your code below to the staff.',
                'Придя на занятие, покажите сотруднику свой код ниже.'
              )) +
          '</div>' +
          (kayitli
            ? '<button class="btn" style="width:100%;padding:13px;margin-bottom:12px;background:var(--purplebg);color:var(--purple);border:1px solid #a78bfa40;" onclick="portalYoklamaAc()">📷 ' +
              L3('QR Kodu Okut', 'Scan QR Code', 'Сканировать QR-код') +
              '</button>'
            : '') +
          (src
            ? '<img class="og-qr-img" alt="QR" src="' +
              src +
              '" style="display:block;width:200px;height:200px;box-sizing:content-box;margin:0 auto;padding:14px;background:#fff;border-radius:12px;">'
            : '<div style="font-size:12.5px;color:var(--accent);text-align:center;">' +
              t('qr_olusturulamadi') +
              '</div>') +
          '</div>';
        var ilk = tmp.querySelector('.portal-card'); // Kayıtlı Sınıflar kartı (öğretmen notu bunun altında kalır)
        if (ilk) ilk.insertAdjacentHTML('afterend', kart);
        else tmp.insertAdjacentHTML('beforeend', kart);
        el.innerHTML = tmp.innerHTML;
      }
  );
}
