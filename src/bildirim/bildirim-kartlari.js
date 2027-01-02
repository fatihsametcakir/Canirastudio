import { kisiAdi } from '../yonetim/kisi-adi.js';
import {
  BLD_LIM,
  bildirimBenden,
  bildirimDahaEskiVarMi,
  bildirimGoruldu,
  bildirimOdemeMi,
  bildirimOlaylari
} from './bildirim-olaylari.js';
import {
  bildirimDuzenHaritasi,
  duzenleAdi,
  duzenleDetay,
  duzenleNedeni,
  duzenleSatir,
  duzenleTutari,
  duzenlemeMi
} from './bildirim-duzenleme.js';
import { bildirimIptalHaritasi, iptalAdi, iptalTurAdi, iptalTutari } from './bildirim-iptal.js';
import { S } from '../cekirdek/durum.js';
import { bugunTarih, formatDate } from '../cekirdek/tarih.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { donmaCozAd } from '../ogrenci/dondurma-metni.js';
import { waHtmlEsc } from '../ortak/metin.js';

/** @param {string} tab */
export function bildirimHareketHtml(tab) {
  const _tm = tab === 'tumu',
    g0 = _tm ? 0 : bildirimGoruldu(tab),
    liste = _tm
      ? bildirimOlaylari('odeme', true)
          .concat(bildirimOlaylari('ogrenci', true))
          .sort((a, b) => (b.olusturma || 0) - (a.olusturma || 0))
          .slice(0, BLD_LIM)
      : bildirimOlaylari(tab);
  if (!liste.length)
    return '<div class="empty" style="padding:24px 0;"><div class="empty-text">' + t('bld_yok') + '</div></div>';
  const bilgi = {
    odeme_eklendi: [
      '👥',
      L3('Grup dersi ödemesi eklendi', 'Group lesson payment added', 'Платёж за групповое занятие добавлен'),
      'var(--green)'
    ],
    ozel_odeme_eklendi: ['🎓', t('olay_ozel_odeme_eklendi'), 'var(--cyan)'],
    ogrenci_eklendi: ['🥳', t('olay_ogrenci_eklendi'), 'var(--green)'],
    pasif: ['⏸', t('olay_genel_pasif'), 'var(--accent)'],
    dondur: ['🥶', t('olay_dondur'), 'var(--amber)'],
    aktif: ['✅', t('olay_genel_aktif'), 'var(--green)']
  };
  const _ipt = bildirimIptalHaritasi(),
    _dzm = bildirimDuzenHaritasi();
  return (
    liste
      .map(g => {
        const og = S.ogrenciler.find(o => o.id === g.ogrenciId),
          ad = og ? (og.ad + ' ' + (og.soyad || '')).trim() : '—',
          _ip = g.iptal && bildirimOdemeMi(g),
          _dz = !_ip && duzenlemeMi(g),
          _edildi = !_ip && _ipt.has(g.id),
          _dzn = !_ip && !_dz && !_edildi && g.odemeId && bildirimOdemeMi(g) ? _dzm.get(g.odemeId) : null;
        const b = _ip
            ? ['✕', iptalAdi(g), 'var(--accent)']
            : _dz
              ? ['✎', duzenleAdi(g), 'var(--amber)']
              : _edildi
                ? [bilgi[g.olay][0], bilgi[g.olay][1], 'var(--text3)']
                : g.olay === 'coz'
                  ? ['▶', donmaCozAd(g), 'var(--green)']
                  : bilgi[g.olay] || ['•', g.olay, 'var(--text3)'],
          yeni =
            !bildirimBenden(g) &&
            (g.olusturma || 0) > (_tm ? bildirimGoruldu(bildirimOdemeMi(g) ? 'odeme' : 'ogrenci') : g0);
        const kim = bildirimBenden(g) ? L3('Siz', 'You', 'Вы') : g.kullanici ? kisiAdi(g.kullanici) : '';
        const zaman = g.olusturma
          ? new Date(g.olusturma).toLocaleString(LC(), {
              day: 'numeric',
              month: 'long',
              hour: '2-digit',
              minute: '2-digit'
            })
          : '';
        const tik = (bildirimOdemeMi(g) ? 'bildirimOdemeAc' : 'bildirimOgrenciAc') + "('" + g.id + "')";
        const _od = bildirimOdemeMi(g),
          _v = _ip ? g.iptal.veri || {} : null,
          _ch = (
            _ip
              ? [_v.tarih ? formatDate(_v.tarih) : '', _v.yontem]
              : _od && !_dz && g.ozet
                ? String(g.ozet).split(' · ')
                : []
          ).filter(Boolean);
        const _ti = _ch.findIndex(c => c.indexOf('₺') >= 0),
          _tutar = _ip ? iptalTutari(g) : _dz ? duzenleTutari(g) : _ti >= 0 ? _ch.splice(_ti, 1)[0] : '';
        const _tip =
          g.olay === 'ozel_odeme_eklendi' ? L3('Özel Ders', 'Private', 'Частный') : L3('Grup Dersi', 'Group', 'Группа');
        /** @param {string} m @param {SayiYaziOlabilir} [c] */
        const _hp = (m, c) => '<span class="bld-hp' + (c ? ' bld-hp-r' : '') + '">' + m + '</span>';
        let _h = _ip || _dz ? _hp(b[1], 1) + _hp(iptalTurAdi(g)) : _od ? _hp(_tip, 1) : _hp(b[1], 1);
        if (_edildi) _h += '<span class="bld-hp bld-hp-i">' + L3('İptal Edildi', 'Cancelled', 'Отменён') + '</span>';
        if (_dzn) _h += '<span class="bld-hp bld-hp-a">' + L3('Düzenlendi', 'Edited', 'Изменено') + '</span>';
        if (_od && g.sinifAdi) _h += _hp(waHtmlEsc(g.sinifAdi));
        _ch.forEach(c => {
          _h += _hp(waHtmlEsc(c));
        });
        let _hedEt = '';
        if (g.olay === 'odeme_eklendi') {
          // hediye ödeme: paket mi (dönem) tek ders mi belirt
          const _o = g.odemeId ? (S.odemeler || []).find(x => x.id === g.odemeId) : null;
          const _hd = _o ? !!_o.hediye : _tutar && parseFloat(String(_tutar).replace(/[^0-9]/g, '')) === 0;
          if (_hd) {
            const _ders = _o && _o.odTip === 'tekders' ? parseInt(_o.dersSayisiOzel, 10) || 1 : 0;
            _hedEt =
              '🎁 ' +
              (_o && _o.hastalik
                ? L3('1 Ders', '1 Lesson', '1 урок')
                : _ders
                  ? L3(
                      'Hediye ' + _ders + ' Ders',
                      'Gift: ' + _ders + (_ders > 1 ? ' Lessons' : ' Lesson'),
                      'Подарок: ' + _ders + ' ' + (_ders > 1 ? 'урока' : 'урок')
                    )
                  : L3('Hediye Paket', 'Gift Package', 'Подарочный пакет'));
          }
        }
        if (g.odemeTarih && g.odemeTarih > bugunTarih())
          _h += '<span class="bld-hp bld-hp-a">⏳ ' + L3('İleri Tarihli', 'Future-Dated', 'Будущая дата') + '</span>';
        const _dznT = _dzn && _dzn.tutar && _dzn.tutar !== _tutar ? _dzn.tutar : '';
        const _dzH = !_dz
          ? _dznT
            ? '<div class="bld-neden">' +
              L3('Yeni tutar', 'New amount', 'Новая сумма') +
              ': <b>' +
              waHtmlEsc(_dznT) +
              '</b></div>'
            : ''
          : duzenleDetay(g)
              .map(d => '<div class="bld-neden">' + duzenleSatir(d) + '</div>')
              .join('') +
            (duzenleNedeni(g)
              ? '<div class="bld-neden">' +
                L3('Neden', 'Reason', 'Причина') +
                ': ' +
                waHtmlEsc(duzenleNedeni(g)) +
                '</div>'
              : '');
        return `<div class="portal-not-item${yeni ? ' bld-yeni' : ''}" style="cursor:pointer;--k:${b[2]};" onclick="${tik}"><div class="bld-ust"><span class="bld-ik">${b[0]}</span><div class="bld-ad">${waHtmlEsc(ad)}</div>${_tutar ? '<div class="bld-tutar">' + (_hedEt ? '<span class="bld-hed">' + _hedEt + '</span>' : '') + (_ip || _edildi || _dznT ? '<s>' + waHtmlEsc(_tutar) + '</s>' : waHtmlEsc(_tutar)) + '</div>' : ''}${yeni ? '<span class="badge badge-purple" style="font-size:10px;flex:none;">' + t('yeni') + '</span>' : ''}</div><div class="bld-haplar">${_h}</div>${_ip && g.iptal.neden ? '<div class="bld-neden">' + L3('Neden', 'Reason', 'Причина') + ': ' + waHtmlEsc(g.iptal.neden) + '</div>' : ''}${_dzH}<div class="bld-alt">${zaman}${kim ? ' · ' + waHtmlEsc(kim) : ''}</div></div>`;
      })
      .join('') +
    (bildirimDahaEskiVarMi(tab)
      ? '<button class="btn b-nt bld-eski" onclick="bildirimDahaEski()">' +
        L3('Daha Eski Bildirimler', 'Older Notifications', 'Более ранние уведомления') +
        '</button>'
      : '')
  );
}
