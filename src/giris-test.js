// TEST giriş noktası: uygulama + yalnız testte bulunan araçlar
import { baslat } from './uygulama.js';
import './test/portal-yoklama.js';
import { baslat as kTestOnizleme } from './test/onizleme.js';
import { baslat as kTestTestTarihi } from './test/test-tarihi.js';
import { baslat as kTestAsistanOnizleme } from './test/asistan-onizleme.js';
import { baslat as kTestIslemYerel } from './test/islem-yerel.js';
import { baslat as kTestGirisEkrani } from './test/giris-ekrani.js';
import { baslat as kTestSaatYetmez } from './test/saat-yetmez-uyarisi.js';

kTestIslemYerel();
baslat();
kTestOnizleme();
kTestTestTarihi();
kTestAsistanOnizleme();
kTestGirisEkrani();
kTestSaatYetmez();
