<?php
session_start();
if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit;
}
require 'db_connect.php';
require 'csrf.php';
require 'srs_lib.php';
require 'moderation_lib.php';
require 'gamification_lib.php';

// Kullanıcının seviyesini ve öğrendiği dili al
$stmt = $pdo->prepare(
    "SELECT level, target_language, streak_count, last_active_date, is_active, is_admin,
            warning_seen, IF(restricted_until > NOW(), restricted_until, NULL) AS restricted_until
     FROM users WHERE id = ?"
);
$stmt->execute([$_SESSION['user_id']]);
$userRow = $stmt->fetch(PDO::FETCH_ASSOC);
if (!$userRow) {
    // Oturumdaki kullanıcı artık yok (silinmiş olabilir)
    session_destroy();
    header("Location: login.php");
    exit;
}
if (!$userRow['is_active']) {
    enforceActiveUser($pdo); // oturumu kapatıp giriş sayfasına yönlendirir
}

// Moderatör uyarısı: kullanıcı "Anladım" deyince bir daha gösterilmez
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['ack_warning'])) {
    csrf_require_redirect('dashboard.php');
    $pdo->prepare("UPDATE users SET warning_seen = 1 WHERE id = ?")->execute([$_SESSION['user_id']]);
    header("Location: dashboard.php");
    exit;
}
$showWarning  = !(int) $userRow['warning_seen'];
$restrictedTo = $userRow['restricted_until'];
$isAdmin      = (bool) $userRow['is_admin'];
$user_level    = $userRow['level'] ?: 'A1';
$user_language = $userRow['target_language'] ?: 'en';

// Seri: en son dün veya bugün aktifse devam ediyor, daha eskiyse kopmuş (0).
$streak = (int) $userRow['streak_count'];
$activeToday = false;
if (empty($userRow['last_active_date'])) {
    $streak = 0;
} else {
    $daysSince = (int) (new DateTime('today'))->diff(new DateTime($userRow['last_active_date']))->format('%a');
    $activeToday = ($daysSince === 0);
    if ($daysSince > 1) {
        $streak = 0;
    }
}

// Bugün tekrar edilmesi gereken kelime sayısı (aralıklı tekrar)
$dueCount = dueCount($pdo, (int) $_SESSION['user_id'], $user_language);

// Sadece kullanıcının öğrendiği dildeki kelimeler gösterilir
// (vocabulary.language_code = kelimenin dili).
$stmt = $pdo->prepare(
    "SELECT id, word, translation, level FROM vocabulary
     WHERE language_code = ? AND level = ? AND user_id IS NULL LIMIT 12"
);
$stmt->execute([$user_language, $user_level]);
$words = $stmt->fetchAll(PDO::FETCH_ASSOC);

// Seviyesinde hiç kelime yoksa, aynı dildeki genel listeye düş
if (count($words) === 0) {
    $stmt = $pdo->prepare("SELECT id, word, translation, level FROM vocabulary WHERE language_code = ? AND user_id IS NULL LIMIT 12");
    $stmt->execute([$user_language]);
    $words = $stmt->fetchAll(PDO::FETCH_ASSOC);
}

// Devam eden sohbetler (aktif eşleşmeler)
$stmt = $pdo->prepare(
    "SELECT m.id, m.created_at,
            CASE WHEN m.user1_id = ? THEN u2.username ELSE u1.username END AS partner_name
     FROM matches m
     JOIN users u1 ON u1.id = m.user1_id
     JOIN users u2 ON u2.id = m.user2_id
     WHERE m.status = 'active' AND (m.user1_id = ? OR m.user2_id = ?)
     ORDER BY m.created_at DESC"
);
$stmt->execute([$_SESSION['user_id'], $_SESSION['user_id'], $_SESSION['user_id']]);
$activeMatches = $stmt->fetchAll(PDO::FETCH_ASSOC);

// Bekleme kuyruğunda mıyız?
$stmt = $pdo->prepare("SELECT 1 FROM match_queue WHERE user_id = ?");
$stmt->execute([$_SESSION['user_id']]);
$inQueue = (bool) $stmt->fetchColumn();

