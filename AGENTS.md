# İCON · Çalışma kuralları

Bu repoda çalışan her yapay zekâ aracı ve geliştirici için geçerlidir. Önce `PROJE_KAYDI.md`'yi oku.

## Değişmez kurallar

1. **Arayüz tamamen Türkçe.** Yeni her metin Türkçe yazılır, TDK yazım kurallarına uyulur. Kod içi yorumlar Türkçe olabilir.
2. **`blob:` adresi kullanma, `data:` kullan.** Masaüstü programı `app://` protokolüyle çalışır; orada `blob:` önizlemeleri bozulur.
3. **Testler geçmeden yayına çıkma.** `npm test` (vitest + happy-dom) CI'da çalışır; yeni özelliğe test ekle (`test/` altında).
4. **CI'da Electron indirilmez.** İş akışı `ELECTRON_SKIP_BINARY_DOWNLOAD=1` ile `npm install` yapar; bunu bozma.
5. **Sunucu yok.** Projeler, Kitaplığım ve YZ anahtarları yalnızca cihazda (localStorage / IndexedDB) kalır. Hiçbir veri dışarı gönderilmez; YZ istekleri doğrudan kullanıcının seçtiği sağlayıcıya gider.
6. **Hiçbir dosyaya API anahtarı, şifre veya kimlik bilgisi yazma.**
7. **Lisans ve teşekkür korunur.** `LICENSE` (MIT, iconprism) silinmez; teşekkür Ayarlar → Hakkında bölümünde kalır.
8. **Service worker sürümlenir.** `sw.js?v=__BUILD__` ile kaydedilir, `precache.json` derlemede üretilir. Yeni statik dosya eklersen önbelleğe girdiğinden emin ol.
9. **Paper.js boolean işlemlerinden sonra `cleanDerived()` çağır** (stil, seçim ve ad kopyalanmasın). Efektli SVG dışa aktarmada Paper'ın kendi gölgesi çıkarılır (`exportWithEffects`).
10. **Her değişiklikten sonra** `CHANGELOG.md`'ye kullanıcının anlayacağı bir satır ekle; karar verildiyse `docs/kararlar.md`'ye yaz.

## Komutlar

| İş | Komut |
|---|---|
| Geliştirme sunucusu | `npm run dev` |
| Test | `npm test` |
| Web derlemesi | `npx vite build` |
| Masaüstü programını dene | `npm run app` |
| Windows kurulum dosyası | `npm run dist` (ya da `icon-programi-yap.bat`) |
