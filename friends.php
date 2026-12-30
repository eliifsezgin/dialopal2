<?php
session_start();
if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit;
}
require 'db_connect.php';
require 'csrf.php';
require 'friends_lib.php';
require 'gamification_lib.php';
require 'layout.php';

$me = (int) $_SESSION['user_id'];

// Diğer kişi, istek yönü ve varsa açık sohbet
$stmt = $pdo->prepare(
    "SELECT f.status, f.requested_by, u.id, u.username, u.level, u.last_active_date,
            (SELECT m.id FROM matches m WHERE m.status = 'active'
               AND ((m.user1_id = ? AND m.user2_id = u.id) OR (m.user2_id = ? AND m.user1_id = u.id))
             ORDER BY m.id DESC LIMIT 1) AS open_match
     FROM friendships f
     JOIN users u ON u.id = IF(f.user_id_1 = ?, f.user_id_2, f.user_id_1)
     WHERE ? IN (f.user_id_1, f.user_id_2) AND f.status IN ('pending', 'accepted') AND u.is_active = 1
     ORDER BY u.username"
);
$stmt->execute([$me, $me, $me, $me]);
$rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

$league = weeklyLeague($pdo, $me);

// Düellolar: sırası bende olanlar ve son sonuçlar
$stmt = $pdo->prepare(
    "SELECT d.id, d.status, d.challenger_id, d.challenger_score, d.opponent_score, d.created_at,
            IF(d.challenger_id = ?, uo.username, uc.username) AS other_name,
            IF(d.challenger_id = ?, d.challenger_score, d.opponent_score) AS my_score
     FROM duels d JOIN users uc ON uc.id = d.challenger_id JOIN users uo ON uo.id = d.opponent_id
     WHERE ? IN (d.challenger_id, d.opponent_id) AND d.status <> 'declined'
     ORDER BY d.created_at DESC LIMIT 8"
);
$stmt->execute([$me, $me, $me]);
$duels = $stmt->fetchAll(PDO::FETCH_ASSOC);
$duelTurns = array_filter($duels, fn($d) => $d['status'] === 'pending' && $d['my_score'] === null);
$friends  = array_filter($rows, fn($r) => $r['status'] === 'accepted');
$incoming = array_filter($rows, fn($r) => $r['status'] === 'pending' && (int) $r['requested_by'] !== $me);
$outgoing = array_filter($rows, fn($r) => $r['status'] === 'pending' && (int) $r['requested_by'] === $me);

$doneMsgs = [
    'accept' => 'Arkadaşlık isteğini kabul ettin. ', 'decline' => 'İstek reddedildi.',
    'cancel' => 'İstek geri çekildi.', 'remove' => 'Arkadaş listenden çıkarıldı.', 'request' => 'İstek gönderildi.',
];

function friendForm(string $action, int $userId, string $label, string $class, string $confirm = ''): string
{
    $onsubmit = $confirm !== '' ? ' onsubmit="return confirm(' . e(json_encode($confirm)) . ')"' : '';
    return '<form action="friend_action.php" method="POST"' . $onsubmit . '>'
        . '<input type="hidden" name="csrf_token" value="' . e(csrf_token()) . '">'
        . '<input type="hidden" name="action" value="' . e($action) . '">'
        . '<input type="hidden" name="user_id" value="' . $userId . '">'
        . '<button type="submit" class="btn sm ' . e($class) . '">' . $label . '</button></form>';
}

function lastSeen(?string $date): string
{
    if (!$date) return 'henüz aktif olmadı';
    $days = (int) (new DateTime('today'))->diff(new DateTime($date))->format('%a');
    return $days === 0 ? 'bugün aktif' : ($days === 1 ? 'dün aktifti' : "$days gün önce aktifti");
}

