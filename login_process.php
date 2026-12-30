<?php
session_start();
require 'db_connect.php';
require 'csrf.php';

// NOT: Brute-force koruması için users tablosuna şu iki kolonun
// eklenmesi gerekir (bir kereye mahsus migration):
//   ALTER TABLE users
//     ADD COLUMN failed_attempts INT NOT NULL DEFAULT 0,
//     ADD COLUMN locked_until DATETIME NULL;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;

if ($_SERVER["REQUEST_METHOD"] == "POST") {
    csrf_require_redirect('login.php?error=invalid_csrf');

    $email = trim($_POST['email'] ?? '');
    $password = $_POST['password'] ?? '';

    if ($email === '' || $password === '') {
        header("Location: login.php?error=1");
        exit;
    }

    $stmt = $pdo->prepare(
        "SELECT id, username, password, is_active, failed_attempts, locked_until, level_test_completed_at FROM users WHERE email = ?"
    );
    $stmt->execute([$email]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    // Hesap kilitli mi? (art arda çok fazla hatalı deneme)
    if ($user && !empty($user['locked_until']) && new DateTime($user['locked_until']) > new DateTime()) {
        header("Location: login.php?error=locked");
        exit;
    }

    // Askıya alınmış hesap (moderasyon). Şifre doğruysa bilgilendir; değilse
    // normal hata akışına düşsün ki hesabın varlığı sızmasın.
    if ($user && !$user['is_active'] && password_verify($password, $user['password'])) {
        header("Location: login.php?error=inactive");
        exit;
    }

    if ($user && password_verify($password, $user['password'])) {
        // Başarılı giriş — session fixation'a karşı oturum kimliğini yenile
        session_regenerate_id(true);
        unset($_SESSION['csrf_token']); // yeni oturum, yeni CSRF token
        $_SESSION['user_id'] = $user['id'];
        $_SESSION['username'] = $user['username'];

        // Hash algoritması/maliyeti değiştiyse şifreyi yeniden hash'le
        if (password_needs_rehash($user['password'], PASSWORD_DEFAULT)) {
            $pdo->prepare("UPDATE users SET password = ? WHERE id = ?")
                ->execute([password_hash($password, PASSWORD_DEFAULT), $user['id']]);
        }

        // Seviye testi tamamlanana kadar teste yönlendir. (Eskiden last_login'e
        // bakılıyordu; testi yarıda bırakan kullanıcı bir daha testi görmüyordu.)
        $is_first_login = ($user['level_test_completed_at'] === null);

        $update = $pdo->prepare(
            "UPDATE users SET last_login = CURDATE(), failed_attempts = 0, locked_until = NULL WHERE id = ?"
        );
        $update->execute([$user['id']]);

        if ($is_first_login) {
            header("Location: level_test.php");
        } else {
            header("Location: dashboard.php");
        }
        exit;
    } else {
        // Hatalı giriş — kullanıcı gerçekten varsa deneme sayacını artır
        if ($user) {
            $attempts = (int) $user['failed_attempts'] + 1;
            if ($attempts >= MAX_FAILED_ATTEMPTS) {
                $lockUntil = (new DateTime())->modify('+' . LOCKOUT_MINUTES . ' minutes')->format('Y-m-d H:i:s');
                $upd = $pdo->prepare("UPDATE users SET failed_attempts = 0, locked_until = ? WHERE id = ?");
                $upd->execute([$lockUntil, $user['id']]);
                header("Location: login.php?error=locked");
                exit;
            }
            $upd = $pdo->prepare("UPDATE users SET failed_attempts = ? WHERE id = ?");
            $upd->execute([$attempts, $user['id']]);
        }
        header("Location: login.php?error=1");
        exit;
    }
}
?>