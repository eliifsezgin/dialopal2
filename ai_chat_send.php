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
require 'ai_lib.php';
require 'moderation_lib.php';
require 'gamification_lib.php';

csrf_require_json();
// Askıdaki hesap AI'ı da kullanamaz (kısıtlı hesap AI ile pratik yapabilir)
enforceActiveUser($pdo, true);
// Uzun süren API isteği sırasında aynı kullanıcının diğer sayfaları kilitlenmesin
session_write_close();

$userId  = (int) $_SESSION['user_id'];
$chatId  = isset($_POST['chat_id']) ? (int) $_POST['chat_id'] : 0;
$content = trim($_POST['content'] ?? '');

if ($content === '') {
    http_response_code(400);
    echo json_encode(['error' => 'empty']);
    exit;
}
$content = mb_substr($content, 0, 1000);

if (containsProfanity($content)) {
    http_response_code(422);
    echo json_encode(['error' => 'profanity', 'message' => 'Mesajında uygunsuz bir ifade tespit edildi. Lütfen düzenleyip tekrar gönder.']);
    exit;
}

$stmt = $pdo->prepare(
    "SELECT c.id, c.personality, c.tone, c.scenario, c.mission, c.mission_done_at, u.level
     FROM ai_chats c JOIN users u ON u.id = c.user_id
     WHERE c.id = ? AND c.user_id = ?"
);
$stmt->execute([$chatId, $userId]);
$chat = $stmt->fetch(PDO::FETCH_ASSOC);
if (!$chat) {
    http_response_code(403);
    echo json_encode(['error' => 'forbidden']);
    exit;
}

if (aiMessagesToday($pdo, $userId) >= AI_DAILY_MESSAGE_LIMIT) {
    http_response_code(429);
    echo json_encode(['error' => 'limit', 'message' => 'Bugünkü AI mesaj hakkını doldurdun. Yarın devam edebilir ya da gerçek bir partnerle konuşabilirsin!']);
    exit;
}

$pdo->prepare("INSERT INTO ai_messages (ai_chat_id, sender, content, created_at) VALUES (?, 'user', ?, NOW())")
    ->execute([$chatId, $content]);
$userMessageId = (int) $pdo->lastInsertId();

// Son N mesaj (eskiden yeniye)
$stmt = $pdo->prepare(
    "SELECT sender, content FROM (
        SELECT id, sender, content FROM ai_messages WHERE ai_chat_id = ? ORDER BY id DESC LIMIT " . AI_HISTORY_MESSAGES . "
     ) t ORDER BY id ASC"
);
$stmt->execute([$chatId]);
$history = $stmt->fetchAll(PDO::FETCH_ASSOC);

$result = aiReply($chat, $chat['level'] ?: 'A1', $history);

if (!$result['ok']) {
    // Cevap alınamadıysa kullanıcının mesajını geri al ki tekrar gönderebilsin
    $pdo->prepare("DELETE FROM ai_messages WHERE id = ?")->execute([$userMessageId]);
    $messages = [
        'config' => 'AI arkadaş henüz yapılandırılmamış (API anahtarı eksik).',
        'busy'   => 'Şu anda yoğunluk var, birazdan tekrar dener misin?',
    ];
    http_response_code(503);
    echo json_encode(['error' => $result['error'], 'message' => $messages[$result['error']] ?? 'Bir sorun oluştu, tekrar dene.']);
    exit;
}

$pdo->prepare("INSERT INTO ai_messages (ai_chat_id, sender, content, created_at) VALUES (?, 'ai', ?, NOW())")
    ->execute([$chatId, aiJoinContent($result['reply'], $result['correction'])]);
$pdo->prepare("UPDATE ai_chats SET last_message_at = NOW() WHERE id = ?")->execute([$chatId]);

$rewards = awardXp($pdo, $userId, 'ai', 1);

// Rol oyunu görevi tamamlandı mı?
$missionDone = false;
if ($chat['mission'] && !$chat['mission_done_at'] && !empty($result['mission_done'])) {
    $upd = $pdo->prepare("UPDATE ai_chats SET mission_done_at = NOW() WHERE id = ? AND mission_done_at IS NULL");
    $upd->execute([$chatId]);
    if ($upd->rowCount()) {
        $missionDone = true;
        $rewards = array_merge($rewards, awardXp($pdo, $userId, 'mission', MISSION_XP, "chat:$chatId"));
    }
}

echo json_encode([
    'rewards'    => $rewards,
    'success'    => true,
    'reply'      => $result['reply'],
    'correction' => $result['correction'],
    'mission_done' => $missionDone,
    'nudge'      => aiMessagesTotal($pdo, $userId) === AI_CONFIDENCE_NUDGE_AT,
]);
