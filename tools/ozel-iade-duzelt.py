#!/usr/bin/env python3
"""Onayla iptal edilen özel dersin saati pakete dönmüş, sonra başka bir telefon 'eşitlendi' deyip saati geri almışsa bulur (30 Aralık).
KURU=1: yalnız okur ve sayar. KURU=0: geri alınan saati pakete verir ve öğrenci geçmişine yazar.
Depo ve kayıtlar herkese açık: ad, telefon ya da belge numarası YAZDIRILMAZ."""
import json, os, time, urllib.request, urllib.error
KURU = os.environ.get('KURU') != '0'
KOK = f"projects/{os.environ['PROJECT_ID']}/databases/(default)/documents"
API = 'https://firestore.googleapis.com/v1/'
def token():
    from google.oauth2 import service_account
    import google.auth.transport.requests
    k = service_account.Credentials.from_service_account_file(os.environ['GOOGLE_APPLICATION_CREDENTIALS'], scopes=['https://www.googleapis.com/auth/datastore'])
    k.refresh(google.auth.transport.requests.Request()); return k.token
def coz(v):
    k, x = next(iter(v.items()))
    if k == 'integerValue': return int(x)
    if k == 'mapValue': return {a: coz(b) for a, b in x.get('fields', {}).items()}
    if k == 'arrayValue': return [coz(b) for b in x.get('values', [])]
    return None if k == 'nullValue' else x
def sayi(x):
    try: return float(x or 0)
    except (TypeError, ValueError): return 0.0
def bul(paketler, dersler, gecmis):
    """[(paket, eski yapılan, yeni yapılan)]"""
    son = []
    for p in paketler:
        bag = [d for d in dersler if d.get('dusuldu') and (d.get('paketId') == p['id'] or any(x.get('paketId') == p['id'] for x in d.get('dusumler') or []))]
        if any(not isinstance(d.get('dusumler'), list) for d in bag): continue
        toplam = sum(sayi(x.get('saat')) for d in bag for x in d['dusumler'] if x.get('paketId') == p['id'])
        fazla = sayi(p.get('yapilanSaat')) - toplam - sayi(p.get('bazSaat'))
        if fazla <= 0.01: continue
        donen = 0
        for g in gecmis:
            i = g.get('iptal') or {}
            if g.get('olay') != 'ozel_ders_iptal' or i.get('tur') != 'ozel_ders': continue
            n = sum(sayi(x.get('saat')) for x in (i.get('veri') or {}).get('dusumler') or [] if x.get('paketId') == p['id'])
            if n and any(e.get('olay') == 'ozel_paket_esitlendi' and e.get('ogrenciId') == p.get('ogrenciId') and sayi(e.get('olusturma')) >= sayi(g.get('olusturma')) for e in gecmis): donen += n
        ver = min(fazla, donen)
        if ver > 0.01: son.append((p, sayi(p.get('yapilanSaat')), round(sayi(p.get('yapilanSaat')) - ver, 1)))
    return son
def main():
    t = token(); bas = {'Authorization': 'Bearer ' + t, 'Content-Type': 'application/json'}
    def oku(kol):
        h, s = [], None
        while True:
            u = f"{API}{KOK}/{kol}?pageSize=300" + (f'&pageToken={s}' if s else '')
            with urllib.request.urlopen(urllib.request.Request(u, headers=bas), timeout=60) as x: v = json.loads(x.read())
            h += [{**{a: coz(b) for a, b in d.get('fields', {}).items()}, 'id': d['name'].split('/')[-1], '_z': d['updateTime']} for d in v.get('documents', [])]
            s = v.get('nextPageToken')
            if not s: return h
    P, D, G = oku('ozelPaketler'), oku('ozelSeanslar'), oku('ogrenciGecmisi')
    ip = [g for g in G if g.get('olay') == 'ozel_ders_iptal']; es = [g for g in G if g.get('olay') == 'ozel_paket_esitlendi']
    print(f'{len(P)} paket, {len(D)} ders, {len(ip)} onaylı ders iptali, {len(es)} otomatik eşitleme')
    for g in ip:
        for e in es:
            if e.get('ogrenciId') == g.get('ogrenciId') and sayi(e.get('olusturma')) >= sayi(g.get('olusturma')):
                print(f"  iptalden {(sayi(e['olusturma'])-sayi(g['olusturma']))/1000:.0f} sn sonra eşitleme: {e.get('eskiDeger')} → {e.get('yeniDeger')}")
    L = bul(P, D, G); print(f'Saati geri alınmış paket: {len(L)}')
    for p, a, b in L:
        top = sayi(p.get('toplamSaat')); print(f'  yapılan {a:g} → {b:g} / {top:g}' + (' (yalnız kontrol)' if KURU else ''))
        if KURU: continue
        no = 'iade-duzeltme-' + p['id']; f = lambda x: f'{x:g}'.replace('.', ',')
        S = lambda x: {'stringValue': x}
        yaz = [{'update': {'name': f"{KOK}/ozelPaketler/{p['id']}", 'fields': {'yapilanSaat': {'doubleValue': b}, 'aktif': {'booleanValue': b < top}}},
                'updateMask': {'fieldPaths': ['yapilanSaat', 'aktif']}, 'currentDocument': {'updateTime': p['_z']}},
               {'update': {'name': f'{KOK}/ogrenciGecmisi/{no}', 'fields': {'ogrenciId': S(p['ogrenciId']), 'olay': S('ozel_paket_esitlendi'), 'eskiDeger': S(f'{f(a)}/{f(top)}'), 'yeniDeger': S(f'{f(b)}/{f(top)}'),
                'ozet': S(f'{f(a)} → {f(b)} / {f(top)} (iptal edilen dersin saati geri verildi)'), 'tarih': S(time.strftime('%Y-%m-%d', time.gmtime(time.time()+10800))), 'olusturma': {'integerValue': str(int(time.time()*1000))}, 'otomatik': {'booleanValue': True}}},
                'currentDocument': {'exists': False}}]
        urllib.request.urlopen(urllib.request.Request(API + KOK + ':commit', data=json.dumps({'writes': yaz}).encode(), method='POST', headers=bas), timeout=60).read()
        print('  yazıldı')
if __name__ == '__main__': main()
