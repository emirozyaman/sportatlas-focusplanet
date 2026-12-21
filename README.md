# Focus Planet

- **Takım Adı:** SportAtlas
- **Takım Numarası:** Group 12
- **Takım Üyeleri:** Hakan Çalışkan, Emir Özyaman, Abdullah Can Şencan
- **Canlı Uygulama URL:** https://group12.gdgoncampusyu.com




## Test / Demo Hesabı

Uygulamada kayıt ve giriş vardır. Jüri için hazır hesap:

- **Kullanıcı adı / E-posta:** `juri@example.com`
- **Şifre:** `JuriHesabi2026`

Bu hesap `npm run db:seed-demo` komutuyla oluşturulur (aşağıdaki kurulum adımlarında var; komut tekrar çalıştırılabilir). Hesap **boş** başlar: puan ya da liderlik verisi eklenmez. İsterseniz "Kayıt ol" sayfasından kendi hesabınızı da açabilirsiniz.

**10 dakika beklemeden denemek için:** Çalışma başladıktan sonra ekranda "🧪 Jüri test aracı" kutusu çıkar (`DEMO_MODE="true"` iken). **"+10 dk ekle"** düğmesine bastıkça sayaca 10 dakika eklenir. Gerçek kullanımda bu düğme yoktur (`DEMO_MODE="false"`).

## Problem ve Çözüm

İlkokul, ortaokul ve lise öğrencilerinin (1-12. sınıf) düzenli ders çalışma alışkanlığı kazanması zordur ve "çalıştım" demek kolaydır. Focus Planet, öğrencinin çalıştığı süreyi sunucuda ölçer, çalıştığı konudan MEB müfredatına uygun 10 soruluk bir test üretir ve **puanı süre × doğruluk yüzdesi** olarak hesaplar: süre kadar, çalışmayı gerçekten öğrenip öğrenmediği de sayılır. Kazanılan puan, öğrencinin kendi gezegenine eklenen bir uyduya dönüşür; toplam puan arttıkça gezegen için yeni dokular (Okyanus, Orman, Buz, Lav, Nebula) ve halkalar açılır, öğrenci gezegenini bunlarla kişiselleştirir; öğrenciler haftalık liderlik tablosunda (İlkokul, Ortaokul, Lise veya Tümü) yarışır ve birbirlerinin gezegenlerini salt okunur görebilir.

## Agentic Mimari

Uygulama tek bir prompt ile metin döndürmez: yapay zekâ çağrısı, sunucuda çalışan çok adımlı ve **doğrulamalı** bir akışın içindedir. Bunu dürüstçe belirtelim: bu bir **araç çağıran (tool-calling) ajan, RAG ya da uzun süreli bellekli bir sistem değildir**. Model, kendi başına araç seçmez; kararlar ve doğrulamalar sunucudaki deterministik kod katmanlarında verilir.

