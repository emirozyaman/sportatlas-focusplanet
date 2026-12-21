# Focus Planet

İlkokul, ortaokul ve lise öğrencileri (1–12. sınıf) için ders çalışma uygulaması. Öğrenci çalıştığı süreyi ölçer, sonra çalıştığı konudan yapay zekânın hazırladığı 10 soruluk bir test çözer. Kazandığı puan, gezegeninin yörüngesine yerleşen bir **uyduya** dönüşür.

Ekip: Hakan Çalışkan, Emir Özyaman, Abdullah Can Şencan

## Özellikler

- **Çalışma kronometresi:** Süreyi sunucu ölçer. 10 dakikadan kısa çalışmalar uydu kazandırmaz, 180 dakikadan uzun çalışmalar 180 sayılır.
- **Yapay zekâ ile test:** Ders, konu ve sınıfa uygun 10 soru (3 kolay, 4 orta, 3 zor). Doğru cevaplar test bitene kadar tarayıcıya gönderilmez.
- **Puan:** `puan = süre (dakika, en fazla 180) × doğruluk oranı`. Uydu boyutu: 20 puandan az küçük, 20–60 orta, 60 ve üstü büyük.
- **Sınıfa göre dersler:** Menüde sadece öğrencinin sınıfında okutulan dersler görünür (ör. 3. sınıfta Hayat Bilgisi ve Fen Bilimleri, lisede Fizik ve Kimya).
- **Gezegenimi kişiselleştir:** Toplam puan arttıkça yeni dokular (Okyanus, Orman, Buz, Lav, Nebula) ve halkalar açılır.
- **Haftalık liderlik:** İlkokul, Ortaokul, Lise ve Tümü grupları. Listede sadece ad ve soyadın baş harfi görünür.
- **İstatistikler:** Toplam süre, seri, ders dağılımı ve geçmiş çalışmalar.

## Kurulum (kendi bilgisayarında)

