-- Bir öğrencinin aynı anda en fazla BİR devam eden (RUNNING) çalışma oturumu olabilir.
-- Bu kısmi (partial) benzersiz indeks, uygulama kodunda hata olsa veya iki sekmeden
-- aynı anda "Başlat"a basılsa bile veritabanının kuralı çiğnetmemesini sağlar.
-- (Prisma şema dosyası kısmi indeksleri ifade edemediği için SQL ile yazıldı.)
CREATE UNIQUE INDEX "StudySession_one_running_per_user"
ON "StudySession"("userId")
WHERE "status" = 'RUNNING';
