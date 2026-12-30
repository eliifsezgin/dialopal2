<?php
/**
 * DialoWorld PHP köprüsü HTTP testleri.
 * Çalıştırma (DialoPal2 klasöründen):  C:\xampp\php\php.exe dialoworld\tests\api_test.php
 *
 * Kendi geçici PHP sunucusunu açar; gerçek DialoPal oturumu yerine PHP'nin oturum dosyalarını
 * (sess_<kimlik>) doğrudan yazar. Bu, index.php ve API'nin gerçek $_SESSION okumasını sınar;
 * DialoPal'ın giriş formu ve MySQL bu testin kapsamı dışındadır. Geçici veritabanı ve oturumlar sonunda silinir.
 * Yapay zekâ için DW_FAKE_AI=1 deneme yanıtı kullanılır; canlı hizmet çağrılmaz.
 */
declare(strict_types=1);

$root = dirname(__DIR__, 2);
$tmp = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'dwtest-' . bin2hex(random_bytes(4));
mkdir($tmp . '/sess', 0700, true);
$dbFile = $tmp . '/dialoworld.sqlite';
$port = 18000 + random_int(0, 900);
$php = PHP_BINARY;
$env = array_merge(getenv(), ['DIALO_DB' => $dbFile, 'DW_FAKE_AI' => '1', 'OPENAI_API_KEY' => '']);
$cmd = '"' . $php . '" -d session.save_path="' . $tmp . '/sess" -d display_errors=0 -S 127.0.0.1:' . $port . ' -t "' . $root . '"';
$proc = proc_open($cmd, [['pipe', 'r'], ['file', $tmp . '/server.log', 'a'], ['file', $tmp . '/server.log', 'a']], $pipes, $root, $env);
$base = 'http://127.0.0.1:' . $port;
$origin = $base;
for ($i = 0; $i < 50; $i++) { if (@fsockopen('127.0.0.1', $port)) break; usleep(100000); }

$results = [];
function t(string $name, bool $ok, string $seen = ''): void { global $results; $results[] = [$name, $ok, $seen]; echo ($ok ? 'GEÇTİ  ' : 'KALDI  ') . $name . ($seen !== '' ? ' — ' . $seen : '') . PHP_EOL; }
function login(string $sid, ?int $id, string $name = ''): void
{
    global $tmp;
    $f = $tmp . '/sess/sess_' . $sid;
    if ($id === null) { @unlink($f); return; }
    file_put_contents($f, 'user_id|i:' . $id . ';username|s:' . strlen($name) . ':"' . $name . '";');
}
function req(string $method, string $path, ?array $body = null, array $headers = [], ?string $sid = null): array
{
    global $base;
    $ch = curl_init($base . $path);
    $h = [];
    foreach ($headers as $k => $v) $h[] = $k . ': ' . $v;
    if ($sid) $h[] = 'Cookie: PHPSESSID=' . $sid;
    curl_setopt_array($ch, [CURLOPT_CUSTOMREQUEST => $method, CURLOPT_RETURNTRANSFER => true, CURLOPT_HTTPHEADER => $h, CURLOPT_TIMEOUT => 20]);
    if ($body !== null) curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body));
    $out = curl_exec($ch);
    $status = curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    curl_close($ch);
    return [$status, (string) $out, json_decode((string) $out, true)];
}
function api(string $sid, string $member, array $body, string $route = 'account', array $extra = []): array
{
    global $origin;
    return req('POST', '/dialoworld/api/' . $route . '.php', $body, array_merge(['Origin' => $origin, 'Content-Type' => 'application/json', 'X-DW-Member' => $member], $extra), $sid);
}
function member(string $html): string { preg_match('/name="dialopal-member" content="([a-f0-9]+)"/', $html, $m); return $m[1] ?? ''; }

// DialoLife sipariş kuralları: JS ile aynı vaka dosyası (sunucu ödülü bu kurallarla verir)
require_once $root . '/dialoworld/api/lib.php';
require_once $root . '/dialoworld/api/life_lib.php';
$orderFail = [];
foreach (json_decode((string) file_get_contents(__DIR__ . '/order_cases.json'), true) as $c) {
    $r = dw_order_replay($c['turns']); $e = $c['expect']; ksort($r['slots']); ksort($e['slots']);
    if ($r != $e) $orderFail[] = $c['name'];
}
t('Sipariş kuralları PHP ve JS’de aynı sonucu verir (order_cases.json)', !$orderFail, implode(', ', $orderFail));

