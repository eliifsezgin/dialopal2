<?php
session_start();
if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit;
}
require 'db_connect.php';
require 'csrf.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header("Location: profile.php");
    exit;
}
csrf_require_redirect('profile.php?msg=invalid_csrf');

$userId = (int) $_SESSION['user_id'];
$action = $_POST['action'] ?? '';

if ($action === 'change_password') {
    $current = $_POST['current_password'] ?? '';
    $new     = $_POST['new_password'] ?? '';
    $confirm = $_POST['new_password_confirm'] ?? '';

    $stmt = $pdo->prepare("SELECT password FROM users WHERE id = ?");
    $stmt->execute([$userId]);
    $hash = $stmt->fetchColumn();

    $error = null;
    if (!$hash || !password_verify($current, $hash)) {
        $error = 'wrong_password';
    } elseif (mb_strlen($new) < 8 || strlen($new) > 72) {
        $error = 'short_password';
    } elseif ($new !== $confirm) {
        $error = 'mismatch';
    } elseif (password_verify($new, $hash)) {
        $error = 'same_password';
    }
    if ($error) {
        header("Location: profile.php?msg=$error");
        exit;
    }

    $pdo->prepare("UPDATE users SET password = ?, failed_attempts = 0, locked_until = NULL WHERE id = ?")
        ->execute([password_hash($new, PASSWORD_DEFAULT), $userId]);
    // Açıkta kalmış şifre sıfırlama bağlantıları geçersiz olsun
    $pdo->prepare("UPDATE password_resets SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL")->execute([$userId]);
    session_regenerate_id(true);

    header("Location: profile.php?msg=password_changed");
    exit;
}

if ($action === 'interests') {
    require 'interests_lib.php';
    $picked = array_values(array_intersect((array) ($_POST['interests'] ?? []), array_keys(INTERESTS)));
    $pdo->prepare("UPDATE users SET interests = ? WHERE id = ?")->execute([$picked ? implode(',', $picked) : null, $userId]);
    header("Location: profile.php?msg=interests_saved");
    exit;
}

if ($action === 'reminders') {
    $pdo->prepare("UPDATE users SET reminder_opt_in = ? WHERE id = ?")->execute([empty($_POST['reminder_opt_in']) ? 0 : 1, $userId]);
    header("Location: profile.php?msg=reminders_saved");
    exit;
}

if ($action === 'retake_test') {
    // Mevcut seviye korunur; test bitince yenisi yazılır. Yarıda bırakılırsa hiçbir şey değişmez.
    $_SESSION['level_retake'] = true;
    unset($_SESSION['level_test_qids'], $_SESSION['level_test_answer_key']);
    header("Location: level_test.php");
    exit;
}

header("Location: profile.php");
exit;
