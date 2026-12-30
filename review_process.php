<?php
session_start();
if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit;
}
require 'db_connect.php';
require 'csrf.php';
require 'srs_lib.php';
require 'gamification_lib.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header("Location: review.php");
    exit;
}
csrf_require_redirect('review.php');

$wordId  = isset($_POST['word_id']) ? (int) $_POST['word_id'] : 0;
$quality = isset($_POST['quality']) ? (int) $_POST['quality'] : -1;

if ($wordId > 0 && in_array($quality, [0, 3, 4, 5], true)) {
    // Kelime var mı ve bu kullanıcı görebilir mi? (ortak liste ya da kendi avladığı)
    $stmt = $pdo->prepare("SELECT 1 FROM vocabulary WHERE id = ? AND (user_id IS NULL OR user_id = ?)");
    $stmt->execute([$wordId, (int) $_SESSION['user_id']]);
    if ($stmt->fetchColumn()) {
        recordReview($pdo, (int) $_SESSION['user_id'], $wordId, $quality);
        // Bilemedim 1, zorlandım 2, bildim/çok kolay 3 XP
        flashRewards(awardXp($pdo, (int) $_SESSION['user_id'], 'review', [0 => 1, 3 => 2, 4 => 3, 5 => 3][$quality]));
    }
}

header("Location: review.php?r=1"); // r=1: az önce kart cevaplandı (bitiş ekranında kutlama için)
exit;
