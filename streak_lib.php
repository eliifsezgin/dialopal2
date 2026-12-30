<?php
/**
 * Günlük seri (streak) mantığı.
 * Bu dosya db_connect.php'den SONRA require edilmeli ($pdo hazır olmalı).
 */

/**
 * Kullanıcının bugünkü aktivitesini kaydeder ve güncel streak sayısını döner.
 * - Kullanıcı bugün zaten aktifse: streak değişmez.
 * - Kullanıcı en son dün aktifse: streak +1 artar.
 * - Kullanıcı daha eski bir tarihte veya hiç aktif olmadıysa: streak 1'e sıfırlanır.
 */
function updateStreak(PDO $pdo, int $userId): int
{
    $stmt = $pdo->prepare("SELECT streak_count, last_active_date FROM users WHERE id = ?");
    $stmt->execute([$userId]);
    $row = $stmt->fetch(PDO::FETCH_ASSOC);

    $today = new DateTime('today');
    $streak = (int) ($row['streak_count'] ?? 0);
    $lastActive = !empty($row['last_active_date']) ? new DateTime($row['last_active_date']) : null;

    if ($lastActive !== null) {
        $diffDays = (int) $today->diff($lastActive)->format('%a');

        if ($diffDays === 0) {
            // Bugün zaten aktifti, en az 1 göster ama değeri güncelleme
            return max($streak, 1);
        } elseif ($diffDays === 1) {
            $streak += 1;
        } else {
            $streak = 1;
        }
    } else {
        $streak = 1;
    }

    $update = $pdo->prepare(
        "UPDATE users SET streak_count = ?, last_active_date = ?, longest_streak = GREATEST(longest_streak, ?) WHERE id = ?"
    );
    $update->execute([$streak, $today->format('Y-m-d'), $streak, $userId]);

    return $streak;
}

/**
 * Kullanıcının bugün "gerçek bir konuşma turu" sayılacak kadar mesaj
 * gönderip göndermediğini kontrol eder (ürün dokümanındaki
 * "minimum mesaj/süre eşiği" kuralı). Eşik sağlanmadıysa streak
 * güncellenmemeli — aksi halde tek bir anlamsız mesajla seri korunabilir.
 */
function hasMetDailyStreakThreshold(PDO $pdo, int $userId, int $minMessages = 5): bool
{
    $stmt = $pdo->prepare(
        "SELECT COUNT(*) FROM messages WHERE sender_id = ? AND DATE(created_at) = CURDATE()"
    );
    $stmt->execute([$userId]);
    return ((int) $stmt->fetchColumn()) >= $minMessages;
}