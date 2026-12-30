<?php
// Aşama 5 · Otel ve Metro görevleri, pasaport kartları, mekân ilgisi, karakter yakınlığı ve davetli eşli görev.
// Cevaplar sunucuda değerlendirilir (dw_london_check ile aynı kurallar). Eşli görev yalnızca kabul edilmiş, engellenmemiş arkadaşlar arasındadır.
declare(strict_types=1);

const DW_AFFINITY = [[0, 'Tanışma'], [3, 'Arkadaş'], [8, 'Yakın arkadaş'], [15, 'Macera ortağı'], [25, 'En iyi arkadaş']];
const DW_AFFINITY_PUBLISHED = 2; // içeriği hazır olan basamak sayısı (Tanışma, Arkadaş); diğerleri yayımlanmadı
const DW_CHAR_TASKS = [
    0 => ['london:s4.what', 'london:s4.gate', 'london:next.platform', 'metro.museum:m1.ask', 'metro.museum:m2.route', 'metro.museum:m3.line', 'metro.museum:m4.platform'],
    1 => ['london:s2.boarding', 'london:s2.gate', 'words:*'],
    2 => ['london:s1.pack', 'london:s6.res', 'london:s6.nights'],
    3 => ['london:s3.order', 'kiki.togo:order'],
    4 => ['london:s5.pass', 'london:s5.colour', 'london:s5h.ask', 'london:s5h.route', 'london:s5l.lost', 'london:s5l.code', 'hotel.key:h1.ask', 'hotel.key:h2.room', 'hotel.key:h3.close', 'pair:task'],
];

function dw_places(): array
{
    static $d = null;
    if ($d === null) {
        $p = explode('/*PLACES-JSON*/', (string) file_get_contents(__DIR__ . '/../js/places.js'));
        $d = count($p) === 3 ? json_decode($p[1], true) : null;
        if (!is_array($d)) throw new RuntimeException('Mekân içeriği okunamadı.');
    }
    return $d;
}

function dw_place_row(PDO $pdo, int $uid, string $story, bool $lock = false): array
{
    $q = $pdo->prepare('SELECT data, rev, status FROM world_progress WHERE user_id = ? AND story = ?' . ($lock ? ' FOR UPDATE' : ''));
    $q->execute([$uid, $story]);
    $r = $q->fetch(PDO::FETCH_ASSOC);
    $d = $r ? json_decode((string) $r['data'], true) : null;
    if (!is_array($d) || !isset($d['answers'])) $d = ['answers' => [], 'trips' => 0, 'solved' => []];
    return [$d, $r ? $r['status'] : 'none'];
}

