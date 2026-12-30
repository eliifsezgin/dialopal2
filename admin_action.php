<?php
session_start();
require 'db_connect.php';
require 'csrf.php';
require 'moderation_lib.php';

$me = requireAdmin($pdo);
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header("Location: admin.php");
    exit;
}

$userId = isset($_POST['user_id']) ? (int) $_POST['user_id'] : 0;
csrf_require_redirect('admin_user.php?id=' . $userId);

$error = applyModeration(
    $pdo,
    (int) $me['id'],
    $userId,
    (string) ($_POST['action_type'] ?? ''),
    (int) ($_POST['days'] ?? 0),
    mb_substr(trim($_POST['note'] ?? ''), 0, 1000)
);

if ($error !== null) {
    header("Location: admin_user.php?id=" . $userId . "&error=" . urlencode($error));
} else {
    header("Location: admin_user.php?id=" . $userId . "&done=1");
}
exit;
