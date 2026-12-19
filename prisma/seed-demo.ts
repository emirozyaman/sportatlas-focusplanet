import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { hashPassword } from "../src/lib/password";
import { validateSignup } from "../src/lib/validation";

// Jüri için hazır TEST HESABI oluşturur. Kullanım:  npm run db:seed-demo
//
// - Tekrar çalıştırmak güvenlidir: hesap varsa sadece adı/sınıfı/şifresi sıfırlanır, çalışma geçmişine dokunulmaz.
// - Hesap BOŞ başlar (sahte kubbe, puan ya da liderlik verisi eklenmez). Jüri, çalışma ekranındaki
//   "+10 dk ekle" butonuyla (DEMO_MODE="true" iken) dakikalar içinde gerçek akışı deneyebilir.
// - Bu bilgiler README.md'de de yazılıdır; yarışma bitince hesabı silin ya da şifreyi değiştirin.
const DEMO = {
  name: "Jüri Hesabı",
  email: "juri@example.com",
  password: "JuriHesabi2026",
  grade: "10",
};

async function main() {
  // Uygulamadaki kayıt formuyla AYNI doğrulama kuralları (kurallara uymayan bir hesap oluşmasın)
  const { errors, hasErrors, data } = validateSignup(DEMO);
  if (hasErrors) {
    throw new Error(`Demo hesabı kurallara uymuyor: ${JSON.stringify(errors)}`);
  }

  const passwordHash = await hashPassword(data.password);
  const existing = await prisma.user.findUnique({ where: { email: data.email }, select: { id: true } });

  if (existing) {
    await prisma.user.update({
      where: { id: existing.id },
      data: { name: data.name, grade: data.grade, passwordHash },
    });
    console.log(`Demo hesabı zaten vardı; şifresi ve bilgileri sıfırlandı: ${data.email}`);
  } else {
    await prisma.user.create({
      data: { name: data.name, email: data.email, passwordHash, grade: data.grade },
    });
    console.log(`Demo hesabı oluşturuldu: ${data.email}`);
  }
  console.log(`Giriş: ${data.email} / ${DEMO.password}`);
}

main()
  .catch((error) => {
    console.error("Demo hesabı oluşturulamadı:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