// Öğrenilen kelime: en az bir kez "bildim" denmiş kartlar
$stmt = $pdo->prepare("SELECT COUNT(*) FROM user_progress WHERE user_id = ? AND repetitions > 0");
$stmt->execute([$_SESSION['user_id']]);
$learnedCount = (int) $stmt->fetchColumn();

// Oyunlaştırma: seri vb. rozetleri sayfa açılışında da kontrol et
flashRewards(checkBadges($pdo, (int) $_SESSION['user_id']));
$xp = xpLevelInfo(xpTotal($pdo, (int) $_SESSION['user_id']));
$quests = todaysQuests($pdo, (int) $_SESSION['user_id']);
$questsDone = count(array_filter($quests, fn($q) => $q['done']));

// DialoWorld · DialoLife pilotu: Kiki'yle paket sipariş ve günün ifadesi ("to go").
// Durum DialoPal'ın kendi tablolarından okunur: defter = user_progress, görev = xp_events (kind 'world', günde bir ref).
$stmt = $pdo->prepare(
    "SELECT 1 FROM user_progress p JOIN vocabulary v ON v.id = p.word_id
     WHERE p.user_id = ? AND v.word = 'to go' AND v.language_code = 'en' AND (v.user_id IS NULL OR v.user_id = ?) LIMIT 1"
);
$stmt->execute([$_SESSION['user_id'], $_SESSION['user_id']]);
$phraseSaved = (bool) $stmt->fetchColumn();
$stmt = $pdo->prepare("SELECT 1 FROM xp_events WHERE user_id = ? AND kind = 'world' AND ref = ?");
$stmt->execute([$_SESSION['user_id'], 'kiki.togo:' . date('Y-m-d')]);
$worldDone = (bool) $stmt->fetchColumn();

// ---------- Aşama 2: günlük rota, yarım görevden devam, kart tercihleri ----------
require_once __DIR__ . '/dialoworld/api/lib.php';
require_once __DIR__ . '/dialoworld/api/life_lib.php';
require_once __DIR__ . '/dialoworld/api/london_lib.php';
$uidInt = (int) $_SESSION['user_id'];
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['pref'])) {
    csrf_require_redirect('dashboard.php');
    $pref = (string) $_POST['pref'];
    $val = (string) ($_POST['value'] ?? '');
    $cur = $pdo->prepare('SELECT hidden_cards FROM user_prefs WHERE user_id = ?');
    $cur->execute([$uidInt]);
    $hidden = array_filter(explode(',', (string) $cur->fetchColumn()));
    $up = fn(string $col, $v) => $pdo->prepare("INSERT INTO user_prefs (user_id, $col) VALUES (?, ?) ON DUPLICATE KEY UPDATE $col = VALUES($col)")->execute([$uidInt, $v]);
    if ($pref === 'minutes' && in_array($val, ['5', '10', '20'], true)) $up('daily_minutes', (int) $val);
    elseif ($pref === 'hide' && in_array($val, ['world', 'phrase', 'plan'], true)) $up('hidden_cards', implode(',', array_unique([...$hidden, $val])));
    elseif ($pref === 'show') $up('hidden_cards', '');
    elseif ($pref === 'reflect' && in_array($val, ['kolay', 'iyi', 'zor'], true)) {
        $pdo->prepare('INSERT INTO user_prefs (user_id, reflect_on, reflect_value) VALUES (?, CURDATE(), ?) ON DUPLICATE KEY UPDATE reflect_on = CURDATE(), reflect_value = VALUES(reflect_value)')->execute([$uidInt, $val]);
    }
    header('Location: dashboard.php' . ($pref === 'hide' || $pref === 'show' ? '' : '#plan'));
    exit;
}
$stmt = $pdo->prepare('SELECT daily_minutes, hidden_cards, reflect_on, reflect_value FROM user_prefs WHERE user_id = ?');
$stmt->execute([$uidInt]);
$prefs = $stmt->fetch(PDO::FETCH_ASSOC) ?: ['daily_minutes' => 10, 'hidden_cards' => '', 'reflect_on' => null, 'reflect_value' => null];
$minutes = in_array((int) $prefs['daily_minutes'], [5, 10, 20], true) ? (int) $prefs['daily_minutes'] : 10;
$hiddenCards = array_filter(explode(',', (string) $prefs['hidden_cards']));
$reflected = $prefs['reflect_on'] === date('Y-m-d');

