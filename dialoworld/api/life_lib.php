<?php
/**
 * DialoLife · Kiki ile paket sipariş — sunucu tarafı.
 *
 * Sipariş kuralları js/rules.js içindeki orderParse/orderReplay ile aynıdır; tests/order_cases.json iki tarafta da denenir.
 * İstemci yalnızca öğrencinin yazdığı cümleleri gönderir. Siparişin tamamlanıp tamamlanmadığına, ödüle ve tarihe sunucu karar verir.
 *
 * Kelime defteri ve XP için DialoPal'ın kendi tabloları kullanılır (vocabulary, sentences, user_progress, xp_events).
 * İkinci bir kelime veya XP kayıt sistemi oluşturulmaz.
 */
declare(strict_types=1);

const DW_ORDER_ITEMS = [['cheese sandwich', 'Peynirli sandviç'], ['tuna sandwich', 'Ton balıklı sandviç'], ['muffin', 'Muffin'], ['croissant', 'Kruvasan']];
const DW_ORDER_DRINKS = [['orange juice', 'Portakal suyu'], ['water', 'Su'], ['tea', 'Çay'], ['coffee', 'Kahve']];
const DW_ORDER_WORDS = [
    'togo'   => ['to go', 'take away', 'takeaway', 'take out', 'takeout'],
    'here'   => ['for here', 'eat here', 'eat in', 'have it here', 'stay here', 'in here'],
    'none'   => ['no thanks', 'no thank you', 'nothing', 'no drink', 'nothing to drink', 'thats all', 'that is all', 'nothing else', 'im fine', 'i am fine', 'im good', 'i am good'],
    'repeat' => ['repeat', 'pardon', 'say that again', 'come again', 'one more time', 'sorry what', 'what did you say'],
    'unsure' => ['dont know', 'do not know', 'not sure', 'recommend', 'what do you have', 'whats good', 'what is good', 'the menu', 'any ideas'],
];
/** Deftere kaydedilebilecek ifadeler (sunucu listesi; istemci yeni anlam yazamaz). */
const DW_LIFE_PHRASES = [
    'to go' => ['translation' => 'paket (götürmek üzere)', 'example' => 'Could I get this to go?', 'example_tr' => 'Bunu paket alabilir miyim?'],
];
const DW_TOGO_XP = 20;

function dw_order_norm(string $t): string
{
    $t = mb_strtolower($t, 'UTF-8');
    $t = str_replace(['’', '‘', '`', "'"], '', $t);
    $t = preg_replace('/[^a-z0-9]+/', ' ', $t);
    return ' ' . trim($t) . ' ';
}
function dw_order_has(string $t, string $w): bool
{
    return strpos($t, ' ' . $w . ' ') !== false;
}
function dw_order_neg(string $t, string $w): bool
{
    foreach (['no', 'without', 'not', 'dont want', 'do not want', 'no more'] as $p) {
        if (dw_order_has($t, $p . ' ' . $w)) {
            return true;
        }
    }
    return false;
}
function dw_order_find(string $t, array $list): ?string
{
    foreach ($list as [$w]) {
        if (dw_order_has($t, $w) && !dw_order_neg($t, $w)) {
            return $w;
        }
    }
    return null;
}
function dw_order_any(string $t, string $group): bool
{
    foreach (DW_ORDER_WORDS[$group] as $w) {
        if (dw_order_has($t, $w)) {
            return true;
        }
    }
    return false;
}
function dw_order_ask(array $s): string
{
    return empty($s['item']) ? 'item' : (empty($s['drink']) ? 'drink' : (empty($s['service']) ? 'service' : 'done'));
}
/** @return array{kind:string, slots:array} */
function dw_order_parse(string $text, array $prev): array
{
    $t = dw_order_norm($text);
    $slots = $prev;
    $ask = dw_order_ask($prev);
    $found = 0;
    $item = dw_order_find($t, DW_ORDER_ITEMS);
    if ($item) { $slots['item'] = $item; $found++; }
    $drink = dw_order_find($t, DW_ORDER_DRINKS);
    if ($drink) { $slots['drink'] = $drink; $found++; }
    $togo = false;
    foreach (DW_ORDER_WORDS['togo'] as $w) {
        if (dw_order_has($t, $w) && !dw_order_neg($t, $w)) { $togo = true; break; }
    }
    $here = dw_order_any($t, 'here') || ($ask === 'service' && !$togo && dw_order_has($t, 'here'));
    if ($togo) { $slots['service'] = 'togo'; $found++; }
    elseif ($here) { $slots['service'] = 'here'; $found++; }
    $startsNo = strncmp($t, ' no ', 4) === 0;
    if (!$drink && ($ask === 'drink' || ($found && empty($slots['drink']))) && (dw_order_any($t, 'none') || $t === ' no ' || ($ask === 'drink' && $startsNo))) {
        $slots['drink'] = 'none';
        $found++;
    }
    $noneSaid = dw_order_any($t, 'none') || $t === ' no ' || $startsNo;
    if (!$found && $ask === 'item' && !empty($slots['drink']) && $slots['drink'] !== 'none' && $noneSaid) {
        $slots['item'] = 'none';
        $found++;
    }
    if ($found) return ['kind' => 'info', 'slots' => $slots];
    if (dw_order_any($t, 'repeat')) return ['kind' => 'repeat', 'slots' => $slots];
    if ($ask === 'item' && dw_order_has($t, 'sandwich')) return ['kind' => 'clarify', 'slots' => $slots];
    if ($ask === 'item' && dw_order_any($t, 'unsure')) return ['kind' => 'unsure', 'slots' => $slots];
    return ['kind' => 'unknown', 'slots' => $slots];
}
/** @return array{slots:array, kinds:array, ask:string, complete:bool} */
function dw_order_replay(array $turns): array
{
    $slots = [];
    $kinds = [];
    foreach (array_slice($turns, 0, 12) as $t) {
        $r = dw_order_parse((string) $t, $slots);
        $slots = $r['slots'];
        $kinds[] = $r['kind'];
    }
    $ask = dw_order_ask($slots);
    return ['slots' => $slots, 'kinds' => $kinds, 'ask' => $ask, 'complete' => $ask === 'done' && ($slots['service'] ?? '') === 'togo'];
}

