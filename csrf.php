<?php
/**
 * Basit CSRF token yardımcı fonksiyonları.
 * Bu dosya session_start() çağrısından SONRA require edilmeli.
 */

/**
 * Mevcut session için bir CSRF token döner; yoksa oluşturur.
 */
function csrf_token(): string
{
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

/**
 * Formdan/istekten gelen token'ı session'daki token ile karşılaştırır.
 */
function csrf_verify(?string $token): bool
{
    return isset($_SESSION['csrf_token'])
        && is_string($token)
        && $token !== ''
        && hash_equals($_SESSION['csrf_token'], $token);
}

/**
 * Token geçersizse isteği 403 ile keser (JSON endpoint'ler için).
 */
function csrf_require_json(): void
{
    $token = $_POST['csrf_token'] ?? ($_SERVER['HTTP_X_CSRF_TOKEN'] ?? null);
    if (!csrf_verify($token)) {
        http_response_code(403);
        header('Content-Type: application/json');
        echo json_encode(['error' => 'invalid_csrf_token']);
        exit;
    }
}

/**
 * Token geçersizse isteği yönlendirerek keser (klasik form post'ları için).
 */
function csrf_require_redirect(string $redirectTo): void
{
    $token = $_POST['csrf_token'] ?? null;
    if (!csrf_verify($token)) {
        header("Location: $redirectTo");
        exit;
    }
}