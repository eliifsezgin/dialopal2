# DialoWorld v13 · Rotalar, görseller ve v12’ye göre değişiklikler

## Rotalar

Tüm v12 rotaları ve ders kimlikleri korundu. Yönerge v2 ile yalnızca aşağıda işaretli yeni rotalar eklendi. Tanımsız bir rota artık boş ekran yerine “Bu bağlantı bulunamadı” sayfasını ve haritaya dönüş bağlantısını gösterir.

| Rota | Ekran |
|---|---|
| `#world` | Ada haritası |
| `#r0`–`#r4` | Odalar (25 nesne) |
| `#course` | Dersler |
| `#lesson0`–`#lesson71` | Dersler (48–71: v13 ek sahneleri) |
| `#exam0`–`#exam17` | Ünite sınavları (12–17: her seviyenin 3. ünitesi) |
| `#placement` | Seviye taraması |
| `#review` | Akıllı tekrar |
| `#book` | Kelimeler |
| `#word0`–`#word47` | Kelime soruları (12–47: v13 ek kelimeleri) |
| `#games` | Mini oyunlar merkezi |
| `#challenge` | Günlük meydan okuma ve seri |
| `#togo` | Kiki ile paket sipariş (DialoLife pilotu, Yönerge Aşama 1). Ayrıntı: `docs/YONERGE-ASAMA1.md` |
| `#london` | Londra’ya ilk yolculuk (Yönerge Aşama 3). Ayrıntı: `docs/YONERGE-ASAMA3.md` |
| `#wreview` | Kelime tekrarı, zor kelimeler, arşiv (Yönerge Aşama 4). Ayrıntı: `docs/YONERGE-ASAMA4.md` |
| `#hotel` | Otel · anahtar kartı (Yönerge Aşama 5) |
| `#metro` | Metro · müze yolu (Yönerge Aşama 5) |
| `#pair` | Arkadaşla eşli görev (Yönerge Aşama 5). Ayrıntı: `docs/YONERGE-ASAMA5.md` |
| `#rain`, `#build`, `#memory` | Kelime yağmuru, cümle kurma, hafıza kartları |
| `#match` | Eşleştirme |
| `#chat` | Kiki sohbeti |
| `#speak` | Dinle ve tekrarla |
| `#write` | Yazma atölyesi |
| `#read` | Okuma |
| `#listen` | Dinleme |
| `#menu`, `#order`, `#phone`, `#pay` | Kafe görevleri |
| `#bag`, `#ticket`, `#audio`, `#event` | Havalimanı görevleri |
| `#passport` | Pasaport |
| `#adventure` | Macera |
| `#forest`, `#temple`, `#city`, `#cave`, `#final` | Macera aşamaları |
| `#daily` | Günlük görevler |
| `#weekly` | Haftalık |
| `#rewards` | Ödüller |
| `#myroom` | Odam |
| `#motion` | Karakter hareketleri |
| `#stats` | Gelişim |
| `#alerts` | Bildirimler |
| `#profile` | Profil |
| `#settings` | Ayarlar |
| `#ranking` | Yerel liste |
| `#club` | Arkadaşlar |

## Görseller ve sesler

- 52 WebP, 5 tanıtım animasyonu ve 63 MP3 v12 ile birebir aynıdır (dosya özetleri karşılaştırıldı). Yeni görsel, maskot ya da emoji karakter eklenmedi.
- Görsel paketindeki `img/` klasörü v12’dekiyle aynıydı; çakışma yoktu.
- İstemde ses dosyalarının `voice/` altında olduğu yazıyor, ancak v12’de `echo0–12`, `city` ve `key` MP3’leri kökte duruyor. Eski bağlantılar bozulmasın diye yolları değiştirmedim.
- İstemde geçen `lessons.js` v12’de yok. Ders verisi artık `js/data.js` içinde.

## Dosya yapısı

| Dosya | Görev |
|---|---|
| `js/data.js` | İçerik (v12 `app.js` satırlarından değiştirilmeden aktarıldı) |
| `js/rules.js` | Saf kurallar: tekrar aralıkları, XP, sınav, arama, sohbet kabulü |
| `js/store.js` | Kayıt, doğrulama, yedek, taşıma |
| `js/api.js` | Sunucu istekleri (401/409/429/503 iletileri) |
| `js/media.js` | Ses, kayıt, tanıma |
| `app.js` | Ekranlar ve yönlendirme |
| `motion.js` | Karakter hareketleri (v12 zarf verileri aynı) |
| `index.php`, `api/*.php` | DialoPal oturum köprüsü |
| `*.mjs` | v12 Node sunucusu (korundu) |

