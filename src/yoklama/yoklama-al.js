import { S } from '../cekirdek/durum.js';
import { AUTH } from '../cekirdek/oturum.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { L3, t } from '../dil/ceviri.js';
import { toastGoster } from '../ortak/bildirim-kutusu.js';
import { closeModal, openModal } from '../ortak/pencere.js';
import { yokAlan, yokAnaId, yokBaslik, yokOturum } from '../takvim/ders-oturumlari.js';
import { yoklamaOgrenciListesi } from './yoklama-listesi.js';
import { setSyncing } from '../cekirdek/cizim.js';
import { yoklamaSayaci } from './yoklama-al-eki.js';

/** @param {string} sinifId @param {string} tarih @param {boolean} [zorlaEdit] */
export function yoklamaAlBaslat(sinifId, tarih, zorlaEdit) {
  const mevcutVarMi = S.yoklamalar.some(y => y.sinifId === sinifId && y.tarih === tarih);
  if (mevcutVarMi && !zorlaEdit) {
    yoklamaGoster(sinifId, tarih);
    return;
  }
  const si = S.siniflar.find(s => s.id === yokAnaId(sinifId));
  if (!si) return;
  const aktifOgList = yoklamaOgrenciListesi(si, tarih, sinifId);
  const mevcutGelenler = new Set(
    S.yoklamalar.filter(y => y.sinifId === sinifId && y.tarih === tarih).map(y => y.ogrenciId)
  );
  document.getElementById('m-kayit-islem-title').textContent = yokBaslik(sinifId, tarih);
  document.getElementById('m-kayit-islem-content').innerHTML = `
    <div style="font-size:12px;color:var(--text3);margin-bottom:12px;">${t('yoklama_al_aciklama')}</div>
    <div id="yal-liste">
      ${
        aktifOgList.length
          ? aktifOgList
              .map(
                og => `
        <label class="eg-check-row" style="padding:11px 2px;">
          <input type="checkbox" class="yal-cb" value="${og.id}" ${mevcutGelenler.has(og.id) ? 'checked' : ''}/>
          <span style="flex:1;">${og.ad} ${og.soyad || ''}</span>
        </label>`
              )
              .join('')
          : '<div style="font-size:13px;color:var(--text3);padding:12px 0;">' +
            t('sinifta_aktif_ogrenci_yok') +
            '</div>'
      }
    </div>
    ${aktifOgList.length ? `<button class="btn btn-accent" style="width:100%;margin-top:14px;" id="yal-kaydet-btn" onclick="yoklamaAlKaydet('${sinifId}','${tarih}')">✓ ${t('yoklama_al_buton')}</button>` : ''}
  `;
  openModal('m-kayit-islem');
  yoklamaSayaci();
}
// ── Yoklama Göster — zaten alınmış yoklamayı yeşil/kırmızı liste olarak göster ─
/** @param {string} sinifId @param {string} tarih */
function yoklamaGoster(sinifId, tarih) {
  const si = S.siniflar.find(s => s.id === yokAnaId(sinifId));
  if (!si) return;
  const aktifOgList = yoklamaOgrenciListesi(si, tarih, sinifId);
  const gelenler = new Set(S.yoklamalar.filter(y => y.sinifId === sinifId && y.tarih === tarih).map(y => y.ogrenciId));
  document.getElementById('m-kayit-islem-title').textContent = yokBaslik(sinifId, tarih);
  document.getElementById('m-kayit-islem-content').innerHTML = `
    <div style="font-size:12px;color:var(--text3);margin-bottom:12px;">${t('yoklama_alindi_aciklama')}</div>
    ${(() => {
      const ky = S.yoklamalar
        .filter(y => y.sinifId === sinifId && y.tarih === tarih && y.kaydedenAd)
        .sort((a, b) => (a.olusturma || 0) - (b.olusturma || 0))
        .pop();
      return ky
        ? `<div style="font-size:11.5px;color:var(--text2);margin:-6px 0 12px;">📝 ${ky.kaydeden === 'egitmen' ? 'Eğitmen' : ky.kaydeden === 'asistan' ? t('as_tab') : ky.kaydeden === 'ogrenci' ? L3('Öğrenci', 'Student', 'Ученик') : 'Yönetici'}: ${ky.kaydedenAd}</div>`
        : '';
    })()}
    <div>
      ${aktifOgList
        .map(og => {
          const geldi = gelenler.has(og.id);
          return `<div class="yg-satir ${geldi ? 'geldi' : 'gelmedi'}" onclick="closeModal('m-kayit-islem');openOgDetay('${og.id}','yoklama')" style="display:flex;align-items:center;gap:10px;padding:12px 10px;margin-bottom:7px;border-radius:var(--radius-sm);cursor:pointer;background:${geldi ? '#34d39922' : '#ff6b6b22'};border:1.5px solid ${geldi ? '#34d399' : '#ff6b6b'};">
          <span style="flex:1;font-size:14px;font-weight:600;color:${geldi ? '#34d399' : '#ff6b6b'};">${og.ad} ${og.soyad || ''}</span>
          <span style="width:26px;height:26px;border-radius:50%;background:${geldi ? '#34d399' : '#ff6b6b'};color:#0d0d14;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:800;flex-shrink:0;">${geldi ? '✓' : '✕'}</span>
        </div>`;
        })
        .join('')}
    </div>
    <button class="btn btn-ghost" style="width:100%;margin-top:10px;" onclick="yoklamaAlBaslat('${sinifId}','${tarih}',true)">✎ ${t('duzenle')}</button>
  `;
  openModal('m-kayit-islem');
}
/** @param {string} sinifId @param {string} tarih */
export async function yoklamaAlKaydet(sinifId, tarih) {
  const btn = document.getElementById('yal-kaydet-btn');
  if (btn) btn.disabled = true;
  const secilenler = new Set([...document.querySelectorAll('.yal-cb')].filter(c => c.checked).map(c => c.value));
  const mevcut = S.yoklamalar.filter(y => y.sinifId === sinifId && y.tarih === tarih);
  setSyncing(true);
  try {
    const batch = db.batch();
    let degisti = false,
      ekleSay = 0,
      cikarSay = 0;
    secilenler.forEach(ogId => {
      if (!mevcut.find(y => y.ogrenciId === ogId)) {
        batch.set(
          { _col: 'yoklamalar', _id: 'yk' + Date.now() + Math.random().toString(36).slice(2) },
          {
            ...yokAlan(sinifId),
            ogrenciId: ogId,
            tarih,
            olusturma: Date.now(),
            kaydeden: 'yonetici',
            kaydedenAd: (AUTH && AUTH.email) || ''
          }
        );
        degisti = true;
        ekleSay++;
      }
    });
    mevcut.forEach(y => {
      if (!secilenler.has(y.ogrenciId)) {
        batch.delete(db.collection('yoklamalar').doc(y.id));
        degisti = true;
        cikarSay++;
      }
    });
    if (degisti) {
      const oO = yokOturum(sinifId, tarih),
        sObj = oO && oO.si;
      batch.set(
        { _col: 'yoklama_log', _id: 'yl' + Date.now() + Math.random().toString(36).slice(2) },
        {
          sinifId: yokAnaId(sinifId),
          sinifAdi: sObj ? sObj.ad : '',
          tarih,
          telafi: !!(oO && oO.telafi),
          saat: (oO && oO.saat) || '',
          kaydeden: 'yonetici',
          kaydedenAd: (AUTH && AUTH.email) || '',
          ekle: ekleSay,
          cikar: cikarSay,
          gelenSayisi: secilenler.size,
          ilk: mevcut.length === 0,
          zaman: Date.now()
        }
      );
      await batch.commit();
    }
    _poll('yoklamalar');
    closeModal('m-kayit-islem');
    toastGoster('✓ ' + t('yoklama_kaydedildi'));
  } catch (e) {
    alert('Hata: ' + e.message);
  }
  if (btn) btn.disabled = false;
  setSyncing(false);
}
