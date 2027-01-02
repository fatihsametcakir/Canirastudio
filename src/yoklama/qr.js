import { S } from '../cekirdek/durum.js';
import { kayitEkle } from '../cekirdek/havuz.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { bugunTarih } from '../cekirdek/tarih.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { sinifGunTarihte } from '../hesap/sinif-gunleri.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { closeModal, openModal } from '../ortak/pencere.js';
import { sinifAcikMi } from '../sinif/sinif-acilisi.js';
import { gunOturumlari, suAnkiOturum, telafiAd, yokAlan } from '../takvim/ders-oturumlari.js';
import { ogBugunGeldiMi, yoklamaKaydet } from './yoklama-ekrani.js';
import { setSyncing } from '../cekirdek/cizim.js';

export let _yoklamaRenderCb;

let _qrInstance = null;
/** @param {string} sinifId */
export function qrGoster(sinifId) {
  const si = S.siniflar.find(s => s.id === sinifId);
  if (!si) return;
  document.getElementById('m-qr-goster-title').textContent = si.ad + ' — QR Kod';
  document.getElementById('qr-sinif-adi').textContent = si.gun + ' · ' + si.saat;

  const wrap = document.getElementById('qr-canvas-wrap');
  wrap.innerHTML = '';

  // URL: mevcut sayfa + ?yoklama=sinifId
  const url = location.href.split('?')[0] + '?yoklama=' + sinifId;

  try {
    _qrInstance = new QRCode(wrap, {
      text: url,
      width: 220,
      height: 220,
      colorDark: '#000000',
      colorLight: '#ffffff',
      correctLevel: QRCode.CorrectLevel.M
    });
  } catch (e) {
    wrap.innerHTML = `<div style="font-size:13px;color:var(--accent);">QR oluşturulamadı: ${e.message}</div>`;
  }

  openModal('m-qr-goster');
}
// ── QR Okuyucu ─────────────────────────────────────────
let _kameraStream = null;
let _scanInterval = null;
export function acQrOkuyu() {
  closeModal('m-qr-goster');
  setTimeout(() => {
    openModal('m-qr-oku');
    kameraBaslat();
  }, 200);
}
async function kameraBaslat() {
  const video = document.getElementById('qr-video');
  const result = document.getElementById('qr-scan-result');
  result.textContent = t('kamera_baslatiliyor');

  try {
    _kameraStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
    });
    video.srcObject = _kameraStream;
    video.play();
    result.textContent = t('qr_kamera_tutun');
    _scanInterval = setInterval(qrTara, 200);
  } catch (e) {
    result.textContent = t('kamera_erisim_yok') + ': ' + e.message;
  }
}
function qrTara() {
  const video = document.getElementById('qr-video');
  const canvas = document.getElementById('qr-scan-canvas');
  if (!video.videoWidth) return;

  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

  const code = jsQR(imageData.data, imageData.width, imageData.height);
  if (code && code.data) {
    try {
      const url = new URL(code.data);
      const sinifId = url.searchParams.get('yoklama');
      const ogrenciId = url.searchParams.get('ogQR');
      if (sinifId && S.siniflar.find(s => s.id === sinifId)) {
        clearInterval(_scanInterval);
        kameraKapat();
        setTimeout(() => yoklamaOgrenciModal(sinifId), 300);
        return;
      }
      if (ogrenciId && S.ogrenciler.find(o => o.id === ogrenciId)) {
        clearInterval(_scanInterval);
        kameraKapat();
        setTimeout(() => ogrenciQRYoklama(ogrenciId), 300);
        return;
      }
    } catch (e) {}
    document.getElementById('qr-scan-result').textContent = t('qr_kod_gecersiz');
  }
}
export function kameraKapat() {
  clearInterval(_scanInterval);
  if (_kameraStream) {
    _kameraStream.getTracks().forEach(t => t.stop());
    _kameraStream = null;
  }
  closeModal('m-qr-oku');
}
// ── Öğrenci Self-Check Modal ───────────────────────────
/** @param {string} sinifId */
function yoklamaOgrenciModal(sinifId) {
  const si = S.siniflar.find(s => s.id === sinifId);
  if (!si) return;
  const _o = suAnkiOturum(si);
  document.getElementById('m-yok-og-title').textContent = si.ad;
  document.getElementById('m-yok-og-sinif').textContent =
    (_o.telafi ? telafiAd() : si.gun) +
    ' · ' +
    _o.saat +
    ' — ' +
    simdikiZaman().toLocaleDateString(LC(), { day: 'numeric', month: 'long' });

  const kayitlar = si.kayitlar || [];
  const aktifOgList = /** @type {Ogrenci[]} */ (
    kayitlar.map(k => S.ogrenciler.find(o => o.id === k.ogrenciId)).filter(o => o && (o.durum || 'aktif') === 'aktif')
  ).sort((a, b) => (a.ad + (a.soyad || '')).localeCompare(b.ad + (b.soyad || ''), 'tr'));

  if (!aktifOgList.length) {
    document.getElementById('m-yok-og-liste').innerHTML =
      '<div style="text-align:center;color:var(--text3);padding:20px;">Bu sınıfta kayıtlı öğrenci yok</div>';
    openModal('m-yoklama-ogrenci');
    return;
  }

  const renderListe = () => {
    document.getElementById('m-yok-og-liste').innerHTML = aktifOgList
      .map(og => {
        const geldi = ogBugunGeldiMi(_o.id, og.id);
        return `<div class="yoklama-og-item">
        <div style="flex:1;min-width:0;">
          <div style="font-size:14px;font-weight:500;">${og.ad} ${og.soyad || ''}</div>
          ${geldi ? `<div style="font-size:11px;color:var(--green);">✓ Bugün kaydedildi</div>` : ''}
        </div>
        ${
          geldi
            ? `<span class="yoklama-tarih-badge">✓ Geldi</span>`
            : `<button class="btn btn-green btn-sm" onclick="yoklamaOgrenciden('${_o.id}','${og.id}')">Geldim!</button>`
        }
      </div>`;
      })
      .join('');
  };

  renderListe();
  openModal('m-yoklama-ogrenci');

  // Yoklamalar güncellenince listeyi yenile
  _yoklamaRenderCb = renderListe;
}
/** @param {string} sinifId @param {string} ogrenciId */
export async function yoklamaOgrenciden(sinifId, ogrenciId) {
  await yoklamaKaydet(sinifId, ogrenciId);
  // Modalı tazele
  if (_yoklamaRenderCb) _yoklamaRenderCb();
}
// ── URL parametresi kontrolü (QR tarama sonrası) ───────
export function urlYoklamaKontrol() {
  const params = new URLSearchParams(location.search);
  const sinifId = params.get('yoklama');
  const ogrenciId = params.get('ogQR'); // öğrenci QR'ı: ?ogQR=ogrenciId
  if (sinifId || ogrenciId) {
    history.replaceState(history.state, '', location.pathname);
    const bekle = setInterval(() => {
      if (S.siniflar.length > 0 && S.ogrenciler.length > 0) {
        clearInterval(bekle);
        if (ogrenciId) {
          // Öğrenci QR — o öğrencinin kayıtlı olduğu sınıfları göster, yoklama yaptır
          ogrenciQRYoklama(ogrenciId);
        } else if (sinifId) {
          const si = S.siniflar.find(s => s.id === sinifId);
          if (si) yoklamaOgrenciModal(sinifId);
        }
      }
    }, 300);
    setTimeout(() => clearInterval(bekle), 10000);
  }
}
// Öğrenci QR ile yoklama — hoca okutunca direkt kayıt, modal açılmaz
/** @param {string} ogrenciId */
export async function ogrenciQRYoklama(ogrenciId) {
  const og = S.ogrenciler.find(o => o.id === ogrenciId);
  if (!og) {
    alert('Öğrenci bulunamadı.');
    return;
  }

  const kayitliSiniflar = S.siniflar.filter(
    si => (si.durum || 'aktif') !== 'pasif' && (si.kayitlar || []).some(k => k.ogrenciId === ogrenciId)
  );
  if (!kayitliSiniflar.length) {
    alert(og.ad + ' henüz bir sınıfa kayıtlı değil.');
    return;
  }

  const tarih = bugunTarih();
  if ((og.durum || 'aktif') === 'pasif') {
    showToast(
      og.ad +
        ': ' +
        L3(
          'öğrenci pasif, yoklama alınmadı',
          'inactive student, attendance not recorded',
          'ученик неактивен, посещение не отмечено'
        ),
      'error'
    );
    return;
  }
  // Yalnızca BUGÜN dersi olan sınıflar (tatil/iptal değil, kayıt dondurulmamış; telafi günü dahil)
  const _tatil = (S.tatiller || []).some(x => x.tarih === tarih),
    _gun = new Date(tarih + 'T00:00:00').getDay();
  const siniflar = kayitliSiniflar.filter(
    si =>
      !(si.kayitlar || []).some(k => k.ogrenciId === ogrenciId && k.donduruldu) &&
      sinifAcikMi(si, tarih) &&
      ((si.telafiler || []).some(x => x.tarih === tarih) ||
        (!_tatil && !(si.iptalTarihleri || []).includes(tarih) && sinifGunTarihte(si, tarih) === _gun))
  );
  if (!siniflar.length) {
    showToast(
      og.ad +
        ': ' +
        L3(
          'bugün dersi yok, yoklama alınmadı',
          'no lesson today, attendance not recorded',
          'сегодня нет занятия, посещение не отмечено'
        ),
      'error'
    );
    return;
  }
  // Her ders ayrı seçenek: normal ders ve aynı günkü telafi
  const dersler = siniflar.flatMap(si =>
    gunOturumlari(si, tarih).map(o => ({
      si: o.id === si.id && !o.telafi ? si : { id: o.id, ad: si.ad + ' · ' + telafiAd() },
      saat: o.saat,
      alindi: S.yoklamalar.some(y => y.sinifId === o.id && y.ogrenciId === ogrenciId && y.tarih === tarih)
    }))
  );
  if (dersler.every(d => d.alindi)) {
    showToast(
      '✓ ' + og.ad + ': ' + L3('yoklaması zaten alınmış', 'attendance already recorded', 'посещение уже отмечено')
    );
    return;
  }
  // Bugün tek dersi varsa doğrudan kaydet; birden fazlaysa görevli seçer
  if (dersler.length === 1) {
    await ogrenciQRYaz(og, [dersler[0].si], tarih);
    return;
  }
  dersSecAc(og, dersler, tarih);
}
/** @type {any} */
export let DERS_SEC = null;
/** @param {Ogrenci} og @param {string} tarih */
function dersSecAc(og, dersler, tarih) {
  /** @param {string} s */
  const dk = s => {
    const m = /^(\d{1,2})[:.](\d{2})/.exec(s);
    return m ? +m[1] * 60 + +m[2] : null;
  };
  const n = simdikiZaman(),
    simdi = n.getHours() * 60 + n.getMinutes();
  dersler.sort((/** @type {GunDersi} */ a, /** @type {GunDersi} */ b) => (dk(a.saat) ?? 9999) - (dk(b.saat) ?? 9999));
  // Saati en yakın ders hazır seçili (eşitse sonraki); onun yoklaması alınmışsa hiçbiri seçili gelmez
  let /** @type {any} */ yakin = null,
    fark = Infinity;
  dersler.forEach((/** @type {GunDersi} */ d) => {
    const m = dk(d.saat);
    if (m === null) return;
    const f = Math.abs(m - simdi);
    if (f <= fark) {
      fark = f;
      yakin = d;
    }
  });
  const ilk = yakin && !yakin.alindi ? yakin.si.id : null;
  DERS_SEC = { og, tarih, dersler, sec: new Set(ilk ? [ilk] : []), mesgul: false };
  /** @param {string} x */
  const esc = x => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  document.getElementById('ders-sec-baslik').textContent = L3('Hangi Ders?', 'Which Class?', 'Какое занятие?');
  document.getElementById('ders-sec-aciklama').innerHTML =
    '<strong style="color:var(--text);">' +
    esc(og.ad + ' ' + (og.soyad || '')) +
    '</strong> · ' +
    L3(
      'bugün birden fazla dersi var. Katıldığı dersi seçin.',
      'has more than one class today. Select the class attended.',
      'сегодня несколько занятий. Выберите посещённое.'
    );
  document.getElementById('ders-sec-liste').innerHTML = dersler
    .map(
      (/** @type {GunDersi} */ d, /** @type {number} */ i) =>
        '<button type="button" class="dsc-satir" data-i="' +
        i +
        '" ' +
        (d.alindi ? 'disabled' : 'onclick="dersSecDegis(' + i + ')"') +
        '>' +
        '<span class="dsc-saat">' +
        esc(d.saat || '–') +
        '</span><span class="dsc-ad">' +
        esc(d.si.ad) +
        '</span>' +
        (d.alindi
          ? '<span class="dsc-alindi">✓ ' + L3('Alındı', 'Recorded', 'Отмечено') + '</span>'
          : '<span class="dsc-kutu">✓</span>') +
        '</button>'
    )
    .join('');
  dersSecGoster();
  openModal('m-ders-sec');
}
/** @param {number} i */
export function dersSecDegis(i) {
  if (!DERS_SEC || DERS_SEC.mesgul) return;
  const id = DERS_SEC.dersler[i].si.id;
  if (!DERS_SEC.sec.delete(id)) DERS_SEC.sec.add(id);
  dersSecGoster();
}
function dersSecGoster() {
  const D = DERS_SEC;
  document.querySelectorAll('#ders-sec-liste .dsc-satir').forEach((b, i) => {
    const s = D.sec.has(D.dersler[i].si.id);
    b.classList.toggle('sec', s);
    b.setAttribute('aria-pressed', s ? 'true' : 'false');
  });
  const k = document.getElementById('ders-sec-kaydet');
  k.disabled = !D.sec.size;
  k.textContent =
    L3('Yoklamayı Kaydet', 'Save Attendance', 'Сохранить посещение') + (D.sec.size > 1 ? ' (' + D.sec.size + ')' : '');
}
export async function dersSecKaydet() {
  const D = DERS_SEC;
  if (!D || D.mesgul || !D.sec.size) return;
  D.mesgul = true;
  const ok = await ogrenciQRYaz(
    D.og,
    D.dersler.filter((/** @type {GunDersi} */ d) => D.sec.has(d.si.id)).map((/** @type {GunDersi} */ d) => d.si),
    D.tarih
  );
  D.mesgul = false;
  if (ok) closeModal('m-ders-sec');
}
/** @param {Ogrenci} og @param {string} tarih */
async function ogrenciQRYaz(og, siniflar, tarih) {
  // Pencere açıkken başka yoldan alınmış olabilir: yazmadan önce tekrar bak
  const yaz = siniflar.filter(
    (/** @type {Sinif} */ si) =>
      !S.yoklamalar.some(y => y.sinifId === si.id && y.ogrenciId === og.id && y.tarih === tarih)
  );
  let ok = true;
  setSyncing(true);
  try {
    await Promise.all(
      yaz.map(async (/** @type {Sinif} */ si) => {
        const y = { ...yokAlan(si.id), ogrenciId: og.id, tarih, olusturma: Date.now() };
        const r = await db.collection('yoklamalar').add(y);
        kayitEkle('yoklamalar', Object.assign({ id: r && r.id }, y)); // art arda okutmada ikinci kez yazılmasın
      })
    );
    try {
      _poll('yoklamalar');
    } catch (e) {}
    showToast('✓ ' + og.ad + ' — ' + siniflar.map((/** @type {Sinif} */ s) => s.ad).join(', '));
  } catch (e) {
    ok = false;
    showToast(
      L3('Yoklama kaydedilemedi', 'Attendance could not be saved', 'Не удалось сохранить посещение') + ': ' + e.message,
      'error'
    );
  }
  setSyncing(false);
  return ok;
}
