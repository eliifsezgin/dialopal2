<?php
session_start();
require 'csrf.php';
require 'layout.php';
require 'auth_stage.php';

$errors = [
    'empty'             => 'Lütfen tüm alanları doldur.',
    'invalid_email'     => 'Geçerli bir email adresi gir.',
    'short_password'    => 'Şifre 8 ile 72 karakter arasında olmalı.',
    'invalid_date'      => 'Geçerli bir doğum tarihi gir.',
    'age'               => 'Bu platformu kullanmak için 18 yaşından büyük olman gerekiyor.',
    'exists'            => 'Bu email veya kullanıcı adı zaten kullanılıyor.',
    'unknown'           => 'Bir sorun oluştu, tekrar dene.',
    'password_mismatch' => 'Şifreler eşleşmiyor.',
    'invalid_csrf'      => 'Oturumun zaman aşımına uğradı, lütfen formu tekrar gönder.',
];

page_head('Kayıt Ol', ['body_class' => 'bare']);
?>
<main class="auth-split">
  <?php auth_stage('İlk selam senden gelsin.'); ?>

  <section class="auth-panel">
    <div class="auth-form">
      <h1>Hesap oluştur</h1>
      <p class="sub">Bir dakikada hazır. Sonra seviyeni belirleriz.</p>

      <!-- Hata mesajları: register_process.php'den dönen sonuç burada görünür -->
      <div id="formAlert">
        <?php if (isset($_GET['error'])): ?>
          <div class="alert error" role="alert"><?= e($errors[$_GET['error']] ?? 'Bir hata oluştu.') ?></div>
        <?php endif; ?>
      </div>

      <form action="register_process.php" method="POST" data-form novalidate>
        <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">

        <div class="field">
          <label for="username">Kullanıcı adı</label>
          <input type="text" id="username" name="username" required autocomplete="username" minlength="2" maxlength="50" data-msg="Kullanıcı adın en az 2 karakter olsun.">
        </div>

        <div class="field">
          <label for="email">E-posta</label>
          <input type="email" id="email" name="email" required autocomplete="email" data-msg="Geçerli bir e-posta adresi yaz.">
        </div>

        <div class="field">
          <label for="birth_date">Doğum tarihi</label>
          <input type="date" id="birth_date" name="birth_date" required max="<?= date('Y-m-d', strtotime('-18 years')) ?>"
                 aria-describedby="birthHint" data-msg="Doğum tarihini seç; 18 yaşını doldurmuş olman gerekir.">
          <p class="hint" id="birthHint">DialoPal 18 yaş ve üzeri içindir.</p>
        </div>

        <div class="field">
          <label for="password">Şifre</label>
          <div class="password-wrapper">
            <input type="password" id="password" name="password" required autocomplete="new-password" data-msg="Şifren en az 8 karakter olmalı." minlength="8" maxlength="72" placeholder="En az 8 karakter" aria-describedby="pwText">
            <button type="button" class="reveal-pw" aria-label="Şifreyi göster" onclick="togglePassword('password', this)">Göster</button>
          </div>
          <div class="pw-meter" data-score="0" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
          <p class="pw-text" id="pwText" aria-live="polite"></p>
          <p class="caps-hint" hidden>Caps Lock açık</p>
        </div>

        <div class="field">
          <label for="password_confirm">Şifre (tekrar)</label>
          <div class="password-wrapper">
            <input type="password" id="password_confirm" name="password_confirm" required autocomplete="new-password" data-msg="Şifreler eşleşmiyor." aria-describedby="matchText">
            <button type="button" class="reveal-pw" aria-label="Şifreyi göster" onclick="togglePassword('password_confirm', this)">Göster</button>
          </div>
          <p class="match-text" id="matchText" aria-live="polite"></p>
          <p class="caps-hint" hidden>Caps Lock açık</p>
        </div>

        <button type="submit" class="btn lg block" data-loading="Hesabın hazırlanıyor">Kayıt ol</button>
      </form>

      <p class="foot">Zaten hesabın var mı? <a href="login.php" class="link">Giriş yap</a></p>
    </div>
  </section>
</main>
<?php require 'footer.php';
