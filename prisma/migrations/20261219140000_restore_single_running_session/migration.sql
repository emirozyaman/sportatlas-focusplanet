-- Bir öğrencinin aynı anda en fazla BİR devam eden (RUNNING) çalışma oturumu olabilir.
-- Bu kural hile engelleyicidir: iki sekmeden aynı anda "Başlat"a basıp aynı süreyi iki oturuma
-- saydırmayı veritabanı seviyesinde imkânsız kılar.
--
-- Neden yeniden kuruluyor? "session_time_multiplier" geçişi tabloyu yeniden oluşturduğu için, geçişlerin
-- farklı sırada uygulandığı veritabanlarında bu indeks düşmüştü. IF NOT EXISTS sayesinde indeks zaten
-- varsa (sıfırdan kurulumlarda olduğu gibi) hiçbir şey yapılmaz.
-- (Prisma şeması kısmi indeksleri ifade edemediği için SQL ile yazıldı.)
CREATE UNIQUE INDEX IF NOT EXISTS "StudySession_one_running_per_user"
ON "StudySession"("userId")
WHERE "status" = 'RUNNING';

-- Artık kullanılmayan (şemada olmayan) jüri "zaman çarpanı" sütunu kaldırılır.
ALTER TABLE "StudySession" DROP COLUMN "timeMultiplier";