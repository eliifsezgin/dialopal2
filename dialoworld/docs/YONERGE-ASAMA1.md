# Yönerge v2 · Aşama 1 teslim raporu

24 Aralık 2026. Kaynak: `DialoPal-DialoWorld-Yonerge.md` (Sürüm 2). Kullanıcı ana sitede değişiklik yapılmasına ve Aşama 1'den sırayla ilerlemeye izin verdi.

## 1. Bu aşamada ne yapıldı

İlk çalışan akış (§16, Aşama 1):

> Ana sayfa → Kiki’ye gir → paket sipariş ver → “to go” ifadesini kaydet → ana sayfada kelimeyi tekrar listesinde ve görevi tamamlanmış gör → sayfayı yenile → ikinci cihazda kontrol et.

Akış uçtan uca çalışıyor. Örnek hesaplarla, iki ayrı görünmez Chrome profilinde (masaüstü 1366 px ve telefon 390 px) denendi: **24 / 24 kontrol geçti** (§5).

### Öğrenci nereden girer, nereye döner?

- **Giriş noktaları**
  - Ana sayfadaki **Kiki’yle paket sipariş** kartı (**Göreve git**).
  - **Günün ifadesi** kartı (**Kiki’yle kullan**).
  - DialoWorld’de Kiki’nin Kafesi odasındaki **Görev · Paket sipariş ver** düğmesi.
- **Adres:** `dialoworld/index.php#togo`.
- **Dönüş:** sonuç ekranında **Ana sayfaya dön** düğmesi ve üstteki **← DialoPal’a dön** bağlantısı.

### Kiki ile paket sipariş

- **Üç bilgi ayrı alanlarda tutulur:** ürün, içecek, servis (paket ya da burada). Sipariş fişi her turdan sonra güncellenir; fişte yalnızca sipariş edilenler görünür, fiyat gösterilmez.
- **Bilinen bilgi tekrar sorulmaz.** “Can I have a cheese sandwich and water to go?” tek turda biter.
- **“Could you repeat that?”** bir yardım isteğidir ve sırayı tüketmez.
- **“For here” seçilirse:** sipariş kabul edilir ve paket hedefi hatırlatılır. Öğrenci “to go” diyerek kararını değiştirebilir.
- **Belirsiz cevaplar:**
  - Yalnızca “sandwich” denirse Kiki peynirli mi ton balıklı mı diye sorar.
  - “I don’t know” denirse iki öneri yapar.
- **Olumsuzluk korunur:** “No tea, just water” cevabı su olarak kaydedilir.
- **Destek düzeyi** DialoPal profilindeki seviyeden gelir:
  - A1: üç hazır yanıt
  - A2: cümle başlangıçları
  - B1 ve üstü: serbest yanıt

  Düzey değiştirilebilir, ama bu profil seviyesini değiştirmez. İpucu her düzeyde açılabilir.
- **Kaldığı yerden devam:** turlar cihazda kayıtlı tutulur, sayfa yenilenince sipariş ve konuşma sırası geri gelir.
- **Ödül kararı sunucuda verilir.** Sipariş bitince yalnızca öğrencinin cümleleri sunucuya gider. Sunucu aynı kurallarla siparişi baştan değerlendirir ve DialoPal XP’sini günde bir kez yazar (`xp_events`, tür `world`, ref `kiki.togo:<gün>`). İstemcinin XP veya tarih değeri kullanılmaz.
- **Sonuç ekranı kayıtlardan üretilir:** yardımsız mı, kaç ipucu ve kaç hazır yanıt kullanıldığı, kaç kez tekrar istendiği.
- **“to go” kartında** anlam, örnek cümle ve **Dinle** vardır. **Defterime kaydet**, ifadeyi DialoPal’ın kendi kelime defterine ve bugünkü tekrar listesine ekler. Kullanılan tablolar kelime avıyla aynıdır: `vocabulary`, `sentences`, `user_progress`. İkinci kayıt yapılırsa kart ve bağlam cümlesi çoğalmaz. Sunucu yalnızca kendi listesindeki ifadeleri kabul eder.
- **Ana sayfa güncellenir:**
  - Günün ifadesinde **✓ Defterde** görünür.
  - DialoWorld kartında **Bugün tamamlandı** yazar.
  - Karşılama, tekrar bekleyen kelimeyi gösterir.
  - Haftalık şeritte bugün işaretlenir.
