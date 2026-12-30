<?php
/**
 * Oyunlaştırma: XP, seviye, günlük görevler, rozetler, haftalık lig.
 * db_connect.php'den SONRA require edilmeli.
 *
 * Kullanım: bir eylemden sonra awardXp($pdo, $userId, 'review', 3) çağrılır.
 * Dönen ödüller (seviye atlama, görev, rozet): JSON uç noktaları cevaba ekler;
 * yönlendiren sayfalar flashRewards() ile session'a yazar, layout.php bir
 * sonraki sayfada bildirim olarak gösterir.
 */

/** XP türleri: puan ve günlük üst sınır (null = sınırsız) */
const XP_RULES = [
    'review' => ['cap' => null],  // tekrar kartı (puan nottan gelir)
    'chat'   => ['cap' => 40],    // partner mesajı, 1 XP
    'ai'     => ['cap' => 30],    // AI mesajı, 1 XP
    'hunt'   => ['cap' => 30],    // kelime avı, 2 XP
    'speak'  => ['cap' => 20],    // doğru telaffuz, 1 XP
    'game'   => ['cap' => 120],   // kelime oyunu
    'duel'   => ['cap' => null],
    'quest'  => ['cap' => null],
    'mission'=> ['cap' => null],  // AI rol oyunu görevi
    'world'  => ['cap' => 60],    // DialoWorld görevi (sunucu doğrular, ref ile günde bir kez)
];

/** Günlük görev havuzu: her gün kullanıcıya bunlardan 3'ü düşer */
const QUESTS = [
    'review10' => ['label' => '10 kart tekrar et',        'kind' => 'review', 'count' => 10, 'ico' => '📚'],
    'review20' => ['label' => '20 kart tekrar et',        'kind' => 'review', 'count' => 20, 'ico' => '📚'],
    'chat5'    => ['label' => 'Partnerine 5 mesaj yaz',    'kind' => 'chat',   'count' => 5,  'ico' => '💬'],
    'ai5'      => ['label' => 'AI arkadaşla 5 mesajlaş',   'kind' => 'ai',     'count' => 5,  'ico' => '🤖'],
    'hunt2'    => ['label' => '2 kelime avla',             'kind' => 'hunt',   'count' => 2,  'ico' => '🎯'],
    'speak3'   => ['label' => '3 kelimeyi doğru telaffuz et', 'kind' => 'speak', 'count' => 3, 'ico' => '🎤'],
    'game1'    => ['label' => '1 kelime oyunu oyna',       'kind' => 'game',   'count' => 1,  'ico' => '🎮'],
    'game3'    => ['label' => '3 kelime oyunu oyna',       'kind' => 'game',   'count' => 3,  'ico' => '🎮'],
    // 'from': görev bu tarihten itibaren havuza girer (aynı gün içinde seçilen görevler değişmesin)
    'world1'   => ['label' => 'DialoWorld’de 1 görev bitir', 'kind' => 'world',  'count' => 1,  'ico' => '🏝️', 'from' => '2026-12-25'],
];
const QUEST_REWARD = 20;
const QUEST_BONUS_ALL = 30; // üçü de bitince

