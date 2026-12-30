<?php
/**
 * /dialoworld/ — DialoPal ortak oturumu ile açılış.
 * Oturum yoksa 401 ve giriş bağlantısı; varsa index.html'e üye kodu ve PHP API adresleri eklenir.
 * index.html tek başına (dosyadan veya Node sunucusundan) bağımsız modda çalışmaya devam eder.
 */
declare(strict_types=1);
require __DIR__ . '/api/lib.php';
require __DIR__ . '/api/life_lib.php';
dw_security_headers();
header('Cache-Control: private, no-store');

function dw_page(int $status, string $title, string $text, string $href, string $label): void
{
    http_response_code($status);
    header('Content-Type: text/html; charset=utf-8');
    echo '<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' . $title . ' • DialoWorld</title><link rel="stylesheet" href="style.css">'
        . '<main class="wide"><div class="panel"><img src="img/m2.webp" alt="" width="96" height="96"><h1>' . $title . '</h1><p>' . $text . '</p><a class="primary" href="' . $href . '">' . $label . '</a></div></main></html>';
}

$user = dw_session_user();
if (!$user) {
    dw_page(401, 'Önce DialoPal’a giriş yap', 'DialoWorld ilerlemeni DialoPal hesabınla saklar. Giriş yaptıktan sonra bu sayfaya geri dönebilirsin.', '../login.php', 'Giriş yap');
    exit;
}
try {
    $code = dw_member(dw_db(), $user);
} catch (Throwable $e) {
    error_log('DialoWorld veritabanı hatası: ' . $e->getMessage());
    dw_page(503, 'DialoWorld şu an açılamıyor', 'İlerleme sunucusuna ulaşılamadı. Biraz sonra tekrar dene; ilerlemen silinmedi.', '../dashboard.php', 'DialoPal’a dön');
    exit;
}
// DialoPal profilindeki seviye (yalnızca okunur; DialoWorld ikinci bir seviye testi istemez)
$level = '';
try {
    $main = dw_main_db();
    if ($main && ctype_digit($user['id'])) {
        $level = dw_user_level($main, (int) $user['id']);
    }
} catch (Throwable $e) {
    error_log('DialoWorld seviye okunamadı: ' . $e->getMessage());
}
$html = file_get_contents(__DIR__ . '/index.html');
$meta = '<meta name="dialopal-member" content="' . htmlspecialchars($code, ENT_QUOTES) . '">'
    . '<meta name="dialoworld-api" content="api/{name}.php">'
    . '<meta name="dialopal-home" content="../dashboard.php">'
    . '<meta name="dialopal-level" content="' . htmlspecialchars($level, ENT_QUOTES) . '">';
header('Content-Type: text/html; charset=utf-8');
echo str_replace('<meta charset="utf-8">', '<meta charset="utf-8">' . $meta, $html);
