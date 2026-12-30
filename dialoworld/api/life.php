<?php
// POST /dialoworld/api/life.php — DialoLife görevleri: status, order, save. Kimlik DialoPal oturumundan alınır.
declare(strict_types=1);
require __DIR__ . '/lib.php';
require __DIR__ . '/life_lib.php';
require __DIR__ . '/london_lib.php';
require __DIR__ . '/brain_lib.php';
require __DIR__ . '/places_lib.php';
$gate = dw_gate('life', 60);
if ($gate) {
    $body = dw_read_body(20000);
    $user = dw_session_user();
    $pdo = null;
    try {
        $pdo = dw_main_db();
    } catch (Throwable $e) {
        error_log('DialoWorld ana veritabanı: ' . $e->getMessage());
    }
    if ($body === null) {
        dw_json(400, ['message' => 'Geçersiz istek gövdesi.']);
    } elseif (!$pdo || !$user || !ctype_digit($user['id'])) {
        dw_json(503, ['message' => 'DialoPal kelime defterine şu an ulaşılamıyor. İlerlemen bu cihazda duruyor.']);
    } else {
        $uid = (int) $user['id'];
        try {
            $action = $body['action'] ?? '';
            if ($action === 'status') {
                [$status, $out] = [200, dw_life_status($pdo, $uid)];
            } elseif ($action === 'order') {
                [$status, $out] = dw_life_order($pdo, $uid, $body['turns'] ?? null);
                // Görev denemesi: yardım bilgisi yalnızca bağımsızlık oranını düşürebilir, XP'yi etkilemez.
                if ($status === 200) dw_attempt($pdo, $uid, 'kiki.togo', 'order', 'speaking', 'order', empty($body['helped']), !empty($body['helped']));
            } elseif ($action === 'draft_get') {
                $story = $body['story'] ?? '';
                [$status, $out] = is_string($story) && in_array($story, DW_STORIES, true) ? [200, dw_draft_get($pdo, $uid, $story)] : [400, ['message' => 'Geçersiz taslak.']];
            } elseif ($action === 'draft_put') {
                [$status, $out] = dw_draft_put($pdo, $uid, $body['story'] ?? null, $body['rev'] ?? null, $body['data'] ?? null, $body['scene'] ?? '');
            } elseif (is_string($action) && str_starts_with($action, 'london_')) {
                [$status, $out] = dw_london($pdo, $uid, $action, $body, dw_user_level($pdo, $uid));
            } elseif ($action === 'save') {
                [$status, $out] = dw_word_save($pdo, $uid, $body['phrase'] ?? null);
            } elseif ($action === 'word_save') {
                $key = $body['key'] ?? null;
                $sug = is_string($key) ? array_column(dw_suggest($pdo, $uid), 'why', 'key')[$key] ?? null : null;
                [$status, $out] = dw_word_save($pdo, $uid, $key, $body['own'] ?? null, $sug);
            } elseif ($action === 'queue') {
                [$status, $out] = [200, dw_queue($pdo, $uid)];
            } elseif ($action === 'queue_answer') {
                [$status, $out] = dw_queue_answer($pdo, $uid, $body['word_id'] ?? null, $body['skill'] ?? null, $body['answer'] ?? null, $body['hint'] ?? false);
            } elseif (in_array($action, ['word_postpone', 'word_archive', 'word_unarchive', 'word_note'], true)) {
                [$status, $out] = dw_queue_manage($pdo, $uid, $action, $body['word_id'] ?? null, $body['note'] ?? null);
            } elseif (is_string($action) && str_starts_with($action, 'place_')) {
                [$status, $out] = dw_place($pdo, $uid, $action, $body);
            } elseif (is_string($action) && str_starts_with($action, 'pair_')) {
                [$status, $out] = dw_pair($pdo, $uid, $action, $body);
            } elseif ($action === 'passport') {
                [$status, $out] = [200, dw_passport($pdo, $uid)];
            } elseif ($action === 'interest') {
                $tg = $body['toggle'] ?? null;
                [$status, $out] = dw_interest($pdo, $uid, is_string($tg) ? $tg : null);
            } elseif ($action === 'affinity') {
                [$status, $out] = [200, ['chars' => dw_affinity($pdo, $uid)]];
            } elseif ($action === 'report') {
                $range = $body['range'] ?? 'week';
                [$status, $out] = in_array($range, ['week', 'month', 'all'], true) ? [200, dw_report($pdo, $uid, $range)] : [400, ['message' => 'Geçersiz aralık.']];
            } elseif ($action === 'level_accept' || $action === 'level_defer') {
                [$status, $out] = dw_level_choice($pdo, $uid, $action, $body['to'] ?? null);
            } else {
                [$status, $out] = [400, ['message' => 'Bilinmeyen işlem.']];
            }
            dw_json($status, $out);
        } catch (Throwable $e) {
            error_log('DialoWorld life: ' . $e->getMessage());
            dw_json(500, ['message' => 'İşlem tamamlanamadı. Tekrar deneyebilirsin; ödül iki kez verilmez.']);
        }
    }
}
