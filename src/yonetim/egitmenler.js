import { EDIT_EGITMEN, S, ata_EDIT_EGITMEN } from '../cekirdek/durum.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { L3, LANG, LC, t } from '../dil/ceviri.js';
import { onayAciklama, onayBaslik } from '../onay/onay-ayarlari.js';
import { ONAY_ISLEM, OnayGecersiz } from '../onay/onay-islemleri.js';
import { onayIste } from '../onay/onay-talebi.js';
import { KART_ACIK, kartAkordeon } from '../ortak/akordeon.js';
import { toggleClear } from '../ortak/arama-kutusu.js';
import { toastGoster } from '../ortak/bildirim-kutusu.js';
import { closeModal, confirm_, openModal } from '../ortak/pencere.js';
import { renderEkGelirListe } from '../parametre/ek-gelirler.js';
import { renderEkGiderListe } from '../parametre/ek-giderler.js';
import {
  GIDER_AYARLARI,
  giderAyarlariTazele,
  giderAyarlariniKaydet,
  giderAyarlariniOnbellekleYukle
} from '../parametre/gider-ayarlari.js';
import { renderGaGrupKiraListe, renderGaOzelKiraListe } from '../parametre/kira-ayarlari.js';
import { renderGaPratikIptalListe, renderGaPratikKiraListe } from '../parametre/pratik-ayarlari.js';
import { dansCiz, dansTaslakYukle } from '../sinif/dans-turleri.js';
import { renderTatilListe } from '../takvim/tatiller.js';
import { renderAll, setSyncing } from '../uygulama/veri-akisi.js';
import { egSatirlarHtml } from './egitmen-pasife-alma.js';
import { fsTumBelgeler } from './yedekleme.js';
import { yetkiPasifTara } from './yetkiler.js';

export let _egitmenKartIlk;

