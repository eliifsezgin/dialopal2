<?php
/**
 * Ortak sayfa çatısı: <head>, üst menü ve sayfa sonu.
 *
 *   page_head('Başlık', ['extra_css' => '...', 'body_class' => '...']);
 *   app_header($pdo, 'home');   // giriş yapılmış sayfalarda
 *   ... sayfa içeriği ...
 *   page_end();
 */

const NAV_ITEMS = [
    'home'    => ['href' => 'dashboard.php',   'label' => 'Ana sayfa'],
    'review'  => ['href' => 'review.php',      'label' => 'Tekrar'],
    'ai'      => ['href' => 'ai_chat.php',     'label' => 'AI Arkadaş'],
    'partner' => ['href' => 'matchmaking.php', 'label' => 'Partner'],
    'friends' => ['href' => 'friends.php',     'label' => 'Arkadaşlar'],
    'world'   => ['href' => 'dialoworld/giris.html', 'label' => 'DialoWorld'], // animasyonlu giriş; "Adaya gir" dialoworld/index.php'ye götürür
];

// Google Fonts: Gabarito (başlık, düğme, kelime) + Figtree (metin). Adlar style.css'teki --font-* ile aynı olmalı.
const FONT_URL = 'https://fonts.googleapis.com/css2?family=Figtree:wght@400;600;700&family=Gabarito:wght@600;700;800&display=swap';

// İnce çizgili simgeler (24×24)
const ICONS = [
    'home'    => '<path d="M4 11l8-7 8 7v7a2 2 0 0 1-2 2h-3.500v-5.500h-5V20H6a2 2 0 0 1-2-2z"/>',
    'review'  => '<rect x="7.5" y="7.5" width="13" height="13" rx="3"/><path d="M3.5 15V6a2.5 2.5 0 0 1 2.5-2.500h9"/>',
    'ai'      => '<path d="M7 4h10a4 4 0 0 1 4 4v5a4 4 0 0 1-4 4h-5l-4.5 4v-4H7a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z"/><path d="M12 7.300c.4 2.2 1 2.8 3.2 3.2-2.2.4-2.8 1-3.2 3.2-.4-2.2-1-2.8-3.2-3.2 2.2-.4 2.8-1 3.2-3.200z" fill="currentColor" stroke="none"/>',
    'partner' => '<path d="M6 3.500h6A3 3 0 0 1 15 6.500V9a3 3 0 0 1-3 3H8.500L5 15v-3.200A3 3 0 0 1 3 9V6.500a3 3 0 0 1 3-3z"/><path d="M18.5 9A3 3 0 0 1 21 12v2.500a3 3 0 0 1-2 2.800v3.200L15.5 17.500H13a3 3 0 0 1-2.8-2"/>',
    'friends' => '<circle cx="9" cy="8" r="3.7"/><path d="M2.5 20c.5-4 3-6 6.5-6s6 2 6.5 6"/><path d="M16 4.700a3.5 3.5 0 0 1 0 6.600M18 14.500c2 .8 3.2 2.7 3.5 5.5"/>',
    'world'   => '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.500c2.4 2.4 3.5 5.200 3.5 8.500s-1.1 6.100-3.5 8.500c-2.4-2.400-3.5-5.200-3.5-8.500s1.1-6.100 3.5-8.500z"/>',
    'moon'    => '<path d="M19.5 14.500A8 8 0 0 1 9.5 4.500a8 8 0 1 0 10 10z"/>',
    'sun'     => '<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2M12 19.500v2M2.5 12h2M19.5 12h2M5.3 5.300l1.4 1.400M17.3 17.300l1.4 1.400M5.3 18.700l1.4-1.400M17.3 6.700l1.4-1.4"/>',
    'exit'    => '<path d="M14 4H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7"/><path d="M10.5 12H21M17.5 8.500L21 12l-3.5 3.5"/>',
    'shield'  => '<path d="M12 3l7 3v5.500c0 4.5-3 7.5-7 9.5-4-2-7-5-7-9.500V6z"/>',
    'check'   => '<path d="M5 12.500l4.5 4.500L19 7.5"/>',
    'star'    => '<path d="M12 3.500l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.900L3.5 9.700l5.9-.8z"/>',
    'book'    => '<path d="M12 6.500C10 4.8 7 4.5 3.5 5v13.500c3.5-.5 6.5-.2 8.5 1.5 2-1.7 5-2 8.5-1.500V5C17 4.5 14 4.8 12 6.500zM12 6.500V20"/>',
    'target'  => '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.7"/>',
    'mic'     => '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.500a6.5 6.5 0 0 0 13 0M12 18v3"/>',
    'game'    => '<rect x="2.5" y="6.5" width="19" height="12" rx="5"/><path d="M8 10.300v4.400M5.8 12.500h4.400M15.5 11.300h.01M18 13.700h.01"/>',
    'swords'  => '<path d="M4 4l11 11M20 4L9 15M13 17l4-4M7 13l4 4M4.5 19.500L8 16M19.5 19.500L16 16"/>',
    'flame'   => '<path d="M12.5 3c.8 3.7 6 5.8 6 11.200a6.5 6.5 0 0 1-13 0c0-2.7 1.3-4.5 2.7-5.8.3 1.5.9 2.3 1.8 2.8-.2-3.7.5-6.2 2.5-8.200z"/>',
    'pair'    => '<rect x="3" y="5" width="8" height="8" rx="2.5"/><rect x="13" y="11" width="8" height="8" rx="2.5"/><path d="M14.5 7H16a2 2 0 0 1 2 2M9.5 17H8a2 2 0 0 1-2-2"/>',
    'letters' => '<path d="M3 18l4-11 4 11M4.5 14.500h5"/><circle cx="17" cy="14.5" r="3.5"/><path d="M20.5 11v7"/>',
    'clock'   => '<circle cx="12" cy="13" r="8"/><path d="M12 8.500V13l3 2M9.5 2.500h5"/>',
];
// Rozet → simge
const BADGE_ICONS = [
    'first_card' => 'review', 'words_10' => 'book', 'words_50' => 'book', 'words_100' => 'book',
    'streak_3' => 'flame', 'streak_7' => 'flame', 'streak_30' => 'flame', 'first_friend' => 'friends',
    'chatter_50' => 'partner', 'hunter_10' => 'target', 'ai_20' => 'ai', 'speaker_10' => 'mic',
    'gamer_10' => 'game', 'duel_win' => 'swords', 'quests_7' => 'check', 'level_5' => 'star', 'mission_1' => 'star',
];

