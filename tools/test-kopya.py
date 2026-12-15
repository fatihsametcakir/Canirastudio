#!/usr/bin/env python3
"""Canlı Firestore verisini TEST projesine (caniratest) birebir kopyalar.
Canlıdan belgeler HAM alanlarıyla (tarih/sayı türleri aynen) okunur; test'teki aynı koleksiyonlar SİLİNİP yerine yazılır.
Öğrenci kayıt tarihi (Firestore oluşturma zamanı) taşınamaz; `_ctKopya` alanına yazılır, test.html bunu okur (tools/test-yamalari/99q).
Kopyalanmayanlar: yoneticiler (test girişi/yetkileri bozulmasın), asistan_hesaplar (şifre özetleri), hata_log.
Yetki: canlı servis hesabının caniratest projesinde 'Cloud Datastore User' rolü olmalı (tek seferlik IAM)."""
import json, os, sys, urllib.request, urllib.error
HEDEF = os.environ.get('HEDEF_PROJE', 'caniratest')
TABAN = f'https://firestore.googleapis.com/v1/projects/{HEDEF}/databases/(default)/documents'

def token_al():
    from google.oauth2 import service_account
    import google.auth.transport.requests
    k = service_account.Credentials.from_service_account_file(
        os.environ['GOOGLE_APPLICATION_CREDENTIALS'], scopes=['https://www.googleapis.com/auth/datastore'])
    k.refresh(google.auth.transport.requests.Request()); return k.token

def istek(yol, govde, token):
    r = urllib.request.Request(TABAN + yol, data=json.dumps(govde).encode(), method='POST',
        headers={'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json'})
    with urllib.request.urlopen(r, timeout=120) as x: return json.loads(x.read())

def mevcut_idler(kol, token):
    idler, sayfa = [], None
    while True:
        url = f"{TABAN}/{kol}?pageSize=300&mask.fieldPaths=_x" + (f"&pageToken={sayfa}" if sayfa else '')
        r = urllib.request.Request(url, headers={'Authorization': 'Bearer ' + token})
        with urllib.request.urlopen(r, timeout=60) as x: v = json.loads(x.read())
        idler += [d['name'] for d in v.get('documents', [])]
        sayfa = v.get('nextPageToken')
        if not sayfa: return idler

def parca(liste, n=200):
    for i in range(0, len(liste), n): yield liste[i:i + n]

KAYNAK = os.environ.get('KAYNAK_PROJE', 'canirinastudio')
KAYNAK_TABAN = f'https://firestore.googleapis.com/v1/projects/{KAYNAK}/databases/(default)/documents'
KOLEKSIYONLAR = ['ogrenciler', 'siniflar', 'odemeler', 'ozelOgrenciler', 'ozelPaketler', 'ozelSeanslar', 'egitmenler',
                 'tatiller', 'videoSiniflar', 'yoklamalar', 'gider_ayarlari', 'ayarlar', 'ogrenciGecmisi',
                 'sinifGecmisi', 'onay_talepleri', 'ogrenci_notlar', 'kayit_basvurulari', 'kayit_linkleri', 'yoklama_log']

def canli_oku(kol, token):
    """Belgeleri HAM alanlarıyla okur (tarih/sayı türleri aynen kalır); oluşturma zamanı _ctKopya alanına eklenir."""
    sonuc, sayfa = [], None
    while True:
        url = f"{KAYNAK_TABAN}/{kol}?pageSize=300" + (f"&pageToken={sayfa}" if sayfa else '')
        r = urllib.request.Request(url, headers={'Authorization': 'Bearer ' + token})
        with urllib.request.urlopen(r, timeout=60) as x: v = json.loads(x.read())
        for d in v.get('documents', []):
            f = dict(d.get('fields', {}))
            if kol == 'ogrenciler' and d.get('createTime'):
                f['_ctKopya'] = {'timestampValue': d['createTime']}
            sonuc.append((d['name'].split('/')[-1], f))
        sayfa = v.get('nextPageToken')
        if not sayfa: return sonuc

def main():
    token = token_al()
    ana = f'projects/{HEDEF}/databases/(default)/documents'
    for kol in KOLEKSIYONLAR:
        try: belgeler = canli_oku(kol, token)
        except urllib.error.HTTPError as e:
            if e.code == 404: belgeler = []
            else: raise
        if kol in ('ogrenciler', 'siniflar', 'odemeler') and not belgeler:
            sys.exit(f'{kol} canlıda boş döndü; test verisi silinmedi.')
        silinecek = mevcut_idler(kol, token)
        for p in parca(silinecek): istek(':commit', {'writes': [{'delete': n} for n in p]}, token)
        yazilacak = [{'update': {'name': f"{ana}/{kol}/{i}", 'fields': f}} for i, f in belgeler]
        for p in parca(yazilacak): istek(':commit', {'writes': p}, token)
        print(f"  {kol}: {len(silinecek)} silindi, {len(yazilacak)} yazıldı")
    print('Test verisi canlıyla eşitlendi.')

if __name__ == '__main__':
    try: main()
    except urllib.error.HTTPError as e:
        print('HATA', e.code, e.url.split('?')[0]); print(e.read().decode()[:600]); sys.exit(1)