Gerekenler: [Node.js](https://nodejs.org) 22 veya üzeri.

1. Proje klasöründe `.env` adlı bir dosya oluştur ve aşağıdaki "Ayarlar" bölümündeki içeriği yapıştır. `OPENROUTER_API_KEY` değerine kendi anahtarını yaz.
   ```powershell
   notepad .env
   ```
2. Paketleri yükle ve veritabanını oluştur:
   ```powershell
   npm install
   npx prisma migrate deploy
   ```
3. Uygulamayı başlat ve tarayıcıda http://localhost:3000 adresini aç:
   ```powershell
   npm run dev
   ```

İsteğe bağlı: `npm run db:seed-demo` hazır bir örnek hesap oluşturur (`juri@example.com` / `JuriHesabi2026`). Kendi hesabını "Kayıt ol" sayfasından da açabilirsin.

## Ayarlar (`.env`)

```bash
# Veritabanı (SQLite). Proje klasöründe dev.db dosyası olarak oluşur.
DATABASE_URL="file:./dev.db"

# Zorunlu: OpenRouter API anahtarı (https://openrouter.ai/keys adresinden ücretsiz alınır)
OPENROUTER_API_KEY=""

# İsteğe bağlı: kullanılacak modeller (virgülle ayrılmış, sırayla denenir).
# Boş bırakılırsa src/lib/openrouter.ts içindeki varsayılan liste kullanılır.
# OPENROUTER_MODELS="z-ai/glm-5.3:free,nvidia/nemotron-3.5-super-vl:free"

# "+10 dk ekle" test düğmesini açar (aşağıya bakın). Kapatmak için "false" yap.
DEMO_MODE="true"
```

`.env` ve `dev.db` git'e eklenmez. API anahtarını kimseyle paylaşma.

## Soru üretimi nasıl çalışır?

Sorular [OpenRouter](https://openrouter.ai) üzerinden **ücretsiz** yapay zekâ modelleriyle, sadece sunucuda üretilir (API anahtarı tarayıcıya gitmez).

1. Modeller sırayla denenir: GLM 5.3 → Nemotron Super → Gemma 4 (31B, 26B) → Intellect 4 → Nemotron Lightning.
2. Cevap parça parça (akış olarak) okunur. Model yazmaya devam ettiği sürece beklenir; 60 saniye boyunca hiç cevap gelmezse sıradaki modele geçilir.
3. Gelen sorular kontrol edilir: tam 10 soru, her soruda 4 farklı şık, tek doğru cevap, açıklama. Uymazsa hata modele söylenerek yeniden denenir.
4. Bütün modeller meşgulse (429 hatası) birkaç saniye beklenip liste baştan denenir.
5. Toplam bekleme en fazla **4 dakikadır**. Yine olmazsa öğrenciye anlaşılır bir hata gösterilir; çalışma kaybolmaz, sayfa yenilenerek tekrar denenebilir.

**Bilmen gerekenler:**
- Ücretsiz modeller sık sık yoğun olur. GLM müsaitse sorular yaklaşık 20 saniyede gelir; Nemotron'a düşülürse 1–3 dakika sürebilir.
- OpenRouter ücretsiz hesaplarda **günde 50 istek** sınırı uygular. Bir test, modeller meşgulse birkaç istek harcayabilir.
- Güncel ücretsiz modeller: https://openrouter.ai/models?q=free. Bir model kaldırılırsa listeyi `src/lib/openrouter.ts` içinde ya da `.env`'deki `OPENROUTER_MODELS` ile güncelle.

## Test aracı: "+10 dk ekle"

`DEMO_MODE="true"` iken, çalışma başladıktan sonra ekranda bir test kutusu çıkar. **"+10 dk ekle"** düğmesine her basışta sayaca 10 dakika eklenir. Böylece uyduları ve puanları denemek için gerçekten beklemen gerekmez. Bu düğme puanları anlamsızlaştırdığı için gerçek kullanımda `DEMO_MODE="false"` yapılmalıdır.

## Komutlar

| Komut | Ne yapar |
|---|---|
| `npm run dev` | Geliştirme sunucusunu başlatır (http://localhost:3000) |
| `npm run build` / `npm run start` | Üretim derlemesi / derlenmiş uygulamayı çalıştırır |
| `npm run lint` | Kod denetimi |
| `npm run db:migrate` | Şemayı değiştirdikten sonra yeni veritabanı göçü oluşturur |
| `npx prisma migrate deploy` | Bekleyen göçleri veritabanına uygular (güncellemeden sonra) |
| `npm run db:studio` | Veritabanını tarayıcıda gösterir |
| `npm run db:seed-demo` | Örnek hesabı oluşturur |

## Teknoloji ve proje yapısı

Next.js 16 (App Router, Server Actions) · React 19 · TypeScript · Tailwind CSS 4 · Prisma 7 + SQLite. Şifreler scrypt ile hash'lenir, oturum `httpOnly` çerezle tutulur. Arayüz Türkçe ve mobil uyumludur.

| Klasör / dosya | İçerik |
|---|---|
| `src/app/` | Sayfalar (`panel`, `gezegen`, `liderlik`, `istatistik`, `test`) ve sunucu işlemleri (`actions/`) |
| `src/components/` | Arayüz parçaları (ör. `planet.tsx` gezegen çizimi, `planet-customizer.tsx` kişiselleştirme) |
| `src/lib/openrouter.ts` | Yapay zekâ ile soru üretimi |
| `src/lib/subjects.ts`, `src/lib/school.ts` | Dersler ve sınıf/okul düzeyleri |
| `src/lib/planet-look.ts` | Gezegen dokuları, halkalar ve kilit puanları |
| `prisma/schema.prisma` | Veritabanı şeması |

## Sunucuya yayınlama (ileride)

Uygulama tek bir Node.js sürecidir. Bir Linux sunucuda `npm install && npx prisma migrate deploy && npm run build` ve ardından `npm run start` (ör. PM2 ile) yeterlidir. Önüne Nginx konursa:

- `proxy_read_timeout` en az `260s` olmalı (soru üretimi 4 dakikaya kadar sürebilir).
- `Host`, `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Host` ve `X-Forwarded-Proto` başlıkları iletilmeli (giriş sınırlayıcı ve güvenli çerez bunlara bakar).

SQLite tek bir dosyadır. Verilerin kalıcı olması için sunucunun diski kalıcı olmalı; dosyanın düzenli yedeğini al.

## Bilinen kısıtlar

- Öğrencinin kronometre açıkken gerçekten çalıştığı doğrulanamaz; test doğruluğu bunu kısmen dengeler.
- Hız sınırlayıcılar bellekte tutulur; sunucu yeniden başlayınca sıfırlanır.
- E-posta doğrulama ve şifre sıfırlama yoktur.
- Öğrencinin yazdığı çalışma konusu, liderlikten açılan gezegende diğer öğrencilere de görünür.
