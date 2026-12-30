-- Aşama 4 · beceri bazlı tekrar basamakları ve görev denemeleri (yeni tablolar; mevcut tablolara dokunulmaz)
-- Geri alma: migration_asama4_geri.sql
CREATE TABLE IF NOT EXISTS word_skill (
  user_id INT NOT NULL,
  word_id INT NOT NULL,
  skill ENUM('recognize','listen','use') NOT NULL,
  step TINYINT NOT NULL DEFAULT 0,
  due_at DATETIME NOT NULL,
  last_result ENUM('new','ok','hint','wrong') NOT NULL DEFAULT 'new',
  wrong_count SMALLINT NOT NULL DEFAULT 0,
  hint_count SMALLINT NOT NULL DEFAULT 0,
  reason VARCHAR(160) NULL,
  note VARCHAR(200) NULL,
  archived TINYINT(1) NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, word_id, skill),
  KEY idx_ws_due (user_id, archived, due_at),
  CONSTRAINT fk_ws_u FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_ws_w FOREIGN KEY (word_id) REFERENCES vocabulary (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS world_attempts (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  story VARCHAR(40) NOT NULL,
  step VARCHAR(40) NOT NULL,
  skill ENUM('reading','listening','writing','speaking') NOT NULL,
  topic VARCHAR(40) NULL,
  ok_first TINYINT(1) NOT NULL,
  helped TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_wa_user (user_id, created_at),
  CONSTRAINT fk_wa_u FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

ALTER TABLE user_prefs ADD COLUMN IF NOT EXISTS level_defer DATE NULL;