/** Rozetler: koşul fonksiyonu kullanıcı istatistiklerini alır */
const BADGES = [
    'first_card'  => ['ico' => '🌱', 'name' => 'İlk adım',        'desc' => 'İlk kartını tekrar ettin'],
    'words_10'    => ['ico' => '📗', 'name' => 'Kelime çırağı',   'desc' => '10 kelime öğrendin'],
    'words_50'    => ['ico' => '📘', 'name' => 'Kelime avcısı',   'desc' => '50 kelime öğrendin'],
    'words_100'   => ['ico' => '📕', 'name' => 'Kelime ustası',   'desc' => '100 kelime öğrendin'],
    'streak_3'    => ['ico' => '🔥', 'name' => 'Isınıyor',        'desc' => '3 günlük seri'],
    'streak_7'    => ['ico' => '🔥', 'name' => 'Bir hafta!',      'desc' => '7 günlük seri'],
    'streak_30'   => ['ico' => '🌋', 'name' => 'Durdurulamaz',    'desc' => '30 günlük seri'],
    'first_friend'=> ['ico' => '🤝', 'name' => 'İlk arkadaş',     'desc' => 'İlk arkadaşını edindin'],
    'chatter_50'  => ['ico' => '💬', 'name' => 'Sohbet sever',    'desc' => 'Partnerlerine 50 mesaj yazdın'],
    'hunter_10'   => ['ico' => '🎯', 'name' => 'Keskin nişancı',  'desc' => '10 kelime avladın'],
    'ai_20'       => ['ico' => '🤖', 'name' => 'Robot dostu',     'desc' => 'AI ile 20 mesajlaştın'],
    'speaker_10'  => ['ico' => '🎤', 'name' => 'Bülbül',          'desc' => '10 kelimeyi doğru telaffuz ettin'],
    'gamer_10'    => ['ico' => '🎮', 'name' => 'Oyuncu',          'desc' => '10 kelime oyunu oynadın'],
    'duel_win'    => ['ico' => '⚔️', 'name' => 'Düellocu',        'desc' => 'İlk düellonu kazandın'],
    'quests_7'    => ['ico' => '✅', 'name' => 'Görev adamı',     'desc' => '7 günlük görev tamamladın'],
    'level_5'     => ['ico' => '⭐', 'name' => 'Yükselen yıldız', 'desc' => '5. seviyeye ulaştın'],
    'mission_1'   => ['ico' => '🎭', 'name' => 'Rol yıldızı',     'desc' => 'İlk AI görevini tamamladın'],
];

/* ------------------------------------------------------------------ */
/* XP ve seviye                                                        */
/* ------------------------------------------------------------------ */

/** Seviye n'den n+1'e geçmek için gereken XP: 100, 150, 200, ... */
function xpForLevel(int $level): int
{
    return 100 + ($level - 1) * 50;
}

/** @return array{level:int, into:int, need:int, total:int} */
function xpLevelInfo(int $total): array
{
    $level = 1;
    $rest = $total;
    while ($rest >= xpForLevel($level)) {
        $rest -= xpForLevel($level);
        $level++;
    }
    return ['level' => $level, 'into' => $rest, 'need' => xpForLevel($level), 'total' => $total];
}

function xpTotal(PDO $pdo, int $userId): int
{
    $stmt = $pdo->prepare("SELECT COALESCE(SUM(points), 0) FROM xp_events WHERE user_id = ?");
    $stmt->execute([$userId]);
    return (int) $stmt->fetchColumn();
}

/** Bugün belirli türden kazanılan XP / olay sayısı */
function xpToday(PDO $pdo, int $userId, string $kind, bool $countEvents = false): int
{
    $stmt = $pdo->prepare(
        "SELECT " . ($countEvents ? "COUNT(*)" : "COALESCE(SUM(points), 0)") . "
         FROM xp_events WHERE user_id = ? AND kind = ? AND created_at >= CURDATE()"
    );
    $stmt->execute([$userId, $kind]);
    return (int) $stmt->fetchColumn();
}

/**
 * XP ekler; görev, seviye ve rozet ödüllerini kontrol eder.
 * @return array<int, array{type:string, text:string}> kazanılan ödüller (bildirim için)
 */
function awardXp(PDO $pdo, int $userId, string $kind, int $points, ?string $ref = null): array
{
    if (!isset(XP_RULES[$kind]) || $points <= 0) return [];

    // Günlük sınır: sınırı aşan kısım kırpılır (olay yine sayılır, görevler için)
    $cap = XP_RULES[$kind]['cap'];
    if ($cap !== null) {
        $points = max(0, min($points, $cap - xpToday($pdo, $userId, $kind)));
    }

    $before = xpLevelInfo(xpTotal($pdo, $userId))['level'];
    $stmt = $pdo->prepare("INSERT IGNORE INTO xp_events (user_id, kind, points, ref) VALUES (?, ?, ?, ?)");
    $stmt->execute([$userId, $kind, $points, $ref]);
    if ($stmt->rowCount() === 0) return []; // aynı ref ile zaten verilmiş

    $rewards = [];
    if ($kind !== 'quest') {
        $rewards = array_merge($rewards, checkQuests($pdo, $userId));
    }
    $after = xpLevelInfo(xpTotal($pdo, $userId))['level'];
    if ($after > $before) {
        $rewards[] = ['type' => 'level', 'text' => "⭐ Seviye atladın! Artık $after. seviyedesin"];
    }
    return array_merge($rewards, checkBadges($pdo, $userId));
}

