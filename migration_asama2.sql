-- Yönerge Aşama 2 (24.12.2026): DialoWorld görev taslakları ve ana sayfa tercihleri.
-- Yalnızca yeni tablo ekler; mevcut tablolara dokunmaz. Geri alma: migration_asama2_geri.sql
CREATE TABLE IF NOT EXISTS world_progress (
  user_id    INT NOT NULL,
  story      VARCHAR(40) NOT NULL,          -- örn. kiki.togo, london
  scene      VARCHAR(40) NOT NULL DEFAULT '',
  data       TEXT NOT NULL,                 -- JSON: turlar, kararlar (kişisel mesaj içermez)
  rev        INT NOT NULL DEFAULT 0,        -- her kayıtta artar; eski cihaz yeni ilerlemeyi ezemez
  version    INT NOT NULL DEFAULT 1,        -- içerik sürümü
  status     VARCHAR(12) NOT NULL DEFAULT 'open',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, story),
  CONSTRAINT fk_wp_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS user_prefs (
  user_id       INT NOT NULL PRIMARY KEY,
  daily_minutes TINYINT NOT NULL DEFAULT 10,          -- 5, 10 veya 20
  hidden_cards  VARCHAR(200) NOT NULL DEFAULT '',     -- virgülle: world,phrase,plan
  reflect_on    DATE NULL,                            -- günlük değerlendirme tarihi
  reflect_value VARCHAR(10) NULL,                     -- kolay | iyi | zor
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_up_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
