# Yönerge v2 · Aşama 3 kısa rapor · Londra pilotu

24 Aralık 2026. Rota: `dialoworld/index.php#london`. Girişler:
- Yuki’nin havalimanı (“Görev · Londra’ya ilk yolculuk”),
- Macera haritası (eski beş bölüm yerinde duruyor),
- ana sayfadaki devam düğmesi.

## Akış

| Sahne | Karakter | Ne yapılır | Kabul edilenler |
|---|---|---|---|
| 1 | Lumi | Valiz: pasaport, ceket, kulaklık. Masada şemsiye ve kitap da var. | Şemsiye seçilirse “Leave the umbrella at home.” yeniden gösterilir. |
| 2 | Lexi | Biletteki biniş saati ve kapı | 14:00, 14.00, 2 pm, 2 p.m. · A3. 14:30 için biniş/kalkış farkı açıklanır. B7 henüz bilette yok. |
| 3 | Kiki | Paket sipariş (Aşama 1 kuralları) | Ürün, içecek ve “to go”. |
| 4 | Nino | Anons: A3 → B7 | B7, “B 7”, “B seven”. A3 seçilirse “İlk kapı” etiketi gösterilir ve yardım yolu açılır. |
| 5 | Yuki | B7 yolu: biniş kartı, valiz rengi (blue). A3 yolu: “Gate closed”, yardım isteme, tarifi sıralama (ikinci yanlışta rota işaretlenir). “Biletimi kaybettim” seçeneği. | |
| 6 | Otel | Rezervasyon (Green) ve gece sayısı | “Yes, under Green” · two / 2 nights |
| Sonuç | | Londra damgası ve adım adım özet (yalnız / ipucuyla / birkaç denemede). İlk yolculukta +40 XP. Yarın için tekrar kartı. | |
| Ertesi gün | | Oxford treni anonsu: four yerine six | Metni göstermek yardım sayılır. +5 XP. |

Kapı sahnesi seviyeye göre değişir:

| Seviye | Kapı sahnesinde ne istenir |
|---|---|
| A1 | İki tabela arasından seçim |
| A2 | Kapıyı yazma |
| B1 | Başka bir yolcuya anlatma |
| B2 | Bilet ile ekran arasındaki farkı sorma |
| C1 | Aktarmalı uçuş için çözüm isteme |
| C2 | Kaygılı bir yolcu için yeniden anlatma |

Diğer sahneler bütün seviyelerde aynı.

## Güven ve veri

- **Cevabı kim değerlendirir:** Cevaplar sunucuda (`api/london_lib.php`) değerlendirilir. Sahne de sunucudaki kayda göre belirlenir. İstemci “doğru” ya da “bitti” diyemez; tamamlanmamış yolculuk 422 alır.
- **İçerik kaynağı:** `js/london.js`, hem sunucunun hem tarayıcının okuduğu tek kaynaktır. Hesapsız sürümde aynı kurallar cihazda çalışır ve XP verilmez.
- **Kural eşliği:** 36 vakalık `tests/london_cases.json` dosyası, PHP ve JS kurallarının aynı sonucu verdiğini doğrular.
- **Kayıt:** İlerleme `world_progress` tablosunda tutulur (story `london`). Yeni tablo açılmadı.
- **Bağlantı koparsa:** Cevap cihazda bekler, sahne ilerlemez. Bağlantı gelince otomatik ya da “Tekrar gönder” ile gönderilir.
- **Ses:** Kullanıcı başlatmadan çalmaz.
- **Yapay zekâ:** Akış yapay zekâ olmadan çalışır.
- **Kurmaca bilgiler:** Uçuş, bilet ve otel kurmacadır. Gerçek kimlik ya da pasaport numarası kullanılmaz.

## Testler

| Test | Sonuç | Kapsam |
|---|---|---|
| Aşama 3 kabul denemesi | **36 / 36** | Düz yol (A2), yanlış kapı ve yardım yolu (A1), kayıp bilet, yarıda bırakıp telefonda devam (B1), bağlantı kopması, sunucu kuralları, eski Macera bölümleri, kendiliğinden ses yok |
| Aşama 2 | **24 / 24** | |
| Aşama 1 | **24 / 24** | |
| Tarayıcı e2e | **115 / 115** | |
| Birim (tarayıcı) | **63 / 63** | |
| Node | **66 / 66** | |
| PHP | **31 / 31** | |
| `verify.mjs` | Geçti | |

**Benzetim notu:** Sunucu tarihi değiştirilemediği için “ertesi gün” testi, kayıttaki tekrar tarihi bugüne çekilerek yapıldı. Aynı gün açılmadığı ayrıca doğrulandı.

## Bilinen eksikler

- Sahnelerde karakter görseli var. Otel için ayrı bir mekân görseli yok; Lumi’nin evi arka planı kullanılıyor. Yeni maskot eklenmedi.
- Konuşma yazılı. Mikrofonla söyleme Aşama 4’te ele alınacak; telaffuz ölçülmüyor.
- İki XP sistemi ayrı kalmaya devam ediyor: DialoWorld üst çubuğundaki yerel XP, DialoPal XP’sini göstermiyor.
