# Yönerge v2 · Aşama 2 kısa rapor

24 Aralık 2026. Kapsam: ana sayfa, mobil harita, beş oda, geri gezinme, temel mimikler.

## Yapılanlar

| Alan | Ne değişti | Veri |
|---|---|---|
| Ana sayfa · günlük rota | 5 / 10 / 20 dk seçimi. 10 dk: tekrar 2 + dinleme 3 + konuşma 4 + değerlendirme 1. Her parça ayrı başlatılır; tamamlanan işaretlenir, kalan süre güncellenir. | Gerçek: tekrar = `xp_events`, dinleme = DialoWorld eşitlemesi, konuşma = Kiki görevi veya 5 AI mesajı, değerlendirme = `user_prefs` |
| Ana sayfa · devam | Yarım kalan Kiki siparişi varsa ana düğme “Siparişe devam et · N. adımdan” olur. Yanında “Rotayı değiştir” bağlantısı. | `world_progress` |
| Ana sayfa · kartlar | Rota, DialoWorld ve günün ifadesi kartları gizlenebilir; tercih hesapta saklanır, “Gizlenen kartları göster” ile geri gelir. | `user_prefs.hidden_cards` |
| Cihazlar arası devam | Kiki taslağı her turda sunucuya yazılır. Her kayıtta rev artar; eski sekme eski rev ile yazamaz, güncel kaydı alır ve kullanıcıya söylenir. | `world_progress.rev` |
| Mobil harita | Görünüm alanı: tek parmakla kaydırma, iki parmakla veya +/− ile yakınlaştırma, “Tüm adayı göster”. Yakınlaşınca etiketler görünür. Binaya dokununca alt panel: karakter, yapılacak iş, seviye, süre, Gir. Liste haritanın altında. Görünüm ve son seçim cihazda saklanır. | Cihaz (`mapView`) |
| Geri tuşu | Önce alt paneli kapatır; odadan geri dönünce harita aynı konumda açılır. | |
| Odalar | Görsel yüklenirken durum yazısı; gelmezse düz zemin ve “Odadaki işler aşağıda” mesajı, nesneler çalışır. Haritada görsel gelmezse mekân listesi öne çıkar. | |
| Görev odağı | Ders, sınav ve görev sırasında telefonda üst menü gizlenir, “Ara ver” görünür. | |
| Mimikler | Düşünme (sunucu yanıtı beklenirken) ve dikkat (öğrenci yazarken; göz kırpma durur). Yeni tepki öncekini iptal eder. Hareket azaltıldığında çizim durur, metin geri bildirimi aynı kalır. | |

Veritabanı: iki yeni tablo (`migration_asama2.sql`); mevcut tablolara dokunulmadı. Geri alma: `migration_asama2_geri.sql`. Önceki hâl: `C:\xampp\yedek\dialopal-2026-12-24-asama2\`.

## Testler

- Aşama 2 kabul denemesi: **24 / 24 geçti** (iki cihaz; 320, 390, 768, 1440 px; görseller engelli; hareket azaltma; gece). Kapsananlar: §15 testleri 03, 16, 28 ve §04 kontrolü.
- Aşama 1 akışı yeniden: **24 / 24**.
- Tarayıcı e2e **115 / 115**. Eski bir test, mobil haritanın iki sütunlu işaret düzenini bekliyordu; yeni tasarıma göre güncellendi ve harita işaretleri 44 px'e büyütüldü.
- Birim: tarayıcıda **63 / 63**, Node'da **64 / 64**.
- `verify.mjs` geçti.
- PHP **30 / 30**.

## Bilinen eksikler

- Zaman dilimleri mevcut saatlerde kaldı (06/18/21). Önerilen 07/17/20'ye geçilmedi; ikisi de çalışıyor.
- Haftalık gelişimde dakika ve “ipucusuz hatırlanan” sayımı Aşama 4'e kaldı.
- Gerçek dokunmatik cihazda iki parmakla yakınlaştırma denenmedi; sürükleme fare olaylarıyla denendi.