/* ------------------------------------------------------------------ */
/* Günlük görevler                                                     */
/* ------------------------------------------------------------------ */

/** Bugünün 3 görevi: kullanıcı + tarih tohumuyla her gün farklı ama sabit */
function todaysQuestKeys(int $userId): array
{
    $today = date('Y-m-d');
    $keys = array_keys(array_filter(QUESTS, fn($q) => ($q['from'] ?? '') <= $today));
    $seed = crc32($userId . '|' . date('Y-m-d'));
    usort($keys, fn($a, $b) => crc32($seed . $a) <=> crc32($seed . $b));
    // Aynı türden iki görev düşmesin
    $picked = [];
    $kinds = [];
    foreach ($keys as $k) {
        if (in_array(QUESTS[$k]['kind'], $kinds, true)) continue;
        $picked[] = $k;
        $kinds[] = QUESTS[$k]['kind'];
        if (count($picked) === 3) break;
    }
    return $picked;
}

/** @return array<int, array{key:string, label:string, ico:string, count:int, progress:int, done:bool}> */
function todaysQuests(PDO $pdo, int $userId): array
{
    $out = [];
    foreach (todaysQuestKeys($userId) as $k) {
        $q = QUESTS[$k];
        $progress = min($q['count'], xpToday($pdo, $userId, $q['kind'], true));
        $out[] = $q + ['key' => $k, 'progress' => $progress, 'done' => $progress >= $q['count']];
    }
    return $out;
}

function checkQuests(PDO $pdo, int $userId): array
{
    $rewards = [];
    $quests = todaysQuests($pdo, $userId);
    $date = date('Y-m-d');
    foreach ($quests as $q) {
        if (!$q['done']) continue;
        $stmt = $pdo->prepare("INSERT IGNORE INTO xp_events (user_id, kind, points, ref) VALUES (?, 'quest', ?, ?)");
        $stmt->execute([$userId, QUEST_REWARD, "$date:{$q['key']}"]);
        if ($stmt->rowCount()) {
            $rewards[] = ['type' => 'quest', 'text' => "✅ Görev tamam: {$q['label']} (+" . QUEST_REWARD . " XP)"];
        }
    }
    if (count(array_filter($quests, fn($q) => $q['done'])) === count($quests)) {
        $stmt = $pdo->prepare("INSERT IGNORE INTO xp_events (user_id, kind, points, ref) VALUES (?, 'quest', ?, ?)");
        $stmt->execute([$userId, QUEST_BONUS_ALL, "$date:all"]);
        if ($stmt->rowCount()) {
            $rewards[] = ['type' => 'quest_all', 'text' => "🏆 Bugünün tüm görevleri bitti! (+" . QUEST_BONUS_ALL . " XP)"];
        }
    }
    return $rewards;
}

/* ------------------------------------------------------------------ */
/* Rozetler                                                            */
/* ------------------------------------------------------------------ */

function userStats(PDO $pdo, int $userId): array
{
    $one = function (string $sql, array $params = null) use ($pdo, $userId) {
        $s = $pdo->prepare($sql);
        $s->execute($params ?? [$userId]);
        return (int) $s->fetchColumn();
    };
    $count = fn(string $kind) => $one("SELECT COUNT(*) FROM xp_events WHERE user_id = ? AND kind = ?", [$userId, $kind]);
    return [
        'reviews'  => $count('review'),
        'learned'  => $one("SELECT COUNT(*) FROM user_progress WHERE user_id = ? AND repetitions > 0"),
        'longest'  => $one("SELECT GREATEST(longest_streak, streak_count) FROM users WHERE id = ?"),
        'friends'  => $one("SELECT COUNT(*) FROM friendships WHERE status = 'accepted' AND ? IN (user_id_1, user_id_2)"),
        'messages' => $one("SELECT COUNT(*) FROM messages WHERE sender_id = ?"),
        'hunted'   => $count('hunt'),
        'ai'       => $count('ai'),
        'spoken'   => $count('speak'),
        'games'    => $count('game'),
        'duelWins' => $one("SELECT COUNT(*) FROM duels WHERE status = 'done' AND (
                              (challenger_id = ? AND (challenger_score > opponent_score OR (challenger_score = opponent_score AND challenger_ms < opponent_ms)))
                           OR (opponent_id = ?   AND (opponent_score > challenger_score OR (opponent_score = challenger_score AND opponent_ms < challenger_ms))))",
                           [$userId, $userId]),
        'quests'   => $one("SELECT COUNT(*) FROM xp_events WHERE user_id = ? AND kind = 'quest' AND ref NOT LIKE '%:all'"),
        'level'    => xpLevelInfo(xpTotal($pdo, $userId))['level'],
        'missions' => $one("SELECT COUNT(*) FROM ai_chats WHERE user_id = ? AND mission_done_at IS NOT NULL"),
    ];
}

