<?php
session_start();
if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit;
}
require 'db_connect.php';
require 'csrf.php';
require 'moderation_lib.php';
require 'friends_lib.php';
require 'interests_lib.php';

$myId = $_SESSION['user_id'];
$matchId = isset($_GET['id']) ? (int) $_GET['id'] : 0;

$stmt = $pdo->prepare(
    "SELECT m.id, m.status, m.kind, m.user1_id, m.user2_id, u1.username AS u1_name, u2.username AS u2_name
     FROM matches m
     JOIN users u1 ON u1.id = m.user1_id
     JOIN users u2 ON u2.id = m.user2_id
     WHERE m.id = ? AND (m.user1_id = ? OR m.user2_id = ?)"
);
$stmt->execute([$matchId, $myId, $myId]);
$match = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$match) {
    header("Location: dashboard.php");
    exit;
}

$partnerName = ((int) $match['user1_id'] === (int) $myId) ? $match['u2_name'] : $match['u1_name'];
$isEnded = $match['status'] !== 'active';
$partnerId = ((int) $match['user1_id'] === (int) $myId) ? (int) $match['user2_id'] : (int) $match['user1_id'];
$friendState = friendStatus($pdo, (int) $myId, $partnerId);
$isFriendChat = $match['kind'] === 'friend';

// Konu önerileri: iki kişinin ortak ilgi alanları ve benim seviyem
$stmt = $pdo->prepare("SELECT id, interests, level FROM users WHERE id IN (?, ?)");
$stmt->execute([$myId, $partnerId]);
$pair = [];
foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $row) { $pair[(int) $row['id']] = $row; }
$topics = topicSuggestions($pair[(int) $myId]['interests'] ?? null, $pair[$partnerId]['interests'] ?? null, $pair[(int) $myId]['level'] ?? 'A1');

$stmt = $pdo->prepare(
    "SELECT id, sender_id, content, created_at FROM messages WHERE match_id = ? ORDER BY id ASC"
);
$stmt->execute([$matchId]);
$messages = $stmt->fetchAll(PDO::FETCH_ASSOC);
$lastId = count($messages) ? (int) end($messages)['id'] : 0;
require 'layout.php';

