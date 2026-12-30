<?php
// DialoLife pilotu · Londra yolculuğu. Cevaplar sunucuda değerlendirilir; istemcinin "doğru" demesi kabul edilmez.
// İçerik js/london.js içindeki JSON bloğundan okunur (istemciyle aynı kaynak).
declare(strict_types=1);

const DW_LONDON_XP = 40;
const DW_LONDON_REVIEW_XP = 5;
const DW_LONDON_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

function dw_london_data(): array
{
    static $d = null;
    if ($d === null) {
        $src = (string) file_get_contents(__DIR__ . '/../js/london.js');
        $parts = explode('/*LONDON-JSON*/', $src);
        $d = count($parts) === 3 ? json_decode($parts[1], true) : null;
        if (!is_array($d)) throw new RuntimeException('Londra içeriği okunamadı.');
    }
    return $d;
}

/** Küçük harf, "14.00" → "14:00", "p.m." → "pm", kesme işaretleri silinir, diğer işaretler boşluk olur. */
function dw_norm(string $t): string
{
    $t = mb_strtolower($t, 'UTF-8');
    $t = preg_replace('/(\d)\.(\d)/', '$1:$2', $t);
    $t = str_replace(['’', "'", '.'], '', $t);
    $t = preg_replace('/[^a-z0-9: ]+/', ' ', $t);
    $t = preg_replace('/(?<!\d):|:(?!\d)/', ' ', $t);
    return trim(preg_replace('/\s+/', ' ', $t));
}

function dw_has_phrase(string $norm, string $p): bool
{
    return str_contains(' ' . $norm . ' ', ' ' . dw_norm($p) . ' ');
}

/** Seviyeye göre uyarlanmış adım (yalnızca s4.gate seviyeye göre değişir; A2 temel sürümdür). */
function dw_london_step(string $id, string $level): ?array
{
    $st = dw_london_data()['steps'][$id] ?? null;
    if (!$st) return null;
    if (isset($st['byLevel'][$level])) $st = array_merge($st, $st['byLevel'][$level]);
    unset($st['byLevel']);
    return $st;
}

/** @return array{ok:bool, why:?string} */
function dw_london_check(array $st, $answer): array
{
    switch ($st['type']) {
        case 'multi':
            if (!is_array($answer) || count($answer) > 10) return ['ok' => false, 'why' => 'invalid'];
            $a = array_values(array_unique(array_filter($answer, 'is_string')));
            if (array_intersect($a, $st['forbidden'])) return ['ok' => false, 'why' => 'leave'];
            $missing = array_diff($st['required'], $a);
            $extra = array_diff($a, $st['required']);
            return $missing || $extra ? ['ok' => false, 'why' => $missing ? 'missing' : 'extra'] : ['ok' => true, 'why' => null];
        case 'choice':
            if (!is_int($answer)) return ['ok' => false, 'why' => 'invalid'];
            if ($answer === $st['correct']) return ['ok' => true, 'why' => null];
            return ['ok' => false, 'why' => $st['wrongKeys'][0] ?? 'choice'];
        case 'order':
            if (!is_array($answer) || count($answer) !== count($st['items'])) return ['ok' => false, 'why' => 'invalid'];
            $ok = $answer === range(0, count($st['items']) - 1);
            return ['ok' => $ok, 'why' => $ok ? null : 'order'];
        case 'kiki':
            if (!is_array($answer) || !$answer || count($answer) > 12) return ['ok' => false, 'why' => 'invalid'];
            foreach ($answer as $t) if (!is_string($t) || mb_strlen($t) > 200) return ['ok' => false, 'why' => 'invalid'];
            return dw_order_replay($answer)['complete'] ? ['ok' => true, 'why' => null] : ['ok' => false, 'why' => 'order'];
        case 'text':
        case 'keywords':
            if (!is_string($answer) || mb_strlen($answer) > 300) return ['ok' => false, 'why' => 'invalid'];
            $n = dw_norm($answer);
            if ($n === '') return ['ok' => false, 'why' => 'empty'];
            if ($st['type'] === 'keywords') {
                foreach ($st['groups'] as $i => $g) {
                    $hit = false;
                    foreach ($g as $p) if (dw_has_phrase($n, $p)) { $hit = true; break; }
                    if (!$hit) return ['ok' => false, 'why' => 'group' . $i];
                }
                return ['ok' => true, 'why' => null];
            }
            foreach ($st['accepted'] as $p) if (dw_has_phrase($n, $p)) return ['ok' => true, 'why' => null];
            foreach ($st['wrong'] ?? [] as $p => $why) if (dw_has_phrase($n, (string) $p)) return ['ok' => false, 'why' => $why];
            return ['ok' => false, 'why' => 'unknown'];
    }
    return ['ok' => false, 'why' => 'invalid'];
}

