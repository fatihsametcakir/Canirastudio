import { sarmala } from '../cekirdek/ekler.js';
import { S, S_RAW } from '../cekirdek/durum.js';
import { L3, t } from '../dil/ceviri.js';
import { onayIste } from '../onay/onay-talebi.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { closeModal, confirm_, openModal } from '../ortak/pencere.js';
import { OZ_STD_TASLAK, STD_SUBE, STD_TASLAK, studyoSayfaCiz } from '../sube/studyo.js';
import { YETKI_SAHIP_MI } from '../cekirdek/yetki.js';
import { drawerKapat } from '../ortak/yan-menu.js';
import { SUBE, subeVarsayilanId } from '../sube/sube-verisi.js';
import { studyoListe, studyoSube } from '../sube/studyo-verisi.js';
import { listeFarklari } from '../ortak/liste-farklari.js';

/** @param {string} x */
function esc(x) {
  return String(x == null ? '' : x)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');
}
function sahip() {
  if (typeof YETKI_SAHIP_MI !== 'undefined' && !YETKI_SAHIP_MI) {
    showToast(
      L3(
        'Bunu yalnızca işletme sahibi yapabilir.',
        'Only the owner can do this.',
        'Это может сделать только владелец.'
      ),
      'error'
    );
    return false;
  }
  return true;
}
let TH_TUR = null;
/** @param {string} tur @param {string} baslik */
function ac(tur, baslik, not) {
  if (!sahip()) return;
  TH_TUR = tur;
  try {
    drawerKapat();
  } catch (e) {}
  document.getElementById('th-baslik').textContent = baslik;
  document.getElementById('th-not').textContent = not;
  ciz();
  openModal('m-th-sec');
}
/* ---------- ŞUBE ---------- */
/** @param {string} id */
function subeVeriSay(id) {
  var n = 0,
    v = subeVarsayilanId(),
    H = typeof S_RAW !== 'undefined' && S_RAW ? S_RAW : S;
  ['siniflar', 'odemeler', 'ozelSeanslar', 'ozelPaketler'].forEach(function (k) {
    (H[k] || []).forEach(function (x) {
      if ((x.subeId || v) === id) n++;
    });
  });
  return n;
}
function subeNeden(b) {
  if (SUBE.liste.length <= 1)
    return L3('En az bir şube olmalı.', 'At least one branch must remain.', 'Должен остаться хотя бы один филиал.');
  var n = subeVeriSay(b.id);
  if (n > 0)
    return L3(
      'Bu şubede ' + n + ' kayıt var, silinemez. Pasife Al kullan.',
      'This branch has ' + n + ' record(s) and cannot be deleted. Use Deactivate.',
      'В этом филиале ' + n + ' записей, удалить нельзя. Используйте «Отключить».'
    );
  if (
    SUBE.liste.filter(function (x) {
      return x.id !== b.id && !x.pasif;
    }).length < 1
  )
    return L3(
      'En az bir aktif şube olmalı.',
      'At least one branch must stay active.',
      'Должен остаться хотя бы один активный филиал.'
    );
  return '';
}
export function subeSilAc() {
  ac(
    'sube',
    L3('Şube Sil', 'Delete Branch', 'Удалить филиал'),
    L3(
      'Silinen şube geri alınamaz. Verisi olan şube silinemez; onun yerine Şubeler sayfasında Pasife Al kullan. İşlem başka bir yöneticinin onayına gider.',
      'A deleted branch cannot be restored. A branch with data cannot be deleted; use Deactivate on the Branches page. The request goes to another manager for approval.',
      'Удалённый филиал не восстановить. Филиал с данными удалить нельзя, используйте «Отключить». Запрос уйдёт на подтверждение другому руководителю.'
    )
  );
}
/* ---------- STÜDYO (etkin şubenin) ---------- */
function stdListe() {
  var b = studyoSube();
  return b && Array.isArray(b.studyolar) && b.studyolar.length ? b.studyolar : [{ id: 1, ad: 'Stüdyo 1' }];
}
function stdKullanan(x) {
  var H = typeof S_RAW !== 'undefined' && S_RAW.ozelSeanslar ? S_RAW.ozelSeanslar : S.ozelSeanslar,
    b = studyoSube();
  return (H || []).filter(function (se) {
    return String(se.studyo) === 'b' + x.id && (se.subeId || subeVarsayilanId()) === (b && b.id);
  }).length;
}
function stdNeden(x) {
  var L = stdListe();
  if (L.length <= 1)
    return L3('En az bir stüdyo olmalı.', 'At least one studio must remain.', 'Должна остаться хотя бы одна студия.');
  var n = stdKullanan(x);
  if (n > 0)
    return L3(
      'Bu stüdyoda ' + n + ' özel ders kaydı var, silinemez. Pasife Al kullan.',
      'This studio has ' + n + ' private lesson record(s) and cannot be deleted. Use Deactivate.',
      'В этой студии ' + n + ' записей частных уроков, удалить нельзя. Используйте «Отключить».'
    );
  if (
    L.filter(function (y) {
      return String(y.id) !== String(x.id) && !y.pasif;
    }).length < 1
  )
    return L3(
      'En az bir aktif stüdyo olmalı.',
      'At least one studio must stay active.',
      'Должна остаться хотя бы одна активная студия.'
    );
  return '';
}
function ozNeden(x) {
  var L = studyoListe();
  if (L.length <= 1)
    return L3(
      'En az bir özel ders stüdyosu olmalı.',
      'At least one private lesson studio must remain.',
      'Должна остаться хотя бы одна студия частных уроков.'
    );
  var H = typeof S_RAW !== 'undefined' && S_RAW.ozelSeanslar ? S_RAW.ozelSeanslar : S.ozelSeanslar;
  var n = (H || []).filter(function (se) {
    return String(se.studyo || 1) === String(x.id);
  }).length;
  if (n > 0)
    return L3(
      'Bu stüdyoda ' + n + ' özel ders kaydı var, silinemez. Adını değiştirebilirsin.',
      'This studio has ' + n + ' private lesson record(s) and cannot be deleted. You can rename it.',
      'В этой студии ' + n + ' записей частных уроков, удалить нельзя. Можно переименовать.'
    );
  return '';
}
function ozKullanan(x) {
  var H = typeof S_RAW !== 'undefined' && S_RAW.ozelSeanslar ? S_RAW.ozelSeanslar : S.ozelSeanslar;
  return (H || []).filter(function (se) {
    return String(se.studyo || 1) === String(x.id);
  }).length;
}
export function ozStudyoSilAc() {
  ac(
    'ozstd',
    L3('Özel Ders Stüdyosu Sil', 'Delete Private Lesson Studio', 'Удалить студию частных уроков'),
    L3(
      'Silinen stüdyo geri alınamaz. Dersi olan stüdyo silinemez. İşlem başka bir yöneticinin onayına gider.',
      'A deleted studio cannot be restored. A studio with lessons cannot be deleted. The request goes to another manager for approval.',
      'Удалённую студию не восстановить. Студию с занятиями удалить нельзя. Запрос уйдёт на подтверждение другому руководителю.'
    )
  );
}
export function studyoSilAc() {
  var b = studyoSube();
  ac(
    'std',
    L3('Stüdyo Sil', 'Delete Studio', 'Удалить студию') + (SUBE.liste.length > 1 && b ? ' · ' + b.ad : ''),
    L3(
      'Silinen stüdyo geri alınamaz. Dersi olan stüdyo silinemez; onun yerine Stüdyolar sayfasında Pasife Al kullan. İşlem başka bir yöneticinin onayına gider.',
      'A deleted studio cannot be restored. A studio with lessons cannot be deleted; use Deactivate on the Studios page. The request goes to another manager for approval.',
      'Удалённую студию не восстановить. Студию с занятиями удалить нельзя, используйте «Отключить». Запрос уйдёт на подтверждение другому руководителю.'
    )
  );
}
function ciz() {
  var el = document.getElementById('th-liste');
  var pas = L3('Pasif', 'Inactive', 'Неактивно');
  var items =
    TH_TUR === 'ozstd'
      ? studyoListe().map(function (x) {
          return {
            id: x.id,
            ad: x.ad,
            neden: ozNeden(x),
            alt: ozKullanan(x) + ' ' + L3('özel ders', 'private lessons', 'частных уроков')
          };
        })
      : TH_TUR === 'sube'
        ? SUBE.liste.map(function (b) {
            return {
              id: b.id,
              ad: b.ad,
              pasif: b.pasif,
              neden: subeNeden(b),
              alt: subeVeriSay(b.id) + ' ' + L3('kayıt', 'records', 'записей')
            };
          })
        : stdListe().map(function (x) {
            return {
              id: x.id,
              ad: x.ad,
              pasif: x.pasif,
              neden: stdNeden(x),
              alt: stdKullanan(x) + ' ' + L3('özel ders', 'private lessons', 'частных уроков')
            };
          });
  el.innerHTML = items.length
    ? items
        .map(function (o) {
          return (
            '<div class="th-satir' +
            (o.neden ? ' th-kilit' : '') +
            '" onclick="thSec(\'' +
            String(o.id).replace(/'/g, "\\'") +
            '\')"><b>' +
            esc(o.ad) +
            (o.pasif ? ' (' + pas + ')' : '') +
            '</b><span>' +
            (o.neden ? '🔒 ' + esc(o.neden) : esc(o.alt)) +
            '</span></div>'
          );
        })
        .join('')
    : '<div class="th-yok">—</div>';
}
/** @param {string} id */
export function thSec(id) {
  if (TH_TUR === 'sube') {
    var b = SUBE.liste.find(function (x) {
      return String(x.id) === String(id);
    });
    if (!b) return;
    var nd = subeNeden(b);
    if (nd) {
      showToast(nd, 'error');
      return;
    }
    confirm_(
      L3('Şubeyi sil', 'Delete branch', 'Удалить филиал'),
      L3(
        '"' + b.ad + '" şubesi silinecek. Bu işlem geri alınamaz. Devam edilsin mi?',
        'Branch "' + b.ad + '" will be deleted. This cannot be undone. Continue?',
        'Филиал «' + b.ad + '» будет удалён. Это нельзя отменить. Продолжить?'
      ),
      async function () {
        var liste = SUBE.liste
          .filter(function (x) {
            return x.id !== b.id;
          })
          .map(function (x) {
            return Object.assign({}, x);
          });
        var ok = await onayIste(
          'sube_ayar',
          'subeler',
          t('onay_i_sube_ayar'),
          [],
          listeFarklari(SUBE.liste, liste, 'Şube'),
          { liste: liste }
        );
        if (ok) closeModal('m-th-sec');
      },
      false,
      L3('Sil', 'Delete', 'Удалить')
    );
  } else if (TH_TUR === 'ozstd') {
    var OL = studyoListe(),
      ox = OL.find(function (y) {
        return String(y.id) === String(id);
      });
    if (!ox) return;
    var ond = ozNeden(ox);
    if (ond) {
      showToast(ond, 'error');
      return;
    }
    confirm_(
      L3('Stüdyoyu sil', 'Delete studio', 'Удалить студию'),
      L3(
        '"' + ox.ad + '" özel ders stüdyosu silinecek. Bu işlem geri alınamaz. Devam edilsin mi?',
        'Private lesson studio "' + ox.ad + '" will be deleted. This cannot be undone. Continue?',
        'Студия частных уроков «' + ox.ad + '» будет удалена. Это нельзя отменить. Продолжить?'
      ),
      async function () {
        var yeni = OL.filter(function (y) {
          return String(y.id) !== String(ox.id);
        }).map(function (/** @type {unknown} */ y) {
          return Object.assign({}, y);
        });
        var ok = await onayIste(
          'ozel_studyo_ayar',
          'ozel',
          t('onay_i_ozel_studyo_ayar'),
          [],
          listeFarklari(OL, yeni, 'Özel ders stüdyosu'),
          { liste: yeni }
        );
        if (ok) closeModal('m-th-sec');
      },
      false,
      L3('Sil', 'Delete', 'Удалить')
    );
  } else {
    var L = stdListe(),
      x = L.find(function (y) {
        return String(y.id) === String(id);
      });
    if (!x) return;
    var nd2 = stdNeden(x);
    if (nd2) {
      showToast(nd2, 'error');
      return;
    }
    confirm_(
      L3('Stüdyoyu sil', 'Delete studio', 'Удалить студию'),
      L3(
        '"' + x.ad + '" stüdyosu silinecek. Bu işlem geri alınamaz. Devam edilsin mi?',
        'Studio "' + x.ad + '" will be deleted. This cannot be undone. Continue?',
        'Студия «' + x.ad + '» будет удалена. Это нельзя отменить. Продолжить?'
      ),
      async function () {
        var sb = studyoSube(),
          yeni = L.filter(function (y) {
            return String(y.id) !== String(x.id);
          }).map(function (/** @type {unknown} */ y) {
            return Object.assign({}, y);
          });
        var ok = await onayIste('studyo_ayar', sb.id, sb.ad, [], listeFarklari(L, yeni, 'Stüdyo'), {
          subeId: sb.id,
          studyolar: yeni
        });
        if (ok) closeModal('m-th-sec');
      },
      false,
      L3('Sil', 'Delete', 'Удалить')
    );
  }
}
/* ---------- STÜDYO SAYFASI: Pasife Al ---------- */
/** @param {{ ad: string, id: number }} x */
function stdKayitli(x) {
  var b = SUBE.liste.find(function (y) {
    return y.id === STD_SUBE;
  });
  return !!(
    b &&
    Array.isArray(b.studyolar) &&
    b.studyolar.some(function (y) {
      return String(y.id) === String(x.id);
    })
  );
}
function stdListeCiz() {
  var el = document.getElementById('std-liste');
  if (!el) return;
  el.innerHTML = STD_TASLAK.map(function (x, i) {
    var sag = stdKayitli(x)
      ? '<button type="button" class="btn btn-ghost sube-pasif-btn' +
        (x.pasif ? ' sp-act' : '') +
        '" onclick="studyoPasifDegistir(' +
        i +
        ')">' +
        (x.pasif ? L3('Aktif Et', 'Activate', 'Включить') : L3('Pasife Al', 'Deactivate', 'Отключить')) +
        '</button>'
      : '<button type="button" class="btn btn-ghost" style="flex:0 0 46px;width:46px;padding:0;" onclick="studyoSil(' +
        i +
        ')" aria-label="Sil">✕</button>';
    return (
      '<div class="sube-satir' +
      (x.pasif ? ' sube-pasif' : '') +
      '" style="display:flex;gap:8px;margin-bottom:8px;align-items:center;"><input class="sube-girdi" readonly style="margin-bottom:0;flex:1;min-width:0;" value="' +
      esc(x.ad) +
      '" placeholder="Stüdyo adı" oninput="STD_TASLAK[' +
      i +
      '].ad=this.value"><button type="button" class="btn btn-ghost" style="flex:0 0 46px;width:46px;padding:0;" onclick="adSatirDuzenle(this)" aria-label="Düzenle">✎</button>' +
      sag +
      '</div>'
    );
  }).join('');
}
export function studyoPasifDegistir(i) {
  var x = STD_TASLAK[i];
  if (!x) return;
  if (
    !x.pasif &&
    STD_TASLAK.filter(function (y) {
      return !y.pasif;
    }).length <= 1
  ) {
    showToast(
      L3(
        'En az bir aktif stüdyo olmalı.',
        'At least one studio must stay active.',
        'Должна остаться хотя бы одна активная студия.'
      ),
      'error'
    );
    return;
  }
  if (x.pasif) delete x.pasif;
  else x.pasif = true;
  studyoSayfaCiz();
}
function ozListeCiz() {
  var el = document.getElementById('oz-std-liste');
  if (!el) return;
  el.innerHTML = OZ_STD_TASLAK.map(function (x, i) {
    var kayitli = studyoListe().some(function (y) {
      return String(y.id) === String(x.id);
    });
    var e = esc(x.ad);
    return (
      '<div style="display:flex;gap:8px;margin-bottom:8px;"><input class="sube-girdi" readonly style="margin-bottom:0;flex:1;min-width:0;" value="' +
      e +
      '" placeholder="Stüdyo adı" oninput="OZ_STD_TASLAK[' +
      i +
      '].ad=this.value"><button type="button" class="btn btn-ghost" style="flex:0 0 46px;width:46px;padding:0;" onclick="adSatirDuzenle(this)" aria-label="Düzenle">✎</button>' +
      (kayitli
        ? ''
        : '<button type="button" class="btn btn-ghost" style="flex:0 0 46px;width:46px;padding:0;" onclick="ozStdSil(' +
          i +
          ')" aria-label="Sil">✕</button>') +
      '</div>'
    );
  }).join('');
}

export function baslat() {
  sarmala(
    'ozStdCiz',
    (/** @type {Function} */ _osc) =>
      function () {
        _osc.apply(this, arguments);
        ozListeCiz();
      }
  );
  sarmala(
    'studyoSayfaCiz',
    (/** @type {Function} */ _ssc) =>
      function () {
        _ssc.apply(this, arguments);
        stdListeCiz();
      }
  );
}
