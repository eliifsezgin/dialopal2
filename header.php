<?php
/**
 * Giriş yapılmış sayfaların ortak üst kısmı: <head>, menü.
 * Yeni bir sayfa şöyle kurulur ($pdo ve csrf.php önceden yüklenmiş olmalı):
 *
 *   $pageTitle  = 'Ayarlar';     // sekme başlığı
 *   $activePage = 'profile';     // home | review | ai | partner | friends | profile
 *   require 'header.php';
 *   ?>
 *   <main class="container"> ... </main>
 *   <?php require 'footer.php';
 *
 * İsteğe bağlı: $pageOptions = ['celebrate' => 'level', 'extra_css' => '...'];
 */
require_once __DIR__ . '/layout.php';

page_head($pageTitle ?? 'DialoPal', ($pageOptions ?? []) + ['body_class' => 'has-tabbar']);
app_header($pdo, $activePage ?? '');
