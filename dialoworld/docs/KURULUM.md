# DialoWorld v13 · Kurulum, DialoPal entegrasyonu ve veri taşıma

DialoWorld, DialoPal’ın ayrı öğrenme alanıdır. Bu sürüm v12 prototipinin içeriğini ve görsellerini aynen korur. Kod veri, kural, kayıt, ses, sunucu ve görünüm dosyalarına ayrıldı. DialoPal’ın PHP oturumuna bağlanan bir köprü eklendi.

## 1. Üç çalışma biçimi

| Biçim | Nasıl açılır | Kimlik | Sunucu özellikleri |
|---|---|---|---|
| **DialoPal içinde (önerilen)** | `http://localhost:8000/dialoworld/` (PHP) | DialoPal oturumu (`$_SESSION['user_id']`) | Eşitleme, karşılıklı arkadaşlık, isteğe bağlı yapay zekâ |
| **Bağımsız Node sunucusu** | `dialoworld` klasöründe `node server.mjs` → `http://127.0.0.1:4173/dialoworld/` | Cihaz hesabı (gizli anahtar) | Eşitleme, arkadaşlık, isteğe bağlı yapay zekâ |
| **Tek dosya / doğrudan** | `index.html` veya `DialoWorld-v13-tek.html` dosyasını aç | Yok (yalnızca tarayıcı) | Yok; açıklama gösterilir |

Rehberli dersler, sınavlar, Kiki’nin rehberli modu, ses örnekleri ve kayıt her üç biçimde çalışır.

## 2. DialoPal’a bağlama (PHP / XAMPP)

DialoPal PHP 8.2 ile çalıştığı için bağlantı Node yerine PHP ile kuruldu. Ek paket gerekmez; XAMPP’teki `pdo_sqlite` ve `curl` eklentileri yeterlidir.

1. `dialoworld/` klasörü DialoPal kökünde durur (`DialoPal2/dialoworld`). Site `/dialoworld/` adresinden açılır.
2. Ana menü bağlantısı `layout.php` içindeki `NAV_ITEMS` listesine eklendi:
   `'world' => ['href' => 'dialoworld/', 'label' => 'DialoWorld']` (simgesi `ICONS['world']`). Ana sitede başka dosya değiştirilmedi.
3. `dialoworld/index.php` DialoPal oturumunu okur:
   - Oturum yoksa **401** ve “Önce DialoPal’a giriş yap” sayfası gösterilir.
   - Oturum varsa kullanıcıya kalıcı bir üye kodu atanır: `sha256("dialopal:" + user_id)` → `members` tablosu. Bu kod sayfaya `<meta name="dialopal-member">` ile eklenir. Görünen ad `$_SESSION['username']` değeridir.
4. API uçları: `dialoworld/api/account.php` ve `dialoworld/api/dialog.php`. İstemci adresleri `<meta name="dialoworld-api" content="api/{name}.php">` ile öğrenir. Node sürümü aynı istemciyle `api/account` ve `api/dialog` kullanır.
5. Her API isteğinde şu kontroller yapılır:
   - aynı köken (`Origin` = `Host`)
   - `Content-Type: application/json`
   - geçerli DialoPal oturumu (yoksa **401**)
   - sekmenin üye kodu ile oturumun eşleşmesi (yoksa **409**)
   - dakikalık istek sınırı (hesap 100, yapay zekâ 10; aşılırsa **429**)
6. Çıkışta (`logout.php` oturumu siler) açık DialoWorld sekmeleri 401 alır. Başka kullanıcıyla girilmişse 409 alır. Sekme bunu görünce kayıt yapmayı bırakır ve “Oturum değişti” uyarısı gösterir. Sekme görünür olduğunda oturum yeniden denetlenir.

> Apache (XAMPP) için `dialoworld/.htaccess` şunları kapatır:
> - `.mjs`, `.md` ve `.sqlite` dosyaları
> - `tests/`, `tools/` ve `docs/` klasörleri
> - `api/lib.php`
>
> `php -S` .htaccess okumaz. Bu dosyalar gizli bilgi içermez, ama canlı sunucuda Apache veya eşdeğer kurallar kullanılmalıdır.

### Gerçek siteye geçmeden önce yapılması gerekenler (bu teslimde yapılmadı)

