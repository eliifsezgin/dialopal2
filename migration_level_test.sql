-- ============================================================
-- MIGRATION: seviye testi takibi + dil filtresi
-- Bir kez çalıştır (phpMyAdmin > dialopal_db > SQL sekmesi).
-- "IF NOT EXISTS" sayesinde sütun zaten varsa hata vermez
-- (XAMPP'in kullandığı MariaDB bunu destekler).
-- ============================================================

-- 1) Seviye testi: NULL = kullanıcı testi henüz tamamlamadı
ALTER TABLE users ADD COLUMN IF NOT EXISTS level_test_completed_at DATETIME NULL;

-- Daha önce giriş yapmış mevcut kullanıcılar testi bir daha görmesin.
-- (Eski kod ilk girişi last_login'e göre belirliyordu.)
UPDATE users SET level_test_completed_at = NOW()
WHERE last_login IS NOT NULL AND level_test_completed_at IS NULL;

-- 2) Dil filtresi: kullanıcının öğrendiği dil ve kelimenin dili.
-- İlk aşamada tek dil çifti hedefleniyor (Türkçe -> İngilizce), bu yüzden
-- varsayılan 'en'. Eşleştirme (matching_lib.php) de users.target_language
-- sütununu kullanıyor.
ALTER TABLE users      ADD COLUMN IF NOT EXISTS target_language VARCHAR(10) NOT NULL DEFAULT 'en';
ALTER TABLE match_queue ADD COLUMN IF NOT EXISTS target_language VARCHAR(10) NOT NULL DEFAULT 'en';
ALTER TABLE vocabulary ADD COLUMN IF NOT EXISTS language_code   VARCHAR(10) NOT NULL DEFAULT 'en';

-- Kayıt formu bu iki sütunu doldurmuyor; varsayılan olmadan strict modda
-- kayıt (INSERT) hata verir.
ALTER TABLE users
    MODIFY native_language_code VARCHAR(5) NOT NULL DEFAULT 'tr',
    MODIFY target_language_code VARCHAR(5) NOT NULL DEFAULT 'en';
UPDATE users SET native_language_code = 'tr' WHERE native_language_code = '';
UPDATE users SET target_language_code = 'en' WHERE target_language_code = '';

-- Dil + seviye ile yapılan kelime sorgusu için indeks
CREATE INDEX IF NOT EXISTS idx_vocab_lang_level ON vocabulary (language_code, level);
