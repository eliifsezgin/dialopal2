<?php
session_start();
header('Content-Type: application/json');

if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode(['error' => 'unauthorized']);
    exit;
}

require 'db_connect.php';
require 'matching_lib.php';

enforceActiveUser($pdo, true);
if (restrictedUntil($pdo, (int) $_SESSION['user_id'])) {
    echo json_encode(['matched' => false, 'restricted' => true]);
    exit;
}

$stmt = $pdo->prepare("SELECT level, target_language FROM users WHERE id = ?");
$stmt->execute([$_SESSION['user_id']]);
$userRow = $stmt->fetch(PDO::FETCH_ASSOC);
$myLevel = $userRow['level'] ?: 'A1';
$myLanguage = $userRow['target_language'] ?: 'en';

$matchId = attemptMatch($pdo, $_SESSION['user_id'], $myLevel, $myLanguage);

if ($matchId) {
    echo json_encode(['matched' => true, 'match_id' => $matchId]);
} else {
    echo json_encode(['matched' => false]);
}