import { S } from '../cekirdek/durum.js';
import { LC } from '../dil/ceviri.js';
import { openModal } from '../ortak/pencere.js';
import { otTarihStr } from '../cekirdek/tarih.js';
import { telafiAd, yokAnaId } from '../takvim/ders-oturumlari.js';

// ── Yoklama Geçmişi — haftalık görünüm ─────────────────
/** @param {string} sinifId */
export function yoklamaGecmis(sinifId) {
  const si = S.siniflar.find(s => s.id === sinifId);
  if (!si) return;

  const aktifOgList = /** @type {Ogrenci[]} */ (
    (si.kayitlar || [])
      .map(k => S.ogrenciler.find(o => o.id === k.ogrenciId))
      .filter(o => o && (o.durum || 'aktif') === 'aktif')
  ).sort((a, b) => (a.ad + (a.soyad || '')).localeCompare(b.ad + (b.soyad || ''), 'tr'));

  const kayitlar = S.yoklamalar.filter(y => yokAnaId(y.sinifId) === sinifId);

  // Derslere göre grupla (aynı günkü telafi ayrı: 'tarih~saat')
  const gunMap = {};
  kayitlar.forEach(y => {
    const g = y.tarih + y.sinifId.slice(sinifId.length);
    if (!gunMap[g]) gunMap[g] = new Set();
    gunMap[g].add(y.ogrenciId);
  });

  const tumTarihler = Object.keys(gunMap).sort((a, b) => b.localeCompare(a));

  if (!tumTarihler.length) {
    document.getElementById('m-kayit-islem-title').textContent = si.ad + ' — Yoklama Geçmişi';
    document.getElementById('m-kayit-islem-content').innerHTML =
      '<div class="empty" style="padding:24px 0;"><div class="empty-text">Henüz yoklama kaydı yok</div></div>';
    openModal('m-kayit-islem');
    return;
  }

  // Haftaları hesapla (Pazartesi başlangıç)
  /** @param {Tarih} tarihStr */
  function haftaBaslangici(tarihStr) {
    const d = new Date(tarihStr + 'T00:00:00');
    const gun = d.getDay(); // 0=Pazar
    const fark = gun === 0 ? -6 : 1 - gun;
    const pb = new Date(d);
    pb.setDate(d.getDate() + fark);
    return otTarihStr(pb);
  }

  const haftaMap = {};
  tumTarihler.forEach(t => {
    const pb = haftaBaslangici(yokAnaId(t));
    if (!haftaMap[pb]) haftaMap[pb] = [];
    haftaMap[pb].push(t);
  });

  // Her öğrenci için toplam istatistik
  const ogIstat = {};
  aktifOgList.forEach(og => {
    ogIstat[og.id] = { geldi: 0, toplam: tumTarihler.length };
    tumTarihler.forEach(t => {
      if (gunMap[t] && gunMap[t].has(og.id)) ogIstat[og.id].geldi++;
    });
  });

  let html = '';

  // Özet: öğrenci başına katılım
  html += `<div style="margin-bottom:14px;">
    <div class="sec-title" style="margin-bottom:8px;">Katılım Özeti</div>
    <div class="card" style="padding:10px 14px;">
      ${aktifOgList
        .map(og => {
          const ist = ogIstat[og.id];
          const pct = ist.toplam ? Math.round((ist.geldi / ist.toplam) * 100) : 0;
          const renk = pct >= 80 ? 'var(--green)' : pct >= 50 ? 'var(--amber)' : 'var(--accent)';
          return `<div style="display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid var(--border);">
          <div style="flex:1;min-width:0;">
            <div style="font-size:13px;font-weight:500;">${og.ad} ${og.soyad || ''}</div>
            <div style="height:4px;border-radius:2px;background:var(--surface2);margin-top:4px;overflow:hidden;">
              <div style="height:100%;border-radius:2px;background:${renk};width:${pct}%;transition:width .3s;"></div>
            </div>
          </div>
          <div style="font-size:12px;font-weight:600;color:${renk};flex-shrink:0;">${ist.geldi}/${ist.toplam}</div>
        </div>`;
        })
        .join('')}
    </div>
  </div>`;

  // Haftalık detay
  html += `<div class="sec-title" style="margin-bottom:8px;">Haftalık Detay</div>`;

  Object.entries(haftaMap)
    .sort((a, b) => b[0].localeCompare(a[0]))
    .forEach(([haftaBasl, gunler]) => {
      const haftaBitis = new Date(haftaBasl + 'T00:00:00');
      haftaBitis.setDate(haftaBitis.getDate() + 6);
      const haftaLabel =
        new Date(haftaBasl + 'T00:00:00').toLocaleDateString(LC(), { day: 'numeric', month: 'long' }) +
        ' – ' +
        haftaBitis.toLocaleDateString(LC(), { day: 'numeric', month: 'long' });

      html += `<div class="card" style="padding:12px 14px;margin-bottom:8px;">
      <div style="font-size:13px;font-weight:600;color:var(--text2);margin-bottom:10px;">📅 ${haftaLabel}</div>`;

      gunler
        .sort((/** @type {string} */ a, /** @type {string} */ b) => b.localeCompare(a))
        .forEach((/** @type {string} */ tarih) => {
          const tarihFmt =
            new Date(yokAnaId(tarih) + 'T00:00:00').toLocaleDateString(LC(), {
              weekday: 'long',
              day: 'numeric',
              month: 'long'
            }) + (tarih.includes('~') ? ' · ' + telafiAd() : '');
          const gelenler = aktifOgList.filter(o => gunMap[tarih] && gunMap[tarih].has(o.id));
          const gelmeyenler = aktifOgList.filter(o => !gunMap[tarih] || !gunMap[tarih].has(o.id));

          html += `<div style="margin-bottom:10px;padding-bottom:10px;border-bottom:1px solid var(--border);">
        <div style="font-size:12px;color:var(--text3);margin-bottom:6px;display:flex;align-items:center;justify-content:space-between;">
          <span>${tarihFmt}</span>
          <span style="color:${gelenler.length === aktifOgList.length ? 'var(--green)' : 'var(--text3)'};">${gelenler.length}/${aktifOgList.length}</span>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:4px;">
          ${gelenler.map(o => `<span class="badge badge-green" style="font-size:10px;">✓ ${o.ad}</span>`).join('')}
          ${gelmeyenler.map(o => `<span class="badge badge-gray" style="font-size:10px;opacity:.6;">✗ ${o.ad}</span>`).join('')}
        </div>
      </div>`;
        });

      html += '</div>';
    });

  document.getElementById('m-kayit-islem-title').textContent = si.ad + ' — Yoklama Geçmişi';
  document.getElementById('m-kayit-islem-content').innerHTML = html;
  openModal('m-kayit-islem');
}