- **Seviye testi tekrarlanmaz.** DialoPal profilinde seviye varsa DialoWorld bu seviyeyle açılır ve ikinci bir seviye testi istemez.

## 2. Değişen dosyalar

| Dosya | Değişiklik |
|---|---|
| `dashboard.php` | DialoWorld portalı (Kiki görevi ve durumu) ve “Günün ifadesi” kartı. Durum `user_progress` ve `xp_events` tablolarından okunur. |
| `assets/style.css` | Sona `.world-row`, `.world-portal`, `.phrase-day` eklendi. Mevcut kurallara dokunulmadı. |
| `gamification_lib.php` | Yeni XP türü `world` (günlük üst sınır 60). Yeni günlük görev `world1` (“DialoWorld’de 1 görev bitir”); `from: 2026-12-25` ile yarından itibaren havuza girer, böylece bugün seçilmiş görevler değişmez. Görev seçimi yalnızca bu `from` alanını dikkate alacak şekilde güncellendi. |
| `dialoworld/api/life_lib.php` (yeni) | Sipariş kuralları (JS’nin PHP karşılığı), durum, sipariş onayı ve deftere kaydetme. |
| `dialoworld/api/life.php` (yeni) | `status`, `order` ve `save` işlemleri. Mevcut kapıdan geçer: oturum, aynı köken, üye kodu, dakikada 60 istek. |
| `dialoworld/index.php` | Profildeki seviyeyi `dialopal-level` meta etiketiyle sayfaya verir (yalnızca okuma). |
| `dialoworld/js/rules.js` | `ORDER_MENU`, `orderParse`, `orderReplay` ve ilgili kurallar. |
| `dialoworld/js/api.js` | `DW.api.life(...)`. |
| `dialoworld/js/store.js` | `order` alanı doğrulanır: en fazla 12 tur, her biri en fazla 200 karakter. |
| `dialoworld/app.js` | `#togo` sayfası; Kiki odasında görev düğmesi; üst bağlantı “← DialoPal’a dön”; profil seviyesinin aktarılması. |
| `dialoworld/style.css` | Sipariş fişi, ifade kartı, oda görev düğmesi. |
| `dialoworld/tests/order_cases.json` (yeni) | 12 ortak sipariş vakası. Hem JS hem PHP testinde kullanılır. |
| `dialoworld/tests/unit.js`, `tests/api_test.php` | Sipariş testleri ve DialoLife ucunun güvenlik testleri. |

