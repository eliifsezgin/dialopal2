-- Aşama 5 · davetli eşli görev ve mekân ilgisi (yeni tablolar; mevcut tablolara dokunulmaz)
-- Geri alma: migration_asama5_geri.sql
CREATE TABLE IF NOT EXISTS pair_tasks (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  a_user INT NOT NULL,
  b_user INT NOT NULL,
  status ENUM('invited','active','done','declined','left','reported') NOT NULL DEFAULT 'invited',
  left_by INT NULL,
  data TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_pair_a (a_user, status),
  KEY idx_pair_b (b_user, status),
  CONSTRAINT fk_pair_a FOREIGN KEY (a_user) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_pair_b FOREIGN KEY (b_user) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS place_interest (
  user_id INT NOT NULL,
  place VARCHAR(20) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, place),
  CONSTRAINT fk_pi_u FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
