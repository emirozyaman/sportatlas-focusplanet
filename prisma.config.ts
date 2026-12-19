import "dotenv/config";
import { defineConfig, env } from "prisma/config";

// Prisma komutlarının (migrate, generate, studio) ayarları.
// Veritabanı adresi .env dosyasındaki DATABASE_URL değerinden okunur.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
