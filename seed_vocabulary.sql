-- ============================================================
-- BAŞLANGIÇ KELİME LİSTESİ (İngilizce -> Türkçe, A1–C1)
-- Her seviyeden 15 kelime + her kelime için bir örnek cümle.
-- Tekrar çalıştırmak güvenlidir: var olan kelime/cümle yeniden eklenmez.
-- phpMyAdmin > dialopal_db > SQL sekmesinde çalıştır.
-- ============================================================

CREATE TEMPORARY TABLE seed_words (
    word        VARCHAR(100),
    translation VARCHAR(255),
    level       VARCHAR(10),
    category    VARCHAR(50),
    rank_no     INT,
    sentence    TEXT,
    sentence_tr TEXT
) CHARACTER SET utf8mb4;

INSERT INTO seed_words VALUES
-- A1
('hello',      'merhaba',        'A1', 'günlük',   1,  'Hello, my name is Ali.',                    'Merhaba, benim adım Ali.'),
('water',      'su',             'A1', 'yiyecek',  2,  'Can I have a glass of water?',              'Bir bardak su alabilir miyim?'),
('house',      'ev',             'A1', 'yer',      3,  'Our house is near the school.',             'Evimiz okulun yakınında.'),
('friend',     'arkadaş',        'A1', 'insanlar', 4,  'She is my best friend.',                    'O benim en iyi arkadaşım.'),
('eat',        'yemek (yemek yemek)', 'A1', 'eylem', 5, 'We eat dinner at seven.',                  'Akşam yemeğini yedide yeriz.'),
('book',       'kitap',          'A1', 'eşya',     6,  'This book is very interesting.',            'Bu kitap çok ilginç.'),
('happy',      'mutlu',          'A1', 'duygu',    7,  'I am happy today.',                         'Bugün mutluyum.'),
('big',        'büyük',          'A1', 'sıfat',    8,  'They live in a big city.',                  'Büyük bir şehirde yaşıyorlar.'),
('morning',    'sabah',          'A1', 'zaman',    9,  'I drink coffee every morning.',             'Her sabah kahve içerim.'),
('family',     'aile',           'A1', 'insanlar', 10, 'My family lives in Ankara.',                'Ailem Ankara''da yaşıyor.'),
('work',       'çalışmak; iş',   'A1', 'eylem',    11, 'My father works in a bank.',                'Babam bir bankada çalışıyor.'),
('cheap',      'ucuz',           'A1', 'sıfat',    12, 'This shirt is cheap.',                      'Bu gömlek ucuz.'),
('street',     'sokak, cadde',   'A1', 'yer',      13, 'The shop is on this street.',               'Dükkan bu sokakta.'),
('tired',      'yorgun',         'A1', 'duygu',    14, 'I am tired after work.',                    'İşten sonra yorgunum.'),
('open',       'açmak; açık',    'A1', 'eylem',    15, 'Please open the window.',                   'Lütfen pencereyi aç.'),
-- A2
('borrow',     'ödünç almak',    'A2', 'eylem',    16, 'Can I borrow your pen?',                    'Kalemini ödünç alabilir miyim?'),
('journey',    'yolculuk',       'A2', 'seyahat',  17, 'The journey took five hours.',              'Yolculuk beş saat sürdü.'),
('weather',    'hava (durumu)',  'A2', 'doğa',     18, 'The weather is lovely today.',              'Bugün hava çok güzel.'),
('decide',     'karar vermek',   'A2', 'eylem',    19, 'We decided to stay at home.',               'Evde kalmaya karar verdik.'),
('neighbour',  'komşu',          'A2', 'insanlar', 20, 'Our neighbour has a big dog.',              'Komşumuzun büyük bir köpeği var.'),
('expensive',  'pahalı',         'A2', 'sıfat',    21, 'The tickets were too expensive.',           'Biletler çok pahalıydı.'),
('remember',   'hatırlamak',     'A2', 'eylem',    22, 'I can''t remember his name.',               'Adını hatırlayamıyorum.'),
('healthy',    'sağlıklı',       'A2', 'sağlık',   23, 'Fruit is healthy food.',                    'Meyve sağlıklı bir yiyecektir.'),
('invite',     'davet etmek',    'A2', 'eylem',    24, 'She invited me to her party.',              'Beni partisine davet etti.'),
('luggage',    'bagaj, valiz',   'A2', 'seyahat',  25, 'Where can I leave my luggage?',             'Valizimi nereye bırakabilirim?'),
('quiet',      'sessiz',         'A2', 'sıfat',    26, 'The library is very quiet.',                'Kütüphane çok sessiz.'),
('arrive',     'varmak, gelmek', 'A2', 'eylem',    27, 'The train arrives at noon.',                'Tren öğlen varıyor.'),
('dangerous',  'tehlikeli',      'A2', 'sıfat',    28, 'Swimming here is dangerous.',               'Burada yüzmek tehlikeli.'),
('improve',    'geliştirmek',    'A2', 'eylem',    29, 'I want to improve my English.',             'İngilizcemi geliştirmek istiyorum.'),
('receipt',    'fiş, makbuz',    'A2', 'alışveriş',30, 'Can I have the receipt, please?',           'Fişi alabilir miyim, lütfen?'),
-- B1
('although',   '-e rağmen',      'B1', 'bağlaç',   31, 'Although it was late, we kept working.',    'Geç olmasına rağmen çalışmaya devam ettik.'),
('achieve',    'başarmak',       'B1', 'eylem',    32, 'She achieved all her goals this year.',     'Bu yıl tüm hedeflerine ulaştı.'),
('opinion',    'fikir, görüş',   'B1', 'iletişim', 33, 'In my opinion, the film was too long.',     'Bence film çok uzundu.'),
('suggest',    'önermek',        'B1', 'eylem',    34, 'I suggest taking the bus.',                 'Otobüse binmeyi öneriyorum.'),
('confident',  'kendinden emin', 'B1', 'kişilik',  35, 'He feels confident before the exam.',       'Sınavdan önce kendinden emin hissediyor.'),
('appointment','randevu',        'B1', 'günlük',   36, 'I have a doctor''s appointment at three.',  'Saat üçte doktor randevum var.'),
('reduce',     'azaltmak',       'B1', 'eylem',    37, 'We must reduce plastic waste.',             'Plastik atığı azaltmalıyız.'),
('crowded',    'kalabalık',      'B1', 'sıfat',    38, 'The bus was crowded this morning.',         'Otobüs bu sabah kalabalıktı.'),
('get used to','alışmak',        'B1', 'kalıp',    39, 'I got used to waking up early.',            'Erken kalkmaya alıştım.'),
('afford',     '(parası) yetmek','B1', 'para',     40, 'We can''t afford a new car.',               'Yeni bir arabaya paramız yetmez.'),
('complain',   'şikayet etmek',  'B1', 'eylem',    41, 'He always complains about the food.',       'Hep yemekten şikayet ediyor.'),
('increase',   'artmak; artış',  'B1', 'eylem',    42, 'Prices increased last month.',              'Geçen ay fiyatlar arttı.'),
('advice',     'tavsiye',        'B1', 'iletişim', 43, 'Can you give me some advice?',              'Bana biraz tavsiye verebilir misin?'),
('environment','çevre',          'B1', 'doğa',     44, 'We should protect the environment.',        'Çevreyi korumalıyız.'),
('give up',    'vazgeçmek',      'B1', 'kalıp',    45, 'Don''t give up on your dreams.',            'Hayallerinden vazgeçme.'),
-- B2
('procrastinate','ertelemek (işi)', 'B2', 'eylem', 46, 'I tend to procrastinate when I''m tired.',  'Yorgunken işleri erteleme eğilimindeyim.'),
('reliable',   'güvenilir',      'B2', 'kişilik',  47, 'She is a reliable colleague.',              'O güvenilir bir iş arkadaşı.'),
('consequence','sonuç (olumsuz)','B2', 'soyut',    48, 'Every decision has consequences.',          'Her kararın sonuçları vardır.'),
('negotiate',  'pazarlık etmek, müzakere etmek', 'B2', 'iş', 49, 'They negotiated a better salary.', 'Daha iyi bir maaş için pazarlık ettiler.'),
('meanwhile',  'bu arada',       'B2', 'bağlaç',   50, 'Meanwhile, the guests were arriving.',      'Bu arada misafirler geliyordu.'),
('overcome',   'üstesinden gelmek','B2','eylem',   51, 'She overcame her fear of flying.',          'Uçma korkusunun üstesinden geldi.'),
('reluctant',  'isteksiz',       'B2', 'kişilik',  52, 'He was reluctant to answer.',               'Cevap vermeye isteksizdi.'),
('take for granted','kıymetini bilmemek','B2','kalıp',53,'We often take our health for granted.',   'Sağlığımızın kıymetini çoğu zaman bilmeyiz.'),
('thorough',   'kapsamlı, titiz','B2', 'sıfat',    54, 'The report was very thorough.',             'Rapor çok kapsamlıydı.'),
('approach',   'yaklaşım; yaklaşmak','B2','soyut', 55, 'We need a different approach.',             'Farklı bir yaklaşıma ihtiyacımız var.'),
('deadline',   'son teslim tarihi','B2','iş',      56, 'The deadline is next Friday.',              'Son teslim tarihi gelecek cuma.'),
('likely',     'muhtemel',       'B2', 'sıfat',    57, 'It is likely to rain tomorrow.',            'Yarın yağmur yağması muhtemel.'),
('bring up',   'gündeme getirmek','B2','kalıp',    58, 'She brought up an important point.',        'Önemli bir noktayı gündeme getirdi.'),
('commitment', 'bağlılık, taahhüt','B2','soyut',   59, 'Learning a language takes commitment.',     'Dil öğrenmek bağlılık gerektirir.'),
('nevertheless','yine de',       'B2', 'bağlaç',   60, 'It was hard; nevertheless, we finished.',   'Zordu; yine de bitirdik.'),
-- C1
('ubiquitous', 'her yerde bulunan','C1','sıfat',   61, 'Smartphones are ubiquitous today.',         'Akıllı telefonlar bugün her yerde.'),
('meticulous', 'titiz, çok dikkatli','C1','kişilik',62,'He keeps meticulous notes.',                'Çok titiz notlar tutar.'),
('ambivalent', 'kararsız, çelişkili','C1','duygu', 63, 'She felt ambivalent about the offer.',      'Teklif konusunda kararsız hissetti.'),
('ephemeral',  'geçici, kısa ömürlü','C1','sıfat', 64, 'Fame on social media is often ephemeral.',  'Sosyal medyadaki şöhret çoğu zaman geçicidir.'),
('pragmatic',  'gerçekçi, pratik','C1','kişilik',  65, 'We need a pragmatic solution.',             'Gerçekçi bir çözüme ihtiyacımız var.'),
('scrutinize', 'dikkatle incelemek','C1','eylem',  66, 'The committee scrutinized every detail.',   'Komite her ayrıntıyı dikkatle inceledi.'),
('undermine',  'baltalamak, zayıflatmak','C1','eylem',67,'Rumours can undermine trust.',            'Söylentiler güveni zayıflatabilir.'),
('inevitable', 'kaçınılmaz',     'C1', 'sıfat',    68, 'Change is inevitable.',                     'Değişim kaçınılmazdır.'),
('beat around the bush','lafı dolandırmak','C1','deyim',69,'Stop beating around the bush.',         'Lafı dolandırmayı bırak.'),
('comprehensive','kapsamlı',     'C1', 'sıfat',    70, 'The course offers a comprehensive review.', 'Kurs kapsamlı bir tekrar sunuyor.'),
('notwithstanding','-e rağmen (resmi)','C1','bağlaç',71,'Notwithstanding the delays, the project succeeded.','Gecikmelere rağmen proje başarılı oldu.'),
('elaborate',  'ayrıntılı; detaylandırmak','C1','eylem',72,'Could you elaborate on that idea?',    'O fikri biraz açar mısın?'),
('resilient',  'dayanıklı, çabuk toparlanan','C1','kişilik',73,'Children are often very resilient.','Çocuklar genellikle çok dayanıklıdır.'),
('subtle',     'ince, belli belirsiz','C1','sıfat',74, 'There is a subtle difference between them.','Aralarında ince bir fark var.'),
('compelling', 'ikna edici, etkileyici','C1','sıfat',75,'She made a compelling argument.',        'İkna edici bir argüman sundu.');

-- Kelimeler (aynı kelime zaten varsa atlanır)
INSERT IGNORE INTO vocabulary (word, language_code, translation, translation_language_code, level, category, frequency_rank, source)
SELECT word, 'en', translation, 'tr', level, category, rank_no, 'seed' FROM seed_words;

-- Örnek cümleler (kelimenin zaten bir cümlesi varsa atlanır)
INSERT INTO sentences (word_id, sentence, translation, level)
SELECT v.id, s.sentence, s.sentence_tr, s.level
FROM seed_words s
JOIN vocabulary v ON v.word = s.word AND v.language_code = 'en' AND v.translation_language_code = 'tr'
WHERE NOT EXISTS (SELECT 1 FROM sentences x WHERE x.word_id = v.id);

DROP TEMPORARY TABLE seed_words;
