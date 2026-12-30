<?php
/**
 * Sohbetteki partneri şikayet etme / engelleme (JSON endpoint).
 * POST: match_id, action = report | block, reason, details, also_block
 */
session_start();
header('Content-Type: application/json');

if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode(['error' => 'unauthorized']);
    exit;
}

require 'db_connect.php';
require 'csrf.php';
require 'moderation_lib.php';

csrf_require_json();

$myId    = (int) $_SESSION['user_id'];
$matchId = isset($_POST['match_id']) ? (int) $_POST['match_id'] : 0;
$action  = $_POST['action'] ?? '';

// Eşleşme bu kullanıcıya ait olmalı; partneri buradan bul
$stmt = $pdo->prepare("SELECT user1_id, user2_id FROM matches WHERE id = ? AND (user1_id = ? OR user2_id = ?)");
$stmt->execute([$matchId, $myId, $myId]);
$match = $stmt->fetch(PDO::FETCH_ASSOC);
if (!$match) {
    http_response_code(403);
    echo json_encode(['error' => 'forbidden']);
    exit;
}
$partnerId = ((int) $match['user1_id'] === $myId) ? (int) $match['user2_id'] : (int) $match['user1_id'];

if ($action === 'block') {
    blockUser($pdo, $myId, $partnerId);
    echo json_encode(['success' => true, 'blocked' => true]);
    exit;
}

if ($action === 'report') {
    $reason  = $_POST['reason'] ?? '';
    $details = trim($_POST['details'] ?? '');
    if (!array_key_exists($reason, REPORT_REASONS)) {
        http_response_code(400);
        echo json_encode(['error' => 'invalid_reason']);
        exit;
    }
    $details = mb_substr($details, 0, 1000);

    // Aynı sohbet için aynı kişiyi bir kez şikayet etmek yeterli
    $stmt = $pdo->prepare("SELECT 1 FROM user_reports WHERE reporter_id = ? AND reported_id = ? AND match_id = ?");
    $stmt->execute([$myId, $partnerId, $matchId]);
    if (!$stmt->fetchColumn()) {
        $pdo->prepare(
            "INSERT INTO user_reports (reporter_id, reported_id, match_id, reason, details, status)
             VALUES (?, ?, ?, ?, ?, 'pending')"
        )->execute([$myId, $partnerId, $matchId, $reason, $details !== '' ? $details : null]);
    }

    $blocked = false;
    if (!empty($_POST['also_block'])) {
        blockUser($pdo, $myId, $partnerId);
        $blocked = true;
    }

    echo json_encode(['success' => true, 'blocked' => $blocked]);
    exit;
}

http_response_code(400);
echo json_encode(['error' => 'invalid_action']);
