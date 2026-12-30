<?php
/**
 * Aralıklı tekrar (SM-2 algoritması).
 * Bu dosya db_connect.php'den SONRA require edilmeli ($pdo hazır olmalı).
 *
 * Kalite puanı (q):
 *   0 = Bilemedim, 3 = Zorlandım, 4 = Bildim, 5 = Çok kolaydı
 */

const SRS_NEW_WORDS_PER_DAY = 10;

/**
 * SM-2 ile bir sonraki tekrar aralığını hesaplar (saf fonksiyon, DB'ye dokunmaz).
 *
 * @return array{repetitions:int, ease_factor:float, interval_days:int}
 */
function sm2Next(int $repetitions, float $easeFactor, int $intervalDays, int $quality): array
{
    $quality = max(0, min(5, $quality));

    if ($quality < 3) {
        // Bilinmedi: baştan başla. Aralık 0 = aynı gün içinde tekrar sorulur.
        $repetitions = 0;
        $intervalDays = 0;
    } else {
        if ($repetitions === 0) {
            $intervalDays = 1;
        } elseif ($repetitions === 1) {
            $intervalDays = 6;
        } else {
            $intervalDays = (int) round($intervalDays * $easeFactor);
        }
        $repetitions++;
    }

    // Kolaylık katsayısı her cevapta güncellenir, 1.3'ün altına inmez.
    $easeFactor += 0.1 - (5 - $quality) * (0.08 + (5 - $quality) * 0.02);
    $easeFactor = max(1.3, round($easeFactor, 2));

    return [
        'repetitions'   => $repetitions,
        'ease_factor'   => $easeFactor,
        'interval_days' => $intervalDays,
    ];
}

/**
 * Kullanıcının bir kelimeye verdiği cevabı kaydeder.
 * Kelime ilk kez görülüyorsa user_progress'e eklenir.
 */
function recordReview(PDO $pdo, int $userId, int $wordId, int $quality): void
{
    $stmt = $pdo->prepare(
        "SELECT repetitions, ease_factor, interval_days FROM user_progress WHERE user_id = ? AND word_id = ?"
    );
    $stmt->execute([$userId, $wordId]);
    $row = $stmt->fetch(PDO::FETCH_ASSOC);

    $current = $row
        ? [(int) $row['repetitions'], (float) $row['ease_factor'], (int) $row['interval_days']]
        : [0, 2.5, 1];

    $next = sm2Next($current[0], $current[1], $current[2], $quality);
    $nextDate = (new DateTime('today'))->modify('+' . $next['interval_days'] . ' days')->format('Y-m-d');
    $mastery = min(5, $next['repetitions']);

    $stmt = $pdo->prepare(
        "INSERT INTO user_progress
            (user_id, word_id, repetitions, ease_factor, interval_days, next_review_date, last_reviewed_at, mastery_level)
         VALUES (?, ?, ?, ?, ?, ?, NOW(), ?)
         ON DUPLICATE KEY UPDATE
            repetitions = VALUES(repetitions),
            ease_factor = VALUES(ease_factor),
            interval_days = VALUES(interval_days),
            next_review_date = VALUES(next_review_date),
            last_reviewed_at = NOW(),
            mastery_level = VALUES(mastery_level)"
    );
    $stmt->execute([
        $userId, $wordId, $next['repetitions'], $next['ease_factor'],
        $next['interval_days'], $nextDate, $mastery,
    ]);
}

/**
 * Sıradaki kartı seçer: önce vadesi gelmiş tekrarlar, sonra (günlük limit
 * dolmadıysa) kullanıcının seviyesine uygun yeni bir kelime.
 *
 * @return array|null ['id','word','translation','level','sentence','sentence_tr','is_new']
 */
