<?php
/**
 * SMTP ayarları örneği.
 * Bu dosyayı mail_config.php adıyla kopyala ve kendi bilgilerini yaz.
 * mail_config.php'yi kimseyle paylaşma ve sürüm kontrolüne ekleme.
 * Sonra app_config.php içinde MAIL_ENABLED = true yap.
 *
 * Gmail kullanacaksan: Google hesabında 2 adımlı doğrulamayı aç, "Uygulama şifresi"
 * oluştur ve SMTP_PASS olarak onu kullan (normal Gmail şifren çalışmaz).
 */

const SMTP_HOST = 'smtp.gmail.com';
const SMTP_PORT = 587;              // 587 = STARTTLS, 465 = SSL
const SMTP_USER = 'adresin@gmail.com';
const SMTP_PASS = 'uygulama-sifresi';