- **Kullanılan LLM Sağlayıcı / Model:** [OpenRouter](https://openrouter.ai) (OpenAI uyumlu API) üzerinden ücretsiz modeller. Önce `z-ai/glm-5.3:free` denenir; hata verir ya da yanıt vermezse sırayla `nvidia/nemotron-3.5-super-vl:free` ve `google/gemma-4-26b-a4b-it:free` yedek olarak kullanılır. Model listesi `.env` içinde `OPENROUTER_MODELS` ile değiştirilebilir. Çağrı yalnızca sunucuda yapılır, API anahtarı tarayıcıya gitmez.
- **Agent Araçları (Tools):** Modele function-calling ile araç verilmedi. Akışın "araçları" sunucu tarafındaki şu adımlardır:
  - **Soru üretici (prompt + yapılandırılmış çıktı):** Ders, serbest konu ve sınıf seviyesiyle (ilkokul, ortaokul veya lise) MEB müfredatına uygun, kolaydan zora (3 kolay, 4 orta, 3 zor) 10 soru ister. Cevap **JSON Schema** ile biçimlendirilir.
  - **Doğrulayıcı (`parseQuestions`):** Gelen cevabı katı kurallarla kontrol eder: tam 10 soru, her soruda tam 4 farklı şık, geçerli doğru şık numarası, açıklama var mı, tekrar eden soru yok, "Hepsi/Hiçbiri" gibi şıklar yok.
  - **Geri bildirimli yeniden deneme ve yedek modeller:** Cevap geçersizse nedeni modele söylenerek yeniden denenir; model hata verir ya da 60 saniye içinde yanıt vermezse sıradaki modele geçilir. Toplam bekleme en fazla 2 dakikadır; yine olmazsa öğrenciye anlaşılır bir hata gösterilir.
  - **Şık karıştırıcı:** Doğru şık hep aynı yere düşmesin diye şıklar sunucuda karıştırılır.
  - **Puanlayıcı ve uydu yerleştirici:** Cevaplar sunucuda puanlanır; uydu boyutu belirlenir ve uydu, gezegenin etrafındaki yörüngelerden birine yerleşip yavaşça döner.
- **Çok Adımlı Akış:**
  1. Öğrenci ders ve serbest konu seçip kronometreyi başlatır -> **sunucu** başlangıç zamanını kaydeder; bitirince süre sunucuda hesaplanır (10 dk altı: uydu yok; 180 dk üstü 180 sayılır).
  2. Sunucu yapay zekâdan (OpenRouter) 10 soruyu üretir -> çıktı doğrulanır (geçersizse geri bildirimle yeniden denenir), şıklar karıştırılır ve veritabanına kaydedilir. Tarayıcıya **yalnızca soru ve şıklar** gider; doğru cevaplar test gönderilene kadar sunucuda kalır.
  3. Öğrenci cevapları gönderir -> doğruluk sunucuda hesaplanır, **puan = min(dakika, 180) × doğruluk oranı**, uydu boyutu belirlenir (puan < 20 küçük, 20–60 orta, 60 ve üstü büyük) ve uydu gezegenin yörüngesine eklenir; sonuç ve açıklamalar öğrenciye gösterilir.

## Teknoloji Yığını ve Sunucu Yayını

- **Frontend:** Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS 4; gezegen çizimi SVG ile. Arayüz Türkçe ve mobil uyumludur.
- **Backend:** Next.js Server Actions ve sunucu bileşenleri (ayrı bir API sunucusu yok). Şifreler scrypt ile hash'lenir, oturum `httpOnly` çerezle tutulur.
- **Veritabanı:** SQLite (tek dosya) + Prisma 7 (`better-sqlite3` bağdaştırıcısı).
- **Deploy Yöntemi:** Önerilen yöntem: `next start` sürecini **PM2** ile çalıştırıp önüne **Nginx** ters vekil koymak (adımlar aşağıda). _Gerçek sunucuda farklı bir yöntem kullanıldıysa bu satır güncellenmelidir._
- **Kullanılan Hazır Template / Starter / MCP (varsa):** `create-next-app` başlangıç şablonu (hazır bir arayüz şablonu kullanılmadı). Geliştirme sürecinde Claude Code (yapay zekâ kodlama asistanı) ve kütüphane belgelerini sorgulamak için Context7 MCP'si kullanıldı. Uygulamanın kendisi MCP kullanmaz.

### Sunucuya yayınlama (PM2 + Nginx önerisi)

Gerekenler: Node.js 22 LTS veya üzeri (en az 20.19), `npm`, PM2 (`npm install -g pm2`), Nginx.

```bash
git clone <repo-adresi> calisma-gezegeni && cd calisma-gezegeni
nano .env                     # "Ortam değişkenleri" bölümündeki içeriği yapıştırıp OPENROUTER_API_KEY'i yazın
npm install                   # DİKKAT: --omit=dev kullanmayın; derleme için dev paketleri gerekir
npx prisma migrate deploy     # veritabanı tablolarını oluşturur
npm run db:seed-demo          # jüri test hesabını oluşturur (tekrar çalıştırılabilir)
npm run build
PORT=3000 pm2 start npm --name calisma-gezegeni -- start
pm2 save
```

Güncelleme (yeni sürüm çekildiğinde): `git pull && npm install && npx prisma migrate deploy && npm run build && pm2 restart calisma-gezegeni`. `migrate deploy` adımı atlanmamalı: yeni özellikler (ör. gezegen kişiselleştirme) veritabanına yeni alanlar ekler.

Nginx (`/etc/nginx/sites-available/...`) örnek ayarı. Başlıkların hepsi gereklidir: giriş sınırlayıcı gerçek IP'yi `X-Real-IP`'den okur, sunucu işlemleri (Server Actions) `Host` / `X-Forwarded-Host` ile köken kontrolü yapar, çerezin `Secure` olup olmayacağı `X-Forwarded-Proto`'dan anlaşılır:

```nginx
server {
    listen 80;
    server_name groupX.gdgoncampusyu.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 150s;  # soru üretimi, yedek modellere geçilirse 2 dakikaya kadar sürebilir
    }
}
```

Yayın notları:

- Site **HTTPS olmadan** (`http://...`) yayınlanıyorsa çerez otomatik olarak `Secure` yapılmaz, giriş çalışır. HTTPS'e geçince `X-Forwarded-Proto: https` ile otomatik `Secure` olur. Gerekirse `.env` içinde `COOKIE_SECURE="true"` / `"false"` ile zorlanabilir.
- `DATABASE_URL="file:./dev.db"` dosyası, uygulamanın başlatıldığı klasörde oluşur. Öğrenci verisi içerdiği için git'e eklenmez; yedeğini alın (SQLite tek dosyadır).
- Gerçek kullanımda `DEMO_MODE="false"` yapıp uygulamayı `pm2 restart calisma-gezegeni --update-env` ile yeniden başlatın.

### Ortam değişkenleri (`.env`)

Proje klasöründe `.env` adlı bir dosya oluşturup aşağıdakini yapıştırın. Bu dosya git'e eklenmez; API anahtarını kimseyle paylaşmayın.

```bash
# Veritabanı (SQLite). Dosya proje klasöründe dev.db olarak oluşur.
DATABASE_URL="file:./dev.db"

# Zorunlu: OpenRouter API anahtarı (https://openrouter.ai/keys adresinden ücretsiz alınır)
OPENROUTER_API_KEY=""

# İsteğe bağlı: kullanılacak modeller, virgülle ayrılmış sırayla denenir.
# Boş bırakılırsa: z-ai/glm-5.3:free, nvidia/nemotron-3.5-super-vl:free, google/gemma-4-26b-a4b-it:free
# OPENROUTER_MODELS="z-ai/glm-5.3:free,nvidia/nemotron-3.5-super-vl:free"

# Jüri test aracını ("+10 dk ekle" düğmesi) açar. Gerçek kullanımda "false" yapın.
DEMO_MODE="true"

# İsteğe bağlı: oturum çerezinin Secure olup olmayacağını zorlar (normalde otomatik)
# COOKIE_SECURE="true"
```

## Kurulum ve Çalıştırma (Lokal)

1. Proje klasöründe `.env` dosyasını oluşturup yukarıdaki "Ortam değişkenleri" içeriğini yapıştırın ve `OPENROUTER_API_KEY` değerini girin.
   - Windows (PowerShell): `notepad .env` (dosya yoksa oluşturmayı sorar)
   - macOS / Linux: `nano .env`
2. Bağımlılıkları yükleyin ve uygulamayı başlatın (Node.js 22 LTS veya üzeri önerilir, en az 20.19):
   - `npm install`
   - `npx prisma migrate deploy` (veritabanını oluşturur)
   - `npm run db:seed-demo` (isteğe bağlı: jüri test hesabını oluşturur)
   - `npm run dev`
3. Tarayıcıda http://localhost:3000 adresini açın.

Diğer komutlar: `npm run build` (üretim derlemesi), `npm run start` (derlenmiş uygulamayı çalıştırır), `npm run lint`, `npm run db:studio` (veritabanını tarayıcıda gösterir).

## Bilinen Kısıtlar (varsa)


- **Tool-calling, RAG ve bellek yoktur** (Agentic Mimari bölümüne bakınız). Soru üretimi genelde 15–25 saniye sürer (denemelerde GLM ile yaklaşık 17–20 sn); ilk model yanıt vermezse yedek modellere geçildiği için en çok 2 dakika beklenir. Ücretsiz modeller yoğun saatlerde yavaşlayabilir ya da geçici olarak yanıt vermeyebilir; OpenRouter'ın ücretsiz modellerinde istek sınırları da vardır. Hiçbir model yanıt vermezse öğrenciye anlaşılır bir hata gösterilir ve çalışma kaybolmaz.
- **Çalışmanın gerçekten yapıldığı doğrulanamaz.** Süre sunucuda ölçülür ve test doğruluğu puana katılır, ancak öğrencinin kronometre açıkken gerçekten çalıştığı bilinemez.
- **`DEMO_MODE="true"` iken "+10 dk ekle" düğmesi vardır** ve puanları anlamsızlaştırır; yalnızca jüri testi içindir. Gerçek kullanımda kapatılmalıdır.
- Hız sınırlayıcılar (giriş, kayıt, çalışma başlatma, soru üretimi) **bellekte** tutulur; sunucu yeniden başlayınca sıfırlanır ve yalnızca tek sunucu sürecinde doğru çalışır. IP sınırı için Nginx başlıkları gerekir.
- Öğrencinin yazdığı çalışma konusu, liderlik tablosundan açılan gezegende diğer öğrencilere de görünür (e-posta ve tam soyad görünmez).
- E-posta doğrulama, şifre sıfırlama ve liderlik tablosundan çıkma seçeneği yoktur.
- Formlar, sayfa tarayıcıda tamamen yüklenmeden (JavaScript çalışmadan) gönderilemez.
- Demo hesabının bilgileri bu dosyada herkese açıktır; yarışma bitince hesabı silin ya da şifresini değiştirin.
