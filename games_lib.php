<?php
/**
 * Kelime oyunları ve düello için kelime seçimi.
 * db_connect.php'den SONRA require edilmeli.
 */

/** "Zor" kelime: kolaylık katsayısı düşmüş ya da en son bilinememiş */
const HARD_WORD_SQL = "(p.ease_factor < 2.30 OR (p.repetitions = 0 AND p.last_reviewed_at IS NOT NULL))";

/**
 * Oyun için kelime listesi.
 * $source: 'mine' (çalıştığım kelimeler, yetmezse seviyeme uygun ortak kelimeler) | 'hard'
 * @return array<int, array{id:int, word:string, translation:string}>
 */
function gameWords(PDO $pdo, int $userId, string $source, int $n): array
{
    if ($source === 'hard') {
        $stmt = $pdo->prepare(
            "SELECT v.id, v.word, v.translation FROM user_progress p JOIN vocabulary v ON v.id = p.word_id
             WHERE p.user_id = ? AND " . HARD_WORD_SQL . " ORDER BY RAND() LIMIT " . (int) $n
        );
        $stmt->execute([$userId]);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    $stmt = $pdo->prepare(
        "SELECT v.id, v.word, v.translation FROM user_progress p JOIN vocabulary v ON v.id = p.word_id
         WHERE p.user_id = ? AND (v.user_id IS NULL OR v.user_id = ?) ORDER BY RAND() LIMIT " . (int) $n
    );
    $stmt->execute([$userId, $userId]);
    $words = $stmt->fetchAll(PDO::FETCH_ASSOC);

    if (count($words) < $n) {
        // Eksikleri seviyeye uygun ortak kelimelerden tamamla
        $stmt = $pdo->prepare("SELECT level FROM users WHERE id = ?");
        $stmt->execute([$userId]);
        $level = $stmt->fetchColumn() ?: 'A1';
        $have = array_column($words, 'id') ?: [0];
        $in = implode(',', array_map('intval', $have));
        $stmt = $pdo->prepare(
            "SELECT id, word, translation FROM vocabulary
             WHERE user_id IS NULL AND language_code = 'en' AND id NOT IN ($in) AND level <= ?
             ORDER BY RAND() LIMIT " . (int) ($n - count($words))
        );
        $stmt->execute([$level]);
        $words = array_merge($words, $stmt->fetchAll(PDO::FETCH_ASSOC));
    }
    return $words;
}

/** Zor kelimeler listesi (oyunlar sayfasında gösterilir) */
function hardWords(PDO $pdo, int $userId, int $limit = 30): array
{
    $stmt = $pdo->prepare(
        "SELECT v.id, v.word, v.translation, p.ease_factor FROM user_progress p JOIN vocabulary v ON v.id = p.word_id
         WHERE p.user_id = ? AND " . HARD_WORD_SQL . " ORDER BY p.ease_factor ASC, p.last_reviewed_at DESC LIMIT " . (int) $limit
    );
    $stmt->execute([$userId]);
    return $stmt->fetchAll(PDO::FETCH_ASSOC);
}

/** Çoktan seçmeli soru için yanlış şıklar havuzu (çeviriler) */
function distractorPool(PDO $pdo, int $n = 40): array
{
    $stmt = $pdo->query(
        "SELECT DISTINCT translation FROM vocabulary WHERE user_id IS NULL AND translation_language_code = 'tr'
         ORDER BY RAND() LIMIT " . (int) $n
    );
    return $stmt->fetchAll(PDO::FETCH_COLUMN);
}