/* ------------------------------------------------------------------ */
/* DialoPal ana veritabanı                                              */
/* ------------------------------------------------------------------ */

/** Ana sitenin PDO bağlantısı ve oyunlaştırma kitaplığı. Bağımsız pakette bulunmazsa null. */
function dw_main_db(): ?PDO
{
    static $pdo = null;
    if ($pdo) return $pdo;
    $root = dirname(__DIR__, 2);
    if (!is_file($root . '/db_connect.php') || !is_file($root . '/gamification_lib.php')) {
        return null;
    }
    require $root . '/db_connect.php'; // $pdo tanımlar
    require_once $root . '/gamification_lib.php';
    return $pdo;
}

function dw_user_level(PDO $pdo, int $uid): string
{
    $q = $pdo->prepare('SELECT level FROM users WHERE id = ?');
    $q->execute([$uid]);
    $l = (string) ($q->fetchColumn() ?: '');
    return in_array($l, DW_LEVELS, true) ? $l : '';
}

/** İfade kullanıcının defterinde (tekrar listesinde) mi? */
function dw_phrase_saved(PDO $pdo, int $uid, string $phrase): bool
{
    $q = $pdo->prepare(
        "SELECT 1 FROM user_progress p JOIN vocabulary v ON v.id = p.word_id
         WHERE p.user_id = ? AND v.word = ? AND v.language_code = 'en' AND (v.user_id IS NULL OR v.user_id = ?) LIMIT 1"
    );
    $q->execute([$uid, $phrase, $uid]);
    return (bool) $q->fetchColumn();
}

/** Hesaba gerçekten yazılan puan: DialoPal'ın günlük DialoWorld sınırı (60) dolduysa olay 0 puanla kaydedilir. */
function dw_xp_points(PDO $pdo, int $uid, string $ref): int
{
    $q = $pdo->prepare("SELECT points FROM xp_events WHERE user_id = ? AND kind = 'world' AND ref = ?");
    $q->execute([$uid, $ref]);
    return (int) $q->fetchColumn();
}

function dw_togo_ref(): string
{
    return 'kiki.togo:' . date('Y-m-d');
}

function dw_togo_done_today(PDO $pdo, int $uid): bool
{
    $q = $pdo->prepare("SELECT 1 FROM xp_events WHERE user_id = ? AND kind = 'world' AND ref = ?");
    $q->execute([$uid, dw_togo_ref()]);
    return (bool) $q->fetchColumn();
}

