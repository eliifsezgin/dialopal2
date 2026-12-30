<?php
/**
 * Yerel tanıtım için tek HTML üretir: CSS, betikler, 52 WebP, 5 tanıtım animasyonu ve 63 MP3 dosyanın içine gömülür.
 * Çalıştırma:  C:\xampp\php\php.exe dialoworld\tools\build_single.php [çıktı.html]
 * Tek dosya bağımsız modda çalışır (sunucu, arkadaşlık ve yapay zekâ yoktur). Kayıtlar tarayıcıda dosya adresine göre tutulur.
 */
declare(strict_types=1);
$src = dirname(__DIR__);
$out = $argv[1] ?? dirname($src) . DIRECTORY_SEPARATOR . '_teslim' . DIRECTORY_SEPARATOR . 'DialoWorld-v13-tek.html';
@mkdir(dirname($out), 0777, true);

$assets = [];
$add = function (string $rel, string $mime) use ($src, &$assets) {
    $path = $src . '/' . $rel;
    if (!is_file($path)) {
        fwrite(STDERR, "Eksik dosya: $rel\n");
        exit(1);
    }
    $assets[$rel] = 'data:' . $mime . ';base64,' . base64_encode(file_get_contents($path));
};
foreach (glob($src . '/img/*.webp') as $f) $add('img/' . basename($f), 'image/webp');
foreach (glob($src . '/animations/*.webp') as $f) $add('animations/' . basename($f), 'image/webp');
foreach (glob($src . '/voice/*.mp3') as $f) $add('voice/' . basename($f), 'audio/mpeg');
foreach (glob($src . '/*.mp3') as $f) $add(basename($f), 'audio/mpeg');

$counts = ['img' => 0, 'animations' => 0, 'mp3' => 0];
foreach (array_keys($assets) as $k) {
    if (str_starts_with($k, 'img/')) $counts['img']++;
    elseif (str_starts_with($k, 'animations/')) $counts['animations']++;
    else $counts['mp3']++;
}
if ($counts['img'] !== 52 || $counts['animations'] !== 5 || $counts['mp3'] !== 63) {
    fwrite(STDERR, 'Beklenmeyen varlık sayısı: ' . json_encode($counts) . "\n");
    exit(1);
}

$html = file_get_contents($src . '/index.html');
$css = file_get_contents($src . '/style.css');
$html = str_replace('<link rel="preload" as="image" href="img/m2.webp">' . "\n", '', $html);
$html = str_replace('<link rel="stylesheet" href="style.css">', "<style>\n" . $css . "\n</style>", $html);
$scripts = ['js/data.js', 'js/rules.js', 'js/store.js', 'js/api.js', 'js/media.js', 'js/london.js', 'js/places.js', 'js/glossary.js', 'motion.js', 'app.js'];
$inline = '<script>window.DW_ASSETS=' . json_encode($assets, JSON_UNESCAPED_SLASHES) . ";</script>\n";
foreach ($scripts as $s) {
    $code = file_get_contents($src . '/' . $s);
    $code = str_replace('</script', '<\/script', $code);
    $inline .= "<script>/* $s */\n" . $code . "\n</script>\n";
}
// Geri çağırma kullanılır: kodda geçen "$1" gibi dizeler (london.js) geri başvuru sayılmasın.
$html = preg_replace_callback('#(<script src="[^"]+"></script>\s*)+#', fn() => $inline, $html, 1);
if (preg_match('#<script src=|href="style\.css"#', $html)) {
    fwrite(STDERR, "Dış dosya bağlantısı kaldı.\n");
    exit(1);
}
$html = str_replace('<title>DialoWorld • DialoPal</title>', '<title>DialoWorld • DialoPal (tek dosya)</title>', $html);
file_put_contents($out, $html);
printf("Yazıldı: %s\n%.1f MB · %d WebP, %d animasyon, %d MP3 gömülü\n", $out, filesize($out) / 1048576, $counts['img'], $counts['animations'], $counts['mp3']);
