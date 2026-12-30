# DialoWorld v13 · Test raporu

Tarih: 23.12.2026. Bu rapordaki sonuçların hepsi gerçekten çalıştırıldı. Çalıştırılmayan testler **denenmedi** olarak işaretlendi.

## Ortam

| Öğe | Değer |
|---|---|
| İşletim sistemi | Windows 11 Pro (10.0.26300) |
| Sunucu | XAMPP PHP 8.2, `php -S localhost:8001 -t DialoPal2`. `.htaccess` php -S altında okunmaz. |
| Tarayıcı | Claude masaüstü uygulamasının yerleşik Chromium tarayıcısı |
| Ekran boyutları | Gerçek cihaz kullanılmadı. Boyutlar `iframe` genişliğiyle ve tarayıcının mobil öykünmesiyle (375 × 812) denendi. |
| Node.js | v22.24.0 (kullanıcı onayıyla winget ile kuruldu) |
| Yapay zekâ | Canlı hizmet çağrılmadı. PHP testinde `DW_FAKE_AI=1` ile **sahte yanıt** kullanıldı; yanıt `[Deneme yanıtı]` önekiyle işaretlidir. |

## Özet

| Paket | Nasıl çalıştırılır | Sonuç |
|---|---|---|
| Birim testleri | `/dialoworld/tests/unit.html` | **63 geçti, 0 kaldı** |
| Uçtan uca testler | `/dialoworld/tests/e2e.html` | **115 geçti, 0 kaldı, 0 denenmedi** |
| Kayıtlı uçtan uca tur | Görünmez Chrome (ayrı geçici profil), gerçek fare ve klavye olayları, canlı ekran akışı → `_teslim/DialoWorld_test_kaydi.mp4` | **geçti**: 17 adım, 230 sn, saniyede 29 kare, sayfada JavaScript hatası yok |
| PHP köprüsü (HTTP) | `C:\xampp\php\php.exe dialoworld\tests\api_test.php` | **30 geçti, 0 kaldı** |
| Tek HTML, temiz klasör | aşağıda §4 | geçti |
| Birim testleri, Node | `node tests/unit.js` | **64 geçti, 0 kaldı** (ortak sipariş vaka dosyası testi yalnızca Node’da) |
| Node köprüsü (`verify.mjs`) | `node verify.mjs` | **geçti** (oturum, puan, arkadaşlık ve istek sınırı; çıkış kodu 0; bellek içi veritabanı) |
| Node sunucusu | `node server.mjs` → `http://127.0.0.1:4173/dialoworld/` | **geçti**: oda açıldı, kırık görsel yok. `js/`, `img/`, `voice/` ve kökteki MP3'ler 200; `tests/`, `.mjs` ve `.sqlite` 404. |

Uçtan uca testlerin geliştirme sırasındaki ara turlarında bulunup düzeltilen hatalar:

- Zaman diyaloğu kapanınca odak açan düğmeye dönmüyordu. Diyalog artık kapanırken odağı doğrudan geri veriyor.
- Seviye düğmeleri (A1–C2) dar ekranda 39–43 px kalıyordu. Kontrollere en az 44 × 44 px verildi.
- Gelişim kutularında etiket ile sayı aynı satıra yapışıyordu (görsel incelemede bulundu).
- Kayıtlı turda bulundu: saat seçilince harita sayfası baştan çiziliyordu. Önbellek boşken harita yaklaşık 1,6 sn boş görünüyordu. Artık yalnızca saat düğmesinin yazısı değişiyor; yeni resim arka planda yüklenince eskisinin yerine geçiyor. Yeni test: “Saat değişince harita boş kalmaz” (boş kare 0). Yeniden alınan kayıtta boş harita karesi 0.

## 1. Birim testleri (61)

**Adımlar:** sayfayı aç; testler otomatik çalışır.
**Kapsam:**

