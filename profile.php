<?php
session_start();
if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit;
}
require 'db_connect.php';
require 'csrf.php';
require 'srs_lib.php';
require 'gamification_lib.php';
require 'interests_lib.php';
require 'layout.php';

$userId = (int) $_SESSION['user_id'];

$stmt = $pdo->prepare(
    "SELECT username, email, level, created_at, streak_count, longest_streak, last_active_date, target_language,
            interests, reminder_opt_in
     FROM users WHERE id = ?"
);
$stmt->execute([$userId]);
$user = $stmt->fetch(PDO::FETCH_ASSOC);
if (!$user) {
    session_destroy();
    header("Location: login.php");
    exit;
}

// Seri bugün/dün aktif değilse kopmuştur
$streak = (int) $user['streak_count'];
if (empty($user['last_active_date'])
    || (int) (new DateTime('today'))->diff(new DateTime($user['last_active_date']))->format('%a') > 1) {
    $streak = 0;
}

$q = fn(string $sql) => (function () use ($pdo, $sql, $userId) {
    $s = $pdo->prepare($sql);
    $s->execute([$userId]);
    return (int) $s->fetchColumn();
})();

$learned     = $q("SELECT COUNT(*) FROM user_progress WHERE user_id = ? AND repetitions > 0");
$partnerMsgs = $q("SELECT COUNT(*) FROM messages WHERE sender_id = ?");
$aiMsgs      = $q("SELECT COUNT(*) FROM ai_messages m JOIN ai_chats c ON c.id = m.ai_chat_id WHERE c.user_id = ? AND m.sender = 'user'");
$friends     = $q("SELECT COUNT(*) FROM friendships WHERE status = 'accepted' AND ? IN (user_id_1, user_id_2)");

flashRewards(checkBadges($pdo, $userId));
$badges = userBadges($pdo, $userId);
$xp = xpLevelInfo(xpTotal($pdo, $userId));

// Avlanan kelimeler
$stmt = $pdo->prepare(
    "SELECT v.id, v.word, v.translation, p.repetitions, p.next_review_date
     FROM vocabulary v LEFT JOIN user_progress p ON p.word_id = v.id AND p.user_id = v.user_id
     WHERE v.user_id = ? ORDER BY v.created_at DESC"
);
$stmt->execute([$userId]);
$huntedWords = $stmt->fetchAll(PDO::FETCH_ASSOC);

// Aktivite takvimi: son 18 hafta, günlük XP (pazartesi başlangıçlı sütunlar)
$weeks = 18;
$start = new DateTime('monday this week');
$start->modify('-' . ($weeks - 1) . ' weeks');
$stmt = $pdo->prepare(
    "SELECT DATE(created_at) AS d, SUM(points) AS xp FROM xp_events
     WHERE user_id = ? AND created_at >= ? GROUP BY DATE(created_at)"
);
$stmt->execute([$userId, $start->format('Y-m-d')]);
$activity = $stmt->fetchAll(PDO::FETCH_KEY_PAIR);
// Eski günler için gönderilen mesajlar da aktivite sayılır
$stmt = $pdo->prepare("SELECT DATE(created_at), COUNT(*) FROM messages WHERE sender_id = ? AND created_at >= ? GROUP BY DATE(created_at)");
$stmt->execute([$userId, $start->format('Y-m-d')]);
foreach ($stmt->fetchAll(PDO::FETCH_KEY_PAIR) as $d => $n) {
    $activity[$d] = ($activity[$d] ?? 0) + (int) $n;
}
$activeDays = count($activity);
$myInterests = parseInterests($user['interests']);

$messages = [
    'interests_saved' => ['success', 'İlgi alanların kaydedildi. Eşleşmede ortak ilgisi olanlara öncelik verilecek.'],
    'reminders_saved' => ['success', 'Hatırlatma tercihin kaydedildi.'],
    'password_changed' => ['success', 'Şifren değiştirildi.'],
    'word_deleted'     => ['success', 'Kelime listenden çıkarıldı.'],
    'wrong_password'   => ['error', 'Mevcut şifren hatalı.'],
    'short_password'   => ['error', 'Yeni şifre 8 ile 72 karakter arasında olmalı.'],
    'mismatch'         => ['error', 'Yeni şifreler eşleşmiyor.'],
    'same_password'    => ['error', 'Yeni şifre eskisiyle aynı olamaz.'],
    'invalid_csrf'     => ['error', 'Oturumun zaman aşımına uğradı, tekrar dene.'],
];
$flash = $messages[$_GET['msg'] ?? ''] ?? null;

