import { asSrvMsg, asistanBaslat, ata_asApi, ata_asistanCikis } from '../asistan-paneli/panel.js';
import { S } from '../cekirdek/durum.js';
import { bugunTarih } from '../cekirdek/tarih.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { sinifGunNo } from '../hesap/sinif-gunleri.js';
import { gunOturumlari, gunTelafi, yokAlan, yokAnaId, yokOturum } from '../takvim/ders-oturumlari.js';
import { yoklamaOgrenciListesi } from '../yoklama/yoklama-listesi.js';
import { drawerKapat } from '../ortak/yan-menu.js';
import { ata_AS_ILK, ata_AS_TOKEN } from '../asistan-paneli/durum.js';

export function testAsOnizle() {
  try {
    drawerKapat(true);
  } catch (e) {}
  ata_AS_TOKEN('test');
  ata_AS_ILK(true);
  asistanBaslat();
}
function ekle() {
  if (document.getElementById('test-onizleme-as')) return;
  var y = document.getElementById('drawerBtnYarisma');
  if (!y || !y.parentNode) return;
  var d = document.createElement('div');
  d.id = 'test-onizleme-as';
  d.className = 'drawer-hizli';
  d.style.cssText = 'padding:4px 12px;display:flex;gap:8px;';
  d.innerHTML =
    '<button class="drawer-btn" style="flex:1;margin:0;" onclick="testAsOnizle()"><span class="dh-ik">🧪</span><span class="dh-tx">Asistan paneli</span></button>';
  y.parentNode.parentNode.insertBefore(d, y.parentNode.nextSibling);
}

export function baslat() {
  /* TEST: asistan paneli önizleme */
  ata_asApi(async function (islem, ek) {
    var tarih = bugunTarih(),
      gun = new Date(tarih + 'T00:00:00').getDay();
    if (islem === 'a_bugun') {
      var tatil = (S.tatiller || []).some(function (t) {
        return t.tarih === tarih;
      });
      var egAd = {};
      (S.egitmenler || []).forEach(function (e) {
        egAd[e.id] = e.ad;
      });
      var siniflar = (S.siniflar || [])
        .filter(function (si) {
          return (si.durum || 'aktif') !== 'pasif' && (sinifGunNo(si) === gun || gunTelafi(si, tarih));
        })
        .flatMap(function (si) {
          return gunOturumlari(si, tarih);
        }) // sunucudaki gibi: her ders ayrı kart
        .sort(function (a, b) {
          return (
            String(a.saat).localeCompare(String(b.saat)) ||
            String(a.si.ad || '').localeCompare(String(b.si.ad || ''), 'tr')
          );
        })
        .map(function (z) {
          var si = z.si,
            baz = {
              id: z.id,
              ad: si.ad,
              saat: z.saat,
              telafi: z.telafi ? { ek: false, saat: z.saat } : null,
              egitmenler: [si.egitmenId, si.egitmen2Id]
                .filter(Boolean)
                .map(function (i) {
                  return egAd[i];
                })
                .filter(Boolean)
            };
          if (tatil && !z.telafi) return Object.assign(baz, { durum: 'tatil' });
          if (!z.telafi && (si.iptalTarihleri || []).indexOf(tarih) >= 0) return Object.assign(baz, { durum: 'iptal' });
          var liste = yoklamaOgrenciListesi(si, tarih, z.id);
          if (!liste.length) return Object.assign(baz, { durum: 'bos' });
          var ky = S.yoklamalar
            .filter(function (y) {
              return y.sinifId === z.id && y.tarih === tarih;
            })
            .sort(function (a, b) {
              return (a.olusturma || 0) - (b.olusturma || 0);
            });
          var son = ky[ky.length - 1];
          return Object.assign(baz, {
            durum: 'acik',
            alindi: ky.length > 0,
            gelenler: ky.map(function (y) {
              return y.ogrenciId;
            }),
            kaydeden: son ? son.kaydedenAd || '' : '',
            zaman: son ? son.olusturma || 0 : 0,
            ogrenciler: liste
              .map(function (o) {
                return { id: o.id, ad: o.ad || '', soyad: o.soyad || '', cinsiyet: o.cinsiyet || '' };
              })
              .sort(function (a, b) {
                return (a.ad + a.soyad).localeCompare(b.ad + b.soyad, 'tr');
              })
          });
        });
      return { tarih: tarih, ad: 'Test Asistan', simdi: Date.now(), siniflar: siniflar };
    }
    if (islem === 'a_sifre') {
      // sunucu yok: 'yanlis' yazılırsa hata, başka her şey kabul (gerçek şifre değişmez)
      if (ek.eski === 'yanlis') throw new Error(asSrvMsg('Mevcut şifre hatalı.'));
      return { ok: true };
    }
    if (islem === 'a_kaydet') {
      var si = S.siniflar.find(function (x) {
        return x.id === yokAnaId(ek.sinifId);
      });
      if (!si) throw new Error('Sınıf bulunamadı.');
      var izinli = new Set(
        yoklamaOgrenciListesi(si, tarih, ek.sinifId).map(function (o) {
          return o.id;
        })
      );
      var sec = new Set(ek.gelenler || []);
      sec.forEach(function (id) {
        if (!izinli.has(id)) throw new Error('Listede olmayan öğrenci seçildi.');
      });
      var mevcut = S.yoklamalar.filter(function (y) {
        return y.sinifId === ek.sinifId && y.tarih === tarih;
      });
      var batch = db.batch(),
        ekle = 0,
        cikar = 0;
      sec.forEach(function (id) {
        if (
          !mevcut.find(function (y) {
            return y.ogrenciId === id;
          })
        ) {
          batch.set(
            { _col: 'yoklamalar', _id: 'yk' + Date.now() + Math.random().toString(36).slice(2) },
            Object.assign(yokAlan(ek.sinifId), {
              ogrenciId: id,
              tarih: tarih,
              olusturma: Date.now(),
              kaydeden: 'asistan',
              kaydedenAd: 'Test Asistan'
            })
          );
          ekle++;
        }
      });
      mevcut.forEach(function (y) {
        if (!sec.has(y.ogrenciId)) {
          batch.delete(db.collection('yoklamalar').doc(y.id));
          cikar++;
        }
      });
      if (ekle || cikar) {
        batch.set(
          { _col: 'yoklama_log', _id: 'yl' + Date.now() + Math.random().toString(36).slice(2) },
          {
            sinifId: si.id,
            sinifAdi: si.ad || '',
            tarih: tarih,
            telafi: /** @type {any} */ (yokOturum(ek.sinifId, tarih)).telafi,
            saat: /** @type {any} */ (yokOturum(ek.sinifId, tarih)).saat,
            kaydeden: 'asistan',
            kaydedenAd: 'Test Asistan',
            ekle: ekle,
            cikar: cikar,
            gelenSayisi: sec.size,
            ilk: mevcut.length === 0,
            zaman: Date.now()
          }
        );
        await batch.commit();
        try {
          _poll('yoklamalar');
        } catch (e) {}
        await new Promise(function (r) {
          setTimeout(r, 900);
        });
      }
      return { ok: true, ekle: ekle, cikar: cikar };
    }
    return {};
  });
  ata_asistanCikis(function () {
    location.reload();
  });
  window.addEventListener('load', function () {
    setTimeout(ekle, 800);
    setTimeout(ekle, 3000);
  });
}
