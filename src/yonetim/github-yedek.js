import { bugunTarih } from '../cekirdek/tarih.js';
import { L3, LC } from '../dil/ceviri.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { girdiAsync } from '../ortak/pencere.js';
import { sifreliOnayAc } from './sifreli-onay.js';

export function githubTokenSifirla() {
  sifreliOnayAc(
    'GitHub token sıfırla',
    'Devam etmek için şifrenizi girmeniz gerekmektedir.',
    () => githubTokenSifirlaGercek(),
    {
      ikon: '🔑',
      btn: 'Sıfırla',
      satirlar: [
        { t: 'Bu cihazda kayıtlı GitHub token ve depo bilgisi silinir. Bir sonraki elle yedeklemede yeniden sorulur.' }
      ]
    }
  );
}
function githubTokenSifirlaGercek() {
  localStorage.removeItem('gh_token');
  localStorage.removeItem('gh_repo');
  showToast('GitHub bilgileri temizlendi. Bir sonraki yedeklemede tekrar sorulacak.');
}
export async function githubYedekTetikle() {
  // Token localStorage'dan al, yoksa sor
  let token = localStorage.getItem('gh_token');
  let repo = localStorage.getItem('gh_repo');

  if (!token || !repo) {
    token = await girdiAsync(
      'GitHub Personal Access Token girin:\n(github.com → Settings → Developer settings → Personal access tokens → Fine-grained → repo:actions:write yetkisi)',
      'ghp_…',
      'GitHub Token'
    );
    if (!token) return;
    repo = await girdiAsync(
      'GitHub repo adı girin (kullaniciad/repo-adi formatında):\nÖrnek: tihsametcakir/dans-studio',
      'kullaniciad/repo-adi',
      'GitHub Repo'
    );
    if (!repo) return;
    localStorage.setItem('gh_token', token);
    localStorage.setItem('gh_repo', repo);
  }

  const btn = document.getElementById('gh-backup-btn');
  const org = btn.textContent;
  btn.textContent = '⏳ Tetikleniyor...';
  btn.disabled = true;

  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/actions/workflows/backup.yml/dispatches`, {
      method: 'POST',
      headers: {
        Authorization: 'token ' + token,
        Accept: 'application/vnd.github.v3+json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ ref: 'main' })
    });
    if (res.status === 204) {
      btn.textContent = '✓ Tetiklendi!';
      btn.style.color = 'var(--green)';
      setTimeout(() => {
        btn.textContent = org;
        btn.style.color = '';
        btn.disabled = false;
      }, 3000);
    } else {
      const err = await res.json().catch(() => ({}));
      if (res.status === 401) {
        localStorage.removeItem('gh_token');
        alert('Token geçersiz. Bir sonraki denemede tekrar sorulacak.');
      } else {
        alert('Hata (' + res.status + '): ' + (err.message || 'Bilinmeyen hata'));
      }
      btn.textContent = org;
      btn.disabled = false;
    }
  } catch (e) {
    alert('Bağlantı hatası: ' + e.message);
    btn.textContent = org;
    btn.disabled = false;
  }
}
// ── Otomatik yedek durumu (son 28 gün): GitHub Actions 'backup.yml' çalışmalarından ──
const YEDEK_REPO = 'fatihsametcakir/Canirastudio';
export let _YD = { zaman: 0, gunler: {} };
/** @param {string | number} iso */
function ydTrTarih(iso) {
  return new Date(iso).toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });
}
/** @param {string | number} iso */
function ydTrSaat(iso) {
  return new Date(iso).toLocaleTimeString('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' });
}
/** @param {boolean} [zorla] */
export async function yedekDurumYukle(zorla) {
  const ozet = document.getElementById('yd-ozet'),
    grid = document.getElementById('yd-grid');
  if (!ozet || !grid) return;
  if (!zorla && _YD.zaman && Date.now() - _YD.zaman < 120000) {
    yedekDurumCiz();
    return;
  }
  ozet.className = 'yd-ozet';
  ozet.textContent = 'Yükleniyor…';
  try {
    const r = await fetch(`https://api.github.com/repos/${YEDEK_REPO}/actions/workflows/backup.yml/runs?per_page=100`, {
      headers: { Accept: 'application/vnd.github+json' }
    });
    if (!r.ok) throw new Error('GitHub ' + r.status);
    const d = await r.json();
    const gunler = {};
    (d.workflow_runs || []).forEach(run => {
      const g = ydTrTarih(run.created_at);
      const durum = run.status !== 'completed' ? 'bekle' : run.conclusion === 'success' ? 'ok' : 'hata';
      // Eski (tam olmayan) yedek yöntemi: 3 Aralık 2026'da yetkili okuma + tüm koleksiyonlar + şifreli dosya düzeltmesinden önceki çalışmalar
      (gunler[g] = gunler[g] || []).push({
        durum,
        saat: ydTrSaat(run.created_at),
        tur: run.event === 'workflow_dispatch' ? 'elle' : 'otomatik',
        eski: new Date(run.created_at) < new Date(YEDEK_TAM_BASLANGIC)
      });
    });
    _YD = { zaman: Date.now(), gunler };
    yedekDurumCiz();
  } catch (e) {
    ozet.className = 'yd-ozet hata';
    ozet.textContent =
      'Yedek durumu alınamadı (' + e.message + '). İnternet bağlantını kontrol edip ↻ ile yeniden dene.';
  }
}
const YEDEK_TAM_BASLANGIC = '2026-12-03T13:19:51Z'; // düzeltilmiş (tam) yedek yönteminin devreye girdiği an
function yedekDurumCiz() {
  const ozet = document.getElementById('yd-ozet'),
    grid = document.getElementById('yd-grid');
  if (!ozet || !grid) return;
  const bugun = bugunTarih(),
    G = _YD.gunler,
    GUN = 28;
  const gunler = [];
  for (let i = GUN - 1; i >= 0; i--) {
    const d = new Date(bugun + 'T12:00:00');
    d.setDate(d.getDate() - i);
    gunler.push(
      d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
    );
  }
  /** @param {unknown} t */
  const durumDe = t => {
    const l = G[t];
    if (!l) return t === bugun ? 'bekle' : 'yok';
    if (l.some(x => x.durum === 'ok' && !x.eski)) return 'ok';
    if (l.some(x => x.durum === 'ok')) return 'eski';
    if (l.some(x => x.durum === 'bekle')) return 'bekle';
    return 'hata';
  };
  const ilkHaftaGunu = (new Date(gunler[0] + 'T12:00:00').getDay() + 6) % 7; // Pazartesi=0
  let h = '';
  for (let i = 0; i < ilkHaftaGunu; i++) h += '<span class="yd-gun yd-bos"></span>';
  let ok = 0,
    hata = 0,
    yok = 0,
    eski = 0;
  gunler.forEach(t => {
    const du = durumDe(t);
    if (du === 'eski') eski++;
    if (du === 'ok') ok++;
    else if (du === 'hata') hata++;
    else if (du === 'yok') yok++;
    h += `<button class="yd-gun ${du}${t === bugun ? ' bugun' : ''}" data-t="${t}" onclick="yedekDurumGun('${t}')" aria-label="${t}">${+t.slice(8)}</button>`;
  });
  grid.innerHTML = h;
  const ar = document.getElementById('yd-aralik');
  if (ar) {
    /** @param {unknown} x */
    const f = x => new Date(x + 'T12:00:00').toLocaleDateString(LC(), { day: 'numeric', month: 'long' });
    ar.textContent =
      L3('Son ' + GUN + ' gün: ', 'Last ' + GUN + ' days: ', 'Последние ' + GUN + ' дн.: ') +
      f(gunler[0]) +
      ' – ' +
      f(gunler[GUN - 1]) +
      ' ' +
      gunler[GUN - 1].slice(0, 4);
  }
  // En son başarılı yedek
  const hepsi = [];
  Object.keys(G).forEach(t =>
    G[t].forEach(x => {
      if (x.durum === 'ok' && !x.eski) hepsi.push(t + ' ' + x.saat);
    })
  );
  hepsi.sort();
  const son = hepsi[hepsi.length - 1];
  let metin,
    sinif = '';
  if (!son) {
    metin = L3('Başarılı yedek bulunamadı!', 'No successful backup found!', 'Успешная копия не найдена!');
    sinif = 'hata';
  } else {
    const [st, ss] = son.split(' ');
    const fark = Math.round((new Date(bugun + 'T12:00:00') - new Date(st + 'T12:00:00')) / 86400000);
    const gunMetin =
      fark === 0
        ? L3('bugün', 'today', 'сегодня')
        : fark === 1
          ? L3('dün', 'yesterday', 'вчера')
          : L3(fark + ' gün önce', fark + ' days ago', fark + ' дн. назад');
    metin =
      L3('Son başarılı yedek: ', 'Last successful backup: ', 'Последняя успешная копия: ') +
      gunMetin +
      ' ' +
      ss +
      '. ' +
      L3(
        'Son ' + GUN + ' günde ' + ok + ' gün başarılı',
        'In the last ' + GUN + ' days: ' + ok + ' successful',
        'За последние ' + GUN + ' дн.: успешно ' + ok
      ) +
      (eski
        ? L3(
            ', ' + eski + ' gün eski yöntemle (eksik) alınmış',
            ', ' + eski + ' old method (incomplete)',
            ', ' + eski + ' по старому методу (неполные)'
          )
        : '') +
      (hata ? L3(', ' + hata + ' gün başarısız', ', ' + hata + ' failed', ', ошибок: ' + hata) : '') +
      (yok ? L3(', ' + yok + ' gün yedek alınmadı', ', ' + yok + ' not taken', ', не создано: ' + yok) : '') +
      '.';
    sinif = fark >= 2 || hata > 0 ? 'hata' : 'ok';
    if (fark >= 2)
      metin =
        L3(
          '⚠ Son başarılı yedek ' + gunMetin + ' alındı! ',
          '⚠ Last successful backup was ' + gunMetin + '! ',
          '⚠ Последняя успешная копия: ' + gunMetin + '! '
        ) + metin.split('. ').slice(1).join('. ');
  }
  ozet.className = 'yd-ozet ' + sinif;
  ozet.textContent = metin;
}
/** @param {unknown} t */
export function yedekDurumGun(t) {
  document.querySelectorAll('#yd-grid .yd-gun').forEach(b => b.classList.toggle('sec', b.dataset.t === t));
  const l = _YD.gunler[t],
    el = document.getElementById('yd-detay');
  if (!el) return;
  const ad = new Date(t + 'T12:00:00').toLocaleDateString(LC(), { day: 'numeric', month: 'long', weekday: 'long' });
  if (!l) {
    el.textContent =
      ad +
      ': ' +
      (t === bugunTarih()
        ? L3(
            'bugünkü yedek henüz alınmadı.',
            "today's backup has not been taken yet.",
            'сегодняшняя копия ещё не создана.'
          )
        : L3('bu gün yedek alınmadı.', 'no backup was taken this day.', 'в этот день копия не создана.'));
    return;
  }
  el.textContent =
    ad +
    ': ' +
    l
      .map(
        x =>
          (x.durum === 'ok'
            ? x.eski
              ? L3(
                  '◐ eski yöntemle alındı, eksik veri olabilir',
                  '◐ taken with the old method, data may be incomplete',
                  '◐ создана по старому методу, данные могут быть неполными'
                )
              : L3('✓ başarılı', '✓ successful', '✓ успешно')
            : x.durum === 'hata'
              ? L3('✕ başarısız', '✕ failed', '✕ ошибка')
              : L3('⏳ sürüyor', '⏳ in progress', '⏳ выполняется')) +
          ' (' +
          x.saat +
          ', ' +
          x.tur +
          ')'
      )
      .join(' · ');
}