## v12’ye göre davranış farkları

- **Kayıt:**
  - Bozuk kayıt artık uygulamayı çökertmez; yedeklenir ve indirilebilir.
  - v12 kaydı taşınmadan önce yedeklenir.
  - Arkadaş hesabına geçişte eski kayıt silinmez, yedeklenir.
- **Erişilebilirlik:**
  - Görsel ya da ses yüklenemezse açıklama gösterilir.
  - Gezinmede odak başlığa gider; diyalog kapanınca odak açan düğmeye döner.
  - Atlama bağlantısı eklendi; tüm kontroller en az 44 × 44 px.
- **Dersler ve tekrar:**
  - Ders sonunda XP ve sıradaki tekrar zamanı gösterilir.
  - Yanlış seçenek yalnızca renkle değil “✗” işaretiyle de belirtilir.
  - Akıllı tekrar, kelime yanlışını düzeltildikten sonra da listede tutar.
  - Erken başarılı tekrar, konuşma tekrarında da aralığı uzatmaz.
- **Arama ve tarama:**
  - Türkçe ve İngilizce büyük harfli aramalar doğru eşleşir (`LIBRARY`, `BİLET`).
  - Seviye taraması gerekçeyi açıklar; seviye elle seçilebilir.
- **Ses ve kayıt:**
  - Sesler önceden indirilmez; Durdur düğmesi eklendi.
  - Kayıtta geri sayım ve “Kaydı sil” var.
  - Saat değişince ekran baştan çizilmez, girilen yanıtlar korunur.
- **Kiki ve yapay zekâ:**
  - Kiki’de senaryo ya da mod değişmeden önce onay istenir; boş yanıta açıklama verilir.
  - Yapay zekâ açılmadan önce gönderilecek veri ve ücret açıklanır.
- **Liste ve final:**
  - Yerel liste ekranı gerçek bir sıralama olmadığını belirtir.
  - Final ekranında haritaya dön ve tekrar oyna bağlantıları var.

## Sinematik giriş tanıtımı (giris.html)

- Yeni dosyalar: `giris.html`, `giris.css`, `js/giris.js`. Bağımlılık yok; yalnızca DialoWorld'ün kendi çizimleri kullanılır (ada, beş karakter, oda nesneleri, macera sahneleri).
- Akış: yükleme perdesi → gökten yağıp zıplayan oyuncak harfler (dokununca zıplar ve İngilizce bir kelime öğretir; klavyeden yazılabilir, fareyle tutup fırlatılabilir; on harfin hepsi bulununca kutlama), adanın çevresinde dönen ve tıklayınca iki dilde selam veren beş rehber; kaydırınca harfler dağılır, bulutlar açılır ve ada kapısı ekranı doldurur → üç zaman (gündüz, gün batımı, gece) → beş rehber ve oda nesneleri → yatay kayan öğrenme yolu → 3B macera halkası → “Adaya gir”.
- Sayfa normal kaydırılır (kaydırma ele geçirilmez). Ses yalnızca “Ses” düğmesiyle açılır. Hareket azaltma tercihinde parçacıklar, imleç ve akan animasyonlar kapanır. Telefonda yazı iki satıra bölünür.
- DialoPal menüsündeki “DialoWorld” bağlantısı (layout.php) artık her tıklamada `dialoworld/giris.html` tanıtımını açar; “Adaya gir” `dialoworld/` (oturumlu uygulama) adresine götürür. Ayrıca ilk ziyarette `index.html` bir kez `giris.html`’e yönlendirir (`dialoworld.introSeen`). Test kipi (`?test=1`), `#rota` içeren doğrudan bağlantılar, tek dosya sürümü ve `file://` yönlendirilmez. Ayarlar sayfasında “Tanıtımı izle” bağlantısı vardır.

## İçerik genişletmesi (v13)