// Yarım kalan Kiki siparişi (sunucudaki taslak)
$stmt = $pdo->prepare("SELECT data FROM world_progress WHERE user_id = ? AND story = 'kiki.togo' AND status = 'open'");
$stmt->execute([$uidInt]);
$draftTurns = (json_decode((string) $stmt->fetchColumn(), true) ?: [])['turns'] ?? [];
$draftStep = 0;
if (is_array($draftTurns) && $draftTurns) {
    $rp = dw_order_replay(array_filter($draftTurns, 'is_string'));
    if (!$rp['complete']) $draftStep = ['item' => 1, 'drink' => 2, 'service' => 3, 'done' => 3][$rp['ask']];
}

// Londra yolculuğu: yarım sahne ya da ertesi gün tekrarı
$stmt = $pdo->prepare("SELECT data, status FROM world_progress WHERE user_id = ? AND story = 'london'");
$stmt->execute([$uidInt]);
$lrow = $stmt->fetch(PDO::FETCH_ASSOC) ?: null;
$ldata = $lrow ? (json_decode((string) $lrow['data'], true) ?: []) : [];
$londonScene = ($lrow && $lrow['status'] === 'open' && !empty($ldata['answers'])) ? min(6, dw_london_scene($ldata + ['path' => 'gate'])) : 0;
$londonReview = $lrow && isset($ldata['reviewOn']) && empty($ldata['review']['ok']) && $ldata['reviewOn'] <= date('Y-m-d');

// Günlük rota: parçalar gerçek kayıtlardan işaretlenir (tekrar = xp_events, dinleme = DialoWorld eşitlemesi, konuşma = Kiki/AI)
$reviewsToday = xpToday($pdo, $uidInt, 'review', true);
$aiToday = xpToday($pdo, $uidInt, 'ai', true);
$worldToday = dw_world_today($uidInt, date('Y-m-d'));
$newLeft = newWordsLeftToday($pdo, $uidInt);
$PLANS = [
    5  => [['review', 2], ['speak', 3]],
    10 => [['review', 2], ['listen', 3], ['speak', 4], ['reflect', 1]],
    20 => [['review', 5], ['listen', 5], ['speak', 8], ['reflect', 2]],
];
$planSteps = [];
foreach ($PLANS[$minutes] as [$kind, $min]) {
    if ($kind === 'review') {
        $target = $min * 3;
        $done = $reviewsToday >= $target || ($reviewsToday > 0 && $dueCount === 0 && $newLeft === 0);
        $planSteps[] = ['review', $min, 'Tekrar', $done ? "Bugün $reviewsToday kart tekrar ettin." : "$target kart" . ($dueCount > $target ? " · " . ($dueCount - $target) . " kart sonraki güne kalır, silinmez" : ($dueCount ? " · $dueCount bekleyen" : ' · yeni kelimeler')), 'review.php', $done];
    } elseif ($kind === 'listen') {
        $done = (bool) array_intersect($worldToday, ['listen', 'audio', 'speak']);
        $planSteps[] = ['listen', $min, 'Dinleme', 'Nino’nun stüdyosunda dinle ve yaz', 'dialoworld/index.php#listen', $done];
    } elseif ($kind === 'speak') {
        $done = $worldDone || $aiToday >= 5;
        $planSteps[] = ['speak', $min, 'Konuşma', $minutes === 20 ? 'Kiki’yle paket sipariş ya da AI Arkadaş’la 5 mesaj' : 'Kiki’yle paket sipariş (yazılı; telaffuz ölçülmez)', 'dialoworld/index.php#togo', $done];
    } else {
        $planSteps[] = ['reflect', $min, 'Değerlendirme', $reflected ? 'Bugünü değerlendirdin.' : 'Bugün nasıl geçti? Tek dokunuş.', '#reflect', $reflected];
    }
}
$planLeft = array_sum(array_map(fn($p) => $p[5] ? 0 : $p[1], $planSteps));

// Günün kelimesi: listeden her gün sırayla biri
$wordOfDay = $words ? $words[(int) date('z') % count($words)] : null;

