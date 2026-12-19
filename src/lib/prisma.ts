import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@/generated/prisma/client";

// Geliştirme modunda Next.js dosyaları sık yeniden yüklediği için
// her seferinde yeni bağlantı açmamak adına istemciyi global'de saklarız.
// Anahtar adı ("planetPrisma"): şema değişip istemci yeniden üretildiğinde, açık bir geliştirme
// sunucusunun ESKİ istemciyi bellekte tutmaması için bu ad değiştirilir.
const globalForPrisma = globalThis as unknown as { planetPrisma?: PrismaClient };

function createClient() {
  const adapter = new PrismaBetterSqlite3({
    url: process.env.DATABASE_URL ?? "file:./dev.db",
  });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.planetPrisma ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.planetPrisma = prisma;
}