- **24 yeni ders (`#lesson48`–`#lesson71`)**: her seviyeye 4 "Gerçek hayattan sahne". Her sahnede okuma sorusu, boşluk doldurma, dikte ve kısa yazma görevi vardır (4 adım, 20 XP). Her sahne bir rehberle eşleşir (Lumi, Lexi, Nino, Kiki, Yuki).
- **6 yeni ünite (`#exam12`–`#exam17`)**: her seviyenin 3. ünitesi; her biri 4 soru, geçiş için 3 doğru.
- **36 yeni kelime**: kelime defteri 12'den 48'e çıktı.
- **Kimlikler korunur**: eski ders (0–47), ünite (0–11) ve kelime (0–11) numaraları değişmedi. Yeni öğeler listelerin sonuna eklendi. `rules.sequence` önce eski 48 dersi, sonra yeni 24 dersi içerir. Bu yüzden eski ünite sınavı kayıtları aynı üniteyi göstermeye devam eder.
- **Seviye geçiş kuralı değişmedi**: bir üst seviye önerisi için hâlâ 1. ve 2. ünite sınavları yeterli. 3. ünite ek çalışmadır.
- **"Sonraki ders" sırası**: seviye içinde temel dersler → hikâye/diyaloglar → sahneler, ardından bir üst seviyenin ilk dersi.
- **Dikte sesi**: yeni sahneler için ses kaydı yok. Dikte adımında **Cümleyi dinle** ve **Yavaş dinle** düğmeleri cihazın İngilizce sesini (`speechSynthesis`) kullanır. Ses yalnızca kullanıcı düğmeye bastığında çalar ve ayarlardaki "sesli okuma kapalı" seçimine uyar. **Cümleyi göster** her zaman yedek seçenektir.
- **Eşitleme**: `rules.js`, `api/lib.php` ve `accounts.mjs` içindeki etkinlik listesi `lesson0–71` ve `word0–47` kimliklerini kabul eder. Bunların dışındaki kimlikler (örn. `lesson72`) yine ayıklanır.
- **Kayıtlı veri**: `store.js` kayıtlı ve hatalı kelime listelerinde 0–47 aralığını kabul eder. Eski kayıtlar olduğu gibi geçerlidir; hiçbir ilerleme silinmez.
- Bu set hâlâ bir **örnek ders setidir**. Resmî bir yeterlilik sınavı ya da tam kapsamlı bir müfredat değildir.

## Mini oyunlar (v13)

- **Kelime yağmuru (`#rain`)**: Türkçesi verilen kelimeyi, düşen üç İngilizce karttan seç. 10 tur var ve düşüş her turda biraz hızlanır. Kart yere düşerse tur kaçmış sayılır. Seçenekler 1, 2 ve 3 tuşlarıyla da seçilir. Hareket kapalıysa (ayar ya da sistemin "hareketi azalt" seçimi) kartlar sabit durur ve süre sınırı olmaz.
- **Cümle kurma (`#build`)**: Seçili seviyenin derslerinden 5 cümle gelir. Karışık kelimelere sırayla dokunarak cümleyi kurarsın; yanlışta baştan kaç kelimenin doğru olduğu söylenir. Puan yalnızca ilk denemede doğru kurulan cümleye verilir. İki yanlıştan sonra **Cümleyi göster** açılır; **Cümleyi dinle** yalnızca dokununca cihazın İngilizce sesini kullanır.
- **Hafıza kartları (`#memory`)**: 6 kelimenin İngilizce ve Türkçe kartları kapalı dağıtılır. Eşleşmeyen kartlar kısa süre sonra kapanır. Kart arkalarının hepsi aynıdır, böylece arka yüz ipucu vermez.
- **XP**: `rain` en az 7/10, `build` en az 4/5, `memory` 6 çiftin hepsi bulununca günde bir kez 20 XP verir. Bu kimlikler `rules.js`, `api/lib.php` ve `accounts.mjs` etkinlik listelerine eklendi. Sunucuya oyun puanı gönderilmez; yalnızca etkinlik kimliği eşitlenir ve XP kimlik sayısından hesaplanır (diğer etkinliklerle aynı kural).
- **Giriş noktaları**: haritadaki **Oyunlar** kısayolu, Kelime defteri ve Dersler sayfası.
- Oyun mantığı (`rainRounds`, `buildTiles`, `buildCorrect`, `buildPrefix`, `memoryDeck`, `memoryPair`, `gamePassed`) `rules.js` içinde DOM'suz ve test edilebilir.

