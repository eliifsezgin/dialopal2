<?php
/**
 * Giriş ve kayıt sayfalarının turkuaz yüzü: Lumi ile Kiki farklı dillerde selamlaşır.
 * Konuşmayı app.js sırayla değiştirir; yeni selam için listeye bir çift ekle.
 */
const GREETINGS = [
    [['Merhaba!', 'tr', 'Türkçe'],     ['Hello!', 'en', 'İngilizce']],
    [['Ciao!', 'it', 'İtalyanca'],     ['Bonjour !', 'fr', 'Fransızca']],
    [['¡Hola!', 'es', 'İspanyolca'],   ['Hallo!', 'de', 'Almanca']],
    [['Γεια σου!', 'el', 'Yunanca'],   ['Olá!', 'pt', 'Portekizce']],
];

function auth_stage(string $promise): void
{
    ?>
<section class="auth-stage" aria-label="DialoPal">
  <?= brand_html('login.php') ?>
  <p class="promise"><?= e($promise) ?></p>
  <div class="duo-talk" aria-hidden="true" data-pairs="<?= e(json_encode(GREETINGS, JSON_UNESCAPED_UNICODE)) ?>">
    <div class="says">
      <?php foreach (GREETINGS[0] as [$word, $lang, $name]): ?>
        <span class="say"><span lang="<?= $lang ?>"><?= e($word) ?></span><small><?= e($name) ?></small></span>
      <?php endforeach; ?>
    </div>
    <div class="cast"><?= char_html('lumi-buyuk', 'alive') ?><?= char_html('kiki-buyuk', 'alive') ?></div>
  </div>
</section>
<?php
}
