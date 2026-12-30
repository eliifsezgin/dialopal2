<?php
// Aşama 4 · kelime kartı, beceri bazlı tekrar basamakları, koç önerileri ve gelişim raporu.
// Kararlar sunucuda verilir: tekrar cevabı burada değerlendirilir, XP yüzdeye çevrilmez.
declare(strict_types=1);

const DW_LADDER = [600, 86400, 3 * 86400, 7 * 86400, 14 * 86400, 30 * 86400]; // 10 dk, 1, 3, 7, 14, 30 gün
const DW_SKILLS = ['recognize' => 'reading', 'listen' => 'listening', 'use' => 'writing'];
// Londra hatası → ilgili sözlük girdileri ve neden (Zor kelimeler bölümünde gösterilir)
const DW_HARD_FROM_LONDON = [
    'departure'   => [['boarding', 'departure'], 'Londra · biniş saatini sorarken kalkış saatini yazdın'],
    'notYet'      => [['gate'], 'Londra · bilette yazan kapı ile anonstaki kapıyı karıştırdın'],
    'oldGate'     => [['gate', 'attention'], 'Londra · anonstaki kapı değişikliğini kaçırdın'],
    'oldPlatform' => [['platform', 'instead of'], 'Londra · “instead of” ile verilen peron değişikliğini kaçırdın'],
    'leave'       => [['leave at home', 'umbrella'], 'Londra · “Leave … at home” kalıbını kaçırdın'],
    'colour'      => [['suitcase'], 'Londra · valiz rengini yanlış söyledin'],
    'number'      => [['reservation'], 'Londra · rezervasyondaki gece sayısını karıştırdın'],
];

function dw_glossary(): array
{
    static $g = null;
    if ($g === null) {
        $p = explode('/*GLOSSARY-JSON*/', (string) file_get_contents(__DIR__ . '/../js/glossary.js'));
        $g = count($p) === 3 ? json_decode($p[1], true) : null;
        if (!is_array($g)) throw new RuntimeException('Sözlük okunamadı.');
    }
    return $g;
}

function dw_gloss_by_word(string $word): ?array
{
    foreach (dw_glossary() as $k => $g) if ($g['word'] === $word) return ['key' => $k] + $g;
    return null;
}

/** Görev denemesi kaydı: gelişim raporu ve koç önerileri yalnızca bu kayıtlardan hesaplanır. */
function dw_attempt(PDO $pdo, int $uid, string $story, string $step, string $skill, ?string $topic, bool $okFirst, bool $helped): void
{
    $pdo->prepare('INSERT INTO world_attempts (user_id, story, step, skill, topic, ok_first, helped) VALUES (?, ?, ?, ?, ?, ?, ?)')
        ->execute([$uid, $story, mb_substr($step, 0, 40), $skill, $topic, $okFirst ? 1 : 0, $helped ? 1 : 0]);
}

