# Yönerge v2 · Aşama 5 kısa rapor · Yeni mekânlar ve sosyal öğrenme

24 Aralık 2026. Yönergenin §16 sırası izlendi: Londra rotasına bağlı Otel ve Metro → kullanım verisine göre sıradaki mekânlar → yakınlık → davetli eşli görev. Kulüp, lig ve yabancılarla eşleşme bilerek açılmadı (aşağıya bakın).

## Yapılanlar

| Alan | Ne yapıldı | Nerede |
|---|---|---|
| DialoHotel · Otel | Londra rezervasyonunun devamı (Green, 2 gece, oda 214). Öğrenci “My key card isn’t working. Could I get a new one?” der. Yalnızca şikâyet iletilirse çözüm isteme kalıbı önerilir. Oda numarası eksikse resepsiyon sorar; ilk cümlede söylendiyse yeniden sormaz. Başarıda anahtar kartı pasaporta eklenir. | `#hotel`, `js/places.js`, `api/places_lib.php` |
| DialoMetro · Ulaşım | Kurmaca hat haritası ve metin güzergâh aynı bilgiyi taşır. Tarif sıralama, yanlış hatta binince “Go back one stop”, Londra’daki kapı değişikliğinin peron değişikliğiyle tekrarı (“instead of”). Ödül şehir kartı. | `#metro` |
| Değerlendirme | Cevaplar sunucuda Londra ile aynı kurallarla değerlendirilir. Adım atlanamaz; görev bitmeden kart ve XP verilmez. İlk deneme beceri kaydına yazılır, yanlışlar zor kelime listesini besler. Kart ve XP bir kez verilir; tekrar oynamak yalnızca yeni deneme kaydeder. | |
| Pasaport | Görev kartları: dokununca şehir, tarih, deneme sayısı, öğrenilen ifadeler, “Tekrar et” ve “Görevi aç”. Eski ülke damgaları korunur. | `#passport` |
| Sıradaki mekânlar | Sinema, Alışveriş, Klinik, Mutfak, Radyo, Ofis, Park ve Gözlemevi “Hazırlanan mekânlar” listesinde. “Bunu isterim” ile sıralanır; istek geri alınabilir. Kullanım verisi (`world_attempts`) sunucudan okunabilir. Hiçbiri yarım içerikle yayımlanmadı. | Macera sayfası, `place_interest` tablosu |
| Yakınlık | Her karakterle tamamlanan farklı görev sayılır; tekrar sayıyı artırmaz, ara vermek düşürmez. İçeriği hazır olan iki basamak yayımlandı: Tanışma ve Arkadaş (3 görev, karakterden kartpostal). Yakın arkadaş ve üstü için içerik olmadığından “sonraki basamak henüz yayımlanmadı” yazar. | Odalarda, `affinity` |
| Davetli eşli görev | Yalnızca DialoPal’da kabul edilmiş, engellenmemiş arkadaşlar arasında. Biri uçuş bilgisini, diğeri terminal haritasını görür. Sorular menüden seçilir. Cevap en fazla 120 karakter; e-posta, bağlantı, uzun sayı ve argo gönderilemez (ana sitenin süzgeci kullanılır). Yanlış anlaşılmada “Could you spell that?” gösterilir. Arkadaş çevrimdışıysa sonra devam edebilir. Eş ayrılırsa yapılanlar korunur ve kalan bölümü Yuki üstlenir. Şikâyet ana sitenin neden listesiyle moderasyon kuyruğuna (`user_reports`) gider; isteğe bağlı engelleme yapılır. Engelleme sonrası davet ve eski görevler kapanır. Görev yanıtı oda, günlük, ses veya gelişim verisi taşımaz. | `#pair`, `pair_tasks` tablosu |

Veritabanı: iki yeni tablo (`pair_tasks`, `place_interest`); mevcut tablolara dokunulmadı (`migration_asama5.sql`). Geri alma: `migration_asama5_geri.sql`. Yedek: `C:\xampp\yedek\dialopal-2026-12-24-asama5\`.

## Bilerek açılmayanlar

- **Yabancılarla eşleşme, kulüp, haftalık lig, grup gizemi:** Yönergenin yayın koşuluna göre engelleme, sessize alma, şikâyet inceleme süreci ve yaşa uygun erişim kuralları doğrulanmadan açılmaz. Eşli görev yalnızca arkadaşlar arasında olduğu için ana sitenin engelleme ve şikâyet altyapısını kullanır. Sessize alma ve yaş doğrulaması bu sürümde yok; bu yüzden bu özellikler kapalı.
- **Oda ziyareti, hediye ve mektup:** Bu sürümde yok. Varsayılan olarak hiçbir oda başkasına görünmez.
- **Sekiz yeni mekânın görevleri:** Listede duruyor, oynanabilir değil. Hazırlık sırası istek verisine göre belirlenecek.

## Testler

| Paket | Sonuç | Not |
|---|---|---|
| Aşama 5 kabul denemesi | **32 / 32** | Ayrıntısı aşağıda |
| Node | **67 / 67** | Otel/Metro ortak vaka dosyası dahil |
| PHP | **32 / 32** | Aynı vakalar PHP’de |
| `verify.mjs` | Geçti | |
| Aşama 1–4 ve tarayıcı e2e/birim | Teslim raporunda | |

Aşama 5 kabul denemesi H1–H7, M1–M7, P1, I1–I2, A1–A3, S1–S11 ve L1’i kapsar.

**Test verisi:**
- Eşli görev denemesi için iki örnek hesap (ornek_b1 ve ornek_a1) arasında geçici bir arkadaşlık kaydı açıldı ve test sonunda silindi.
- Şikâyet ve engelleme kayıtları da yalnızca örnek hesaplar arasında oluşturuldu ve sıfırlama betiğiyle temizlenir.
- Gerçek kullanıcılara dokunulmadı.

**Bulunan ve düzeltilen hata:** Pasaport sayfası kartlar yüklendikten sonra yeniden çizilirken önbelleğini siliyor ve sürekli istek atıyordu. Bu, hız sınırına (dakikada 60 istek) takılmaya ve sekmenin kilitlenmesine yol açıyordu. Düzeltildi.

## Bilinen eksikler

- **Günlük XP sınırı:** DialoPal’ın günlük DialoWorld sınırı 60 XP. Aynı gün Otel, Metro ve eşli görevi bitiren kişi sınıra ulaşabilir; XP olayı kaydedilir ama puanı 0 olur. Bu mevcut bir kural ve değiştirilmedi.
- **Eşli görev güncellemesi:** Anlık değil. Karşı tarafın hamlesi “Yenile” ile görünür.
- **Otel sahnesi görseli:** Yeni bir sahne çizimi yok; mevcut onaylı oda görseli kullanılıyor.
- **Kartpostallar:** Kısa metin; görsel kartpostal yok.
- **Gerçek cihaz:** Gerçek telefonda denenmedi; mobil görünüm emülasyonla denendi.
