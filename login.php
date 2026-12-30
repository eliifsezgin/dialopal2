<?php
session_start();
require 'csrf.php';
require 'layout.php';
require 'auth_stage.php';

$loginErrors = [
    'locked'       => 'Çok fazla hatalı deneme yapıldı. Lütfen 15 dakika sonra tekrar dene.',
    'invalid_csrf' => 'Oturumun zaman aşımına uğradı, lütfen tekrar dene.',
    'inactive'     => 'Hesabın askıya alınmış. Destek ekibiyle iletişime geç.',
];

page_head('Giriş Yap', ['body_class' => 'bare']);
?>
<main class="auth-split">
  <?php auth_stage('Konuşarak öğren, her gün biraz.'); ?>

  <section class="auth-panel">
    <div class="auth-form">
      <h1>Tekrar hoş geldin!</h1>
      <p class="sub">Kaldığın yerden devam edelim.</p>

      <!-- Hata ve başarı mesajları: login_process.php'den dönen sonuç burada görünür -->
      <div id="formAlert">
        <?php if (isset($_GET['reset'])): ?>
          <div class="alert success" role="status">Şifren yenilendi. Yeni şifrenle giriş yapabilirsin.</div>
        <?php endif; ?>
        <?php if (isset($_GET['registered'])): ?>
          <div class="alert success" role="status">Hesabın hazır. Şimdi giriş yapabilirsin.</div>
        <?php endif; ?>
        <?php if (isset($_GET['error'])): ?>
          <div class="alert error has-char" role="alert"><?= char_html('lumi-dusunceli', 'sm') ?><?= e($loginErrors[$_GET['error']] ?? 'E-posta ya da şifre hatalı. Tekrar dene.') ?></div>
        <?php endif; ?>
      </div>

      <form action="login_process.php" method="POST" data-form novalidate>
        <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">

        <div class="field">
          <label for="email">E-posta</label>
          <input type="email" id="email" name="email" required autocomplete="email" autofocus data-msg="Geçerli bir e-posta adresi yaz.">
        </div>

        <div class="field">
          <div class="field-row">
            <label for="password">Şifre</label>
            <a href="forgot_password.php">Şifremi unuttum</a>
          </div>
          <div class="password-wrapper">
            <input type="password" id="password" name="password" required autocomplete="current-password" data-msg="Şifreni yaz.">
            <button type="button" class="reveal-pw" aria-label="Şifreyi göster" onclick="togglePassword('password', this)">Göster</button>
          </div>
          <p class="caps-hint" hidden>Caps Lock açık</p>
        </div>

        <button type="submit" class="btn lg block" data-loading="Giriş yapılıyor">Giriş yap</button>
      </form>

      <p class="foot">Hesabın yok mu? <a href="register.php" class="link">Kayıt ol</a></p>
    </div>
  </section>
</main>
<?php require 'footer.php';
