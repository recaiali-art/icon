# Tasarım

- **Logo:** Kirpi ikonu (yeşil-lacivert geçiş, sarı daire, siyah kirpi; K15). Dosyalar: `public/favicon.svg`, `public/favicon.ico`, `public/icons/*.png`, `build/icon.png`, `electron/icon.png`. Logo değişirse hepsi birlikte güncellenir.
- **Üst çubuk:** solda logo + "İCON" (Projelerim'i açar), proje adı, Geri/Yinele, Yeni ikon, Yapay zekâ, **Ekle** menüsü (Hazır ikon, SVG dosyası, Resimden vektör, Referans resim), İndir; sağda Önizle, Yapış, yakınlaştırma, Dışa aktar (Yardım ve Ayarlar sol şeritte, K21). 1000 px altında (dik tablet) çubukta yalnızca Geri/İleri, Ekle, Önizle, ☰ ve Dışa aktar kalır; Yeni ikon, Yapay zekâ, İndir, Yapış, Ekrana sığdır, Yardım ve Ayarlar ☰ menüsüne geçer; telefonda eylemlerin hepsi ☰ menüsündedir. Dışa aktar hiçbir genişlikte taşmaz.
- **Panel:** bağlama duyarlı (K17). Bölümler `data-show` (none, sel, multi, style, shapetool) ve `data-sec` (renk, boyut, efekt, duzen) ile işaretlidir; mantık `main.ts` → `syncContext()`. Şekil seçiliyken her genişlikte simgeli sekmeler (K20); işlemler `.tiles` kutucukları (64 px yükseklik, simge + yazı).
- **Katmanlar:** 60 px satırlar; tutamaç, renkli küçük resim, ad ve tür, hep görünen göz ve kilit. Sola kaydırma ve sürükleme `src/layerlist.ts` (K22).
- **Araç şeridi:** her aracın altında kısa adı; klavye harfi yalnızca fareli cihazlarda. Altta Projeler, Kitaplık, Yardım ve Ayarlar.
- **Renkler:** tüm renk kutuları 32 px, köşe 8 px; seçili olanın etrafında vurgu rengi halka. Renk seçimi `src/colorpicker.ts` (dar ekranda alttan açılan pencere, geniş ekranda kutunun yanında).
- **Tema:** koyu arayüz, vurgu rengi sarı-yeşil (`--accent`), yazı tipi Geist.
- **Düzen:** solda araç şeridi, ortada çalışma alanı, sağda panel. 900 px'in altında panel alta iner ve tutamaçla yukarı çekilir.
