#!/usr/bin/env python3
"""Canlı Firestore verisini TEST projesine (caniratest) birebir kopyalar.
Önce yedek.py ile canlıdan okunan düz yedek (YEDEK_CIKTI) kullanılır; test'teki aynı koleksiyonlar SİLİNİP yerine yazılır.
Kopyalanmayanlar: yoneticiler (test girişi/yetkileri bozulmasın), asistan_hesaplar (şifre özetleri), hata_log.
Yetki: canlı servis hesabının caniratest projesinde 'Cloud Datastore User' rolü olmalı (tek seferlik IAM)."""
import json, os, sys, urllib.request, urllib.error
HEDEF = os.environ.get('HEDEF_PROJE', 'caniratest')
TABAN = f'https://firestore.googleapis.com/v1/projects/{HEDEF}/databases/(default)/documents'
ATLA = {'yoneticiler', 'asistan_hesaplar', 'hata_log', 'tarih', 'versiyon'}

def token_al():
    from google.oauth2 import service_account
    import google.auth.transport.requests
    k = service_account.Credentials.from_service_account_file(
        os.environ['GOOGLE_APPLICATION_CREDENTIALS'], scopes=['https://www.googleapis.com/auth/datastore'])
    k.refresh(google.auth.transport.requests.Request()); return k.token

def kodla(v):
    if v is None: return {'nullValue': None}
    if isinstance(v, bool): return {'booleanValue': v}
    if isinstance(v, int): return {'integerValue': str(v)}
    if isinstance(v, float): return {'doubleValue': v}
    if isinstance(v, str): return {'stringValue': v}
    if isinstance(v, list): return {'arrayValue': {'values': [kodla(x) for x in v]}}
    if isinstance(v, dict): return {'mapValue': {'fields': {k: kodla(x) for k, x in v.items()}}}
    return {'stringValue': str(v)}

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

def main():
    yedek = json.load(open(os.environ.get('YEDEK_CIKTI', 'yedek.json'), encoding='utf-8'))
    token = token_al()
    ana = f'projects/{HEDEF}/databases/(default)/documents'
    for kol, kayitlar in yedek.items():
        if kol in ATLA or not isinstance(kayitlar, list): continue
        silinecek = mevcut_idler(kol, token)
        for p in parca(silinecek): istek(':commit', {'writes': [{'delete': n} for n in p]}, token)
        yazilacak = [{'update': {'name': f"{ana}/{kol}/{o['id']}", 'fields': {k: kodla(v) for k, v in o.items() if k != 'id'}}} for o in kayitlar if o.get('id')]
        for p in parca(yazilacak): istek(':commit', {'writes': p}, token)
        print(f"  {kol}: {len(silinecek)} silindi, {len(yazilacak)} yazıldı")
    print('Test verisi canlıyla eşitlendi.')

if __name__ == '__main__': main()