function dw_london_row(PDO $pdo, int $uid, bool $lock = false): array
{
    $q = $pdo->prepare("SELECT data, rev, status FROM world_progress WHERE user_id = ? AND story = 'london'" . ($lock ? ' FOR UPDATE' : ''));
    $q->execute([$uid]);
    $r = $q->fetch(PDO::FETCH_ASSOC);
    $d = $r ? json_decode((string) $r['data'], true) : null;
    if (!is_array($d) || !isset($d['answers'])) $d = ['answers' => [], 'path' => 'gate', 'lost' => false, 'level' => null, 'trips' => 0];
    return [$d, $r ? (int) $r['rev'] : 0, $r ? $r['status'] : 'none'];
}

function dw_london_save(PDO $pdo, int $uid, array $d, string $status): int
{
    $scene = (string) dw_london_scene($d);
    $pdo->prepare(
        "INSERT INTO world_progress (user_id, story, scene, data, rev, status) VALUES (?, 'london', ?, ?, 1, ?)
         ON DUPLICATE KEY UPDATE scene = VALUES(scene), data = VALUES(data), rev = rev + 1, status = VALUES(status)"
    )->execute([$uid, $scene, json_encode($d, JSON_UNESCAPED_UNICODE), $status]);
    $q = $pdo->prepare("SELECT rev FROM world_progress WHERE user_id = ? AND story = 'london'");
    $q->execute([$uid]);
    return (int) $q->fetchColumn();
}

/** Bu yolculukta tamamlanması gereken adımlar (yardım yolu ve kayıp bilet eklenince uzar). */
function dw_london_required(array $d): array
{
    $req = dw_london_data()['required'];
    $at = array_search('s5.pass', $req, true);
    $extra = [];
    if ($d['path'] === 'help') array_push($extra, 's5h.ask', 's5h.route');
    if (!empty($d['lost'])) array_push($extra, 's5l.lost', 's5l.code');
    array_splice($req, $at, 0, $extra);
    return $req;
}

function dw_london_scene(array $d): int
{
    $map = [];
    foreach (dw_london_data()['scenes'] as $sc) foreach ($sc['steps'] as $s) $map[$s] = $sc['n'];
    foreach (dw_london_required($d) as $s) {
        if (empty($d['answers'][$s]['ok'])) return $map[$s] ?? 5;
    }
    return 7; // hepsi tamam: sonuç ekranı
}

function dw_london_public(array $d, int $rev, string $status): array
{
    $today = date('Y-m-d');
    return [
        'rev' => $rev, 'status' => $status, 'scene' => dw_london_scene($d), 'path' => $d['path'], 'lost' => !empty($d['lost']),
        'level' => $d['level'], 'answers' => (object) $d['answers'], 'required' => dw_london_required($d),
        'doneOn' => $d['doneOn'] ?? null, 'reviewOn' => $d['reviewOn'] ?? null,
        'reviewDue' => isset($d['reviewOn']) && empty($d['review']['ok']) && $d['reviewOn'] <= $today,
        'review' => $d['review'] ?? null, 'trips' => (int) ($d['trips'] ?? 0),
    ];
}