function nextCard(PDO $pdo, int $userId, string $language, string $level): ?array
{
    $dueSql =
        "SELECT v.id, v.word, v.translation, v.level, 0 AS is_new, v.user_id IS NOT NULL AS hunted
         FROM user_progress p
         JOIN vocabulary v ON v.id = p.word_id
         WHERE p.user_id = ? AND p.next_review_date <= CURDATE() AND v.language_code = ? %s
         ORDER BY p.next_review_date ASC, p.last_reviewed_at ASC
         LIMIT 1";

    // 1) Vadesi gelmiş tekrar — az önce (son 2 dk) bilinemeyenler hariç,
    //    ki aynı kart arka arkaya gelmesin.
    $stmt = $pdo->prepare(sprintf(
        $dueSql,
        "AND (p.last_reviewed_at IS NULL OR p.last_reviewed_at < NOW() - INTERVAL 2 MINUTE)"
    ));
    $stmt->execute([$userId, $language]);
    $card = $stmt->fetch(PDO::FETCH_ASSOC);

    // 2) Yeni kelime (günlük limit dahilinde)
    if (!$card && newWordsLeftToday($pdo, $userId) > 0) {
        $stmt = $pdo->prepare(
            "SELECT v.id, v.word, v.translation, v.level, 1 AS is_new, 0 AS hunted
             FROM vocabulary v
             WHERE v.language_code = ?
               AND v.user_id IS NULL   -- başkalarının avladığı kelimeler gelmesin
               AND NOT EXISTS (SELECT 1 FROM user_progress p WHERE p.user_id = ? AND p.word_id = v.id)
             ORDER BY (v.level = ?) DESC, v.level ASC, v.frequency_rank IS NULL, v.frequency_rank ASC
             LIMIT 1"
        );
        $stmt->execute([$language, $userId, $level]);
        $card = $stmt->fetch(PDO::FETCH_ASSOC);
    }

    // 3) Başka kart kalmadıysa az önce bilinemeyenleri de sor
    if (!$card) {
        $stmt = $pdo->prepare(sprintf($dueSql, ''));
        $stmt->execute([$userId, $language]);
        $card = $stmt->fetch(PDO::FETCH_ASSOC);
    }

    if (!$card) {
        return null;
    }

    // Ortak cümleler ve yalnızca bu kullanıcının (avladığı / AI ile ürettiği) cümleler
    $stmt = $pdo->prepare("SELECT sentence, translation FROM sentences WHERE word_id = ? AND (user_id IS NULL OR user_id = ?) ORDER BY id LIMIT 1");
    $stmt->execute([$card['id'], $userId]);
    $sentence = $stmt->fetch(PDO::FETCH_ASSOC);
    $card['sentence'] = $sentence['sentence'] ?? null;
    $card['sentence_tr'] = $sentence['translation'] ?? null;
    $card['is_new'] = (bool) $card['is_new'];

    return $card;
}

/** Bugün daha kaç yeni kelime öğrenilebilir? */
function newWordsLeftToday(PDO $pdo, int $userId): int
{
    // Avlanan kelimeler günlük yeni kelime hakkından düşmez
    $stmt = $pdo->prepare(
        "SELECT COUNT(*) FROM user_progress p JOIN vocabulary v ON v.id = p.word_id
         WHERE p.user_id = ? AND DATE(p.created_at) = CURDATE() AND v.user_id IS NULL"
    );
    $stmt->execute([$userId]);
    return max(0, SRS_NEW_WORDS_PER_DAY - (int) $stmt->fetchColumn());
}

/** Bugün vadesi gelmiş tekrar sayısı */
function dueCount(PDO $pdo, int $userId, string $language): int
{
    $stmt = $pdo->prepare(
        "SELECT COUNT(*) FROM user_progress p JOIN vocabulary v ON v.id = p.word_id
         WHERE p.user_id = ? AND p.next_review_date <= CURDATE() AND v.language_code = ?"
    );
    $stmt->execute([$userId, $language]);
    return (int) $stmt->fetchColumn();
}
