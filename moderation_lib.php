<?php
/**
 * Şikayet / engelleme yardımcıları.
 * Bu dosya db_connect.php'den SONRA require edilmeli ($pdo hazır olmalı).
 */

const REPORT_REASONS = [
    'taciz'           => 'Taciz veya zorbalık',
    'uygunsuz_icerik' => 'Uygunsuz / cinsel içerik',
    'spam'            => 'Spam veya reklam',
    'sahte_profil'    => 'Sahte profil / bot',
    'yas'             => '18 yaşından küçük olabilir',
    'diger'           => 'Diğer',
];

/**
 * Bu kadar farklı kişiden incelenmemiş şikayet alan kullanıcı, moderatör
 * inceleyene kadar eşleştirmeye alınmaz (geçici kısıtlama).
 */
const REPORT_RESTRICT_THRESHOLD = 3;

/** Moderatörün verebileceği kararlar (kademeli yaptırım) */
const MOD_ACTIONS = [
    'dismiss'    => 'Şikayeti reddet',
    'warn'       => 'Uyar',
    'restrict'   => 'Geçici kısıtla',
    'suspend'    => 'Askıya al',
    'unrestrict' => 'Kısıtlamayı kaldır',
    'unsuspend'  => 'Askıyı kaldır',
];
const MOD_RESTRICT_DAYS = [1, 3, 7, 30];

/**
 * Sayfayı yalnızca moderatörlere açar. Yetki her istekte veritabanından
 * okunur; yetkisi alınan kişi oturumu açık olsa bile hemen erişimini kaybeder.
 */
function requireAdmin(PDO $pdo): array
{
    if (!isset($_SESSION['user_id'])) {
        header("Location: login.php");
        exit;
    }
    $stmt = $pdo->prepare("SELECT id, username, is_admin, is_active FROM users WHERE id = ?");
    $stmt->execute([$_SESSION['user_id']]);
    $me = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$me || !$me['is_admin'] || !$me['is_active']) {
        header("Location: dashboard.php");
        exit;
    }
    return $me;
}

/**
 * Oturumdaki kullanıcı askıya alındıysa oturumu kapatır.
 * (Giriş sırasında da kontrol ediliyor; bu, zaten açık olan oturumlar için.)
 * $json: JSON endpoint'lerde yönlendirme yerine 403 döner.
 */
function enforceActiveUser(PDO $pdo, bool $json = false): void
{
    $stmt = $pdo->prepare("SELECT is_active FROM users WHERE id = ?");
    $stmt->execute([$_SESSION['user_id']]);
    $active = $stmt->fetchColumn();
    if ($active === false || !(int) $active) {
        $_SESSION = [];
        session_destroy();
        if ($json) {
            http_response_code(403);
            echo json_encode(['error' => 'suspended', 'message' => 'Hesabın askıya alındı.']);
        } else {
            header("Location: login.php?error=inactive");
        }
        exit;
    }
}

/** Kullanıcı geçici olarak kısıtlı mı? Kısıtlıysa bitiş tarihini döner. */
function restrictedUntil(PDO $pdo, int $userId): ?string
{
    $stmt = $pdo->prepare("SELECT restricted_until FROM users WHERE id = ? AND restricted_until > NOW()");
    $stmt->execute([$userId]);
    $until = $stmt->fetchColumn();
    return $until ?: null;
}

/** İki kullanıcıdan biri diğerini engellemiş mi? */
function isBlockedEitherWay(PDO $pdo, int $a, int $b): bool
{
    $stmt = $pdo->prepare(
        "SELECT 1 FROM user_blocks
         WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)
         LIMIT 1"
    );
    $stmt->execute([$a, $b, $b, $a]);
    return (bool) $stmt->fetchColumn();
}