page_head('Sohbet · ' . $partnerName, ['body_class' => 'has-tabbar']);
app_header($pdo, $isFriendChat ? 'friends' : 'partner');
?>
<main class="chat-page">
  <div class="chat-shell">
    <div class="chat-header">
      <div class="who">
        <span class="avatar" aria-hidden="true"><?= e(mb_strtoupper(mb_substr($partnerName, 0, 1))) ?></span>
        <div>
          <h2><?= e($partnerName) ?></h2>
          <div class="sub"><?= $isEnded ? 'Sohbet sona erdi' : ($friendState === 'accepted' ? 'Arkadaşın' : 'Konuşma partnerin') ?></div>
        </div>
      </div>
      <details class="menu">
        <summary class="btn ghost sm" aria-label="Sohbet seçenekleri">⋯</summary>
        <div class="menu-list">
          <?php if ($friendState === null): ?>
            <button type="button" id="friendBtn" onclick="friendRequest()">Arkadaş ekle</button>
          <?php elseif ($friendState === 'pending_out'): ?>
            <button type="button" disabled>İstek gönderildi</button>
          <?php elseif ($friendState === 'pending_in'): ?>
            <button type="button" id="friendBtn" onclick="friendRequest()">İsteği kabul et</button>
          <?php endif; ?>
          <button type="button" onclick="closeMenu(); openWordHunt()">Kelime avla</button>
          <button type="button" onclick="closeMenu(); DialoPal.ai.report('match', matchId)">Sohbet karnem</button>
          <button type="button" onclick="openReport()">Şikayet et</button>
          <?php if (!$isEnded): ?>
            <button type="button" onclick="blockPartner()">Engelle</button>
            <button type="button" class="danger" onclick="endChat()">Sohbeti bitir</button>
          <?php endif; ?>
        </div>
      </details>
    </div>

    <?php if ($isEnded): ?>
      <div class="chat-banner">Bu sohbet sona erdi. <?php if ($friendState === null): ?><a href="#" onclick="friendRequest(); return false;" id="friendBanner">Arkadaş olarak ekle</a> · <?php endif; ?><a href="matchmaking.php">Yeni partner bul</a></div>
    <?php endif; ?>

    <div class="messages" id="messages" aria-live="polite">
      <?php if (count($messages) === 0): ?>
        <div class="chat-note" id="emptyHint"><?= char_html('yuki-hayran', 'joy') ?>Henüz mesaj yok. İlk merhabayı sen de! <br><span lang="en">“Hi! Nice to meet you. Where are you from?”</span></div>
      <?php endif; ?>
      <?php foreach ($messages as $m): ?>
        <?php $mine = (int) $m['sender_id'] === (int) $myId; ?>
        <div class="msg <?= $mine ? 'mine' : 'theirs' ?>"><?= e($m['content']) ?><span class="meta"><?= e(date('H:i', strtotime($m['created_at']))) ?></span></div>
      <?php endforeach; ?>
    </div>

    <?php if (!$isEnded): ?>
      <div class="chat-warning" id="warningBox" role="alert"></div>
      <div class="topic-bar" id="topicBar" hidden>
        <span class="topic-q" id="topicQ" lang="en"></span>
        <button type="button" class="btn turq sm" id="topicUse">Kullan</button>
        <button type="button" class="btn ghost sm" id="topicNext" aria-label="Başka konu">Başka</button>
        <button type="button" class="btn ghost sm" id="topicClose" aria-label="Kapat">✕</button>
      </div>
      <div class="hunt-hint"><button type="button" class="link-btn" id="topicBtn">Ne konuşsak?</button> · Bilmediğin bir kelimeyi seç, “Avla” ile listene ekle.</div>
      <form class="composer" id="composer">
        <label for="messageInput" class="sr-only">Mesaj</label>
        <textarea id="messageInput" placeholder="Bir şeyler yaz..." rows="1" required></textarea>
        <button type="submit" id="sendBtn" class="btn turq">Gönder</button>
      </form>
    <?php endif; ?>
  </div>
</main>

<div class="modal-bg" id="reportModal" role="dialog" aria-modal="true" aria-labelledby="reportTitle">
  <div class="modal">
    <h3 id="reportTitle"><?= e($partnerName) ?> kullanıcısını şikayet et</h3>
    <p>Şikayetin moderatörlerimiz tarafından incelenir. Karşı taraf kimin şikayet ettiğini görmez.</p>
    <form id="reportForm">
      <?php foreach (REPORT_REASONS as $key => $label): ?>
        <label class="choice"><input type="radio" name="reason" value="<?= e($key) ?>"> <?= e($label) ?></label>
      <?php endforeach; ?>
      <div class="field"><textarea name="details" maxlength="1000" rows="3" placeholder="İstersen ayrıntı ekle (isteğe bağlı)"></textarea></div>
      <label class="choice"><input type="checkbox" name="also_block" value="1" checked> Bu kişiyi engelle (bir daha eşleşmezsiniz)</label>
      <div class="alert error" id="reportMsg" style="display:none"></div>
      <div class="actions-row">
        <button type="button" class="btn light" onclick="closeReport()">Vazgeç</button>
        <button type="submit" class="btn red">Şikayet et</button>
      </div>
    </form>
  </div>
</div>

