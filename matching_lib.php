<?php
require_once __DIR__ . '/moderation_lib.php';
require_once __DIR__ . '/interests_lib.php';
/**
 * Eşleştirme mantığı.
 * Bu dosya db_connect.php'den SONRA require edilmeli ($pdo hazır olmalı).
 *
 * NOT (migration gerekli): Ürün dokümanı "soğuk başlangıç için tek dil
 * çiftine odaklan" diyor, ama bu fonksiyon şimdiye kadar sadece seviyeye
 * göre eşleştiriyordu — dil hiç kontrol edilmiyordu. Bunun çalışması için
 * aşağıdaki kolonların eklenmesi gerekir:
 *   ALTER TABLE users ADD COLUMN target_language VARCHAR(10) NOT NULL DEFAULT 'en';
 *   ALTER TABLE match_queue ADD COLUMN target_language VARCHAR(10) NOT NULL DEFAULT 'en';
 */

/**
 * Kullanıcıyı, kendisiyle aynı hedef dili öğrenen bir konuşma partneriyle
 * eşleştirmeyi dener.
 * - Kullanıcının zaten aktif bir eşleşmesi varsa onu döner.
 * - Kuyrukta aynı dilde uygun bir aday varsa hemen eşleştirir.
 * - Aday yoksa kullanıcıyı kuyruğa ekler ve null döner (asenkron bekleme).
 *
 * @return int|null Eşleşme bulunduysa matches.id, bulunamadıysa null
 */
function attemptMatch(PDO $pdo, int $userId, string $userLevel, string $userLanguage): ?int
{
    $levelOrder = ['A1' => 0, 'A2' => 1, 'B1' => 2, 'B2' => 3, 'C1' => 4, 'C2' => 5];
    $myRank = $levelOrder[$userLevel] ?? 0;

    // Zaten aktif bir eşleşmesi var mı?
    $stmt = $pdo->prepare(
        "SELECT id FROM matches WHERE status = 'active' AND kind = 'random' AND (user1_id = ? OR user2_id = ?) LIMIT 1"
    );
    $stmt->execute([$userId, $userId]);
    $existing = $stmt->fetchColumn();
    if ($existing) {
        return (int) $existing;
    }

    // Kısıtlı veya askıdaki kullanıcı eşleşemez ve kuyruğa girmez
    $stmt = $pdo->prepare("SELECT 1 FROM users WHERE id = ? AND is_active = 1 AND (restricted_until IS NULL OR restricted_until <= NOW())");
    $stmt->execute([$userId]);
    if (!$stmt->fetchColumn()) {
        $pdo->prepare("DELETE FROM match_queue WHERE user_id = ?")->execute([$userId]);
        return null;
    }

    $pdo->beginTransaction();
    try {
        // Kuyruktaki adayları kilitleyerek oku (yarış durumunu azaltmak için)
        // Sadece aynı hedef dili öğrenen adaylar dikkate alınır.
        // Hariç tutulanlar: engellenenler (iki yönde de), pasif hesaplar ve
        // çok sayıda farklı kişiden incelenmemiş şikayet alanlar.
        $stmt = $pdo->prepare(
            "SELECT q.user_id, q.level, u.interests
             FROM match_queue q
             JOIN users u ON u.id = q.user_id
             WHERE q.user_id != ? AND q.target_language = ?
               AND u.is_active = 1
               AND (u.restricted_until IS NULL OR u.restricted_until <= NOW())
               AND NOT EXISTS (
                   SELECT 1 FROM user_blocks b
                   WHERE (b.blocker_id = ? AND b.blocked_id = q.user_id)
                      OR (b.blocker_id = q.user_id AND b.blocked_id = ?)
               )
               AND (SELECT COUNT(DISTINCT r.reporter_id) FROM user_reports r
                    WHERE r.reported_id = q.user_id AND r.status = 'pending') < ?
             FOR UPDATE"
        );
        $stmt->execute([$userId, $userLanguage, $userId, $userId, REPORT_RESTRICT_THRESHOLD]);
        $candidates = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // Puan: seviye farkı önce gelir; ortak ilgi alanları (en fazla 3) eşitliği bozar
        // ve bir seviye farkını ancak 3 ortak ilgiyle telafi edebilir.
        $stmt = $pdo->prepare("SELECT interests FROM users WHERE id = ?");
        $stmt->execute([$userId]);
        $myInterests = $stmt->fetchColumn() ?: null;

        $bestUserId = null;
        $bestDistance = null;
        foreach ($candidates as $candidate) {
            $rank = $levelOrder[$candidate['level']] ?? 0;
            $distance = abs($rank - $myRank) * 4 - min(3, commonInterestCount($myInterests, $candidate['interests']));
            if ($bestUserId === null || $distance < $bestDistance) {
                $bestUserId = (int) $candidate['user_id'];
                $bestDistance = $distance;
            }
        }

        if ($bestUserId !== null) {
            // Adayı ve (varsa) kendimizi kuyruktan çıkar
            $pdo->prepare("DELETE FROM match_queue WHERE user_id IN (?, ?)")
                ->execute([$bestUserId, $userId]);

            $insert = $pdo->prepare(
                "INSERT INTO matches (user1_id, user2_id, status) VALUES (?, ?, 'active')"
            );
            $insert->execute([$userId, $bestUserId]);
            $matchId = (int) $pdo->lastInsertId();

            $pdo->commit();
            return $matchId;
        }

        // Uygun aday yok — kendimizi kuyruğa ekle (veya seviyeyi/dili güncelle)
        $pdo->prepare(
            "INSERT INTO match_queue (user_id, level, target_language, joined_at) VALUES (?, ?, ?, NOW())
             ON DUPLICATE KEY UPDATE level = VALUES(level), target_language = VALUES(target_language)"
        )->execute([$userId, $userLevel, $userLanguage]);

        $pdo->commit();
        return null;
    } catch (Exception $e) {
        $pdo->rollBack();
        throw $e;
    }
}