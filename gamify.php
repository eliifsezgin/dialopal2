<?php
/**
 * İstemcide doğrulanan küçük kazanımlar için XP (ör. doğru telaffuz).
 * POST action=speak, csrf_token → {rewards:[...]}
 * Günlük üst sınır gamification_lib.php XP_RULES'ta; hile alanı çok küçük.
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
require 'gamification_lib.php';
csrf_require_json();

$action = $_POST['action'] ?? '';
if ($action === 'speak') {
    echo json_encode(['success' => true, 'rewards' => awardXp($pdo, (int) $_SESSION['user_id'], 'speak', 1)]);
    exit;
}
http_response_code(400);
echo json_encode(['error' => 'bad_action']);