// Haftalık şerit: pazartesiden bugüne, XP kazanılan ya da mesaj yazılan günler
$stmt = $pdo->prepare(
    "SELECT DATE(created_at) FROM xp_events WHERE user_id = ? AND created_at >= ?
     UNION SELECT DATE(created_at) FROM messages WHERE sender_id = ? AND created_at >= ?"
);
$monday = date('Y-m-d', strtotime('monday this week'));
$stmt->execute([$_SESSION['user_id'], $monday, $_SESSION['user_id'], $monday]);
$activeDays = $stmt->fetchAll(PDO::FETCH_COLUMN);

$hour = (int) date('G');
$greeting = $hour < 12 ? 'Günaydın' : ($hour < 18 ? 'Merhaba' : 'İyi akşamlar');

// Karşılamadaki "sıradaki adım" düğmesi
if ($londonScene)       { $cta = ['dialoworld/index.php#london', 'Yolculuğa devam et', "Londra yolculuğun yarım kaldı · {$londonScene}. sahneden devam et."]; }
elseif ($londonReview)  { $cta = ['dialoworld/index.php#london', 'Tekrar kartını aç', 'Dünkü Londra yolculuğunun tekrar kartı hazır: kısa bir tren anonsu.']; }
elseif ($draftStep)     { $cta = ['dialoworld/index.php#togo', 'Siparişe devam et', "Kiki’yle paket siparişin yarım kaldı · {$draftStep}. adımdan devam et."]; }
elseif ($dueCount > 0)  { $cta = ['review.php', 'Tekrara başla', "Bugün tekrar edilecek $dueCount kelimen var."]; }
elseif (!$activeToday)  { $cta = ['ai_chat.php', 'Sohbet başlat', 'Bugün birkaç cümle kurmaya ne dersin?']; }
else                    { $cta = ['games.php', 'Oyunla pekiştir', 'Bugünkü konuşmanı yaptın. Biraz daha pekiştirelim mi?']; }

$pageTitle   = 'Ana Sayfa';
$activePage  = 'home';
$pageOptions = ['celebrate' => isset($_GET['leveled']) ? 'level' : ''];
require 'header.php';
$pct = fn($part, $all) => (int) round($part * 100 / max(1, $all));
?>
<main class="container">
  <?php if ($showWarning): ?>
    <form class="notice" method="POST">
      <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
      <div>
        <b>Topluluk kurallarıyla ilgili bir uyarı aldın</b>
        Hakkındaki bir şikayet incelendi. Lütfen diğer kullanıcılara saygılı davran; tekrarlanırsa hesabın kısıtlanabilir.
      </div>
      <button type="submit" name="ack_warning" value="1" class="btn light sm">Anladım</button>
    </form>
  <?php endif; ?>
  <?php if ($restrictedTo): ?>
    <div class="notice orange">
      <div>
        <b>Hesabın geçici olarak kısıtlandı</b>
        <?= e(date('d.m.Y H:i', strtotime($restrictedTo))) ?> tarihine kadar gerçek kişilerle eşleşemez ve mesaj gönderemezsin. Bu sürede kelime tekrarı ve AI arkadaşla pratik yapabilirsin.
      </div>
    </div>
  <?php endif; ?>
  <?php if (isset($_GET['leveled'])): ?>
    <div class="notice success"><div><b>Seviyen belirlendi: <?= e($_GET['leveled']) ?></b>Kelime kartların ve AI arkadaşın artık bu seviyeye göre ayarlı.</div></div>
  <?php endif; ?>

  <section class="welcome">
    <div>
      <h1><?= $greeting ?>, <?= e($_SESSION['username']) ?>!</h1>
      <p class="lead"><?= e($cta[2]) ?></p>
      <div class="cta-row">
        <a href="<?= $cta[0] ?>" class="btn lg"><?= e($cta[1]) ?></a>
        <?php if (!$restrictedTo): ?><a href="matchmaking.php" class="btn light lg"><?= $inQueue ? 'Partner aranıyor' : 'Partner bul' ?></a><?php endif; ?>
        <a href="#plan" class="route-link">Rotayı değiştir</a>
      </div>
    </div>
    <?= $questsDone === count($quests) ? char_html('lumi-heyecanli', 'joy') : char_html('lumi-buyuk', 'alive') ?>
  </section>

