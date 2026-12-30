<?php
/**
 * Arkadaşlık işlemleri.
 * POST: action (request|accept|decline|cancel|remove|chat), user_id, csrf_token
 * ajax=1 ile JSON döner; aksi halde friends.php'ye yönlendirir.
 */
session_start();
$ajax = !empty($_POST['ajax']);
if ($ajax) header('Content-Type: application/json');

if (!isset($_SESSION['user_id'])) {
    if ($ajax) { http_response_code(401); echo json_encode(['error' => 'unauthorized']); exit; }
    header("Location: login.php");
    exit;
}
require 'db_connect.php';
require 'csrf.php';
require 'friends_lib.php';
require 'gamification_lib.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header("Location: friends.php");
    exit;
}
if ($ajax) {
    csrf_require_json();
} else {
    csrf_require_redirect('friends.php');
}
enforceActiveUser($pdo, $ajax);

$me = (int) $_SESSION['user_id'];
$other = (int) ($_POST['user_id'] ?? 0);
$action = (string) ($_POST['action'] ?? '');

if ($action === 'chat') {
    [$matchId, $error] = openFriendChat($pdo, $me, $other);
    if ($error) {
        header("Location: friends.php?error=" . urlencode($error));
    } else {
        header("Location: chat.php?id=" . $matchId);
    }
    exit;
}

$error = friendAction($pdo, $me, $other, $action);
if (!$error && in_array($action, ['accept', 'request'], true)) {
    flashRewards(checkBadges($pdo, $me)); // "İlk arkadaş" rozeti
}

if ($ajax) {
    if ($error) { http_response_code(422); echo json_encode(['error' => 'friend', 'message' => $error]); }
    else echo json_encode(['success' => true, 'status' => friendStatus($pdo, $me, $other)]);
    exit;
}
header("Location: friends.php" . ($error ? "?error=" . urlencode($error) : "?done=" . urlencode($action)));
exit;
