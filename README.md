# Cüzdanım

Supabase kullanan, Electron ile masaüstünde çalışan kişisel harcama takibi.
Gelir ve giderleri kategoriye göre kaydeder, aylık özet ve harcama dağılımı gösterir.
Kapadokya Üniversitesi KMYO, "Yapay Zekâ Destekli Modern Yazılım Geliştirme".

## Özellikler

- Gelir / gider ekleme ve silme
- Ay ay gezinme, aylık bakiye, gelir ve gider özeti
- Kategoriye göre harcama dağılımı (çubuk grafik)
- Güne göre gruplanmış işlem listesi
- İşletim sistemi koyu moddaysa koyu tema

## Gereksinimler

- Node.js 26 LTS (en az 22.12)
- Bir Supabase projesi

## Kurulum

1. Bağımlılıkları kur:
   ```
   npm install
   ```
2. Supabase'te `supabase/kurulum.sql` dosyasını SQL Editor'de çalıştır. `islemler` tablosu ve deneme verisi oluşur.
3. `.env.example` dosyasını kopyala, adını `.env` yap ve kendi Supabase URL'ini ve publishable anahtarını yaz.

## Çalıştırma

```
npm start
```

## Testler

```
npx vitest
```

Tek seferlik çalıştırmak için: `npx vitest run`

## Paketleme

```
npm run dist
```

Çıktı `dist/` klasörüne yazılır (macOS'ta `.dmg`, Windows'ta `.exe`).

## Proje yapısı

| Dosya | Görevi |
| --- | --- |
| `main.js` | Electron ana süreci: pencereyi açar, `.env`'i okur |
| `preload.js` | Sayfaya yalnızca `ayarlariGetir` ve `platformGetir` fonksiyonlarını açan güvenli köprü |
| `index.html`, `style.css` | Arayüz ve tasarım |
| `app.js` | Ekranı çizer, Supabase ile konuşur |
| `src/hesap.js` | Saf fonksiyonlar: özet, kategori dağılımı, tutar çözme, doğrulama, tarih |
| `tests/hesap.test.js` | `src/hesap.js` için 20 test |
| `supabase/kurulum.sql` | Tablo, RLS kuralları ve deneme verisi |

## Yapay zekâ kullanım beyanı

| Ne için | Hangi araç | Nasıl doğruladım |
| --- | --- | --- |
| (doldur) | (doldur) | (doldur) |
