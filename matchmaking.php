<?php
session_start();
if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit;
}
require 'db_connect.php';
require 'matching_lib.php';
require 'csrf.php';

enforceActiveUser($pdo);
if (restrictedUntil($pdo, (int) $_SESSION['user_id'])) {
    header("Location: dashboard.php");
    exit;
}

$stmt = $pdo->prepare("SELECT level, target_language FROM users WHERE id = ?");
$stmt->execute([$_SESSION['user_id']]);
$userRow = $stmt->fetch(PDO::FETCH_ASSOC);
$myLevel = $userRow['level'] ?: 'A1';
$myLanguage = $userRow['target_language'] ?: 'en';

$matchId = attemptMatch($pdo, $_SESSION['user_id'], $myLevel, $myLanguage);
if ($matchId) {
    header("Location: chat.php?id=" . $matchId);
    exit;
}
require 'layout.php';

page_head('Partner Aranıyor', ['body_class' => 'has-tabbar']);
app_header($pdo, 'partner');
?>
<main class="page-center">
  <div class="card-lg searching" aria-live="polite">
    <?= char_html('yuki-maceraci', 'lg alive') ?>
    <h1>Partner aranıyor...</h1>
    <p>Seviyene (<?= e($myLevel) ?>) uygun biri bulununca sohbete otomatik geçeceksin.</p>
    <div class="wait" id="waited">0 sn</div>

    <div class="tips">
      <b>İlk mesaj için fikirler</b>
      <ul>
        <li lang="en">Hi! Where are you from?</li>
        <li lang="en">What do you like to do on weekends?</li>
        <li lang="en">Why are you learning English?</li>
      </ul>
    </div>

    <div class="row">
      <a href="ai_chat.php" class="btn sun sm">Beklerken AI ile pratik yap</a>
      <form action="matchmaking_cancel.php" method="POST" style="margin:0">
        <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
        <button type="submit" class="btn light sm">Aramayı iptal et</button>
      </form>
    </div>
    <p class="small" style="margin-top:16px">Sayfadan ayrılabilirsin; partner bulununca ana sayfada görünür.</p>
  </div>
</main>

<script>
  const started = Date.now();
  const waitedEl = document.getElementById('waited');
  setInterval(() => {
    const s = Math.floor((Date.now() - started) / 1000);
    waitedEl.textContent = s < 60 ? `${s} sn` : `${Math.floor(s / 60)} dk ${s % 60} sn`;
  }, 1000);

  async function poll() {
    try {
      const res = await fetch('matchmaking_status.php', { credentials: 'same-origin' });
      const data = await res.json();
      if (data.restricted || data.error === 'suspended') {
        window.location.href = 'dashboard.php';
        return;
      }
      if (data.matched) {
        window.location.href = 'chat.php?id=' + data.match_id;
        return;
      }
    } catch (e) {
      // sessizce yeniden dener
    }
    setTimeout(poll, 3000);
  }
  setTimeout(poll, 3000);
</script>
<?php page_end(); ?>