<script>
  const matchId = <?= (int) $matchId ?>;
  const myId = <?= (int) $myId ?>;
  const partnerId = <?= (int) $partnerId ?>;

  // Konu önerisi
  const TOPICS = <?= json_encode(array_column($topics, 'q'), JSON_HEX_TAG | JSON_UNESCAPED_UNICODE) ?>;
  let topicIdx = -1;
  const topicBar = document.getElementById('topicBar');
  function nextTopic() {
    if (!TOPICS.length || !topicBar) return;
    topicIdx = (topicIdx + 1) % TOPICS.length;
    document.getElementById('topicQ').textContent = TOPICS[topicIdx];
    topicBar.hidden = false;
  }
  document.getElementById('topicBtn')?.addEventListener('click', nextTopic);
  document.getElementById('topicNext')?.addEventListener('click', nextTopic);
  document.getElementById('topicClose')?.addEventListener('click', () => { topicBar.hidden = true; });
  document.getElementById('topicUse')?.addEventListener('click', () => {
    const input = document.getElementById('messageInput');
    input.value = TOPICS[topicIdx];
    input.dispatchEvent(new Event('input'));
    input.focus();
    topicBar.hidden = true;
  });
  const csrfToken = <?= json_encode(csrf_token()) ?>;
  let lastId = <?= (int) $lastId ?>;
  const messagesEl = document.getElementById('messages');
  const seen = new Set();

  function scrollToBottom() { messagesEl.scrollTop = messagesEl.scrollHeight; }
  scrollToBottom();

  // Yerel saat (toISOString UTC verir, saat yanlış görünürdü)
  function localNow() {
    const d = new Date(), p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }

  function renderMessage(m) {
    if (seen.has(Number(m.id))) return;   // gönderim ve yoklama aynı mesajı iki kez getirmesin
    seen.add(Number(m.id));
    const hint = document.getElementById('emptyHint');
    if (hint) hint.remove();

    const div = document.createElement('div');
    div.className = 'msg ' + (m.sender_id == myId ? 'mine' : 'theirs');
    div.appendChild(document.createTextNode(m.content));
    const time = document.createElement('span');
    time.className = 'meta';
    const d = new Date(m.created_at.replace(' ', 'T'));
    time.textContent = d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    div.appendChild(time);
    messagesEl.appendChild(div);
    scrollToBottom();
  }

  // Günlük mesaj hedefi tamamlanınca (sunucu streak döner) günde bir kez kutla
  function celebrateStreak(streak) {
    if (!streak || !window.DialoPal) return;
    const key = 'dp_streak_' + myId;
    const today = new Date().toDateString();
    if (localStorage.getItem(key) === today) return;
    localStorage.setItem(key, today);
    DialoPal.toast(DialoPal.char('kiki-coskulu') + `Günlük hedef tamam! Serin: <b>${Number(streak)} gün</b>`);
    DialoPal.confetti({ count: 60, y: window.innerHeight - 140, spread: 220 });
  }

  async function poll() {
    try {
      const res = await fetch(`chat_poll.php?match_id=${matchId}&after=${lastId}`, { credentials: 'same-origin' });
      const data = await res.json();
      (data.messages || []).forEach(m => { renderMessage(m); lastId = Math.max(lastId, Number(m.id)); });
    } catch (e) { /* sessizce yeniden dener */ }
    setTimeout(poll, 2500);
  }
  setTimeout(poll, 2500);

  const composer = document.getElementById('composer');
  if (composer) {
    const input = document.getElementById('messageInput');
    const sendBtn = document.getElementById('sendBtn');
    const warningBox = document.getElementById('warningBox');

    function autoGrow() {
      input.style.height = 'auto';
      input.style.height = Math.min(input.scrollHeight, 120) + 'px';
      input.style.overflowY = input.scrollHeight > 120 ? 'auto' : 'hidden';
    }
    input.addEventListener('input', autoGrow);

    composer.addEventListener('submit', async (e) => {
      e.preventDefault();
      const content = input.value.trim();
      if (!content) return;
      warningBox.style.display = 'none';
      sendBtn.disabled = true;
      try {
        const res = await fetch('chat_send.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          credentials: 'same-origin',
          body: new URLSearchParams({ match_id: matchId, content, csrf_token: csrfToken })
        });
        const data = await res.json();
        if (data.success) {
          renderMessage({ id: data.id, sender_id: myId, content,
            created_at: localNow() });
          lastId = Math.max(lastId, Number(data.id));
          input.value = '';
          autoGrow();
          celebrateStreak(data.streak);
          if (window.DialoPal) DialoPal.showRewards(data.rewards);
        } else {
          warningBox.textContent = data.message || 'Mesaj gönderilemedi, tekrar dene.';
          warningBox.style.display = 'block';
        }
      } catch (e) {
        warningBox.textContent = 'Mesaj gönderilemedi, tekrar dene.';
        warningBox.style.display = 'block';
      } finally {
        sendBtn.disabled = false;
        input.focus();
      }
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); composer.requestSubmit(); }
    });
  }

  async function moderate(params) {
    const res = await fetch('chat_moderate.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      credentials: 'same-origin',
      body: new URLSearchParams({ match_id: matchId, csrf_token: csrfToken, ...params })
    });
    return res.json();
  }

  const reportModal = document.getElementById('reportModal');
  function closeMenu() { document.querySelector('.menu').removeAttribute('open'); }
  function openReport() { closeMenu(); reportModal.classList.add('open'); reportModal.querySelector('input').focus(); }
  function closeReport() { reportModal.classList.remove('open'); }
  reportModal.addEventListener('click', (e) => { if (e.target === reportModal) closeReport(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeReport(); closeMenu(); } });

  document.getElementById('reportForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const msg = document.getElementById('reportMsg');
    const reason = form.querySelector('input[name="reason"]:checked');
    const showErr = (t) => { msg.textContent = t; msg.style.display = 'block'; };
    if (!reason) { showErr('Lütfen bir sebep seç.'); return; }
    try {
      const data = await moderate({
        action: 'report', reason: reason.value, details: form.details.value,
        also_block: form.also_block.checked ? '1' : ''
      });
      if (!data.success) throw new Error();
      alert('Şikayetin alındı. Teşekkürler.');
      window.location.href = data.blocked ? 'dashboard.php' : window.location.href;
    } catch (err) {
      showErr('Şikayet gönderilemedi, tekrar dene.');
    }
  });

  async function blockPartner() {
    closeMenu();
    if (!confirm('Bu kişiyi engellemek istediğine emin misin? Sohbet sona erecek ve bir daha eşleşmeyeceksiniz.')) return;
    try {
      const data = await moderate({ action: 'block' });
      if (data.success) window.location.href = 'dashboard.php';
    } catch (err) {
      alert('Engelleme başarısız oldu, tekrar dene.');
    }
  }

  async function friendRequest() {
    closeMenu();
    try {
      const res = await fetch('friend_action.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        credentials: 'same-origin',
        body: new URLSearchParams({ ajax: 1, action: 'request', user_id: partnerId, csrf_token: csrfToken })
      });
      const data = await res.json();
      if (!data.success) { alert(data.message || 'İstek gönderilemedi.'); return; }
      const btn = document.getElementById('friendBtn');
      const done = data.status === 'accepted' ? 'Arkadaşsınız' : 'İstek gönderildi';
      if (btn) { btn.textContent = done; btn.disabled = true; }
      const banner = document.getElementById('friendBanner');
      if (banner) banner.replaceWith(document.createTextNode(done));
      // Menü kapandığı için sonucu bildirimle de göster
      if (window.DialoPal && DialoPal.toast) DialoPal.toast(done);
    } catch (e) {
      alert('İstek gönderilemedi, tekrar dene.');
    }
  }

  function endChat() {
    closeMenu();
    if (!confirm('Bu sohbeti sonlandırmak istediğine emin misin?')) return;
    fetch('chat_end.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      credentials: 'same-origin',
      body: new URLSearchParams({ match_id: matchId, csrf_token: csrfToken })
    }).then(() => window.location.reload());
  }
  <?php foreach ($messages as $m): ?>seen.add(<?= (int) $m['id'] ?>);<?php endforeach; ?>
</script>
<script src="assets/word_hunt.js?v=<?= @filemtime(__DIR__ . '/assets/word_hunt.js') ?>" data-csrf="<?= e(csrf_token()) ?>"></script>
<script src="assets/ai_tools.js?v=<?= @filemtime(__DIR__ . '/assets/ai_tools.js') ?>" data-csrf="<?= e(csrf_token()) ?>"></script>
<script>DialoPal.ai.attachPolish(document.getElementById('messages'));</script>
<?php page_end(); ?>
