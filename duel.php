<?php
/**
 * Arkadaşla kelime düellosu.
 * POST action=create, user_id        → yeni düello açar, oynamaya yönlendirir
 * POST action=decline, id            → daveti reddeder
 * POST action=finish, id, score, ms  → sonucu kaydeder (JSON)
 * GET  ?id=…                         → oyna ya da sonucu gör
 */
session_start();
if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit;
}
require 'db_connect.php';
require 'csrf.php';
require 'friends_lib.php';
require 'games_lib.php';
require 'gamification_lib.php';

const DUEL_WORDS = 10;
$me = (int) $_SESSION['user_id'];
$action = $_POST['action'] ?? '';

function loadDuel(PDO $pdo, int $id, int $me): ?array
{
    $stmt = $pdo->prepare(
        "SELECT d.*, uc.username AS challenger_name, uo.username AS opponent_name
         FROM duels d JOIN users uc ON uc.id = d.challenger_id JOIN users uo ON uo.id = d.opponent_id
         WHERE d.id = ? AND ? IN (d.challenger_id, d.opponent_id)"
    );
    $stmt->execute([$id, $me]);
    return $stmt->fetch(PDO::FETCH_ASSOC) ?: null;
}

/** Kazanan: çok doğru, eşitlikte hızlı olan. null = berabere */
function duelWinner(array $d): ?int
{
    if ($d['challenger_score'] === null || $d['opponent_score'] === null) return null;
    $c = [(int) $d['challenger_score'], -(int) $d['challenger_ms']];
    $o = [(int) $d['opponent_score'], -(int) $d['opponent_ms']];
    if ($c === $o) return null;
    return $c > $o ? (int) $d['challenger_id'] : (int) $d['opponent_id'];
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if ($action === 'finish') {
        header('Content-Type: application/json');
        csrf_require_json();
        $d = loadDuel($pdo, (int) ($_POST['id'] ?? 0), $me);
        if (!$d || $d['status'] !== 'pending') {
            http_response_code(404);
            echo json_encode(['error' => 'not_found']);
            exit;
        }
        $side = (int) $d['challenger_id'] === $me ? 'challenger' : 'opponent';
        $score = max(0, min(DUEL_WORDS, (int) ($_POST['score'] ?? 0)));
        $ms = max(1000, min(600000, (int) ($_POST['ms'] ?? 0)));
        // Yalnızca ilk sonuç kaydedilir (tekrar gönderimle skor yükseltilemez)
        $stmt = $pdo->prepare("UPDATE duels SET {$side}_score = ?, {$side}_ms = ? WHERE id = ? AND {$side}_score IS NULL");
        $stmt->execute([$score, $ms, $d['id']]);
        $rewards = [];
        if ($stmt->rowCount()) {
            $rewards = awardXp($pdo, $me, 'duel', 5, "play:{$d['id']}");
            $d = loadDuel($pdo, (int) $d['id'], $me);
            if ($d['challenger_score'] !== null && $d['opponent_score'] !== null) {
                $pdo->prepare("UPDATE duels SET status = 'done', finished_at = NOW() WHERE id = ?")->execute([$d['id']]);
                $winner = duelWinner($d);
                if ($winner !== null) {
                    $r = awardXp($pdo, $winner, 'duel', 10, "win:{$d['id']}");
                    if ($winner === $me) $rewards = array_merge($rewards, $r);
                }
            }
        }
        echo json_encode(['success' => true, 'rewards' => $rewards]);
        exit;
    }

    csrf_require_redirect('friends.php');
    if ($action === 'create') {
        $other = (int) ($_POST['user_id'] ?? 0);
        if (friendStatus($pdo, $me, $other) !== 'accepted') {
            header("Location: friends.php?error=" . urlencode('Düello yalnızca arkadaşlarla yapılabilir.'));
            exit;
        }
        $words = gameWords($pdo, $me, 'mine', DUEL_WORDS);
        if (count($words) < DUEL_WORDS) {
            header("Location: friends.php?error=" . urlencode('Düello için yeterli kelime yok.'));
            exit;
        }
        $pdo->prepare("INSERT INTO duels (challenger_id, opponent_id, word_ids) VALUES (?, ?, ?)")
            ->execute([$me, $other, implode(',', array_column($words, 'id'))]);
        header("Location: duel.php?id=" . $pdo->lastInsertId());
        exit;
    }
    if ($action === 'decline') {
        $pdo->prepare("UPDATE duels SET status = 'declined', finished_at = NOW() WHERE id = ? AND opponent_id = ? AND status = 'pending' AND opponent_score IS NULL")
            ->execute([(int) ($_POST['id'] ?? 0), $me]);
        header("Location: friends.php");
        exit;
    }
    header("Location: friends.php");
    exit;
}

$d = loadDuel($pdo, (int) ($_GET['id'] ?? 0), $me);
if (!$d) {
    header("Location: friends.php");
    exit;
}
$side = (int) $d['challenger_id'] === $me ? 'challenger' : 'opponent';
$otherSide = $side === 'challenger' ? 'opponent' : 'challenger';
$otherName = $side === 'challenger' ? $d['opponent_name'] : $d['challenger_name'];
$canPlay = $d['status'] === 'pending' && $d["{$side}_score"] === null;

