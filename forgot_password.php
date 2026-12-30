<?php
session_start();
require 'db_connect.php';
require 'csrf.php';
require 'app_config.php';
require 'mail_lib.php';
require 'layout.php';

const RESET_TTL_MINUTES = 30;
const RESET_MAX_PER_HOUR = 3;

$sent = false;
$devLink = null;
$error = null;

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!csrf_verify($_POST['csrf_token'] ?? null)) {
        $error = 'Oturumun zaman aşımına uğradı, tekrar dene.';
    } else {
        $email = trim($_POST['email'] ?? '');
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $error = 'Geçerli bir email adresi gir.';
        } else {
            $stmt = $pdo->prepare("SELECT id, username FROM users WHERE email = ? AND is_active = 1");
            $stmt->execute([$email]);
            $user = $stmt->fetch(PDO::FETCH_ASSOC);

            if ($user) {
                // Aynı hesap için saatte en fazla RESET_MAX_PER_HOUR istek
                $stmt = $pdo->prepare(
                    "SELECT COUNT(*) FROM password_resets WHERE user_id = ? AND created_at > NOW() - INTERVAL 1 HOUR"
                );
                $stmt->execute([$user['id']]);
                if ((int) $stmt->fetchColumn() < RESET_MAX_PER_HOUR) {
                    $token = bin2hex(random_bytes(32));
                    $pdo->prepare(
                        "INSERT INTO password_resets (user_id, token_hash, expires_at)
                         VALUES (?, ?, NOW() + INTERVAL " . RESET_TTL_MINUTES . " MINUTE)"
                    )->execute([$user['id'], hash('sha256', $token)]);

                    $link = APP_URL . '/reset_password.php?token=' . $token;
                    $body = "Merhaba {$user['username']},\n\n"
                            . "DialoPal şifreni sıfırlamak için bu bağlantıyı aç (" . RESET_TTL_MINUTES . " dakika geçerli):\n$link\n\n"
                            . "Bu isteği sen yapmadıysan bu e-postayı yok sayabilirsin; şifren değişmez.";
                    $mailed = sendMail($email, 'DialoPal şifre sıfırlama', $body);
                    $isLocal = in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true);
                    if (!$mailed && DEV_SHOW_RESET_LINK && $isLocal) {
                        $devLink = $link;
                    }
                }
            }
            // Hesap var da olsa yok da olsa aynı mesaj: e-posta adresinin kayıtlı
            // olup olmadığı bu sayfadan öğrenilemesin.
            $sent = true;
        }
    }
}

page_head('Şifremi Unuttum', ['body_class' => 'bare']);
?>
<main class="page-center">
  <div class="card-lg">
    <?= brand_html('login.php') ?>
    <?= char_html('lumi-merakli', 'corner') ?>
    <h1 style="margin-top:var(--s-5)">Şifreni yenile</h1>

    <?php if ($sent): ?>
      <p class="sub">Bu adres kayıtlıysa şifre sıfırlama bağlantısı gönderdik. Gelen kutunu ve gereksiz klasörünü kontrol et; bağlantı <?= RESET_TTL_MINUTES ?> dakika geçerli.</p>
      <?php if ($devLink): ?>
        <div class="alert info">Geliştirme modu (e-posta ayarlı değil): <a href="<?= e($devLink) ?>">sıfırlama bağlantısını aç</a></div>
      <?php endif; ?>
      <a href="login.php" class="btn lg block" style="margin-top:var(--s-5)">Girişe dön</a>
    <?php else: ?>
      <p class="sub">Kayıtlı e-posta adresini yaz, sana bir bağlantı gönderelim.</p>
      <div id="formAlert">
        <?php if ($error): ?><div class="alert error" role="alert"><?= e($error) ?></div><?php endif; ?>
      </div>
      <form method="POST" data-form novalidate>
        <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
        <div class="field">
          <label for="email">E-posta</label>
          <input type="email" id="email" name="email" required autocomplete="email" autofocus data-msg="Geçerli bir e-posta adresi yaz.">
        </div>

        <button type="submit" class="btn lg block" style="margin-top:var(--s-5)" data-loading="Gönderiliyor">Bağlantı gönder</button>
      </form>
      <p class="small" style="margin:var(--s-5) 0 0"><a href="login.php">Girişe dön</a></p>
    <?php endif; ?>
  </div>
</main>
<?php require 'footer.php';
