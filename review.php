<?php
session_start();
if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit;
}
require 'db_connect.php';
require 'csrf.php';
require 'srs_lib.php';

$userId = (int) $_SESSION['user_id'];

$stmt = $pdo->prepare("SELECT level, target_language FROM users WHERE id = ?");
$stmt->execute([$userId]);
$userRow = $stmt->fetch(PDO::FETCH_ASSOC);
$level = $userRow['level'] ?: 'A1';
$language = $userRow['target_language'] ?: 'en';

$card = nextCard($pdo, $userId, $language, $level);
$due = dueCount($pdo, $userId, $language);
$newLeft = newWordsLeftToday($pdo, $userId);

// Bugünkü ilerleme: bugün cevaplanan kartlar / (cevaplanan + bekleyen)
$stmt = $pdo->prepare("SELECT COUNT(*) FROM user_progress WHERE user_id = ? AND DATE(last_reviewed_at) = CURDATE()");
$stmt->execute([$userId]);
$doneToday = (int) $stmt->fetchColumn();
$dayTotal = $doneToday + $due;
$dayPct = $dayTotal > 0 ? (int) round($doneToday * 100 / $dayTotal) : 0;
// Son kart az önce bitirildiyse konfeti
$justFinished = !$card && isset($_GET['r']) && $doneToday > 0;
require 'layout.php';

page_head('Kelime Tekrarı', ['body_class' => 'has-tabbar', 'celebrate' => $justFinished ? 'review' : '']);
app_header($pdo, 'review');
?>
<main class="page-center">
  <div class="card-lg wide">
    <div class="counts">
      <span>Tekrar bekleyen: <b><?= $due ?></b></span>
      <span>Bugün yeni: <b><?= $newLeft ?></b></span>
    </div>
    <?php if ($dayTotal > 0): ?>
      <div class="day-progress">
        <div class="progress" role="progressbar" aria-label="Bugünkü tekrar ilerlemesi" aria-valuemin="0" aria-valuemax="<?= $dayTotal ?>" aria-valuenow="<?= $doneToday ?>"><span data-fill="<?= $dayPct ?>%" style="width:<?= $dayPct ?>%"></span></div>
        <span><b data-count><?= $doneToday ?></b> / <?= $dayTotal ?> bugün</span>
      </div>
    <?php endif; ?>

    <?php if (!$card): ?>
      <div class="done">
        <?= char_html('lexi-gururlu', 'lg joy') ?>
        <h2><?= $doneToday > 0 ? 'Harika iş! Bugün ' . $doneToday . ' kart tekrar ettin.' : 'Bugünlük bu kadar!' ?></h2>
        <p>Bekleyen tekrar kalmadı<?= $newLeft === 0 ? ' ve bugünkü yeni kelime hakkını kullandın' : '' ?>. Yarın yeni kartlar seni bekliyor.</p>
        <a href="games.php" class="btn turq">Kelime oyunu oyna</a>
        <a href="ai_chat.php" class="btn sun">AI arkadaşla pratik yap</a>
      </div>
    <?php else: ?>
      <div class="tags">
        <?php if ($card['is_new']): ?><span class="badge new">Yeni</span><?php endif; ?>
        <?php if (!empty($card['hunted'])): ?><span class="badge orange">Avladığın</span><?php endif; ?>
        <span class="badge sun"><?= e($card['level']) ?></span>
      </div>
      <div class="mode-switch" role="group" aria-label="Çalışma modu">
        <button type="button" data-mode="meaning" aria-pressed="true">Anlamını yaz</button>
        <button type="button" data-mode="listen" aria-pressed="false">Dinle-yaz</button>
      </div>
      <div class="word card-in" id="word" lang="en" data-speak="<?= e($card['word']) ?>"><span class="word-text"><?= e($card['word']) ?></span></div>
      <div class="say-row">
        <button type="button" class="btn ghost sm" id="sayBtn" hidden>Sesli söyle</button>
        <span id="sayChar"></span><span class="say-result" id="sayResult" aria-live="polite"></span>
      </div>

      <form class="try" id="tryForm" autocomplete="off">
        <label for="tryInput" class="sr-only">Türkçe anlamını yaz</label>
        <input type="text" id="tryInput" class="input" lang="tr" maxlength="100" placeholder="Anlamını yaz…"
               autocapitalize="off" autocorrect="off" spellcheck="false">
        <button type="submit" class="btn turq">Kontrol et</button>
      </form>
      <div class="verdict" id="verdict" aria-live="polite" hidden></div>
      <button type="button" class="btn light block" id="revealBtn" style="margin-top:10px">Bilmiyorum, cevabı göster</button>

      <div class="answer" id="answer" aria-live="polite">
        <div class="translation" id="translation"><?= e($card['translation']) ?></div>
        <?php if ($card['sentence']): ?>
          <div class="sentence" lang="en" data-speak="<?= e($card['sentence']) ?>"><?= e($card['sentence']) ?></div>
          <div class="sentence-tr"><?= e($card['sentence_tr']) ?></div>
        <?php else: ?>
          <div id="exampleSlot"></div>
          <button type="button" class="btn ghost sm" id="exampleBtn" style="margin-bottom:14px" onclick="DialoPal.ai.example(<?= (int) $card['id'] ?>, this, document.getElementById('exampleSlot'))">AI ile örnek cümle</button>
        <?php endif; ?>

        <p class="small muted" style="margin:0 0 8px">Ne kadar iyi biliyordun?</p>
        <form action="review_process.php" method="POST" class="grade">
          <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
          <input type="hidden" name="word_id" value="<?= (int) $card['id'] ?>">
          <button type="submit" name="quality" value="0" class="btn red">Bilemedim<small>tekrar sor</small></button>
          <button type="submit" name="quality" value="3" class="btn orange">Zorlandım<small>yakında</small></button>
          <button type="submit" name="quality" value="4" class="btn green">Bildim<small>birkaç gün</small></button>
          <button type="submit" name="quality" value="5" class="btn">Çok kolay<small>uzun süre</small></button>
        </form>
      </div>
      <div class="hint">Enter = kontrol et (boşsa cevabı gösterir) · Cevaptan sonra 1–4 = not ver</div>
    <?php endif; ?>
  </div>