- **HTTPS** kullan. Oturum çerezinde `Secure`, `HttpOnly` ve `SameSite=Lax` ayarlarını doğrula.
- Askıya alınmış (`is_active=0`) veya kısıtlanmış kullanıcıların oturumu DialoWorld’de ayrıca denetlenmiyor. Gerekirse `dw_session_user()` içine `users` sorgusu ekle.
- Puanlar istemcide hesaplanıyor. Sunucu yalnızca etkinlik kimliğini ve tarihi doğruluyor. Rekabetçi sıralama açılacaksa ders sonuçlarını sunucuda doğrula.
- SQLite yedekleme ve geri yükleme (bkz. §5), günlük kayıtları ve saklama sürelerini belirle.
- Bağımsız güvenlik denetimi yapılmadı.

## 3. Ortam değişkenleri

Gizli değerleri koda, `.htaccess` dosyasına, uygulama paketine veya günlüklere yazma. Örnek dosya: `docs/ornek.env` (gizli değer içermez).

| Değişken | Varsayılan | Açıklama |
|---|---|---|
| `DIALO_DB` | `<DialoPal2’nin bir üstü>/dialoworld-data/dialoworld.sqlite` | SQLite dosyası. **Web kökünün dışında olmalı**; içindeyse PHP köprüsü çalışmayı reddeder. |
| `OPENAI_API_KEY` | tanımsız → yapay zekâ **kapalı** | Yalnızca sunucu ortamında. İstemci asla görmez. |
| `OPENAI_MODEL` | `gpt-6-luna` | İsteğe bağlı. gpt-4.1-mini 14 Ocak 2027’de kapanıyor; eski değeri kullanma. |
| `DW_FAKE_AI` | tanımsız | **Yalnızca test.** `1` olursa dış hizmete gidilmez, `[Deneme yanıtı]` döner. |

Ortam değişkenleri şöyle tanımlanır:

- **php -S (geliştirme):** PowerShell’de sunucuyu başlatmadan önce `$env:DIALO_DB = 'C:\dialoworld-data\dialoworld.sqlite'` yaz.
- **Apache:** `httpd-vhosts.conf` içinde `SetEnv DIALO_DB "C:/dialoworld-data/dialoworld.sqlite"` kullan. Bu dosya web kökünün dışındadır.
- **Node:** `$env:DIALO_DB='...'; node server.mjs`. Node sürümünde `DIALO_DB` tanımlı değilse veritabanı çalışma klasörüne `dialoworld.sqlite` adıyla yazılır (v12 davranışı). Sunucu bu dosyayı dışarıya sunmaz, ama yine de her zaman `DIALO_DB` ile web kökünün dışını göster.

Yapay zekâ açıldığında gönderilen veriler:

- **Kiki:** öğrenci modu açtığında açılış sorusu, seviye ve son dokuz mesaj gider.
- **Lexi:** öğrenci “Yapay zekâya gönder” düğmesine bastığında metin, yönerge ve seviye gider.

Mikrofon kaydı hiçbir isteğe eklenmez. Kullanıcı önceden dış hizmet ve olası ücret konusunda uyarılır. Anahtar yoksa, zaman aşımı, kota sorunu veya geçersiz yanıt olursa uygulama yerel/rehberli modda devam eder ve taslak korunur.

## 4. Verinin nerede tutulduğu

Tarayıcı anahtarları, v12 ile aynı adlarla:

