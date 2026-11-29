@echo off
chcp 65001 >nul
title iconprism
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js bulunamadi. https://nodejs.org adresinden LTS surumunu kurup bu dosyayi tekrar calistir.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Paketler kuruluyor, ilk seferde birkac dakika surebilir...
  call npm install
  if errorlevel 1 (
    echo Kurulum basarisiz oldu. Yukaridaki hatayi Claude'a gonder.
    pause
    exit /b 1
  )
)

echo Editor baslatiliyor. Tarayici kendiliginden acilacak.
echo Kapatmak icin bu pencereyi kapat.
call npx vite --open
pause
