<?php
session_start();
header('Content-Type: application/json');

if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode(['error' => 'unauthorized']);
    exit;
}

require 'db_connect.php';
require 'csrf.php';
require 'profanity_filter.php';
require 'streak_lib.php';
require 'moderation_lib.php';
require 'gamification_lib.php';

csrf_require_json();
enforceActiveUser($pdo, true);
if ($until = restrictedUntil($pdo, (int) $_SESSION['user_id'])) {
    http_response_code(403);
    echo json_encode(['error' => 'restricted', 'message' => 'Hesabın ' . date('d.m.Y H:i', strtotime($until)) . ' tarihine kadar kısıtlı; mesaj gönderemezsin.']);
    exit;
}

$myId = $_SESSION['user_id'];
$matchId = isset($_POST['match_id']) ? (int) $_POST['match_id'] : 0;
$content = trim($_POST['content'] ?? '');

if ($content === '') {
    http_response_code(400);
    echo json_encode(['error' => 'empty']);
    exit;
}
if (mb_strlen($content) > 2000) {
    $content = mb_substr($content, 0, 2000);
}

if (containsProfanity($content)) {
    http_response_code(422);
    echo json_encode(['error' => 'profanity', 'message' => 'Mesajında uygunsuz bir ifade tespit edildi. Lütfen düzenleyip tekrar gönder.']);
    exit;
}

// Eşleşmenin bu kullanıcıya ait ve aktif olduğunu doğrula
$stmt = $pdo->prepare(
    "SELECT id FROM matches WHERE id = ? AND status = 'active' AND (user1_id = ? OR user2_id = ?)"
);
$stmt->execute([$matchId, $myId, $myId]);
if (!$stmt->fetchColumn()) {
    http_response_code(403);
    echo json_encode(['error' => 'forbidden']);
    exit;
}

$insert = $pdo->prepare("INSERT INTO messages (match_id, sender_id, content) VALUES (?, ?, ?)");
$insert->execute([$matchId, $myId, $content]);
$newMessageId = (int) $pdo->lastInsertId();

// Günlük eşik sağlandıysa streak'i güncelle (ürün dokümanı: "minimum
// mesaj/süre eşiği ile kazanılır"). Eşik sağlanmadan her mesajda
// güncellemek anlamsız mesajla seri korumaya izin verirdi.
$streak = null;
if (hasMetDailyStreakThreshold($pdo, $myId)) {
    $streak = updateStreak($pdo, $myId);
}

$rewards = awardXp($pdo, (int) $myId, 'chat', 1);

echo json_encode(['success' => true, 'id' => $newMessageId, 'streak' => $streak, 'rewards' => $rewards]);