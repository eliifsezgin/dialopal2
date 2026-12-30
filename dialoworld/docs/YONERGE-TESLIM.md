# Yönerge v2 · teslim özeti (24 Aralık 2026)

Ayrıntılar: `YONERGE-ASAMA1.md` … `YONERGE-ASAMA5.md`, test sonuçları: `TEST-RAPORU.md` (son bölüm).

| Konu | Durum | Not |
|---|---|---|
| Aşama 1 · Kiki ile paket sipariş, ana sayfa kartı, iki cihaz | Çalışıyor | |
| Aşama 2 · Günlük plan, kart gizleme, mobil harita, odaklı ekranlar | Çalışıyor | |
| Aşama 3 · Londra’ya ilk yolculuk, ertesi gün tekrarı | Çalışıyor | Otel sahnesi mevcut oda görselini kullanıyor |
| Aşama 4 · Kelime kartı, beceri tekrarları, koç, gelişim raporu | Çalışıyor | |
| Aşama 4 · Yapay zekâ ile yazılı görüşme | Erişim gerekiyor | Kod hazır, varsayılan kapalı. Açmak için sunucuda `OPENAI_API_KEY` gerekir (ücretli hizmet; izninle açılır). Yalnızca sahte yanıtla denendi |
| Aşama 4 · Sesli pratik (cihazda saklama) | Kısmen var | Gerçek mikrofonla denenmedi. Telaffuz puanı bilerek yok |
| Aşama 5 · Otel, Metro, pasaport kartları | Çalışıyor | |
| Aşama 5 · Sıradaki 8 mekân | Eksik | Listede; istek verisine göre sırayla hazırlanacak |
| Aşama 5 · Yakınlık | Kısmen var | Tanışma ve Arkadaş yayımlandı; üst basamakların içeriği yok |
| Aşama 5 · Davetli eşli görev (arkadaşlar arası) | Çalışıyor | |
| Yabancılarla eşleşme, kulüp, lig, oda ziyareti, hediye | Bilerek kapalı | Yönergenin güvenlik koşulu (sessize alma, yaş kuralları, inceleme süreci) karşılanmadı |

## Teslim dosyaları (`_teslim/`)

- `DialoWorld-v13.zip`: `dialoworld/` klasörünün temiz kopyası. Veritabanı, anahtar, oturum ve günlük içermez.
- `DialoWorld-v13-tek.html`: Hesapsız, tek dosya sürüm. XP ve sunucu özellikleri yok.
- `DialoPal-ana-site-yonerge.zip`: Ana sitede değişen dosyalar (`dashboard.php`, `dashboard_plan.inc.php`, `gamification_lib.php`, `assets/style.css`) ve geçiş/geri alma SQL dosyaları.

## Yayına almadan önce

- **Geçiş sırası:** `migration_asama2.sql` → `migration_asama4.sql` → `migration_asama5.sql`. Her birinin `_geri.sql` geri alma dosyası var.
- **Yedek:** Bu bilgisayardaki yedekler `C:\xampp\yedek\dialopal-2026-12-24-asama*` klasörlerinde.
- **Yayın:** Canlı siteye dağıtım yapılmadı. Yapılması ayrıca senin onayını gerektirir.
- **Örnek hesaplar:** ornek_b1, ornek_a1 ve ornek_yeni yerel veritabanında duruyor. Silinmeleri için onayın gerekir.