/** Sözlükteki kelimeyi DialoPal defterine ekler; aynı anlam zaten varsa bağlam cümlesi mevcut karta eklenir. */
function dw_word_save(PDO $pdo, int $uid, $key, $own = null, ?string $reason = null): array
{
    $gl = dw_glossary();
    if (!is_string($key) || !isset($gl[$key])) return [400, ['message' => 'Bu kelime deftere eklenemez.']];
    if ($own !== null && (!is_string($own) || mb_strlen(trim($own)) < 3 || mb_strlen($own) > 200)) return [400, ['message' => 'Kendi cümlen 3–200 karakter olmalı.']];
    $g = $gl[$key];
    $level = dw_user_level($pdo, $uid) ?: 'A1';
    $pdo->beginTransaction();
    try {
        $q = $pdo->prepare("SELECT id FROM vocabulary WHERE word = ? AND language_code = 'en' AND translation_language_code = 'tr' AND (user_id IS NULL OR user_id = ?) ORDER BY user_id IS NULL ASC LIMIT 1");
        $q->execute([$g['word'], $uid]);
        $wordId = (int) ($q->fetchColumn() ?: 0);
        if (!$wordId) {
            $pdo->prepare("INSERT INTO vocabulary (word, language_code, translation, translation_language_code, level, category, source, user_id) VALUES (?, 'en', ?, 'tr', ?, 'DialoWorld', 'world', ?)")
                ->execute([$g['word'], $g['tr'], $level, $uid]);
            $wordId = (int) $pdo->lastInsertId();
        }
        $addSentence = function (string $en, string $tr) use ($pdo, $wordId, $uid, $level) {
            $q = $pdo->prepare('SELECT 1 FROM sentences WHERE word_id = ? AND sentence = ? AND (user_id IS NULL OR user_id = ?)');
            $q->execute([$wordId, $en, $uid]);
            if ($q->fetchColumn()) return false;
            $pdo->prepare('INSERT INTO sentences (word_id, sentence, translation, level, user_id) VALUES (?, ?, ?, ?, ?)')->execute([$wordId, $en, $tr, $level, $uid]);
            return true;
        };
        $addSentence($g['ex'], $g['exTr']);
        $ownAdded = $own !== null ? $addSentence(trim(strip_tags($own)), '(kendi cümlem)') : false;
        $ins = $pdo->prepare("INSERT IGNORE INTO user_progress (user_id, word_id, repetitions, ease_factor, interval_days, next_review_date) VALUES (?, ?, 0, 2.50, 0, CURDATE())");
        $ins->execute([$uid, $wordId]);
        $added = $ins->rowCount() > 0;
        $sk = $pdo->prepare("INSERT IGNORE INTO word_skill (user_id, word_id, skill, step, due_at, reason) VALUES (?, ?, ?, 0, NOW() + INTERVAL 10 MINUTE, ?)");
        foreach (array_keys(DW_SKILLS) as $s) $sk->execute([$uid, $wordId, $s, $reason]);
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }
    $rewards = $added ? awardXp($pdo, $uid, 'hunt', 2, 'world:' . $key) : [];
    return [200, ['saved' => true, 'already' => !$added, 'own' => $ownAdded, 'word_id' => $wordId,
        'rewards' => array_values(array_map(fn($x) => (string) $x['text'], $rewards))]];
}

function dw_saved_keys(PDO $pdo, int $uid): array
{
    $words = array_column(dw_glossary(), 'word');
    if (!$words) return [];
    $in = implode(',', array_fill(0, count($words), '?'));
    $q = $pdo->prepare("SELECT v.word FROM user_progress p JOIN vocabulary v ON v.id = p.word_id WHERE p.user_id = ? AND v.word IN ($in)");
    $q->execute([$uid, ...$words]);
    $have = array_flip($q->fetchAll(PDO::FETCH_COLUMN));
    $out = [];
    foreach (dw_glossary() as $k => $g) if (isset($have[$g['word']])) $out[] = $k;
    return $out;
}

/** Soru: kelimeyi tanıma (anlam seç), dinleyerek anlama (duyduğunu seç), kullanma (boşluğu doldur). */
function dw_question(array $g, string $skill, int $seed): array
{
    $gl = array_values(dw_glossary());
    $others = array_values(array_filter($gl, fn($x) => $x['word'] !== $g['word']));
    $pick = [];
    for ($i = 0; count($pick) < 2; $i++) {
        $o = $others[($seed + $i * 7) % count($others)];
        $v = $skill === 'recognize' ? $o['tr'] : $o['word'];
        if (!in_array($v, $pick, true) && $v !== ($skill === 'recognize' ? $g['tr'] : $g['word'])) $pick[] = $v;
    }
    if ($skill === 'use') return ['type' => 'blank', 'prompt' => $g['blank'], 'tr' => $g['exTr']];
    $opts = [...$pick, $skill === 'recognize' ? $g['tr'] : $g['word']];
    $rot = $seed % 3;
    $opts = array_merge(array_slice($opts, $rot), array_slice($opts, 0, $rot));
    return $skill === 'recognize' ? ['type' => 'choice', 'prompt' => $g['word'], 'options' => $opts] : ['type' => 'listen', 'say' => str_replace(' (v.)', '', $g['word']), 'options' => $opts];
}

