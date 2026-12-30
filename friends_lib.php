<?php
/**
 * Arkadaşlık yardımcıları. db_connect.php'den SONRA require edilmeli.
 *
 * friendships satırında çift her zaman user_id_1 < user_id_2 olarak saklanır,
 * böylece (A,B) ve (B,A) için iki ayrı satır oluşamaz.
 */
require_once __DIR__ . '/moderation_lib.php';

function friendPair(int $a, int $b): array
{
    return [min($a, $b), max($a, $b)];
}

/**
 * @return string|null null | 'pending_out' | 'pending_in' | 'accepted'
 */
function friendStatus(PDO $pdo, int $me, int $other): ?string
{
    [$u1, $u2] = friendPair($me, $other);
    $stmt = $pdo->prepare("SELECT status, requested_by FROM friendships WHERE user_id_1 = ? AND user_id_2 = ?");
    $stmt->execute([$u1, $u2]);
    $row = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$row) return null;
    if ($row['status'] === 'accepted') return 'accepted';
    if ($row['status'] === 'pending') return (int) $row['requested_by'] === $me ? 'pending_out' : 'pending_in';
    return null;
}

/** İkisi daha önce en az bir kez sohbet etmiş mi? (yalnızca tanışılan kişi eklenebilir) */
function haveChatted(PDO $pdo, int $a, int $b): bool
{
    $stmt = $pdo->prepare(
        "SELECT 1 FROM matches WHERE (user1_id = ? AND user2_id = ?) OR (user1_id = ? AND user2_id = ?) LIMIT 1"
    );
    $stmt->execute([$a, $b, $b, $a]);
    return (bool) $stmt->fetchColumn();
}

/**
 * Arkadaşlık işlemi. Hata varsa Türkçe mesaj, yoksa null döner.
 * $action: request | accept | decline | cancel | remove
 */
function friendAction(PDO $pdo, int $me, int $other, string $action): ?string
{
    if ($other === $me || $other <= 0) return 'Geçersiz kullanıcı.';
    [$u1, $u2] = friendPair($me, $other);
    $status = friendStatus($pdo, $me, $other);

    switch ($action) {
        case 'request':
            if (isBlockedEitherWay($pdo, $me, $other)) return 'Bu kişiyi arkadaş olarak ekleyemezsin.';
            if (!haveChatted($pdo, $me, $other)) return 'Yalnızca sohbet ettiğin kişileri ekleyebilirsin.';
            if ($status === 'accepted') return null;
            if ($status === 'pending_out') return null;
            if ($status === 'pending_in') {
                // Karşı taraf zaten istek göndermiş: doğrudan kabul et
                return friendAction($pdo, $me, $other, 'accept');
            }
            $pdo->prepare(
                "INSERT INTO friendships (user_id_1, user_id_2, status, requested_by) VALUES (?, ?, 'pending', ?)"
            )->execute([$u1, $u2, $me]);
            return null;

        case 'accept':
            if ($status !== 'pending_in') return 'Kabul edilecek bir istek yok.';
            $pdo->prepare(
                "UPDATE friendships SET status = 'accepted', accepted_at = NOW() WHERE user_id_1 = ? AND user_id_2 = ?"
            )->execute([$u1, $u2]);
            return null;

        case 'decline':
        case 'cancel':
        case 'remove':
            $expected = ['decline' => 'pending_in', 'cancel' => 'pending_out', 'remove' => 'accepted'][$action];
            if ($status !== $expected) return 'Bu işlem şu an yapılamaz.';
            $pdo->prepare("DELETE FROM friendships WHERE user_id_1 = ? AND user_id_2 = ?")->execute([$u1, $u2]);
            return null;
    }
    return 'Geçersiz işlem.';
}

/**
 * Arkadaşla sohbet açar (varsa açık olanı döner).
 * @return array{0:?int,1:?string} [match_id, hata]
 */
function openFriendChat(PDO $pdo, int $me, int $friend): array
{
    if (friendStatus($pdo, $me, $friend) !== 'accepted') return [null, 'Bu kişi arkadaş listende değil.'];
    if (isBlockedEitherWay($pdo, $me, $friend)) return [null, 'Bu kişiyle sohbet edemezsin.'];

    // İki taraf da aktif ve kısıtlı değil mi?
    $stmt = $pdo->prepare(
        "SELECT COUNT(*) FROM users WHERE id IN (?, ?) AND is_active = 1
           AND (restricted_until IS NULL OR restricted_until <= NOW())"
    );
    $stmt->execute([$me, $friend]);
    if ((int) $stmt->fetchColumn() !== 2) return [null, 'Şu an bu sohbet açılamıyor.'];

    $stmt = $pdo->prepare(
        "SELECT id FROM matches WHERE status = 'active'
           AND ((user1_id = ? AND user2_id = ?) OR (user1_id = ? AND user2_id = ?))
         ORDER BY id DESC LIMIT 1"
    );
    $stmt->execute([$me, $friend, $friend, $me]);
    $existing = $stmt->fetchColumn();
    if ($existing) return [(int) $existing, null];

    $pdo->prepare("INSERT INTO matches (user1_id, user2_id, status, kind) VALUES (?, ?, 'active', 'friend')")
        ->execute([$me, $friend]);
    return [(int) $pdo->lastInsertId(), null];
}
