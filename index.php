<?php
// Giriş noktası: oturum açıksa ana sayfaya, değilse giriş sayfasına yönlendir.
session_start();
header('Location: ' . (isset($_SESSION['user_id']) ? 'dashboard.php' : 'login.php'));
exit;