| Kapsam | localStorage anahtarı |
|---|---|
| Bağımsız (kimliksiz) kullanım | `dialoworld.v1` |
| Bağımsız sunucu hesabı (#club) | `dialoworld.v1.<hesapKodu>` (+ `dwKey`, `dwId`) |
| DialoPal ortak oturumu | `dialoworld.v1.member.<üyeKodu>` |
| Taşıma öncesi yedek | `<anahtar>.yedek.v12` |
| Okunamayan kayıt | `<anahtar>.bozuk.<zaman>` |
| Testler (`?test=1`) | `dialoworld-test.v1…` |

Bu kapsamlar birbirine karıştırılmaz. Bir kişinin taslağı, puanı veya kelimeleri başka bir üye anahtarında görünmez.

| Veri | Tarayıcı | Sunucu (SQLite) |
|---|---|---|
| Görünen ad | ✓ | ✓ (DialoPal oturumundan) |
| Avatar, oda teması, masa eşyası, karakter seçimi | ✓ | — |
| Cihaz ayarları (zaman, hareket, sesli okuma) | ✓ | — |
| Tamamlanan etkinlik kimlikleri + tarih (XP bundan hesaplanır) | ✓ | ✓ (birleştirilir, yinelenen sayılmaz) |
| Son etkinlikler listesi (son 200) | ✓ | — |
| Kaydedilen kelimeler, kelime yanlışları | ✓ | — |
| Sınav denemeleri (en iyi, son, deneme sayısı) | ✓ | — |
| Seviye önerisi, seçili seviye | ✓ | — |
| Ders ve konuşma tekrar zamanları | ✓ | — |
| Yazma atölyesi taslağı | ✓ (yalnızca #write) | — |
| Ders sonu yazma yanıtları | — (saklanmaz) | — |
| Ses kayıtları, tanınan metin | — (yalnızca bellek, sayfadan çıkınca silinir) | — |
| Arkadaş bağlantıları | — | ✓ (yalnızca karşılıklı onayda ad ve XP görünür) |

Sunucuda tutulan veri kapsamı genişletilmedi. Aynı dosyayı farklı bir klasörden ya da adresten açmak ayrı bir kayıt alanı açar; ilerleme “kaybolmuş” görünebilir. Ayarlar → **İlerlememi dışa aktar** ile JSON yedeği alınabilir.

## 5. Sürüm taşıma ve geri dönüş

**Tarayıcı kaydı (v12 → v13):** v13 ilk açılışta kaydı okur, `v` alanı yoksa ham kaydı önce `<anahtar>.yedek.v12` olarak kopyalar. Ardından alanları tek tek doğrular. Ders kimlikleri (0–47) ve eski etkinlik kimlikleri değişmedi.

- Bozuk JSON silinmez, `.bozuk.<zaman>` anahtarına taşınır.
- Kullanıcıya “Yedeği indir” seçeneği sunulur.
- Tek bir alan bozuksa yalnızca o alan sıfırlanır ve önceki hâli yedeklenir.

**v12’ye geri dönmek için:** v12 dosyaları `_dialoworld_kaynak/v12zip/v12/` klasöründe değiştirilmeden durur. v13 kayıtları v12 ile uyumludur (yalnızca `v:13` alanı eklenir). İstenirse tarayıcı konsolunda şu komutla eski hâl geri yüklenir:
`localStorage.setItem('dialoworld.v1', localStorage.getItem('dialoworld.v1.yedek.v12'))`

**Sunucu veritabanı:**

1. Taşımadan önce `dialoworld.sqlite` dosyasını kopyala. Sunucu kapalıyken düz dosya kopyası yeterlidir.
2. `DIALO_DB` ile aynı dosyayı göster. Şema v12 ile aynıdır (`people`, `links`, `members`); PHP yalnızca `rate` tablosunu ekler.
3. Geri dönüş için yedek dosyayı geri koy.

Bağımsız hesaplar DialoPal üyeleriyle otomatik birleştirilmez.

**Ana site:** Geri almak için `layout.php` içindeki `'world'` satırlarını (NAV_ITEMS ve ICONS) sil ve `dialoworld/` klasörünü kaldır.

## 6. Testleri çalıştırma

| Test | Komut / adres | Ne sınar |
|---|---|---|
| Birim (61) | `http://localhost:8000/dialoworld/tests/unit.html` (Node varsa `node dialoworld/tests/unit.js`) | İçerik sayıları, kurallar, zaman sınırları, tekrar aralıkları, arama |
| Uçtan uca (115) | `http://localhost:8000/dialoworld/tests/e2e.html` | Harita, 25 nesne, 72 ders, sınavlar, Kiki, görevler, kayıt, 6 ekran boyutu |
| PHP köprüsü (26) | `C:\xampp\php\php.exe dialoworld\tests\api_test.php` | 401/409, iki hesap, arkadaşlık, eşitleme, istek sınırı |
| Node köprüsü | `node verify.mjs` (Node 22.13+) | v12’deki oturum testleri |

Uçtan uca testler `?test=1` kayıt alanını kullanır ve bitince bu alanı temizler.

## 7. Paketleme

- Tek HTML: `C:\xampp\php\php.exe dialoworld\tools\build_single.php`. Çıktı `_teslim/DialoWorld-v13-tek.html`; tüm görsel ve sesler gömülüdür.
- ZIP: `powershell -File dialoworld\tools\package.ps1`. Veritabanı, anahtar, oturum ve test verisi pakete girmez.
