-- DialoPal v3: oyunlaştırma, düello, ilgi alanları, AI karneleri, hatırlatmalar.
-- Tekrar çalıştırılabilir (IF NOT EXISTS).

-- Her XP kazanımı bir satır. Lig, görev ilerlemesi ve rozetler buradan hesaplanır.
-- ref: tek seferlik ödüllerin anahtarı (ör. "2026-12-21:review5"); UNIQUE sayesinde
-- aynı görev ödülü iki kez verilemez. ref NULL olan satırlar serbestçe tekrar edebilir.
CREATE TABLE IF NOT EXISTS xp_events (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    kind VARCHAR(20) NOT NULL,
    points INT NOT NULL,
    ref VARCHAR(64) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_xp_user_time (user_id, created_at),
    KEY idx_xp_user_kind (user_id, kind, created_at),
    UNIQUE KEY uniq_xp_ref (user_id, kind, ref),
    CONSTRAINT fk_xp_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS user_badges (
    user_id INT NOT NULL,
    badge VARCHAR(30) NOT NULL,
    earned_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, badge),
    CONSTRAINT fk_badge_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- İlgi alanları (virgülle ayrılmış anahtarlar) ve e-posta hatırlatma tercihi
ALTER TABLE users ADD COLUMN IF NOT EXISTS interests VARCHAR(255) NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS reminder_opt_in TINYINT(1) NOT NULL DEFAULT 1;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_reminder_on DATE NULL;

-- Arkadaşla kelime düellosu: iki taraf aynı 10 kelimeyi sırayla (ayrı zamanlarda) çözer
CREATE TABLE IF NOT EXISTS duels (
    id INT AUTO_INCREMENT PRIMARY KEY,
    challenger_id INT NOT NULL,
    opponent_id INT NOT NULL,
    word_ids VARCHAR(255) NOT NULL,
    challenger_score INT NULL,
    challenger_ms INT NULL,
    opponent_score INT NULL,
    opponent_ms INT NULL,
    status ENUM('pending','done','declined') NOT NULL DEFAULT 'pending',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    finished_at DATETIME NULL,
    KEY idx_duel_opp (opponent_id, status),
    KEY idx_duel_chal (challenger_id, status),
    CONSTRAINT fk_duel_chal FOREIGN KEY (challenger_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_duel_opp FOREIGN KEY (opponent_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- AI'nın bir sohbet için hazırladığı karne (sohbet başına bir kez üretilir, sonra okunur)
CREATE TABLE IF NOT EXISTS ai_reports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    source ENUM('ai','match') NOT NULL,
    source_id INT NOT NULL,
    report TEXT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uniq_report (user_id, source, source_id),
    CONSTRAINT fk_report_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- AI rol oyunu görevlerinde ilerleme: ai_chats'e görev ve tamamlanma
ALTER TABLE ai_chats ADD COLUMN IF NOT EXISTS mission VARCHAR(30) NULL;
ALTER TABLE ai_chats ADD COLUMN IF NOT EXISTS mission_done_at DATETIME NULL;
