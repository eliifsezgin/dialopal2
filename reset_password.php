<?php
session_start();
require 'db_connect.php';
require 'csrf.php';
require 'layout.php';

$token = (string) ($_POST['token'] ?? $_GET['token'] ?? '');

// Geçerli (kullanılmamış, süresi dolmamış) sıfırlama kaydı
$reset = null;
if (preg_match('/^[a-f0-9]{64}$/', $token)) {
    $stmt = $pdo->prepare(
        "SELECT r.id, r.user_id FROM password_resets r JOIN users u ON u.id = r.user_id
         WHERE r.token_hash = ? AND r.used_at IS NULL AND r.expires_at > NOW() AND u.is_active = 1"
    );
    $stmt->execute([hash('sha256', $token)]);
    $reset = $stmt->fetch(PDO::FETCH_ASSOC) ?: null;
}

$error = null;
if ($reset && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $new = $_POST['password'] ?? '';
    $confirm = $_POST['password_confirm'] ?? '';
    if (!csrf_verify($_POST['csrf_token'] ?? null)) {
        $error = 'Oturumun zaman aşımına uğradı, tekrar dene.';
    } elseif (mb_strlen($new) < 8 || strlen($new) > 72) {
        $error = 'Şifre 8 ile 72 karakter arasında olmalı.';
    } elseif ($new !== $confirm) {
        $error = 'Şifreler eşleşmiyor.';
    } else {
        $pdo->beginTransaction();
        // Kaydı kilitleyerek "kullanıldı" işaretle; aynı bağlantı iki kez kullanılamaz
        $mark = $pdo->prepare("UPDATE password_resets SET used_at = NOW() WHERE id = ? AND used_at IS NULL");
        $mark->execute([$reset['id']]);
        if ($mark->rowCount() === 1) {
            $pdo->prepare("UPDATE users SET password = ?, failed_attempts = 0, locked_until = NULL WHERE id = ?")
                ->execute([password_hash($new, PASSWORD_DEFAULT), $reset['user_id']]);
            // Bu kullanıcının diğer açık bağlantıları da geçersiz olsun
            $pdo->prepare("UPDATE password_resets SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL")
                ->execute([$reset['user_id']]);
            $pdo->commit();
            header("Location: login.php?reset=1");
            exit;
        }
        $pdo->rollBack();
        $reset = null;
    }
}

page_head('Yeni Şifre', ['body_class' => 'bare']);
?>
<main class="page-center">
  <div class="card-lg">
    <?= brand_html('login.php') ?>
    <?php if (!$reset): ?>
      <h1 style="margin-top:var(--s-5)">Bağlantı geçersiz</h1>
      <p class="sub">Bu sıfırlama bağlantısının süresi dolmuş ya da daha önce kullanılmış. Yeni bir bağlantı isteyebilirsin.</p>
      <a href="forgot_password.php" class="btn lg block">Yeni bağlantı iste</a>
    <?php else: ?>
      <h1 style="margin-top:var(--s-5)">Yeni şifreni belirle</h1>
      <div id="formAlert">
        <?php if ($error): ?><div class="alert error" role="alert"><?= e($error) ?></div><?php endif; ?>
      </div>
      <form method="POST" data-form novalidate>
        <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
        <input type="hidden" name="token" value="<?= e($token) ?>">
        <div class="field">
          <label for="password">Yeni şifre</label>
          <div class="password-wrapper">
            <input type="password" id="password" name="password" required autocomplete="new-password" data-msg="Şifren en az 8 karakter olmalı." minlength="8" maxlength="72" autofocus placeholder="En az 8 karakter" aria-describedby="pwText">
            <button type="button" class="reveal-pw" aria-label="Şifreyi göster" onclick="togglePassword('password', this)">Göster</button>
          </div>
          <div class="pw-meter" data-score="0" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
          <p class="pw-text" id="pwText" aria-live="polite"></p>
          <p class="caps-hint" hidden>Caps Lock açık</p>
        </div>
        <div class="field">
          <label for="password_confirm">Yeni şifre (tekrar)</label>
          <div class="password-wrapper">
            <input type="password" id="password_confirm" name="password_confirm" required autocomplete="new-password" data-msg="Şifreler eşleşmiyor." aria-describedby="matchText">
            <button type="button" class="reveal-pw" aria-label="Şifreyi göster" onclick="togglePassword('password_confirm', this)">Göster</button>
          </div>
          <p class="match-text" id="matchText" aria-live="polite"></p>
          <p class="caps-hint" hidden>Caps Lock açık</p>
        </div>
        <button type="submit" class="btn lg block" style="margin-top:var(--s-5)" data-loading="Kaydediliyor">Şifreyi kaydet</button>
      </form>
    <?php endif; ?>
  </div>
</main>
<?php require 'footer.php';
