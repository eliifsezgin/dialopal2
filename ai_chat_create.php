<?php
session_start();
if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit;
}
require 'db_connect.php';
require 'csrf.php';
require 'ai_lib.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header("Location: ai_chat.php");
    exit;
}
csrf_require_redirect('ai_chat.php');

$personality = $_POST['personality'] ?? '';
$tone        = $_POST['tone'] ?? '';
$scenario    = $_POST['scenario'] ?? '';
if (!isset(AI_PERSONALITIES[$personality], AI_TONES[$tone], AI_SCENARIOS[$scenario])) {
    header("Location: ai_chat.php?error=invalid");
    exit;
}

$userId = (int) $_SESSION['user_id'];
$stmt = $pdo->prepare("SELECT target_language FROM users WHERE id = ?");
$stmt->execute([$userId]);
$language = $stmt->fetchColumn() ?: 'en';

$pdo->beginTransaction();
$pdo->prepare(
    "INSERT INTO ai_chats (user_id, personality, tone, scenario, target_language, mission, created_at, last_message_at)
     VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())"
)->execute([$userId, $personality, $tone, $scenario, $language, isset(AI_MISSIONS[$scenario]) ? $scenario : null]);
$chatId = (int) $pdo->lastInsertId();

// Sohbeti AI başlatır (çekingen kullanıcı ilk adımı atmak zorunda kalmasın)
$pdo->prepare("INSERT INTO ai_messages (ai_chat_id, sender, content, created_at) VALUES (?, 'ai', ?, NOW())")
    ->execute([$chatId, AI_SCENARIOS[$scenario]['opener']]);
$pdo->commit();

header("Location: ai_chat.php?id=" . $chatId);
exit;