- içerik sayıları: 6 seviye, 18 ünite, 72 ders, 216 otomatik alıştırma, 48 üretim görevi, 72 sınav sorusu, 12 tarama sorusu, 48 kelime
- eski ders, ünite ve kelime kimliklerinin korunması; yeni 24 sahnenin alan, karakter ve seçenek denetimi; yeni kimliklerin eşitlemede kabulü
- 25 nesne/hedef tablosu
- karakter sıraları
- saat sınırları: 05.59 / 06.00 / 17.59 / 18.00 / 20.59 / 21.00
- dikte normalizasyonu
- ders tekrar aralıkları (10 dk → 1/3/7/14/30 gün; erken tekrar aralığı uzatmaz)
- konuşma tekrar aralıkları (14 güne kadar)
- tarama sonucu, sınav kaydı, XP ve günlük/haftalık (pazartesi) hesapları
- eşitleme birleştirme
- Türkçe/İngilizce büyük-küçük harfle arama (`LIBRARY`, `BİLET`)
- tekrar sırası
- Kiki’nin 6 × 3 adımı: boş, ilgisiz ve doğru yanıt
- yazma kontrolleri, ritim karşılaştırması

**Beklenen:** hepsi geçer. **Görülen:** 61 / 61. **Durum:** geçti.

## 2. Uçtan uca testler (94)

**Adımlar:** `e2e.html` uygulamayı `?test=1` ile bir çerçevede açar. Testler ayrı kayıt alanı (`dialoworld-test…`) kullanır ve bitince bu alanı siler. Zaman ileri alma (`sessionStorage.dwOffset`) yalnızca test kipinde çalışır.

