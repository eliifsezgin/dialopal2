<?php
// POST /dialoworld/api/account.php — DialoPal oturumuna bağlı ilerleme ve arkadaşlık.
declare(strict_types=1);
require __DIR__ . '/lib.php';
$gate = dw_gate('account', 100);
if ($gate) {
    [$db, $me] = $gate;
    $body = dw_read_body(100000);
    if ($body === null) {
        dw_json(400, ['message' => 'Geçersiz istek gövdesi.']);
    } else {
        try {
            [$status, $out] = dw_account($db, $me, $body);
            dw_json($status, $out);
        } catch (Throwable $e) {
            error_log('DialoWorld account: ' . $e->getMessage());
            dw_json(500, ['message' => 'İşlem tamamlanamadı.']);
        }
    }
}
