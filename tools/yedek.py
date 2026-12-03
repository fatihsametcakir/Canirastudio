#!/usr/bin/env python3
"""Firestore günlük yedeği: yetkili (servis hesabı) okuma, sayfalama, tüm koleksiyonlar.
Çıktı düz JSON olarak YEDEK_CIKTI yoluna yazılır (depoya DEĞİL; şifreleme iş akışında yapılır).
Hata ya da boş sonuç = sıfır olmayan çıkış kodu (Actions kırmızı olur)."""
import json, os, sys, datetime, urllib.request, urllib.parse, urllib.error

PROJE = os.environ.get('PROJECT_ID', 'canirinastudio')
TABAN = os.environ.get('FIRESTORE_TABAN', f'https://firestore.googleapis.com/v1/projects/{PROJE}/databases/(default)/documents')
KOLEKSIYONLAR = ['ogrenciler', 'siniflar', 'odemeler', 'ozelOgrenciler', 'ozelPaketler', 'ozelSeanslar', 'egitmenler',
                 'tatiller', 'videoSiniflar', 'yoklamalar', 'gider_ayarlari', 'ayarlar', 'ogrenciGecmisi',
                 'sinifGecmisi', 'onay_talepleri', 'ogrenci_notlar']
# Zorunlu koleksiyonlar: bunlardan biri boşsa yedek geçersiz sayılır
ZORUNLU = ['ogrenciler', 'siniflar', 'odemeler']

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
    for kol in KOLEKSIYONLAR:
        try:
            yedek[kol] = koleksiyon_cek(kol, token)
            print(f"  {kol}: {len(yedek[kol])} kayıt")
        except urllib.error.HTTPError as e:
            # 404/izin yok: isteğe bağlı koleksiyonlarda uyarı, zorunlularda hata
            print(f"  HATA {kol}: HTTP {e.code}")
            yedek[kol] = []
            if kol in ZORUNLU: hatalar.append(f"{kol}: HTTP {e.code}")
        except Exception as e:
            print(f"  HATA {kol}: {e}")
            yedek[kol] = []
            if kol in ZORUNLU: hatalar.append(f"{kol}: {e}")
    for kol in ZORUNLU:
        if not yedek.get(kol) and not any(h.startswith(kol) for h in hatalar):
            hatalar.append(f"{kol}: 0 kayıt döndü")
    if hatalar:
        print("YEDEK GEÇERSİZ: " + "; ".join(hatalar), file=sys.stderr)
        sys.exit(1)
    with open(cikti, 'w', encoding='utf-8') as f:
        json.dump(yedek, f, ensure_ascii=False)
    print(f"Yedek hazır: {cikti}")

if __name__ == '__main__':
    main()
