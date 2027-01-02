import { S, S_RAW } from '../cekirdek/durum.js';
import { kayitEkle } from '../cekirdek/havuz.js';
import { db } from '../cekirdek/veritabani.js';
import { L3 } from '../dil/ceviri.js';
import { KAYIT_DATA, kayitMetinHtml } from './metinler.js';
import { kartAkordeon } from '../ortak/akordeon.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { closeModal, girdiAsync, openModal } from '../ortak/pencere.js';
import { telNormalizeEt } from '../ortak/telefon.js';
import { cizimKur, renderAll } from '../cekirdek/cizim.js';
import { yetkiPasifTara } from '../yonetim/yetkiler.js';
import { _kEsc } from '../ortak/metin.js';
import { SUBE, subeAktifMi, subeVarsayilanId } from '../sube/sube-verisi.js';
import { ogrenciOlayEkle } from '../ogrenci/olay-kaydi.js';

/** @param {string | number} ms */
function kayitZamanStr(ms) {
  if (!ms) return '';
  const d = new Date(ms);
  /** @param {unknown} n */
  const p = n => String(n).padStart(2, '0');
  return (
    p(d.getDate()) + '.' + p(d.getMonth() + 1) + '.' + d.getFullYear() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes())
  );
}
/** @param {string} kod @param {unknown} dil */
function kayitLinkUrl(kod, dil) {
  return (
    location.origin + location.pathname.replace(/[^/]*$/, '') + 'kayit.html?k=' + kod + (dil ? '&lang=' + dil : '')
  );
}
const KAYIT_DIL_AD = { tr: 'Türkçe', en: 'English', ru: 'Русский' };
export async function renderKayitAdmin() {
  const el = document.getElementById('kayit-admin-content');
  if (!el) return;
  if (!KAYIT_DATA._yuklendi)
    el.innerHTML = '<div style="padding:24px;text-align:center;color:var(--text2);">Yükleniyor…</div>';
  try {
    const [b, l, m] = await Promise.all([
      db.collection('kayit_basvurulari').get(),
      db.collection('kayit_linkleri').get(),
      db.collection('ayarlar').doc('kayitFormu').get()
    ]);
    KAYIT_DATA.basvurular = b.docs
      .map(d => ({ ...(d.data ? d.data() : {}), id: d.id }))
      .sort((x, y) => (y.olusturma || 0) - (x.olusturma || 0));
    KAYIT_DATA.linkler = l.docs
      .map(d => ({ ...(d.data ? d.data() : {}), id: d.id }))
      .sort((x, y) => (y.olusturma || 0) - (x.olusturma || 0));
    KAYIT_DATA.metin = m.exists ? m.data() : null;
    KAYIT_DATA._yuklendi = true;
  } catch (e) {
    el.innerHTML =
      '<div style="padding:24px;text-align:center;color:var(--accent);">Yüklenemedi: ' +
      _kEsc(e.message || e) +
      '</div>';
    return;
  }
  kayitAdminCiz();
}
export function kayitAdminCiz() {
  const el = document.getElementById('kayit-admin-content');
  if (!el) return;
  /** @param {string} baslik @param {unknown} [icerik] */
  const kart = (baslik, icerik) =>
    `<div style="margin-bottom:14px;padding:14px;background:var(--surface2);border-radius:var(--radius);border:1px solid #d9ac52a6;"><div style="font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px;">${baslik}</div>${icerik}</div>`;
  const bek = KAYIT_DATA.basvurular.filter(x => x.durum === 'beklemede').length;
  el.innerHTML =
    kart('📥 Başvurular' + (bek ? ' (' + bek + ' bekliyor)' : ''), kayitBasvuruHtml()) +
    kart('🔗 Bağlantılar', kayitLinkHtml()) +
    kart('📝 Form Metinleri', kayitMetinHtml());
  kartAkordeon('kayit-taslak');
  if (typeof yetkiPasifTara === 'function')
    try {
      yetkiPasifTara();
    } catch (e) {}
}
function kayitCihazHtml(k) {
  const c = k.cihaz || {};
  if (!Object.keys(c).length) return '';
  const sat = [
    ['Cihaz kimliği', c.cihazId],
    ['Model', [c.uadModel, c.uadPlatform, c.uadSurum].filter(Boolean).join(' ')],
    ['Platform', c.platform],
    ['Tarayıcı', c.uadMarka],
    ['Ekran/pencere', (c.ekran || '') + ' / ' + (c.pencere || '') + ' @' + (c.dpr || '')],
    ['GPU', c.gpu],
    ['Dil', c.diller],
    ['Saat dilimi', (c.tz || '') + ' (ofset ' + c.tzOfset + ')'],
    ['İstemci saati', c.saat],
    ['Dokunma/tuş', (c.dokunma || 0) + ' / ' + (c.tus || 0) + ' · form süresi ' + (c.formSuresiSn || 0) + ' sn'],
    ['Onay kutuları (1=tik, ms)', c.tiklar],
    ['IP zinciri', k.ipZinciri],
    ['Bütünlük özeti', (k.kanitOzeti || '').slice(0, 16)]
  ];
  return (
    sat
      .filter(x => x[1])
      .map(x => _kEsc(x[0]) + ': ' + _kEsc(x[1]))
      .join('<br>') + '<br>'
  );
}
function kayitBasvuruHtml() {
  const L = KAYIT_DATA.basvurular;
  if (!L.length) return '<div style="font-size:13px;color:var(--text2);">Henüz başvuru yok.</div>';
  return L.map(b => {
    const o = b.ogrenci || {},
      v = b.veli,
      k = b.kanit || {},
      r = (b.onaylar || {}).rizalar || {};
    const durum =
      b.durum === 'beklemede'
        ? '<span style="color:var(--amber);">⏳ Bekliyor</span>'
        : b.durum === 'onaylandi'
          ? '<span style="color:var(--green,#34d399);">✔ Öğrenci olarak eklendi</span>'
          : '<span style="color:var(--accent);">✖ Reddedildi</span>';
    const rz = ((b.metinKopya || {}).rizalar || [])
      .map(x => _kEsc(x.baslik) + ': ' + (r[x.id] ? '✔ verdi' : '✖ vermedi'))
      .join('<br>');
    return `<div style="background:var(--surface);border:1px solid var(--border2);border-radius:var(--radius-sm);padding:12px;margin-bottom:8px;font-size:13px;line-height:1.5;">
      <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;"><b>${_kEsc(o.ad)} ${_kEsc(o.soyad)}</b><span style="font-size:12px;">${durum}</span></div>
      <div style="color:var(--text2);">📞 ${_kEsc(o.tel)} · 🎂 ${_kEsc(o.dogum)}${o.eposta ? ' · ✉ ' + _kEsc(o.eposta) : ''}${o.acil ? '<br>🚑 Acil: ' + _kEsc(o.acil) : ''}</div>
      ${b.kucuk && v ? `<div style="margin-top:4px;padding:6px 8px;background:var(--amberbg);border-radius:6px;">👪 18 yaş altı · Veli: ${_kEsc(v.ad)} (${_kEsc(v.yakinlik)}) · ${_kEsc(v.tel)}<br>Veli beyanı: ${(b.onaylar || {}).veli ? '✔ onaylandı' : '✖'}</div>` : ''}
      ${b.linkNot ? `<div style="color:var(--text2);">Bağlantı notu: ${_kEsc(b.linkNot)}</div>` : ''}
      <div style="margin-top:4px;font-size:12px;color:var(--text2);">Aydınlatma: ${(b.onaylar || {}).aydinlatma ? '✔' : '✖'} · Kurallar: ${(b.onaylar || {}).kural ? '✔' : '✖'}${rz ? '<br>' + rz : ''}</div>
      <details style="margin-top:6px;font-size:11px;color:var(--text2);"><summary style="cursor:pointer;">Kanıt bilgisi</summary>
        Sunucu zamanı: ${_kEsc(k.sunucuZamaniISO)}<br>IP: ${_kEsc(k.ip)}<br>Cihaz: ${_kEsc(k.userAgent)}<br>Dil/Saat dilimi: ${_kEsc(k.dil)} / ${_kEsc(k.saatDilimi)} · Ekran: ${_kEsc(k.ekran)}<br>${kayitCihazHtml(k)}Metin sürümü: ${_kEsc(k.metinSurum)}<br>Özet (SHA-256) aydınlatma: ${_kEsc(((k.ozetler || {}).aydinlatma || '').slice(0, 16))}…</details>
      ${b.durum === 'beklemede' ? `<div style="display:flex;gap:6px;margin-top:8px;"><button class="btn btn-sm" style="background:#22d3ee1c;color:var(--cyan);border:1px solid #22d3ee40;" onclick="kayitBasvuruEkle('${b.id}')">Öğrenci olarak ekle</button><button class="btn btn-danger btn-sm" onclick="kayitBasvuruReddet('${b.id}')">Reddet</button></div>` : ''}
    </div>`;
  }).join('');
}
function kayitLinkHtml() {
  const simdi = Date.now();
  const liste = KAYIT_DATA.linkler
    .map(l => {
      const d = l.kullanildi
        ? '✔ Kullanıldı'
        : (l.bitis || 0) < simdi
          ? '⌛ Süresi doldu'
          : '🟢 Aktif · ' + kayitZamanStr(l.bitis) + '’e kadar';
      const aktif = !l.kullanildi && (l.bitis || 0) >= simdi;
      return `<div style="display:flex;align-items:center;gap:8px;padding:8px 0;border-top:1px solid #d9ac5240;font-size:12px;"><div style="flex:1;min-width:0;"><div>${d}</div><div style="color:var(--text2);">${_kEsc(l.not || '(not yok)')} · ${KAYIT_DIL_AD[l.dil || 'tr'] || 'Türkçe'} · ${kayitZamanStr(l.olusturma)}</div></div>${aktif ? `<button class="btn btn-sm" onclick="kayitLinkKopyala('${l.id}')">Kopyala</button>` : ''}<button class="btn btn-danger btn-sm" onclick="kayitLinkSil('${l.id}')">Sil</button></div>`;
    })
    .join('');
  return `<div style="font-size:12px;color:var(--text2);margin-bottom:8px;">Her bağlantı yalnızca <b>bir kez</b> kullanılabilir; öğrenci formu gönderince bağlantı kapanır. Her öğrenci için ayrı bağlantı oluşturun.</div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;"><input id="kf-link-not" class="input" placeholder="Not (örn. öğrenci adı)" style="flex:1;min-width:140px;" maxlength="60"><select id="kf-link-sure" class="input" style="width:auto;"><option value="1">1 gün</option><option value="3">3 gün</option><option value="7" selected>7 gün</option><option value="30">30 gün</option></select><select id="kf-link-dil" class="input" style="width:auto;" title="Formun açılış dili"><option value="tr">Türkçe</option><option value="en">English</option><option value="ru">Русский</option></select></div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;"><button class="btn btn-accent btn-sm" onclick="kayitLinkOlustur()">+ Bağlantı oluştur</button><button class="btn btn-sm" onclick="kayitOnizle()">👁 Formu önizle</button></div>${liste}`;
}
export async function kayitLinkOlustur() {
  const a = new Uint8Array(16);
  crypto.getRandomValues(a);
  const kod = btoa(String.fromCharCode(...a))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  const gun = +(document.getElementById('kf-link-sure') || { value: 7 }).value || 7;
  const not = ((document.getElementById('kf-link-not') || {}).value || '').trim().slice(0, 60);
  const dil = (document.getElementById('kf-link-dil') || { value: 'tr' }).value;
  const veri = {
    olusturma: Date.now(),
    bitis: Date.now() + gun * 86400000,
    not,
    dil: KAYIT_DIL_AD[dil] ? dil : 'tr',
    kullanildi: false
  };
  try {
    await db.collection('kayit_linkleri').doc(kod).set(veri);
    KAYIT_DATA.linkler.unshift({ ...veri, id: kod });
    kayitAdminCiz();
    kayitLinkKopyala(kod);
  } catch (e) {
    showToast('Bağlantı oluşturulamadı: ' + (e.message || e), 'error');
  }
}
/** @param {Ogrenci} o */
export function ogBaskaSubeNot(o) {
  try {
    if (!subeAktifMi() || !o || S.ogrenciler.some(x => x.id === o.id)) return '';
    const ids = Array.isArray(o.subeIds) && o.subeIds.length ? o.subeIds : [subeVarsayilanId()];
    if (ids.includes(SUBE.aktif)) return '';
    const ad = ids
      .map(id => (SUBE.liste.find(b => b.id === id) || {}).ad)
      .filter(Boolean)
      .join(', ');
    return ' (' + L3('başka şubede', 'at another branch', 'в другом филиале') + (ad ? ': ' + ad : '') + ')';
  } catch (e) {
    return '';
  }
}
/** @param {string} kod */
export function kayitLinkKopyala(kod) {
  const lk = KAYIT_DATA.linkler.find(x => x.id === kod);
  const u = kayitLinkUrl(kod, lk && lk.dil);
  const ok = () => showToast('Bağlantı kopyalandı.');
  if (navigator.clipboard && navigator.clipboard.writeText)
    navigator.clipboard.writeText(u).then(ok, () => girdiAsync('Bağlantıyı kopyalayın:', u, 'Bağlantı').then(() => {}));
  else girdiAsync('Bağlantıyı kopyalayın:', u, 'Bağlantı');
}
/** @param {string} id */
export async function kayitLinkSil(id) {
  try {
    await db.collection('kayit_linkleri').doc(id).delete();
    KAYIT_DATA.linkler = KAYIT_DATA.linkler.filter(x => x.id !== id);
    kayitAdminCiz();
  } catch (e) {
    showToast('Silinemedi: ' + (e.message || e), 'error');
  }
}
/** @param {string} id */
export function kayitBasvuruSil(id) {
  const b = KAYIT_DATA.basvurular.find(x => x.id === id) || {},
    o = b.ogrenci || {};
  document.getElementById('kayit-sil-mesaj').textContent =
    '"' +
    (o.ad || '') +
    ' ' +
    (o.soyad || '') +
    '" başvurusu ve kanıt kaydı kalıcı olarak silinecek. Bu işlem geri alınamaz.';
  document.getElementById('kayit-sil-btn').onclick = () => {
    closeModal('m-kayit-sil');
    kayitBasvuruSilUygula(id);
  };
  openModal('m-kayit-sil');
}
/** @param {string} id */
async function kayitBasvuruSilUygula(id) {
  try {
    await db.collection('kayit_basvurulari').doc(id).delete();
    KAYIT_DATA.basvurular = KAYIT_DATA.basvurular.filter(x => x.id !== id);
    kayitAdminCiz();
  } catch (e) {
    showToast('Silinemedi: ' + (e.message || e), 'error');
  }
}
/** @param {string} id */
export async function kayitBasvuruReddet(id) {
  try {
    await db.collection('kayit_basvurulari').doc(id).update({ durum: 'reddedildi' });
    const b = KAYIT_DATA.basvurular.find(x => x.id === id);
    if (b) b.durum = 'reddedildi';
    kayitAdminCiz();
  } catch (e) {
    showToast('Hata: ' + (e.message || e), 'error');
  }
}
/** @param {string} id */
export async function kayitBasvuruEkle(id) {
  const b = KAYIT_DATA.basvurular.find(x => x.id === id);
  if (!b || b.durum !== 'beklemede') return;
  const o = b.ogrenci || {};
  let tel = telNormalizeEt(o.tel) || String(o.tel || '').replace(/\D/g, '');
  const adSoyad = (S_RAW.ogrenciler || S.ogrenciler).find(
    x =>
      (x.ad || '').toLowerCase() === (o.ad || '').toLowerCase() &&
      (x.soyad || '').toLowerCase() === (o.soyad || '').toLowerCase()
  );
  if (adSoyad) {
    showToast('"' + o.ad + ' ' + o.soyad + '" adında öğrenci zaten var' + ogBaskaSubeNot(adSoyad) + '.', 'error');
    return;
  }
  const telEsles = tel && (S_RAW.ogrenciler || S.ogrenciler).find(x => x.tel && telNormalizeEt(x.tel) === tel);
  if (telEsles) {
    showToast(
      'Bu numara "' + telEsles.ad + ' ' + (telEsles.soyad || '') + '" adına kayıtlı' + ogBaskaSubeNot(telEsles) + '.',
      'error'
    );
    return;
  }
  const not = [
    'Kayıt formu (' + kayitZamanStr(b.olusturma) + ')',
    'Doğum: ' + o.dogum,
    o.eposta ? 'E-posta: ' + o.eposta : '',
    o.acil ? 'Acil: ' + o.acil : '',
    b.kucuk && b.veli ? 'Veli: ' + b.veli.ad + ' (' + b.veli.yakinlik + ') ' + b.veli.tel : ''
  ]
    .filter(Boolean)
    .join(' | ');
  /** @type {Partial<Ogrenci> & { ad: string }} */
  const data = {
    ad: o.ad,
    soyad: o.soyad,
    cinsiyet: o.cinsiyet === 'e' ? 'e' : 'k',
    tel,
    not,
    sadeceOzelDers: false,
    asistan: false,
    kayitBasvuruId: id
  };
  try {
    const r = await db.collection('ogrenciler').add({ ...data, durum: 'aktif', kayitTarihi: new Date().toISOString() });
    kayitEkle('ogrenciler', { ...data, durum: 'aktif', id: r.id, _ct: Date.now() });
    ogrenciOlayEkle(r.id, null, null, 'ogrenci_eklendi', null, null, {
      ozet: (data.ad + ' ' + (data.soyad || '')).trim()
    });
    await db.collection('kayit_basvurulari').doc(id).update({ durum: 'onaylandi', ogrenciId: r.id });
    b.durum = 'onaylandi';
    b.ogrenciId = r.id;
    showToast('Öğrenci eklendi.');
    kayitAdminCiz();
    try {
      renderAll();
    } catch (e) {}
  } catch (e) {
    showToast('Eklenemedi: ' + (e.message || e), 'error');
  }
}

export function baslat() {
  cizimKur('kayit-formu', () => kayitAdminCiz());
}