function dw_london(PDO $pdo, int $uid, string $action, array $body, string $profileLevel): array
{
    $pdo->beginTransaction();
    try {
        [$d, $rev, $status] = dw_london_row($pdo, $uid, true);
        $out = null;
        if ($action === 'london_get') {
            $out = [200, dw_london_public($d, $rev, $status)];
        } elseif ($action === 'london_start') {
            // Yeni yolculuk: önceki yolculuğun damgası ve sayısı korunur; yarım yolculuk varsa üzerine yazılmaz.
            if ($status === 'open' && $d['answers']) {
                $out = [200, dw_london_public($d, $rev, $status)];
            } else {
                $lv = $body['level'] ?? $profileLevel;
                $solved = array_values(array_unique(array_merge($d['solved'] ?? [], array_keys(array_filter($d['answers'], fn($a) => !empty($a['ok']))))));
                $d = ['answers' => [], 'path' => 'gate', 'lost' => false, 'level' => in_array($lv, DW_LONDON_LEVELS, true) ? $lv : 'A2',
                      'trips' => (int) ($d['trips'] ?? 0), 'lastDone' => $d['doneOn'] ?? ($d['lastDone'] ?? null), 'solved' => $solved];
                $rev = dw_london_save($pdo, $uid, $d, 'open');
                $out = [200, dw_london_public($d, $rev, 'open')];
            }
        } elseif ($action === 'london_step' || $action === 'london_hint' || $action === 'london_lost') {
            $id = $body['step'] ?? '';
            if ($status !== 'open') {
                $out = [422, ['message' => 'Önce yolculuğu başlat.']];
            } elseif ($action === 'london_lost') {
                if (dw_london_scene($d) !== 5) $out = [422, ['message' => 'Bu seçenek havalimanı sahnesinde açılır.']];
                else { $d['lost'] = true; $rev = dw_london_save($pdo, $uid, $d, 'open'); $out = [200, dw_london_public($d, $rev, 'open')]; }
            } elseif (!is_string($id) || !in_array($id, dw_london_required($d), true)) {
                $out = [400, ['message' => 'Bu adım bu yolculukta yok.']];
            } elseif (!empty($d['answers'][$id]['ok'])) {
                $out = [200, ['ok' => true, 'already' => true] + dw_london_public($d, $rev, 'open')];
            } else {
                $a = $d['answers'][$id] ?? ['ok' => false, 'tries' => 0, 'hint' => 0];
                if ($action === 'london_hint') {
                    $a['hint'] = (int) $a['hint'] + 1;
                    $d['answers'][$id] = $a;
                    $rev = dw_london_save($pdo, $uid, $d, 'open');
                    $out = [200, dw_london_public($d, $rev, 'open')];
                } else {
                    $st = dw_london_step($id, (string) $d['level']);
                    $r = dw_london_check($st, $body['answer'] ?? null);
                    if ($r['why'] === 'invalid') {
                        $out = [400, ['message' => 'Yanıt biçimi geçersiz.']];
                    } else {
                        $a['tries'] = (int) $a['tries'] + 1;
                        $a['ok'] = $r['ok'];
                        if (!$r['ok']) $a['last'] = $r['why'];
                        // İlk kapıya (A3) gidildiyse yardım yolu açılır; ikinci deneme doğru olsa bile kapı kapalıdır.
                        if ($id === 's4.gate' && $r['why'] === 'oldGate' && $a['tries'] === 1) {
                            $d['path'] = 'help';
                            $d['firstGate'] = true;
                        }
                        $d['answers'][$id] = $a;
                        $rev = dw_london_save($pdo, $uid, $d, 'open');
                        if (function_exists('dw_attempt')) {
                            if ($a['tries'] === 1) dw_attempt($pdo, $uid, 'london', $id, $st['skill'] === 'kiki' ? 'speaking' : $st['skill'], DW_STEP_TOPIC[$id] ?? null, $r['ok'] && !$a['hint'], (bool) $a['hint']);
                            if (!$r['ok']) dw_mark_hard($pdo, $uid, $r['why']);
                        }
                        $out = [200, ['ok' => $r['ok'], 'why' => $r['why'], 'tries' => $a['tries']] + dw_london_public($d, $rev, 'open')];
                    }
                }
            }
        } elseif ($action === 'london_finish') {
            if ($status === 'done') {
                $out = [200, ['already' => true, 'xp' => 0, 'rewards' => []] + dw_london_public($d, $rev, $status)];
            } elseif ($status !== 'open' || dw_london_scene($d) !== 7) {
                $out = [422, ['message' => 'Yolculuğun tüm sahneleri henüz tamamlanmadı.', 'scene' => dw_london_scene($d)]];
            } else {
                $today = date('Y-m-d');
                $d['doneOn'] = $today;
                $d['reviewOn'] = date('Y-m-d', strtotime('+1 day'));
                $d['trips'] = (int) ($d['trips'] ?? 0) + 1;
                unset($d['review']);
                $first = $d['trips'] === 1;
                $rev = dw_london_save($pdo, $uid, $d, 'done');
                $pdo->commit();
                // Ödül yalnızca ilk yolculukta; tekrar yolculuk XP vermez (tekrar oynayarak puan şişirilemez).
                $rewards = $first ? awardXp($pdo, $uid, 'world', DW_LONDON_XP, 'london.trip') : [];
                $got = $first ? dw_xp_points($pdo, $uid, 'london.trip') : 0;
                return [200, ['already' => false, 'xp' => $got, 'capped' => $first && $got < DW_LONDON_XP, 'rewards' => array_values(array_map(fn($x) => (string) $x['text'], $rewards))] + dw_london_public($d, $rev, 'done')];
            }
        } elseif ($action === 'london_review') {
            $today = date('Y-m-d');
            if (!isset($d['reviewOn']) || $d['reviewOn'] > $today) {
                $out = [422, ['message' => 'Tekrar kartı yolculuktan sonraki gün açılır.', 'reviewOn' => $d['reviewOn'] ?? null]];
            } elseif (!empty($d['review']['ok'])) {
                $out = [200, ['ok' => true, 'already' => true] + dw_london_public($d, $rev, $status)];
            } else {
                $r = dw_london_check(dw_london_step('next.platform', 'A2'), $body['answer'] ?? null);
                if ($r['why'] === 'invalid') {
                    $out = [400, ['message' => 'Yanıt biçimi geçersiz.']];
                } else {
                    $rv = $d['review'] ?? ['tries' => 0];
                    $rv = ['ok' => $r['ok'], 'tries' => (int) $rv['tries'] + 1, 'on' => $today, 'hint' => (int) ($rv['hint'] ?? 0) + (!empty($body['transcript']) ? 1 : 0)];
                    $d['review'] = $rv;
                    $rev = dw_london_save($pdo, $uid, $d, $status);
                    if (function_exists('dw_attempt') && $rv['tries'] === 1) dw_attempt($pdo, $uid, 'london', 'next.platform', 'listening', 'announcement', $r['ok'] && !$rv['hint'], (bool) $rv['hint']);
                    $pdo->commit();
                    $rewards = $r['ok'] ? awardXp($pdo, $uid, 'world', DW_LONDON_REVIEW_XP, 'london.review:' . $d['doneOn']) : [];
                    return [200, ['ok' => $r['ok'], 'why' => $r['why'], 'rewards' => array_values(array_map(fn($x) => (string) $x['text'], $rewards))] + dw_london_public($d, $rev, $status)];
                }
            }
        } else {
            $out = [400, ['message' => 'Bilinmeyen işlem.']];
        }
        $pdo->commit();
        return $out;
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
}
