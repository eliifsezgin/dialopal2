-- ============================================================
-- MIGRATION: moderatör paneli ve kademeli yaptırımlar
-- Bir kez çalıştır (phpMyAdmin > dialopal_db > SQL sekmesi).
-- Kademeler: uyarı -> geçici kısıtlama -> askıya alma (is_active = 0)
-- ============================================================

-- Moderatör yetkisi
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_admin TINYINT(1) NOT NULL DEFAULT 0;

-- Uyarı: kullanıcı ana sayfada bir uyarı görür (okuyunca kapanır)
ALTER TABLE users ADD COLUMN IF NOT EXISTS warned_at DATETIME NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS warning_seen TINYINT(1) NOT NULL DEFAULT 1;

-- Geçici kısıtlama: bu tarihe kadar gerçek kişilerle eşleşemez ve mesaj gönderemez
ALTER TABLE users ADD COLUMN IF NOT EXISTS restricted_until DATETIME NULL;

-- Şikayetin kim tarafından, ne zaman ve nasıl sonuçlandırıldığı
ALTER TABLE user_reports ADD COLUMN IF NOT EXISTS reviewed_by INT NULL;
ALTER TABLE user_reports ADD COLUMN IF NOT EXISTS reviewed_at DATETIME NULL;
ALTER TABLE user_reports ADD COLUMN IF NOT EXISTS action_taken VARCHAR(20) NULL;
ALTER TABLE user_reports ADD COLUMN IF NOT EXISTS admin_note TEXT NULL;
CREATE INDEX IF NOT EXISTS idx_reports_status ON user_reports (status, reported_id);

-- Bir kullanıcıyı moderatör yapmak için (id'yi kendi hesabınla değiştir):
--   UPDATE users SET is_admin = 1 WHERE id = 15;
