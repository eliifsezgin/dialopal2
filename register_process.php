<?php
session_start();
require 'db_connect.php';
require 'csrf.php';

if ($_SERVER["REQUEST_METHOD"] == "POST") {
    csrf_require_redirect('register.php?error=invalid_csrf');

    $username         = trim($_POST['username'] ?? '');
    $email            = trim($_POST['email'] ?? '');
    $password         = $_POST['password'] ?? '';
    $password_confirm = $_POST['password_confirm'] ?? '';
    $birth_date       = $_POST['birth_date'] ?? '';

    if ($username === '' || $email === '' || $password === '' || $password_confirm === '' || $birth_date === '') {
        header("Location: register.php?error=empty");
        exit;
    }
    if ($password !== $password_confirm) {
        header("Location: register.php?error=password_mismatch");
        exit;
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        header("Location: register.php?error=invalid_email");
        exit;
    }
    // En az 8 karakter (Türkçe karakterler doğru sayılsın diye mb_strlen).
    // Üst sınır: bcrypt 72 bayttan sonrasını yok sayar.
    if (mb_strlen($password, 'UTF-8') < 8 || strlen($password) > 72) {
        header("Location: register.php?error=short_password");
        exit;
    }

    // Yaş kontrolü — platform 18+ olarak tanımlanmış
    $dob = DateTime::createFromFormat('Y-m-d', $birth_date);
    if (!$dob) {
        header("Location: register.php?error=invalid_date");
        exit;
    }
    $age = (new DateTime())->diff($dob)->y;
    if ($age < 18) {
        header("Location: register.php?error=age");
        exit;
    }

    $hashed = password_hash($password, PASSWORD_DEFAULT);

    try {
        $stmt = $pdo->prepare("INSERT INTO users (username, email, password, birth_date) VALUES (?, ?, ?, ?)");
        $stmt->execute([$username, $email, $hashed, $birth_date]);
        header("Location: login.php?registered=1");
        exit;
    } catch (PDOException $e) {
        if ($e->getCode() == 23000) {
            header("Location: register.php?error=exists");
            exit;
        }
        error_log("Kayıt hatası: " . $e->getMessage());
        header("Location: register.php?error=unknown");
        exit;
    }
}
?>