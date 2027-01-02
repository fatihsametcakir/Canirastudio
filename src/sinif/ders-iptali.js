import { sinifOlayEkle } from './sinif-gecmisi.js';
import { S } from '../cekirdek/durum.js';
import { kayitYenile } from '../cekirdek/havuz.js';
import { bugunTarih, formatDate, otTarihStr } from '../cekirdek/tarih.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { L3 } from '../dil/ceviri.js';
import { saatGeldiMi } from '../hesap/ders-saati.js';
import { sinifGunNo } from '../hesap/sinif-gunleri.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { closeModal, openModal } from '../ortak/pencere.js';
import { renderAll, setSyncing } from '../cekirdek/cizim.js';
import { gecmisOnay, gecmiseEkleOnay } from '../yonetim/gecmis-kayit-izni.js';
import { ogrenciOlayEkle } from '../ogrenci/olay-kaydi.js';

// ── SINIFA ÖZEL DERS İPTALİ ───────────────────────────────────────────
// Bir sınıfın belirli bir haftadaki dersi iptal olursa tarih sınıf kaydında
// (si.iptalTarihleri) tutulur. Tatil gibi davranır ama sadece o sınıf için:
// ders zinciri o tarihi atlar, böylece kalan ders, bitiş tarihi, iade ve
// eğitmen hakedişi otomatik doğru hesaplanır; elle +1 hak gerekmez.
let _IPTAL_CTX = null;
/** @param {string} siId */
export function dersIptalAc(siId) {
  const si = S.siniflar.find(x => x.id === siId);
  if (!si || si.durum === 'pasif') return;
  if (sinifGunNo(si) < 0) {
    showToast('Sınıfın ders günü belirlenemedi', 'error');
    return;
  }
  _IPTAL_CTX = { siId };
  dersIptalCiz();
  openModal('m-ders-iptal');
}
/** @param {Sinif} si */
function dersIptalAdayTarihleri(si) {
  // Son ders gününden 4 hafta geriden başlayıp 6 hafta ileriye kadar
  const gunNo = sinifGunNo(si);
  const d = new Date(bugunTarih() + 'T00:00:00');
  while (d.getDay() !== gunNo) d.setDate(d.getDate() - 1);
  d.setDate(d.getDate() - 28);
  const liste = [];
  for (let i = 0; i < 11; i++) {
    liste.push(otTarihStr(d));
    d.setDate(d.getDate() + 7);
  }
  return liste;
}
function dersIptalCiz() {
  const c = _IPTAL_CTX;
  if (!c) return;
  const si = S.siniflar.find(x => x.id === c.siId);
  if (!si) return;
  const bugun = bugunTarih();
  const iptalli = new Set(si.iptalTarihleri || []);
  const tatilli = new Set((S.tatiller || []).map(t => t.tarih));
  document.getElementById('iptal-baslik').textContent = '🚫 ' + L3('Ders İptal Et', 'Cancel Lesson', 'Отменить урок');
  document.getElementById('iptal-sinif-ad').textContent = si.ad;
  document.getElementById('iptal-aciklama').textContent = L3(
    'İptal edilen hafta tatil gibi atlanır: öğrencilerin ders zinciri, kalan ders, bitiş tarihi, iade ve eğitmen hakedişi otomatik buna göre hesaplanır.',
    "The cancelled week is skipped like a holiday: students' lesson chain, remaining lessons, end date, refund and instructor earnings are recalculated automatically.",
    'Отменённая неделя пропускается как праздник: цепочка занятий, остаток, дата окончания, возврат и оплата преподавателя пересчитываются автоматически.'
  );
  const kutu = document.getElementById('iptal-icerik');
  /** @param {Tarih} ts */
  const chip = ts => {
    const gecti = ts < bugun;
    if (iptalli.has(ts)) return '';
    if (tatilli.has(ts))
      return `<div class="ip-hucre ip-tatil"><span class="ip-ad">${formatDate(ts)}</span><span class="ip-etiket">${L3('Tatil', 'Holiday', 'Праздник')}</span></div>`;
    return `<label class="ip-hucre${gecti ? ' ip-gecti' : ''}"><input type="checkbox" class="iptal-tarih" data-tarih="${ts}" onchange="dersIptalOnizle()"/><span class="ip-ad">${formatDate(ts)}</span>${gecti ? '<span class="ip-etiket">' + L3('Geçti', 'Past', 'Прошло') + '</span>' : ''}</label>`;
  };
  const mevcut = [...iptalli]
    .sort()
    .map(
      ts =>
        `<div class="ip-satir ip-var"><span>🚫</span><span class="ip-ad">${formatDate(ts)}</span>${iptalKilitliMi(si, ts) ? '<span class="ip-etiket">' + L3('Geçti', 'Past', 'Прошло') + '</span>' : `<button class="btn btn-ghost btn-sm" onclick="dersIptalKaldir('${si.id}','${ts}')">Kaldır</button>`}</div>`
    )
    .join('');
  // Aynı gün başka sınıflar
  const gunNo = sinifGunNo(si);
  const digerler = S.siniflar.filter(
    x => x.id !== si.id && (x.durum || 'aktif') !== 'pasif' && sinifGunNo(x) === gunNo
  );
  kutu.innerHTML = `<div class="ip-bol">İptal edilecek tarih(ler)</div>
    <div class="ip-izgara">${dersIptalAdayTarihleri(si).map(chip).join('') || `<span style="font-size:12.5px;color:var(--text3);">${L3('Seçilebilir tarih yok', 'No dates available', 'Нет доступных дат')}</span>`}</div>
    ${
      digerler.length
        ? `<div class="ip-bol">Aynı gün diğer sınıflar da iptal olsun mu?</div>
      <div class="ip-liste">${digerler.map(x => `<label class="ip-satir"><input type="checkbox" class="iptal-sinif" data-sinif="${x.id}" onchange="dersIptalOnizle()"/><span class="ip-ad">${x.ad}${x.saat && String(x.ad).indexOf(String(x.saat).replace(':', '.')) < 0 && String(x.ad).indexOf(x.saat) < 0 ? ' · ' + x.saat : ''}</span></label>`).join('')}</div>`
        : ''
    }
    <div id="iptal-telafi"></div>
    ${mevcut ? `<div class="ip-bol">${L3('İptal edilmiş dersler', 'Cancelled lessons', 'Отменённые уроки')}</div><div class="ip-liste">${mevcut}</div>` : ''}`;
  dersIptalOnizle();
}
// Seçili sınıf(lar) ve tarih(ler) için özet + daha önce verilmiş manuel hak listesi
export function dersIptalOnizle() {
  const c = _IPTAL_CTX;
  if (!c) return;
  const tarihler = [...document.querySelectorAll('.iptal-tarih:checked')].map(x => x.dataset.tarih);
  const sinifIds = [c.siId, ...[...document.querySelectorAll('.iptal-sinif:checked')].map(x => x.dataset.sinif)];
  const tBox = document.getElementById('iptal-telafi');
  tBox.innerHTML = '';
  // Özet
  let etkilenen = 0;
  sinifIds.forEach(id => {
    const si = S.siniflar.find(x => x.id === id);
    if (si)
      etkilenen += (si.kayitlar || []).filter(k => {
        const og = S.ogrenciler.find(o => o.id === k.ogrenciId);
        return (
          k.tip === 'paket' &&
          og &&
          (og.durum || 'aktif') !== 'pasif' &&
          S.odemeler.some(o => o.ogrenciId === k.ogrenciId && o.sinifId === si.id)
        );
      }).length;
  });
  const ozet = document.getElementById('iptal-ozet');
  const btn = document.getElementById('iptal-kaydet');
  if (!tarihler.length) {
    ozet.textContent = '';
    btn.disabled = true;
    btn.style.opacity = '.5';
    return;
  }
  btn.disabled = false;
  btn.style.opacity = '1';
  ozet.textContent = `${sinifIds.length} sınıf, ${tarihler.length} hafta: ${etkilenen} paketli aktif öğrencinin ders zinciri ${tarihler.length} hafta kayacak, iptal haftasının hakediş geliri sonraki ders gününe geçecek.`;
}
/** @param {boolean} [onayli] */
export async function dersIptalKaydet(onayli) {
  const c = _IPTAL_CTX;
  if (!c) return;
  const tarihler = [...document.querySelectorAll('.iptal-tarih:checked')].map(x => x.dataset.tarih).sort();
  if (!tarihler.length) return;
  const sinifIds = [c.siId, ...[...document.querySelectorAll('.iptal-sinif:checked')].map(x => x.dataset.sinif)];
  if (
    onayli !== true &&
    sinifIds.some(id =>
      tarihler.some(ts =>
        iptalGectiMi(
          S.siniflar.find(x => x.id === id),
          ts
        )
      )
    )
  )
    return gecmiseEkleOnay(() => dersIptalKaydet(true));
  const dusulecek = new Set(
    [...document.querySelectorAll('.iptal-dus:checked')].map(x => x.dataset.sinif + '|' + x.dataset.kayit)
  );
  setSyncing(true);
  try {
    let dusenSayi = 0;
    const _dusLog = [];
    for (const id of sinifIds) {
      const fresh = await db.collection('siniflar').doc(id).get();
      if (!fresh.exists) continue;
      const v = fresh.data();
      const iptal = [...new Set([...(v.iptalTarihleri || []), ...tarihler])].sort();
      const iptalGiris = iptalGirisEkle(v, tarihler);
      const kayitlar = (v.kayitlar || []).map((/** @type {Kayit} */ k) => {
        if (!dusulecek.has(id + '|' + k.id)) return k;
        const dus = Math.min(k.manuelHak || 0, tarihler.length);
        if (dus <= 0) return k;
        dusenSayi++;
        _dusLog.push([k.ogrenciId, id, v.ad || null, dus, k.manuelHak || 0]);
        return {
          ...k,
          manuelHak: (k.manuelHak || 0) - dus,
          manuelGecmis: [
            ...(k.manuelGecmis || []),
            { tur: 'ders_iptali', adet: -dus, tarih: bugunTarih(), zaman: Date.now(), iptalTarihleri: tarihler.slice() }
          ]
        };
      });
      await db.collection('siniflar').doc(id).update({ iptalTarihleri: iptal, iptalGiris, kayitlar });
      sinifOlayEkle(id, 'ders_iptal', null, null, {
        ozet: tarihler.map(x => formatDate(x)).join(', ') + ' tarihli ders iptal edildi'
      });
      kayitYenile('siniflar', id, { iptalTarihleri: iptal, iptalGiris, kayitlar });
    }
    for (const d of _dusLog)
      await ogrenciOlayEkle(d[0], d[1], d[2], 'hak_degisti', null, null, {
        ozet: '-' + d[3] + ' ders hakkı (manuel)',
        manuel: { tur: 'cikar', adet: -d[3], once: d[4], sonra: d[4] - d[3] }
      });
    _poll('siniflar');
    renderAll();
    closeModal('m-ders-iptal');
    showToast(
      `${tarihler.length} hafta iptal edildi (${sinifIds.length} sınıf)${dusenSayi ? ', ' + dusenSayi + ' öğrencinin manuel hakkı düşüldü' : ''} ✓`,
      'success'
    );
  } catch (e) {
    alert('Hata: ' + e.message);
  }
  setSyncing(false);
}
/** @param {Sinif | undefined} si @param {string} ts */
export function iptalGectiMi(si, ts) {
  return ts < bugunTarih() || (ts === bugunTarih() && !!(si && si.saat) && saatGeldiMi(si.saat));
}
// Saati gelmiş iptal, girildiği gün kaldırılabilir; o gün bitince 'Geçti' yazar, kimse kaldıramaz
/** @param {Sinif | undefined} si @param {string} ts */
export function iptalKilitliMi(si, ts) {
  return iptalGectiMi(si, ts) && ((si && si.iptalGiris) || {})[ts] !== bugunTarih();
}
// {iptal edilen gün: girildiği gün}. Yalnız bugün girilenler tutulur; öncekiler zaten kilitlidir
/** @param {Sinif} si @param {Tarih[]} tarihler */
export function iptalGirisEkle(si, tarihler) {
  const b = bugunTarih(),
    var_ = si.iptalTarihleri || [],
    o = /** @type {Record<Tarih, Tarih>} */ ({});
  Object.entries(si.iptalGiris || {}).forEach(([k, v]) => {
    if (v === b && var_.includes(k)) o[k] = v;
  });
  tarihler.forEach((/** @type {Tarih} */ ts) => {
    if (!var_.includes(ts)) o[ts] = b;
  });
  return o;
}
/** @param {string} siId @param {string} tarih */
export function dersIptalKaldir(siId, tarih) {
  gecmisOnay(
    iptalKilitliMi(
      S.siniflar.find(x => x.id === siId),
      tarih
    ),
    'İptali Kaldır',
    formatDate(tarih) +
      ' tarihli ders iptali kaldırılacak; ders zinciri o haftayı tekrar sayar. Daha önce düşülen manuel haklar geri eklenmez.',
    async () => {
      /*iptal-kaldir*/
      setSyncing(true);
      try {
        const fresh = await db.collection('siniflar').doc(siId).get();
        const iptal = ((fresh.exists && fresh.data().iptalTarihleri) || []).filter(
          (/** @type {Tarih} */ x) => x !== tarih
        );
        await db.collection('siniflar').doc(siId).update({ iptalTarihleri: iptal });
        sinifOlayEkle(siId, 'ders_iptal', null, null, { ozet: formatDate(tarih) + ' ders iptali kaldırıldı' });
        kayitYenile('siniflar', siId, { iptalTarihleri: iptal });
        _poll('siniflar');
        renderAll();
        if (_IPTAL_CTX) dersIptalCiz();
      } catch (e) {
        alert('Hata: ' + e.message);
      }
      setSyncing(false);
    }
  );
}
