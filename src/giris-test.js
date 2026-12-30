// TEST giriş noktası: uygulama + yalnız testte bulunan araçlar
import { baslat } from './uygulama.js';
import './test/portal-yoklama.js';
import { baslat as kAktifTrend } from './test/aktif-trend.js'; // onay bekliyor (Fatih 31 Aralık)
import { baslat as kTestOnizleme } from './test/onizleme.js';
import { baslat as kTestTestTarihi } from './test/test-tarihi.js';
import { baslat as kTestAsistanOnizleme } from './test/asistan-onizleme.js';
import { baslat as kTestIslemYerel } from './test/islem-yerel.js';
import { baslat as kTestGirisEkrani } from './test/giris-ekrani.js';

kTestIslemYerel();
baslat();
kAktifTrend();
kTestOnizleme();
kTestTestTarihi();
kTestAsistanOnizleme();
kTestGirisEkrani();
