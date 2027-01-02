// Açılır kartların ortak hareketi grafik işlemcisinde. (Fatih 31 Aralık 12:45)
// Eskiden kutunun YÜKSEKLİĞİ her karede değişiyordu, telefon her karede bütün sayfayı yeniden diziyordu (layout animation).
// Artık sayfa bir kez dizilir; ilk ve son yerler ölçülür, aradaki yol yalnız kaydırma ve saydamlıkla oynar (teknik adı: FLIP + compositor animation):
//  · açılan/kapanan parça: kutusu yukarı, içindekiler aynı oranda aşağı kayar; görünen alt kenar iner ya da çıkar, içerik yerinden oynamaz
//  · alttaki kartlar kayar
//  · dışını saran çerçeveler: kendi çizimi geçici gizlenir, yerine arkaya iki parça (sabit üst + kayan alt) konur; köşe ve kenar bozulmaz
//  · sayfa kaydırması gerekiyorsa sayfa son yerine alınır, farkı kaydırmayla kapatılır

/** @typedef {{ ac?: any[], kapa?: any[], uzat?: [any, number][], ust?: any, y0?: number, sirali?: boolean, genel?: { l: any[], ust?: any } }} KartIstegi */
const AC = { duration: 340, easing: 'cubic-bezier(.22,.8,.2,1)' },
  KAPA = { duration: 260, easing: 'cubic-bezier(.4,0,.2,1)' },
  KAY = { duration: 420, easing: 'cubic-bezier(.215,.61,.355,1)' };
const ADIM = 38;
/** @type {Required<Pick<KartIstegi, 'ac' | 'kapa' | 'uzat'>> & KartIstegi} */
let sira = { ac: [], kapa: [], uzat: [] };
/** @type {{ l: any[], ust?: any }[]} */
let genel = [];
let bekle = 0;
/** @type {(() => void) | null} */
let suren = null;
/** @type {any[]} */
let hayaletler = [];
/** Sayfa kart başlığına kayarken üst çubuk da aynı sürede solar (ust-cubuk.js) */
export let kaymaBitis = 0;

/** Aynı dokunuşta gelen açılış ve kapanışlar tek harekette birleşir; ekran boyanmadan başlar
 * @param {KartIstegi} i */
