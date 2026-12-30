<?php
session_start();
header('Content-Type: application/json');

if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode(['error' => 'unauthorized']);
    exit;
}

require 'db_connect.php';

$myId = $_SESSION['user_id'];
$matchId = isset($_GET['match_id']) ? (int) $_GET['match_id'] : 0;
$afterId = isset($_GET['after']) ? (int) $_GET['after'] : 0;

// Eşleşmenin bu kullanıcıya ait olduğunu doğrula
$stmt = $pdo->prepare(
    "SELECT id FROM matches WHERE id = ? AND (user1_id = ? OR user2_id = ?)"
);
$stmt->execute([$matchId, $myId, $myId]);
if (!$stmt->fetchColumn()) {
    http_response_code(403);
    echo json_encode(['error' => 'forbidden']);
    exit;
}

$stmt = $pdo->prepare(
    "SELECT id, sender_id, content, created_at FROM messages WHERE match_id = ? AND id > ? ORDER BY id ASC"
);
$stmt->execute([$matchId, $afterId]);
$rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

echo json_encode(['messages' => $rows]);