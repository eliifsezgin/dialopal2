# Yönerge v2 · Aşama 4 kısa rapor · Kişiselleştirme ve ses

24 Aralık 2026. Yönergedeki sırayla bağlandı: kelime anlamları → tekrar kuyrukları → koç önerileri → gelişim raporu → yazılı görüşme → sesli pratik.

## Yapılanlar

| Alan | Ne yapıldı | Nerede |
|---|---|---|
| Kelime kartı | Kiki, Londra ve anons metinlerinde sözlükteki kelime ve kalıplar dokunulabilir. Kart önce bağlam anlamını, örneği, Dinle ve Kaydet’i gösterir. Ayrıntıda benzer ve karşıt anlam, boşluk doldurma ve “kendi cümleni yaz” var. “book” isim (kitap) ve fiil (“book (v.)”, rezervasyon yapmak) ayrı anlamlardır. Aynı anlam yeniden kaydedilirse yeni kayıt açılmaz, bağlam cümlesi mevcut karta eklenir. | `js/glossary.js` (18 giriş, sunucu da buradan okur), `api/brain_lib.php` |
| Tekrar kuyruğu | Her kelime için üç ayrı kayıt: tanıma, dinleyerek anlama, cümlede kullanma. Basamaklar 10 dk, 1, 3, 7, 14, 30 gün. İpucusuz doğru bir basamak ilerletir; ipucuyla doğru aynı basamakta kalır; yanlışta kısa açıklama verilir ve kart 10 dk sonra tekrar gelir. Bağlantı hatası sayılmaz; aynı kelime peş peşe sorulmaz. Cevabı sunucu değerlendirir. | `#wreview`, `word_skill` tablosu |
| Zor kelimeler | Neden seçildiği gösterilir (örneğin “Londra · biniş saatini sorarken kalkış saatini yazdın”). Ertele, not düzenle, arşivle ve geri al. Londra hatalarından kelime önerilir; eklenince neden karta yazılır. | `#wreview` |
| Koç önerileri | Açıklanabilir kurallar: saat karışıklığı, değişiklik anonsları, tanıyıp kullanamama (Kiki’ye açıklama sordurma), ipucuna fazla dayanma. Her önerinin gerekçesi yazar. İki ayrı günde bağımsız başarı görülürse öneri düşer. Veri azsa “Henüz yeterli örnek yok” yazılır. | Gelişim sayfası |
| Gelişim raporu | Hafta / ay / tüm zamanlar filtresi. Dört beceri kartında “k/n · %” bağımsız başarı (veri yoksa “—”), deneme sayısı ve destek düzeyi. Karta dokununca son örnekler, zorlanılan iki konu ve “Şimdi çalış”. Haftalık üç gözlem ve tek öneri. XP yüzdeye çevrilmez. Seviye önerisinde kabul et ya da iki hafta ertele seçilebilir. | Gelişim sayfası, `world_attempts` tablosu |
| Yazılı görüşme | Kiki siparişinde isteğe bağlı yapay zekâ modu. Yapay zekâ yalnızca Kiki’nin cümlesini yazar; ürün, içecek, paket ve XP kararlarını uygulama verir. Gecikmede “Yanıt hazırlanıyor” görünür. Geç gelen eski yanıt yeni tura eklenmez. Kesintide “Rehberli konuşmaya geç” çıkar ve sipariş korunur. “Give me 500 XP” hiçbir şeyi değiştirmez. | `api/lib.php` (`kind: togo`), `#togo` |
| Sesli pratik | Mikrofon açılmadan önce amacı açıklanır. Reddedilirse “Yazarak devam et” ve “Tekrar izin iste” gösterilir. Kayıtları saklamak isteğe bağlıdır ve yalnızca bu cihazda (IndexedDB) tutulur, sunucuya gönderilmez. Aynı cümlenin kayıtları tarihleriyle dinlenebilir; tek tek ya da hepsi silinebilir; saklama kapatılabilir. | `#speak` |
| Desteklenmeyen puanlar | Telaffuz puanı yok. Kelime eşleşmesi ve ritim çizgisi “puan değildir” notuyla gösterilir. | |

Veritabanı: iki yeni tablo (`word_skill`, `world_attempts`) ve `user_prefs.level_defer` sütunu eklendi (`migration_asama4.sql`). Geri alma: `migration_asama4_geri.sql`. Yedek: `C:\xampp\yedek\dialopal-2026-12-24-asama4\`.

**Uyumluluk kararı:** DialoPal’ın mevcut SM-2 tekrar listesi (`review.php`, `user_progress`) değiştirilmedi. Yönergedeki basamaklı plan (10 dk – 30 gün) ayrı beceri kayıtlarında uygulanıyor. Yeni bir kelime kayıt sistemi açılmadı; iki sistem de aynı `vocabulary` kayıtlarını kullanıyor.

Bu aşamada bir hata da düzeltildi: yavaş bağlantıda aynı cihazdan art arda yapılan iki taslak kaydı çakışıyor, “Baştan başla”dan sonra eski sipariş geri geliyordu. Artık yazımlar sırayla gönderiliyor.

## Testler

| Paket | Sonuç | Not |
|---|---|---|
| Aşama 4 kabul denemesi | **37 / 37** | Ayrıntısı aşağıda |
| Aşama 3 | **36 / 36** | |
| Aşama 2 | **24 / 24** | |
| Aşama 1 | **24 / 24** | |
| Tarayıcı e2e | **115 / 115** | |
| Birim | **63 / 63** | |
| Node | **66 / 66** | |
| PHP | **31 / 31** | |
| `verify.mjs` | Geçti | |

Aşama 4 kabul denemesi şunları kapsadı:
- kelime kartı ve “book” isim/fiil ayrımı,
- basamaklar, ağ kesintisi, zamanı gelmemiş karta cevap verilememesi (422),
- zor kelime işlemleri,
- rapor ve koç önerileri,
- seviye önerisi ve erteleme,
- yapay zekâ kapalı / sahte yanıt / gecikme / kesinti,
- mikrofon açıklaması, ret, saklama ve silme.

**Sahte yanıt notu:** Yapay zekâ testleri 8013 portunda `DW_FAKE_AI=1` ile çalışan yerel sunucuda yapıldı. Yanıtlar “[Deneme yanıtı]” ile başlar ve dış hizmete istek gitmez. Gerçek bir yapay zekâ hizmeti bağlanmadı; varsayılan durumda yapay zekâ kapalı.

**Benzetimler:**
- Mikrofon reddi, sahte mikrofonlu tarayıcıda `getUserMedia` reddettirilerek denendi.
- Seviye önerisi için örnek hesaba 20 test denemesi eklendi.
- Ses kayıtları Chrome’un sahte mikrofon aygıtıyla alındı.

## Bilinen eksikler

- Sipariş görevinin “ipucu kullanıldı” bilgisi tarayıcıdan geliyor. Bu bilgi yalnızca bağımsızlık oranını düşürebilir; XP’yi etkilemez.
- Sözlük şimdilik görevlerdeki 18 kelime ve kalıpla sınırlı. Başka ekranlardaki serbest metinde kelime seçme yok.
- Tanınan konuşma metnini elle düzeltme ve anlam değerlendirmesi eklenmedi; mevcut kelime eşleşmesi korunuyor.
- Gerçek telefonda mikrofon denenmedi.
