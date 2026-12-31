// TEST giriş noktası: uygulama + yalnız testte bulunan araçlar
import { baslat } from './uygulama.js';
import './test/portal-yoklama.js';
import { baslat as kAltMenuGpu } from './test/alt-menu-gpu.js'; // onay bekliyor: ekran/alt-menu.js'ten önce bağlanır, o atlar
import { baslat as kTestOnizleme } from './test/onizleme.js';
import { baslat as kTestTestTarihi } from './test/test-tarihi.js';
import { baslat as kTestAsistanOnizleme } from './test/asistan-onizleme.js';
import { baslat as kTestIslemYerel } from './test/islem-yerel.js';
import { baslat as kTestGirisEkrani } from './test/giris-ekrani.js';

kTestIslemYerel();
kAltMenuGpu();
baslat();
kTestOnizleme();
kTestTestTarihi();
kTestAsistanOnizleme();
kTestGirisEkrani();