page_head('Profilim', ['body_class' => 'has-tabbar']);
app_header($pdo, 'profile');
?>
<main class="container">
  <section class="profile-head">
    <span class="avatar" aria-hidden="true"><?= e(mb_strtoupper(mb_substr($user['username'], 0, 1))) ?></span>
    <div>
      <h1><?= e($user['username']) ?></h1>
      <p><?= e($user['email']) ?> · <?= e(date('d.m.Y', strtotime($user['created_at']))) ?>'den beri üye</p>
    </div>
  </section>

  <?php if ($flash): ?>
    <div class="notice <?= $flash[0] === 'success' ? 'success' : '' ?>" role="status"><div><b><?= e($flash[1]) ?></b></div></div>
  <?php endif; ?>

  <section class="stats" aria-label="İstatistikler">
    <div class="card stat"><div class="label">Seviye</div><div class="value"><?= e($user['level'] ?: 'A1') ?></div></div>
    <div class="card stat"><div class="label">Şu anki seri</div><div class="value"><?= $streak ?><small>gün</small></div></div>
    <div class="card stat"><div class="label">En uzun seri</div><div class="value"><?= max((int) $user['longest_streak'], $streak) ?><small>gün</small></div></div>
    <div class="card stat"><div class="label">Öğrenilen kelime</div><div class="value"><?= $learned ?></div></div>
    <div class="card stat"><div class="label">Partner mesajı</div><div class="value"><?= $partnerMsgs ?></div></div>
    <div class="card stat"><div class="label">AI mesajı</div><div class="value"><?= $aiMsgs ?></div></div>
  </section>

  <section class="card" id="badges" style="margin-bottom:16px">
    <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap">
      <h2 style="margin:0">Rozetler (<?= count($badges) ?> / <?= count(BADGES) ?>)</h2>
      <span class="badge sun">Seviye <?= $xp['level'] ?> · <span data-count><?= $xp['total'] ?></span> XP</span>
    </div>
    <div class="badge-grid">
      <?php foreach (BADGES as $key => $b): $got = isset($badges[$key]); ?>
        <div class="badge-tile <?= $got ? 'earned' : 'locked' ?>" title="<?= $got ? e('Kazanıldı: ' . date('d.m.Y', strtotime($badges[$key]))) : 'Henüz kazanılmadı' ?>">
          <span class="medal"><?= icon(BADGE_ICONS[$key] ?? 'star') ?></span>
          <span class="b-name"><?= e($b['name']) ?></span>
          <span class="b-desc"><?= e($b['desc']) ?></span>
        </div>
      <?php endforeach; ?>
    </div>
  </section>

  <section class="card" style="margin-bottom:16px" aria-labelledby="actTitle">
    <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap">
      <h2 id="actTitle" style="margin:0">Çalışma takvimi</h2>
      <span class="small muted">Son <?= $weeks ?> haftada <?= $activeDays ?> aktif gün</span>
    </div>
    <div class="heatmap" role="img" aria-label="Son <?= $weeks ?> haftada <?= $activeDays ?> aktif gün">
      <?php
      $day = clone $start;
      $today = date('Y-m-d');
      for ($w = 0; $w < $weeks; $w++):
          echo '<div class="hm-col">';
          for ($d = 0; $d < 7; $d++):
              $key = $day->format('Y-m-d');
              $v = (int) ($activity[$key] ?? 0);
              $lvl = $v === 0 ? 0 : ($v < 10 ? 1 : ($v < 25 ? 2 : ($v < 50 ? 3 : 4)));
              $future = $key > $today;
              printf('<span class="hm l%d%s" title="%s · %d XP"></span>', $lvl, $future ? ' future' : ($key === $today ? ' today' : ''), $day->format('d.m.Y'), $v);
              $day->modify('+1 day');
          endfor;
          echo '</div>';
      endfor;
      ?>
    </div>
    <div class="hm-legend"><span>Az</span><i class="hm l0"></i><i class="hm l1"></i><i class="hm l2"></i><i class="hm l3"></i><i class="hm l4"></i><span>Çok</span></div>
  </section>

  <section class="card" style="margin-bottom:16px" aria-labelledby="intTitle">
    <h2 id="intTitle" style="margin:0">İlgi alanların</h2>
    <p class="small muted" style="margin:2px 0 10px">Partner ararken ortak ilgisi olanlara öncelik verilir; sohbette konu önerileri de buna göre gelir.</p>
    <form action="profile_process.php" method="POST">
      <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
      <input type="hidden" name="action" value="interests">
      <div class="chips">
        <?php foreach (INTERESTS as $key => $i): ?>
          <label class="chip"><input type="checkbox" name="interests[]" value="<?= $key ?>" <?= in_array($key, $myInterests, true) ? 'checked' : '' ?>><span><?= e($i['label']) ?></span></label>
        <?php endforeach; ?>
      </div>
      <button type="submit" class="btn sm" style="margin-top:12px">Kaydet</button>
    </form>
  </section>

  <div class="grid2">
    <section class="card" id="words">
      <h2>Avladığın kelimeler (<?= count($huntedWords) ?>)</h2>
      <p>Sohbette bir kelimeyi seçip “Kelimeyi avla” dediğinde buraya eklenir ve tekrar kartlarına girer.</p>
      <?php if (!$huntedWords): ?>
        <div class="empty" style="padding:18px 0 4px"><?= char_html('lexi-merakli') ?>Henüz kelime avlamadın.</div>
      <?php else: ?>
        <ul class="word-list">
          <?php foreach ($huntedWords as $w): ?>
            <li>
              <span class="w" lang="en"><?= e($w['word']) ?></span>
              <span class="t"><?= e($w['translation']) ?></span>
              <?php if ((int) $w['repetitions'] > 0): ?><span class="badge green">öğrenildi</span><?php endif; ?>
              <form action="word_hunt.php" method="POST" onsubmit="return confirm('Bu kelime listenden çıkarılsın mı?')">
                <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                <input type="hidden" name="action" value="delete">
                <input type="hidden" name="word_id" value="<?= (int) $w['id'] ?>">
                <button type="submit" class="btn ghost sm" aria-label="<?= e($w['word']) ?> kelimesini sil">✕</button>
              </form>
            </li>
          <?php endforeach; ?>
        </ul>
      <?php endif; ?>
    </section>

    <div>
      <section class="card" style="margin-bottom:16px">
        <h2>Şifre değiştir</h2>
        <form action="profile_process.php" method="POST">
          <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
          <input type="hidden" name="action" value="change_password">
          <div class="field">
            <label for="current_password">Mevcut şifre</label>
            <input type="password" id="current_password" name="current_password" required autocomplete="current-password">
          </div>
          <div class="field">
            <label for="new_password">Yeni şifre</label>
            <input type="password" id="new_password" name="new_password" required minlength="8" maxlength="72" autocomplete="new-password" placeholder="En az 8 karakter">
          </div>
          <div class="field">
            <label for="new_password_confirm">Yeni şifre (tekrar)</label>
            <input type="password" id="new_password_confirm" name="new_password_confirm" required autocomplete="new-password">
          </div>
          <button type="submit" class="btn" style="margin-top:16px">Şifreyi değiştir</button>
        </form>
      </section>

      <section class="card" style="margin-bottom:16px">
        <h2>Hatırlatmalar</h2>
        <form action="profile_process.php" method="POST">
          <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
          <input type="hidden" name="action" value="reminders">
          <label class="choice"><input type="checkbox" name="reminder_opt_in" value="1" <?= $user['reminder_opt_in'] ? 'checked' : '' ?> onchange="this.form.submit()"> Serim bozulmak üzereyken e-posta ile hatırlat</label>
        </form>
      </section>

      <section class="card">
        <h2>Seviye testi</h2>
        <p>Seviyen şu an <b><?= e($user['level'] ?: 'A1') ?></b>. Geliştiğini düşünüyorsan testi yeniden çöz; kelime kartların ve AI arkadaşın yeni seviyene göre ayarlanır.</p>
        <form action="profile_process.php" method="POST" onsubmit="return confirm('Seviye testi yeniden başlatılsın mı? Yeni sonuç mevcut seviyenin yerine geçer.')">
          <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
          <input type="hidden" name="action" value="retake_test">
          <button type="submit" class="btn light" style="margin-top:12px">Testi yeniden çöz</button>
        </form>
      </section>
    </div>
  </div>
</main>
<?php page_end(); ?>