function icon(string $name, string $class = ''): string
{
    return '<svg class="' . trim("icon $class") . '" viewBox="0 0 24 24" aria-hidden="true">' . ICONS[$name] . '</svg>';
}

function e(?string $s): string
{
    return htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8');
}

function page_head(string $title, array $opts = []): void
{
    $bodyClass = $opts['body_class'] ?? '';
    $css = $opts['extra_css'] ?? '';
    // Açılışta kutlama halkası gösterilecek sayfalar için (app.js okur)
    $celebrate = $opts['celebrate'] ?? '';
    $v = @filemtime(__DIR__ . '/assets/style.css') ?: 1; // önbellek kırıcı
    ?>
<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#FFFFFF">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="assets/icon.svg">
<script>
  // Tema: ilk boyamadan önce uygula (yanıp sönmesin). Seçim yoksa sistem tercihi.
  (function () {
    var t = null;
    try { t = localStorage.getItem('dp_theme'); } catch (e) {}
    if (t !== 'dark' && t !== 'light') t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = t;
  })();
</script>
<title><?= e($title) ?> · DialoPal</title>
<link rel="icon" href="assets/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="<?= e(FONT_URL) ?>">
<link rel="stylesheet" href="assets/style.css?v=<?= $v ?>">
<?php if ($css !== ''): ?><style><?= $css ?></style><?php endif; ?>
</head>
<body class="<?= e($bodyClass) ?>"<?= $celebrate !== '' ? ' data-celebrate="' . e($celebrate) . '"' : '' ?>>
<?php
}

function brand_html(string $href = 'dashboard.php'): string
{
    return '<a class="brand" href="' . e($href) . '">' . duo_html('', false) . '<span class="brand-name">DialoPal</span></a>';
}

/** Dia ile Pal: marka işareti ve karakter aynı çizim. $mood: '' ya da 'happy'; $alive: kıpırdasın mı */
function duo_html(string $mood = '', bool $alive = true): string
{
    $one = '<path class="p%d" d="M8 1h9a8 8 0 0 1 8 8v3a8 8 0 0 1-8 8h-6l-6 5.500V19.400A8 8 0 0 1 0 12V9a8 8 0 0 1 8-8z"/>'
        . '<rect class="eye" x="7.3" y="8" width="2.7" height="5" rx="1.350"/><rect class="eye" x="15" y="8" width="2.7" height="5" rx="1.350"/>'
        . '<path class="joy" d="M6.7 11.600q2-3.2 4 0M14.4 11.600q2-3.2 4 0"/>';
    return '<svg class="duo' . ($alive ? ' alive' : '') . '"' . ($mood !== '' ? ' data-mood="' . e($mood) . '"' : '') . ' viewBox="0 0 47 34" aria-hidden="true">'
        . '<g class="g1">' . sprintf($one, 1) . '</g><g transform="translate(47 8) scale(-1 1)"><g class="g2">' . sprintf($one, 2) . '</g></g></svg>';
}

/**
 * Karakter resmi: char_html('lexi-gururlu'). Dosyalar assets/karakter/ içinde.
 * Lumi karşılar, Lexi kelime, Nino dinleme, Kiki konuşma ve kutlama, Yuki insanlar.
 * $class: 'sm' | 'lg' boyut, 'alive' hafifçe salınır, 'joy' sevinçle zıplar. JS karşılığı: DialoPal.char()
 */
function char_html(string $pose, string $class = ''): string
{
    return '<img class="char ' . e($class) . '" src="assets/karakter/' . e($pose) . '.webp" alt="" width="128" height="128">';
}