require_once __DIR__ . '/../api/london_lib.php';
$londonFail = [];
foreach (json_decode((string) file_get_contents(__DIR__ . '/london_cases.json'), true) as $c) {
    $r = dw_london_check(dw_london_step($c['step'], $c['level']), $c['answer']);
    if ($r['ok'] !== $c['ok'] || $r['why'] !== $c['why']) $londonFail[] = $c['step'] . ' ' . json_encode($c['answer']);
}
t('Londra cevap kuralları PHP ve JS’de aynı sonucu verir (london_cases.json)', !$londonFail, implode(', ', $londonFail));
require_once __DIR__ . '/../api/places_lib.php';
$placeFail = [];
foreach (json_decode((string) file_get_contents(__DIR__ . '/places_cases.json'), true) as $c) {
    $st = array_values(array_filter(dw_places()[$c['place']]['steps'], fn($s) => $s['id'] === $c['step']))[0];
    $r = dw_london_check($st, $c['answer']);
    if ($r['ok'] !== $c['ok'] || $r['why'] !== $c['why']) $placeFail[] = $c['step'] . ' ' . json_encode($c['answer']);
}
t('Otel ve Metro cevap kuralları PHP ve JS’de aynı sonucu verir (places_cases.json)', !$placeFail, implode(', ', $placeFail));