export function renderEgitmenlerSayfa() {
  const el = document.getElementById('egitmenler-content');
  if (!el) return;
  el.innerHTML = egitmenKartHtml();
  const ilkB = el.firstElementChild && el.firstElementChild.firstElementChild;
  if (ilkB && !_egitmenKartIlk) {
    _egitmenKartIlk = 1;
    KART_ACIK.add('egitmenler|' + ilkB.textContent.trim());
  }
  kartAkordeon('egitmenler');
  if (typeof yetkiPasifTara === 'function')
    try {
      yetkiPasifTara();
    } catch (e) {}
}
export const EGL_ACIK = new Set();
export function egSecilir(dahil) {
  return S.egitmenler.filter(e => e.durum !== 'pasif' || (dahil || []).includes(e.id));
}
const EG_KAPALI_BORC_TARIHI = '2026-12-26'; // bu tarihten itibaren kapanan sınıfın ödenmemiş dönemi uyarıda kalır (Fatih 26 Aralık 01:47)
export function egKapaliBorcMu(si) {
  return si.durum === 'pasif' && (si.kapanisTarihi || '') >= EG_KAPALI_BORC_TARIHI;
}
export function egNorm(x) {
  return String(x || '')
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c');
}
export function egSatirAc(id) {
  EGL_ACIK.has(id) ? EGL_ACIK.delete(id) : EGL_ACIK.add(id);
  const el = document.querySelector('#eg-satirlar .egs[data-id="' + id + '"]');
  if (el) el.classList.toggle('acik', EGL_ACIK.has(id));
}
export function egListeAra() {
  const el = document.getElementById('eg-satirlar');
  if (el) el.innerHTML = egSatirlarHtml();
  toggleClear('eg-liste-ara-clear', (document.getElementById('eg-liste-ara') || { value: '' }).value);
}
function egitmenKartHtml() {
  const ara =
    S.egitmenler.length >= 7
      ? `<div class="search-wrap" style="margin-bottom:10px;"><input id="eg-liste-ara" placeholder="${L3('Eğitmen ara...', 'Search instructors...', 'Поиск тренера...')}" oninput="egListeAra()" style="width:100%;background:var(--surface2);border:1.5px solid #d9ac52a6;border-radius:var(--radius-sm);padding:11px 38px;color:var(--text);font-family:'DM Sans',sans-serif;font-size:14px;outline:none;"/><button id="eg-liste-ara-clear" class="search-clear" onclick="clearSearch('eg-liste-ara',egListeAra)">✕</button><span style="position:absolute;left:12px;top:50%;transform:translateY(-50%);font-size:15px;color:var(--text3);pointer-events:none;">🔍</span></div>`
      : '';
  return `
    <div style="margin-bottom:14px;padding:14px;background:linear-gradient(135deg,#a78bfa14,var(--surface2) 60%);border-radius:var(--radius);border:1px solid #a78bfa35;">
      <div style="font-size:12px;font-weight:600;color:var(--purple);text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px;">${t('egitmenler')}${S.egitmenler.length > 6 ? ' · ' + S.egitmenler.length : ''}</div>
      ${ara}
      <div id="eg-satirlar">${egSatirlarHtml()}</div>
      <button class="btn btn-accent" style="width:100%;margin-top:8px;" onclick="egitmenEkleModal()">＋ ${t('egitmen_ekle')}</button>
    </div>`;
}
// Parametreler paneli (tatil, pratik, kira)
export async function renderEgitmenPanel() {
  renderTatilListe();
  const el = document.getElementById('egitmen-panel-content2') || document.getElementById('egitmen-panel-content');
  if (!el) return;
  await giderAyarlariTazele(true);
  const ayarlar = GIDER_AYARLARI;

  const legacySiniflar = S.siniflar.filter(si => si.kira);

  let html = `
    ${
      legacySiniflar.length
        ? `
    <div style="margin-bottom:14px;padding:14px;background:linear-gradient(135deg,#ff6b6b14,var(--surface2) 60%);border-radius:var(--radius);border:1px solid #ff6b6b35;">
      <div style="font-size:12px;font-weight:600;color:var(--accent);text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px;">${t('x_legacy_baslik')}</div>
      <div style="font-size:12px;color:var(--text2);margin-bottom:10px;line-height:1.5;">${t('x_legacy_acik')}</div>
      <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:12px;">
        ${legacySiniflar.map(si => `<div style="font-size:12.5px;background:var(--surface2);border:1px solid var(--border2);border-radius:8px;padding:8px 10px;display:flex;justify-content:space-between;"><span>${si.ad}</span><b>${(si.kira || 0).toLocaleString(LC())} ₺</b></div>`).join('')}
      </div>
      <button class="btn btn-accent" style="width:100%;" onclick="tumLegacyKiralariTemizle()">${t('x_legacy_btn')}</button>
    </div>`
        : ''
    }

    <div style="margin-bottom:14px;padding:14px;background:linear-gradient(135deg,#22d3ee14,var(--surface2) 60%);border-radius:var(--radius);border:1px solid #22d3ee35;">
      <div style="font-size:12px;font-weight:600;color:var(--cyan);text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px;">${t('x_grup_kira_baslik')}</div>
      <div style="font-size:12px;color:var(--text2);margin-bottom:10px;line-height:1.5;">${t('x_grup_kira_acik')}</div>
      <div id="ga-grup-kira-liste" style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px;"></div>
      <button class="btn btn-accent" style="width:100%;" onclick="gaGrupKiraEkle()">${t('x_kira_ekle_btn')}</button>
    </div>

    <div style="margin-bottom:14px;padding:14px;background:linear-gradient(135deg,#34d39914,var(--surface2) 60%);border-radius:var(--radius);border:1px solid #34d39935;">
      <div style="font-size:12px;font-weight:600;color:var(--green);text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px;">${t('x_pratik_kira_baslik')}</div>
      <div style="font-size:12px;color:var(--text2);margin-bottom:10px;line-height:1.5;">${t('x_pratik_kira_acik')}</div>
      <div id="ga-pratik-kira-liste" style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px;"></div>
      <button class="btn btn-accent" style="width:100%;" onclick="gaPratikKiraEkle()">${t('x_pratik_kira_btn')}</button>
    </div>

    <div style="margin-bottom:14px;padding:14px;background:linear-gradient(135deg,#ff6b6b14,var(--surface2) 60%);border-radius:var(--radius);border:1px solid #ff6b6b35;">
      <div style="font-size:12px;font-weight:600;color:var(--accent);text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px;">🎓 ${t('ozel_ders_studyo_kirasi')}</div>
      <div style="font-size:12px;color:var(--text2);margin-bottom:10px;line-height:1.5;">${t('ozel_kira_aciklama')} Tutar değişirse (zam vb.) buraya yeni bir kayıt ekle — geçmiş aylar eski tutarla hesaplanmaya devam eder.</div>
      <div id="ga-ozel-kira-liste" style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px;"></div>
      <button class="btn btn-accent" style="width:100%;" onclick="gaOzelKiraEkle()">${t('x_kira_ekle_btn')}</button>
    </div>

    <div style="margin-bottom:14px;padding:14px;background:linear-gradient(135deg,#fbbf2414,var(--surface2) 60%);border-radius:var(--radius);border:1px solid #fbbf2440;">
      <div style="font-size:12px;font-weight:600;color:var(--amber);text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px;">🧾 Ek Giderler</div>
      <div style="font-size:12px;color:var(--text2);margin-bottom:10px;line-height:1.5;">Kira ve eğitmen paylarının dışındaki aylık giderler (ev kirası, reklam, ekstra maaş vb.). Tutar değişirse yeni bir tarihli kayıt ekle; geçmiş aylar eski tutarla hesaplanmaya devam eder. Gider Raporu ve net kâra işler.</div>
      <div id="ga-ek-gider-liste" style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px;"></div>
      <button class="btn btn-accent" style="width:100%;" onclick="ekGiderYeni()">+ Yeni Ek Gider</button>
    </div>
    <div style="margin-bottom:14px;padding:14px;background:linear-gradient(135deg,#34d39914,var(--surface2) 60%);border-radius:var(--radius);border:1px solid #34d39940;">
      <div style="font-size:12px;font-weight:600;color:var(--green);text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px;"><svg class="ik" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg> Ek Gelirler</div>
      <div style="font-size:12px;color:var(--text2);margin-bottom:10px;line-height:1.5;">Ders ödemeleri dışındaki tek seferlik gelirler (bağış, etkinlik, satış vb.). Girildiği tarihin ayının gelirine bir kez eklenir.</div>
      <div id="ga-ek-gelir-liste" style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px;"></div>
      <button class="btn btn-accent" style="width:100%;" onclick="ekGelirYeni()">+ Yeni Ek Gelir</button>
    </div>
    <div style="margin-bottom:14px;padding:14px;background:linear-gradient(135deg,#a78bfa14,var(--surface2) 60%);border-radius:var(--radius);border:1px solid #a78bfa40;">
      <div style="font-size:12px;font-weight:600;color:var(--purple);text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px;">🎭 ${L3('Dans Türleri', 'Dance Types', 'Типы танца')}</div>
      <div style="font-size:12px;color:var(--text2);margin-bottom:10px;line-height:1.5;">${L3("Stüdyoda verilen dans türleri (Bachata, Salsa, Reggaeton…). Yeni sınıf açarken seçilir; Sınıflar sekmesinde süzülür, Raporlar'da gelir türe göre görünür.", 'Dance types taught at the studio (Bachata, Salsa, Reggaeton…). Chosen when a class is created; filters the Classes tab and splits income in Reports.', 'Типы танца в студии (Бачата, Сальса, Реггетон…). Выбирается при создании класса; фильтр во вкладке «Классы», доход по типам в отчётах.')}</div>
      <div id="dans-liste" style="margin-bottom:10px;"></div>
      <button class="btn btn-ghost" style="width:100%;margin-bottom:8px;" onclick="dansEkle()">${L3('+ Yeni Dans Türü', '+ New Dance Type', '+ Новый тип танца')}</button>
      <button class="btn btn-accent" style="width:100%;" onclick="dansKaydet()">${t('btn_kaydet')}</button>
    </div>`;

  el.innerHTML = html;
  renderGaGrupKiraListe();
  renderGaOzelKiraListe();
  renderGaPratikKiraListe();
  renderGaPratikIptalListe();
  renderEkGiderListe();
  renderEkGelirListe();
  dansTaslakYukle();
  dansCiz();
  kartAkordeon('egitmen-panel');
}
export async function egitmenAyarKaydet() {
  const kira = document.getElementById('ga-kira')?.value;
  setSyncing(true);
  try {
    const _gr = await giderAyarlariniKaydet(kira, GIDER_AYARLARI.basEgitmenPayPct || 0);
    await giderAyarlariniOnbellekleYukle();
    if (_gr !== 'onay') toastGoster('✓ ' + t('ayarlar_kaydedildi'));
    renderAll();
  } catch (e) {
    alert('Hata: ' + e.message);
  }
  setSyncing(false);
}
export function egitmenEkleModal(id) {
  ata_EDIT_EGITMEN(id || null);
  const e = id ? S.egitmenler.find(x => x.id === id) : null;
  document.getElementById('m-kayit-islem-title').textContent = id ? t('egitmeni_duzenle') : t('yeni_egitmen');
  document.getElementById('m-kayit-islem-content').innerHTML = `
    <div class="field"><label>${t('ad_soyad')}</label>
      <input id="eg-ad" value="${e ? e.ad : ''}" placeholder="${t('ad_soyad')}" style="background:var(--surface2);border:1px solid var(--border2);border-radius:var(--radius-sm);padding:10px 12px;color:var(--text);font-family:DM Sans,sans-serif;font-size:14px;outline:none;width:100%;"/>
    </div>
    <div style="margin-bottom:14px;">
      <label style="font-size:12px;color:var(--text3);display:block;margin-bottom:6px;">${t('egf_tel')}</label>
      <input id="eg-tel" type="tel" value="${e && e.tel ? e.tel : ''}" placeholder="905551112233" style="background:var(--surface2);border:1px solid var(--border2);border-radius:var(--radius-sm);padding:10px 12px;color:var(--text);font-family:DM Sans,sans-serif;font-size:14px;outline:none;width:100%;"/>
      <div style="font-size:11px;color:var(--text3);margin-top:4px;">${t('egf_tel_not')}</div>
      ${e && e.tel ? `<button class="btn btn-ghost btn-sm" style="margin-top:8px;" onclick="egitmenSifreSifirla('${e.id}')">${t('egf_sifirla')}</button>` : ''}
    </div>
    <div style="display:flex;align-items:center;gap:10px;margin-bottom:16px;">
      <input type="checkbox" id="eg-bas" ${e?.basEgitmen ? 'checked' : ''} onchange="egOzelPctGuncelle()" style="width:18px;height:18px;accent-color:var(--purple);cursor:pointer;"/>
      <label for="eg-bas" style="font-size:14px;cursor:pointer;">${t('bas_egitmen')} ⭐</label>
    </div>
    <div style="margin-bottom:16px;">
      <label style="font-size:12px;color:var(--text3);display:block;margin-bottom:6px;">${t('egf_ozel_pct')}</label>
      <input id="eg-ozel-pct" type="number" inputmode="decimal" min="0" max="100" step="1" value="${e && e.basEgitmen ? 100 : e && e.ozelPayPct !== undefined && e.ozelPayPct !== null && e.ozelPayPct !== '' ? e.ozelPayPct : ''}" placeholder="%" style="background:var(--surface2);border:1px solid var(--border2);border-radius:var(--radius-sm);padding:10px 12px;color:var(--text);font-family:DM Sans,sans-serif;font-size:14px;outline:none;width:100%;box-sizing:border-box;"/>
      <div style="font-size:11px;color:var(--text3);margin-top:4px;">${t('egf_ozel_pct_not')}</div>
    </div>
    <div style="display:flex;gap:8px;">
      <button class="btn btn-ghost" style="flex:1;" onclick="closeModal('m-kayit-islem')" data-i18n="btn_iptal">İptal</button>
      <button class="btn btn-accent" style="flex:1;" onclick="egitmenKaydet()" data-i18n="btn_kaydet">Kaydet</button>
    </div>`;
  openModal('m-kayit-islem');
  egOzelPctGuncelle();
  if (!id) setTimeout(() => document.getElementById('eg-ad')?.focus(), 300); // düzenlemede klavye kendiliğinden açılmasın; yeni eğitmende ad alanına odaklan
}
export function egOzelPctGuncelle() {
  const bas = document.getElementById('eg-bas')?.checked,
    i = document.getElementById('eg-ozel-pct');
  if (!i) return;
  if (bas) {
    i.value = 100;
    i.disabled = true;
  } else {
    i.disabled = false;
    if (i.value === '100') i.value = '';
  }
}
export function egitmenDuzenle(id) {
  egitmenEkleModal(id);
}
export function egitmenSifreSifirla(id) {
  const e = S.egitmenler.find(x => x.id === id);
  if (!e) return;
  confirm_(
    t('egf_sifirla_baslik'),
    e.ad + (LANG === 'ru' ? t('egf_sifirla_acik') : ' ' + t('egf_sifirla_acik').replace(/^'/, '\u2019')),
    async () => {
      setSyncing(true);
      try {
        await db.collection('egitmen_hesaplar').doc(id).delete();
        try {
          const oturumlar = (await fsTumBelgeler('portal_oturum')).filter(o => o.egitmenId === id);
          for (const o of oturumlar) await db.collection('portal_oturum').doc(o.id).delete();
          const t10 = String(e.tel || '')
            .replace(/\D/g, '')
            .slice(-10);
          if (t10)
            await db
              .collection('portal_kilit')
              .doc('etel_' + t10)
              .delete();
        } catch (e2) {
          console.warn('Oturum temizliği yapılamadı:', e2);
        }
        toastGoster('✓ ' + t('egf_sifirlandi'));
      } catch (err) {
        alert('Hata: ' + err.message);
      }
      setSyncing(false);
    }
  );
}
export async function egitmenKaydet() {
  const ad = document.getElementById('eg-ad')?.value.trim();
  const basEgitmen = document.getElementById('eg-bas')?.checked || false;
  const tel = (document.getElementById('eg-tel')?.value || '').replace(/[^\d+]/g, '').slice(0, 20);
  const pctHam = (document.getElementById('eg-ozel-pct')?.value || '').trim();
  let ozelPayPct = basEgitmen ? 100 : pctHam === '' ? null : Math.max(0, Math.min(100, parseFloat(pctHam)));
  if (ozelPayPct !== null && !isFinite(ozelPayPct)) ozelPayPct = null;
  if (!ad) {
    alert(t('ad_zorunlu'));
    return;
  }
  if (tel && tel.replace(/\D/g, '').length < 10) {
    alert(t('egf_tel_min'));
    return;
  }
  {
    const t10 = tel.replace(/\D/g, '').slice(-10);
    if (
      t10 &&
      S.egitmenler.some(
        x =>
          x.id !== EDIT_EGITMEN &&
          String(x.tel || '')
            .replace(/\D/g, '')
            .slice(-10) === t10
      )
    ) {
      alert(t('egf_tel_cakisma'));
      return;
    }
  }
  setSyncing(true);
  try {
    if (EDIT_EGITMEN) {
      const eid = EDIT_EGITMEN,
        eskiE = S.egitmenler.find(x => x.id === eid) || {};
      const eskiPct =
        eskiE.ozelPayPct === undefined || eskiE.ozelPayPct === null
          ? eskiE.basEgitmen
            ? 100
            : null
          : eskiE.ozelPayPct;
      const farklar = [];
      if ((eskiE.ad || '') !== ad) farklar.push({ ad: t('ad_soyad'), eski: eskiE.ad || '—', yeni: ad });
      if ((eskiE.tel || '') !== tel) farklar.push({ ad: t('lbl_telefon'), eski: eskiE.tel || '—', yeni: tel || '—' });
      if (!!eskiE.basEgitmen !== basEgitmen)
        farklar.push({ ad: t('bas_egitmen'), eski: eskiE.basEgitmen ? '✓' : '—', yeni: basEgitmen ? '✓' : '—' });
      if (eskiPct !== ozelPayPct)
        farklar.push({
          ad: t('ozel_dersler') + ' %',
          eski: eskiPct === null ? '—' : '%' + eskiPct,
          yeni: ozelPayPct === null ? '—' : '%' + ozelPayPct
        });
      if (farklar.length) {
        // Komisyon yüzdesi / baş eğitmen değişikliği gelir-gider hesabını etkiler: onaya gider
        setSyncing(false);
        confirm_(onayBaslik('egitmen_duzenle'), onayAciklama('egitmen_duzenle'), async () => {
          if (
            await onayIste('egitmen_duzenle', eid, eskiE.ad || ad, [], farklar, {
              id: eid,
              veri: { ad, basEgitmen, tel, ozelPayPct }
            })
          ) {
            closeModal('m-kayit-islem');
          }
        });
        return;
      }
      await db.collection('egitmenler').doc(EDIT_EGITMEN).update({ ad, basEgitmen, tel, ozelPayPct });
    } else {
      await db.collection('egitmenler').add({ ad, basEgitmen, tel, ozelPayPct, olusturma: Date.now() });
    }
    closeModal('m-kayit-islem');
    _poll('egitmenler');
    toastGoster('✓ ' + t('egitmen_kaydedildi'));
    setTimeout(() => renderEgitmenlerSayfa(), 400);
  } catch (e) {
    alert('Hata: ' + e.message);
  }
  setSyncing(false);
}

export function baslat() {
  ONAY_ISLEM.egitmen_duzenle = async (a, ek) => {
    const d = await db.collection('egitmenler').doc(a.id).get();
    if (!d.exists) throw new OnayGecersiz();
    await db.collection('egitmenler').doc(a.id).update(a.veri);
    _poll('egitmenler');
    setTimeout(() => {
      try {
        renderEgitmenlerSayfa();
      } catch (e) {}
    }, 400);
  };
}
