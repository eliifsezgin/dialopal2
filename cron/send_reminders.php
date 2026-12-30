<?php
/**
 * Seri hatırlatma e-postaları. YALNIZCA komut satırından çalışır.
 *
 *   php cron/send_reminders.php            → gönder
 *   php cron/send_reminders.php --dry-run  → kimlere gideceğini yazdır, gönderme
 *
 * Kime: hatırlatmayı kapatmamış, serisi en az 1 gün olan ve en son DÜN aktif
 * olmuş (yani bugün bir şey yapmazsa serisi sıfırlanacak) kullanıcılar.
 * Kişi başına günde en fazla bir e-posta (users.last_reminder_on).
 *
 * Windows Görev Zamanlayıcı ile her akşam (ör. 19:00) çalıştırılabilir:
 *   C:\xampp\php\php.exe C:\...\DialoPal2\cron\send_reminders.php
 */
if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

chdir(dirname(__DIR__));
require 'db_connect.php';
require 'mail_lib.php';

$dryRun = in_array('--dry-run', $argv, true);

$stmt = $pdo->query(
    "SELECT id, username, email, streak_count FROM users
     WHERE is_active = 1 AND reminder_opt_in = 1 AND streak_count >= 1
       AND last_active_date = CURDATE() - INTERVAL 1 DAY
       AND (last_reminder_on IS NULL OR last_reminder_on < CURDATE())"
);
$users = $stmt->fetchAll(PDO::FETCH_ASSOC);

if (!MAIL_ENABLED && !$dryRun) {
    fwrite(STDERR, "MAIL_ENABLED=false (app_config.php). Gönderim yapılmadı; denemek için --dry-run kullan.\n");
    exit(1);
}

$sent = 0;
foreach ($users as $u) {
    $streak = (int) $u['streak_count'];
    $subject = "🔥 {$streak} günlük serin bugün bitmesin!";
    $text = "Merhaba {$u['username']},\n\n"
        . "{$streak} günlük DialoPal serin var. Bugün birkaç kelime tekrar etmen ya da kısa bir sohbet yapman seriyi korumaya yeter.\n\n"
        . APP_URL . "/dashboard.php\n\n"
        . "Bu hatırlatmaları istemiyorsan Profil → Hatırlatmalar bölümünden kapatabilirsin: " . APP_URL . "/profile.php";
    $html = '<div style="font-family:Segoe UI,Arial,sans-serif;max-width:480px;margin:auto;padding:24px;background:#FFF9F0;border-radius:16px;color:#1B1533">'
        . '<h2 style="margin:0 0 8px">🔥 ' . $streak . ' günlük serin bugün bitmesin!</h2>'
        . '<p>Merhaba ' . htmlspecialchars($u['username'], ENT_QUOTES, 'UTF-8') . ', bugün birkaç kelime tekrar etmen ya da kısa bir sohbet yapman seriyi korumaya yeter.</p>'
        . '<p><a href="' . htmlspecialchars(APP_URL . '/dashboard.php', ENT_QUOTES, 'UTF-8') . '" style="display:inline-block;background:#06D6A0;color:#fff;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:bold">Hemen devam et</a></p>'
        . '<p style="font-size:12px;color:#6B6483">Bu hatırlatmaları <a href="' . htmlspecialchars(APP_URL . '/profile.php', ENT_QUOTES, 'UTF-8') . '">profilinden</a> kapatabilirsin.</p></div>';

    if ($dryRun) {
        echo "[deneme] #{$u['id']} {$u['username']} — seri {$streak}\n";
        continue;
    }
    if (sendMail($u['email'], $subject, $text, $html)) {
        $pdo->prepare("UPDATE users SET last_reminder_on = CURDATE() WHERE id = ?")->execute([$u['id']]);
        $sent++;
    }
}

echo $dryRun ? count($users) . " kişiye gidecekti.\n" : "$sent / " . count($users) . " e-posta gönderildi.\n";
