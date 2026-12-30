# DialoPal2

Yabancı dil öğrenenleri eşleştirip sohbet ettiren, kelime çalışması ve oyunlarla destekleyen web uygulaması. PHP ve MariaDB ile yazıldı.

## Özellikler

- Seviye testi ve ilgi alanına göre eşleşme
- Sohbet, arkadaşlık, engelleme ve raporlama
- Yapay zekâ ile sohbet (isteğe bağlı)
- Aralıklı kelime tekrarı, kelime avı ve düello
- Puan, rozet ve günlük seri
- DialoWorld: konu anlatımlı öğrenme dünyası (`dialoworld/`)
- Yönetim paneli

## Kurulum

Gerekenler: PHP 8.2, MariaDB (XAMPP yeterli) ve Composer.

1. phpMyAdmin'de `dialopal_db` adında, `utf8mb4` karakter setli bir veritabanı oluşturun.
2. Önce `dialopal_db_kurulum.sql`, sonra `seed_vocabulary.sql` dosyasını içe aktarın. `migration_*.sql` dosyaları yalnızca eski kurulumlar içindir.
3. Proje klasöründe paketleri kurun ve sunucuyu başlatın:

```
composer install
php -S localhost:8000
```

4. `http://localhost:8000` adresini açıp kayıt olun.

Veritabanı bağlantısı `db_connect.php` dosyasındadır.

## İsteğe bağlı ayarlar

- **Yapay zekâ:** `ai_config.example.php` dosyasını `ai_config.php` adıyla kopyalayıp API anahtarınızı yazın.
- **E-posta:** `mail_config.example.php` dosyasını `mail_config.php` adıyla kopyalayın, `app_config.php` içinde `MAIL_ENABLED` değerini `true` yapın.
- **Yönetici:** Kayıt olduktan sonra `UPDATE users SET is_admin = 1 WHERE username = 'KULLANICI_ADINIZ';` sorgusunu çalıştırın.

Canlı sunucuda `app_config.php` içindeki `DEV_SHOW_RESET_LINK` değerini `false` yapın.

DialoWorld ayrıntıları: [dialoworld/docs/KURULUM.md](dialoworld/docs/KURULUM.md)
