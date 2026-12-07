"""TEST: Eğitmen paneli Gelir sekmesinde dönem ödeme durumu (yöneticiyle aynı kural).
Sunucu (functions/eg-odeme.js) her dönem satırına durum ('odendi' | 'bekliyor'), ödendikten sonra tutar değiştiyse
odenen ve fark gönderir. Burada gösterilir: ✓ Ödendi / Ödeme bekliyor / ödeme günü; fark bir sonraki dönem ödemesine
eklenir ya da düşülür notu. Baş eğitmende gösterilmez."""
TR = "eg_odendi:'Ödendi', eg_odeme_bekliyor:'Ödeme bekliyor', eg_odeme_gunu:'Ödeme günü', eg_fark_baslik:'Ödendikten sonra tutar değişti', eg_odenen:'ödenen', eg_simdi:'şimdi', eg_fark_eksik:'Eksik ödenen {n}, bir sonraki dönem ödemesine eklenir.', eg_fark_fazla:'Fazla ödenen {n}, bir sonraki dönem ödemesinden düşülür.', "
EN = "eg_odendi:'Paid', eg_odeme_bekliyor:'Payment pending', eg_odeme_gunu:'Payment day', eg_fark_baslik:'Amount changed after payment', eg_odenen:'paid', eg_simdi:'now', eg_fark_eksik:'Underpaid {n}, added to the next period payment.', eg_fark_fazla:'Overpaid {n}, deducted from the next period payment.', "
RU = "eg_odendi:'Выплачено', eg_odeme_bekliyor:'Ожидает выплаты', eg_odeme_gunu:'День выплаты', eg_fark_baslik:'Сумма изменилась после выплаты', eg_odenen:'выплачено', eg_simdi:'сейчас', eg_fark_eksik:'Недоплачено {n}, будет добавлено к следующей выплате.', eg_fark_fazla:'Переплачено {n}, будет вычтено из следующей выплаты.', "
JS = r"""
// Eğitmen Gelir: dönem ödeme durumu (sunucu functions/eg-odeme.js ile aynı alanlar)
function egDonemDurumHtml(d){
  if(!d||(EG.egitmen&&EG.egitmen.basEgitmen)||!(d.pay>0))return '';
  const para=n=>Math.abs(n||0).toLocaleString(LC())+' ₺';
  let gun='';try{const x=new Date(d.bitis+'T00:00:00');x.setDate(x.getDate()+1);gun=x.toLocaleDateString(LC(),{day:'numeric',month:'long'});}catch(e){}
  let h='';
  if(d.durum==='odendi')h=`<span class="eg-dd eg-dd-ok">✓ ${t('eg_odendi')}</span>`;
  else if(d.durum==='bekliyor')h=`<span class="eg-dd eg-dd-bek">${t('eg_odeme_bekliyor')}</span><span class="eg-dd-gun">${t('eg_odeme_gunu')}: ${gun}</span>`;
  else if(gun)h=`<span class="eg-dd-gun">${t('eg_odeme_gunu')}: ${gun}</span>`;
  let f='';
  if(d.durum==='odendi'&&typeof d.fark==='number'&&Math.abs(d.fark)>=1){
    f=`<div class="eg-dd-fark">⚠ ${t('eg_fark_baslik')}: ${t('eg_odenen')} ${para(d.odenen)} → ${t('eg_simdi')} ${para(d.pay)}. ${t(d.fark>0?'eg_fark_eksik':'eg_fark_fazla').replace('{n}',para(d.fark))}</div>`;
  }
  return `<div class="eg-dd-satir">${h}</div>${f}`;
}
"""
CSS = r"""
/* ===== TEST: eğitmen Gelir dönem ödeme durumu ===== */
.eg-dd-satir{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin-top:8px}
.eg-dd{display:inline-flex;align-items:center;min-height:22px;padding:0 9px;border-radius:11px;font-size:11px;font-weight:700;letter-spacing:.02em}
.eg-dd-ok{background:color-mix(in srgb,var(--green) 16%,transparent);color:var(--green);border:1px solid color-mix(in srgb,var(--green) 40%,transparent)}
.eg-dd-bek{background:color-mix(in srgb,var(--amber) 16%,transparent);color:var(--amber);border:1px solid color-mix(in srgb,var(--amber) 40%,transparent)}
:root[data-acik="1"] .eg-dd-ok{color:#15803d}:root[data-acik="1"] .eg-dd-bek{color:#92600a}
.eg-dd-gun{font-size:11px;color:var(--text3)}
.eg-dd-fark{margin-top:6px;font-size:11px;line-height:1.45;color:var(--amber)}
:root[data-acik="1"] .eg-dd-fark{color:#92600a}
"""
def uygula(s):
    def r(a, b, n=1):
        assert s.count(a) == n, (s.count(a), a[:90])
        return s.replace(a, b)
    s = r("eg_tab:'Eğitmen', ", "eg_tab:'Eğitmen', " + TR)
    s = r("eg_tab:'Instructor', ", "eg_tab:'Instructor', " + EN)
    s = r("eg_tab:'Преподаватель', ", "eg_tab:'Преподаватель', " + RU)
    s = r("""<div style="font-weight:700;color:${d.pay>0?'var(--green)':'var(--text3)'};">${para(d.pay)}</div></div></div>""",
          """<div style="font-weight:700;color:${d.pay>0?'var(--green)':'var(--text3)'};">${para(d.pay)}</div></div>${egDonemDurumHtml(d)}</div>""")
    s = r("function egOzelGelirHtml(){", JS + "function egOzelGelirHtml(){")
    s = r('</style>\n<script>\n/* iPhone çentik', CSS + '</style>\n<script>\n/* iPhone çentik')
    return s