<?php require __DIR__ . '/dashboard_plan.inc.php'; ?>
  <?php if (!in_array('world', $hiddenCards, true) || !in_array('phrase', $hiddenCards, true)): ?>
  <div class="world-row">
    <?php if (!in_array('world', $hiddenCards, true)): ?>
    <section class="card world-portal" aria-labelledby="worldTitle">
      <img class="world-thumb" src="dialoworld/img/01.webp" alt="" width="160" height="90" loading="lazy" decoding="async">
      <div>
        <span class="badge">DialoWorld · Kiki’nin Kafesi</span>
        <h2 id="worldTitle">Kiki’yle paket sipariş</h2>
        <p class="hint"><?= $worldDone ? 'Bugün tamamlandı. XP hesabına işlendi.' : 'Kafede bir şey al ve paket iste. Üç kısa tur.' ?></p>
        <div class="cta-row">
          <a href="dialoworld/index.php#togo" class="btn sm"><?= $worldDone ? 'Tekrar oyna' : 'Göreve git' ?></a>
          <a href="dialoworld/giris.html" class="btn light sm">Dünyaya gir</a>
        </div>
      <form method="POST" class="hide-card"><input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>"><input type="hidden" name="pref" value="hide"><button class="link-btn" name="value" value="world">Bu kartı gizle</button></form>
      </div>
    </section>
    <?php endif; ?>
    <?php if (!in_array('phrase', $hiddenCards, true)): ?>
    <section class="card phrase-day" aria-label="Günün ifadesi">
      <span class="badge sun">Günün ifadesi</span>
      <p class="headword" lang="en" data-speak="Could I get this to go?">Could I get this to go?</p>
      <p class="gloss">Bunu paket alabilir miyim?</p>
      <div class="cta-row">
        <?php if ($phraseSaved): ?><span class="badge green">✓ Defterde</span><?php endif; ?>
        <a href="dialoworld/index.php#togo" class="btn light sm">Kiki’yle kullan</a>
      </div>
      <form method="POST" class="hide-card"><input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>"><input type="hidden" name="pref" value="hide"><button class="link-btn" name="value" value="phrase">Bu kartı gizle</button></form>
    </section>
    <?php endif; ?>
  </div>
  <?php endif; ?>

  <div class="dash">
    <section class="card" aria-label="Günlük seri">
      <div class="streak-top">
        <?= flame_html($streak > 0) ?>
        <div>
          <b><span data-count><?= $streak ?></span> gün</b>
          <span class="hint"><?= $activeToday ? 'Serin bugün de sürüyor.' : ($streak > 0 ? 'Serini korumak için bugün konuş.' : 'Partnerine 5 mesaj yaz, serin başlasın.') ?></span>
        </div>
      </div>
      <ol class="week" aria-label="Bu hafta çalıştığın günler">
        <?php foreach (['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'] as $i => $label): $d = date('Y-m-d', strtotime("$monday +$i day")); $on = in_array($d, $activeDays, true); ?>
          <li class="<?= $on ? 'on' : '' ?><?= $d === date('Y-m-d') ? ' today' : '' ?>"><i><?= icon('check') ?></i><?= $label ?><?php if ($on): ?><span class="sr-only"> çalışıldı</span><?php endif; ?></li>
        <?php endforeach; ?>
      </ol>
    </section>

    <section class="card" aria-label="Seviye ve kelimeler">
      <a href="profile.php#badges" class="level">
        <span class="ring" style="--p:<?= $pct($xp['into'], $xp['need']) ?>"><b><?= $xp['level'] ?></b></span>
        <span><strong>Seviye <?= $xp['level'] ?></strong><span><?= $xp['into'] ?> / <?= $xp['need'] ?> XP. Sonraki seviyeye <?= $xp['need'] - $xp['into'] ?> XP kaldı.</span></span>
      </a>
      <div class="mini">
        <div><b data-count><?= $learnedCount ?></b><span>toplanan kelime</span></div>
        <div><b><?= e($user_level) ?></b><span>İngilizce seviyen</span></div>
      </div>
    </section>

    <section class="card quests" aria-labelledby="questsTitle">
      <div class="quests-head">
        <h2 id="questsTitle">Günlük görevler</h2>
        <span class="badge <?= $questsDone === count($quests) ? 'sun' : '' ?>"><?= $questsDone ?> / <?= count($quests) ?></span>
      </div>
      <ul>
        <?php foreach ($quests as $q): ?>
          <li class="<?= $q['done'] ? 'done' : '' ?>">
            <span class="q-label"><?= e($q['label']) ?></span>
            <span class="q-count"><?= $q['done'] ? 'Tamam' : $q['progress'] . ' / ' . $q['count'] ?></span>
            <span class="progress"><span data-fill="<?= $pct($q['progress'], $q['count']) ?>%" style="width:<?= $pct($q['progress'], $q['count']) ?>%"></span></span>
          </li>
        <?php endforeach; ?>
      </ul>
      <p class="small muted" style="margin:0">Görev başına +<?= QUEST_REWARD ?> XP, hepsi birden +<?= QUEST_BONUS_ALL ?> XP.</p>
    </section>

    <?php if ($wordOfDay): ?>
      <section class="card word-day">
        <span class="badge sun">Günün kelimesi</span>
        <p class="headword" lang="en" data-speak="<?= e($wordOfDay['word']) ?>"><?= e($wordOfDay['word']) ?></p>
        <p class="gloss"><?= e($wordOfDay['translation']) ?></p>
      </section>
    <?php endif; ?>
  </div>

  <h2 class="section-title">Bugün ne yapalım?</h2>
  <div class="paths">
    <?php foreach ([
        ['review.php', 'review', 'Kelime tekrarı', $dueCount > 0 ? "$dueCount kelime seni bekliyor" : 'Yeni kelimeler öğren'],
        ['ai_chat.php', 'ai', 'AI Arkadaş', 'Hata yapmaktan çekinmeden konuş'],
        ['matchmaking.php', 'partner', 'Gerçek biriyle konuş', $restrictedTo ? 'Kısıtlama süresince kapalı' : ($inQueue ? 'Partner aranıyor' : 'Seviyene uygun bir partner bul')],
        ['games.php', 'game', 'Kelime oyunları', 'Kısa bir tur, bol tekrar'],
    ] as [$href, $ico, $title, $desc]): $off = $restrictedTo && $ico === 'partner'; ?>
      <a href="<?= $href ?>" class="path<?= $off ? ' disabled' : '' ?>"<?= $off ? ' aria-disabled="true" tabindex="-1"' : '' ?>>
        <span class="tile-ico"><?= icon($ico) ?></span>
        <span><span class="title"><?= $title ?></span><span class="desc"><?= e($desc) ?></span></span>
      </a>
    <?php endforeach; ?>
  </div>

  <?php if ($activeMatches): ?>
    <h2 class="section-title">Devam eden sohbetlerin</h2>
    <div class="chat-list" style="margin-top:var(--s-4)">
      <?php foreach ($activeMatches as $am): ?>
        <a href="chat.php?id=<?= (int) $am['id'] ?>" class="chat-list-item">
          <span class="avatar" aria-hidden="true"><?= e(mb_strtoupper(mb_substr($am['partner_name'], 0, 1))) ?></span>
          <span class="name"><?= e($am['partner_name']) ?></span>
          <span class="go">Sohbete git</span>
        </a>
      <?php endforeach; ?>
    </div>
  <?php endif; ?>

  <h2 class="section-title">Seviyendeki kelimeler</h2>
  <p class="section-sub">Karta dokun, çeviriyi gör.</p>
  <?php if (!$words): ?>
    <div class="card empty">Bu seviyede henüz kelime yok.</div>
  <?php else: ?>
    <div class="word-grid">
      <?php foreach ($words as $w): ?>
        <button type="button" class="flip-card" aria-pressed="false" aria-label="<?= e($w['word']) ?>, çeviriyi görmek için dokun"
                onclick="this.setAttribute('aria-pressed', this.getAttribute('aria-pressed') !== 'true')">
          <span class="front" lang="en"><?= e($w['word']) ?></span>
          <span class="back"><?= e($w['translation']) ?></span>
        </button>
      <?php endforeach; ?>
    </div>
  <?php endif; ?>
  <?php if ($hiddenCards): ?>
    <form method="POST" class="show-cards"><input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>"><input type="hidden" name="pref" value="show"><button class="link-btn">Gizlenen kartları göster (<?= count($hiddenCards) ?>)</button></form>
  <?php endif; ?>
</main>
<?php require 'footer.php';
