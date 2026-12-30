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

csrf_require_json();

$myId = $_SESSION['user_id'];
$matchId = isset($_POST['match_id']) ? (int) $_POST['match_id'] : 0;

$stmt = $pdo->prepare(
    "UPDATE matches SET status = 'ended' WHERE id = ? AND (user1_id = ? OR user2_id = ?)"
);
$stmt->execute([$matchId, $myId, $myId]);

echo json_encode(['success' => true]);