</main>

<script>
  const revealBtn = document.getElementById('revealBtn');
  const answer = document.getElementById('answer');
  const tryForm = document.getElementById('tryForm');
  const tryInput = document.getElementById('tryInput');
  const verdict = document.getElementById('verdict');
  const gradeButtons = answer ? answer.querySelectorAll('.grade button') : [];

  // suggest: önerilecek not düğmesinin sırası (0 = Bilemedim … 3 = Çok kolay)
  function reveal(suggest) {
    if (!answer || answer.classList.contains('shown')) return;
    answer.classList.add('shown');
    document.querySelector('.card-lg').classList.add('revealed');
    revealBtn.hidden = true;
    tryInput.readOnly = true;
    tryForm.querySelector('button').disabled = true;
    const target = gradeButtons[suggest ?? 0];
    if (suggest !== undefined) target.classList.add('suggested');
    target.focus({ preventScroll: true });
  }
  if (revealBtn) revealBtn.addEventListener('click', () => reveal(0));

  /* ---- Yazılan cevabın kontrolü ---- */
  const FOLD = { ı:'i', i:'i', ş:'s', ğ:'g', ü:'u', ö:'o', ç:'c', â:'a', î:'i', û:'u' };
  const norm = (s) => s.toLocaleLowerCase('tr')
    .replace(/\([^)]*\)/g, ' ')              // parantez içi açıklamalar sayılmaz
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ').trim();
  const fold = (s) => s.replace(/[ışğüöçâîû]/g, (c) => FOLD[c]);
  function distance(a, b) {                          // Levenshtein
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++)
      for (let j = 1; j <= b.length; j++)
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  function judge(given, translation) {
    const split = (s) => s.split(/[,;\/]|\bveya\b/).map(norm).filter(Boolean).map(fold);
    // "fikir, görüş" → her biri ayrı doğru cevap; hepsi birden de (virgüllü ya da virgülsüz) yazılabilir
    const options = split(translation);
    options.push(fold(norm(translation)));
    const check = (g) => {
      if (options.includes(g)) return 'good';
      const best = Math.min(...options.map((o) => distance(g, o)));
      const tolerance = g.length >= 8 ? 2 : g.length >= 4 ? 1 : 0;
      return best <= tolerance ? 'near' : 'bad';
    };
    const whole = check(fold(norm(given)));
    const parts = split(given);
    if (whole === 'good' || parts.length < 2) return whole;
    // Birden çok anlam yazıldıysa sıra önemsiz, ama yazılanların hepsi tutmalı
    const results = parts.map(check);
    if (results.includes('bad')) return whole;
    return results.includes('near') ? 'near' : 'good';
  }

  /* ---- Mod: anlamını yaz / dinle-yaz ---- */
  const card = document.querySelector('.card-lg');
  const wordEl = document.getElementById('word');
  let mode = localStorage.getItem('dp_review_mode') === 'listen' && window.speechSynthesis ? 'listen' : 'meaning';
  function applyMode(speakNow) {
    if (!wordEl) return;
    card.classList.toggle('listen-mode', mode === 'listen');
    document.querySelectorAll('.mode-switch button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === mode));
    tryInput.placeholder = mode === 'listen' ? 'Duyduğun kelimeyi yaz…' : 'Anlamını yaz…';
    tryInput.lang = mode === 'listen' ? 'en' : 'tr';
    if (mode === 'listen' && speakNow && window.DialoPal) DialoPal.speak(wordEl.dataset.speak);
  }
  document.querySelectorAll('.mode-switch button').forEach(b => b.addEventListener('click', () => {
    if (answer.classList.contains('shown')) return;
    mode = b.dataset.mode;
    localStorage.setItem('dp_review_mode', mode);
    applyMode(true);
    tryInput.focus();
  }));
  if (!window.speechSynthesis) document.querySelector('.mode-switch')?.remove();
  // speech.js bu betikten sonra yüklenir; ses kurulumunu sayfa tamamlanınca yap
  document.addEventListener('DOMContentLoaded', () => { applyMode(true); setupMic(); });

  /* ---- Telaffuz: Sesli söyle ---- */
  const sayBtn = document.getElementById('sayBtn');
  const sayResult = document.getElementById('sayResult');
  function setupMic() {
    if (!sayBtn || !window.DialoPal || !DialoPal.canListen) return;
    sayBtn.hidden = false;
    sayBtn.addEventListener('click', async () => {
      sayBtn.classList.add('listening');
      sayResult.className = 'say-result';
      sayResult.textContent = 'Dinliyorum…';
      const nino = (pose, cls = '') => { document.getElementById('sayChar').innerHTML = DialoPal.char(pose, 'sm ' + cls); };
      nino('nino-dikkatli', 'alive');
      try {
        const { heard, alternatives } = await DialoPal.listen();
        const ok = DialoPal.pronunciationMatches(wordEl.dataset.speak, alternatives);
        sayResult.className = 'say-result ' + (ok ? 'good' : 'bad');
        nino(ok ? 'nino-keyifli' : 'nino-saskin', ok ? 'joy' : '');
        if (ok) {
          fetch('gamify.php', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ action: 'speak', csrf_token: '<?= e(csrf_token()) ?>' }) })
            .then(r => r.json()).then(d => DialoPal.showRewards(d.rewards)).catch(() => {});
        }
        sayResult.textContent = !heard ? 'Ses alınamadı, tekrar dene.'
          : ok ? 'Harika telaffuz!' : 'Duyulan: “' + heard + '”. Dinleyip tekrar dene';
      } catch (err) {
        sayResult.className = 'say-result bad';
        nino('nino-saskin');
        sayResult.textContent = err.message === 'not-allowed' ? 'Mikrofon izni verilmedi.' : 'Mikrofon kullanılamadı.';
      } finally {
        sayBtn.classList.remove('listening');
      }
    });
  }

  if (tryForm) {
    if (window.matchMedia('(hover: hover)').matches) tryInput.focus();
    tryForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (answer.classList.contains('shown')) return;
      const given = tryInput.value.trim();
      if (!given) { reveal(0); return; }
      const correct = mode === 'listen' ? wordEl.dataset.speak : document.getElementById('translation').textContent;
      const result = judge(given, correct);
      tryInput.classList.add(result);
      verdict.className = 'verdict ' + result;
      verdict.hidden = false;
      if (result === 'good') {
        verdict.textContent = 'Doğru!';
        if (window.DialoPal) {
          const r = tryInput.getBoundingClientRect();
          DialoPal.confetti({ count: 24, x: r.left + r.width / 2, y: r.top, spread: 120 });
        }
      } else if (result === 'near') {
        verdict.textContent = 'Neredeyse! Küçük bir yazım farkı var.';
      } else {
        verdict.textContent = '';
        const s = document.createElement('s');
        s.textContent = given;
        verdict.append(s, 'Doğrusu aşağıda.');
      }
      if (window.DialoPal) verdict.insertAdjacentHTML('afterbegin', DialoPal.char(result === 'good' ? 'lexi-aydinlanmis' : 'lexi-dusunceli', result === 'good' ? 'sm joy' : 'sm'));
      // Doğru → Bildim, neredeyse → Zorlandım, yanlış → Bilemedim önerilir
      reveal({ good: 2, near: 1, bad: 0 }[result]);
    });
  }

  // Cevap verilince kart kısa bir geri bildirim verir, sonra form gönderilir
  const gradeForm = document.querySelector('.grade');
  if (gradeForm) {
    let sending = false;
    gradeForm.addEventListener('click', (e) => {
      const btn = e.target.closest('button[name=quality]');
      if (!btn || sending) return;
      e.preventDefault();
      sending = true;
      const good = Number(btn.value) >= 3;
      document.querySelector('.card-lg').classList.add(good ? 'feedback-good' : 'feedback-bad');
      if (good && Number(btn.value) === 5 && window.DialoPal) {
        const r = btn.getBoundingClientRect();
        DialoPal.confetti({ count: 30, x: r.left + r.width / 2, y: r.top, spread: 140 });
      }
      const hidden = document.createElement('input');
      hidden.type = 'hidden'; hidden.name = 'quality'; hidden.value = btn.value;
      gradeForm.appendChild(hidden);
      gradeForm.querySelectorAll('button').forEach(b => b.disabled = true);
      setTimeout(() => gradeForm.submit(), window.DialoPal && DialoPal.reducedMotion ? 0 : 420);
    });
  }

  document.addEventListener('keydown', (e) => {
    if (!answer) return;
    // Kutuya yazarken kısayollar devre dışı
    if (e.target === tryInput && !tryInput.readOnly) return;
    if (answer.classList.contains('shown') && ['1', '2', '3', '4'].includes(e.key)) {
      answer.querySelectorAll('.grade button')[Number(e.key) - 1].click();
    }
  });
</script>
<script src="assets/ai_tools.js?v=<?= @filemtime(__DIR__ . '/assets/ai_tools.js') ?>" data-csrf="<?= e(csrf_token()) ?>"></script>
<?php page_end(); ?>
