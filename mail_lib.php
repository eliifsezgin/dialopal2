<?php
/**
 * E-posta gönderimi (PHPMailer).
 *
 * app_config.php içinde MAIL_ENABLED = true olmalı. SMTP bilgileri mail_config.php
 * dosyasından okunur (örnek: mail_config.example.php). Bu dosya yoksa PHP'nin
 * mail() işlevi kullanılır (XAMPP'te sendmail.ini ayarı gerekir).
 */

require_once __DIR__ . '/vendor/autoload.php';
require_once __DIR__ . '/app_config.php';

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception as MailException;

/**
 * @return bool gönderildiyse true
 */
function sendMail(string $to, string $subject, string $text, ?string $html = null): bool
{
    if (!MAIL_ENABLED || !filter_var($to, FILTER_VALIDATE_EMAIL)) {
        return false;
    }

    $mail = new PHPMailer(true);
    try {
        $mail->CharSet = PHPMailer::CHARSET_UTF8;
        $configFile = __DIR__ . '/mail_config.php';
        if (is_file($configFile)) {
            require_once $configFile;
        }
        if (defined('SMTP_HOST') && SMTP_HOST !== '') {
            $mail->isSMTP();
            $mail->Host = SMTP_HOST;
            $mail->Port = defined('SMTP_PORT') ? SMTP_PORT : 587;
            $mail->SMTPSecure = (defined('SMTP_PORT') && SMTP_PORT === 465) ? PHPMailer::ENCRYPTION_SMTPS : PHPMailer::ENCRYPTION_STARTTLS;
            if (defined('SMTP_USER') && SMTP_USER !== '') {
                $mail->SMTPAuth = true;
                $mail->Username = SMTP_USER;
                $mail->Password = defined('SMTP_PASS') ? SMTP_PASS : '';
            }
        } else {
            $mail->isMail();
        }

        // MAIL_FROM: "Ad <adres>" biçiminde
        if (preg_match('/^(.*)<([^>]+)>\s*$/', MAIL_FROM, $m)) {
            $mail->setFrom(trim($m[2]), trim($m[1]));
        } else {
            $mail->setFrom(MAIL_FROM, 'DialoPal');
        }
        $mail->addAddress($to);
        $mail->Subject = $subject;
        if ($html !== null) {
            $mail->isHTML(true);
            $mail->Body = $html;
            $mail->AltBody = $text;
        } else {
            $mail->Body = $text;
        }
        return $mail->send();
    } catch (MailException $e) {
        error_log('E-posta gönderilemedi: ' . $mail->ErrorInfo);
        return false;
    }
}
