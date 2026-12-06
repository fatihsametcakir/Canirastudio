// Şube bazlı eğitmen geliri kontrolü: tek şubede hesabın değişmediğini ve 2+ şubede her şubenin kendi verisi ve gideriyle hesaplandığını doğrular.
// Çalıştırma: node tools/sube-gelir-test.js
process.env.TZ='Europe/Istanbul';
const {gelirHesapla}=require('../functions/hesap.js');
const {subeliGelirHesapla}=require('../functions/sube-gelir.js');
const J=x=>JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort()):v);const kopya=x=>JSON.parse(J(x));
function sinif(id,gun,eg,sube){return {id,ad:id,gun,saat:'20:00',egitmenId:eg,egitmen2Id:'bas',asistanPct:30,acilisTarihi:'2026-10-05',donemBaslangic:'2026-10-05',kayitlar:[],...(sube?{subeId:sube}:{})};}
const v={egitmenler:[{id:'bas',basEgitmen:true},{id:'asi',basEgitmen:false},{id:'asi2',basEgitmen:false}],ogrenciler:[],odemeler:[],tatiller:[],ogrenciGecmisi:[],ozelPaketler:[],
 siniflar:[sinif('K1','Pazartesi','asi'),sinif('K2','Çarşamba','asi'),sinif('A1','Salı','asi2','B'),sinif('A2','Perşembe','asi','B')]};
let n=0;for(const si of v.siniflar)for(let i=0;i<8;i++){const o='o'+(n++);v.ogrenciler.push({id:o,ad:o,...(si.subeId?{subeIds:['B']}:{})});si.kayitlar.push({ogrenciId:o,tip:'paket'});
 ['2026-10-05','2026-11-02','2026-11-30','2026-12-28'].forEach((t,j)=>v.odemeler.push({id:o+j,ogrenciId:o,sinifId:si.id,tarih:t,tutar:2500,odTip:'paket',...(si.subeId?{subeId:'B'}:{})}));}
const gK={kira:6500,basEgitmenPayPct:30,grupKiraGecmisi:[{tarih:'2026-01-01',tutar:6500}],pratikKiraGecmisi:[{tarih:'2026-01-01',saat:2,saatlikUcret:500,bol:true}],ozelKiraGecmisi:[],pratikIptalTarihleri:[]};
const gB={kira:20000,basEgitmenPayPct:30,grupKiraGecmisi:[{tarih:'2026-01-01',tutar:20000}],pratikKiraGecmisi:[],ozelKiraGecmisi:[],pratikIptalTarihleri:[]};
const ok=(ad,k)=>{console.log((k?'✓':'✗ HATA'),ad);if(!k)process.exitCode=1;};
// 1) Tek şube (liste boş / 1 eleman): eski hesapla birebir aynı
const tek=kopya(v);tek.siniflar.forEach(s=>delete s.subeId);tek.odemeler.forEach(o=>delete o.subeId);
const eski=gelirHesapla({...kopya(tek),giderAyarlari:gK});
ok('şube listesi yok → eskiyle aynı',J(subeliGelirHesapla(kopya(tek),[],gK,{}))===J(eski));
ok('tek şube → eskiyle aynı',J(subeliGelirHesapla(kopya(tek),[{id:'K',ad:'Kadıköy'}],gK,{}))===J(eski));
// 2) İki şube: her şube yalnızca kendi verisi + kendi gideriyle
const iki=subeliGelirHesapla(kopya(v),[{id:'K'},{id:'B'}],gK,{B:gB});
const sadeceK=kopya(v);sadeceK.siniflar=sadeceK.siniflar.filter(s=>!s.subeId);sadeceK.odemeler=sadeceK.odemeler.filter(o=>!o.subeId);sadeceK.ogrenciler=sadeceK.ogrenciler.filter(o=>!o.subeIds);
const sadeceB=kopya(v);sadeceB.siniflar=sadeceB.siniflar.filter(s=>s.subeId);sadeceB.odemeler=sadeceB.odemeler.filter(o=>o.subeId);sadeceB.ogrenciler=sadeceB.ogrenciler.filter(o=>o.subeIds);
const hK=gelirHesapla({...sadeceK,giderAyarlari:gK}),hB=gelirHesapla({...sadeceB,giderAyarlari:gB});
const sec=(h,ids)=>{const r={};for(const e in h){const l=h[e].filter(c=>ids.includes(c.id));if(l.length)r[e]=l;}return r;};
ok('Kadıköy sınıfları: yalnız Kadıköy verisi + Kadıköy gideri',J(sec(iki,['K1','K2']))===J(sec(hK,['K1','K2'])));
ok('2. şube sınıfları: yalnız kendi verisi + kendi gideri',J(sec(iki,['A1','A2']))===J(sec(hB,['A1','A2'])));
ok('2. şubenin gider belgesi yoksa boş ayar (Kadıköy kirası kullanılmaz)',J(sec(subeliGelirHesapla(kopya(v),[{id:'K'},{id:'B'}],gK,{}),['A1']))===J(sec(gelirHesapla({...kopya(sadeceB),giderAyarlari:{}}),['A1'])));
ok('iki şubede ders veren eğitmen tüm sınıflarını görür',J((iki.asi||[]).map(c=>c.id).sort())===J(['A2','K1','K2']));
const p=(h,s,i)=>((h.asi||[]).find(c=>c.id===s)||{donemler:[]}).donemler.find(d=>d.i===i);
console.log('örnek — asistan payı, Kasım dönemi: Kadıköy K1 =',p(iki,'K1',1).pay,'| 2. şube A2 =',p(iki,'A2',1).pay,'(2. şubenin kirası daha yüksek)');
