#!/usr/bin/env python3
"""Firestore günlük yedeği: yetkili (servis hesabı) okuma, sayfalama, tüm koleksiyonlar.
Çıktı düz JSON olarak YEDEK_CIKTI yoluna yazılır (depoya DEĞİL; şifreleme iş akışında yapılır).
Hata ya da boş sonuç = sıfır olmayan çıkış kodu (Actions kırmızı olur).
Ek kontrol (yedek yine yazılır, ama iş akışı sonunda KIRMIZI biter): herhangi bir koleksiyon okunamazsa, ya da
bir koleksiyonun kayıt sayısı bir önceki yedeğe göre %20'den fazla düşerse. Kayıt sayıları backups/ozet.json'a yazılır
(yalnızca koleksiyon adı + sayı, kişisel veri yok)."""
import json, os, sys, datetime, urllib.request, urllib.parse, urllib.error

PROJE = os.environ.get('PROJECT_ID', 'canirinastudio')
TABAN = os.environ.get('FIRESTORE_TABAN', f'https://firestore.googleapis.com/v1/projects/{PROJE}/databases/(default)/documents')
KOLEKSIYONLAR = ['ogrenciler', 'siniflar', 'odemeler', 'ozelOgrenciler', 'ozelPaketler', 'ozelSeanslar', 'egitmenler',
                 'tatiller', 'videoSiniflar', 'yoklamalar', 'gider_ayarlari', 'ayarlar', 'ogrenciGecmisi',
                 'sinifGecmisi', 'onay_talepleri', 'ogrenci_notlar', 'hata_log',
                 'kayit_basvurulari', 'kayit_linkleri', 'yoneticiler', 'asistan_hesaplar', 'yoklama_log', 'sifre_talepleri', 'islem_kayitlari']
# Zorunlu koleksiyonlar: bunlardan biri boşsa yedek geçersiz sayılır
ZORUNLU = ['ogrenciler', 'siniflar', 'odemeler']
DUSUS_ORAN = 0.8   # yeni sayı, öncekinin %80'inin altına inerse uyarı
DUSUS_ASGARI = 5   # önceki sayı bunun altındaysa kıyaslama anlamsız
OZET_YOLU = os.environ.get('YEDEK_OZET', 'backups/ozet.json')
UYARI_YOLU = os.environ.get('YEDEK_UYARI', '')

def dusus_uyarilari(onceki, yeni):
    u = []
    for kol, n in yeni.items():
        if kol not in onceki or kol == 'hata_log': continue  # hata günlüğü sahibi tarafından temizlenebilir
        o = onceki[kol]
        if o >= DUSUS_ASGARI and n < o * DUSUS_ORAN:
            u.append(f"{kol}: {o} → {n} kayıt (düşüş %{round((1 - n / o) * 100)})")
    return u

def ozet_isle(sayilar, bugun):
    """Önceki (bugünden farklı en son) kayıt sayılarıyla kıyaslar, özeti günceller. Uyarı listesi döndürür."""
    try:
        with open(OZET_YOLU, encoding='utf-8') as f: oz = json.load(f)
    except Exception:
        oz = {}
    oncekiGun = sorted(g for g in oz if g < bugun)
    uyarilar = dusus_uyarilari(oz[oncekiGun[-1]], sayilar) if oncekiGun else []
    oz[bugun] = sayilar
    for g in sorted(oz)[:-60]: del oz[g]
    os.makedirs(os.path.dirname(OZET_YOLU) or '.', exist_ok=True)
    with open(OZET_YOLU, 'w', encoding='utf-8') as f: json.dump(oz, f, ensure_ascii=False, indent=1, sort_keys=True)
    return uyarilar
def token_al():
    if os.environ.get('YEDEK_TOKEN'):
        return os.environ['YEDEK_TOKEN']
    from google.oauth2 import service_account
    import google.auth.transport.requests
    kimlik = service_account.Credentials.from_service_account_file(
        os.environ['GOOGLE_APPLICATION_CREDENTIALS'], scopes=['https://www.googleapis.com/auth/datastore'])
    kimlik.refresh(google.auth.transport.requests.Request())
    return kimlik.token

