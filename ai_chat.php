<?php
session_start();
if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit;
}
require 'db_connect.php';
require 'csrf.php';
require 'ai_lib.php';

$userId = (int) $_SESSION['user_id'];
$chatId = isset($_GET['id']) ? (int) $_GET['id'] : 0;

$chat = null;
$messages = [];
if ($chatId > 0) {
    $stmt = $pdo->prepare("SELECT id, personality, tone, scenario, mission, mission_done_at FROM ai_chats WHERE id = ? AND user_id = ?");
    $stmt->execute([$chatId, $userId]);
    $chat = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$chat) {
        header("Location: ai_chat.php");
        exit;
    }
    $stmt = $pdo->prepare("SELECT sender, content, created_at FROM ai_messages WHERE ai_chat_id = ? ORDER BY id ASC");
    $stmt->execute([$chatId]);
    $messages = $stmt->fetchAll(PDO::FETCH_ASSOC);
} else {
    $stmt = $pdo->prepare(
        "SELECT id, personality, tone, scenario, last_message_at FROM ai_chats
         WHERE user_id = ? ORDER BY last_message_at DESC LIMIT 10"
    );
    $stmt->execute([$userId]);
    $previousChats = $stmt->fetchAll(PDO::FETCH_ASSOC);
}

$remainingToday = max(0, AI_DAILY_MESSAGE_LIMIT - aiMessagesToday($pdo, $userId));

function scenarioLabel(string $key): string
{
    return AI_SCENARIOS[$key]['label'] ?? 'Sohbet';
}
require 'layout.php';


page_head('AI Arkadaş', ['body_class' => 'has-tabbar']);
app_header($pdo, 'ai');
?>

<?php if (!$chat): ?>
<main class="container">
  <div class="intro with-char">
    <?= char_html('kiki-konuskan', 'alive') ?>
    <div>
      <h1>AI Arkadaş</h1>
      <p>Yargısız pratik: hata yapmaktan korkma. Hatalarını nazikçe düzeltir.</p>
    </div>
  </div>

  <?php if (isset($_GET['error'])): ?>
    <div class="notice"><div><b>Sohbet başlatılamadı</b>Lütfen bir senaryo ve konuşma tarzı seç.</div></div>
  <?php endif; ?>

  <div class="layout">
    <form class="card" action="ai_chat_create.php" method="POST">
      <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">

      <h2 class="step-title">1. Senaryo seç</h2>
      <div class="scenarios" role="radiogroup" aria-label="Senaryo">
        <?php $first = true; foreach (AI_SCENARIOS as $key => $s): ?>
          <label class="scenario">
            <input type="radio" name="scenario" value="<?= e($key) ?>" <?= $first ? 'checked' : '' ?>>
            <span class="box">
              <b><?= e($s['label']) ?></b><small><?= e($s['desc']) ?></small>
              <?php if (isset(AI_MISSIONS[$key])): ?><small class="m-tag">Görevli · +<?= MISSION_XP ?> XP</small><?php endif; ?>
            </span>
          </label>
        <?php $first = false; endforeach; ?>
      </div>

      <h2 class="step-title">2. Konuşma tarzı</h2>
      <div class="chips">
        <div class="chip-group" role="radiogroup" aria-label="Kişilik">
          <?php foreach (AI_PERSONALITIES as $key => $label): ?>
            <label class="chip"><input type="radio" name="personality" value="<?= e($key) ?>" <?= $key === 'samimi' ? 'checked' : '' ?>><span><?= e($label) ?></span></label>
          <?php endforeach; ?>
        </div>
        <div class="chip-group" role="radiogroup" aria-label="Ton">
          <?php foreach (AI_TONES as $key => $label): ?>
            <label class="chip"><input type="radio" name="tone" value="<?= e($key) ?>" <?= $key === 'esprili' ? 'checked' : '' ?>><span><?= e($label) ?></span></label>
          <?php endforeach; ?>
        </div>
      </div>

      <div class="setup-foot">
        <span class="small muted">Bugün kalan mesaj hakkın: <b><?= $remainingToday ?></b></span>
        <button type="submit" class="btn lg">Sohbeti başlat</button>
      </div>
    </form>

    <aside>
      <h2 class="section-title">Önceki sohbetlerin</h2>
      <?php if (empty($previousChats)): ?>
        <p class="section-sub">Henüz sohbet yok. İlkini başlat!</p>
      <?php else: ?>
        <div class="prev-list">
          <?php foreach ($previousChats as $pc): ?>
            <a href="ai_chat.php?id=<?= (int) $pc['id'] ?>">
              <?= e(scenarioLabel($pc['scenario'])) ?>
              <span class="when"><?= e(date('d.m H:i', strtotime($pc['last_message_at']))) ?></span>
            </a>
          <?php endforeach; ?>
        </div>
      <?php endif; ?>
    </aside>
  </div>