try {
    $today = gmdate('Y-m-d');
    [$s] = req('GET', '/dialoworld/');
    t('Oturumsuz /dialoworld/ 401 döndürür', $s === 401, (string) $s);

    $sidA = 'a' . bin2hex(random_bytes(10)); $sidB = 'b' . bin2hex(random_bytes(10));
    login($sidA, 101, 'Ada'); login($sidB, 202, 'Bora');
    [$s, $html] = req('GET', '/dialoworld/', null, [], $sidA);
    $a = member($html);
    t('Oturumlu açılış 200 ve üye kodu', $s === 200 && strlen($a) === 10 && str_contains($html, 'api/{name}.php'), $s . ' · ' . $a);
    [, $html2] = req('GET', '/dialoworld/', null, [], $sidA);
    t('Aynı hesap her açılışta aynı üye kodunu alır', member($html2) === $a);

    [$s, , $j] = api($sidA, $a, ['action' => 'sync', 'done' => [$today => ['lesson2', 'lesson2', 'unknown', 'lesson72'], '2099-01-01' => ['chat'], 'bozuk' => ['read']]]);
    t('Eşitleme: geçersiz kimlik/tarih ayıklanır, yinelenen tek sayılır (20 XP)', $s === 200 && ($j['xp'] ?? -1) === 20, $s . ' · ' . json_encode($j['xp'] ?? null));
    [, , $j] = api($sidA, $a, ['action' => 'sync', 'done' => [$today => ['lesson2']], 'xp' => 99999]);
    t('Tekrar gelen kayıt iki kez puanlanmaz, istemci XP değeri yok sayılır', ($j['xp'] ?? -1) === 20, json_encode($j['xp'] ?? null));
    [, , $j] = api($sidA, $a, ['action' => 'sync', 'done' => ['2026-01-05' => ['read', 'write']]]);
    t('Çevrimdışı biten eski tarihli etkinlik birleşir (60 XP)', ($j['xp'] ?? -1) === 60 && isset($j['history']['2026-01-05']), json_encode($j['xp'] ?? null));

    [, $htmlB] = req('GET', '/dialoworld/', null, [], $sidB);
    $b = member($htmlB);
    t('İkinci hesap ayrı üye kodu', $b !== '' && $b !== $a, $b);
    [, , $j] = api($sidB, $b, ['action' => 'view']);
    t('İkinci hesabın ilerlemesi ayrı (0 XP)', ($j['xp'] ?? -1) === 0);

    login($sidA, 202, 'Bora');
    [$s] = api($sidA, $a, ['action' => 'sync', 'done' => [$today => ['read']]]);
    t('Açık sekmede kullanıcı değişince eski koda yazma 409', $s === 409, (string) $s);
    login($sidA, 101, 'Ada');

    [, , $j] = api($sidB, $b, ['action' => 'link', 'code' => $a]);
    t('Tek taraflı istek puan erişimi vermez', count($j['friends'] ?? [1]) === 0 && count($j['pending'] ?? []) === 1);
    [, , $j] = api($sidA, $a, ['action' => 'view']);
    t('Karşı taraf isteği görür', count($j['requests'] ?? []) === 1 && count($j['friends'] ?? [1]) === 0);
    [, , $j] = api($sidA, $a, ['action' => 'link', 'code' => $b]);
    t('Karşılıklı onayla arkadaşlık', count($j['friends'] ?? []) === 1);
    [, , $j] = api($sidB, $b, ['action' => 'view']);
    t('Arkadaş yalnızca ad ve XP görür', ($j['friends'][0]['xp'] ?? -1) === 60 && !isset($j['friends'][0]['progress']) && !isset($j['friends'][0]['token']), json_encode($j['friends'][0] ?? null, JSON_UNESCAPED_UNICODE));
    [, , $j] = api($sidB, $b, ['action' => 'unlink', 'code' => $a]);
    t('Bağlantıyı kaldırınca erişim sonlanır', count($j['friends'] ?? [1]) === 0);
    [$s] = api($sidA, $a, ['action' => 'link', 'code' => $a]);
    t('Kendini ekleme reddedilir', $s === 400);
    [$s] = api($sidA, $a, ['action' => 'create']);
    t('Ortak oturumda ayrı hesap açma 403', $s === 403);

    [$s] = req('POST', '/dialoworld/api/account.php', ['action' => 'view'], ['Origin' => 'http://evil.example', 'Content-Type' => 'application/json', 'X-DW-Member' => $a], $sidA);
    t('Farklı kökenden istek 403', $s === 403);
    [$s] = req('GET', '/dialoworld/api/account.php', null, [], $sidA);
    t('GET ile API 403', $s === 403);
    [$s] = req('POST', '/dialoworld/api/account.php', null, ['Origin' => $origin, 'Content-Type' => 'text/plain', 'X-DW-Member' => $a], $sidA);
    t('JSON olmayan istek 403', $s === 403);

    [$s, , $j] = api($sidA, $a, ['kind' => 'chat', 'level' => 'A1', 'opening' => 'Welcome! What would you like to drink?', 'turns' => ['Tea, please.']], 'dialog');
    t('Yapay zekâ deneme yanıtı açıkça işaretli', $s === 200 && str_starts_with($j['reply'] ?? '', '[Deneme yanıtı]') && ($j['test'] ?? false) === true, $j['reply'] ?? (string) $s);
    [$s] = api($sidA, $a, ['kind' => 'chat', 'level' => 'Z9', 'opening' => 'x', 'turns' => ['y']], 'dialog');
    t('Geçersiz yapay zekâ isteği 400', $s === 400);
    $codes = [];
    for ($i = 0; $i < 10; $i++) { [$s] = api($sidA, $a, ['kind' => 'write', 'level' => 'A1', 'task' => 'Describe your holiday.', 'text' => 'I go to sea.'], 'dialog'); $codes[] = $s; }
    t('Yapay zekâ isteği dakikada 10 ile sınırlı (11. → 429)', end($codes) === 429, implode(',', $codes));

    login($sidA, null);
    [$s] = api($sidA, $a, ['action' => 'view']);
    t('Çıkıştan sonra açık sekme yazamaz (401)', $s === 401);
    [$s] = req('GET', '/dialoworld/', null, [], $sidA);
    t('Çıkıştan sonra sayfa 401', $s === 401);

    login($sidA, 101, 'Ada');
    [, $html3] = req('GET', '/dialoworld/', null, [], $sidA);
    [, , $j] = api($sidA, member($html3), ['action' => 'view']);
    t('Yeniden girişte aynı hesap ve ilerleme geri gelir', member($html3) === $a && ($j['xp'] ?? 0) === 60);

    // DialoLife ucu: oturumsuz ve başka kökenden istek reddedilir; status yalnızca okur
    [$s] = req('POST', '/dialoworld/api/life.php', ['action' => 'status'], ['Origin' => $origin, 'Content-Type' => 'application/json']);
    t('DialoLife: oturumsuz istek 401', $s === 401, (string) $s);
    [$s] = api($sidA, $a, ['action' => 'status'], 'life', ['Origin' => 'http://evil.example']);
    t('DialoLife: başka kökenden istek 403', $s === 403, (string) $s);
    [$s] = api($sidA, 'ffffffffff', ['action' => 'status'], 'life');
    t('DialoLife: yanlış üye kodu 409', $s === 409, (string) $s);
    t('Veritabanı web kökünün dışında', !str_starts_with(realpath(dirname($dbFile)), realpath($root)));
} finally {
    proc_terminate($proc);
    proc_close($proc);
    usleep(200000);
    foreach (glob($tmp . '/sess/*') ?: [] as $f) @unlink($f);
    @rmdir($tmp . '/sess');
    foreach (glob($tmp . '/*') ?: [] as $f) @unlink($f);
    @rmdir($tmp);
}
$failed = count(array_filter($results, fn($r) => !$r[1]));
echo count($results) - $failed . ' geçti, ' . $failed . ' kaldı' . PHP_EOL;
exit($failed ? 1 : 0);
