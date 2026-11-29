@echo off
chcp 65001 >nul
title ICON programi hazirlaniyor
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js bulunamadi. https://nodejs.org adresinden LTS surumunu kurup tekrar dene.
  pause
  exit /b 1
)

echo [1/3] Paketler kuruluyor. Electron indirilecek, internet hizina gore birkac dakika surebilir...
call npm install
if errorlevel 1 goto hata

echo.
echo [2/3] Editor derleniyor...
call npx vite build
if errorlevel 1 goto hata

echo.
echo [3/3] Windows kurulum dosyasi olusturuluyor...
call npx electron-builder --win
if errorlevel 1 goto hata

echo.
echo Tamamlandi! Kurulum dosyasi "release" klasorunde: ICON-Kurulum-0.1.0.exe
echo Klasor simdi aciliyor. Kurulum dosyasina cift tiklayarak programi yukleyebilirsin.
start "" "%~dp0release"
pause
exit /b 0

:hata
echo.
echo Bir adim basarisiz oldu. Bu penceredeki son satirlarin ekran goruntusunu Claude'a gonder.
pause
exit /b 1