def coz(v):
    if 'stringValue' in v: return v['stringValue']
    if 'integerValue' in v: return int(v['integerValue'])
    if 'doubleValue' in v: return v['doubleValue']
    if 'booleanValue' in v: return v['booleanValue']
    if 'timestampValue' in v: return v['timestampValue']
    if 'nullValue' in v: return None
    if 'arrayValue' in v: return [coz(x) for x in v['arrayValue'].get('values', [])]
    if 'mapValue' in v: return {k: coz(x) for k, x in v['mapValue'].get('fields', {}).items()}
    if 'geoPointValue' in v: return v['geoPointValue']
    if 'referenceValue' in v: return v['referenceValue']
    return None

def koleksiyon_cek(kol, token):
    sonuc, sayfa = [], None
    while True:
        q = {'pageSize': '300'}
        if sayfa: q['pageToken'] = sayfa
        istek = urllib.request.Request(f"{TABAN}/{kol}?{urllib.parse.urlencode(q)}", headers={'Authorization': 'Bearer ' + token})
        with urllib.request.urlopen(istek, timeout=60) as r:
            veri = json.loads(r.read())
        for d in veri.get('documents', []):
            o = {k: coz(v) for k, v in d.get('fields', {}).items()}
            o['id'] = d['name'].split('/')[-1]
            sonuc.append(o)
        sayfa = veri.get('nextPageToken')
        if not sayfa: return sonuc

def main():
    cikti = os.environ.get('YEDEK_CIKTI', 'yedek.json')
    token = token_al()
    yedek = {'tarih': datetime.datetime.utcnow().isoformat(), 'versiyon': 2}
    hatalar = []
    okunamayan = []
    for kol in KOLEKSIYONLAR:
        try:
            yedek[kol] = koleksiyon_cek(kol, token)
            print(f"  {kol}: {len(yedek[kol])} kayıt")
        except urllib.error.HTTPError as e:
            # 404/izin yok: isteğe bağlı koleksiyonlarda uyarı, zorunlularda hata
            print(f"  HATA {kol}: HTTP {e.code}")
            yedek[kol] = []
            okunamayan.append(f"{kol}: HTTP {e.code}")
            if kol in ZORUNLU: hatalar.append(f"{kol}: HTTP {e.code}")
        except Exception as e:
            print(f"  HATA {kol}: {e}")
            yedek[kol] = []
            okunamayan.append(f"{kol}: {e}")
            if kol in ZORUNLU: hatalar.append(f"{kol}: {e}")
    # Jack & Jill: yarismalar + alt koleksiyonu puanlar (yarismalar_puanlar, her kayıtta yarismaId)
    try:
        yedek['yarismalar'] = koleksiyon_cek('yarismalar', token)
        yedek['yarismalar_puanlar'] = []
        for y in yedek['yarismalar']:
            for pz in koleksiyon_cek(f"yarismalar/{y['id']}/puanlar", token):
                pz['yarismaId'] = y['id']; yedek['yarismalar_puanlar'].append(pz)
        print(f"  yarismalar: {len(yedek['yarismalar'])} kayıt, puanlar: {len(yedek['yarismalar_puanlar'])}")
    except Exception as e:
        print(f"  HATA yarismalar: {e}")
        yedek['yarismalar'] = []; yedek['yarismalar_puanlar'] = []
        okunamayan.append(f"yarismalar: {e}")
    for kol in ZORUNLU:
        if not yedek.get(kol) and not any(h.startswith(kol) for h in hatalar):
            hatalar.append(f"{kol}: 0 kayıt döndü")
    if hatalar:
        print("YEDEK GEÇERSİZ: " + "; ".join(hatalar), file=sys.stderr)
        sys.exit(1)
    with open(cikti, 'w', encoding='utf-8') as f:
        json.dump(yedek, f, ensure_ascii=False)
    print(f"Yedek hazır: {cikti}")
    sayilar = {k: len(yedek[k]) for k in KOLEKSIYONLAR + ['yarismalar', 'yarismalar_puanlar']}
    uyarilar = ['Okunamayan koleksiyon — ' + x for x in okunamayan]
    uyarilar += ['Kayıt sayısı düştü — ' + x for x in ozet_isle(sayilar, datetime.datetime.utcnow().strftime('%Y-%m-%d'))]
    if uyarilar:
        print("UYARI (yedek yazıldı ama EKSİK olabilir): " + "; ".join(uyarilar), file=sys.stderr)
        if UYARI_YOLU:
            with open(UYARI_YOLU, 'w', encoding='utf-8') as f: f.write("\n".join(uyarilar))

if __name__ == '__main__':
    main()