/** Kullanıcıyı engeller ve aralarındaki aktif sohbetleri bitirir. */
function blockUser(PDO $pdo, int $blockerId, int $blockedId): void
{
    $pdo->prepare("INSERT IGNORE INTO user_blocks (blocker_id, blocked_id) VALUES (?, ?)")
        ->execute([$blockerId, $blockedId]);

    $pdo->prepare(
        "UPDATE matches SET status = 'ended'
         WHERE status = 'active'
           AND ((user1_id = ? AND user2_id = ?) OR (user1_id = ? AND user2_id = ?))"
    )->execute([$blockerId, $blockedId, $blockedId, $blockerId]);

    // Engellenen kişiyle arkadaşlık (ve bekleyen istekler) silinir
    $pdo->prepare("DELETE FROM friendships WHERE user_id_1 = ? AND user_id_2 = ?")
        ->execute([min($blockerId, $blockedId), max($blockerId, $blockedId)]);
}

/** Kullanıcıyı kuyruktan çıkarır ve aktif sohbetlerini bitirir. */
function removeFromMatching(PDO $pdo, int $userId): void
{
    $pdo->prepare("DELETE FROM match_queue WHERE user_id = ?")->execute([$userId]);
    $pdo->prepare("UPDATE matches SET status = 'ended' WHERE status = 'active' AND (user1_id = ? OR user2_id = ?)")
        ->execute([$userId, $userId]);
}

/**
 * Moderatör kararını uygular. Kullanıcı hakkındaki bekleyen şikayetler
 * karara bağlanır (kısıtlamayı/askıyı kaldırma bekleyen şikayetlere dokunmaz).
 *
 * @return string|null Hata mesajı, başarılıysa null
 */
function applyModeration(PDO $pdo, int $adminId, int $targetId, string $action, int $days, string $note): ?string
{
    if (!isset(MOD_ACTIONS[$action])) {
        return 'Geçersiz işlem.';
    }
    $stmt = $pdo->prepare("SELECT id, is_admin FROM users WHERE id = ?");
    $stmt->execute([$targetId]);
    $target = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$target) {
        return 'Kullanıcı bulunamadı.';
    }
    if (in_array($action, ['warn', 'restrict', 'suspend'], true)
        && ($targetId === $adminId || $target['is_admin'])) {
        return 'Moderatörlere yaptırım uygulanamaz.';
    }
    if ($action === 'restrict' && !in_array($days, MOD_RESTRICT_DAYS, true)) {
        return 'Geçersiz kısıtlama süresi.';
    }

    $pdo->beginTransaction();
    try {
        switch ($action) {
            case 'warn':
                $pdo->prepare("UPDATE users SET warned_at = NOW(), warning_seen = 0 WHERE id = ?")->execute([$targetId]);
                break;
            case 'restrict':
                $pdo->prepare("UPDATE users SET restricted_until = NOW() + INTERVAL ? DAY WHERE id = ?")->execute([$days, $targetId]);
                removeFromMatching($pdo, $targetId);
                break;
            case 'suspend':
                $pdo->prepare("UPDATE users SET is_active = 0 WHERE id = ?")->execute([$targetId]);
                removeFromMatching($pdo, $targetId);
                break;
            case 'unrestrict':
                $pdo->prepare("UPDATE users SET restricted_until = NULL WHERE id = ?")->execute([$targetId]);
                break;
            case 'unsuspend':
                $pdo->prepare("UPDATE users SET is_active = 1 WHERE id = ?")->execute([$targetId]);
                break;
        }

        if (in_array($action, ['dismiss', 'warn', 'restrict', 'suspend'], true)) {
            $label = $action === 'restrict' ? "restrict_{$days}d" : $action;
            $pdo->prepare(
                "UPDATE user_reports
                 SET status = ?, reviewed_by = ?, reviewed_at = NOW(), action_taken = ?, admin_note = ?
                 WHERE reported_id = ? AND status = 'pending'"
            )->execute([$action === 'dismiss' ? 'dismissed' : 'resolved', $adminId, $label, $note !== '' ? $note : null, $targetId]);
        }
        $pdo->commit();
    } catch (Exception $e) {
        $pdo->rollBack();
        throw $e;
    }
    return null;
}
