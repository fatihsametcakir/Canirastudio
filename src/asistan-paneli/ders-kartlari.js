/* Asistan paneli: bugünün ders kartlarının çizimi */
import { L3, LC } from '../dil/ceviri.js';
import { odemeSatirSigdir } from '../ortak/sigdirma.js';
import { AS, AS_ACIK, AS_HATA, AS_ILKG, AS_KAYDEDILIYOR, AS_ORIJ, AS_SEC, asIlkKart, k } from './durum.js';

/** @param {string} v */
export const asEsc = v =>
  String(v == null ? '' : v).replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
/** @param {string} id */
export const asKirli = id => {
  const a = AS_SEC[id],
    b = AS_ORIJ[id];
  if (!a || !b) return false;
  if (a.size !== b.size) return true;
  for (const x of a) if (!b.has(x)) return true;
  return false;
};
/** @param {string} s */
const asDk = s => {
  const m = /(\d{1,2})[:.](\d{2})/.exec(s || '');
  return m ? +m[1] * 60 + +m[2] : null;
};
function asSimdiDk() {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}
// Şimdi: dersin başlamasına 20 dk kala – başladıktan 90 dk sonrasına kadar; Sıradaki: henüz başlamamış ilk ders
function asZamanEtiket() {
  const now = asSimdiDk(),
    /** @type {any} */ m = {};
  let sirada = false;
  AS.siniflar
    .filter(s => s.durum === 'acik')
    .forEach(s => {
      const b = asDk(s.saat);
      if (b === null) return;
      if (now >= b - 20 && now <= b + 90) m[s.id] = 'simdi';
      else if (now < b - 20 && !sirada) {
        m[s.id] = 'sirada';
        sirada = true;
      }
    });
  return m;
}
export function asIlkAcik() {
  const acik = AS.siniflar.filter(s => s.durum === 'acik');
  if (acik.length === 1) return acik[0].id;
  const z = asZamanEtiket();
  const bekleyen = acik.filter(s => !s.alindi);
  const simdi = bekleyen.find(s => z[s.id] === 'simdi');
  if (simdi) return simdi.id;
  const sirada = bekleyen.find(s => z[s.id] === 'sirada');
  if (sirada) return sirada.id;
  return null;
}
/** @param {string} ts */
const asTarihYaz = ts => {
  try {
    return new Date(ts + 'T00:00:00').toLocaleDateString(LC(), { weekday: 'long', day: 'numeric', month: 'long' });
  } catch (e) {
    return ts || '';
  }
};
/** @param {string | number} ms */
const asSaatYaz = ms => {
  try {
    return new Date(ms).toLocaleTimeString(LC(), { hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    return '';
  }
};
export function asRender() {
  const el = document.getElementById('as-icerik');
  if (!el) return;
  document.getElementById('as-selam').textContent =
    L3('Merhaba', 'Hello', 'Здравствуйте') + (AS.ad ? ', ' + AS.ad : '') + '!';
  try {
    odemeSatirSigdir();
  } catch (e) {}
  document.getElementById('as-sifre-btn').style.display = AS_ILKG ? 'none' : ''; // ilk girişte kartın kendi düğmesi var
  document.getElementById('as-tarih').textContent = AS.tarih ? asTarihYaz(AS.tarih) : '';
  const cb = document.getElementById('as-cikis-btn');
  if (cb) {
    const x = L3('Çıkış', 'Log out', 'Выйти');
    cb.title = x;
    cb.setAttribute('aria-label', x);
  }
  if (AS_ILKG) {
    const h = asIlkKart();
    if (el.__ilk !== h || !el.querySelector('.as-bos')) {
      el.innerHTML = h;
      el.__ilk = h;
    }
    return;
  }
  if (AS_HATA && !AS.siniflar.length) {
    el.innerHTML = `<div class="as-bos"><div class="as-bos-ik">⚠️</div><b>${asEsc(AS_HATA)}</b><button class="btn btn-ghost" style="margin-top:12px;" onclick="asYukle()">${L3('Tekrar dene', 'Try again', 'Повторить')}</button></div>`;
    return;
  }
  if (!AS.tarih) {
    el.innerHTML = `<div class="as-bos">…</div>`;
    return;
  }
  const acik = AS.siniflar.filter(s => s.durum === 'acik');
  if (!AS.siniflar.length) {
    el.innerHTML = `<div class="as-bos"><div class="as-bos-ik">🌙</div><b>${L3('Bugün ders yok', 'No classes today', 'Сегодня занятий нет')}</b>${L3('Bugün için yoklama alınacak bir sınıf görünmüyor.', 'There is no class to take attendance for today.', 'На сегодня нет групп для отметки посещаемости.')}</div>`;
    return;
  }
  const alinan = acik.filter(s => s.alindi).length,
    z = asZamanEtiket();
  const ozet = acik.length
    ? `<div class="as-ozet"><div class="as-ozet-ust"><span>${L3('Bugünün yoklaması', 'Today’s attendance', 'Сегодняшняя посещаемость')}</span><span><b>${alinan}/${acik.length}</b> ${L3('ders', 'classes', 'занятий')}</span></div><div class="as-cubuk"><i style="width:${Math.round((alinan / acik.length) * 100)}%"></i></div></div>`
    : '';
  el.innerHTML =
    ozet +
    AS.siniflar.map(s => asKartHtml(s, z[s.id])).join('') +
    `<div class="as-not">${L3('Yalnızca bugünün yoklaması alınır; aynı gün içinde değiştirebilirsin. Geçmiş günler için yönetimle iletişime geç.', 'Only today’s attendance can be taken, and you can change it during the same day. For earlier days, contact the studio management.', 'Можно отмечать только сегодняшнюю посещаемость и менять её в течение дня. За прошлые дни обратитесь в администрацию студии.')}</div>`;
}
/** @param {string} [zaman] */
function asKartHtml(s, zaman) {
  if (s.durum !== 'acik') {
    const tx =
      s.durum === 'tatil'
        ? L3('Tatil', 'Holiday', 'Выходной')
        : s.durum === 'iptal'
          ? L3('İptal', 'Cancelled', 'Отменено')
          : L3('Öğrenci yok', 'No students', 'Нет учеников');
    return `<div class="as-kart k-pasif"><div class="as-bas"><span class="as-saat">${asEsc(s.saat || '—')}</span><div class="as-orta"><div class="as-ad">${asEsc(s.ad)}</div></div><span class="as-rozet">${tx}</span></div></div>`;
  }
  const acikMi = AS_ACIK === s.id,
    sec = AS_SEC[s.id] || new Set(),
    n = s.ogrenciler.length;
  const kirli = asKirli(s.id);
  const sayi = s.alindi ? `${(AS_ORIJ[s.id] || sec).size}/${n}` : null;
  const rozet = s.alindi
    ? `<span class="as-rozet">✓ ${sayi}</span>`
    : `<span class="as-rozet">${L3('Bekliyor', 'Pending', 'Ожидает')}</span>`;
  const etk =
    zaman === 'simdi'
      ? `<span class="as-simdi">${L3('Şimdi', 'Now', 'Сейчас')}</span>`
      : zaman === 'sirada'
        ? `<span class="as-simdi">${L3('Sıradaki', 'Up next', 'Следующее')}</span>`
        : '';
  const tel = s.telafi
    ? `<span class="as-telafi">${L3('Telafi Dersi', 'Make-up Lesson', 'Отработка')}${s.telafi.ek && s.telafi.saat ? ' ' + asEsc(s.telafi.saat) : ''}</span>`
    : '';
  const alt = [etk, asEsc((s.egitmenler || []).join(', '))].filter(Boolean).join(' · ');
  return `<div class="as-kart ${s.alindi ? 'k-tamam' : ''} ${acikMi ? 'acik' : ''}" id="as-k-${asEsc(s.id)}" data-sinif="${asEsc(s.id)}">
    <div class="as-bas" data-bas="${asEsc(s.id)}"><span class="as-saat">${asEsc(s.saat || '—')}</span><div class="as-orta"><div class="as-ad tek-satir-sigdir">${asEsc(s.ad)}</div>${tel ? `<div class="as-alt">${tel}</div>` : ''}${alt ? `<div class="as-alt">${alt}</div>` : ''}</div>${rozet}<span class="chev-btn" style="--kart-renk:var(--kc)">›</span></div>
    <div class="as-govde">${acikMi ? asGovdeHtml(s) : ''}</div></div>`;
}
function asGovdeHtml(s) {
  const sec = AS_SEC[s.id] || new Set(),
    n = s.ogrenciler.length,
    kirli = asKirli(s.id);
  const satirlar = s.ogrenciler
    .map((/** @type {Ogrenci} */ o) => {
      const on = sec.has(o.id),
        ad = asEsc((o.ad + ' ' + (o.soyad || '')).trim());
      return `<div class="as-og ${on ? 'on' : ''}" role="checkbox" aria-checked="${on}" tabindex="0" data-og="${asEsc(o.id)}"><span class="og-hap og-hap-${o.cinsiyet === 'e' ? 'e' : o.cinsiyet === 'k' ? 'k' : 'yok'}">${ad}</span><span class="as-tik">✓</span></div>`;
    })
    .join('');
  return `<div class="as-arac"><div class="as-say"><b data-say>${sec.size}</b> / ${n} ${L3('geldi', 'present', 'пришли')}</div>
      <button class="btn btn-ghost btn-sm" data-hepsi="${asEsc(s.id)}">${L3('Herkes geldi', 'Everyone', 'Все пришли')}</button>
      <button class="btn btn-ghost btn-sm" data-temizle="${asEsc(s.id)}">${L3('Temizle', 'Clear', 'Сбросить')}</button></div>
    ${satirlar}
    <div class="as-kirli" data-kirli style="${kirli ? '' : 'display:none;'}">${L3('Değişiklikler henüz kaydedilmedi', 'Changes not saved yet', 'Изменения ещё не сохранены')}</div>
    <button class="btn btn-accent as-kaydet" data-kaydet="${asEsc(s.id)}" ${asKaydetAcik(s) ? '' : 'disabled'}>✓ ${s.alindi ? L3('Yoklamayı Güncelle', 'Update Attendance', 'Обновить отметки') : L3('Yoklamayı Kaydet', 'Save Attendance', 'Сохранить отметки')}</button>
    ${s.alindi && s.kaydeden ? `<div class="as-kaydeden">📝 ${asEsc(s.kaydeden)}${s.zaman ? ' · ' + asEsc(asSaatYaz(s.zaman)) : ''}</div>` : ''}`;
}
export const asKaydetAcik = s => {
  const sec = AS_SEC[s.id] || new Set();
  return s.alindi ? asKirli(s.id) : sec.size > 0;
};
// Satıra dokununca yalnızca ilgili öğeler güncellenir (tüm liste yeniden çizilmez: titreme/kayma olmaz)
/** @param {string} id */
export function asKartGuncelle(id) {
  const s = AS.siniflar.find(x => x.id === id),
    kart = document.getElementById('as-k-' + id);
  if (!s || !kart) return;
  const sec = AS_SEC[id] || new Set();
  kart.querySelectorAll('[data-og]').forEach(r => {
    const on = sec.has(r.getAttribute('data-og'));
    r.classList.toggle('on', on);
    r.setAttribute('aria-checked', on);
  });
  const say = kart.querySelector('[data-say]');
  if (say) say.textContent = sec.size;
  const k = kart.querySelector('[data-kirli]');
  if (k) k.style.display = asKirli(id) ? '' : 'none';
  const b = kart.querySelector('[data-kaydet]');
  if (b) b.disabled = !asKaydetAcik(s) || AS_KAYDEDILIYOR;
}
