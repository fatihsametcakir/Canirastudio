import { IK, ikOlay } from './islem-kaydi-yazma.js';
import { sifreliOnayAc } from './sifreli-onay.js';
import { S, S_RAW } from '../cekirdek/durum.js';
import { FS_API, FS_KEY, FS_PROJECT } from '../cekirdek/ortam.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { bugunTarih } from '../cekirdek/tarih.js';
import { docToObj, fsFetch, objToFields } from '../cekirdek/veritabani.js';
import { LC, t } from '../dil/ceviri.js';
import { toastGoster } from '../ortak/bildirim-kutusu.js';
import { SUBE } from '../sube/sube.js';
import { setSyncing } from '../uygulama/veri-akisi.js';

// Uygulamadaki TÜM Firestore koleksiyonları — yedekleme/geri yükleme bunları kapsar
const TUM_KOLEKSIYONLAR = [
  'ogrenciler',
  'siniflar',
  'odemeler',
  'ozelOgrenciler',
  'ozelPaketler',
  'ozelSeanslar',
  'egitmenler',
  'tatiller',
  'videoSiniflar',
  'yoklamalar',
  'gider_ayarlari',
  'ayarlar',
  'ogrenci_hesaplar',
  'ogrenci_notlar',
  'ogrenciGecmisi',
  'sinifGecmisi',
  'onay_talepleri'
];
// Bir koleksiyondaki TÜM belgeleri (300 belge sınırını sayfalayarak aşar) çeker
/** @param {string} col */
export async function fsTumBelgeler(col) {
  let acc = [];
  let url = `${FS_API}/${col}?pageSize=300&key=${FS_KEY}`;
  while (true) {
    const r = await fsFetch(url);
    const data = await r.json();
    if (data.error) throw new Error(data.error.message || 'Firestore hatası');
    acc = acc.concat((data.documents || []).map(docToObj));
    if (!data.nextPageToken) break;
    url = `${FS_API}/${col}?pageSize=300&pageToken=${encodeURIComponent(data.nextPageToken)}&key=${FS_KEY}`;
  }
  return acc;
}
export function yedekal() {
  sifreliOnayAc('Yedek indirme', 'Devam etmek için şifrenizi girmeniz gerekmektedir.', () => yedekalGercek(), {
    ikon: '💾',
    btn: 'Yedeği İndir',
    satirlar: [
      {
        t: 'Yedek dosyası tüm öğrenci, ödeme ve ayar bilgilerini içerir. Güvenli bir yerde saklayın, kimseyle paylaşmayın.'
      }
    ]
  });
}
async function yedekalGercek() {
  const _ilr = geriYukleIlerleme('Yedek hazırlanıyor');
  const btn = document.getElementById('yedek-indir-btn');
  if (btn) {
    btn.disabled = true;
    btn.textContent = t('yedek_hazirlaniyor');
  }
  setSyncing(true);
  try {
    const veri = { tarih: simdikiZaman().toISOString(), versiyon: 3 };
    const okunamayan = [];
    let _kI = 0;
    for (const col of TUM_KOLEKSIYONLAR) {
      _ilr.guncelle(_kI++, TUM_KOLEKSIYONLAR.length, 'Okunuyor: ' + col);
      try {
        veri[col] = await fsTumBelgeler(col);
      } catch (e) {
        // 'ayarlar' koleksiyonu kurallar gereği toplu listelenemez (belge adına göre yetki var): bilinen belgeler tek tek okunur
        if (col === 'ayarlar') {
          try {
            const idler = ['subeler', 'ozelStudyolar', 'waSablon', 'giderAyarlari', 'onayAyarlari', 'kayitFormu'];
            try {
              ((typeof SUBE !== 'undefined' && SUBE && SUBE.liste) || []).forEach(x => {
                if (x && x.id) idler.push('giderAyarlari_' + x.id);
              });
            } catch (_) {}
            const acc = [];
            for (const id of idler) {
              const rr = await fsFetch(`${FS_API}/ayarlar/${id}?key=${FS_KEY}`);
              if (rr.status === 404) continue;
              const dj = await rr.json();
              if (dj.error) continue; // bu belgede yetki yoksa atla
              acc.push(docToObj(dj));
            }
            veri[col] = acc;
            continue;
          } catch (_) {}
        }
        veri[col] = [];
        okunamayan.push(col);
        if (window.hataKaydet) window.hataKaydet('Yedek', col + ': ' + e.message, 'yedekal');
      }
    }
    // Temel veriler okunamadıysa boş/yanlış bir yedek indirme
    const temelEksik = ['ogrenciler', 'siniflar', 'odemeler'].filter(c => okunamayan.includes(c));
    if (temelEksik.length)
      throw new Error('Temel veriler okunamadı (' + temelEksik.join(', ') + '). Yedek indirilmedi.');
    veri.okunamayanKoleksiyonlar = okunamayan;
    veri.yerelAyarlar = {
      gh_token: localStorage.getItem('gh_token') || '',
      gh_repo: localStorage.getItem('gh_repo') || '',
      wa_sablon: localStorage.getItem('wa_sablon') || '',
      aktif_tema: localStorage.getItem('aktif_tema') || ''
    };
    const json = JSON.stringify(veri, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const tarihStr = bugunTarih();
    a.href = url;
    ikOlay('yedek_indir');
    a.download = `dans-studio-yedek-${tarihStr}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toastGoster('✓ ' + t('yedek_indirildi'));
    if (okunamayan.length)
      alert('Yedek indirildi ama şu bölümler okunamadı (yetki yok), yedekte boş: ' + okunamayan.join(', '));
  } catch (e) {
    alert('Hata: ' + e.message);
  }
  _ilr.kapat();
  if (btn) {
    btn.disabled = false;
    btn.textContent = t('json_yedek_indir');
  }
  setSyncing(false);
}
// ── Yedekten geri yükleme yardımcıları: toplu commit + ilerleme göstergesi ──
export async function fsTopluCommit(writes) {
  const url = `https://firestore.googleapis.com/v1/projects/${FS_PROJECT}/databases/(default)/documents:commit?key=${FS_KEY}`;
  let son = null;
  for (let d = 0; d < 4; d++) {
    let kalici = false;
    try {
      const r = await fsFetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ writes })
      });
      if (r.ok) return;
      const j = await r.json().catch(() => ({}));
      son = new Error((j.error && j.error.message) || 'HTTP ' + r.status);
      kalici = r.status >= 400 && r.status < 500 && r.status !== 429; // yetki/format hatası: tekrar denemenin anlamı yok
    } catch (e) {
      son = e;
    }
    if (kalici) throw son;
    await new Promise(z => setTimeout(z, 900 * (d + 1))); // kısa ağ kopmalarında yeniden dene
  }
  throw son || new Error('Toplu yazma başarısız');
}
/** @param {string} [baslik] */
function geriYukleIlerleme(baslik) {
  const el = document.createElement('div');
  el.style.cssText =
    'position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 30px);transform:translateX(-50%);width:min(92vw,420px);z-index:2147482000;background:var(--surface2,#16161f);border:1px solid var(--gold,#c9a24b);border-radius:16px;padding:14px 16px 16px;box-shadow:0 12px 36px rgba(0,0,0,.55);font-family:inherit;color:var(--text,#fff);';
  el.innerHTML =
    '<div style="font-weight:800;font-size:15px;color:var(--gold,#c9a24b);">' +
    (baslik || 'Yedek geri yükleniyor') +
    '</div><div id="gy-metin" style="font-size:13px;color:var(--text2,#bbb);margin:4px 0 10px;">Hazırlanıyor…</div><div style="height:8px;border-radius:99px;background:rgba(255,255,255,.12);overflow:hidden;"><div id="gy-bar" style="height:100%;width:0%;border-radius:99px;background:linear-gradient(90deg,var(--gold,#c9a24b),#e8c872);transition:width .25s;"></div></div><div style="font-size:11px;color:var(--text3,#888);margin-top:8px;">Ekranı kapatmayın, sekmeyi değiştirmeyin.</div>';
  document.body.appendChild(el);
  let kilit = null;
  try {
    if (navigator.wakeLock)
      navigator.wakeLock
        .request('screen')
        .then(k => {
          kilit = k;
        })
        .catch(() => {});
  } catch (e) {}
  return {
    guncelle(yapilan, toplam, metin) {
      const b = el.querySelector('#gy-bar'),
        m = el.querySelector('#gy-metin');
      if (b) b.style.width = (toplam ? Math.min(100, Math.round((yapilan * 100) / toplam)) : 100) + '%';
      if (m) m.textContent = metin + ' · ' + yapilan + ' / ' + toplam;
    },
    kapat() {
      try {
        if (kilit) kilit.release();
      } catch (e) {}
      el.remove();
    }
  };
}
export function geriYukle(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async e => {
    try {
      const veri = JSON.parse(/** @type {any} */ (e.target).result);
      if (!veri || typeof veri !== 'object' || Array.isArray(veri)) {
        alert(t('gecersiz_yedek'));
        input.value = '';
        return;
      }
      const mevcutKoleksiyonlar = TUM_KOLEKSIYONLAR.filter(k => Array.isArray(veri[k]));
      if (!mevcutKoleksiyonlar.length) {
        alert(t('gecersiz_yedek'));
        input.value = '';
        return;
      }
      // Boş / bozuk dosya koruması: temel koleksiyonlar dolu olmalı, kayıtlar nesne olmalı
      const TEMEL = [
        ['ogrenciler', 'öğrenci'],
        ['siniflar', 'sınıf'],
        ['odemeler', 'ödeme']
      ];
      const eksik = TEMEL.filter(([k]) => !Array.isArray(veri[k]) || !veri[k].length).map(([, ad]) => ad);
      if (eksik.length) {
        alert(
          'Bu yedek dosyası boş ya da eksik görünüyor (' +
            eksik.join(', ') +
            ' kaydı yok). Yanlış dosya olabilir; mevcut veriler korunması için geri yükleme durduruldu.'
        );
        input.value = '';
        return;
      }
      const bozuk = mevcutKoleksiyonlar.filter(k => veri[k].some(x => !x || typeof x !== 'object' || Array.isArray(x)));
      if (bozuk.length) {
        alert(
          'Yedek dosyası bozuk görünüyor (' + bozuk.join(', ') + ' içinde geçersiz kayıt var). Geri yükleme durduruldu.'
        );
        input.value = '';
        return;
      }
      const kayitSayisi = mevcutKoleksiyonlar.reduce((s, k) => s + veri[k].length, 0);
      /** @type {{ t: string, uyari?: boolean }[]} */
      const ozet = [
        { t: 'Bu işlem GERİ ALINAMAZ. Şu anki tüm veriler silinip yerine yedekteki veriler yazılır.', uyari: true }
      ];
      if (veri.tarih) {
        try {
          ozet.push({
            t:
              'Yedek tarihi: ' +
              new Date(veri.tarih).toLocaleString(LC(), {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })
          });
        } catch (_) {}
      }
      ozet.push({ t: 'Yedekte ' + kayitSayisi + ' kayıt, ' + mevcutKoleksiyonlar.length + ' koleksiyon var.' });
      [
        ['ogrenciler', 'Öğrenci'],
        ['siniflar', 'Sınıf'],
        ['odemeler', 'Ödeme']
      ].forEach(([k, ad]) => {
        const su = (S_RAW[k] || S[k] || []).length,
          yd = veri[k].length;
        ozet.push({ t: ad + ': şu an ' + su + ' → yedekte ' + yd, uyari: yd < su });
      });
      sifreliOnayAc(
        'Yedekten geri yükle',
        'Devam etmek için şifrenizi girmeniz gerekmektedir.',
        async () => {
          setSyncing(true);
          try {
            const ilr = geriYukleIlerleme();
            await ikOlay('yedek_yukle'); // binlerce belge tek tek değil, tek satır olarak yazılır
            IK.dur++;
            try {
              // 1) Silinecek kayıtları bul, 2) toplu sil, 3) yedektekileri toplu yaz
              const silinecek = [];
              for (const k of mevcutKoleksiyonlar) {
                ilr.guncelle(0, 1, 'Mevcut kayıtlar taranıyor: ' + k);
                (await fsTumBelgeler(k)).forEach(d => silinecek.push({ k, id: d.id }));
              }
              const yazilacak = [];
              mevcutKoleksiyonlar.forEach(k =>
                (veri[k] || []).forEach(item => {
                  const { id, ...data } = item;
                  yazilacak.push({ k, id: id || 'id' + Date.now() + Math.random().toString(36).slice(2, 8), data });
                })
              );
              const toplam = silinecek.length + yazilacak.length;
              let yapilan = 0;
              const ad = (k, id) => `projects/${FS_PROJECT}/databases/(default)/documents/${k}/${id}`;
              for (let i = 0; i < silinecek.length; i += 400) {
                const grup = silinecek.slice(i, i + 400);
                await fsTopluCommit(grup.map(x => ({ delete: ad(x.k, x.id) })));
                yapilan += grup.length;
                ilr.guncelle(yapilan, toplam, 'Eski kayıtlar siliniyor');
              }
              for (let i = 0; i < yazilacak.length; i += 400) {
                const grup = yazilacak.slice(i, i + 400);
                await fsTopluCommit(grup.map(x => ({ update: { name: ad(x.k, x.id), fields: objToFields(x.data) } })));
                yapilan += grup.length;
                ilr.guncelle(yapilan, toplam, 'Yedek yazılıyor');
              }
            } finally {
              IK.dur--;
              ilr.kapat();
            }
            if (veri.yerelAyarlar) {
              const ya = veri.yerelAyarlar;
              if (ya.gh_token) localStorage.setItem('gh_token', ya.gh_token);
              if (ya.gh_repo) localStorage.setItem('gh_repo', ya.gh_repo);
              if (ya.wa_sablon) localStorage.setItem('wa_sablon', ya.wa_sablon);
              if (ya.aktif_tema) localStorage.setItem('aktif_tema', ya.aktif_tema);
            }
            setSyncing(false);
            alert(t('yedek_geri_yuklendi'));
            location.reload();
          } catch (err) {
            setSyncing(false);
            alert('Hata: ' + err.message);
          }
        },
        { ikon: '⚠️', btn: 'Geri Yükle', tehlike: true, satirlar: ozet }
      );
    } catch (err) {
      alert('Hata: ' + err.message);
    }
    input.value = '';
  };
  reader.readAsText(file);
}
// Başka modüllerden değiştirilebilen değerler
export function ata_fsTumBelgeler(v) {
  return (fsTumBelgeler = v);
}
