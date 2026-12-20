#!/usr/bin/env python3
"""Jack & Jill verisini eski yarışma projesinden (bachata-jj) stüdyo veritabanına taşır: yarismalar + alt koleksiyon puanlar.
Kaynak: bachata-jj, herkese açık REST (API anahtarı, yalnızca OKUMA; kaynak değişmez, silinmez). Hedef: HEDEF_PROJE (caniratest | canirinastudio), servis hesabıyla yazılır.
Aynı kimlikli belge varsa üzerine yazılır (tekrar çalıştırmak güvenli); hedefte başka belge SİLİNMEZ. Sonda kaynak/hedef sayıları karşılaştırılır, fark varsa çıkış kodu 1."""
import json, os, sys, urllib.request, urllib.error
KAYNAK = 'projects/bachata-jj/databases/(default)/documents'
KAYNAK_TABAN = 'https://firestore.googleapis.com/v1/' + KAYNAK
KAYNAK_KEY = 'AIzaSyAjokbemkbr7o-2UEk_2ICAioSKmpq9d6o'
HEDEF = os.environ.get('HEDEF_PROJE', 'caniratest')
ANA = f'projects/{HEDEF}/databases/(default)/documents'
TABAN = 'https://firestore.googleapis.com/v1/' + ANA

def token_al():
    from google.oauth2 import service_account
    import google.auth.transport.requests
    k = service_account.Credentials.from_service_account_file(
        os.environ['GOOGLE_APPLICATION_CREDENTIALS'], scopes=['https://www.googleapis.com/auth/datastore'])
    k.refresh(google.auth.transport.requests.Request()); return k.token

def liste(taban, yol, token=None, key=None):
    sonuc, sayfa = [], None
    while True:
        url = f"{taban}/{yol}?pageSize=300" + (f"&key={key}" if key else '') + (f"&pageToken={sayfa}" if sayfa else '')
        r = urllib.request.Request(url, headers={'Authorization': 'Bearer ' + token} if token else {})
        try:
            with urllib.request.urlopen(r, timeout=60) as x: v = json.loads(x.read())
        except urllib.error.HTTPError as e:
            if e.code == 404: return sonuc
            raise
        sonuc += v.get('documents', [])
        sayfa = v.get('nextPageToken')
        if not sayfa: return sonuc

def yaz(belgeler, token):
    for i in range(0, len(belgeler), 100):
        govde = {'writes': [{'update': b} for b in belgeler[i:i + 100]]}
        r = urllib.request.Request(TABAN + ':commit', data=json.dumps(govde).encode(), method='POST',
            headers={'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json'})
        with urllib.request.urlopen(r, timeout=120) as x: x.read()

def main():
    token = token_al()
    yarismalar = liste(KAYNAK_TABAN, 'yarismalar', key=KAYNAK_KEY)
    if not yarismalar: print('Kaynakta yarışma yok; yapılacak bir şey yok.'); return
    yazilacak, puan_say = [], 0
    for y in yarismalar:
        yid = y['name'].split('/')[-1]
        yazilacak.append({'name': f"{ANA}/yarismalar/{yid}", 'fields': y.get('fields', {})})
        for pz in liste(KAYNAK_TABAN, f'yarismalar/{yid}/puanlar', key=KAYNAK_KEY):
            puan_say += 1
            yazilacak.append({'name': f"{ANA}/yarismalar/{yid}/puanlar/{pz['name'].split('/')[-1]}", 'fields': pz.get('fields', {})})
    yaz(yazilacak, token)
    print(f"Kaynak: {len(yarismalar)} yarışma, {puan_say} puan kaydı → hedef {HEDEF}")
    hy = liste(TABAN, 'yarismalar', token=token)
    hp = sum(len(liste(TABAN, f"yarismalar/{d['name'].split('/')[-1]}/puanlar", token=token)) for d in hy)
    print(f"Hedefte şimdi: {len(hy)} yarışma, {hp} puan kaydı")
    if len(hy) < len(yarismalar) or hp < puan_say:
        print('HATA: hedefte eksik kayıt var', file=sys.stderr); sys.exit(1)
    print('Taşıma tamam. Kaynak (bachata-jj) olduğu gibi duruyor.')

if __name__ == '__main__':
    try: main()
    except urllib.error.HTTPError as e:
        print('HATA', e.code, e.url.split('?')[0]); print(e.read().decode()[:600]); sys.exit(1)