</main>

<?php else: ?>
<main class="chat-page">
  <div class="chat-shell">
    <div class="chat-header">
      <div class="who">
        <span class="avatar ai-avatar" aria-hidden="true"><?= icon('ai') ?></span>
        <div>
          <h2><?= e(scenarioLabel($chat['scenario'])) ?></h2>
          <div class="sub"><?= e((AI_PERSONALITIES[$chat['personality']] ?? '') . ' · ' . (AI_TONES[$chat['tone']] ?? '')) ?> · Bugün kalan: <span id="remaining"><?= $remainingToday ?></span></div>
        </div>
      </div>
      <div class="chat-actions">
        <button type="button" class="btn ghost sm" onclick="openWordHunt()" title="Kelime avla">Avla</button>
        <button type="button" class="btn ghost sm" onclick="DialoPal.ai.report('ai', chatId)" title="Sohbet karnem">Karne</button>
        <a href="ai_chat.php" class="btn ghost sm">Yeni sohbet</a>
      </div>
    </div>

    <?php if (!empty($chat['mission']) && isset(AI_MISSIONS[$chat['mission']])): ?>
      <div class="mission<?= $chat['mission_done_at'] ? ' done' : '' ?>" id="mission">
        <span><b>Görev:</b> <?= e(AI_MISSIONS[$chat['mission']]['goal']) ?> <span class="m-xp">+<?= MISSION_XP ?> XP</span></span>
      </div>
    <?php endif; ?>
    <div class="messages" id="messages" aria-live="polite">
      <?php foreach ($messages as $m): ?>
        <?php if ($m['sender'] === 'ai'): [$reply, $correction] = aiSplitContent($m['content']); ?>
          <div class="msg theirs" lang="en"><?= e($reply) ?></div>
          <?php if ($correction !== null): ?>
            <div class="correction"><b>Düzeltme:</b> <?= e($correction) ?></div>
          <?php endif; ?>
        <?php else: ?>
          <div class="msg mine"><?= e($m['content']) ?></div>
        <?php endif; ?>
      <?php endforeach; ?>
      <div class="typing" id="typing" aria-label="yazıyor"><i></i><i></i><i></i></div>
    </div>

    <div class="chat-warning" id="warningBox" role="alert"></div>
    <?php if (count($messages) <= 1): ?>
      <div class="starters" id="starters">
        <button type="button" lang="en">Hello!</button>
        <button type="button" lang="en">Can you help me?</button>
        <button type="button" lang="en">Sorry, can you say that again?</button>
      </div>
    <?php endif; ?>
    <div class="hunt-hint">Bilmediğin bir kelimeyi seç, “Avla” ile listene ekle.</div>
    <form class="composer" id="composer">
      <label for="messageInput" class="sr-only">Mesaj</label>
      <textarea id="messageInput" placeholder="İngilizce yazmayı dene..." rows="1" required></textarea>
      <button type="submit" id="sendBtn" class="btn">Gönder</button>
    </form>
  </div>
</main>

