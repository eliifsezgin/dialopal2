<?php
/**
 * Kelime avı: sohbette görülen kelimeyi kişisel listeye ekler.
 *
 * POST action=lookup  word                     → bilinen çeviri (JSON)
 * POST action=add     word, translation, context → listeye ekle (JSON)
 * POST action=delete  word_id                  → kendi avladığı kelimeyi sil (profile.php'ye döner)
 */
session_start();
$action = (string) ($_POST['action'] ?? '');
$isJson = $action !== 'delete';
if ($isJson) header('Content-Type: application/json');

if (!isset($_SESSION['user_id'])) {
    if ($isJson) { http_response_code(401); echo json_encode(['error' => 'unauthorized']); exit; }
    header("Location: login.php");
    exit;
}
require 'db_connect.php';
require 'csrf.php';
require 'gamification_lib.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header("Location: profile.php");
    exit;
}
$isJson ? csrf_require_json() : csrf_require_redirect('profile.php?msg=invalid_csrf');

$userId = (int) $_SESSION['user_id'];
const HUNT_LANG = 'en';      // öğrenilen dil (uygulama şu an İngilizce)
const HUNT_TR_LANG = 'tr';   // çeviri dili

function fail(string $message, int $code = 422): never
{
    http_response_code($code);
    echo json_encode(['error' => 'hunt', 'message' => $message]);
    exit;
}

/** Kelimeyi sadeleştirir: küçük harf, baştaki/sondaki noktalama gider. */
function normalizeWord(string $w): string
{
    $w = mb_strtolower(trim($w));
    $w = str_replace(['’', '‘'], "'", $w);
    $w = preg_replace("/^[^\\p{L}]+|[^\\p{L}]+$/u", '', $w);
    return preg_replace('/\s+/u', ' ', $w);
}

/** Bu kullanıcının görebildiği kayıt: önce kendi eklediği, sonra ortak liste */
function findWord(PDO $pdo, int $userId, string $word): ?array
{
    $stmt = $pdo->prepare(
        "SELECT id, translation, user_id FROM vocabulary
         WHERE word = ? AND language_code = ? AND translation_language_code = ?
           AND (user_id IS NULL OR user_id = ?)
         ORDER BY user_id IS NULL ASC LIMIT 1"
    );
    $stmt->execute([$word, HUNT_LANG, HUNT_TR_LANG, $userId]);
    return $stmt->fetch(PDO::FETCH_ASSOC) ?: null;
}

if ($action === 'delete') {
    $wordId = (int) ($_POST['word_id'] ?? 0);
    // Yalnızca kendi avladığı kelime silinebilir (ortak liste korunur)
    $pdo->prepare("DELETE FROM vocabulary WHERE id = ? AND user_id = ?")->execute([$wordId, $userId]);
    header("Location: profile.php?msg=word_deleted#words");
    exit;
}

$word = normalizeWord((string) ($_POST['word'] ?? ''));
// 1-3 kelime, yalnızca harf, kesme işareti ve tire
if ($word === '' || mb_strlen($word) > 40 || !preg_match("/^\\p{L}[\\p{L}'\\-]*( \\p{L}[\\p{L}'\\-]*){0,2}$/u", $word)) {
    fail('Lütfen 1-3 kelimelik bir ifade seç.');
}

if ($action === 'lookup') {
    $found = findWord($pdo, $userId, $word);
    $owned = false;
    if ($found) {
        $stmt = $pdo->prepare("SELECT 1 FROM user_progress WHERE user_id = ? AND word_id = ?");
        $stmt->execute([$userId, $found['id']]);
        $owned = (bool) $stmt->fetchColumn();
    }
    echo json_encode(['word' => $word, 'translation' => $found['translation'] ?? null, 'in_list' => $owned]);
    exit;
}

if ($action !== 'add') {
    fail('Geçersiz işlem.', 400);
}

$translation = trim(preg_replace('/\s+/u', ' ', (string) ($_POST['translation'] ?? '')));
$context = trim(mb_substr((string) ($_POST['context'] ?? ''), 0, 300));
if ($translation === '' || mb_strlen($translation) > 100) {
    fail('Türkçe anlamını yaz (en fazla 100 karakter).');
}

// Günlük sınır: listeyi şişirmeyi önler
$stmt = $pdo->prepare("SELECT COUNT(*) FROM vocabulary WHERE user_id = ? AND DATE(created_at) = CURDATE()");
$stmt->execute([$userId]);
if ((int) $stmt->fetchColumn() >= 50) {
    fail('Bugün yeterince kelime avladın! Yarın devam edebilirsin.', 429);
}

$stmt = $pdo->prepare("SELECT level FROM users WHERE id = ?");
$stmt->execute([$userId]);
$level = $stmt->fetchColumn() ?: 'A1';

$pdo->beginTransaction();
try {
    $found = findWord($pdo, $userId, $word);
    if ($found && $found['user_id'] === null) {
        // Ortak listede var: kendi çevirisini yazmasına gerek yok, kartı ona ekle
        $wordId = (int) $found['id'];
    } elseif ($found) {
        $wordId = (int) $found['id'];
        $pdo->prepare("UPDATE vocabulary SET translation = ? WHERE id = ? AND user_id = ?")
            ->execute([$translation, $wordId, $userId]);
    } else {
        $pdo->prepare(
            "INSERT INTO vocabulary (word, language_code, translation, translation_language_code, level, source, user_id)
             VALUES (?, ?, ?, ?, ?, 'hunt', ?)"
        )->execute([$word, HUNT_LANG, $translation, HUNT_TR_LANG, $level, $userId]);
        $wordId = (int) $pdo->lastInsertId();

        // Kelimenin geçtiği cümle, tekrar kartında örnek olarak gösterilir
        if ($context !== '' && mb_stripos($context, $word) !== false) {
            $pdo->prepare("INSERT INTO sentences (word_id, sentence, translation, level, user_id) VALUES (?, ?, '', ?, ?)")
                ->execute([$wordId, $context, $level, $userId]);
        }
    }

    // Kart bugün tekrar sırasına girer (zaten listedeyse dokunulmaz)
    $ins = $pdo->prepare(
        "INSERT IGNORE INTO user_progress (user_id, word_id, repetitions, ease_factor, interval_days, next_review_date)
         VALUES (?, ?, 0, 2.50, 0, CURDATE())"
    );
    $ins->execute([$userId, $wordId]);
    $pdo->commit();
} catch (Exception $e) {
    $pdo->rollBack();
    throw $e;
}

$rewards = $ins->rowCount() > 0 ? awardXp($pdo, $userId, 'hunt', 2) : [];

echo json_encode([
    'rewards'     => $rewards,
    'success'     => true,
    'word'        => $word,
    'translation' => $found && $found['user_id'] === null ? $found['translation'] : $translation,
    'already'     => $ins->rowCount() === 0,
]);
