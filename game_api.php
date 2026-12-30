<?php
/**
 * Kelime oyunları API'si (JSON).
 * POST action=words  source=mine|hard, n          → {words:[{id,word,translation}], pool:[...]}
 * POST action=finish game, score, total            → {rewards:[...]}
 */
session_start();
header('Content-Type: application/json');
if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode(['error' => 'unauthorized']);
    exit;
}
require 'db_connect.php';
require 'csrf.php';
require 'games_lib.php';
require 'gamification_lib.php';
csrf_require_json();

$userId = (int) $_SESSION['user_id'];
$action = $_POST['action'] ?? '';

if ($action === 'words') {
    $source = ($_POST['source'] ?? '') === 'hard' ? 'hard' : 'mine';
    $n = max(4, min(30, (int) ($_POST['n'] ?? 10)));
    // Oyun turu: XP yalnızca sunucunun başlattığı bir tur bitince, bir kez verilir
    $_SESSION['game_round'] = ['started' => time(), 'rewarded' => false];
    echo json_encode(['words' => gameWords($pdo, $userId, $source, $n), 'pool' => distractorPool($pdo)]);
    exit;
}

if ($action === 'finish') {
    $game = (string) ($_POST['game'] ?? '');
    if (!in_array($game, ['match', 'scramble', 'speed'], true)) {
        http_response_code(400);
        echo json_encode(['error' => 'bad_game']);
        exit;
    }
    $score = max(0, (int) ($_POST['score'] ?? 0));
    $round = $_SESSION['game_round'] ?? null;
    unset($_SESSION['game_round']);
    // Tur yoksa, zaten ödüllendirildiyse ya da 5 saniyeden kısa sürdüyse XP yok
    if (!$round || $round['rewarded'] || time() - $round['started'] < 5) {
        echo json_encode(['success' => true, 'xp' => 0, 'rewards' => []]);
        exit;
    }
    // Oyun başına en fazla 15 XP (puanın yarısı, en az 2)
    $xp = max(2, min(15, intdiv($score, 2)));
    echo json_encode(['success' => true, 'xp' => $xp, 'rewards' => awardXp($pdo, $userId, 'game', $xp)]);
    exit;
}

http_response_code(400);
echo json_encode(['error' => 'bad_action']);
