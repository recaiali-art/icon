# Kararlar

En yeni en üstte.

## 2026-11-29

**K25 · Canlı şekiller, hazır şekiller, kontur stilleri ve dairesel çoğaltma.**
Kare, elips, çokgen, yıldız ve hazır şekiller `data.shape` ayarlarını taşıyan, kendi matrisli (applyMatrix kapalı) bileşik yollardır; yol `src/shapes.ts`'te üretilir. Nokta düzenlemeye geçince ya da birleştirince düz şekle çevrilir. Ölçeklemede ölçü şekle işlenir (köşeler esnemez). Ok başlı çizgi bir gruptur (`data.arrow`). "Çizgiyi şekle çevir" paperjs-offset (MIT) kullanır; Vite'ta `paper` → `paper-core` takma adı bu yüzden var. Ölçüyle çizim için ayrı bir şey eklenmedi: Boyut sekmesindeki X, Y, En, Boy ve ↻ zaten bunu yapıyor.

**K24 · Yerleşik yazı tipi paketi: 31 yazı tipi, 6 tür.**
Hepsi Google Fonts / OFL, Türkçe harflerin tümü testle denetleniyor. Her ağırlık için latin + latin-ext woff dosyası gömülür (opentype.js woff2 açamaz); toplam ~2,4 MB, precache ile çevrimdışı. Fredoka Türkçe harf içermediği için listeden çıktı (eski projeler için yüklenebilir), yerine Baloo 2. Yüklenen yazı tipleri IndexedDB'de (`icon-fonts`) saklanır. Metin dışa aktarmada zaten şekil olarak çıkar.

**K23 · Logo, Ali'nin yüklediği kirpi-icon-icons.zip ile yenilendi.**
Koyu petrol mavisi geçişli zemin, büyük sarı daire, siyah kirpi. Dosyalar: public/ (favicon, PWA ikonları), build/icon.png, electron/icon.png.

**K22 · Katmanlar dokunmatiğe göre yeniden yapıldı.**
Göz ve kilit her zaman görünür; sola kaydırınca Çoğalt ve Sil; sıralama soldaki tutamaçtan sürükleyerek (eski sürükle-bırak tablette çalışmıyordu); uzun basış seçime ekler. Hesaplar `src/layerlist.ts`'de.

**K21 · Sol şeridin altında Projeler, Kitaplık, Yardım ve Ayarlar.**
Kitaplık mevcut Kitaplığım'ı açar (yaptığın çalışmalar Projeler'de). Yardım ve Ayarlar üst çubuktan kalktı, ☰ menüsünde de duruyor.

**K20 · Seçili şeklin ayarları her ekranda sekmeli; işlemler simgeli kutucuklar.**
Yatayda da Renk, Boyut, Efekt, Düzen sekmeleri; panel geniş ekranda 360 px. Gerekçe: yatayda panel alt alta çok uzuyordu. Taslak: tuvalde 5–7. çizimler.

**K19 · Uygulamanın kendi renk seçicisi.**
Tüm renk kutuları (dolgu, kontur, arka plan, efektler, paletler, vektöre çevirme) telefonun/tarayıcının kendi renk penceresi yerine İCON'un seçicisini açar (`src/colorpicker.ts`). Saydamlık seçicide değil, paneldeki Saydamlık bölümünde kalır. Damlalık yalnızca destekleyen fareli cihazlarda görünür. Gerekçe: Android'in 8 renkli penceresi çok ilkeldi.

**K18 · Dik tablet arayüzü onaylanan taslağa uyduruldu; tüm renk kutuları 32 px.**
Gerekçe: İlk sürüm taslaktan 4 yerde sapıyordu (üst çubuk, arka plan, kılavuzlar, önizleme yazısı); hazır geçiş kutuları çok büyüktü.


**K17 · Panel bağlama duyarlı; seçili şeklin üstünde hızlı araç çubuğu var.**
Seçim yokken çalışma alanı (arka plan, kılavuzlar, hızlı ekle), seçim varken o şeklin ayarları görünür; dik tablette sekmelere (Renk, Boyut, Efekt, Düzen) ayrılır. Gerekçe: Seçim yokken boş, gri alanlar kafa karıştırıyordu.

**K16 · Üst çubukta tek "Ekle" menüsü; araçların adları görünür.**
Gerekçe: Dokunmatik ekranda ipuçları görünmüyordu, dik ekranda üst çubuk etiketsiz ikonlara dönüşüyordu.

**K15 · Uygulamanın sembolü kirpi ikonu.**
Ali'nin paylaştığı ikon seti (ikonum-2-icons.zip) tüm logo dosyalarına kondu. K11'in yerini alır.


**K14 · Ayarlar penceresi eklendi; teşekkür Hakkında bölümünde.**
Gerekçe: Logodan GitHub'a gitmek kafa karıştırıyordu; iconprism ve açık kaynak teşekkürleri ayarların içinde, tek bir yerde duruyor.

**K13 · Dik tablette alttaki araç paneli tutamaçla yukarı çekilip büyütülebilir.**
Gerekçe: Panel sabit 300 px'ti; dik tutuşta ayarlar sığmıyordu. Yükseklik cihazda hatırlanır.

**K12 · Sol üstteki logo Projelerim'i açar.**
Gerekçe: Logo, uygulamanın "ana sayfası" gibi davranmalı. Vazgeçilen: Hakkında penceresi, tıklanmayan logo.

**K11 · Ali'nin yüklediği logo uygulamanın her yerinde kullanılır** (sekme, PWA, iPhone, masaüstü programı, üst çubuk).

**K10 · Renk paletleri karışık (hazır + üretici); geçiş yönleri ve tüm derinlik efektleri** (gölge, iç gölge, parlama, uzun gölge, parlaklık) eklendi.

**K9 · Hazır logo setleri olarak Simple Icons ve SVG Logos seçildi.**

**K8 · Ücretsiz ikon setleri bilgisayarda `Projeler\ikon-setleri` klasörüne indirildi** (lisanslarıyla birlikte); Kitaplığım'a ZIP olarak yüklenebilir.

**K7 · Vektöre çevir:** PNG/JPG → SVG, iki mod (düz renk / çizgi), üç giriş noktası (üst çubuk, referans resim menüsü, Kitaplığım).

**K6 · Kitaplığım:** kullanıcının kendi ikonları ve setleri cihazda saklanır; PNG/JPG referans resim olarak kullanılır.

**K5 · Eklenen özellikler:** Projelerim, Capacitor dışa aktarma, Android iyileştirmeleri (tek renk ikon, açılış ekranı, tanıtım görseli), Paylaş, renk paletleri.

**K4 · Android tablet için PWA;** yayın yeri herkese açık repo `recaiali-art/icon`, GitHub Pages.
Gerekçe: Mağazaya gerek kalmadan kurulur, internetsiz çalışır.

**K3 · Windows masaüstü programı Electron ile, adı "İCON".**

**K2 · Uygulama tamamen Türkçe;** ikon adları ve arama da Türkçe.

**K1 · Temel: boysugi20/iconprism** (MIT), bilgisayarda `Projeler\iconprism-main` klasöründe.
