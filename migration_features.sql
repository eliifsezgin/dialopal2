-- ============================================================
-- MIGRATION: profil, şifre sıfırlama, arkadaşlar, kelime avı
-- Bir kez çalıştır (phpMyAdmin > dialopal_db > SQL). Tekrar çalıştırmak zararsız.
-- ============================================================

-- Profil: en uzun seri
ALTER TABLE users ADD COLUMN IF NOT EXISTS longest_streak INT NOT NULL DEFAULT 0;
UPDATE users SET longest_streak = GREATEST(longest_streak, IFNULL(streak_count, 0));

-- Şifre sıfırlama: token'ın kendisi değil, SHA-256 özeti saklanır
CREATE TABLE IF NOT EXISTS password_resets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    token_hash CHAR(64) NOT NULL,
    expires_at DATETIME NOT NULL,
    used_at DATETIME NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uniq_token_hash (token_hash),
    KEY idx_resets_user (user_id, created_at),
    CONSTRAINT fk_resets_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Kelime avı: kullanıcıların kendi eklediği kelimeler vocabulary.user_id ile işaretlenir.
-- Eski benzersizlik kuralı (word, dil, çeviri dili) aynı kelimeyi iki kullanıcının
-- ayrı ayrı eklemesini engelliyordu; sahibi de anahtara katılıyor.
-- owner_key: user_id NULL ise 0 (NULL'lar UNIQUE'te birbirinden farklı sayılır;
-- böylece ortak kelimelerde tekrar engeli korunur).
ALTER TABLE vocabulary ADD COLUMN IF NOT EXISTS owner_key INT AS (IFNULL(user_id, 0)) PERSISTENT;
ALTER TABLE vocabulary DROP INDEX IF EXISTS uniq_word_lang_pair;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_word_lang_owner
    ON vocabulary (word, language_code, translation_language_code, owner_key);

-- Arkadaşlar: arkadaşla açılan sohbetler rastgele eşleşmelerden ayrılır
-- (eşleştirme yalnızca 'random' sohbetlere bakar).
ALTER TABLE matches ADD COLUMN IF NOT EXISTS kind ENUM('random','friend') NOT NULL DEFAULT 'random';
