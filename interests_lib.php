<?php
/**
 * İlgi alanları ve sohbet konusu önerileri.
 * users.interests: virgülle ayrılmış anahtarlar (ör. "film,music").
 */

const INTERESTS = [
    'film'    => ['ico' => '🎬', 'label' => 'Film & dizi'],
    'music'   => ['ico' => '🎵', 'label' => 'Müzik'],
    'sports'  => ['ico' => '⚽', 'label' => 'Spor'],
    'games'   => ['ico' => '🎮', 'label' => 'Oyun'],
    'travel'  => ['ico' => '✈️', 'label' => 'Seyahat'],
    'food'    => ['ico' => '🍕', 'label' => 'Yemek'],
    'books'   => ['ico' => '📚', 'label' => 'Kitap'],
    'tech'    => ['ico' => '💻', 'label' => 'Teknoloji'],
    'art'     => ['ico' => '🎨', 'label' => 'Sanat'],
    'nature'  => ['ico' => '🌿', 'label' => 'Doğa'],
    'animals' => ['ico' => '🐾', 'label' => 'Hayvanlar'],
    'fashion' => ['ico' => '👗', 'label' => 'Moda'],
];

/** Konu soruları: ilgi alanına göre; A seviyeleri için kısa, B/C için daha açık uçlu */
const TOPIC_QUESTIONS = [
    'general' => [
        'easy' => ['What did you do today?', 'What is your favourite food?', 'Where do you live?', 'Do you have any brothers or sisters?', 'What do you like doing at the weekend?'],
        'hard' => ['What is something you learned recently?', 'If you could live in any city, where would it be and why?', 'What is a goal you have for this year?', 'What would your perfect day look like?'],
    ],
    'film' => [
        'easy' => ['What is your favourite film?', 'Do you like comedy films?', 'What series are you watching now?'],
        'hard' => ['Which film changed the way you think about something?', 'Do you prefer the book or the film adaptation? Why?'],
    ],
    'music' => [
        'easy' => ['What music do you like?', 'Who is your favourite singer?', 'Can you play an instrument?'],
        'hard' => ['How does music affect your mood?', 'Which concert would you love to go to, and why?'],
    ],
    'sports' => [
        'easy' => ['Do you play any sports?', 'What is your favourite team?', 'Do you like running?'],
        'hard' => ['Should children do sport every day at school? Why?', 'What is the most exciting match you have ever watched?'],
    ],
    'games' => [
        'easy' => ['What games do you play?', 'Do you play on a phone or a computer?'],
        'hard' => ['Can video games help people learn? How?', 'What makes a game really good for you?'],
    ],
    'travel' => [
        'easy' => ['Where did you go on your last holiday?', 'Do you like the sea or the mountains?'],
        'hard' => ['What is the most interesting place you have visited?', 'Would you rather travel alone or with friends? Why?'],
    ],
    'food' => [
        'easy' => ['What did you eat for breakfast?', 'Can you cook?', 'What is a typical dish from your city?'],
        'hard' => ['Describe a meal you will never forget.', 'What food from another country would you like to try?'],
    ],
    'books' => [
        'easy' => ['Do you like reading?', 'What is your favourite book?'],
        'hard' => ['Which book would you recommend to everyone, and why?', 'Do you prefer paper books or e-books?'],
    ],
    'tech' => [
        'easy' => ['What apps do you use every day?', 'Do you like your phone?'],
        'hard' => ['How will AI change our jobs?', 'Which invention would you not want to live without?'],
    ],
    'art' => [
        'easy' => ['Do you like drawing?', 'Do you go to museums?'],
        'hard' => ['What makes something "art" for you?', 'Which artist do you admire and why?'],
    ],
    'nature' => [
        'easy' => ['Do you like walking in the park?', 'What is your favourite season?'],
        'hard' => ['What can we do to protect nature in our cities?', 'Describe the most beautiful place in nature you have seen.'],
    ],
    'animals' => [
        'easy' => ['Do you have a pet?', 'What is your favourite animal?'],
        'hard' => ['Should wild animals live in zoos? Why or why not?', 'Tell me a funny story about an animal.'],
    ],
    'fashion' => [
        'easy' => ['What clothes do you like to wear?', 'What is your favourite colour?'],
        'hard' => ['Is fashion important to you? Why?', 'How has your style changed over the years?'],
    ],
];

/** @return string[] geçerli ilgi alanı anahtarları */
function parseInterests(?string $raw): array
{
    if (!$raw) return [];
    return array_values(array_intersect(array_map('trim', explode(',', $raw)), array_keys(INTERESTS)));
}

/** Ortak ilgi alanı sayısı */
function commonInterestCount(?string $a, ?string $b): int
{
    return count(array_intersect(parseInterests($a), parseInterests($b)));
}

/**
 * İki kişinin ortak ilgilerine ve seviyesine göre karışık soru listesi.
 * Ortak ilgi yoksa ikisinin ilgilerinden, o da yoksa genel sorulardan seçer.
 */
function topicSuggestions(?string $mine, ?string $theirs, string $level, int $n = 12): array
{
    $common = array_intersect(parseInterests($mine), parseInterests($theirs));
    $areas = $common ?: array_unique(array_merge(parseInterests($mine), parseInterests($theirs)));
    $areas[] = 'general';
    $band = in_array($level, ['A1', 'A2'], true) ? ['easy'] : ['easy', 'hard'];
    $out = [];
    foreach ($areas as $area) {
        foreach ($band as $b) {
            foreach (TOPIC_QUESTIONS[$area][$b] ?? [] as $q) {
                $out[] = ['q' => $q, 'area' => $area];
            }
        }
    }
    shuffle($out);
    return array_slice($out, 0, $n);
}
