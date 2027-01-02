// Şifre sıfırlama talebinin onaylanması ya da reddedilmesi
import { onayKendiEposta } from '../cekirdek/oturum.js';
import { db } from '../cekirdek/veritabani.js';
import { ST_AKTIF, ST_LISTE, ata_ST_AKTIF, stTipAd } from './sifre-talebi.js';
import { bildirimlerAc, notifBadgeGuncelle } from '../bildirim/bildirimler.js';
import { confirm_, openModal } from '../ortak/pencere.js';
import { L3, t } from '../dil/ceviri.js';
import { showToast, toastGoster } from '../ortak/bildirim-kutusu.js';
import { waHtmlEsc } from '../ortak/metin.js';
import { asSifreOzetle } from '../asistan-paneli/asistan-hesaplari.js';
import { fsTumBelgeler } from '../cekirdek/firestore.js';
import { S } from '../cekirdek/durum.js';
import { ogrenciOlayEkle } from '../ogrenci/olay-kaydi.js';

/** @param {string} durum @param {{ ad: string, durum: Durum, hedefId: string, id: string, kimlik: string, tip: string, zaman: number }} x */
async function sifreTalepKarar(x, durum) {
  const karar = { kisi: onayKendiEposta(), zaman: Date.now() };
  await db.collection('sifre_talepleri').doc(x.id).update({ durum, karar });
  Object.assign(ST_LISTE.find(z => z.id === x.id) || {}, { durum, karar });
  notifBadgeGuncelle();
}
/** @param {string} id */
export function sifreTalepReddet(id) {
  const x = ST_LISTE.find(z => z.id === id);
  if (!x) return;
  confirm_(
    L3('Talep Reddedilsin mi?', 'Reject the Request?', 'Отклонить запрос?'),
    x.ad +
      ' · ' +
      stTipAd(x.tip) +
      '. ' +
      L3('Şifresi değişmez.', 'The password stays the same.', 'Пароль не изменится.'),
    async () => {
      try {
        await sifreTalepKarar(x, 'reddedildi');
        toastGoster(L3('Talep reddedildi', 'Request rejected', 'Запрос отклонён'));
        bildirimlerAc();
      } catch (e) {
        showToast(e.message || 'Hata', 'error');
      }
    }
  );
}
/** @param {string} id */
export function sifreTalepOnayla(id) {
  const x = ST_LISTE.find(z => z.id === id);
  if (!x) return;
  ata_ST_AKTIF(x);
  document.getElementById('m-asistan-title').textContent = L3(
    'Geçici Şifre Belirle',
    'Set a Temporary Password',
    'Задать временный пароль'
  );
  document.getElementById('m-asistan-content').innerHTML =
    `<div style="font-size:14px;font-weight:600;padding-bottom:12px;">${waHtmlEsc(x.ad)} <span style="font-weight:400;color:var(--text3);">${stTipAd(x.tip)} · ${waHtmlEsc(x.kimlik)}</span></div>
    <div class="field"><label>${L3('Geçici şifre', 'Temporary password', 'Временный пароль')}</label><div class="as-sifre-satir"><input class="eg-in" id="asf-sifre" type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="60"/><button class="btn btn-ghost" type="button" onclick="asSifreOner()">${L3('Öner', 'Suggest', 'Новый')}</button></div></div>
    <div class="as-form-not">${L3('En az 6 karakter. Kişi bu şifreyle girince kendi şifresini belirlemek zorunda; eski şifresi ve açık oturumları kapanır.', 'At least 6 characters. After signing in with it, the person must set their own password; the old password and open sessions stop working.', 'Не короче 6 символов. После входа нужно задать свой пароль; старый пароль и открытые сеансы перестанут действовать.')}</div>
    <div style="display:flex;gap:8px;margin-top:6px;"><button class="btn btn-ghost" style="flex:1;" onclick="closeModal('m-asistan')">${t('btn_iptal')}</button><button class="btn btn-accent" style="flex:1;" id="st-kaydet" onclick="sifreTalepKaydet()">${t('btn_kaydet')}</button></div>`;
  openModal('m-asistan');
}
export async function sifreTalepKaydet() {
  const x = ST_AKTIF,
    sifre = document.getElementById('asf-sifre').value.trim(),
    b = document.getElementById('st-kaydet');
  if (!x || b.disabled) return;
  if (sifre.length < 6) {
    showToast(
      L3(
        'Şifre en az 6 karakter olmalı.',
        'Password must be at least 6 characters.',
        'Пароль должен быть не короче 6 символов.'
      ),
      'error'
    );
    return;
  }
  b.disabled = true;
  try {
    const tuz = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''),
      veri = { hash: await asSifreOzetle(sifre, tuz), tuz, iter: 100000, gecici: true };
    if (x.tip === 'asistan') {
      const h = (await fsTumBelgeler('asistan_hesaplar')).find(z => z.id === x.hedefId);
      if (!h)
        throw new Error(
          L3(
            'Bu asistan hesabı artık yok.',
            'This assistant account no longer exists.',
            'Этой учётной записи больше нет.'
          )
        );
      await db
        .collection('asistan_hesaplar')
        .doc(h.id)
        .update({ ...veri, surum: (h.surum || 0) + 1 }); // sürüm artınca açık oturumlar düşer
    } else {
      const og = x.tip === 'ogrenci',
        kisi = (og ? S.ogrenciler : S.egitmenler).find(z => z.id === x.hedefId),
        alan = og ? 'ogrenciId' : 'egitmenId';
      await db
        .collection(og ? 'ogrenci_hesaplar' : 'egitmen_hesaplar')
        .doc(x.hedefId)
        .set({ ...veri, guncelleme: Date.now() });
      for (const o of (await fsTumBelgeler('portal_oturum')).filter(o => o[alan] === x.hedefId))
        await db.collection('portal_oturum').doc(o.id).delete();
      const t10 = String((kisi && kisi.tel) || x.kimlik || '')
        .replace(/\D/g, '')
        .slice(-10);
      if (t10)
        await db
          .collection('portal_kilit')
          .doc((og ? 'tel_' : 'etel_') + t10)
          .delete();
      if (og) await ogrenciOlayEkle(x.hedefId, null, null, 'sifre_gecici', null, null, { kisi: onayKendiEposta() });
    }
    await sifreTalepKarar(x, 'onaylandi');
    document.getElementById('m-asistan-title').textContent = L3(
      'Geçici Şifre Hazır',
      'Temporary Password Ready',
      'Временный пароль готов'
    );
    document.getElementById('m-asistan-content').innerHTML =
      `<div style="font-size:14px;color:var(--text2);line-height:1.5;">${L3('Bu şifreyi ilet:', 'Pass this password on to:', 'Передайте этот пароль:')} <b style="color:var(--text);">${waHtmlEsc(x.ad)}</b></div><div class="st-sifre" id="st-sifre"></div>
      <div class="as-form-not">${L3('Pencere kapanınca şifre bir daha görüntülenemez.', 'The password cannot be viewed again after closing.', 'После закрытия окна пароль больше не увидеть.')}</div>
      <div style="display:flex;gap:8px;"><button class="btn btn-ghost" style="flex:1;" onclick="sifreKopyala()">${L3('Kopyala', 'Copy', 'Копировать')}</button><button class="btn btn-accent" style="flex:1;" onclick="closeModal('m-asistan')">${L3('Tamam', 'OK', 'ОК')}</button></div>`;
    document.getElementById('st-sifre').textContent = sifre;
    bildirimlerAc();
  } catch (e) {
    showToast(e.message || 'Hata', 'error');
    b.disabled = false;
  }
}
