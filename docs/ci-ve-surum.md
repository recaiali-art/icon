# CI ve sürüm

## Web / tablet (GitHub Pages)

- `main`'e her push → `.github/workflows/pages.yml`: `npm install` (Electron indirilmeden) → `npm test` → `npx vite build` → Pages.
- Pages ayarı: Source = GitHub Actions.
- PWA güncellemesi: `sw.js?v=<derleme>`; sayfa her açılışta önce sunucudan istenir (`cache: no-cache`). Uygulama açılışta yeni sürümü denetler, varsa Ayarlar düğmesinde nokta gösterir; Ayarlar → Güncellemeyi denetle önbelleği temizleyip yeniler.

## Windows masaüstü programı

- Bilgisayarda `icon-programi-yap.bat` çalıştırılır → `npm run dist` (electron-builder, NSIS kurulum dosyası).
- Program `app://` protokolüyle çalışır; service worker kullanılmaz. Güncelleme için klasör eşitlenip program yeniden üretilir.
