<?php
/**
 * Uygulama ayarları. Sunucuya taşırken bu dosyayı düzenle.
 */

// E-postadaki bağlantıların başına eklenen adres. Bağlantılar Host başlığından
// üretilmez; aksi halde saldırgan sahte bir alan adına yönlendiren sıfırlama
// bağlantısı ürettirebilirdi.
const APP_URL = 'http://localhost:8000';

// Gönderen adresi
const MAIL_FROM = 'DialoPal <no-reply@dialopal.local>';

// true: e-posta gönderilir (mail_lib.php). SMTP bilgileri mail_config.php
// dosyasında durur; örnek için mail_config.example.php. false: e-posta gönderilmez.
const MAIL_ENABLED = false;

// Geliştirme kolaylığı: e-posta gönderilemiyorsa sıfırlama bağlantısı, istek
// yalnızca bu bilgisayardan (localhost) geldiyse ekranda gösterilir.
// Sunucuya taşırken MUTLAKA false yap.
const DEV_SHOW_RESET_LINK = true;
