# Çalışma Gezegeni

- **Takım Adı:** SportAtlas
- **Takım Numarası:** Group X
- **Takım Üyeleri:** Hakan Çalışkan, Emir Özyaman, Abdullah Can Şencan
- **Canlı Uygulama URL:** http://groupX.gdgoncampusyu.com
- **Sunum / Slayt Linki (varsa):** _(henüz eklenmedi)_

> Not: `Group X`, `groupX` ve sunum linki yarışma tarafından verilen bilgilerle güncellenecektir.

## Test / Demo Hesabı

Uygulamada kayıt ve giriş vardır. Jüri için hazır hesap:

- **Kullanıcı adı / E-posta:** `juri@example.com`
- **Şifre:** `JuriHesabi2026`

Bu hesap `npm run db:seed-demo` komutuyla oluşturulur (aşağıdaki kurulum adımlarında var; komut tekrar çalıştırılabilir). Hesap **boş** başlar: sahte kubbe, puan ya da liderlik verisi eklenmez. İsterseniz "Kayıt ol" sayfasından kendi hesabınızı da açabilirsiniz.

**10 dakika beklemeden denemek için:** Çalışma başladıktan sonra ekranda "🧪 Jüri test aracı" kutusu çıkar (`DEMO_MODE="true"` iken). **"+10 dk ekle"** düğmesine bastıkça sayaca 10 dakika eklenir. Gerçek kullanımda bu düğme yoktur (`DEMO_MODE="false"`).

## Problem ve Çözüm

Lise öğrencilerinin düzenli ders çalışma alışkanlığı kazanması zordur ve "çalıştım" demek kolaydır. Çalışma Gezegeni, öğrencinin çalıştığı süreyi sunucuda ölçer, çalıştığı konudan MEB müfredatına uygun 10 soruluk bir test üretir ve **puanı süre × doğruluk** olarak hesaplar: süre kadar, çalışmayı gerçekten öğrenip öğrenmediği de sayılır. Kazanılan puan, öğrencinin kendi gezegenine eklenen bir kubbeye dönüşür; öğrenciler haftalık liderlik tablosunda yarışır ve birbirlerinin gezegenlerini salt okunur görebilir.

## Agentic Mimari

Uygulama tek bir prompt ile metin döndürmez: yapay zekâ çağrısı, sunucuda çalışan çok adımlı ve **doğrulamalı** bir akışın içindedir. Bunu dürüstçe belirtelim: bu bir **araç çağıran (tool-calling) ajan, RAG ya da uzun süreli bellekli bir sistem değildir**. Model, kendi başına araç seçmez; kararlar ve doğrulamalar sunucudaki deterministik kod katmanlarında verilir.

- **Kullanılan LLM Sağlayıcı / Model:** Google Gemini, varsayılan model `gemini-3.5-flash-lite` (`@google/genai` ile; `GEMINI_MODEL` ile değiştirilebilir). Çağrı yalnızca sunucuda yapılır, API anahtarı tarayıcıya gitmez.
- **Agent Araçları (Tools):** Modele function-calling ile araç verilmedi. Akışın "araçları" sunucu tarafındaki şu adımlardır:
  - **Soru üretici (prompt + yapılandırılmış çıktı):** Ders, serbest konu ve sınıf seviyesiyle MEB müfredatına uygun, kolaydan zora (3 kolay, 4 orta, 3 zor) 10 soru ister. Cevap **JSON Schema** ile biçimlendirilir.
  - **Doğrulayıcı (`parseQuestions`):** Gelen cevabı katı kurallarla kontrol eder: tam 10 soru, her soruda tam 4 farklı şık, geçerli doğru şık numarası, açıklama var mı, tekrar eden soru yok, "Hepsi/Hiçbiri" gibi şıklar yok.
  - **Geri bildirimli yeniden deneme:** Cevap geçersizse nedeni modele söylenerek bir kez daha denenir; yine olmazsa öğrenciye anlaşılır bir hata gösterilir.
  - **Şık karıştırıcı:** Doğru şık hep aynı yere düşmesin diye şıklar sunucuda karıştırılır.
  - **Puanlayıcı ve kubbe yerleştirici:** Cevaplar sunucuda puanlanır; kubbe boyutu belirlenir ve gezegende boş bir konum seçilir.
