import { sinifCikarDugme } from './sinif-cikar-kurali.js';
import { CUR_KAYIT, CUR_SINIF, S, ata_CUR_KAYIT, ata_CUR_SINIF } from '../cekirdek/durum.js';
import { bitisEtiket, formatDateUzun } from '../cekirdek/tarih.js';
import { L3 } from '../dil/ceviri.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';
import { hakGoster, manuelHakEtiketi } from '../ortak/hak-metni.js';
import { openModal } from '../ortak/pencere.js';
import { buSubeSecenekHtml, digerSubeSecenekHtml, digerSubeSinifleri } from '../sube/sube-siniflari.js';
import { kayitTurKilitli } from './kayit-turu-kilidi.js';
import { donmaHakMetni, donmaKisa } from './dondurma-metni.js';

// Öğrencinin aktif/pasif durumu değişince açık olan "Kayıt işlemleri" penceresi güncel haliyle (buton dahil) yeniden çizilir
export function kayitIslemAcikysaYenile() {
  try {
    const m = document.getElementById('m-kayit-islem');
    if (m && m.classList.contains('open') && CUR_SINIF && CUR_KAYIT) openKayitIslem(CUR_SINIF, CUR_KAYIT);
  } catch (e) {}
}
/** @param {string} siId @param {string | null} kayitId */
export function openKayitIslem(siId, kayitId) {
  ata_CUR_SINIF(siId);
  ata_CUR_KAYIT(kayitId);
  const si = /** @type {Sinif} */ (S.siniflar.find(s => s.id === siId));
  const k = /** @type {Kayit} */ (si.kayitlar.find(x => x.id === kayitId));
  const og = S.ogrenciler.find(o => o.id === k.ogrenciId);
  document.getElementById('m-kayit-islem-title').textContent = og ? og.ad + ' ' + (og.soyad || '') : 'İşlemler';
  const diger = S.siniflar.filter(s => s.id !== siId && (s.durum || 'aktif') !== 'pasif');
  const tasHTML =
    diger.length || digerSubeSinifleri().length
      ? `<div class="ki-kart" id="ki-tasi-kart"><div class="ki-kart-bas" onclick="kiKartAc(this)"><div class="ki-baslik">Taşınacak Sınıf</div><span class="odeme-sinif-chevron">›</span></div><div class="ki-kart-govde"><div class="field"><select id="ki-sinif" onchange="document.getElementById('ki-tasi-btn').disabled=!this.value"><option value="" selected>Sınıf seçin…</option>${buSubeSecenekHtml(diger)}${digerSubeSecenekHtml()}</select></div><button class="btn btn-purple" id="ki-tasi-btn" disabled style="width:100%;" onclick="tasiKayit()">Bu Sınıfa Taşı →</button></div></div>`
      : '';
  const h = hesaplaKayit(k.ogrenciId, siId);
  const gh = h ? h.hak : k.hak,
    gb = h ? h.bitisTarih : k.bitisTarih;
  const turKilit = kayitTurKilitli(k.ogrenciId, siId);
  const donduruldu = !!k.donduruldu;
  const _kiPasifMi =
    ((S.ogrenciler.find(o => o.id === k.ogrenciId) || /** @type {Partial<Ogrenci>} */ ({})).durum || 'aktif') ===
    'pasif';
  const dondurBtn =
    _kiPasifMi && !donduruldu
      ? ''
      : `<button class="btn ${donduruldu ? 'btn-green' : 'btn-cyan'} btn-sm" style="flex:1 1 0;min-width:0;white-space:nowrap;" onclick="toggleDondur()">${donduruldu ? L3('▶ Çöz', '▶ Unfreeze', '▶ Разморозить') : L3('🥶 Dondur', '🥶 Freeze', '🥶 Заморозить')}</button>`;
  document.getElementById('m-kayit-islem-content').innerHTML = `
    <div class="grad-card ${donduruldu ? 'gc-amber' : 'gc-cyan'}" style="margin-bottom:14px;">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
        ${donduruldu ? '<span style="font-size:18px;">🥶</span><span style="font-size:13px;color:var(--amber);font-weight:600;">Donduruldu</span>' : ''}
        <div style="font-size:13px;color:var(--text2);">${si.ad} · ${k.tip === 'paket' ? '4 Haftalık Paket' : 'Tek Ders'}</div>
      </div>
      <div class="hak-sigdir" style="font-size:20px;font-family:Inter,sans-serif;font-weight:600;margin:5px 0;white-space:nowrap;overflow:hidden;">
        ${
          k.tip === 'paket'
            ? `<span style="color:${donduruldu ? 'var(--amber)' : 'var(--cyan)'}">${hakGoster(h, gh)}</span>
        <span style="font-size:13px;color:var(--text2);"> ders kaldı${manuelHakEtiketi(h, true)}</span>`
            : `<span style="color:${donduruldu ? 'var(--amber)' : 'var(--cyan)'}">${L3('Tek Ders', 'Drop-in', 'Разовое занятие')}</span>`
        }
      </div>
      <div class="bil-satir bil-sar" style="font-size:11px;margin:2px 0 4px;">${donmaKisa(k.ogrenciId, siId) ? `<span class="bil-hap">${donmaKisa(k.ogrenciId, siId)}</span>` : ''}<span class="bil-hap">${donmaHakMetni(k.ogrenciId, siId)}</span></div>
      ${
        donduruldu
          ? ''
          : k.tip === 'paket'
            ? `<div style="font-size:12px;color:var(--text3);">${bitisEtiket(gb)}: ${formatDateUzun(gb)}</div>`
            : (() => {
                const _so = S.odemeler
                  .filter(o => o.ogrenciId === k.ogrenciId && o.sinifId === siId && o.tarih)
                  .map(o => o.tarih)
                  .sort()
                  .pop();
                return _so
                  ? `<div style="font-size:12px;color:var(--text3);">${L3('Son Ödeme', 'Last Payment', 'Последняя оплата')}: ${formatDateUzun(_so)}</div>`
                  : '';
              })()
      }
      <div class="ki-eylem" style="display:flex;gap:8px;margin-top:10px;"><button class="btn btn-amber btn-sm tek-satir-sigdir" id="btn-pasife-al" style="flex:1 1 0;min-width:0;white-space:nowrap;" onclick="kayitOgrenciPasife()">${L3('Pasife Al', 'Make Inactive', 'В неактивные')}</button>${dondurBtn}</div>
    </div>
    <div class="ki-kart" id="ki-har-kart"><div class="ki-kart-bas" onclick="kiHareketAc(this,'${k.ogrenciId}','${siId}')"><div class="ki-baslik">${L3('Ders Hareketleri', 'Lesson Activity', 'Движение уроков')}</div><span class="odeme-sinif-chevron">›</span></div><div class="ki-kart-govde" id="ki-hareket"></div></div>
    ${tasHTML}
    <div class="ki-kart">
      <div class="ki-baslik">${L3('Kayıt türü', 'Enrollment type', 'Тип записи')}</div>
      <div class="kt-sw${k.tip === 'paket' ? '' : ' kt-tek'}${turKilit ? ' kt-kilit' : ''}" id="kt-sw" role="switch" aria-disabled="${turKilit}" tabindex="0" aria-checked="${k.tip === 'paket' ? 'false' : 'true'}" data-p="${k.tip === 'paket' ? 0 : 1}" data-a="${L3('4 Haftalık Paket', '4-Week Package', '4-недельный пакет')}" data-b="${L3('Tek Ders', 'Single Lesson', 'Разовое занятие')}" style="--p:${k.tip === 'paket' ? 0 : 1}">
        <span class="kt-l a">${L3('4 Haftalık Paket', '4-Week Package', '4-недельный пакет')}</span><span class="kt-l b">${L3('Tek Ders', 'Single Lesson', 'Разовое занятие')}</span>
        <span class="kt-knob"><span class="kt-ktxt">${k.tip === 'paket' ? L3('4 Haftalık Paket', '4-Week Package', '4-недельный пакет') : L3('Tek Ders', 'Single Lesson', 'Разовое занятие')}</span></span>
      </div>
      <div class="kt-not">${turKilit ? L3('Paketinde ders hakkı var. Tür, dersler bitince değiştirilebilir.', 'The package still has lessons. The type can be changed once they are used.', 'В пакете ещё есть занятия. Тип можно изменить, когда они закончатся.') : L3('Kaydırın ya da dokunun; değişiklik onayınızla yapılır.', 'Swipe or tap; the change is made after you confirm.', 'Проведите или нажмите; изменение — после подтверждения.')}</div>
    </div>
    ${sinifCikarDugme(k.ogrenciId, siId, 'silKayit()')}
`;
  const og2 = S.ogrenciler.find(o => o.id === k.ogrenciId);
  const pasifeBtn = document.getElementById('btn-pasife-al');
  if (pasifeBtn && og2) {
    const aktif = (og2.durum || 'aktif') === 'aktif';
    pasifeBtn.textContent = aktif
      ? L3('Pasife Al', 'Make Inactive', 'В неактивные')
      : L3('Aktife Al', 'Make Active', 'В активные');
    pasifeBtn.className = 'btn ' + (aktif ? 'btn-amber' : 'btn-green') + ' btn-sm tek-satir-sigdir';
  }
  openModal('m-kayit-islem');
}
