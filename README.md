# İCON

Tarayıcıda, tablette ve masaüstünde çalışan Türkçe uygulama ikonu düzenleyici. Basit vektör araçlarıyla ikonunu çiz, bir şablondan ya da 1.500 hazır ikondan başla, sonra **iOS**, **Android** ve **web** için tüm boyutları tek ZIP olarak indir.

**Aç:** https://recaiali-art.github.io/icon/

İCON, [iconprism](https://github.com/boysugi20/iconprism) (MIT) üzerine kuruludur. Bu sürümde:

- Arayüz, yardım, şablonlar ve 1.512 ikonun adı Türkçe
- İkon kütüphanesinde Türkçe arama ("kalp", "bulut", "kedi"…)
- Tablette "Ana ekrana ekle" ile uygulama gibi kurulur, internetsiz de açılır (PWA)
- Windows için masaüstü programı (Electron)

## Tablete kurmak (Android)

1. Tabletin Chrome tarayıcısında https://recaiali-art.github.io/icon/ adresini aç.
2. Sağ üstteki ⋮ menüsünden **Uygulamayı yükle** ya da **Ana ekrana ekle**'ye dokun.
3. İCON ana ekranda kendi ikonuyla görünür; bir kez açtıktan sonra internetsiz de çalışır.

## Bilgisayarda çalıştırmak

- `iconprism-baslat.bat`: paketleri kurar ve editörü tarayıcıda açar (Node.js gerekir).
- `icon-programi-yap.bat`: Windows kurulum dosyasını (`release/ICON-Kurulum-*.exe`) oluşturur.

## Lisans

MIT. Özgün çalışma © iconprism geliştiricileri; ikonlar [Phosphor](https://phosphoricons.com) (MIT).
