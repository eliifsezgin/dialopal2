<?php
// POST /dialoworld/api/dialog.php — isteğe bağlı yapay zekâ (Kiki sohbeti, Lexi yazma yorumu). Varsayılan kapalı.
declare(strict_types=1);
require __DIR__ . '/lib.php';
$gate = dw_gate('dialog', 10);
if ($gate) {
    $body = dw_read_body(12000);
    if ($body === null) {
        dw_json(400, ['message' => 'Geçersiz istek gövdesi.']);
    } else {
        try {
            [$status, $out] = dw_dialog($body);
            dw_json($status, $out);
        } catch (Throwable $e) {
            error_log('DialoWorld dialog: ' . $e->getMessage());
            dw_json(502, ['message' => 'Yapay zekâ isteği tamamlanamadı.']);
        }
    }
}