- **Çok Adımlı Akış:**
  1. Öğrenci ders ve serbest konu seçip kronometreyi başlatır -> **sunucu** başlangıç zamanını kaydeder; bitirince süre sunucuda hesaplanır (10 dk altı: kubbe yok; 180 dk üstü 180 sayılır).
  2. Sunucu Gemini'den 10 soruyu üretir -> çıktı doğrulanır (geçersizse geri bildirimle yeniden denenir), şıklar karıştırılır ve veritabanına kaydedilir. Tarayıcıya **yalnızca soru ve şıklar** gider; doğru cevaplar test gönderilene kadar sunucuda kalır.
  3. Öğrenci cevapları gönderir -> doğruluk sunucuda hesaplanır, **puan = min(dakika, 180) × doğruluk oranı**, kubbe boyutu belirlenir (puan < 20 küçük, 20–60 orta, 60 ve üstü büyük) ve kubbe gezegene eklenir; sonuç ve açıklamalar öğrenciye gösterilir.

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
cp .env.example .env          # sonra: nano .env  (GEMINI_API_KEY'i yazın)
npm install                   # DİKKAT: --omit=dev kullanmayın; derleme için dev paketleri gerekir
npx prisma migrate deploy     # veritabanı tablolarını oluşturur
npm run db:seed-demo          # jüri test hesabını oluşturur (tekrar çalıştırılabilir)
npm run build
PORT=3000 pm2 start npm --name calisma-gezegeni -- start
pm2 save
```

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
        proxy_read_timeout 90s;   # soru üretimi birkaç on saniye sürebilir
    }
}
```

Yayın notları:

- Site **HTTPS olmadan** (`http://...`) yayınlanıyorsa çerez otomatik olarak `Secure` yapılmaz, giriş çalışır. HTTPS'e geçince `X-Forwarded-Proto: https` ile otomatik `Secure` olur. Gerekirse `.env` içinde `COOKIE_SECURE="true"` / `"false"` ile zorlanabilir.
- `DATABASE_URL="file:./dev.db"` dosyası, uygulamanın başlatıldığı klasörde oluşur. Öğrenci verisi içerdiği için git'e eklenmez; yedeğini alın (SQLite tek dosyadır).
- Gerçek kullanımda `DEMO_MODE="false"` yapıp uygulamayı `pm2 restart calisma-gezegeni --update-env` ile yeniden başlatın.

## Kurulum ve Çalıştırma (Lokal)

1. `.env.example` dosyasını `.env` olarak kopyalayıp gerekli anahtarları girin (en az `GEMINI_API_KEY`; anahtarı https://aistudio.google.com/apikey adresinden alabilirsiniz).
   - Windows (PowerShell): `copy .env.example .env`
   - macOS / Linux: `cp .env.example .env`
2. Bağımlılıkları yükleyin ve uygulamayı başlatın (Node.js 22 LTS veya üzeri önerilir, en az 20.19):
   - `npm install`
   - `npx prisma migrate deploy` (veritabanını oluşturur)
   - `npm run db:seed-demo` (isteğe bağlı: jüri test hesabını oluşturur)
   - `npm run dev`
3. Tarayıcıda http://localhost:3000 adresini açın.

Diğer komutlar: `npm run build` (üretim derlemesi), `npm run start` (derlenmiş uygulamayı çalıştırır), `npm run lint`, `npm run db:studio` (veritabanını tarayıcıda gösterir).

## Bilinen Kısıtlar (varsa)

- **Soruların doğruluğu garanti değildir.** Sorular bir dil modeli tarafından üretilir. Denemelerde bir fizik sorusunda hatalı cevap anahtarı gözlemlendi. Şu an soruları ayrıca denetleyen ikinci bir "doğrulayıcı model" adımı yoktur; doğrulama biçim ve tutarlılık kurallarıyla sınırlıdır.
- **Tool-calling, RAG ve bellek yoktur** (Agentic Mimari bölümüne bakınız). Soru üretimi genelde birkaç saniye sürer (denemelerde yaklaşık 5 sn); en çok yaklaşık 50 saniye beklenir. Gemini erişilemezse öğrenciye anlaşılır bir hata gösterilir ve çalışma kaybolmaz.
- **Çalışmanın gerçekten yapıldığı doğrulanamaz.** Süre sunucuda ölçülür ve test doğruluğu puana katılır, ancak öğrencinin kronometre açıkken gerçekten çalıştığı bilinemez.
- **`DEMO_MODE="true"` iken "+10 dk ekle" düğmesi vardır** ve puanları anlamsızlaştırır; yalnızca jüri testi içindir. Gerçek kullanımda kapatılmalıdır.
- Hız sınırlayıcılar (giriş, kayıt, çalışma başlatma, soru üretimi) **bellekte** tutulur; sunucu yeniden başlayınca sıfırlanır ve yalnızca tek sunucu sürecinde doğru çalışır. IP sınırı için Nginx başlıkları gerekir.
- Öğrencinin yazdığı çalışma konusu, liderlik tablosundan açılan gezegende diğer öğrencilere de görünür (e-posta ve tam soyad görünmez).
- E-posta doğrulama, şifre sıfırlama ve liderlik tablosundan çıkma seçeneği yoktur.
- Formlar, sayfa tarayıcıda tamamen yüklenmeden (JavaScript çalışmadan) gönderilemez.
- Demo hesabının bilgileri bu dosyada herkese açıktır; yarışma bitince hesabı silin ya da şifresini değiştirin.
