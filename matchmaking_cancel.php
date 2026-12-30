<?php
session_start();
if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit;
}
require 'db_connect.php';
require 'csrf.php';

// Artık sadece POST kabul ediyor: bir GET linkiyle (örn. img/href) tetiklenip
// kullanıcının aramasını kullanıcının haberi olmadan iptal ettirmek mümkündü.
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header("Location: dashboard.php");
    exit;
}
csrf_require_redirect('dashboard.php');

$stmt = $pdo->prepare("DELETE FROM match_queue WHERE user_id = ?");
$stmt->execute([$_SESSION['user_id']]);

header("Location: dashboard.php");
exit;