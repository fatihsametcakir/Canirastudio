"""Tavuk (evcil hayvan) sprite'larını ChatGPT çizim sayfasından keser: python3 tools/pet-uret.py <sayfa.png>
Kaynak sayfa depoya konmaz; yalnızca türetilen pet/*.webp dosyaları depodadır.
Bileşen numaraları sayfadaki sırayla (alfa>40, 6 px genişletilmiş bileşenler) eşleşir."""
import sys, json, pathlib
from PIL import Image
import numpy as np
from scipy import ndimage as ndi
KOK = pathlib.Path(__file__).resolve().parent.parent
kaynak = Image.open(sys.argv[1]).convert('RGBA')
a = np.asarray(kaynak)[..., 3] > 40
lab, n = ndi.label(ndi.binary_dilation(a, iterations=6))
objs = ndi.find_objects(lab)
OLCEK = 0.62  # kaynak -> saklanan; ekranda saklananın yarısı (CSS px) kullanılır
def kes(i):
    s = objs[i - 1]
    box = (s[1].start, s[0].start, s[1].stop, s[0].stop)
    c = kaynak.crop(box)
    m = np.asarray(c)[..., 3] > 40
    l2, k = ndi.label(ndi.binary_dilation(m, iterations=6))
    if k > 1:  # en büyük bileşen dışındaki artıkları sil
        boy = ndi.sum(m, l2, range(1, k + 1)); keep = 1 + int(np.argmax(boy))
        izin = ndi.binary_dilation(l2 == keep, iterations=8)
        arr = np.asarray(c).copy(); arr[..., 3] = np.where(izin, arr[..., 3], 0); c = Image.fromarray(arr)
    c = c.crop(c.getbbox())
    return c.resize((round(c.width * OLCEK), round(c.height * OLCEK)), Image.LANCZOS)
def kaydet(ad, im):
    im.save(KOK / 'pet' / (ad + '.webp'), 'WEBP', quality=86, method=6)
    return {'w': im.width, 'h': im.height}
def ortak_tuval(imgs):
    W = max(i.width for i in imgs); H = max(i.height for i in imgs); out = []
    for i in imgs:
        t = Image.new('RGBA', (W, H), (0, 0, 0, 0)); t.alpha_composite(i, ((W - i.width) // 2, H - i.height)); out.append(t)
    return out
man = {}
man['sit'] = kaydet('sit', kes(13))
for k, i in enumerate(ortak_tuval([kes(x) for x in (17, 18, 21, 19)])):
    man['walk%d' % k] = kaydet('walk%d' % k, i)
man['sleep'] = kaydet('sleep', kes(27))
man['loaf'] = kaydet('loaf', kes(23))
man['stretch'] = kaydet('stretch', kes(22))
(KOK / 'pet' / 'manifest.json').write_text(json.dumps(man, indent=1))
print(man)