function dw_place_save(PDO $pdo, int $uid, string $story, array $d, string $status, string $scene): void
{
    $pdo->prepare("INSERT INTO world_progress (user_id, story, scene, data, rev, status) VALUES (?, ?, ?, ?, 1, ?)
                   ON DUPLICATE KEY UPDATE scene = VALUES(scene), data = VALUES(data), rev = rev + 1, status = VALUES(status)")
        ->execute([$uid, $story, $scene, json_encode($d, JSON_UNESCAPED_UNICODE), $status]);
}

function dw_place_current(array $p, array $d): ?string
{
    foreach ($p['steps'] as $st) if (empty($d['answers'][$st['id']]['ok'])) return $st['id'];
    return null;
}

function dw_place_public(array $p, array $d, string $status): array
{
    return ['status' => $status, 'current' => dw_place_current($p, $d), 'answers' => (object) $d['answers'], 'doneOn' => $d['doneOn'] ?? null, 'trips' => (int) ($d['trips'] ?? 0)];
}

function dw_place(PDO $pdo, int $uid, string $action, array $body): array
{
    $key = $body['place'] ?? '';
    $all = dw_places();
    if (!in_array($key, ['hotel', 'metro'], true)) return [400, ['message' => 'Bilinmeyen mekân.']];
    $p = $all[$key];
    $story = $p['story'];
    $pdo->beginTransaction();
    try {
        [$d, $status] = dw_place_row($pdo, $uid, $story, true);
        $cur = dw_place_current($p, $d);
        $out = null;
        if ($action === 'place_get') {
            $out = [200, dw_place_public($p, $d, $status)];
        } elseif ($action === 'place_start') {
            if ($status !== 'open') {
                $solved = array_values(array_unique(array_merge($d['solved'] ?? [], array_keys(array_filter($d['answers'], fn($a) => !empty($a['ok']))))));
                $d = ['answers' => [], 'trips' => (int) ($d['trips'] ?? 0), 'solved' => $solved, 'lastDone' => $d['doneOn'] ?? ($d['lastDone'] ?? null)];
                dw_place_save($pdo, $uid, $story, $d, 'open', (string) $p['steps'][0]['id']);
                $status = 'open';
            }
            $out = [200, dw_place_public($p, $d, $status)];
        } elseif ($action === 'place_step' || $action === 'place_hint') {
            $id = $body['step'] ?? '';
            if ($status !== 'open') $out = [422, ['message' => 'Önce görevi başlat.']];
            elseif ($id !== $cur) $out = [400, ['message' => 'Bu adım şu an açık değil.']];
            else {
                $st = array_values(array_filter($p['steps'], fn($s) => $s['id'] === $id))[0];
                $a = $d['answers'][$id] ?? ['ok' => false, 'tries' => 0, 'hint' => 0];
                if ($action === 'place_hint') {
                    $a['hint'] = (int) $a['hint'] + 1;
                    $d['answers'][$id] = $a;
                    dw_place_save($pdo, $uid, $story, $d, 'open', $id);
                    $out = [200, dw_place_public($p, $d, 'open')];
                } else {
                    $r = dw_london_check($st, $body['answer'] ?? null);
                    if ($r['why'] === 'invalid') $out = [400, ['message' => 'Yanıt biçimi geçersiz.']];
                    else {
                        $a['tries'] = (int) $a['tries'] + 1;
                        $a['ok'] = $r['ok'];
                        if (!$r['ok']) $a['last'] = $r['why'];
                        $d['answers'][$id] = $a;
                        // Oda numarası ilk cümlede söylendiyse resepsiyon yeniden sormaz.
                        if ($r['ok']) foreach ($p['steps'] as $nx) {
                            if (($nx['skipIf']['step'] ?? '') === $id && empty($d['answers'][$nx['id']]['ok'])) {
                                $n = dw_norm((string) $body['answer']);
                                foreach ($nx['skipIf']['any'] as $w) if (dw_has_phrase($n, $w)) { $d['answers'][$nx['id']] = ['ok' => true, 'tries' => 0, 'hint' => 0, 'auto' => true]; break; }
                            }
                        }
                        dw_place_save($pdo, $uid, $story, $d, 'open', (string) (dw_place_current($p, $d) ?? 'done'));
                        if ($a['tries'] === 1) dw_attempt($pdo, $uid, $story, $id, $st['skill'], $st['topic'] ?? null, $r['ok'] && !$a['hint'], (bool) $a['hint']);
                        if (!$r['ok']) dw_mark_hard($pdo, $uid, $r['why']);
                        $out = [200, ['ok' => $r['ok'], 'why' => $r['why']] + dw_place_public($p, $d, 'open')];
                    }
                }
            }
        } elseif ($action === 'place_finish') {
            if ($status === 'done') $out = [200, ['already' => true, 'xp' => 0, 'rewards' => []] + dw_place_public($p, $d, 'done')];
            elseif ($status !== 'open' || $cur !== null) $out = [422, ['message' => 'Görevin tüm adımları henüz tamamlanmadı.']];
            else {
                $d['doneOn'] = date('Y-m-d');
                $d['trips'] = (int) ($d['trips'] ?? 0) + 1;
                $d['solved'] = array_values(array_unique(array_merge($d['solved'] ?? [], array_keys($d['answers']))));
                dw_place_save($pdo, $uid, $story, $d, 'done', 'done');
                $pdo->commit();
                // Kart pasaporta bir kez eklenir; tekrar oynamak yeni deneme kaydeder, kartı ve XP'yi çoğaltmaz.
                $rewards = $d['trips'] === 1 ? awardXp($pdo, $uid, 'world', (int) $p['xp'], 'place:' . $story) : [];
                $got = $d['trips'] === 1 ? dw_xp_points($pdo, $uid, 'place:' . $story) : 0;
                return [200, ['already' => false, 'xp' => $got, 'capped' => $d['trips'] === 1 && $got < (int) $p['xp'], 'rewards' => array_values(array_map(fn($x) => (string) $x['text'], $rewards))] + dw_place_public($p, $d, 'done')];
            }
        }
        $pdo->commit();
        return $out ?? [400, ['message' => 'Bilinmeyen işlem.']];
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
}

/** Pasaport: tamamlanan görev kartları (aynı kart çoğalmaz), tarih, öğrenilen ifadeler ve tekrar bağlantısı. */
function dw_passport(PDO $pdo, int $uid): array
{
    $cards = [];
    [$l] = dw_place_row($pdo, $uid, 'london');
    if (!empty($l['doneOn']) || !empty($l['lastDone'])) $cards[] = ['kind' => 'stamp', 'title' => 'Londra damgası · DW204', 'city' => 'London', 'date' => $l['doneOn'] ?? $l['lastDone'], 'trips' => (int) ($l['trips'] ?? 1), 'phrases' => ['Which gate is printed on your ticket?', 'Here you are.', 'Yes, under Green.'], 'link' => 'london'];
    foreach (['hotel', 'metro'] as $k) {
        $p = dw_places()[$k];
        [$d] = dw_place_row($pdo, $uid, $p['story']);
        $date = $d['doneOn'] ?? $d['lastDone'] ?? null;
        if ($date) $cards[] = ['kind' => $p['reward']['kind'], 'title' => $p['reward']['title'], 'city' => $p['reward']['city'], 'date' => $date, 'trips' => (int) $d['trips'], 'phrases' => $p['reward']['phrases'], 'link' => $k];
    }
    $q = $pdo->prepare("SELECT MAX(updated_at) FROM pair_tasks WHERE status = 'done' AND (a_user = ? OR b_user = ?)");
    $q->execute([$uid, $uid]);
    if ($on = $q->fetchColumn()) $cards[] = ['kind' => 'pair', 'title' => 'Birlikte tamamlanan görev · Edinburgh uçuşu', 'city' => 'Edinburgh', 'date' => substr((string) $on, 0, 10), 'trips' => 1, 'phrases' => ['Which gate is your flight?', 'Could you spell that?'], 'link' => 'pair'];
    return ['cards' => $cards];
}

/** Hazırlanan mekânlar: ilgi (Bunu isterim) ve kullanım verisine göre sıralanır. */
function dw_interest(PDO $pdo, int $uid, ?string $toggle): array
{
    $soon = array_column(dw_places()['soon'], null, 0);
    if ($toggle !== null) {
        if (!isset($soon[$toggle])) return [400, ['message' => 'Bilinmeyen mekân.']];
        $del = $pdo->prepare('DELETE FROM place_interest WHERE user_id = ? AND place = ?');
        $del->execute([$uid, $toggle]);
        if (!$del->rowCount()) $pdo->prepare('INSERT INTO place_interest (user_id, place) VALUES (?, ?)')->execute([$uid, $toggle]);
    }
    $counts = $pdo->query('SELECT place, COUNT(*) FROM place_interest GROUP BY place')->fetchAll(PDO::FETCH_KEY_PAIR);
    $q = $pdo->prepare('SELECT place FROM place_interest WHERE user_id = ?');
    $q->execute([$uid]);
    $mine = array_flip($q->fetchAll(PDO::FETCH_COLUMN));
    $list = [];
    $i = 0;
    foreach ($soon as $k => [$key, $title, $goal]) $list[] = ['key' => $key, 'title' => $title, 'goal' => $goal, 'votes' => (int) ($counts[$key] ?? 0), 'mine' => isset($mine[$key]), 'order' => $i++];
    usort($list, fn($a, $b) => [$b['votes'], $a['order']] <=> [$a['votes'], $b['order']]);
    $usage = $pdo->query("SELECT story, COUNT(DISTINCT user_id) users, COUNT(*) attempts FROM world_attempts GROUP BY story")->fetchAll(PDO::FETCH_ASSOC);
    return [200, ['soon' => $list, 'usage' => $usage, 'total' => array_sum(array_map('intval', $counts))]];
}

/** Yakınlık: her karakterle tamamlanan farklı görev sayısı. Tekrar çalışma sayıyı artırmaz; ara vermek düşürmez. */
function dw_affinity(PDO $pdo, int $uid): array
{
    $done = [];
    $q = $pdo->prepare("SELECT DISTINCT CONCAT(story, ':', step) FROM world_attempts WHERE user_id = ? AND ok_first = 1");
    $q->execute([$uid]);
    foreach ($q->fetchAll(PDO::FETCH_COLUMN) as $k) $done[$k] = 1;
    foreach (['london', 'hotel.key', 'metro.museum'] as $story) {
        [$d] = dw_place_row($pdo, $uid, $story);
        foreach ($d['answers'] as $id => $a) if (!empty($a['ok'])) $done["$story:$id"] = 1;
        foreach ($d['solved'] ?? [] as $id) $done["$story:$id"] = 1;
    }
    $q = $pdo->prepare("SELECT 1 FROM xp_events WHERE user_id = ? AND kind = 'world' AND ref LIKE 'kiki.togo:%' LIMIT 1");
    $q->execute([$uid]);
    if ($q->fetchColumn()) $done['kiki.togo:order'] = 1;
    $q = $pdo->prepare("SELECT COUNT(DISTINCT word_id) FROM word_skill WHERE user_id = ? AND step >= 1");
    $q->execute([$uid]);
    $words = (int) $q->fetchColumn();
    $q = $pdo->prepare("SELECT 1 FROM pair_tasks WHERE status = 'done' AND (a_user = ? OR b_user = ?) LIMIT 1");
    $q->execute([$uid, $uid]);
    if ($q->fetchColumn()) $done['pair:task'] = 1;
    $out = [];
    foreach (DW_CHAR_TASKS as $c => $tasks) {
        $n = 0;
        $avail = 0;
        foreach ($tasks as $t) {
            if ($t === 'words:*') { $n += $words; $avail += count(dw_glossary()); continue; }
            $avail++;
            if (isset($done[$t])) $n++;
        }
        $lvl = 0;
        foreach (DW_AFFINITY as $i => [$min]) if ($n >= $min && $i < DW_AFFINITY_PUBLISHED) $lvl = $i;
        $next = DW_AFFINITY[$lvl + 1] ?? null;
        $out[$c] = ['tasks' => $n, 'available' => $avail, 'level' => $lvl, 'name' => DW_AFFINITY[$lvl][1],
            'next' => $next && $lvl + 1 < DW_AFFINITY_PUBLISHED && $avail >= $next[0] ? ['name' => $next[1], 'need' => $next[0]] : null];
    }
    return $out;
}

/* ------------------------------------------------------------------ */
/* Davetli eşli görev                                                  */
/* ------------------------------------------------------------------ */
function dw_pair_eligible(PDO $pdo, int $me, int $other): bool
{
    if ($me === $other) return false;
    require_once __DIR__ . '/../../friends_lib.php';
    return friendStatus($pdo, $me, $other) === 'accepted' && !dw_blocked($pdo, $me, $other);
}

function dw_blocked(PDO $pdo, int $a, int $b): bool
{
    $q = $pdo->prepare('SELECT 1 FROM user_blocks WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?) LIMIT 1');
    $q->execute([$a, $b, $b, $a]);
    return (bool) $q->fetchColumn();
}

/** Eşli görev cevabı: kısa İngilizce, bağlantı, e-posta veya uzun sayı yok; argo süzgeci ana sitedekiyle aynı. */
function dw_pair_text_ok(string $t): ?string
{
    $t = trim($t);
    if ($t === '' || mb_strlen($t) > 120) return 'Cevap 1–120 karakter olmalı.';
    if (preg_match('/@|https?:|www\.|\d{5,}/i', $t)) return 'Bağlantı, e-posta veya uzun sayı paylaşma.';
    require_once __DIR__ . '/../../profanity_filter.php';
    if (containsProfanity($t)) return 'Bu cevap gönderilemez. Lütfen kibar bir dil kullan.';
    return null;
}

function dw_pair_view(PDO $pdo, array $t, int $me): array
{
    $d = json_decode($t['data'], true) ?: [];
    $role = (int) $t['a_user'] === $me ? 'a' : 'b';
    $other = $role === 'a' ? 'b' : 'a';
    $q = $pdo->prepare('SELECT username FROM users WHERE id = ?');
    $q->execute([$role === 'a' ? $t['b_user'] : $t['a_user']]);
    $P = dw_places()['pair'];
    $qText = fn($id) => $id ? array_column(array_merge(...array_values($P['questions'])), 1, 0)[$id] : null;
    return ['id' => (int) $t['id'], 'status' => $t['status'], 'me' => $role === 'a' ? 'flight' : 'map', 'partner' => (string) $q->fetchColumn(), 'inviter' => $role === 'a',
        'myQ' => $qText($d['asked'][$role] ?? null), 'theirQ' => $qText($d['asked'][$other] ?? null),
        'myAnswer' => $d['answered'][$role] ?? null, 'theirAnswer' => $d['answered'][$other] ?? null,
        'spellAsked' => !empty($d['spell'][$other]), 'solo' => !empty($d['solo']), 'leftByPartner' => $t['status'] === 'left' && (int) $t['left_by'] !== $me];
}

function dw_pair(PDO $pdo, int $uid, string $action, array $body): array
{
    $P = dw_places()['pair'];
    if ($action === 'pair_list') {
        $q = $pdo->prepare("SELECT u.id, u.username FROM friendships f JOIN users u ON u.id = IF(f.user_id_1 = ?, f.user_id_2, f.user_id_1)
                            WHERE (f.user_id_1 = ? OR f.user_id_2 = ?) AND f.status = 'accepted' ORDER BY u.username");
        $q->execute([$uid, $uid, $uid]);
        $friends = array_values(array_filter($q->fetchAll(PDO::FETCH_ASSOC), fn($f) => !dw_blocked($pdo, $uid, (int) $f['id'])));
        $q = $pdo->prepare("SELECT * FROM pair_tasks WHERE (a_user = ? OR b_user = ?) AND status IN ('invited','active','left','done') ORDER BY id DESC LIMIT 10");
        $q->execute([$uid, $uid]);
        $tasks = [];
        foreach ($q->fetchAll(PDO::FETCH_ASSOC) as $t) {
            if (dw_blocked($pdo, (int) $t['a_user'], (int) $t['b_user'])) continue;
            $tasks[] = dw_pair_view($pdo, $t, $uid);
        }
        return [200, ['friends' => array_map(fn($f) => ['id' => (int) $f['id'], 'name' => $f['username']], $friends), 'tasks' => $tasks]];
    }
    if ($action === 'pair_invite') {
        $fid = $body['friend'] ?? null;
        if (!is_int($fid) || !dw_pair_eligible($pdo, $uid, $fid)) return [403, ['message' => 'Eşli görev yalnızca kabul edilmiş arkadaşlara gönderilebilir.']];
        $q = $pdo->prepare("SELECT 1 FROM pair_tasks WHERE status IN ('invited','active') AND ((a_user = ? AND b_user = ?) OR (a_user = ? AND b_user = ?))");
        $q->execute([$uid, $fid, $fid, $uid]);
        if ($q->fetchColumn()) return [422, ['message' => 'Bu arkadaşınla açık bir eşli görevin zaten var.']];
        $pdo->prepare("INSERT INTO pair_tasks (a_user, b_user, data) VALUES (?, ?, '{}')")->execute([$uid, $fid]);
        return dw_pair($pdo, $uid, 'pair_list', []);
    }
    $id = $body['id'] ?? null;
    if (!is_int($id)) return [400, ['message' => 'Geçersiz görev.']];
    $pdo->beginTransaction();
    try {
        $q = $pdo->prepare('SELECT * FROM pair_tasks WHERE id = ? AND (a_user = ? OR b_user = ?) FOR UPDATE');
        $q->execute([$id, $uid, $uid]);
        $t = $q->fetch(PDO::FETCH_ASSOC);
        if (!$t) { $pdo->rollBack(); return [404, ['message' => 'Görev bulunamadı.']]; }
        $role = (int) $t['a_user'] === $uid ? 'a' : 'b';
        $other = $role === 'a' ? 'b' : 'a';
        $partner = (int) ($role === 'a' ? $t['b_user'] : $t['a_user']);
        $d = json_decode($t['data'], true) ?: [];
        $err = null;
        // Engelleme sonradan yapıldıysa eski görevler de kapanır.
        if (dw_blocked($pdo, $uid, $partner) && $action !== 'pair_report') $err = [403, ['message' => 'Bu görev artık kullanılamıyor.']];
        elseif ($action === 'pair_respond') {
            if ($role !== 'b' || $t['status'] !== 'invited') $err = [422, ['message' => 'Bu davet yanıtlanamaz.']];
            else $t['status'] = !empty($body['accept']) ? 'active' : 'declined';
        } elseif ($action === 'pair_ask') {
            $ok = array_column($P['questions'][$role === 'a' ? 'flight' : 'map'], 1, 0);
            if ($t['status'] !== 'active') $err = [422, ['message' => 'Görev etkin değil.']];
            elseif (!is_string($body['q'] ?? null) || !isset($ok[$body['q']])) $err = [400, ['message' => 'Bu soru bu rolde yok.']];
            elseif (!empty($d['asked'][$role])) $err = [422, ['message' => 'Sorunu zaten sordun.']];
            else $d['asked'][$role] = $body['q'];
        } elseif ($action === 'pair_spell') {
            if (empty($d['answered'][$other]) || !empty($d['answered'][$other]['ok'])) $err = [422, ['message' => 'Şu an hecelenecek bir cevap yok.']];
            else $d['spell'][$role] = true;
        } elseif ($action === 'pair_answer') {
            $qid = $d['asked'][$other] ?? null;
            $text = $body['text'] ?? null;
            if ($t['status'] !== 'active' || !$qid) $err = [422, ['message' => 'Arkadaşın henüz bir soru sormadı.']];
            elseif (!is_string($text)) $err = [400, ['message' => 'Geçersiz cevap.']];
            elseif ($m = dw_pair_text_ok($text)) $err = [422, ['message' => $m]];
            elseif (!empty($d['answered'][$role]['ok'])) $err = [422, ['message' => 'Bu soruyu zaten doğru yanıtladın.']];
            else {
                $r = dw_london_check(['type' => 'keywords', 'groups' => $P['answers'][$qid]], $text);
                $prev = $d['answered'][$role] ?? ['tries' => 0];
                $d['answered'][$role] = ['text' => trim($text), 'ok' => $r['ok'], 'tries' => (int) $prev['tries'] + 1];
                unset($d['spell'][$other]);
            }
        } elseif ($action === 'pair_leave') {
            if (!in_array($t['status'], ['invited', 'active'], true)) $err = [422, ['message' => 'Görev zaten kapalı.']];
            else { $t['status'] = 'left'; $t['left_by'] = $uid; }
        } elseif ($action === 'pair_solo') {
            // Eş ayrıldıysa kalan bölümü Yuki üstlenir; yapılanlar korunur.
            if ($t['status'] !== 'left' || (int) $t['left_by'] === $uid) $err = [422, ['message' => 'Bu görev karakterle tamamlanamaz.']];
            elseif (empty($d['asked'][$role])) $err = [422, ['message' => 'Önce kendi sorunu sor.']];
            elseif (!empty($d['asked'][$other]) && empty($d['answered'][$role]['ok'])) $err = [422, ['message' => 'Önce sana sorulan soruyu yanıtla.']];
            else { $d['solo'] = $role; $d['answered'][$other] = ['text' => $P['solo'][$d['asked'][$role]], 'ok' => true, 'tries' => 1, 'by' => 'Yuki']; $t['status'] = 'active'; }
        } elseif ($action === 'pair_report') {
            require_once __DIR__ . '/../../moderation_lib.php';
            $reason = $body['reason'] ?? '';
            if (!is_string($reason) || !array_key_exists($reason, REPORT_REASONS)) $err = [400, ['message' => 'Bir şikâyet nedeni seç.']];
            else {
                $pdo->prepare("INSERT INTO user_reports (reporter_id, reported_id, match_id, reason, details, status) VALUES (?, ?, NULL, ?, ?, 'pending')")
                    ->execute([$uid, $partner, $reason, 'DialoWorld eşli görev #' . $id]);
                if (!empty($body['block'])) $pdo->prepare('INSERT INTO user_blocks (blocker_id, blocked_id) VALUES (?, ?)')->execute([$uid, $partner]);
                $t['status'] = 'reported';
            }
        } elseif ($action !== 'pair_get') $err = [400, ['message' => 'Bilinmeyen işlem.']];
        if ($err) { $pdo->rollBack(); return $err; }
        $finished = false;
        if ($t['status'] === 'active' && !empty($d['asked']['a']) && !empty($d['asked']['b']) && !empty($d['answered']['a']['ok']) && !empty($d['answered']['b']['ok'])) { $t['status'] = 'done'; $finished = true; }
        if ($t['status'] === 'active' && !empty($d['solo'])) {
            $s = $d['solo']; $o = $s === 'a' ? 'b' : 'a';
            if (!empty($d['answered'][$o]['ok']) && (empty($d['asked'][$o]) || !empty($d['answered'][$s]['ok']))) { $t['status'] = 'done'; $finished = true; }
        }
        $pdo->prepare('UPDATE pair_tasks SET status = ?, left_by = ?, data = ? WHERE id = ?')->execute([$t['status'], $t['left_by'], json_encode($d ?: new stdClass(), JSON_UNESCAPED_UNICODE), $id]);
        $pdo->commit();
        if ($finished) {
            foreach (empty($d['solo']) ? [(int) $t['a_user'], (int) $t['b_user']] : [$uid] as $u) {
                $q = $pdo->prepare("SELECT 1 FROM world_attempts WHERE user_id = ? AND story = 'pair' AND step = ?");
                $q->execute([$u, (string) $id]);
                if (!$q->fetchColumn()) { dw_attempt($pdo, $u, 'pair', (string) $id, 'speaking', 'help', true, false); awardXp($pdo, $u, 'world', (int) $P['xp'], 'pair:' . $id); }
            }
        }
        $q = $pdo->prepare('SELECT * FROM pair_tasks WHERE id = ?');
        $q->execute([$id]);
        return [200, dw_pair_view($pdo, $q->fetch(PDO::FETCH_ASSOC), $uid)];
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
}