## Canlı harita ve odalar (v13)

- **Harita**: ada yumuşakça yükselip alçalır ve fareyle hafifçe eğilir. Oda etiketleri sırayla belirir; üzerlerindeki karakterler ara ara zıplar. Gökyüzünde ve adanın altında bulutlar süzülür.
- **Odaya dalış**: bir odaya dokununca ada o odaya doğru büyüyüp kaybolur, ardından oda açılır (yaklaşık 0,5 sn). Hareket kapalıysa oda beklemeden açılır.
- **Oda girişi**: arka plan netleşerek yaklaşır; başlık ve nesneler sırayla gelir. Nesnelerin üzerine gelince kıpırdar.
- **Ev sahibi**: her odada kendi karakteri (Lumi, Lexi, Nino, Kiki, Yuki) bir konuşma balonuyla İngilizce ve Türkçe selam verir. Karaktere dokununca sıradaki cümleyi söyler ve sevinir. Sesli okuma yalnızca dokununca çalar ve "sesli okuma kapalı" ayarına uyar. Ağız hareketi ses şiddetine göre yaklaşık yapılır; fonem düzeyinde dudak senkronu değildir.
- Yeni görsel kullanılmadı: harita, oda, karakter ve nesne görselleri özgün DialoWorld sanatıdır. Bulutlar CSS içindeki SVG şekilleridir. Özel imleç ya da yüzen nokta süsü yoktur.

## Günlük meydan okuma, seri ve rozet duvarı (v13)

- **Günlük meydan okuma (`#challenge`)**: her gün 5 karışık soru gelir: kelime (İngilizce → Türkçe), anlam (Türkçe → İngilizce), okuma, boşluk doldurma ve bir ünite sorusu. Sorular seçili seviyenin derslerinden ve ünitelerinden gelir. Tarih ve seviyeden türetilen sabit tohum sayesinde gün boyunca aynı kalır.
- **Sonuç ve XP**: günün ilk tamamlanışı kaydedilir (`challenges[gün] = doğru sayısı`, 0–5) ve 20 XP verir (etkinlik kimliği `challenge`; XP için en az doğru sayısı yok). Aynı gün yeniden açınca sonuç gösterilir. **Pratik için yeniden çöz** turu sonucu, XP'yi ve seriyi değiştirmez.
- **Seri**: meydan okumanın tamamlandığı art arda günlerdir.
  - Tek bir atlanan gün, son 7 gün içinde başka bir gün affedilmediyse seriyi bozmaz. Affedilen gün seriye eklenmez ve şeritte `~` ile gösterilir.
  - Arka arkaya iki gün atlanırsa seri sıfırlanır.
  - Bugün henüz yapılmadıysa seri "tehlikede" gösterilir; ekranda "Bugün tamamla, serin devam etsin" yazar.
  - Seri ayrıca saklanmaz, her seferinde kayıtlı geçmişten hesaplanır (`rules.streakInfo`). Böylece eşitlenen geçmişle her cihazda aynı sonuç çıkar.
- **Rozet duvarı (`#rewards` → Başarılarım)**: 17 rozet var (seri, kusursuz gün, oyunlar, kelime defteri, kafe, pasaport, macera, A1/C2 dersleri, ünite sınavları, yazma, sesli tekrar, çalışma günleri). Hepsi geçmişten hesaplanır (`rules.badgesFor`). Kazanılmamış rozetlerde ilerleme çubuğu gösterilir. Yeni bir rozet kazanılınca kısa bir bildirim çıkar; meydan okuma bitince yeni rozetler sonuç ekranında da gösterilir. İlk açılışta önceden kazanılmış rozetler sessizce "görüldü" sayılır. XP ödülleri aynı sayfada ayrı bir bölümde durur.
- **Giriş noktaları**:
  - haritadaki zaman düğmesinin yanında **Meydan okuma · seri N** düğmesi;
  - Görevler sayfasında ve Başarılarım sayfasında meydan okuma bandı;
  - Gelişim sayfasındaki **Rozetler** bağlantısı.
- **Kayıt**: `store.js` geçersiz `challenges` kayıtlarını (tarih biçimi yanlış, 0–5 dışı) ayıklar. `badgesSeen` yalnızca metin listesi olarak tutulur. Eski kayıtlar olduğu gibi geçerlidir.