$words = [];
if ($canPlay) {
    // Kelimeleri düellodaki sırayla getir
    $ids = array_map('intval', explode(',', $d['word_ids']));
    $in = implode(',', $ids);
    $rows = $pdo->query("SELECT id, word, translation FROM vocabulary WHERE id IN ($in)")->fetchAll(PDO::FETCH_ASSOC);
    $byId = array_column($rows, null, 'id');
    foreach ($ids as $id) if (isset($byId[$id])) $words[] = $byId[$id];
}
$winner = duelWinner($d);

require 'layout.php';
page_head('Düello', ['body_class' => 'has-tabbar', 'celebrate' => (!$canPlay && $winner === $me && $d['status'] === 'done') ? 'duel' : '']);
app_header($pdo, 'friends');
?>
<main class="page-center">
  <div class="card-lg wide">
    <div class="duel-head">
      <span><?= e($d['challenger_name']) ?></span><span class="vs">ile</span><span><?= e($d['opponent_name']) ?></span>
    </div>

    <?php if ($canPlay): ?>
      <div id="intro" style="text-align:center">
        <h2 style="margin:0 0 6px">10 kelime, tek şans!</h2>
        <p class="muted">Her kelimenin Türkçe karşılığını seç. Çok doğru yapan kazanır; eşitlikte hızlı olan. Başladıktan sonra çıkarsan o anki skorun kaydedilmez.</p>
        <button type="button" class="btn coral lg" id="startDuel">Başla</button>
      </div>
      <div id="stage"></div>
    <?php else: ?>
      <div class="duel-scores">
        <?php foreach (['challenger', 'opponent'] as $s): $uid = (int) $d["{$s}_id"]; ?>
          <div class="<?= $winner === $uid ? 'win' : '' ?>">
            <?= e($d["{$s}_name"]) ?><?= $uid === $me ? ' (sen)' : '' ?>
            <b><?= $d["{$s}_score"] === null ? '–' : (int) $d["{$s}_score"] . '/' . DUEL_WORDS ?></b>
            <span class="small muted"><?= $d["{$s}_ms"] ? round($d["{$s}_ms"] / 1000, 1) . ' sn' : 'henüz oynamadı' ?></span>
          </div>
        <?php endforeach; ?>
      </div>
      <p style="text-align:center; font-weight:600">
        <?php if ($d['status'] === 'declined'): ?>Düello reddedildi.
        <?php elseif ($d['status'] === 'pending'): ?><?= e($otherName) ?> oynayınca sonuç burada görünecek.
        <?php elseif ($winner === null): ?>Berabere!
        <?php elseif ($winner === $me): ?>Kazandın! (+10 XP)
        <?php else: ?>Bu sefer <?= e($otherName) ?> kazandı. Rövanş?
        <?php endif; ?>
      </p>
      <div style="display:flex; gap:8px; justify-content:center; flex-wrap:wrap">
        <form action="duel.php" method="POST">
          <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
          <input type="hidden" name="action" value="create">
          <input type="hidden" name="user_id" value="<?= (int) $d["{$otherSide}_id"] ?>">
          <button type="submit" class="btn coral"><?= $d['status'] === 'done' ? 'Rövanş' : 'Yeni düello' ?></button>
        </form>
        <a href="friends.php" class="btn light">Arkadaşlara dön</a>
      </div>
    <?php endif; ?>
  </div>
</main>
<?php if ($canPlay): ?>
<script src="assets/games.js?v=<?= @filemtime(__DIR__ . '/assets/games.js') ?>"></script>
<script>
  const WORDS = <?= json_encode($words, JSON_HEX_TAG | JSON_UNESCAPED_UNICODE) ?>;
  const POOL = <?= json_encode(distractorPool($pdo), JSON_HEX_TAG | JSON_UNESCAPED_UNICODE) ?>;
  document.getElementById('startDuel').addEventListener('click', () => {
    document.getElementById('intro').remove();
    DialoPal.games.quiz(document.getElementById('stage'), WORDS, POOL, async (res) => {
      const r = await fetch('duel.php', {
        method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ action: 'finish', id: <?= (int) $d['id'] ?>, score: res.score, ms: res.ms, csrf_token: '<?= e(csrf_token()) ?>' })
      }).then(x => x.json()).catch(() => ({}));
      if (r.rewards) sessionStorage.setItem('dp_duel_rewards', JSON.stringify(r.rewards));
      location.reload();
    }, { fixed: true });
  });
</script>
<?php else: ?>
<script>
  // Oyun sonrası ödüller yeniden yüklemeden sonra gösterilir
  document.addEventListener('DOMContentLoaded', () => {
    const r = sessionStorage.getItem('dp_duel_rewards');
    if (r) { sessionStorage.removeItem('dp_duel_rewards'); DialoPal.showRewards(JSON.parse(r)); }
  });
</script>
<?php endif; ?>
<?php page_end(); ?>
