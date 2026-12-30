<?php
/**
 * Basit argo/uygunsuz kelime filtresi.
 * NOT: Bu, temel bir kelime listesi kontrolüdür. Production için
 * daha kapsamlı ve düzenli güncellenen bir liste ya da üçüncü parti
 * bir moderasyon servisi kullanılması önerilir. Listeyi ihtiyaca göre
 * genişletebilirsin.
 */

const BANNED_WORDS = [
    // Türkçe (yaygın argo/hakaret kelimeleri, normalize edilmiş halleriyle)
    'amk', 'aq', 'oç', 'oc', 'piç', 'pic', 'yavsak', 'siktir', 'sikeyim', 'sikik',
    'ibne', 'pezevenk', 'orospu', 'gotveren', 'yarrak', 'amcik', 'kaltak', 'puşt', 'pust',

    // İngilizce (yaygın küfür/hakaret kelimeleri)
    'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'dick', 'cunt', 'whore', 'slut',
];

/**
 * Türkçe'ye özgü karakterleri sadeleştirir ve küçük harfe çevirir.
 */
function normalizeForFilter(string $text): string
{
    $map = [
        'ı' => 'i', 'İ' => 'i', 'I' => 'i',
        'ş' => 's', 'Ş' => 's',
        'ğ' => 'g', 'Ğ' => 'g',
        'ç' => 'c', 'Ç' => 'c',
        'ö' => 'o', 'Ö' => 'o',
        'ü' => 'u', 'Ü' => 'u',
    ];
    return mb_strtolower(strtr($text, $map), 'UTF-8');
}

/**
 * Metinde yasaklı kelime olup olmadığını kontrol eder.
 * Harf/rakam dışı karakterleri temizleyerek boşluklu ("s i k t i r")
 * veya noktalamalı ("a.m.k") gizleme denemelerini de yakalamaya çalışır.
 */
function containsProfanity(string $text): bool
{
    $normalized = normalizeForFilter($text);
    $words = preg_split('/[^a-z0-9]+/', $normalized, -1, PREG_SPLIT_NO_EMPTY);

    // 1) Doğrudan kelime eşleşmesi (normal yazım için)
    foreach ($words as $word) {
        if (in_array($word, BANNED_WORDS, true)) {
            return true;
        }
    }

    // 2) Gizleme denemelerine karşı: sadece art arda gelen KISA (<=2 harf)
    // parçaları birleştirip kontrol ediyoruz (örn. "s i k t i r", "a.m.k").
    // Önceki sürüm tüm mesajın ayırıcılarını kaldırıp uzun bir string
    // üzerinde substring araması yapıyordu; bu, birden fazla masum
    // kelimenin yan yana gelip yasaklı bir kelimeyi "içerecek" şekilde
    // birleşmesiyle yanlış pozitif üretebiliyordu (örn. iki ayrı kelimenin
    // sınırında tesadüfen oluşan bir alt dize). Sadece kısa parçaları
    // birleştirmek, gerçek (uzun) kelimelerin bu şekilde yanlışlıkla
    // eşleşme riskini ortadan kaldırırken, harf harf/boşluklu veya
    // noktalamayla bölünmüş gizleme denemelerini hâlâ yakalar.
    $buffer = '';
    foreach ($words as $word) {
        if (mb_strlen($word) <= 2) {
            $buffer .= $word;
            if (mb_strlen($buffer) > 20) {
                // Aşırı uzamasın diye son birkaç karaktere sıkıştır
                $buffer = mb_substr($buffer, -20);
            }
            foreach (BANNED_WORDS as $banned) {
                if (strpos($buffer, $banned) !== false) {
                    return true;
                }
            }
        } else {
            // Uzun (normal) bir kelime geldi — gizleme zinciri bozulur
            $buffer = '';
        }
    }

    return false;
}