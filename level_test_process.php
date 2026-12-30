<?php
session_start();
if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit;
}
require 'db_connect.php';
require 'csrf.php';

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    header("Location: level_test.php");
    exit;
}
csrf_require_redirect('level_test.php');

// Test yalnızca bir kez çözülebilir
$stmt = $pdo->prepare("SELECT level_test_completed_at FROM users WHERE id = ?");
$stmt->execute([$_SESSION['user_id']]);
// Profilden "yeniden çöz" denmişse ($_SESSION['level_retake']) bir kez daha çözülebilir
$isRetake = !empty($_SESSION['level_retake']);
if ($stmt->fetchColumn() !== null && !$isRetake) {
    header("Location: dashboard.php");
    exit;
}

// Cevap anahtarı level_test.php'de session'a yazıldı: soru numarası =>
// doğru şıkkın rastgele değeri. Yoksa (oturum yenilendi vb.) teste geri gönder.
$answerKey = $_SESSION['level_test_answer_key'] ?? null;
if (!is_array($answerKey) || count($answerKey) === 0) {
    header("Location: level_test.php");
    exit;
}

// Puanlama tamamen sunucuda: gelen değer session'daki doğru değerle
// sabit zamanlı karşılaştırılır.
$totalQuestions = count($answerKey);
$score = 0;
foreach ($answerKey as $num => $correctToken) {
    $answer = $_POST['q' . $num] ?? null;
    if (is_string($answer) && hash_equals($correctToken, $answer)) {
        $score++;
    }
}

// Doğru yüzdesine göre CEFR seviyesi
// Not: Test C1 üzerini ayırt edecek kadar soru içermediği için C2 verilmez.
$percentage = ($score / $totalQuestions) * 100;

if ($percentage < 20) {
    $level = 'A1';
} elseif ($percentage < 40) {
    $level = 'A2';
} elseif ($percentage < 60) {
    $level = 'B1';
} elseif ($percentage < 80) {
    $level = 'B2';
} else {
    $level = 'C1';
}

// "level_test_completed_at IS NULL" koşulu, aynı anda gönderilen iki
// isteğin ikisinin de seviyeyi yazmasını engeller.
// Yeniden çözmede bu koşul aranmaz; çift gönderimi orada cevap anahtarının
// ilk gönderimde silinmesi engeller.
$stmt = $pdo->prepare(
    "UPDATE users SET level = ?, level_test_completed_at = NOW()
     WHERE id = ?" . ($isRetake ? "" : " AND level_test_completed_at IS NULL")
);
$stmt->execute([$level, $_SESSION['user_id']]);

unset($_SESSION['level_test_qids'], $_SESSION['level_test_answer_key'], $_SESSION['level_retake']);

header("Location: dashboard.php?leveled=" . urlencode($level));
exit;