/** Ana sayfa ve DialoWorld için ortak durum. */
function dw_life_status(PDO $pdo, int $uid): array
{
    return [
        'level'     => dw_user_level($pdo, $uid),
        'saved'     => ['to go' => dw_phrase_saved($pdo, $uid, 'to go')],
        'togoToday' => dw_togo_done_today($pdo, $uid),
    ];
}

/**
 * Siparişi sunucuda yeniden değerlendirir; tamamsa günde bir kez XP verir.
 * Aynı gün tekrar gönderim ilk sonucu döndürür, XP yinelenmez.
 */
function dw_life_order(PDO $pdo, int $uid, $turns): array
{
    if (!is_array($turns) || !$turns || count($turns) > 12) {
        return [400, ['message' => 'Sipariş turları geçersiz.']];
    }
    foreach ($turns as $t) {
        if (!is_string($t) || mb_strlen($t) > 200) {
            return [400, ['message' => 'Sipariş turları geçersiz.']];
        }
    }
    $r = dw_order_replay($turns);
    if (!$r['complete']) {
        return [422, ['message' => 'Sipariş henüz paket olarak tamamlanmadı.', 'ask' => $r['ask']]];
    }
    dw_draft_close($pdo, $uid, 'kiki.togo');
    $before = dw_togo_done_today($pdo, $uid);
    $rewards = $before ? [] : awardXp($pdo, $uid, 'world', DW_TOGO_XP, dw_togo_ref());
    return [200, [
        'complete' => true,
        'slots'    => $r['slots'],
        'xp'       => $before ? 0 : dw_xp_points($pdo, $uid, dw_togo_ref()),
        'capped'   => !$before && dw_xp_points($pdo, $uid, dw_togo_ref()) < DW_TOGO_XP,
        'already'  => $before,
        'rewards'  => array_values(array_map(fn($x) => (string) $x['text'], $rewards)),
    ]];
}

/** İfadeyi DialoPal kelime defterine ve tekrar listesine ekler (kelime avıyla aynı tablolar). */
function dw_life_save(PDO $pdo, int $uid, $phrase): array
{
    if (!is_string($phrase) || !isset(DW_LIFE_PHRASES[$phrase])) {
        return [400, ['message' => 'Bu ifade deftere eklenemez.']];
    }
    $p = DW_LIFE_PHRASES[$phrase];
    $level = dw_user_level($pdo, $uid) ?: 'A1';
    $pdo->beginTransaction();
    try {
        $q = $pdo->prepare(
            "SELECT id FROM vocabulary WHERE word = ? AND language_code = 'en' AND translation_language_code = 'tr'
               AND (user_id IS NULL OR user_id = ?) ORDER BY user_id IS NULL ASC LIMIT 1"
        );
        $q->execute([$phrase, $uid]);
        $wordId = (int) ($q->fetchColumn() ?: 0);
        if (!$wordId) {
            $pdo->prepare(
                "INSERT INTO vocabulary (word, language_code, translation, translation_language_code, level, category, source, user_id)
                 VALUES (?, 'en', ?, 'tr', ?, 'DialoWorld', 'world', ?)"
            )->execute([$phrase, $p['translation'], $level, $uid]);
            $wordId = (int) $pdo->lastInsertId();
        }
        // Bağlam cümlesi: aynı cümle varsa tekrar eklenmez (aynı anlamın bağlamı karta eklenir)
        $q = $pdo->prepare('SELECT 1 FROM sentences WHERE word_id = ? AND sentence = ? AND (user_id IS NULL OR user_id = ?)');
        $q->execute([$wordId, $p['example'], $uid]);
        if (!$q->fetchColumn()) {
            $pdo->prepare('INSERT INTO sentences (word_id, sentence, translation, level, user_id) VALUES (?, ?, ?, ?, ?)')
                ->execute([$wordId, $p['example'], $p['example_tr'], $level, $uid]);
        }
        $ins = $pdo->prepare(
            "INSERT IGNORE INTO user_progress (user_id, word_id, repetitions, ease_factor, interval_days, next_review_date)
             VALUES (?, ?, 0, 2.50, 0, CURDATE())"
        );
        $ins->execute([$uid, $wordId]);
        $added = $ins->rowCount() > 0;
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }
    $rewards = $added ? awardXp($pdo, $uid, 'hunt', 2, 'world:' . $phrase) : [];
    return [200, [
        'saved'   => true,
        'already' => !$added,
        'rewards' => array_values(array_map(fn($x) => (string) $x['text'], $rewards)),
    ]];
}

