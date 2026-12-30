<?php
session_start();
if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit;
}
require 'db_connect.php';
require 'csrf.php';

// Test yalnızca bir kez çözülebilir
$stmt = $pdo->prepare("SELECT level_test_completed_at FROM users WHERE id = ?");
$stmt->execute([$_SESSION['user_id']]);
// Profilden "yeniden çöz" denmişse ($_SESSION['level_retake']) bir kez daha çözülebilir
$isRetake = !empty($_SESSION['level_retake']);
if ($stmt->fetchColumn() !== null && !$isRetake) {
    header("Location: dashboard.php");
    exit;
}

/*
 * Soru havuzu: her kullanıcı için havuzdan rastgele bir alt küme seçilir,
 * böylece herkese aynı sorular sorulmaz. Seçilen soru kimlikleri, puanlamada
 * (level_test_process.php) kullanılmak üzere session'a yazılır.
 */
$questionBank = require 'level_test_questions.php';
// Havuzdan her kullanıcı için rastgele farklı bir soru seti seç
$numQuestions = min(12, count($questionBank));

if (!isset($_SESSION['level_test_qids']) || !is_array($_SESSION['level_test_qids'])) {
    $ids = array_keys($questionBank);
    shuffle($ids);
    $_SESSION['level_test_qids'] = array_slice($ids, 0, $numQuestions);
}
$selectedIds = $_SESSION['level_test_qids'];
$numQuestions = count($selectedIds);

/*
 * Her şıkka, her sayfa açılışında yeni üretilen rastgele bir değer verilir.
 * Doğru şıkkın değeri yalnızca session'da tutulur; böylece formdaki
 * değerlere bakarak (ör. "hep 0'ı seç") doğru cevap tahmin edilemez.
 */
$renderedQuestions = [];
$answerKey = [];
foreach (array_values($selectedIds) as $i => $qid) {
    $num = $i + 1;
    $options = [];
    foreach ($questionBank[$qid]['options'] as $opt) {
        $token = bin2hex(random_bytes(8));
        $options[] = ['token' => $token, 'text' => $opt['text']];
        if ($opt['correct'] === true) {
            $answerKey[$num] = $token;
        }
    }
    shuffle($options);
    $renderedQuestions[$num] = ['text' => $questionBank[$qid]['text'], 'options' => $options];
}
$_SESSION['level_test_answer_key'] = $answerKey;
require 'layout.php';

page_head('Seviye Testi', ['body_class' => 'bare']);
?>
<main class="page-center">
  <div class="card-lg wide lt">
    <?= brand_html() ?>
    <?= char_html('lexi-odakli', 'corner') ?>
    <h1>Seviyeni belirleyelim</h1>
    <p class="sub"><?= $numQuestions ?> kısa soru; kelime kartlarını ve AI arkadaşı sana göre ayarlar. Bilmediğin soruda tahmin etmen yeterli.</p>

    <div class="progress-text"><span>Soru <span id="stepCurrent">1</span> / <?= $numQuestions ?></span><span id="pct">0%</span></div>
    <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="<?= $numQuestions ?>" aria-valuenow="1" id="progressBar"><span id="progressFill" style="width:0%"></span></div>

    <form id="levelForm" action="level_test_process.php" method="POST">
      <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
      <?php foreach ($renderedQuestions as $num => $q): $i = $num - 1; ?>
        <fieldset class="step options" data-step="<?= $i ?>" <?= $i === 0 ? '' : 'hidden' ?>>
          <legend class="q-text"><?= e($q['text']) ?></legend>
          <?php foreach ($q['options'] as $opt): ?>
            <label class="option">
              <input type="radio" name="q<?= $num ?>" value="<?= e($opt['token']) ?>">
              <?= e($opt['text']) ?>
            </label>
          <?php endforeach; ?>
        </fieldset>
      <?php endforeach; ?>

      <div class="alert error" id="needAnswer" role="alert" style="display:none">Devam etmeden önce bir seçenek işaretle.</div>
      <div class="nav-buttons">
        <button type="button" class="btn light lg" id="prevBtn" hidden>Geri</button>
        <button type="button" class="btn coral lg" id="nextBtn">İleri</button>
        <button type="submit" class="btn turq lg" id="submitBtn" hidden>Bitir</button>
      </div>
    </form>

    <?php if ($isRetake): ?>
      <span class="skip"><a href="profile.php">Vazgeç</a>, mevcut seviyem kalsın</span>
    <?php else: ?>
      <span class="skip">Şimdilik atla, <a href="dashboard.php">A1 ile başla</a></span>
    <?php endif; ?>
  </div>
</main>

<script>
  const steps = Array.from(document.querySelectorAll('.step'));
  const total = steps.length;
  let current = 0;
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const submitBtn = document.getElementById('submitBtn');
  const needAnswer = document.getElementById('needAnswer');

  function showStep(n) {
    steps.forEach((s, i) => { s.hidden = i !== n; });
    document.getElementById('stepCurrent').textContent = n + 1;
    const answered = steps.filter(s => s.querySelector('input:checked')).length;
    const pct = Math.round((answered / total) * 100);
    document.getElementById('progressFill').style.width = pct + '%';
    document.getElementById('pct').textContent = pct + '%';
    document.getElementById('progressBar').setAttribute('aria-valuenow', n + 1);
    prevBtn.hidden = n === 0;
    nextBtn.hidden = n === total - 1;
    submitBtn.hidden = n !== total - 1;
    needAnswer.style.display = 'none';
  }
  const isAnswered = (step) => !!step.querySelector('input:checked');

  // Seçim yapınca ilerleme güncellenir ve kısa bir gecikmeyle sonraki soruya geçilir
  steps.forEach((step, i) => step.addEventListener('change', () => {
    showStep(current);
    if (i < total - 1) setTimeout(() => { if (current === i) { current++; showStep(current); } }, 350);
  }));

  nextBtn.addEventListener('click', () => {
    if (!isAnswered(steps[current])) { needAnswer.style.display = 'block'; return; }
    current++; showStep(current);
  });
  prevBtn.addEventListener('click', () => { current--; showStep(current); });
  document.getElementById('levelForm').addEventListener('submit', (e) => {
    if (!isAnswered(steps[current])) { e.preventDefault(); needAnswer.style.display = 'block'; }
  });
  showStep(0);
</script>
<?php page_end(); ?>