function badgeEarned(string $badge, array $s): bool
{
    return match ($badge) {
        'first_card'   => $s['reviews'] >= 1,
        'words_10'     => $s['learned'] >= 10,
        'words_50'     => $s['learned'] >= 50,
        'words_100'    => $s['learned'] >= 100,
        'streak_3'     => $s['longest'] >= 3,
        'streak_7'     => $s['longest'] >= 7,
        'streak_30'    => $s['longest'] >= 30,
        'first_friend' => $s['friends'] >= 1,
        'chatter_50'   => $s['messages'] >= 50,
        'hunter_10'    => $s['hunted'] >= 10,
        'ai_20'        => $s['ai'] >= 20,
        'speaker_10'   => $s['spoken'] >= 10,
        'gamer_10'     => $s['games'] >= 10,
        'duel_win'     => $s['duelWins'] >= 1,
        'quests_7'     => $s['quests'] >= 7,
        'level_5'      => $s['level'] >= 5,
        'mission_1'    => $s['missions'] >= 1,
        default        => false,
    };
}

/** Yeni kazanılan rozetleri kaydeder ve döner */
function checkBadges(PDO $pdo, int $userId): array
{
    $stmt = $pdo->prepare("SELECT badge FROM user_badges WHERE user_id = ?");
    $stmt->execute([$userId]);
    $have = array_flip($stmt->fetchAll(PDO::FETCH_COLUMN));
    if (count($have) === count(BADGES)) return [];

    $stats = userStats($pdo, $userId);
    $rewards = [];
    $ins = $pdo->prepare("INSERT IGNORE INTO user_badges (user_id, badge) VALUES (?, ?)");
    foreach (BADGES as $key => $b) {
        if (isset($have[$key]) || !badgeEarned($key, $stats)) continue;
        $ins->execute([$userId, $key]);
        if ($ins->rowCount()) {
            $rewards[] = ['type' => 'badge', 'text' => "{$b['ico']} Yeni rozet: {$b['name']}"];
        }
    }
    return $rewards;
}

/** @return array<string, string> rozet anahtarı => kazanılma tarihi */
function userBadges(PDO $pdo, int $userId): array
{
    $stmt = $pdo->prepare("SELECT badge, earned_at FROM user_badges WHERE user_id = ?");
    $stmt->execute([$userId]);
    return $stmt->fetchAll(PDO::FETCH_KEY_PAIR);
}

/* ------------------------------------------------------------------ */
/* Haftalık lig (arkadaşlar + ben, pazartesiden beri XP)               */
/* ------------------------------------------------------------------ */

function weeklyLeague(PDO $pdo, int $userId): array
{
    $monday = date('Y-m-d', strtotime('monday this week'));
    $stmt = $pdo->prepare(
        "SELECT u.id, u.username, COALESCE(SUM(x.points), 0) AS xp
         FROM users u
         LEFT JOIN xp_events x ON x.user_id = u.id AND x.created_at >= ?
         WHERE u.is_active = 1 AND (u.id = ? OR u.id IN (
             SELECT IF(user_id_1 = ?, user_id_2, user_id_1) FROM friendships
             WHERE status = 'accepted' AND ? IN (user_id_1, user_id_2)))
         GROUP BY u.id, u.username
         ORDER BY xp DESC, u.username"
    );
    $stmt->execute([$monday, $userId, $userId, $userId]);
    return $stmt->fetchAll(PDO::FETCH_ASSOC);
}

/** Yönlendirmeli sayfalar için: ödülleri bir sonraki sayfada gösterilmek üzere sakla */
function flashRewards(array $rewards): void
{
    if ($rewards) {
        $_SESSION['rewards'] = array_merge($_SESSION['rewards'] ?? [], $rewards);
    }
}