/* ------------------------------------------------------------------ */
/* Görev taslakları (Aşama 2): cihazlar arası devam, eski kayıt yeniyi ezmez */
/* ------------------------------------------------------------------ */

const DW_STORIES = ['kiki.togo', 'london', 'hotel.key', 'metro.museum'];

function dw_draft_get(PDO $pdo, int $uid, string $story): array
{
    $q = $pdo->prepare('SELECT scene, data, rev, version, status, updated_at FROM world_progress WHERE user_id = ? AND story = ?');
    $q->execute([$uid, $story]);
    $r = $q->fetch(PDO::FETCH_ASSOC);
    if (!$r) return ['rev' => 0, 'data' => null, 'status' => 'none', 'scene' => ''];
    return ['rev' => (int) $r['rev'], 'data' => json_decode($r['data'], true), 'status' => $r['status'], 'scene' => $r['scene'], 'version' => (int) $r['version'], 'updated' => $r['updated_at']];
}

/** Taslak verisini doğrular: yalnızca dize turları ve küçük sayaçlar/kararlar. */
function dw_draft_clean($data): ?array
{
    if (!is_array($data)) return null;
    $json = json_encode($data, JSON_UNESCAPED_UNICODE);
    if ($json === false || strlen($json) > 8000) return null;
    if (isset($data['turns'])) {
        if (!is_array($data['turns']) || count($data['turns']) > 12) return null;
        foreach ($data['turns'] as $t) if (!is_string($t) || mb_strlen($t) > 200) return null;
    }
    return $data;
}

/**
 * Taslağı yazar. İstemci son bildiği rev'i gönderir; sunucudaki rev farklıysa (başka cihaz ilerlemiş) yazmaz
 * ve güncel hâli döndürür (conflict). Böylece eski sekme yeni ilerlemeyi ezemez.
 */
function dw_draft_put(PDO $pdo, int $uid, $story, $rev, $data, $scene = ''): array
{
    if (!is_string($story) || !in_array($story, DW_STORIES, true) || !is_int($rev) || $rev < 0) {
        return [400, ['message' => 'Geçersiz taslak.']];
    }
    $clean = dw_draft_clean($data);
    if ($clean === null || !is_string($scene) || strlen($scene) > 40) return [400, ['message' => 'Geçersiz taslak.']];
    $pdo->beginTransaction();
    try {
        $q = $pdo->prepare('SELECT rev FROM world_progress WHERE user_id = ? AND story = ? FOR UPDATE');
        $q->execute([$uid, $story]);
        $cur = $q->fetchColumn();
        $cur = $cur === false ? 0 : (int) $cur;
        if ($cur !== $rev) {
            $pdo->commit();
            return [200, ['conflict' => true] + dw_draft_get($pdo, $uid, $story)];
        }
        $pdo->prepare(
            "INSERT INTO world_progress (user_id, story, scene, data, rev, status) VALUES (?, ?, ?, ?, 1, 'open')
             ON DUPLICATE KEY UPDATE scene = VALUES(scene), data = VALUES(data), rev = rev + 1, status = 'open'"
        )->execute([$uid, $story, $scene, json_encode($clean, JSON_UNESCAPED_UNICODE)]);
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }
    return [200, ['conflict' => false, 'rev' => $cur + 1]];
}

function dw_draft_close(PDO $pdo, int $uid, string $story): void
{
    $pdo->prepare("UPDATE world_progress SET status = 'done', rev = rev + 1 WHERE user_id = ? AND story = ?")->execute([$uid, $story]);
}

/** DialoWorld'ün sunucuya eşitlenmiş etkinlikleri (bugün). Ana sayfadaki günlük rota için yalnızca okunur. */
function dw_world_today(int $uid, string $day): array
{
    try {
        $db = dw_db();
        $q = $db->prepare('SELECT p.progress FROM members m JOIN people p ON p.code = m.code WHERE m.subject = ?');
        $q->execute([hash('sha256', 'dialopal:' . $uid)]);
        $h = json_decode((string) $q->fetchColumn(), true);
        return is_array($h) && isset($h[$day]) && is_array($h[$day]) ? $h[$day] : [];
    } catch (Throwable $e) {
        error_log('DialoWorld etkinlik okunamadı: ' . $e->getMessage());
        return [];
    }
}