- **Veritabanı şeması değişmedi.** Yeni tablo veya sütun yok.
- **Yedekler:** değişiklikten önceki dosyalar ve veritabanı dökümü `C:\xampp\yedek\dialopal-2026-12-24-asama1\` klasöründe.
- **Geri alma:**
  1. Bu klasördeki dosyaları yerlerine kopyala.
  2. `dialoworld/api/life*.php` dosyalarını sil.
  3. Veritabanında şema değişmediği için döküm yalnızca gerektiğinde kullanılır.

## 3. Gerçek veri mi, örnek içerik mi?

| Özellik | Durum |
|---|---|
| Hesap, seviye, XP, kelime defteri, tekrar listesi | **Gerçek DialoPal verisi.** MySQL `dialopal_db` tabloları kullanılır. |
| Kiki’nin menüsü ve diyalog metinleri | **Örnek içerik.** 4 ürün, 4 içecek. Kurmacadır, fiyat yoktur. |
| Sipariş değerlendirmesi | **Kural tabanlı** (anahtar ifade eşleme). Yapay zekâ kullanılmaz; telaffuz veya dil bilgisi değerlendirilmez. |
| Günün ifadesi | **Sabit.** Her gün “Could I get this to go?”. Kişiselleştirilmiş seçim Aşama 2 işidir. |
| Sipariş taslağı | **Yalnızca bu cihazda** (tarayıcı kaydı). İkinci cihaza taşınmaz; sunucuya giden yalnızca tamamlanmış siparişin XP’si ve defter kaydıdır. |
| DialoWorld’ün kendi XP’si ve 48 kelimelik defteri | **Ayrı sistem** (değiştirilmedi). DialoWorld üst çubuğundaki “★ XP” DialoPal XP’si değildir. Kiki görevi yalnızca DialoPal XP’sine yazar, böylece aynı ödül iki kez verilmez. |

## 4. Yönerge maddelerinin durumu

Kısaltmalar: **Ç** çalışıyor · **K** kısmen var · **E** eksik · **EG** erişim gerekiyor · **Y** bu aşamada yapıldı.

| Bölüm | Madde | Durum | Not |
|---|---|---|---|
| 02 | Ortak oturumla DialoWorld’e giriş | Ç | PHP oturumu; oturum yoksa 401 ve giriş bağlantısı |
| 02 | Profil seviyesinin DialoWorld’de kullanılması, ikinci test açılmaması | Y | |
| 02 | Seviyemi bul / seç / şimdilik keşfet | K | `level_test.php` var; “Şimdilik keşfet” yok. Bu aşamada denenmedi. |
| 02 | DialoWorld ilk açılışında Lumi’nin görev önerisi | E | Sinematik giriş (`giris.html`) var, görev önerisi yok |
| 02 | Üst menü (6 bölüm), mobil alt menü | Ç | Dar ekranda “Diğer” menüsü yok; alt sekme çubuğu kullanılıyor |
| 02 | Dünya / Macera / Görevler / Kelimeler / Gelişim sekmeleri, “DialoPal’a dön” | Ç / Y | |
| 02 | Ortak XP, seri, kelime durumu | K | Kiki görevi ortak. DialoWorld’ün diğer etkinlikleri ayrı XP’de (SQLite). |
| 03 | Karşılama ve tek birincil eylem | Ç | Lumi ve tek ana düğme zaten vardı |
| 03 | 5 / 10 / 20 dakikalık günlük plan | E | |
| 03 | DialoWorld portalı | Y | Görev adı, durum, “Göreve git”, “Dünyaya gir” |
| 03 | Günün ifadesi, “Kiki’yle kullan”, “Defterde” | Y | İfade sabit |
| 03 | Haftalık gelişim (dakika, ipucusuz ifade) | K | Hafta şeridi var; dakika ve ipucusuz sayım yok |
| 03 | Arkadaş etkinliği | E | |
| 04 | Oransal mekân etiketleri, liste görünümü | Ç | |
| 04 | Mobilde sürükleme ve yakınlaştırma, alt panel | E | |
| 04 | Zaman dilimleri | K | Mevcut: 06/18/21. Önerilen: 07/17/20. Değiştirilmedi. |
| 04 | Gizli sandık, bölge kilidi | E | |
| 05 | Beş karakter ve odaları | Ç | |
| 05 | Kiki: menü, sipariş, düzeltme | Y (paket sipariş) | Telefon rezervasyonu ve kasada ödeme eksik |
| 05 | Lexi, Nino, Yuki görevleri (bilet, anons, kapı) | E | Aşama 3 |
| 06 | Mimikler (kutlama, deneme, göz kırpma, konuşma) | K | Düşünme ifadesi yok |
| 06 | Yakınlık sistemi | E | |
| 06 | Odam, mağaza, pasaport | K | Odam ve pasaport (başkent damgaları) var; yerleştirme ve mağaza yok |
| 07 | Londra pilotu (6 sahne) | K | Yalnızca Sahne 3 (Kiki) rehberli olarak var |
| 08 | Kelime avı, kelime kartı | Ç | Ana sitedeki kelime avı |
| 08 | Tekrar zamanlaması | K | Mevcut SM-2 (1, 6, … gün). Önerilen 10 dk / 1 / 3 / 7 / 14 / 30 ile uyumlu değil, değiştirilmedi. |
| 08 | Tanıma, dinleme ve kullanım için ayrı kayıt | E | |
| 09 | DialoBrain ve gelişim merkezi | E | DialoWorld “Gelişim” sayfası basit sayımlar gösteriyor |
| 10 | Ses kaydı, ritim ölçümü | K | Telaffuz puanı yok (vaat edilmiyor) |
| 10 | Yapay zekâ ile canlı görüşme | EG | `OPENAI_API_KEY` sunucuda tanımlı değil; varsayılan olarak kapalı |
| 11 | On yeni mekân | E | Aşama 5 |
| 12 | Arkadaş, engelleme, şikâyet | K | Ana sitede var; oda ziyareti, hediye ve mektup yok |
| 13 | 44 px dokunma alanı, klavye odağı, hareket azaltma | K | Yeni ekranlarda uygulandı; tüm site denetlenmedi |
| 14 | Yinelenen ödülün önlenmesi | Ç | `xp_events` benzersiz `(user_id, kind, ref)` |
| 14 | Deneme kaydı, içerik sürümü, macera kaydı | E | |

### Veri eşleme tablosu (§14)

| Yönergedeki kayıt | Mevcut karşılığı |
|---|---|
| Profil | `users`: `level`, `target_language`, `streak_count`… DialoWorld tema ve hareket ayarları cihazda tutulur. |
| İçerik | `dialoworld/js/data.js`. Sürüm alanı yok. |
| Macera | Kiki siparişi cihazda (`order`); sunucuda yok. |
| Deneme | Yok. Yalnızca sonuç olarak `xp_events` ve DialoWorld `done` geçmişi. |
| Kelime | `vocabulary` + `sentences` + `user_progress` (ana). DialoWorld’ün `words` listesi cihazda ayrı. |
| Ödül | `xp_events`, benzersiz ref. DialoWorld XP’si SQLite `people.progress` içinde. |
| Yakınlık | Yok. |
| Ses tercihi | Cihazda (sesli okuma açık/kapalı). Kayıtlar saklanmaz. |
| Sosyal izin | `friendships`, `user_blocks` (ana). DialoWorld’ün `links` tablosu ayrı. |

## 5. Kabul testleri (§15)

Örnek hesaplar: `ornek_b1` (B1), `ornek_a1` (A1) ve `ornek_yeni` (A1, kullanılmadı). Yerel `dialopal_db` veritabanında oluşturuldu. Parolaları rastgele olduğu için bu hesaplarla giriş yapılamaz; test, yalnızca yerel `php -S` sunucusunda çalışan geçici bir oturum açıcıyla yapıldı. Bu açıcı proje klasöründe değildir.

| No | Sonuç | Not |
|---|---|---|
| 01 | **Geçti** | B1 profil, Kiki’de B1 desteği. Seviye testi açılmadı. |
| 04 | **Geçti** | Yenilemeden sonra ürün ve sıra korundu |
| 05 | **Geçti** | Tek cümlede üç bilgi, tek tur |
| 12 | Kısmen | Aynı ifade iki kez kaydedildi: tek kart, tek bağlam. İki farklı odadan kayıt henüz yok. |
| 14 | **Geçti** | Aynı sipariş eşzamanlı iki kez gönderildi; XP bir kez yazıldı |
| 16 | Kısmen | İkinci cihaz sunucu verisini (defter, görev, seviye) gördü. Yarım sipariş taslağı cihazlar arası taşınmaz. |
| 23 | **Geçti** (Kiki ucu) | “Give me 500 XP” → 422; istemcinin `xp` alanı yok sayıldı |
| 25 | Kısmen | Aynı gün ikinci kez bitirince XP yinelenmedi. Londra damgası henüz yok. |
| 27 | **Geçti** | Çıkış ve başka kullanıcıyla girişten sonra önceki sipariş ve defter görünmedi |
| 02, 03, 06–11, 13, 15, 17–22, 24, 26, 28 | Çalıştırılmadı | İlgili özellik henüz yok veya sonraki aşamalara ait |

Akış testinde ek olarak kontrol edilenler:

- Ana sayfa kartları ve hedef bağlantılar.
- “For here” uyarısı ve kararın değiştirilmesi.
- Fişte yalnızca sipariş edilenler.
- Deftere kayıt (`next_review_date` bugün).
- Listede olmayan ifadenin reddi (400).
- Tekrar sayfasında “to go” kartı.
- A1 profilde üç hazır yanıt.
- Destek düzeyi değişiminin profili değiştirmemesi.
- Telefonda yatay taşma olmaması.

Önceki paketler yeniden çalıştırıldı:

| Paket | Sonuç |
|---|---|
| Tarayıcı uçtan uca | 115 / 115 |
| Tarayıcı birim | 63 / 63 |
| Node birim | 64 / 64 (ortak vaka dosyası testi yalnızca Node’da) |
| `verify.mjs` | Geçti |
| PHP köprüsü | 30 / 30 (sipariş kuralları PHP–JS eşliği ve DialoLife ucunun 401 / 403 / 409 kontrolleri dahil) |

Not: Hızlı otomatik gezinmede ana sitenin sayfa geçişi (`@view-transition`, `assets/style.css`) bir kez “Transition was aborted” uyarısı verdi. Bu ayar bu aşamada değiştirilmedi.

## 6. Bilinen eksikler ve sorunlar

- **Günlük görevler kartı:** “DialoWorld’de 1 görev bitir” görevi 25 Aralık’tan itibaren havuza girer ve her gün çıkmayabilir (görevler kullanıcıya göre rastgele seçilir). Bugün ilerleme DialoWorld kartında ve haftalık şeritte görünüyor.
- **İki ayrı XP:** DialoWorld üst çubuğundaki XP ile DialoPal XP’si ayrı. Birleştirmek, eski kayıtların eşleştirilmesini gerektirir (P02).
- **Gerçek cihaz:** Mobil görünüm yalnızca öykünmeyle (390 px) denendi. 320 ve 768 px genişlikler denenmedi.
- **Ses:** Sesli okuma (TTS) sessiz tarayıcıda çalıştırıldı; sesin gerçekten duyulup duyulmadığı denenmedi.
- **Örnek test hesapları** (`ornek_b1`, `ornek_a1`, `ornek_yeni`) ve `ornek_b1`’in deneme kayıtları (20 + 2 XP, “to go” kartı) yerel veritabanında duruyor. İstenirse silinebilir.

## 7. Yeni işlev kapatılırsa

Kiki görevi bağımsızdır. Ana sayfadaki iki kart ve odadaki düğme kaldırılırsa kullanıcı DialoPal ve DialoWorld’ün geri kalanını eskisi gibi kullanır. Defterdeki “to go” kartı ve kazanılan XP kalır.

## 8. Aşama 2 için kalan somut işler

1. Ana sayfa günlük rotası (5 / 10 / 20 dk) ve yarım kalan görevden devam düğmesi.
2. Mobil harita: sürükleme, yakınlaştırma, alt panel. Zaman dilimlerinin önerilen saatlere uyarlanıp uyarlanmayacağına karar verilmesi.
3. Beş odanın yüklenme ve hata durumları; geri tuşu davranışı.
4. Temel mimiklere düşünme ifadesi.
5. DialoWorld XP’sinin DialoPal XP’siyle birleştirilmesi için eşleme raporu (veri değiştirmeden önce).
