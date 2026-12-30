<?php
session_start();
if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit;
}
require 'db_connect.php';
require 'csrf.php';
require 'games_lib.php';
require 'layout.php';

$userId = (int) $_SESSION['user_id'];
$hard = hardWords($pdo, $userId);

const GAMES = [
    'match'    => ['ico' => '', 'name' => 'Eşleştir',      'desc' => '6 kelimeyi Türkçe karşılığıyla eşleştir.'],
    'scramble' => ['ico' => '', 'name' => 'Harf karıştır', 'desc' => 'Karışık harflerden kelimeyi kur.'],
    'speed'    => ['ico' => '', 'name' => '60 saniye',     'desc' => 'Süre bitmeden olabildiğince çok doğru.'],
];

page_head('Kelime Oyunları', ['body_class' => 'has-tabbar']);
app_header($pdo, 'home');
?>
<main class="container">
  <div class="intro">
    <h1>Kelime oyunları</h1>
    <p>Kelimelerini oynayarak pekiştir; her oyun XP kazandırır.</p>
  </div>

  <div class="game-picks">
    <?php foreach (GAMES as $key => $g): ?>
      <button type="button" class="card game-pick" data-game="<?= $key ?>">
        <span class="tile-ico"><?= icon(['match' => 'pair', 'scramble' => 'letters', 'speed' => 'clock'][$key] ?? 'game') ?></span>
        <span><b><?= e($g['name']) ?></b><span><?= e($g['desc']) ?></span></span>
      </button>
    <?php endforeach; ?>
  </div>

  <div class="source" role="radiogroup" aria-label="Kelime kaynağı">
    Kelimeler:
    <label><input type="radio" name="source" value="mine" checked> Çalıştığım kelimeler</label>
    <label><input type="radio" name="source" value="hard" <?= count($hard) < 4 ? 'disabled' : '' ?>> Zor kelimelerim (<?= count($hard) ?>)</label>
  </div>

  <section class="card" id="stageCard" hidden aria-live="polite">
    <div class="stage-head">
      <h2 id="stageTitle"></h2>
      <button type="button" class="btn ghost sm" id="closeGame">✕ Kapat</button>
    </div>
    <div id="stage"></div>
  </section>

  <section class="card" id="hard">
    <h2 style="margin:0">Zor kelimeler destesi</h2>
    <p class="small muted" style="margin:2px 0 0">Tekrar kartlarında zorlandığın ya da en son bilemediğin kelimeler. En az 4 kelime olunca yukarıdan bu desteyle oynayabilirsin.</p>
    <?php if (!$hard): ?>
      <div class="empty" style="padding:16px 0 4px"><?= char_html('lexi-odakli') ?>Şimdilik zor kelimen yok. </div>
    <?php else: ?>
      <ul class="hard-list">
        <?php foreach ($hard as $w): ?>
          <li><b lang="en" data-speak="<?= e($w['word']) ?>"><?= e($w['word']) ?></b><span><?= e($w['translation']) ?></span></li>
        <?php endforeach; ?>
      </ul>
    <?php endif; ?>
  </section>
</main>

<script src="assets/games.js?v=<?= @filemtime(__DIR__ . '/assets/games.js') ?>"></script>
<script>
  const csrf = '<?= e(csrf_token()) ?>';
  const GAME_NAMES = <?= json_encode(array_map(fn($g) => $g['name'], GAMES), JSON_UNESCAPED_UNICODE) ?>;
  const stageCard = document.getElementById('stageCard');
  const stage = document.getElementById('stage');

  function api(params) {
    return fetch('game_api.php', {
      method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ csrf_token: csrf, ...params })
    }).then(r => r.json());
  }

  let run = 0; // her yeni oyunda artar; eski oyunun geç gelen sonucu yok sayılır
  async function start(game) {
    const myRun = ++run;
    const source = document.querySelector('input[name=source]:checked').value;
    stageCard.hidden = false;
    document.getElementById('stageTitle').textContent = GAME_NAMES[game];
    stage.innerHTML = '<div class="spinner" style="margin-top:40px"></div>';
    stageCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const data = await api({ action: 'words', source, n: game === 'speed' ? 30 : 8 });
    if (!data.words || data.words.length < 4) { stage.textContent = 'Oyun için yeterli kelime yok.'; return; }
    if (myRun !== run) return;
    const done = (res) => { if (myRun === run) finish(game, res); };
    if (game === 'match') DialoPal.games.match(stage, data.words, done);
    else if (game === 'scramble') DialoPal.games.scramble(stage, data.words, done);
    else DialoPal.games.quiz(stage, data.words, data.pool, done, { seconds: 60 });
  }

  async function finish(game, res) {
    const r = await api({ action: 'finish', game, score: res.score, total: res.total });
    stage.replaceChildren();
    const box = document.createElement('div');
    box.className = 'game-over';
    box.innerHTML = `${DialoPal.char('kiki-ozguvenli', 'lg joy')}<h3></h3><p class="muted"></p>`;
    box.querySelector('h3').textContent = `Puan: ${res.score}` + (res.total ? ` / ${res.total}` : '');
    box.querySelector('p').textContent = `${Math.round(res.ms / 1000)} saniye · +${r.xp || 0} XP`;
    const again = document.createElement('button');
    again.className = 'btn turq';
    again.textContent = 'Tekrar oyna';
    again.onclick = () => start(game);
    box.appendChild(again);
    stage.appendChild(box);
    DialoPal.confetti && DialoPal.confetti({ count: 50 });
    DialoPal.showRewards && DialoPal.showRewards(r.rewards);
  }

  document.querySelectorAll('.game-pick').forEach(b => b.addEventListener('click', () => start(b.dataset.game)));
  document.getElementById('closeGame').addEventListener('click', () => { run++; stageCard.hidden = true; stage.replaceChildren(); });
  if (location.hash === '#hard' && !document.querySelector('input[value=hard]').disabled) {
    document.querySelector('input[value=hard]').checked = true;
  }
</script>
<?php page_end(); ?>