page_head('Arkadaşlar', ['body_class' => 'has-tabbar', 'celebrate' => ($_GET['done'] ?? '') === 'accept' ? 'friend' : '']);
app_header($pdo, 'friends');
?>
<main class="container">
  <div class="intro">
    <h1>Arkadaşlar</h1>
    <p>Sohbetinden keyif aldığın kişileri ekle; sırada beklemeden yeniden konuşun.</p>
  </div>

  <?php if (isset($_GET['error'])): ?>
    <div class="notice" role="alert"><div><b><?= e($_GET['error']) ?></b></div></div>
  <?php elseif (isset($_GET['done'], $doneMsgs[$_GET['done']])): ?>
    <div class="notice success" role="status"><div><b><?= e($doneMsgs[$_GET['done']]) ?></b></div></div>
  <?php endif; ?>

  <?php if ($duels): ?>
    <h2 class="group-title">Düellolar</h2>
    <div class="list">
      <?php foreach ($duels as $dl): $myTurn = $dl['status'] === 'pending' && $dl['my_score'] === null; ?>
        <a class="card person" href="duel.php?id=<?= (int) $dl['id'] ?>">
          <div class="info"><div class="name"><?= e($dl['other_name']) ?> ile düello</div>
            <div class="meta"><?= $myTurn ? 'Sıra sende, oyna!' : ($dl['status'] === 'done' ? 'Bitti · sonucu gör' : 'Rakibin oynaması bekleniyor') ?></div></div>
          <?php if ($myTurn): ?><span class="btn coral sm">Oyna</span><?php endif; ?>
        </a>
      <?php endforeach; ?>
    </div>
  <?php endif; ?>

  <?php if ($incoming): ?>
    <h2 class="group-title">Gelen istekler (<?= count($incoming) ?>)</h2>
    <div class="list">
      <?php foreach ($incoming as $p): ?>
        <div class="card person">
          <span class="avatar" aria-hidden="true"><?= e(mb_strtoupper(mb_substr($p['username'], 0, 1))) ?></span>
          <div class="info"><div class="name"><?= e($p['username']) ?></div><div class="meta">Seni arkadaş olarak eklemek istiyor · <?= e($p['level'] ?: 'A1') ?></div></div>
          <div class="acts">
            <?= friendForm('accept', (int) $p['id'], 'Kabul et', 'green') ?>
            <?= friendForm('decline', (int) $p['id'], 'Reddet', 'light') ?>
          </div>
        </div>
      <?php endforeach; ?>
    </div>
  <?php endif; ?>

  <?php if (count($league) > 1): ?>
    <section class="card" aria-labelledby="leagueTitle">
      <h2 id="leagueTitle" style="margin:0">Haftalık lig</h2>
      <p class="small muted" style="margin:2px 0 0">Bu hafta (pazartesiden beri) kazanılan XP. Pazartesi sıfırlanır.</p>
      <ol class="league">
        <?php foreach ($league as $i => $row): ?>
          <li class="<?= (int) $row['id'] === $me ? 'me' : '' ?>">
            <span class="rank"><?= $i + 1 ?></span>
            <span class="avatar" aria-hidden="true"><?= e(mb_strtoupper(mb_substr($row['username'], 0, 1))) ?></span>
            <span class="who"><?= e($row['username']) ?><?= (int) $row['id'] === $me ? ' (sen)' : '' ?></span>
            <span class="xp"><?= (int) $row['xp'] ?> XP</span>
          </li>
        <?php endforeach; ?>
      </ol>
    </section>
  <?php endif; ?>

  <h2 class="group-title">Arkadaşların (<?= count($friends) ?>)</h2>
  <div class="list">
    <?php if (!$friends): ?>
      <div class="card empty">
        <?= char_html('yuki-merakli') ?>
        Henüz arkadaşın yok.<br>
        <span class="small" style="font-weight:600">Bir partnerle sohbet ederken sağ üstteki ⋯ menüsünden “Arkadaş ekle”yi seç.</span><br>
        <a href="matchmaking.php" class="btn turq sm" style="margin-top:12px">Partner bul</a>
      </div>
    <?php endif; ?>
    <?php foreach ($friends as $p): ?>
      <div class="card person">
        <span class="avatar" aria-hidden="true"><?= e(mb_strtoupper(mb_substr($p['username'], 0, 1))) ?></span>
        <div class="info"><div class="name"><?= e($p['username']) ?></div><div class="meta"><?= e($p['level'] ?: 'A1') ?> · <?= e(lastSeen($p['last_active_date'])) ?></div></div>
        <div class="acts">
          <?php if ($p['open_match']): ?>
            <a href="chat.php?id=<?= (int) $p['open_match'] ?>" class="btn turq sm">Sohbete dön</a>
          <?php else: ?>
            <?= friendForm('chat', (int) $p['id'], 'Konuş', 'turq') ?>
          <?php endif; ?>
          <form action="duel.php" method="POST"><input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>"><input type="hidden" name="action" value="create"><input type="hidden" name="user_id" value="<?= (int) $p['id'] ?>"><button type="submit" class="btn light sm">Düello</button></form>
          <?= friendForm('remove', (int) $p['id'], 'Çıkar', 'ghost', $p['username'] . ' arkadaş listenden çıkarılsın mı?') ?>
        </div>
      </div>
    <?php endforeach; ?>
  </div>

  <?php if ($outgoing): ?>
    <h2 class="group-title">Gönderdiğin istekler</h2>
    <div class="list">
      <?php foreach ($outgoing as $p): ?>
        <div class="card person">
          <span class="avatar" aria-hidden="true"><?= e(mb_strtoupper(mb_substr($p['username'], 0, 1))) ?></span>
          <div class="info"><div class="name"><?= e($p['username']) ?></div><div class="meta">Yanıt bekleniyor</div></div>
          <div class="acts"><?= friendForm('cancel', (int) $p['id'], 'Geri çek', 'light') ?></div>
        </div>
      <?php endforeach; ?>
    </div>
  <?php endif; ?>
</main>
<?php page_end(); ?>
