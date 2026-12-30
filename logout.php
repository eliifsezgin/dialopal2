<?php
session_start();

// Çıkışı sadece POST ile kabul ediyoruz; bir GET linkiyle (örn. bir
// resim etiketi veya başka bir sitede gizli link) tetiklenip kullanıcının
// oturumunu onun haberi olmadan kapatmak mümkündü.
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || !isset($_SESSION['csrf_token'])
    || !hash_equals($_SESSION['csrf_token'], $_POST['csrf_token'] ?? '')) {
    header("Location: dashboard.php");
    exit;
}

session_destroy();
header("Location: login.php");
exit;
?>