function dw_queue(PDO $pdo, int $uid): array
{
    $q = $pdo->prepare("SELECT ws.word_id, ws.skill, ws.step, ws.last_result, v.word FROM word_skill ws JOIN vocabulary v ON v.id = ws.word_id
                        WHERE ws.user_id = ? AND ws.archived = 0 AND ws.due_at <= NOW() ORDER BY ws.due_at, ws.word_id LIMIT 30");
    $q->execute([$uid]);
    $rows = [];
    foreach ($q->fetchAll(PDO::FETCH_ASSOC) as $r) {
        $g = dw_gloss_by_word($r['word']);
        if ($g) $rows[] = $r + ['g' => $g];
    }
    // Aynı kelime peş peşe gelmesin: kelimeler arasında dönüşümlü sırala
    $byWord = [];
    foreach ($rows as $r) $byWord[$r['word_id']][] = $r;
    $order = [];
    while ($byWord) {
        foreach ($byWord as $w => &$list) {
            $order[] = array_shift($list);
            if (!$list) unset($byWord[$w]);
        }
        unset($list);
    }
    $items = array_map(fn($r) => ['word_id' => (int) $r['word_id'], 'skill' => $r['skill'], 'step' => (int) $r['step'],
        'q' => dw_question($r['g'], $r['skill'], (int) $r['word_id'] + (int) $r['step'] + strlen($r['skill']))], array_slice($order, 0, 12));
    $n = $pdo->prepare("SELECT MIN(due_at) FROM word_skill WHERE user_id = ? AND archived = 0 AND due_at > NOW()");
    $n->execute([$uid]);
    return ['items' => $items, 'next' => $n->fetchColumn() ?: null, 'hard' => dw_hard($pdo, $uid), 'suggest' => dw_suggest($pdo, $uid), 'saved' => dw_saved_keys($pdo, $uid)];
}

function dw_queue_answer(PDO $pdo, int $uid, $wordId, $skill, $answer, $hint): array
{
    if (!is_int($wordId) || !is_string($skill) || !isset(DW_SKILLS[$skill]) || !is_string($answer) || mb_strlen($answer) > 200) return [400, ['message' => 'Geçersiz tekrar cevabı.']];
    $q = $pdo->prepare('SELECT ws.step, ws.archived, ws.due_at <= NOW() AS due, v.word FROM word_skill ws JOIN vocabulary v ON v.id = ws.word_id WHERE ws.user_id = ? AND ws.word_id = ? AND ws.skill = ?');
    $q->execute([$uid, $wordId, $skill]);
    $r = $q->fetch(PDO::FETCH_ASSOC);
    if (!$r || $r['archived']) return [404, ['message' => 'Bu kart tekrar listende yok.']];
    if (!$r['due']) return [422, ['message' => 'Bu kartın zamanı henüz gelmedi.']];
    $g = dw_gloss_by_word($r['word']);
    $expect = $skill === 'recognize' ? $g['tr'] : ($skill === 'listen' ? $g['word'] : $g['ans']);
    $ok = $skill === 'use' ? dw_norm($answer) === dw_norm($expect) : $answer === $expect;
    $hint = $hint === true;
    $step = (int) $r['step'];
    if ($ok && !$hint) { $step = min($step + 1, count(DW_LADDER) - 1); $res = 'ok'; }
    elseif ($ok) { $res = 'hint'; }
    else { $res = 'wrong'; }
    $wait = $res === 'wrong' ? DW_LADDER[0] : DW_LADDER[$step];
    $pdo->prepare("UPDATE word_skill SET step = ?, due_at = NOW() + INTERVAL ? SECOND, last_result = ?, wrong_count = wrong_count + ?, hint_count = hint_count + ? WHERE user_id = ? AND word_id = ? AND skill = ?")
        ->execute([$step, $wait, $res, $res === 'wrong' ? 1 : 0, $res === 'hint' ? 1 : 0, $uid, $wordId, $skill]);
    dw_attempt($pdo, $uid, 'words', $g['key'], DW_SKILLS[$skill], 'word', $ok && !$hint, $hint);
    $explain = $ok ? null : ($skill === 'use' ? 'Doğrusu: “' . $g['ex'] . '”' : '“' . $g['word'] . '” = ' . $g['tr'] . '. Örnek: “' . $g['ex'] . '”');
    return [200, ['ok' => $ok, 'result' => $res, 'expect' => $expect, 'explain' => $explain, 'step' => $step, 'wait' => $wait]];
}

function dw_queue_manage(PDO $pdo, int $uid, string $action, $wordId, $note = null): array
{
    if (!is_int($wordId)) return [400, ['message' => 'Geçersiz kart.']];
    if ($action === 'word_postpone') {
        $pdo->prepare("UPDATE word_skill SET due_at = GREATEST(due_at, NOW()) + INTERVAL 1 DAY WHERE user_id = ? AND word_id = ?")->execute([$uid, $wordId]);
    } elseif ($action === 'word_archive' || $action === 'word_unarchive') {
        $pdo->prepare("UPDATE word_skill SET archived = ? WHERE user_id = ? AND word_id = ?")->execute([$action === 'word_archive' ? 1 : 0, $uid, $wordId]);
    } elseif ($action === 'word_note') {
        if (!is_string($note) || mb_strlen($note) > 200) return [400, ['message' => 'Not en fazla 200 karakter olabilir.']];
        $pdo->prepare("UPDATE word_skill SET note = ? WHERE user_id = ? AND word_id = ?")->execute([trim(strip_tags($note)) ?: null, $uid, $wordId]);
    }
    return [200, ['done' => true, 'hard' => dw_hard($pdo, $uid)]];
}

/** Londra hatası defterdeki bir kelimeye denk geliyorsa nedeni karta yazılır ve kart öne alınır. */
function dw_mark_hard(PDO $pdo, int $uid, ?string $why): void
{
    if (!$why || !isset(DW_HARD_FROM_LONDON[$why])) return;
    [$keys, $reason] = DW_HARD_FROM_LONDON[$why];
    $u = $pdo->prepare("UPDATE word_skill ws JOIN vocabulary v ON v.id = ws.word_id SET ws.reason = ?, ws.due_at = LEAST(ws.due_at, NOW() + INTERVAL 10 MINUTE) WHERE ws.user_id = ? AND v.word = ? AND ws.archived = 0");
    foreach ($keys as $k) $u->execute([$reason, $uid, dw_glossary()[$k]['word']]);
}

/** Zor kelimeler: hangi nedenle seçildiği ile birlikte. */
function dw_hard(PDO $pdo, int $uid): array
{
    $q = $pdo->prepare("SELECT ws.word_id, v.word, v.translation, MAX(ws.reason) reason, MAX(ws.note) note, SUM(ws.wrong_count) wrongs, SUM(ws.hint_count) hints,
                               MIN(ws.archived) archived, MIN(ws.due_at) due, GROUP_CONCAT(CASE WHEN ws.wrong_count > 0 THEN ws.skill END) skills
                        FROM word_skill ws JOIN vocabulary v ON v.id = ws.word_id WHERE ws.user_id = ?
                        GROUP BY ws.word_id, v.word, v.translation HAVING reason IS NOT NULL OR wrongs > 0 OR hints >= 2 ORDER BY archived, wrongs DESC, v.word");
    $q->execute([$uid]);
    $names = ['recognize' => 'tanıma', 'listen' => 'dinleme', 'use' => 'kullanma'];
    return array_map(function ($r) use ($names) {
        $why = $r['reason'] ?: '';
        if ((int) $r['wrongs']) $why .= ($why ? ' · ' : '') . 'Tekrarda ' . $r['wrongs'] . ' kez yanlış (' . implode(', ', array_map(fn($s) => $names[$s], array_filter(explode(',', (string) $r['skills'])))) . ')';
        elseif ((int) $r['hints'] >= 2) $why .= ($why ? ' · ' : '') . $r['hints'] . ' kez ipucuyla';
        return ['word_id' => (int) $r['word_id'], 'word' => $r['word'], 'tr' => $r['translation'], 'why' => $why, 'note' => $r['note'], 'archived' => (bool) $r['archived'], 'due' => $r['due']];
    }, $q->fetchAll(PDO::FETCH_ASSOC));
}

/** Londra hatalarından önerilen (henüz deftere eklenmemiş) kelimeler. */
function dw_suggest(PDO $pdo, int $uid): array
{
    $q = $pdo->prepare("SELECT data FROM world_progress WHERE user_id = ? AND story = 'london'");
    $q->execute([$uid]);
    $d = json_decode((string) $q->fetchColumn(), true) ?: [];
    $whys = [];
    foreach (($d['answers'] ?? []) as $a) if (!empty($a['last'])) $whys[] = $a['last'];
    if (isset($d['review']) && (int) ($d['review']['tries'] ?? 0) > 1) $whys[] = 'oldPlatform';
    $saved = array_flip(dw_saved_keys($pdo, $uid));
    $out = [];
    foreach (array_unique($whys) as $w) {
        if (!isset(DW_HARD_FROM_LONDON[$w])) continue;
        [$keys, $why] = DW_HARD_FROM_LONDON[$w];
        foreach ($keys as $k) if (!isset($saved[$k]) && !isset($out[$k])) $out[$k] = ['key' => $k, 'word' => dw_glossary()[$k]['word'], 'tr' => dw_glossary()[$k]['tr'], 'why' => $why];
    }
    return array_values($out);
}

/* ------------------------------------------------------------------ */
/* Koç önerileri ve gelişim raporu                                      */
/* ------------------------------------------------------------------ */
const DW_SKILL_TR = ['reading' => 'Okuma', 'listening' => 'Dinleme', 'writing' => 'Yazma', 'speaking' => 'Konuşma'];
const DW_STEP_TR = ['s1.pack' => 'Valiz', 's2.boarding' => 'Biniş saati', 's2.gate' => 'Bilet kapısı', 's3.order' => 'Kafe siparişi', 's4.what' => 'Anons', 's4.gate' => 'Yeni kapı',
    's5h.ask' => 'Yardım isteme', 's5h.route' => 'Tarif', 's5l.lost' => 'Kayıp bilet', 's5l.code' => 'Uçuş numarası', 's5.pass' => 'Biniş kartı', 's5.colour' => 'Valiz rengi',
    's6.res' => 'Rezervasyon', 's6.nights' => 'Gece sayısı', 'next.platform' => 'Peron anonsu', 'order' => 'Paket sipariş'];
const DW_TOPIC_TR = ['time' => 'saatler', 'gate' => 'kapı ve tabelalar', 'announcement' => 'değişiklik anonsları', 'order' => 'sipariş', 'directions' => 'yol tarifi',
    'help' => 'yardım isteme', 'objects' => 'eşyalar', 'hotel' => 'otel', 'word' => 'kelimeler', 'polite' => 'kibar kalıplar'];
const DW_STEP_TOPIC = ['s1.pack' => 'objects', 's2.boarding' => 'time', 's2.gate' => 'gate', 's3.order' => 'order', 's4.what' => 'announcement', 's4.gate' => 'announcement',
    's5h.ask' => 'help', 's5h.route' => 'directions', 's5l.lost' => 'help', 's5l.code' => 'gate', 's5.pass' => 'polite', 's5.colour' => 'objects', 's6.res' => 'hotel', 's6.nights' => 'hotel',
    'next.platform' => 'announcement'];

function dw_attempts(PDO $pdo, int $uid, ?int $days): array
{
    $q = $pdo->prepare('SELECT story, step, skill, topic, ok_first, helped, created_at FROM world_attempts WHERE user_id = ?' . ($days ? ' AND created_at >= NOW() - INTERVAL ' . $days . ' DAY' : '') . ' ORDER BY created_at DESC, id DESC');
    $q->execute([$uid]);
    return $q->fetchAll(PDO::FETCH_ASSOC);
}

function dw_coach(PDO $pdo, int $uid): array
{
    $att = dw_attempts($pdo, $uid, 30);
    $fail = fn($topic) => array_filter($att, fn($a) => $a['topic'] === $topic && !$a['ok_first']);
    $okDays = fn($topic) => count(array_unique(array_map(fn($a) => substr($a['created_at'], 0, 10), array_filter($att, fn($a) => $a['topic'] === $topic && $a['ok_first']))));
    $out = [];
    $t = count($fail('time'));
    if ($t && $okDays('time') < 2) $out[] = ['key' => 'time', 'title' => 'Biniş ve kalkış: boarding / departure', 'why' => 'Son 30 günde saat sorularında ' . $t . ' kez ilk denemede zorlandın.', 'do' => 'Önce iki kelimenin farkını bul, sonra iki boşluk doldur, sonra kendi uçuşun için bir cümle yaz.', 'link' => 'wreview', 'label' => 'Kelime tekrarına git'];
    $a = count($fail('announcement'));
    if ($a && $okDays('announcement') < 2) $out[] = ['key' => 'announcement', 'title' => 'Değişiklik anonsları: “from … to …”, “instead of”', 'why' => 'Anons dinlerken ' . $a . ' kez eski bilgiyi seçtin.', 'do' => 'Nino’nun stüdyosunda kısa bir dikte yap; her cümlede eski ve yeni bilgiyi ayrı ayrı yaz.', 'link' => 'listen', 'label' => 'Dinleme stüdyosu'];
    // Tanıyor ama kullanamıyor: açıklama isteme diyaloğu öner
    $q = $pdo->prepare("SELECT v.word FROM word_skill r JOIN word_skill u ON u.user_id = r.user_id AND u.word_id = r.word_id AND u.skill = 'use'
                        JOIN vocabulary v ON v.id = r.word_id WHERE r.user_id = ? AND r.skill = 'recognize' AND r.step >= 1 AND u.wrong_count > 0 AND r.archived = 0 LIMIT 1");
    $q->execute([$uid]);
    if ($w = $q->fetchColumn()) $out[] = ['key' => 'use', 'title' => '“' . $w . '” kelimesini tanıyorsun ama cümlede kullanmakta zorlanıyorsun', 'why' => 'Seçmeli soruda doğru, boşluk doldurmada yanlış.', 'do' => 'Kiki’den kelimeyi açıklamasını iste (“What does … mean?”), sonra kendi cümleni kur.', 'link' => 'togo', 'label' => 'Kiki’yle konuş'];
    $helped = count(array_filter($att, fn($x) => $x['helped']));
    if (count($att) >= 5 && $helped / count($att) > .5) $out[] = ['key' => 'help', 'title' => 'İpucunu bir tur geciktir', 'why' => 'Son denemelerin ' . $helped . ' / ' . count($att) . ' tanesinde ipucu kullandın.', 'do' => 'Önce kendi cevabını yaz; ancak yanlış çıkarsa ipucunu aç.', 'link' => 'london', 'label' => 'Londra görevine dön'];
    return ['enough' => count($att) >= 5 || (bool) $out, 'items' => array_slice($out, 0, 3), 'count' => count($att)];
}

function dw_report(PDO $pdo, int $uid, string $range): array
{
    $days = ['week' => 7, 'month' => 30, 'all' => null][$range] ?? 7;
    $att = dw_attempts($pdo, $uid, $days);
    $skills = [];
    foreach (DW_SKILL_TR as $sk => $name) {
        $list = array_values(array_filter($att, fn($a) => $a['skill'] === $sk));
        $n = count($list);
        $k = count(array_filter($list, fn($a) => $a['ok_first'] && !$a['helped']));
        $h = count(array_filter($list, fn($a) => $a['helped']));
        $fails = [];
        foreach ($list as $a) if (!$a['ok_first'] && $a['topic']) $fails[$a['topic']] = ($fails[$a['topic']] ?? 0) + 1;
        arsort($fails);
        $skills[] = ['skill' => $sk, 'name' => $name, 'attempts' => $n, 'alone' => $k,
            'rate' => $n ? $k . '/' . $n . ' · %' . (int) round(100 * $k / $n) : '—',
            'support' => !$n ? 'Henüz deneme yok' : ($h / $n > .5 ? 'Çoğunlukla ipucuyla' : ($h ? 'Bazen ipucuyla' : 'Yardımsız')),
            'recent' => array_map(fn($a) => ['what' => DW_STEP_TR[$a['step']] ?? (dw_glossary()[$a['step']]['word'] ?? $a['step']), 'ok' => (bool) $a['ok_first'], 'helped' => (bool) $a['helped'], 'on' => substr($a['created_at'], 0, 10)], array_slice($list, 0, 3)),
            'hard' => array_map(fn($t) => DW_TOPIC_TR[$t] ?? $t, array_slice(array_keys($fails), 0, 2)),
            'link' => ['reading' => 'london', 'listening' => 'listen', 'writing' => 'wreview', 'speaking' => 'togo'][$sk]];
    }
    // Haftalık gözlem: son 7 gün
    $week = dw_attempts($pdo, $uid, 7);
    $q = $pdo->prepare("SELECT DISTINCT DATE(created_at) FROM xp_events WHERE user_id = ? AND created_at >= NOW() - INTERVAL 7 DAY");
    $q->execute([$uid]);
    $daySet = array_flip($q->fetchAll(PDO::FETCH_COLUMN));
    foreach ($week as $a) $daySet[substr($a['created_at'], 0, 10)] = 1;
    $aloneUse = count(array_filter($week, fn($a) => in_array($a['skill'], ['speaking', 'writing'], true) && $a['ok_first'] && !$a['helped']));
    $listenHelp = count(array_filter($week, fn($a) => $a['skill'] === 'listening' && $a['helped']));
    $facts = $week || $daySet ? [count($daySet) . ' gün çalıştın.', $aloneUse . ' kez konuşma ya da yazmada ifadeyi yardım almadan kullandın.', 'Dinlerken ' . $listenHelp . ' kez metni ya da ipucunu açtın.'] : [];
    $coach = dw_coach($pdo, $uid);
    // Seviye önerisi: yalnızca bağımsız başarıya bakar, XP'ye bakmaz. Kişi kabul eder ya da erteler.
    $level = dw_user_level($pdo, $uid);
    $month = dw_attempts($pdo, $uid, 30);
    $mAlone = count(array_filter($month, fn($a) => $a['ok_first'] && !$a['helped']));
    $q = $pdo->prepare('SELECT level_defer FROM user_prefs WHERE user_id = ?');
    $q->execute([$uid]);
    $defer = (string) ($q->fetchColumn() ?: '');
    $next = $level ? (DW_LEVELS[array_search($level, DW_LEVELS, true) + 1] ?? null) : null;
    $suggest = $next && count($month) >= 20 && $mAlone / count($month) >= .85 && $defer < date('Y-m-d') ? ['from' => $level, 'to' => $next, 'basis' => $mAlone . '/' . count($month) . ' ilk deneme yardımsız doğru (son 30 gün)'] : null;
    return ['range' => $range, 'skills' => $skills, 'facts' => $facts, 'next' => $coach['items'][0] ?? null, 'coach' => $coach, 'levelSuggest' => $suggest, 'level' => $level];
}

function dw_level_choice(PDO $pdo, int $uid, string $action, $to): array
{
    if ($action === 'level_defer') {
        $pdo->prepare("INSERT INTO user_prefs (user_id, level_defer) VALUES (?, CURDATE() + INTERVAL 14 DAY) ON DUPLICATE KEY UPDATE level_defer = VALUES(level_defer)")->execute([$uid]);
        return [200, ['deferred' => true]];
    }
    $r = dw_report($pdo, $uid, 'month');
    if (!$r['levelSuggest'] || $r['levelSuggest']['to'] !== $to) return [422, ['message' => 'Şu an seviye önerisi yok.']];
    $pdo->prepare('UPDATE users SET level = ? WHERE id = ?')->execute([$to, $uid]);
    return [200, ['level' => $to]];
}