/** Seri alevi; $lit false ise sönük */
function flame_html(bool $lit): string
{
    return '<span class="flame' . ($lit ? ' lit' : '') . '" aria-hidden="true"><svg viewBox="0 0 40 46"><path class="f1" d="M21 1c2 8 15 13 15 27a16 16 0 0 1-32 0c0-6.5 3-11 6.5-14 .6 3.6 2 5.6 4.3 6.700C14.3 12.5 16 6 21 1z"/><path class="f2" d="M20.5 24c1 4.3 7 6.5 7 12a7.5 7.5 0 0 1-15 0c0-5 5.5-7 8-12z"/></svg></span>';
}

/**
 * Giriş yapılmış sayfaların üst menüsü (mobilde alt sekme çubuğu).
 * Body'ye "has-tabbar" sınıfını page_head ile vermeyi unutma.
 */
function app_header(PDO $pdo, string $active): void
{
    require_once __DIR__ . '/srs_lib.php';
    $stmt = $pdo->prepare("SELECT username, is_admin, target_language, IF(last_active_date >= CURDATE() - INTERVAL 1 DAY, streak_count, 0) AS streak FROM users WHERE id = ?");
    $stmt->execute([$_SESSION['user_id']]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC)
        ?: ['username' => $_SESSION['username'] ?? '', 'is_admin' => 0, 'streak' => 0, 'target_language' => 'en'];
    // Menüdeki "Tekrar" sekmesinde bekleyen kart sayısı
    $stmt = $pdo->prepare(
        "SELECT COUNT(*) FROM friendships WHERE status = 'pending' AND requested_by <> ? AND ? IN (user_id_1, user_id_2)"
    );
    $stmt->execute([$_SESSION['user_id'], $_SESSION['user_id']]);
    $badges = [
        'review'  => dueCount($pdo, (int) $_SESSION['user_id'], $user['target_language'] ?: 'en'),
        'friends' => (int) $stmt->fetchColumn(), // gelen arkadaşlık istekleri
    ];
    $stmt = $pdo->prepare("SELECT COUNT(*) FROM duels WHERE status = 'pending' AND ((opponent_id = ? AND opponent_score IS NULL) OR (challenger_id = ? AND challenger_score IS NULL))");
    $stmt->execute([$_SESSION['user_id'], $_SESSION['user_id']]);
    $badges['friends'] += (int) $stmt->fetchColumn(); // sırası gelen düellolar
    $initial = mb_strtoupper(mb_substr($user['username'], 0, 1));
    ?>
<header class="app-header">
  <div class="inner">
    <?= brand_html() ?>
    <nav class="nav" aria-label="Ana menü">
      <?php foreach (NAV_ITEMS as $key => $item): ?>
        <a href="<?= e($item['href']) ?>"<?= $key === $active ? ' aria-current="page"' : '' ?>>
          <?= icon($key) ?>
          <span class="label"><?= e($item['label']) ?></span>
          <?php if (!empty($badges[$key])): ?><span class="count" aria-label="<?= (int) $badges[$key] ?> bekleyen"><?= (int) $badges[$key] ?></span><?php endif; ?>
        </a>
      <?php endforeach; ?>
    </nav>
    <div class="user-menu">
      <a href="dashboard.php" class="streak-chip" title="Günlük seri: <?= (int) $user['streak'] ?> gün"><?= flame_html($user['streak'] > 0) ?><b><?= (int) $user['streak'] ?></b><span class="sr-only"> günlük seri</span></a>
      <?php if ($user['is_admin']): ?>
        <a href="admin.php" class="icon-btn" title="Moderasyon paneli"><?= icon('shield') ?><span class="sr-only">Moderasyon paneli</span></a>
      <?php endif; ?>
      <a href="profile.php" class="profile-link"<?= $active === 'profile' ? ' aria-current="page"' : '' ?> title="Profilim">
        <span class="avatar" aria-hidden="true"><?= e($initial) ?></span>
        <span class="name"><?= e($user['username']) ?></span>
      </a>
      <button type="button" class="theme-btn" onclick="DialoPal.toggleTheme()" title="Açık / karanlık tema" aria-label="Temayı değiştir"><?= icon('moon', 'i-moon') . icon('sun', 'i-sun') ?></button>
      <form action="logout.php" method="POST">
        <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
        <button type="submit" class="icon-btn" title="Çıkış yap" aria-label="Çıkış yap"><?= icon('exit') ?></button>
      </form>
    </div>
  </div>
</header>
<?php
}

function page_end(): void
{
    // Önceki işlemden kalan ödül bildirimleri (gamification_lib.php flashRewards)
    if (!empty($_SESSION['rewards'])) {
        echo '<script>window.DP_REWARDS = ' . json_encode($_SESSION['rewards'], JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE) . ';</script>' . "\n";
        unset($_SESSION['rewards']);
    }
    foreach (['app.js', 'speech.js'] as $js) {
        echo '<script src="assets/' . $js . '?v=' . (@filemtime(__DIR__ . '/assets/' . $js) ?: 1) . '"></script>' . "\n";
    }
    echo "</body>\n</html>\n";
}
