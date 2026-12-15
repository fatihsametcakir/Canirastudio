#!/usr/bin/env python3
"""TEK SEFERLİK: kayıt tarihi alanı (`kayitTarihi`) olmayan öğrencilere Firestore oluşturma zamanını yazar (yalnızca bu alan; updateMask).
Başka hiçbir alana dokunmaz; zaten dolu olanı değiştirmez. Çalıştırma: Actions → 'Öğrenci Kayıt Tarihlerini Doldur'.
KURU=1 ise yalnızca sayı yazar, değişiklik yapmaz."""
import json, os, urllib.request
PROJE = os.environ['PROJECT_ID']
KURU = os.environ.get('KURU') == '1'
TABAN = f'https://firestore.googleapis.com/v1/projects/{PROJE}/databases/(default)/documents'
def token():
    from google.oauth2 import service_account
    import google.auth.transport.requests
    k = service_account.Credentials.from_service_account_file(os.environ['GOOGLE_APPLICATION_CREDENTIALS'], scopes=['https://www.googleapis.com/auth/datastore'])
    k.refresh(google.auth.transport.requests.Request()); return k.token
def main():
    t = token(); hepsi, sayfa = [], None
    while True:
        u = f"{TABAN}/ogrenciler?pageSize=300" + (f"&pageToken={sayfa}" if sayfa else '')
        with urllib.request.urlopen(urllib.request.Request(u, headers={'Authorization': 'Bearer ' + t}), timeout=60) as x: v = json.loads(x.read())
        hepsi += v.get('documents', []); sayfa = v.get('nextPageToken')
        if not sayfa: break
    eksik = [d for d in hepsi if 'kayitTarihi' not in d.get('fields', {}) and d.get('createTime')]
    print(f'{len(hepsi)} öğrenci, kayıt tarihi eksik: {len(eksik)}')
    if KURU: return
    for i in range(0, len(eksik), 200):
        yazilar = [{'update': {'name': d['name'], 'fields': {'kayitTarihi': {'stringValue': d['createTime']}}},
                    'updateMask': {'fieldPaths': ['kayitTarihi']}} for d in eksik[i:i+200]]
        r = urllib.request.Request(TABAN + ':commit', data=json.dumps({'writes': yazilar}).encode(), method='POST',
            headers={'Authorization': 'Bearer ' + t, 'Content-Type': 'application/json'})
        urllib.request.urlopen(r, timeout=120).read()
    print('Tamamlandı.')
if __name__ == '__main__': main()
