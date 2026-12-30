<?php
/*
 * SEVİYE TESTİ SORU HAVUZU — yalnızca sunucu tarafında kullanılır.
 * Hangi şıkkın doğru olduğu ('correct') tarayıcıya hiçbir zaman gönderilmez.
 * level_test.php her şıkka rastgele bir değer verir ve doğru şıkkın değerini
 * session'a yazar; puanlama level_test_process.php içinde yapılır.
 */
return [
    1 => ['text' => '"Hello, how are you?" ne anlama gelir?', 'options' => [
            ['text' => 'Merhaba, nasılsın?', 'correct' => true],
            ['text' => 'Görüşürüz', 'correct' => false],
            ['text' => 'Teşekkür ederim', 'correct' => false],
        ]],
    2 => ['text' => 'Boşluğu doldur: "She ___ to school every day."', 'options' => [
            ['text' => 'goes', 'correct' => true],
            ['text' => 'going', 'correct' => false],
            ['text' => 'gone', 'correct' => false],
        ]],
    3 => ['text' => '"Although it was raining, we went outside." cümlesinin anlamı nedir?', 'options' => [
            ['text' => 'Yağmura rağmen dışarı çıktık.', 'correct' => true],
            ['text' => 'Yağmur yağdığı için dışarı çıkmadık.', 'correct' => false],
            ['text' => 'Yağmur yağmıyordu.', 'correct' => false],
        ]],
    4 => ['text' => 'Hangi cümle dilbilgisi olarak doğru?', 'options' => [
            ['text' => 'If I had known, I would have come.', 'correct' => true],
            ['text' => 'If I would have known, I come.', 'correct' => false],
            ['text' => 'If I know, I would came.', 'correct' => false],
        ]],
    5 => ['text' => '"Procrastination" kelimesinin en yakın anlamı nedir?', 'options' => [
            ['text' => 'Bir işi erteleme', 'correct' => true],
            ['text' => 'Bir işi hızlıca bitirme', 'correct' => false],
            ['text' => 'Bir işi paylaşma', 'correct' => false],
        ]],
    6 => ['text' => '"What time is it?" ne demek?', 'options' => [
            ['text' => 'Saat kaç?', 'correct' => true],
            ['text' => 'Neredesin?', 'correct' => false],
            ['text' => 'Kaç yaşındasın?', 'correct' => false],
        ]],
    7 => ['text' => 'Boşluğu doldur: "I ___ a book right now."', 'options' => [
            ['text' => 'am reading', 'correct' => true],
            ['text' => 'read', 'correct' => false],
            ['text' => 'reads', 'correct' => false],
        ]],
    8 => ['text' => '"Cat" kelimesinin Türkçesi nedir?', 'options' => [
            ['text' => 'Kedi', 'correct' => true],
            ['text' => 'Köpek', 'correct' => false],
            ['text' => 'Kuş', 'correct' => false],
        ]],
    9 => ['text' => '"They have been living here since 2010." cümlesindeki zaman nedir?', 'options' => [
            ['text' => 'Present Perfect Continuous', 'correct' => true],
            ['text' => 'Simple Past', 'correct' => false],
            ['text' => 'Future Continuous', 'correct' => false],
        ]],
    10 => ['text' => '"Ubiquitous" kelimesinin anlamı nedir?', 'options' => [
            ['text' => 'Her yerde bulunan', 'correct' => true],
            ['text' => 'Nadir bulunan', 'correct' => false],
            ['text' => 'Görünmez', 'correct' => false],
        ]],
    11 => ['text' => 'Boşluğu doldur: "If it rains, we ___ stay home."', 'options' => [
            ['text' => 'will', 'correct' => true],
            ['text' => 'would', 'correct' => false],
            ['text' => 'would have', 'correct' => false],
        ]],
    12 => ['text' => '"Break the ice" deyiminin anlamı nedir?', 'options' => [
            ['text' => 'Ortamı yumuşatmak, buzları eritmek', 'correct' => true],
            ['text' => 'Gerçekten buz kırmak', 'correct' => false],
            ['text' => 'Çok sinirlenmek', 'correct' => false],
        ]],
    13 => ['text' => 'Boşluğu doldur: "She said she ___ finished the project the day before."', 'options' => [
            ['text' => 'had', 'correct' => true],
            ['text' => 'has', 'correct' => false],
            ['text' => 'have', 'correct' => false],
        ]],
    14 => ['text' => '"Good morning" ne anlama gelir?', 'options' => [
            ['text' => 'Günaydın', 'correct' => true],
            ['text' => 'İyi geceler', 'correct' => false],
            ['text' => 'Görüşürüz', 'correct' => false],
        ]],
    15 => ['text' => 'Boşluğu doldur: "Neither John nor his friends ___ coming."', 'options' => [
            ['text' => 'are', 'correct' => true],
            ['text' => 'is', 'correct' => false],
            ['text' => 'be', 'correct' => false],
        ]],
    16 => ['text' => '"Meticulous" kelimesinin en yakın anlamı nedir?', 'options' => [
            ['text' => 'Titiz, çok dikkatli', 'correct' => true],
            ['text' => 'Tembel', 'correct' => false],
            ['text' => 'Cömert', 'correct' => false],
        ]],
    17 => ['text' => 'Boşluğu doldur: "By the time we arrived, the movie ___ already started."', 'options' => [
            ['text' => 'had', 'correct' => true],
            ['text' => 'has', 'correct' => false],
            ['text' => 'have', 'correct' => false],
        ]],
    18 => ['text' => '"Water" kelimesinin Türkçesi nedir?', 'options' => [
            ['text' => 'Su', 'correct' => true],
            ['text' => 'Ateş', 'correct' => false],
            ['text' => 'Toprak', 'correct' => false],
        ]],
    19 => ['text' => '"Despite the difficulties, she succeeded." cümlesinin en yakın anlamı nedir?', 'options' => [
            ['text' => 'Zorluklara rağmen başardı.', 'correct' => true],
            ['text' => 'Zorluklar yüzünden başaramadı.', 'correct' => false],
            ['text' => 'Hiç zorluk yaşamadı.', 'correct' => false],
        ]],
    20 => ['text' => 'Boşluğu doldur: "I wish I ___ more time."', 'options' => [
            ['text' => 'had', 'correct' => true],
            ['text' => 'have', 'correct' => false],
            ['text' => 'having', 'correct' => false],
        ]],
    21 => ['text' => '"Thank you very much" ne demek?', 'options' => [
            ['text' => 'Çok teşekkür ederim', 'correct' => true],
            ['text' => 'Lütfen', 'correct' => false],
            ['text' => 'Özür dilerim', 'correct' => false],
        ]],
    22 => ['text' => '"Dog" kelimesinin Türkçesi nedir?', 'options' => [
            ['text' => 'Köpek', 'correct' => true],
            ['text' => 'Kedi', 'correct' => false],
            ['text' => 'At', 'correct' => false],
        ]],
    23 => ['text' => 'Boşluğu doldur: "He ___ TV every evening."', 'options' => [
            ['text' => 'watches', 'correct' => true],
            ['text' => 'watch', 'correct' => false],
            ['text' => 'watching', 'correct' => false],
        ]],
    24 => ['text' => '"See you tomorrow" ne anlama gelir?', 'options' => [
            ['text' => 'Yarın görüşürüz', 'correct' => true],
            ['text' => 'Bugün görüşürüz', 'correct' => false],
            ['text' => 'Hoşça kal, bir daha görüşmeyiz', 'correct' => false],
        ]],
    25 => ['text' => '"Apple" kelimesinin Türkçesi nedir?', 'options' => [
            ['text' => 'Elma', 'correct' => true],
            ['text' => 'Armut', 'correct' => false],
            ['text' => 'Muz', 'correct' => false],
        ]],
    26 => ['text' => 'Boşluğu doldur: "There ___ a book on the table."', 'options' => [
            ['text' => 'is', 'correct' => true],
            ['text' => 'are', 'correct' => false],
            ['text' => 'am', 'correct' => false],
        ]],
    27 => ['text' => '"How old are you?" ne demek?', 'options' => [
            ['text' => 'Kaç yaşındasın?', 'correct' => true],
            ['text' => 'Nerelisin?', 'correct' => false],
            ['text' => 'Adın ne?', 'correct' => false],
        ]],
    28 => ['text' => 'Boşluğu doldur: "My sister ___ a doctor."', 'options' => [
            ['text' => 'is', 'correct' => true],
            ['text' => 'are', 'correct' => false],
            ['text' => 'am', 'correct' => false],
        ]],
    29 => ['text' => '"House" kelimesinin Türkçesi nedir?', 'options' => [
            ['text' => 'Ev', 'correct' => true],
            ['text' => 'Araba', 'correct' => false],
            ['text' => 'Okul', 'correct' => false],
        ]],
    30 => ['text' => 'Boşluğu doldur: "We ___ to the cinema last night."', 'options' => [
            ['text' => 'went', 'correct' => true],
            ['text' => 'go', 'correct' => false],
            ['text' => 'gone', 'correct' => false],
        ]],
    31 => ['text' => '"I am hungry" ne anlama gelir?', 'options' => [
            ['text' => 'Açım', 'correct' => true],
            ['text' => 'Susadım', 'correct' => false],
            ['text' => 'Yorgunum', 'correct' => false],
        ]],
    32 => ['text' => 'Boşluğu doldur: "They ___ playing football now."', 'options' => [
            ['text' => 'are', 'correct' => true],
            ['text' => 'is', 'correct' => false],
            ['text' => 'am', 'correct' => false],
        ]],
    33 => ['text' => '"Book" kelimesinin Türkçesi nedir?', 'options' => [
            ['text' => 'Kitap', 'correct' => true],
            ['text' => 'Kalem', 'correct' => false],
            ['text' => 'Defter', 'correct' => false],
        ]],
    34 => ['text' => 'Boşluğu doldur: "Can you ___ me the salt?"', 'options' => [
            ['text' => 'pass', 'correct' => true],
            ['text' => 'passing', 'correct' => false],
            ['text' => 'passed', 'correct' => false],
        ]],
    35 => ['text' => '"What is your name?" ne demek?', 'options' => [
            ['text' => 'Adın ne?', 'correct' => true],
            ['text' => 'Kaç yaşındasın?', 'correct' => false],
            ['text' => 'Nerelisin?', 'correct' => false],
        ]],
    36 => ['text' => 'Boşluğu doldur: "I usually ___ up at seven."', 'options' => [
            ['text' => 'get', 'correct' => true],
            ['text' => 'gets', 'correct' => false],
            ['text' => 'getting', 'correct' => false],
        ]],
    37 => ['text' => '"Happy" kelimesinin Türkçesi nedir?', 'options' => [
            ['text' => 'Mutlu', 'correct' => true],
            ['text' => 'Üzgün', 'correct' => false],
            ['text' => 'Kızgın', 'correct' => false],
        ]],
    38 => ['text' => 'Boşluğu doldur: "She doesn\'t ___ coffee."', 'options' => [
            ['text' => 'like', 'correct' => true],
            ['text' => 'likes', 'correct' => false],
            ['text' => 'liking', 'correct' => false],
        ]],
    39 => ['text' => '"Where do you live?" ne demek?', 'options' => [
            ['text' => 'Nerede yaşıyorsun?', 'correct' => true],
            ['text' => 'Ne iş yapıyorsun?', 'correct' => false],
            ['text' => 'Kaç yaşındasın?', 'correct' => false],
        ]],
    40 => ['text' => 'Boşluğu doldur: "It ___ raining outside."', 'options' => [
            ['text' => 'is', 'correct' => true],
            ['text' => 'are', 'correct' => false],
            ['text' => 'am', 'correct' => false],
        ]],
    41 => ['text' => 'Boşluğu doldur: "I have ___ finished my homework."', 'options' => [
            ['text' => 'already', 'correct' => true],
            ['text' => 'yet', 'correct' => false],
            ['text' => 'still', 'correct' => false],
        ]],
    42 => ['text' => '"Look forward to" deyiminin anlamı nedir?', 'options' => [
            ['text' => 'Dört gözle beklemek', 'correct' => true],
            ['text' => 'İleriye bakmak (literal)', 'correct' => false],
            ['text' => 'Unutmak', 'correct' => false],
        ]],
    43 => ['text' => 'Boşluğu doldur: "If I ___ rich, I would travel the world."', 'options' => [
            ['text' => 'were', 'correct' => true],
            ['text' => 'am', 'correct' => false],
            ['text' => 'was', 'correct' => false],
        ]],
    44 => ['text' => '"Give up" phrasal verb\'ünün anlamı nedir?', 'options' => [
            ['text' => 'Vazgeçmek', 'correct' => true],
            ['text' => 'Vermek', 'correct' => false],
            ['text' => 'Yükseltmek', 'correct' => false],
        ]],
    45 => ['text' => 'Boşluğu doldur: "She has been working here ___ five years."', 'options' => [
            ['text' => 'for', 'correct' => true],
            ['text' => 'since', 'correct' => false],
            ['text' => 'ago', 'correct' => false],
        ]],
    46 => ['text' => '"Turn down" phrasal verb\'ünün anlamı nedir?', 'options' => [
            ['text' => 'Reddetmek', 'correct' => true],
            ['text' => 'Açmak', 'correct' => false],
            ['text' => 'Döndürmek', 'correct' => false],
        ]],
    47 => ['text' => 'Boşluğu doldur: "I ___ my keys somewhere yesterday."', 'options' => [
            ['text' => 'lost', 'correct' => true],
            ['text' => 'lose', 'correct' => false],
            ['text' => 'losing', 'correct' => false],
        ]],
    48 => ['text' => '"On the other hand" ifadesinin işlevi nedir?', 'options' => [
            ['text' => 'Karşıt bir görüş sunmak', 'correct' => true],
            ['text' => 'Aynı fikri desteklemek', 'correct' => false],
            ['text' => 'Sonuç bildirmek', 'correct' => false],
        ]],
    49 => ['text' => 'Boşluğu doldur: "You ___ smoke here, it\'s not allowed."', 'options' => [
            ['text' => 'mustn\'t', 'correct' => true],
            ['text' => 'don\'t have to', 'correct' => false],
            ['text' => 'shouldn\'t have', 'correct' => false],
        ]],
    50 => ['text' => '"Run out of" deyiminin anlamı nedir?', 'options' => [
            ['text' => 'Bir şeyin tükenmesi', 'correct' => true],
            ['text' => 'Koşarak çıkmak', 'correct' => false],
            ['text' => 'Hızlanmak', 'correct' => false],
        ]],
    51 => ['text' => 'Boşluğu doldur: "This is the book ___ I told you about."', 'options' => [
            ['text' => 'that', 'correct' => true],
            ['text' => 'who', 'correct' => false],
            ['text' => 'whom', 'correct' => false],
        ]],
    52 => ['text' => '"Make up your mind" ne anlama gelir?', 'options' => [
            ['text' => 'Karar vermek', 'correct' => true],
            ['text' => 'Aklını kaybetmek', 'correct' => false],
            ['text' => 'Hayal kurmak', 'correct' => false],
        ]],
    53 => ['text' => 'Boşluğu doldur: "I would rather ___ at home tonight."', 'options' => [
            ['text' => 'stay', 'correct' => true],
            ['text' => 'staying', 'correct' => false],
            ['text' => 'to stay', 'correct' => false],
        ]],
    54 => ['text' => '"Get along with" deyiminin anlamı nedir?', 'options' => [
            ['text' => 'Biriyle iyi geçinmek', 'correct' => true],
            ['text' => 'Biriyle tartışmak', 'correct' => false],
            ['text' => 'Birini takip etmek', 'correct' => false],
        ]],
    55 => ['text' => 'Boşluğu doldur: "The report ___ by the manager tomorrow."', 'options' => [
            ['text' => 'will be reviewed', 'correct' => true],
            ['text' => 'will review', 'correct' => false],
            ['text' => 'reviews', 'correct' => false],
        ]],
    56 => ['text' => '"Take after" phrasal verb\'ünün anlamı nedir?', 'options' => [
            ['text' => 'Birine (aile üyesine) benzemek', 'correct' => true],
            ['text' => 'Peşinden koşmak', 'correct' => false],
            ['text' => 'Bir işi devralmak', 'correct' => false],
        ]],
    57 => ['text' => 'Boşluğu doldur: "She asked me where ___ lived."', 'options' => [
            ['text' => 'I', 'correct' => true],
            ['text' => 'do I', 'correct' => false],
            ['text' => 'did I', 'correct' => false],
        ]],
    58 => ['text' => '"Bring up" phrasal verb\'ünün anlamı nedir?', 'options' => [
            ['text' => 'Bir konuyu gündeme getirmek / çocuk büyütmek', 'correct' => true],
            ['text' => 'Yukarı taşımak (literal)', 'correct' => false],
            ['text' => 'Bir şeyi satın almak', 'correct' => false],
        ]],
    59 => ['text' => 'Boşluğu doldur: "By next year, I ___ my degree."', 'options' => [
            ['text' => 'will have finished', 'correct' => true],
            ['text' => 'will finish', 'correct' => false],
            ['text' => 'finish', 'correct' => false],
        ]],
    60 => ['text' => '"Under the weather" deyiminin anlamı nedir?', 'options' => [
            ['text' => 'Kendini hasta/keyifsiz hissetmek', 'correct' => true],
            ['text' => 'Hava durumuna bakmak', 'correct' => false],
            ['text' => 'Çok mutlu olmak', 'correct' => false],
        ]],
    61 => ['text' => 'Boşluğu doldur: "Not only ___ she late, but she also forgot the documents."', 'options' => [
            ['text' => 'was', 'correct' => true],
            ['text' => 'she was', 'correct' => false],
            ['text' => 'did she', 'correct' => false],
        ]],
    62 => ['text' => '"Come across" phrasal verb\'ünün anlamı nedir?', 'options' => [
            ['text' => 'Tesadüfen karşılaşmak/bulmak', 'correct' => true],
            ['text' => 'Karşıya geçmek (literal)', 'correct' => false],
            ['text' => 'Bir şeyi reddetmek', 'correct' => false],
        ]],
    63 => ['text' => 'Boşluğu doldur: "Hardly ___ the meeting started when the fire alarm rang."', 'options' => [
            ['text' => 'had', 'correct' => true],
            ['text' => 'did', 'correct' => false],
            ['text' => 'has', 'correct' => false],
        ]],
    64 => ['text' => '"Take for granted" ifadesinin anlamı nedir?', 'options' => [
            ['text' => 'Bir şeyin kıymetini bilmemek', 'correct' => true],
            ['text' => 'Bir şeyi hemen kabul etmek', 'correct' => false],
            ['text' => 'Bir şeyi ödünç almak', 'correct' => false],
        ]],
    65 => ['text' => 'Boşluğu doldur: "The novel, ___ was published in 1990, became a bestseller."', 'options' => [
            ['text' => 'which', 'correct' => true],
            ['text' => 'that', 'correct' => false],
            ['text' => 'what', 'correct' => false],
        ]],
    66 => ['text' => '"Get over" phrasal verb\'ünün anlamı nedir?', 'options' => [
            ['text' => 'Bir şeyi (hastalık, zorluk) atlatmak', 'correct' => true],
            ['text' => 'Üzerinden geçmek (literal)', 'correct' => false],
            ['text' => 'Bir yere ulaşmak', 'correct' => false],
        ]],
    67 => ['text' => 'Boşluğu doldur: "I\'d rather you ___ that right now."', 'options' => [
            ['text' => 'didn\'t do', 'correct' => true],
            ['text' => 'don\'t do', 'correct' => false],
            ['text' => 'not do', 'correct' => false],
        ]],
    68 => ['text' => '"Beat around the bush" deyiminin anlamı nedir?', 'options' => [
            ['text' => 'Lafı dolandırmak', 'correct' => true],
            ['text' => 'Doğrudan konuşmak', 'correct' => false],
            ['text' => 'Bir bitkiyi budamak', 'correct' => false],
        ]],
    69 => ['text' => 'Boşluğu doldur: "It is essential that he ___ present at the meeting."', 'options' => [
            ['text' => 'be', 'correct' => true],
            ['text' => 'is', 'correct' => false],
            ['text' => 'was', 'correct' => false],
        ]],
    70 => ['text' => '"Call off" phrasal verb\'ünün anlamı nedir?', 'options' => [
            ['text' => 'İptal etmek', 'correct' => true],
            ['text' => 'Aramak', 'correct' => false],
            ['text' => 'Çağırmak', 'correct' => false],
        ]],
    71 => ['text' => '"Ephemeral" kelimesinin anlamı nedir?', 'options' => [
            ['text' => 'Geçici, kısa süreli', 'correct' => true],
            ['text' => 'Sonsuz', 'correct' => false],
            ['text' => 'Değerli', 'correct' => false],
        ]],
    72 => ['text' => 'Boşluğu doldur: "Rarely ___ such dedication among employees."', 'options' => [
            ['text' => 'have I seen', 'correct' => true],
            ['text' => 'I have seen', 'correct' => false],
            ['text' => 'I saw', 'correct' => false],
        ]],
    73 => ['text' => '"Pragmatic" kelimesinin anlamı nedir?', 'options' => [
            ['text' => 'Gerçekçi, pratik yaklaşan', 'correct' => true],
            ['text' => 'Hayalperest', 'correct' => false],
            ['text' => 'Duygusal', 'correct' => false],
        ]],
    74 => ['text' => 'Boşluğu doldur: "___ the weather, the event will proceed as planned."', 'options' => [
            ['text' => 'Regardless of', 'correct' => true],
            ['text' => 'Despite of', 'correct' => false],
            ['text' => 'In spite that', 'correct' => false],
        ]],
    75 => ['text' => '"Ambivalent" kelimesinin anlamı nedir?', 'options' => [
            ['text' => 'Kararsız, çelişkili duygulara sahip', 'correct' => true],
            ['text' => 'Kesin kararlı', 'correct' => false],
            ['text' => 'Kayıtsız', 'correct' => false],
        ]],
];
