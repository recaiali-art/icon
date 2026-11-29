@echo off
chcp 65001 >nul
title ICON
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js bulunamadi. https://nodejs.org adresinden LTS surumunu kurup bu dosyayi tekrar calistir.
  pause
  exit /b 1
)

echo Paketler kontrol ediliyor (ilk seferde ya da guncellemeden sonra birkac dakika surebilir)...
set ELECTRON_SKIP_BINARY_DOWNLOAD=1
call npm install --no-audit --no-fund
if errorlevel 1 (
  echo Kurulum basarisiz oldu. Yukaridaki hatayi Claude'a gonder.
  pause
  exit /b 1
)

echo Editor baslatiliyor. Tarayici kendiliginden acilacak.
echo Kapatmak icin bu pencereyi kapat.
call npx vite --open
pause
