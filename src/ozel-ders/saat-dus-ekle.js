import { CUR_OZEL_PAKET, S, ata_CUR_OZEL_PAKET } from '../cekirdek/durum.js';
import { alanYaz } from '../cekirdek/havuz.js';
import { bugunTarih, formatDate } from '../cekirdek/tarih.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { LC, t } from '../dil/ceviri.js';
import { ozelDusumPlani, ozelPaketAktifMi } from '../hesap/ozel-ders.js';
import { closeModal, openModal } from '../ortak/pencere.js';
import { ozelPaketBittiEngel } from './paket-formu.js';
import { ozelPaketDuzenIzi, ozelPaketFarklar } from './paket-duzenleme-izi.js';
import { ozelSaatIz } from './saat-hareketleri.js';
import { fmtSaat } from '../ortak/metin.js';
import { setSyncing } from '../cekirdek/cizim.js';
import { cakismadanYaz, dusumHazirla, ozelPaketleriOku, paketleriIsle } from './dusum-kaydi.js';
import { ooYeniId } from './paket-odemesi.js';

let CUR_PAKET_EGITMENLER = [];
/** @param {string | null} paketId */
export function openOzelSaatModal(paketId) {
  ata_CUR_OZEL_PAKET(paketId);
  const p = S.ozelPaketler.find(x => x.id === paketId);
  if (!p || ozelPaketBittiEngel(p)) return;
  const og = S.ogrenciler.find(o => o.id === p.ogrenciId);
  document.getElementById('m-ozel-saat-title').textContent = og ? og.ad + ' ' + (og.soyad || '') : 'Ders Güncelle';
  const kalan = p.toplamSaat - p.yapilanSaat;
  const pct = Math.min(100, Math.round((p.yapilanSaat / p.toplamSaat) * 100));
  const bitti = kalan <= 0;
  OS_VAL = bitti ? 1 : -1;
  CUR_PAKET_EGITMENLER = (p.egitmenIds || []).map(id => S.egitmenler.find(e => e.id === id)).filter(Boolean);
  document.getElementById('m-ozel-saat-content').innerHTML = `
  <div class="grad-card gc-cyan" style="margin-bottom:14px;">
    <div style="font-size:13px;color:var(--text2);">${formatDate(p.tarih)} · ${(p.tutar || 0).toLocaleString(LC())} ₺</div>
    <div style="font-size:22px;font-family:Inter,sans-serif;font-weight:600;margin:5px 0;"><span style="color:var(--cyan)">${fmtSaat(kalan)}</span><span style="font-size:13px;color:var(--text2);"> saat kaldı</span></div>
    <div style="font-size:12px;color:var(--text3);">${fmtSaat(p.yapilanSaat)}/${fmtSaat(p.toplamSaat)} saat yapıldı · %${pct}</div>
    <div class="saat-bar" style="margin-top:8px;"><div class="saat-bar-fill${kalan === 0 ? ' bitti-renk' : kalan <= 1 ? ' az' : ''}" style="width:${pct}%"></div></div>
  </div>
  ${bitti ? `<div style="font-size:12px;color:var(--accent);background:var(--accentbg);border:1px solid #ff6b6b30;border-radius:var(--radius-sm);padding:8px 10px;margin-bottom:12px;">${t('paket_bitti_uyari')}</div>` : ''}
  <div style="display:flex;align-items:center;gap:10px;justify-content:center;margin-bottom:12px;">
    <button class="btn btn-danger" style="width:52px;height:52px;padding:0;font-size:24px;font-weight:700;border-radius:14px;${bitti ? 'opacity:.35;pointer-events:none;' : ''}" onclick="osStep(-1)" ${bitti ? 'disabled' : ''}>－</button>
    <input id="os-miktar" type="text" inputmode="numeric" value="${bitti ? '1' : '－1'}" style="width:96px;height:52px;padding:0;text-align:center;font-size:22px;font-weight:600;font-family:Inter,sans-serif;color:var(--text);background:var(--surface2);border:1px solid var(--border2);border-radius:14px;outline:none;box-shadow:inset 0 0 0 1px #ffffff08;" onchange="osInputEdited()"/>
    <button class="btn btn-green" style="width:52px;height:52px;padding:0;font-size:24px;font-weight:700;border-radius:14px;" onclick="osStep(1)">＋</button>
  </div>
  <div id="os-tarih-wrap" class="field" style="${bitti ? 'opacity:.4;' : ''}">
    <label>Dersin Yapıldığı Tarih</label>
    <input id="os-tarih" type="date" value="${bugunTarih()}" ${bitti ? 'disabled' : ''}/>
  </div>
  <div id="os-egitmen-wrap" class="field" style="display:${!bitti && CUR_PAKET_EGITMENLER.length >= 2 ? 'block' : 'none'};">
    <label>Dersi Veren Eğitmen</label>
    <select id="os-egitmen">${CUR_PAKET_EGITMENLER.map(e => `<option value="${e.id}">${e.ad}</option>`).join('')}</select>
  </div>
  <button id="os-action-btn" class="btn ${bitti ? 'btn-green' : 'btn-danger'}" style="width:100%;margin-bottom:14px;" onclick="osUygula()">${bitti ? '＋ ' + t('ekle') : '－ ' + t('dus')}</button>`;
  openModal('m-ozel-saat');
}
export let OS_VAL = -1; // işaretli değer: negatifse Düş, pozitifse Ekle. Asla 0 olmaz.
function osFormatDisplay() {
  const inp = document.getElementById('os-miktar');
  if (!inp) return;
  inp.value = (OS_VAL < 0 ? '－' : '') + fmtSaat(Math.abs(OS_VAL));
}
/** @param {number} dir */
export function osStep(dir) {
  // dir: -1 ("－" tuşu, değeri azaltır) | +1 ("＋" tuşu, değeri artırır)
  let v = Math.round((OS_VAL + dir * 0.5) * 10) / 10;
  if (v === 0) v = dir > 0 ? 0.5 : -0.5; // 0'ı atla
  OS_VAL = v;
  osFormatDisplay();
  osRefreshUI();
}
export function osInputEdited() {
  const inp = document.getElementById('os-miktar');
  let raw = (inp.value || '').replace(/[^0-9,.\-]/g, '').replace(',', '.');
  let num = parseFloat(raw);
  if (isNaN(num) || num === 0) num = -1;
  const isaret = num < 0 ? -1 : 1;
  OS_VAL = isaret * Math.max(0.5, Math.round(Math.abs(num) * 10) / 10);
  osFormatDisplay();
  osRefreshUI();
}
function osRefreshUI() {
  const btn = document.getElementById('os-action-btn');
  const tarihWrap = document.getElementById('os-tarih-wrap');
  const tarihInput = document.getElementById('os-tarih');
  const egitmenWrap = document.getElementById('os-egitmen-wrap');
  if (!btn) return;
  if (OS_VAL < 0) {
    btn.textContent = '－ Düş';
    btn.className = 'btn btn-danger';
    btn.style.width = '100%';
    btn.style.marginBottom = '14px';
    if (tarihWrap) tarihWrap.style.opacity = '';
    if (tarihInput) tarihInput.disabled = false;
    if (egitmenWrap) egitmenWrap.style.display = CUR_PAKET_EGITMENLER.length >= 2 ? 'block' : 'none';
  } else {
    btn.textContent = '＋ Ekle';
    btn.className = 'btn btn-green';
    btn.style.width = '100%';
    btn.style.marginBottom = '14px';
    if (tarihWrap) tarihWrap.style.opacity = '.4';
    if (tarihInput) tarihInput.disabled = true;
    if (egitmenWrap) egitmenWrap.style.display = 'none';
  }
}
export async function osUygula() {
  const p = S.ozelPaketler.find(x => x.id === CUR_OZEL_PAKET);
  if (!p || ozelPaketBittiEngel(p)) return;
  const miktar = Math.abs(OS_VAL) || 0;
  if (miktar <= 0) return;
  const btn = document.getElementById('os-action-btn');
  if (btn) btn.disabled = true;
  if (OS_VAL < 0) {
    const kalanSimdi = Math.round((p.toplamSaat - p.yapilanSaat) * 10) / 10;
    if (kalanSimdi <= 0) {
      alert(t('paket_bitti_uyari'));
      if (btn) btn.disabled = false;
      return;
    }
    const tarih = document.getElementById('os-tarih').value;
    if (!tarih) {
      alert('Dersin yapıldığı tarihi girin.');
      if (btn) btn.disabled = false;
      return;
    }
    let egitmenId = null;
    if (CUR_PAKET_EGITMENLER.length >= 2) {
      egitmenId = document.getElementById('os-egitmen').value;
      if (!egitmenId) {
        alert('Dersi veren eğitmeni seçin.');
        if (btn) btn.disabled = false;
        return;
      }
    } else if (CUR_PAKET_EGITMENLER.length === 1) {
      egitmenId = CUR_PAKET_EGITMENLER[0].id;
    }
    // Ders seçili paketin kalan saatinden uzunsa kalan kısım öğrencinin diğer paketinden düşülür
    // Ders kaydı ile paket saati birlikte yazılır; ders numarası sabit: cevap kaybolup yeniden denenirse ikinci kez düşmez
    const dersNo = 'os' + ooYeniId() + Date.now().toString(36);
    let plan = /** @type {DusumPlani} */ ({ dusumler: [], fazla: 0 });
    setSyncing(true);
    try {
      const is = await cakismadanYaz(async () => {
        if ((await db.collection('ozelSeanslar').doc(dersNo).get()).exists) return null;
        const h = dusumHazirla(await ozelPaketleriOku(p.ogrenciId), p.ogrenciId, miktar, p.id, tarih);
        plan = h.plan;
        return {
          ops: [
            {
              col: 'ozelSeanslar',
              id: dersNo,
              add: {
                ogrenciId: p.ogrenciId,
                paketId: p.id,
                egitmenId: egitmenId || null,
                tarih,
                saat: null,
                sure: miktar,
                olusturma: Date.now(),
                kaynak: 'paket',
                dusuldu: true,
                dusumler: plan.dusumler,
                ...(plan.fazla > 0 ? { fazla: plan.fazla } : {})
              }
            },
            ...h.ops
          ]
        };
      });
      if (is) paketleriIsle(is.ops);
    } catch (e) {
      setSyncing(false);
      if (btn) btn.disabled = false;
      alert('Hata: ' + e.message);
      return;
    }
    _poll('ozelPaketler');
    _poll('ozelSeanslar');
    setSyncing(false);
    if (plan.fazla > 0)
      alert(
        'Dikkat: ' +
          fmtSaat(plan.fazla) +
          ' saat için öğrencinin hiçbir paketinde kalan saat yok, bu kısım hiçbir paketten düşülmedi.'
      );
  } else {
    const yeniToplam = Math.round(((Number(p.toplamSaat) || 0) + miktar) * 10) / 10;
    setSyncing(true);
    alanYaz(p, { saatGecmis: ozelSaatIz(p, 'toplam', miktar) });
    await db
      .collection('ozelPaketler')
      .doc(CUR_OZEL_PAKET)
      .update({ toplamSaat: yeniToplam, aktif: true, saatGecmis: p.saatGecmis });
    await ozelPaketDuzenIzi(p, ozelPaketFarklar({ toplamSaat: yeniToplam - miktar }, { toplamSaat: yeniToplam }));
    _poll('ozelPaketler');
    setSyncing(false);
  }
  setTimeout(() => {
    const x = S.ozelPaketler.find(z => z.id === CUR_OZEL_PAKET);
    if (x && !ozelPaketAktifMi(x)) closeModal('m-ozel-saat');
    else openOzelSaatModal(CUR_OZEL_PAKET);
  }, 300);
}