export function kartOynat(i) {
  sira.ac.push(...(i.ac || []));
  sira.kapa.push(...(i.kapa || []));
  sira.uzat.push(...(i.uzat || []));
  if (i.kapa) hayaletler.push(...i.kapa);
  if (i.ust) sira.ust = i.ust;
  if (i.sirali) sira.sirali = true;
  if (i.genel) genel.push(i.genel);
  if (i.y0 !== undefined && sira.y0 === undefined) sira.y0 = i.y0;
  if (!bekle) bekle = requestAnimationFrame(basla);
}
/** Süren hareket varsa hemen son haline getirir (ölçüm yapmadan önce) */
export function kartBitir() {
  if (suren) suren();
}
/** @param {HTMLElement} el */
const kaydiricisi = el => {
  const d = el.closest('#drawer');
  if (!d) return document.scrollingElement || document.documentElement;
  for (let p = el.parentElement; p && p !== d; p = p.parentElement)
    if (/auto|scroll/.test(getComputedStyle(p).overflowY)) return p;
  return d;
};
/** @param {string} v */
const px = v => parseFloat(v) || 0;
/** @param {string} c */
const saydam = c => c === 'transparent' || /(,\s*0|\/\s*0)\)$/.test(c);
/** @param {CSSStyleDeclaration} cs */
function cerceveliMi(cs) {
  return (
    !saydam(cs.backgroundColor) ||
    cs.backgroundImage !== 'none' ||
    cs.boxShadow !== 'none' ||
    ['Top', 'Right', 'Bottom', 'Left'].some(k => px(cs['border' + k + 'Width']) && !saydam(cs['border' + k + 'Color']))
  );
}
function basla() {
  if (!document.getElementById('gk-stil')) {
    const st = document.createElement('style');
    st.id = 'gk-stil';
    st.textContent = '[data-gk-yok]{display:none!important}[data-gk-sus]{visibility:hidden!important}';
    document.head.appendChild(st);
  }
  const is = sira;
  bekle = 0;
  sira = { ac: [], kapa: [], uzat: [] };
  // Kendi açılışı olan kart (__acAnim) genel açılışla ikinci kez canlanmaz
  genel.forEach(g => {
    const l = g.l.filter(e => {
      for (let p = e; p; p = p.parentElement) if (p.__acAnim) return false;
      return e.isConnected;
    });
    is.ac.push(...l);
    if (l.length && g.ust && !is.ust) is.ust = g.ust;
  });
  genel = [];
  kartBitir();
  /** @param {HTMLElement[]} l */
  const canli = l => [...new Set(l)].filter((e, i, a) => e.isConnected && !a.some(x => x !== e && x.contains(e)));
  const ac = canli(is.ac),
    kapa = canli(is.kapa),
    uzat = is.uzat.filter(u => u[0].isConnected),
    ilk = ac[0] || kapa[0] || (uzat[0] && uzat[0][0]) || (is.ust && is.ust.isConnected ? is.ust : null);
  const hayalet = hayaletler;
  hayaletler = [];
  const son = () => hayalet.forEach(g => g.remove());
  if (!ilk) return son();
  try {
    oynat(ac, kapa, uzat, is, ilk, son);
  } catch (e) {
    kartBitir();
    son();
  }
}
/** @param {HTMLElement[]} ac @param {HTMLElement[]} kapa @param {{ ac: HTMLElement[], kapa: HTMLElement[], uzat: ((HTMLElement | number)[])[], ust?: HTMLElement, y0?: number, sirali?: boolean }} is @param {HTMLElement} ilk @param {Function} son */
function oynat(ac, kapa, uzat, is, ilk, son) {
  const kok = ilk.closest('.page') || kaydiricisi(ilk),
    sc = kaydiricisi(ilk),
    sayfaMi = kok !== sc,
    vh = innerHeight;
  /** @param {HTMLElement} e */
  const ic = e => kok.contains(e);
  ac = ac.filter(ic);
  kapa = kapa.filter(ic);
  uzat = uzat.filter((/** @type {any[]} */ u) => ic(u[0]));
  // Etkilenen kapsayıcılar: parçalardan sayfaya kadar
  const kap = new Set();
  [
    ...ac,
    ...kapa,
    ...uzat.map((/** @type {(HTMLElement | number)[]} */ u) => u[0]),
    ...(is.ust && ic(is.ust) ? [is.ust] : [])
  ].forEach(e => {
    for (let p = e.parentElement; p; p = p.parentElement) {
      if (![...ac, ...kapa].some(x => x.contains(p))) kap.add(p);
      if (p === kok) break;
    }
  });
  uzat.forEach((/** @type {(HTMLElement | number)[]} */ u) => kap.add(u[0]));
  // Ölçüm: aynı sayfa üç halde dizilir (hareket sırasındaki, ilk, son); arada boyanmaz
  const olc = () => {
    const m = new Map(),
      k = kok.getBoundingClientRect();
    m.set(kok, { t: 0, l: 0, h: k.height, w: k.width });
    kap.forEach(p => {
      for (const e of [p, ...p.children])
        if (!m.has(e)) {
          const r = e.getBoundingClientRect();
          m.set(e, { t: r.top - k.top, l: r.left - k.left, h: r.height, w: r.width });
        }
    });
    return Object.assign(m, { mx: Math.max(0, sc.scrollHeight - sc.clientHeight), kt: k.top + sc.scrollTop });
  };
  const y = sc.scrollTop,
    y0 = is.y0 === undefined ? y : is.y0;
  /** @param {HTMLElement[]} l @param {boolean} v */
  const gizle = (l, v) => l.forEach(e => (v ? e.setAttribute('data-gk-yok', '') : e.removeAttribute('data-gk-yok')));
  const L = olc();
  let S = L,
    E = L;
  if (ac.length || uzat.length) {
    gizle(ac, true);
    const eski = uzat.map(([e, h]) => {
      const s = e.getAttribute('style');
      e.setAttribute('style', (s ? s + ';' : '') + `box-sizing:border-box!important;height:${h}px!important`);
      return [e, s];
    });
    S = olc();
    eski.forEach(([e, s]) => (s === null ? e.removeAttribute('style') : e.setAttribute('style', s)));
    gizle(ac, false);
  }
  if (kapa.length) {
    gizle(kapa, true);
    E = olc();
    gizle(kapa, false);
  }
  // Sayfanın son kaydırma yeri
  let y1 = Math.min(y, E.mx);
  if (is.ust && ic(is.ust)) {
    const tb = document.querySelector('.topbar'),
      off = (tb ? tb.getBoundingClientRect().bottom : 60) + 8;
    y1 = Math.max(0, Math.min(E.mx, E.kt + (E.get(is.ust) || { t: 0 }).t - off));
    if (Math.abs(y1 - y0) < 4) y1 = Math.min(y0, E.mx);
  }
  if (Math.abs(sc.scrollTop - y1) > 0.5) sc.scrollTo({ top: y1, left: 0, behavior: 'instant' });
  else if (sc.scrollTop !== y) sc.scrollTop = y;
  const kay = sayfaMi ? sc.scrollTop - y0 : 0;
  /** @type {Animation[]} */
  const an = [];
  /** @type {(() => any)[]} */
  const geri = [];
  const zaman = ac.length || !kapa.length ? (ac.length ? AC : { ...KAPA, duration: uzat.length ? 300 : 260 }) : KAPA;
  /** @param {any} e @param {Keyframe[]} kf @param {any} z */
  const oyna = (e, kf, z) => {
    const a = e.animate(kf, { fill: 'both', ...z });
    an.push(a);
    return a;
  };
  /** @param {HTMLElement} e @param {number} a @param {number} b */
  const kayd = (e, a, b) =>
    (Math.abs(a) > 0.2 || Math.abs(b) > 0.2) && oyna(e, [{ translate: `0 ${a}px` }, { translate: `0 ${b}px` }], zaman);
  /** @param {HTMLElement} e @param {string} s */
  const ekle = (e, s) => {
    const o = e.getAttribute('style'),
      ara = (o ? o.replace(/;?\s*$/, ';') : '') + 'transition:none!important', // gizlenen çerçeve kendi renk geçişini oynatmasın
      yeni = ara + ';' + s;
    e.setAttribute('style', yeni);
    geri.push(() => {
      // hareket sürerken başkası stili değiştirdiyse yalnız bizim eklediğimiz çıkarılır
      const ayni = e.getAttribute('style') === yeni;
      if (ayni) e.setAttribute('style', ara);
      else s.split(';').forEach(x => x && e.style.removeProperty(x.split(':')[0]));
      return () => {
        if (!ayni) e.style.removeProperty('transition');
        else if (o === null) e.removeAttribute('style');
        else e.setAttribute('style', o);
      };
    });
  };
  // Her öğenin kapsayıcısına göre kayması: [ilk, son]
  const fark = new Map([[kok, [0, 0]]]),
    parca = new Set([...ac, ...kapa]);
  kap.forEach(p => {
    /** @param {Map<any, any>} M @param {HTMLElement} e */
    const goreli = (M, e) => M.get(e).t - M.get(p).t;
    let s = 0,
      z = 0;
    for (const e of p.children) {
      const l = L.get(e);
      if (!l || e.hasAttribute('data-gk')) continue;
      if (parca.has(e)) {
        fark.set(e, [s, z]);
        if (ac.includes(e)) s -= l.h;
        else z -= l.h;
      } else if (l.h || l.w) {
        s = goreli(S, e) - goreli(L, e);
        z = goreli(E, e) - goreli(L, e);
        fark.set(e, [s, z]);
      }
    }
  });
  /** @param {HTMLElement} e @param {number} k */
  const toplam = (e, k) => {
    let t = 0;
    for (let p = e; p && p !== kok; p = p.parentElement) t += (fark.get(p) || [0, 0])[k];
    return t;
  };
  // Ekranda hiç görünmeyecek olanlar canlandırılmaz
  const ust = -kok.getBoundingClientRect().top - Math.abs(kay) - 60,
    alt = ust + vh + 2 * Math.abs(kay) + 120;
  /** @param {HTMLElement} e */
  const gorunur = e => {
    const l = L.get(e),
      a = l.t + Math.min(0, toplam(e, 0), toplam(e, 1)),
      b = l.t + l.h + Math.max(0, toplam(e, 0), toplam(e, 1));
    return b > ust && a < alt;
  };
  // Parçaların içindekilerin yeri animasyonlar başlamadan okunur
  const kt = kok.getBoundingClientRect().top,
    icerik = new Map(
      [...parca].map(e => [
        e,
        [...e.children].map(c => {
          const q = c.getBoundingClientRect();
          return [c, q.bottom - kt > ust && q.top - kt < alt];
        })
      ])
    );
  fark.forEach(([a, b], e) => {
    if (e !== kok && !parca.has(e) && gorunur(e)) kayd(e, a, b);
  });
  // Açılan ve kapanan parçalar
  parca.forEach(e => {
    const l = L.get(e),
      acilir = ac.includes(e),
      [a, b] = fark.get(e) || [0, 0],
      cs = getComputedStyle(e);
    // Parçanın dış boşluğu da kapanır: kırpma, saran çerçevenin alt kenarıyla birlikte ilerler
    const u = e.parentElement,
      tek = [...u.children].filter(x => parca.has(x)).length === 1,
      yol = tek && u !== kok ? Math.max(l.h, Math.abs(S.get(u).h - E.get(u).h)) : l.h;
    const yazi = [...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim()),
      satir = /table|inline|contents/.test(cs.display);
    // Kendi çerçevesiyle sırayla belirecek parçalar yerinde durur; belirmeleri aşağıda (girsin)
    if (is.sirali && acilir) return;
    oyna(e, acilir ? [{ opacity: 0 }, { opacity: cs.opacity }] : [{ opacity: cs.opacity }, { opacity: 0 }], zaman);
    if (yazi || satir) kayd(e, a, b);
    else {
      ekle(e, 'overflow:hidden!important');
      kayd(e, acilir ? a - yol : a, acilir ? b : b - yol);
      for (const [c, gor] of icerik.get(e) || []) {
        if (gor) oyna(c, [{ translate: `0 ${acilir ? yol : 0}px` }, { translate: `0 ${acilir ? 0 : yol}px` }], zaman);
        else {
          c.setAttribute('data-gk-sus', '');
          geri.push(() => c.removeAttribute('data-gk-sus'));
        }
      }
    }
  });
  // Çerçeveler
  const kutu = document.createElement('div');
  kutu.setAttribute('data-gk', '');
  kutu.setAttribute('aria-hidden', 'true');
  const cerceve = [];
  for (const e of [...kap, ...parca]) {
    if (e === kok || (is.sirali && ac.includes(e))) continue;
    const l = L.get(e),
      cs = getComputedStyle(e);
    if (!cerceveliMi(cs)) continue;
    let der = 0;
    for (let p = e; p !== kok; p = p.parentElement) der++;
    const p0 = parca.has(e),
      acilir = ac.includes(e);
    const hS = p0 ? (acilir ? 0 : l.h) : S.get(e).h,
      hE = p0 ? (acilir ? l.h : 0) : E.get(e).h;
    cerceve.push({ e, l, cs, der, hS, hE, p0, acilir });
  }
  cerceve.sort((a, b) => b.der - a.der); // içten dışa: içinde parçalı çerçeve olan bütün dış çerçeveler de arkaya alınır
  const cizilen = [];
  cerceve.forEach(c => {
    if (Math.abs(c.hS - c.l.h) > 0.5 || Math.abs(c.hE - c.l.h) > 0.5 || cizilen.some(x => c.e.contains(x.e)))
      cizilen.push(c);
  });
  cizilen.reverse().forEach(({ e, l, cs, hS, hE, p0, acilir }) => {
    const a = toplam(e, 0),
      b = toplam(e, 1),
      bol = Math.min(hS, hE, l.h) / 2,
      H = Math.max(hS, hE, l.h),
      M = 34;
    let op = 1;
    for (let p = e; p && p !== kok; p = p.parentElement) op *= p === e && p0 ? 1 : px(getComputedStyle(p).opacity);
    /** @param {number} u */
    const kopya = u =>
      `position:absolute;left:${M}px;top:${u}px;width:${l.w}px;height:${H}px;box-sizing:border-box;background:${cs.background};border-style:${cs.borderStyle};border-width:${cs.borderWidth};border-color:${cs.borderColor};border-radius:${cs.borderRadius};box-shadow:${cs.boxShadow};${cs.getPropertyValue('corner-shape') ? `corner-shape:${cs.getPropertyValue('corner-shape')};` : ''}`;
    /** @param {number} t @param {number} h @param {number} u @param {number} x0 @param {number} x1 */
    const parcaKoy = (t, h, u, x0, x1) => {
      const d = document.createElement('div'),
        i = document.createElement('div');
      d.style.cssText = `position:absolute;left:${l.l - M}px;top:${l.t + t}px;width:${l.w + 2 * M}px;height:${h}px;overflow:hidden;opacity:${op}`;
      i.style.cssText = kopya(u);
      d.appendChild(i);
      kutu.appendChild(d);
      kayd(d, a, b);
      kayd(i, x0, x1);
      if (p0) oyna(d, acilir ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }], zaman);
    };
    if (bol > 0) parcaKoy(-M, M + bol, M, 0, 0);
    parcaKoy(bol, H - bol + M, l.h - H - bol, hS - l.h, hE - l.h);
    ekle(
      e,
      'background:transparent!important;border-color:transparent!important;box-shadow:none!important;backdrop-filter:none!important'
    );
  });
  // Kısalan listede aşağı itilmiş parçalar kendi kutusunun dışına taşar: kesilmesin
  if (uzat.length)
    kap.forEach(p => {
      if (p !== kok && S.get(p).h > L.get(p).h + 0.5 && getComputedStyle(p).overflowY === 'hidden')
        ekle(p, 'overflow:visible!important');
    });
  if (kutu.firstChild) {
    ekle(kok, 'isolation:isolate' + (getComputedStyle(kok).position === 'static' ? ';position:relative' : ''));
    kutu.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;z-index:-1;pointer-events:none;margin:0';
    kok.appendChild(kutu);
    const k = kok.getBoundingClientRect(),
      q = kutu.getBoundingClientRect();
    kutu.style.left = k.left - q.left + 'px';
    kutu.style.top = k.top - q.top + 'px';
  }
  if (Math.abs(kay) > 0.5) {
    oyna(kok, [{ translate: `0 ${kay}px` }, { translate: '0 0' }], is.ust ? KAY : zaman);
    if (is.ust) kaymaBitis = performance.now() + KAY.duration;
  }
  // Açılan parçanın satırları sırayla belirir (eskisiyle aynı süre ve eğri)
  /** @param {HTMLElement[]} l */
  const girsin = l =>
    l.slice(0, 14).forEach((k, i) =>
      k.animate(
        [
          { opacity: 0, transform: 'translateY(-8px)' },
          { opacity: 1, transform: 'none' }
        ],
        { duration: 260, delay: 50 + i * ADIM, easing: AC.easing, fill: 'backwards' }
      )
    );
  if (is.sirali) girsin(ac);
  else
    ac.forEach((/** @type {HTMLElement} */ e) => {
      let k = [...e.children];
      for (let d = 0; d < 3 && k.length === 1 && k[0].children.length; d++) k = [...k[0].children];
      girsin(k);
    });
  let bitti = false;
  const bitir = () => {
    if (bitti) return;
    bitti = true;
    clearTimeout(guvence);
    if (suren === bitir) suren = null;
    son();
    kutu.remove();
    const ikinci = geri.reverse().map(f => f());
    void kok.offsetHeight;
    ikinci.forEach(f => f && f());
    an.forEach(a => a.cancel());
  };
  suren = bitir;
  const guvence = setTimeout(bitir, 1400);
  if (!an.length) return bitir();
  Promise.all(an.map(a => a.finished)).then(bitir, () => {});
}
