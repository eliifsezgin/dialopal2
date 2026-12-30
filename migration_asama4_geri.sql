-- Aşama 4 geri alma: yalnızca bu aşamada eklenen tablo ve sütunu kaldırır.
DROP TABLE IF EXISTS word_skill;
DROP TABLE IF EXISTS world_attempts;
ALTER TABLE user_prefs DROP COLUMN IF EXISTS level_defer;
