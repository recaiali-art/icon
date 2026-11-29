---
name: proje-hafizasi
description: İCON reposunda "hafızayı güncelle", "kaydet", "oturumu kapat" denince ya da bir karar verilince kararları ve durumu doğru dosyaya işler.
---

# İCON proje hafızası

Genel proje-hafizasi becerisinin İCON'a özel kopyası. Belge klasörü: `docs/`.

| Bilgi | Dosya |
|---|---|
| Bağlantılar, "şu an neredeyiz", sıradaki adım | `PROJE_KAYDI.md` |
| Ali'nin verdiği/onayladığı karar + gerekçe | `docs/kararlar.md` (en yeni en üstte, numaralı) |
| Açık / biten işler | `docs/yol-haritasi.md` |
| Logo, renk, arayüz düzeni | `docs/tasarim.md` |
| GitHub Actions, Pages, masaüstü derlemesi | `docs/ci-ve-surum.md` |
| Kullanıcıya görünen değişiklik | `CHANGELOG.md` |
| Her görevde geçerli kural | `AGENTS.md` → Değişmez kurallar |

Kurallar:

- Yalnız Ali'nin söylediği ya da onayladığı şeyi karar olarak yaz; kendi önerini karar gibi yazma. Her kararın altına bir satır gerekçe, varsa vazgeçilen yol.
- Koddan okunabilecek bilgiyi ve geçici durumu yazma. Kimlik bilgisi asla yazılmaz.
- Çelişen eski satırı güncelle; dosya ~150 satırı geçerse birleştir.
- `docs/` altına dosya eklenir/silinirse `docs/README.md` tablosunu güncelle.
- Sonunda Türkçe kısa rapor: hangi dosyada ne değişti + ne yapıldı / nerede kalındı / sıradaki adım.