| Alan | Test | Beklenen | Görülen | Durum |
|---|---|---|---|---|
| Harita | 5 yer işareti sırası | Lumi, Lexi, Nino, Kiki, Yuki | aynı | geçti |
| Harita | Pin karakterleri | m2, m1, m0, m3, m4 | aynı | geçti |
| Harita | Kısayollar ve üst menü rotaları | 5 + 5 doğru rota | aynı | geçti |
| Harita | 3 zaman × 6 yer | 18 doğru sahne | 18 | geçti |
| Harita | Saat seçimi yenilemede korunur | 02.webp | 02.webp | geçti |
| Erişilebilirlik | Diyalog kapanınca odak açan düğmeye döner | clock | clock | geçti |
| Erişilebilirlik | Gezinmede odak sayfa başlığına gider | H1 | H1 | geçti |
| Odalar | 25 nesne etiketi ve hedefi; her hedef bir ekran açar | 25 / 25, boş ekran yok | aynı | geçti |
| Varlıklar | 52 WebP, 63 MP3, 5 animasyon erişilebilir | tümü | 52 / 63 / 5 | geçti |
| Hata | Bozuk görsel → yer tutucu; geçersiz rota → Türkçe açıklama | ikisi | ikisi | geçti |
| Karakterler | 5 karakter, 7 hareket, doğru çizimler | 5 + 7 | aynı | geçti |
| Ses | Kullanıcı başlatmadan çalmaz, önceden indirilmez | preload=none | aynı | geçti |
| Ses | 4 hız + Durdur; echo0–12 eşleşmesi; ekran değişince durur | — | aynı | geçti |
| Ders | #lesson24 tüm akış: yanlış seçenek ipucu + 10 dk planı, doğru seçenek, boşluk, dikte (hatalı / göster / noktalama farkı yok sayılır), örnek yanıt, +20 XP, sonraki ders | — | aynı | geçti |
| Ders | Yazılan metin kalıcı saklanmaz; aynı gün ikinci bitiriş ek XP vermez | — | aynı | geçti |
| Ders | Tekrar 10 dakikadan önce görünmez, sonra görünür | — | aynı | geçti |
| Ders | 72 dersin hepsi doğru başlık, ses (48 kayıt + 24 sesli okuma düğmesi) ve bitişle açılır | 72 / 72 | 72 / 72 | geçti |
| Ders | A1 sayfası 12 ders ve 3 ünite kutusu gösterir | 12 kart · 3 ünite | aynı | geçti |
| Ders | A1 son sahnesinden (#lesson51) sonra "Sonraki ders" A2 ilk dersine (#lesson4) gider | #lesson4 | aynı | geçti |
| Sınav | 18 sınavda 72 soru; yeni A1 3. ünite sınavı 4/4 ile geçilir | 72 · A1 · 3. ünite | aynı | geçti |
| Kelime | Defterde 48 kelime; #word47 açılır | 48 · word47 | aynı | geçti |
| Tarama | Tümü doğru → C2; ilk ikili eksik → A1; B1 ikilisi eksik → B1, gerekçe yazılı, elle seçim yapılabilir | — | aynı | geçti |
| Sınav | 2/4 kaldı; yanlışlar ilgili derse bağlanır; 3/4 geçti; düşük tekrar geçişi silmez; sonraki seviye önerisi; C2’de gelişime yönlendirir; seçenekler karışır; yarım sınav baştan başlar; 48 soru | — | aynı | geçti |
| Kiki | 6 senaryo × (boş, ilgisiz, doğru) | 18 / 18 | aynı | geçti |
| Kiki | 6 senaryo ayrı XP (120); günlük listede tek konuşma; senaryo değişiminde onay; dosya kipinde rehberli mod | — | aynı | geçti |
| Görevler | 5/5 ve 100 XP; haftalık 1/7; tekrar ek XP vermez | — | aynı | geçti |
| Diğer | Bildirimler, pasaport damgaları, macera kilidi ve finali, Odam teması ve süsü, rozet eşikleri | — | aynı | geçti |
| Kelimeler | Kaydet/kaldır/filtre; arama `LIBRARY`/`BİLET`/`KÖPRÜ`; boş liste; akıllı tekrar yanlışı tutar; eşleştirme 4 çift | — | aynı | geçti |
| Kayıt | Bozuk veri silinmez, yedeklenir ve uyarı gösterilir; v12 kaydı yedeklenip taşınır | — | aynı | geçti |
| Gelişim | Dolu ve boş durum | — | aynı | geçti |
| Ekran | 320×640, 390×844, 768×1024, 1440×900, 640×320, 844×390 × 28 rota: yatay taşma yok, 44 × 44 altında kontrol yok, ≤700 px’te pinler altta 2 sütun ve 5. tam satır, oda nesnesi 76 × 72 | 0 sorun | 0 sorun | geçti |

## 3. PHP köprüsü (26)

**Adımlar:** betik geçici bir `php -S` sunucusu ve geçici bir SQLite dosyası açar. DialoPal oturumu, PHP oturum dosyaları doğrudan yazılarak taklit edilir. Bu yöntem `$_SESSION` okumasını gerçekten sınar. **DialoPal giriş formu ve MySQL bu testin dışındadır.** Geçici veri sonunda silinir.

| Test | Beklenen | Görülen | Durum |
|---|---|---|---|
| Oturumsuz `/dialoworld/` | 401 | 401 | geçti |
| Oturumlu açılış, kalıcı üye kodu | 200, aynı kod | aynı | geçti |
| Geçersiz etkinlik ve tarih ayıklanır; yinelenen kayıt ve istemci XP’si sayılmaz | 20 XP | 20 | geçti |
| Çevrimdışı eski tarihli kayıt birleşir | 60 XP | 60 | geçti |
| İki hesabın ilerlemesi ayrı | ayrı kod, 0 XP | aynı | geçti |
| Açık sekmede kullanıcı değişince yazma | 409 | 409 | geçti |
| Tek taraflı istek → karşılıklı onay → kaldırma | puan yalnızca karşılıklıda görünür | aynı | geçti |
| Arkadaş yalnızca ad ve XP görür | ilerleme/anahtar yok | aynı | geçti |
| Kendini ekleme 400; ortak oturumda hesap açma 403 | — | aynı | geçti |
| Farklı köken, GET, JSON olmayan istek | 403 | 403 | geçti |
| Yapay zekâ sahte yanıtı işaretli; geçersiz istek 400 | — | aynı | geçti |
| Yapay zekâ dakikada 10 istek | 11. istek 429 | 429 | geçti |
| Çıkıştan sonra açık sekme ve sayfa | 401 | 401 | geçti |
| Yeniden girişte aynı hesap ve ilerleme | 60 XP | 60 | geçti |
| Veritabanı web kökünün dışında | evet | evet | geçti |

Elle denetim: oturumsuz `/dialoworld/` tarayıcıda “Önce DialoPal’a giriş yap” sayfasını HTTP 401 ile gösterdi (geçti).

## 4. Tek HTML

**Adımlar:**

1. `php dialoworld\tools\build_single.php` çalıştırıldı.
2. Çıktı yalnızca kendisinin bulunduğu boş bir klasöre (`_teslim/tek-dosya-deneme/`) kopyalandı.
3. Dosya (a) yerleşik tarayıcıda yerel dosya olarak, (b) aynı boş klasörden HTTP ile açıldı.

**Görülen:**

- 14,5 MB
- 120 gömülü varlık (52 WebP + 5 animasyon + 63 MP3)
- dış `<script>` ya da `<link>` yok; HTTP ile açılışta veri adresi dışında hiçbir kaynak isteği yapılmadı
- oda, ders 24 ve hareket ekranları açıldı; görsel hatası 0
- `#speak` sesi gömülü MP3’ten çaldı (1,8 sn)

**Durum:** geçti.

## 5. Denenmeyenler

| Konu | Neden | Durum |
|---|---|---|
| Gerçek telefon/tablet (iOS Safari, Android Chrome) | Cihaz yok; yalnızca öykünme kullanıldı | denenmedi |
| Firefox, Safari | Yalnızca Chromium kullanıldı | denenmedi |
| Gerçek mikrofonla kayıt, izin reddi, ses tanıma | Testler mikrofon izni veremez. İzin reddi ve desteklenmeme mesajlarının kodu var, ama gerçek bir izin isteminde denenmedi. | denenmedi |
| Canlı yapay zekâ (OpenAI) | Anahtar yok ve ücretli hizmet; yalnızca sahte yanıt kullanıldı | denenmedi |
| DialoPal giriş formu ile gerçek oturum | Gerçek hesap bilgisi kullanılmadı; oturum dosyasıyla taklit edildi | denenmedi |
| Apache (`.htaccess` kuralları) | Yalnızca `php -S` kullanıldı | denenmedi |
| Ekran okuyucu (NVDA, VoiceOver) | Erişilebilirlik ağacı ve odak denetlendi; gerçek okuyucu kullanılmadı | denenmedi |
| Ana sitenin menüsünde DialoWorld bağlantısının görünümü | `layout.php` sözdizimi denetlendi; giriş yapılmadan menü görünmediği için ekranda bakılmadı | denenmedi |

## Giriş tanıtımı

- Uçtan uca 95/95 ve birim 45/45 testler giriş sayfası eklendikten sonra yeniden geçti.
- Yönlendirme: ilk ziyarette `giris.html`; ikinci ziyarette, test kipinde ve `#course` bağlantısında yönlendirme yok (görünmez Chrome'da denendi).
- Node sunucusu `giris.html`, `giris.css`, `js/giris.js` için 200 döndü.
- Görünmez Chrome'da gerçek fare tekerleğiyle kayıt alındı: 95 sn, sayfada JavaScript hatası yok → `_teslim/DialoWorld_giris_tanitimi_v3.mp4` (harf avı ve kutlamayla, 119 sn; özel imleç halkası kaldırıldı).

## İçerik genişletmesi (24 ders, 6 ünite, 36 kelime)

- Tarayıcı (görünmez Chrome): uçtan uca **99 geçti, 0 kaldı**; birim **48 geçti, 0 kaldı**.
- Node: `node tests/unit.js` → **48 geçti, 0 kaldı**; `node verify.mjs` → geçti (eski "bilinmeyen kimlik" örneği `lesson59` artık geçerli bir ders olduğu için `lesson72` ile değiştirildi).
- PHP köprüsü: `tests/api_test.php` → **26 geçti, 0 kaldı** (eşitleme `lesson72` örneğini ayıklıyor).
- Görsel kontrol: B1 ders sayfası (masaüstü) ve yeni sahnenin dikte adımı (390 px mobil) ekran görüntüsüyle incelendi.
- Sesli okuma düğmesinin gerçekten ses çıkardığı **denenmedi**: testler sessiz Chrome'da çalıştı. Yalnızca düğmelerin göründüğü ve dikte kontrolünün çalıştığı doğrulandı.

## Mini oyunlar ve canlı harita

- Tarayıcı (görünmez Chrome): uçtan uca **109 geçti, 0 kaldı**; birim **52 geçti, 0 kaldı**.
- Node: `node tests/unit.js` → **52 geçti, 0 kaldı**; `node verify.mjs` → geçti. PHP köprüsü: **26 geçti, 0 kaldı**.
- Yeni uçtan uca testler:
  - oyun merkezi ve Oyunlar kısayolu;
  - yağmur 10/10 ve +20 XP;
  - yanlışta doğru kelimenin gösterilmesi ve aynı gün ek XP verilmemesi;
  - tuşla seçim;
  - cümle kurmada ipucu ve Temizle;
  - 5/5 tam tur;
  - hafızada eşleşmeyen kartların kapanması ve 6 çift;
  - oda ev sahibinin selamı;
  - hareket kapalıyken doğrudan oda açılışı;
  - hareket açıkken dalış geçişi.
- Ekran boyutu denetimine `games`, `rain`, `build` ve `memory` eklendi. 6 boyutta taşma yok ve dokunma alanları 44 px veya üstü.
- Görsel kontrol (ekran görüntüsü):
  - oyun merkezi, yağmur (düşerken ve yanlış yanıtta), cümle kurma, hafıza (masaüstü ve 390 px);
  - harita ve dalış anı, kütüphane odası ve selam değişimi, kafe odası (390 px).
- **Denenmeyenler**:
  - Sesli okumanın gerçekten duyulması: testler sessiz Chrome'da çalıştı.
  - Gerçek dokunmatik cihaz: yalnızca mobil öykünme kullanıldı.

## Günlük meydan okuma, seri ve rozetler

- Tarayıcı (görünmez Chrome): uçtan uca **115 geçti, 0 kaldı**; birim **61 geçti, 0 kaldı**.
- Node: `node tests/unit.js` → **61 geçti, 0 kaldı**; `node verify.mjs` → geçti. PHP köprüsü: **26 geçti, 0 kaldı**.
- Yeni birim testleri:
  - aynı gün ve seviyede aynı set, gün değişince farklı set;
  - 6 seviye × 30 gün setlerinin geçerliliği;
  - seri kuralları: art arda, tek gün affı, iki gün kopma, 7 gün içinde ikinci affın olmaması, ay ve yıl geçişi, en iyi seri;
  - rozet hesapları;
  - `challenge` kimliğinin eşitlemede kabulü.
- Yeni uçtan uca testler:
  - seri kutusu ve 7 günlük şerit;
  - 5/5 tamamlama: +20 XP, seri 1, "İlk meydan okuma" ve "Kusursuz gün" rozetleri;
  - aynı gün tekrar açınca sonucun gösterilmesi ve pratik turunun sonucu değiştirmemesi;
  - dün atlanıp önceki gün yapıldığında serinin 2'den 3'e sürmesi (affedilen gün `~`);
  - Görevler bandı ve harita düğmesi;
  - rozet duvarının 17 rozeti ve geçmişle aynı sayıda kazanılmış rozet göstermesi.
- `challenge` rotası 6 ekran boyutunda taşma ve 44 px dokunma alanı denetimine eklendi.
- Ekran görüntüsüyle kontrol:
  - masaüstü: meydan okuma girişi, yanlış yanıt, sonuç, rozet duvarı, harita düğmesi;
  - 390 px: meydan okuma sonucu ve rozet duvarı.
  - Mobilde 7 günlük şerit sıkışıyordu; ayrı satıra alındı.
- **Bilinen sınır**: seri ve rozetler cihazdaki ve eşitlenen geçmişten hesaplanır. Günlük sonuç (`challenges`) yalnızca bu cihazda tutulur ve sunucuya gönderilmez. Bu yüzden "Kusursuz gün" rozeti yalnızca o cihazda görünür.

## Yönerge Aşama 1 · Kiki ile paket sipariş (24 Aralık 2026)

Ana sayfa → Kiki → sipariş → “to go” kaydı → ana sayfa → ikinci cihaz akışı, örnek hesaplarla iki görünmez Chrome profilinde (1366 px ve 390 px) denendi: **24 / 24 kontrol geçti**. Ayrıntı, kabul testi numaraları ve denenmeyenler için bkz. `docs/YONERGE-ASAMA1.md`.

## Yönerge Aşama 2–5 · son tur (24 Aralık 2026, akşam)

Tüm paketler Aşama 5 kodu üzerinde yeniden çalıştırıldı. Ortam: XAMPP PHP 8.2 + MariaDB, yerel test sunucusu `127.0.0.1:8012` (yapay zekâ denemeleri için `DW_FAKE_AI=1` ile `127.0.0.1:8013`), üç ayrı görünmez Chrome profili, yalnızca örnek hesaplar (ornek_b1, ornek_a1, ornek_yeni).

| Paket | Sonuç |
|---|---|
| Tarayıcı uçtan uca (e2e) | 115 / 115 |
| Tarayıcı birim | 63 / 63 |
| Node birim | 67 / 67 |
| PHP köprüsü (`api_test.php`) | 32 / 32 |
| `verify.mjs` | Geçti |
| Aşama 1 akışı (Kiki, iki cihaz) | 24 / 24 |
| Aşama 2 (plan, harita, mobil) | 24 / 24 |
| Aşama 3 (Londra yolculuğu) | 36 / 36 |
| Aşama 4 (kelime, rapor, yapay zekâ, ses) | 37 / 37 |
| Aşama 5 (Otel, Metro, pasaport, yakınlık, eşli görev) | 33 / 33 |
| Tek HTML (Otel, Londra, Metro) | 3 / 3 |

**Aşama 4 · Q9:** Zincir hâlinde çalıştırmada Q9 (zor kelime: ertele / not / arşiv) bir kez kaldı. Aynı paket hemen ardından tek başına çalıştırıldığında 37 / 37 geçti. Nedeni doğrulanmadı; olası neden zamanlama veya dakikada 60 istek sınırı.

Bu turda bulunup düzeltilen hatalar:

1. **Pasaport sayfası:** Kartlar yüklendikten sonra kendini yeniden çizerken sürekli istek atıyordu; sekme kilitleniyor, hız sınırı doluyordu.
2. **Günlük XP sınırı:** Sınır (60) dolduğunda ekranlar yine “+20 / +25 XP işlendi” yazıyordu. Artık sunucu hesaba gerçekten yazılan puanı döndürüyor; sınır dolduysa bu açıkça yazıyor (Kiki, Londra, Otel, Metro). Testi: Aşama 5 X1.
3. **Eylem adı çakışması:** Eşli görevin tıklama yönlendirmesi, kelime eşleştirme oyununun `pair0…` eylemlerini yakalıyordu. Yalnızca `#pair` sayfasıyla sınırlandı.
4. **Dokunma alanı:** Macera sayfasındaki yeni bağlantılar 43 px’ti; 44 px’e çıkarıldı.
5. **Tek HTML üretimi:** Aşama 3’ten beri bozuktu. `london.js` içindeki `'$1:$2'` dizesi PHP’de geri başvuru sayılıyordu. `preg_replace_callback` ile düzeltildi. Önceki tek HTML Londra’dan önceki sürümdü.

**Sahte ve benzetilmiş veriler:**
- Yapay zekâ yanıtları sahte (“[Deneme yanıtı]”).
- Mikrofon reddi `getUserMedia` reddettirilerek benzetildi.
- Ertesi gün tekrarı tarih değiştirilerek denendi.
- Seviye önerisi ve günlük XP sınırı için örnek hesaplara test kayıtları eklendi.
- Eşli görev için örnek hesaplar arasında geçici arkadaşlık açıldı.

Gerçek kullanıcı kayıtlarına dokunulmadı. Gerçek telefon, gerçek mikrofon ve gerçek yapay zekâ hizmeti denenmedi.
