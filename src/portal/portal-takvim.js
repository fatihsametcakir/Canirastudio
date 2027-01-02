import { S } from '../cekirdek/durum.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { bugunTarih, otTarihStr } from '../cekirdek/tarih.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { sinifGunTarihte } from '../hesap/sinif-gunleri.js';
import { RENK_BAR } from '../ortak/renkler.js';
import { gunOturumlari } from '../takvim/ders-oturumlari.js';

// ── PORTAL TAKVİM ─────────────────────────────────────
/** @param {Ogrenci} og @param {HTMLElement} el */
export function renderPortalTakvim(el, og) {
  const siniflar = S.siniflar.filter(
    si => (si.kayitlar || []).some(k => k.ogrenciId === og.id) && (si.durum || 'aktif') !== 'pasif'
  );

  if (!siniflar.length) {
    el.innerHTML =
      '<div class="empty" style="padding:32px 0;"><div class="empty-text">' + t('kayitli_sinif_yok') + '</div></div>';
    return;
  }

  // Önümüzdeki 4 hafta
  const bugun = simdikiZaman();
  const gun = bugun.getDay();
  const pztFark = gun === 0 ? -6 : 1 - gun;
  const pzt = new Date(bugun);
  pzt.setDate(bugun.getDate() + pztFark);

  const haftalar = [];
  for (let h = 0; h < 4; h++) {
    const gunler = [];
    for (let g = 0; g < 7; g++) {
      const d = new Date(pzt);
      d.setDate(pzt.getDate() + h * 7 + g);
      const tarih = otTarihStr(d);
      const tatil = (S.tatiller || []).some(x => x.tarih === tarih),
        gunDers = [];
      siniflar.forEach(si => {
        if (sinifGunTarihte(si, tarih) === d.getDay())
          gunDers.push({
            si,
            saat: si.saat,
            yok: tatil ? 'tatil' : (si.iptalTarihleri || []).includes(tarih) ? 'iptal' : ''
          });
        if ((si.telafiler || []).some(x => x.tarih === tarih))
          gunOturumlari(si, tarih)
            .filter(o => o.telafi)
            .forEach(o => gunDers.push({ si, saat: o.saat, telafi: true, yokId: o.id }));
      });
      gunDers.sort((a, c) => String(a.saat).localeCompare(String(c.saat)));
      if (gunDers.length) gunler.push({ tarih, d, dersler: gunDers });
    }
    if (gunler.length) haftalar.push(gunler);
  }

  let html = '';
  haftalar.forEach((gunler, hi) => {
    const basTarih = new Date(gunler[0].tarih + 'T00:00:00');
    const bitTarih = new Date(gunler[gunler.length - 1].tarih + 'T00:00:00');
    const haftaLabel =
      hi === 0
        ? t('bu_hafta')
        : basTarih.toLocaleDateString(LC(), { day: 'numeric', month: 'long' }) +
          ' – ' +
          bitTarih.toLocaleDateString(LC(), { day: 'numeric', month: 'long' });

    html += `<div class="portal-card" style="margin-bottom:10px;">
      <div style="font-size:11px;font-weight:600;color:var(--text3);text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px;">${haftaLabel}</div>`;

    gunler.forEach(({ tarih, d, dersler }) => {
      const tarihFmt = d.toLocaleDateString(LC(), { weekday: 'long', day: 'numeric', month: 'long' });
      const gecmis = tarih < bugunTarih();
      const isBugun = tarih === bugunTarih();

      dersler.forEach(({ si, saat, yok, telafi, yokId }) => {
        const origIdx = S.siniflar.indexOf(si);
        const renk = RENK_BAR[origIdx % RENK_BAR.length];
        const geldiMi = S.yoklamalar.some(
          y => y.sinifId === (yokId || si.id) && y.ogrenciId === og.id && y.tarih === tarih
        );

        html += `<div class="portal-ders-item"${yok ? ' style="opacity:.6"' : ''}>
          <div style="width:4px;height:40px;border-radius:2px;background:${renk};box-shadow:0 0 6px ${renk};flex-shrink:0;"></div>
          <div style="flex:1;min-width:0;">
            <div style="font-size:13px;font-weight:600;">${si.ad}</div>
            <div style="font-size:11px;color:var(--text3);">${tarihFmt} · ${saat}</div>
          </div>
          ${yok ? `<span class="badge badge-amber" style="font-size:10px;">${yok === 'tatil' ? L3('Tatil', 'Holiday', 'Выходной') : L3('Ders İptali', 'Cancelled', 'Отмена')}</span>` : telafi && !geldiMi ? `<span class="badge badge-green" style="font-size:10px;">${L3('Telafi Dersi', 'Make-up', 'Отработка')}</span>` : gecmis || isBugun ? `<span class="badge ${geldiMi ? 'badge-green' : 'badge-gray'}" style="font-size:10px;">${geldiMi ? '✓ ' + t('katildim') : '—'}</span>` : `<span class="badge badge-cyan" style="font-size:10px;">${t('gelecek')}</span>`}
        </div>`;
      });
    });

    html += '</div>';
  });

  el.innerHTML = html;
}