<script>
  const chatId = <?= (int) $chatId ?>;
  const csrfToken = <?= json_encode(csrf_token()) ?>;
  const messagesEl = document.getElementById('messages');
  const typingEl = document.getElementById('typing');
  const remainingEl = document.getElementById('remaining');
  const composer = document.getElementById('composer');
  const input = document.getElementById('messageInput');
  const sendBtn = document.getElementById('sendBtn');
  const warningBox = document.getElementById('warningBox');

  function scrollToBottom() { messagesEl.scrollTop = messagesEl.scrollHeight; }
  scrollToBottom();

  function add(cls, text, prefix) {
    const div = document.createElement('div');
    div.className = cls;
    if (prefix) {
      const b = document.createElement('b');
      b.textContent = prefix + ' ';
      div.appendChild(b);
    }
    div.appendChild(document.createTextNode(text));
    messagesEl.insertBefore(div, typingEl);
    scrollToBottom();
    return div;
  }

  function autoGrow() {
      input.style.height = 'auto';
      input.style.height = Math.min(input.scrollHeight, 120) + 'px';
      input.style.overflowY = input.scrollHeight > 120 ? 'auto' : 'hidden';
    }
  input.addEventListener('input', autoGrow);

  document.querySelectorAll('#starters button').forEach(b => b.addEventListener('click', () => {
    input.value = b.textContent;
    composer.requestSubmit();
  }));

  composer.addEventListener('submit', async (e) => {
    e.preventDefault();
    const content = input.value.trim();
    if (!content || sendBtn.disabled) return;

    warningBox.style.display = 'none';
    sendBtn.disabled = true;
    const starters = document.getElementById('starters');
    if (starters) starters.remove();
    const userBubble = add('msg mine', content);
    input.value = '';
    autoGrow();
    typingEl.style.display = 'flex';
    scrollToBottom();

    try {
      const res = await fetch('ai_chat_send.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        credentials: 'same-origin',
        body: new URLSearchParams({ chat_id: chatId, content, csrf_token: csrfToken })
      });
      const data = await res.json();
      if (!data.success) {
        userBubble.remove();
        input.value = content;
        warningBox.textContent = data.message || 'Mesaj gönderilemedi, tekrar dene.';
        warningBox.style.display = 'block';
        return;
      }
      const reply = add('msg theirs', data.reply);
      reply.lang = 'en';
      if (data.correction) add('correction', data.correction, 'Düzeltme:');
      if (window.DialoPal) DialoPal.showRewards(data.rewards);
      if (data.mission_done) {
        const m = document.getElementById('mission');
        if (m) { m.classList.add('done'); }
        DialoPal.confetti && DialoPal.confetti({ count: 90 });
        DialoPal.toast && DialoPal.toast(DialoPal.char('kiki-coskulu') + 'Görev tamamlandı! Harika iş.');
      }
      if (data.nudge) {
        const n = add('nudge', 'Harika gidiyorsun! Artık gerçek biriyle konuşmayı denemeye ne dersin? ');
        const a = document.createElement('a');
        a.href = 'matchmaking.php';
        a.textContent = 'Partner bul →';
        n.appendChild(a);
      }
      if (remainingEl) remainingEl.textContent = Math.max(0, Number(remainingEl.textContent) - 1);
    } catch (err) {
      userBubble.remove();
      input.value = content;
      warningBox.textContent = 'Bağlantı sorunu, tekrar dene.';
      warningBox.style.display = 'block';
    } finally {
      typingEl.style.display = 'none';
      sendBtn.disabled = false;
      input.focus();
    }
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); composer.requestSubmit(); }
  });
</script>
<script src="assets/word_hunt.js?v=<?= @filemtime(__DIR__ . '/assets/word_hunt.js') ?>" data-csrf="<?= e(csrf_token()) ?>"></script>
<script src="assets/ai_tools.js?v=<?= @filemtime(__DIR__ . '/assets/ai_tools.js') ?>" data-csrf="<?= e(csrf_token()) ?>"></script>
<script>DialoPal.ai.attachPolish(document.getElementById('messages'));</script>
<?php endif; ?>
<?php page_end(); ?>
