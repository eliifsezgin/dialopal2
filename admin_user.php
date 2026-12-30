<?php
session_start();
require 'db_connect.php';
require 'csrf.php';
require 'moderation_lib.php';

$me = requireAdmin($pdo);
$userId = isset($_GET['id']) ? (int) $_GET['id'] : 0;

$stmt = $pdo->prepare(
    "SELECT id, username, email, level, created_at, last_login, is_active, is_admin,
            restricted_until, warned_at
     FROM users WHERE id = ?"
);
$stmt->execute([$userId]);
$user = $stmt->fetch(PDO::FETCH_ASSOC);
if (!$user) {
    header("Location: admin.php");
    exit;
}
$isRestricted = $user['restricted_until'] && strtotime($user['restricted_until']) > time();

// Bu kullanıcı hakkındaki tüm şikayetler
$stmt = $pdo->prepare(
    "SELECT r.id, r.match_id, r.reason, r.details, r.status, r.created_at, r.action_taken, r.admin_note,
            rep.username AS reporter, adm.username AS reviewer
     FROM user_reports r
     JOIN users rep ON rep.id = r.reporter_id
     LEFT JOIN users adm ON adm.id = r.reviewed_by
     WHERE r.reported_id = ?
     ORDER BY r.status = 'pending' DESC, r.created_at DESC"
);
$stmt->execute([$userId]);
$reports = $stmt->fetchAll(PDO::FETCH_ASSOC);
$pendingCount = count(array_filter($reports, fn($r) => $r['status'] === 'pending'));

// Kanıt: şikayet edilen sohbetlerdeki son mesajlar
$evidence = [];
$matchIds = array_values(array_unique(array_filter(array_map(fn($r) => (int) $r['match_id'], $reports))));
if ($matchIds) {
    $in = implode(',', array_fill(0, count($matchIds), '?'));
    $stmt = $pdo->prepare(
        "SELECT m.match_id, m.sender_id, u.username, m.content, m.created_at
         FROM messages m JOIN users u ON u.id = m.sender_id
         WHERE m.match_id IN ($in)
         ORDER BY m.match_id DESC, m.id ASC"
    );
    $stmt->execute($matchIds);
    foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $msg) {
        $evidence[$msg['match_id']][] = $msg;
    }
    // Her sohbetten yalnızca son 30 mesaj
    foreach ($evidence as $mid => $msgs) {
        $evidence[$mid] = array_slice($msgs, -30);
    }
}

$actionLabels = [
    'dismiss' => 'Reddedildi', 'warn' => 'Uyarıldı', 'suspend' => 'Askıya alındı',
];
function actionLabel(?string $a, array $labels): string
{
    if ($a === null) return '';
    if (str_starts_with($a, 'restrict_')) return 'Kısıtlandı (' . (int) substr($a, 9) . ' gün)';
    return $labels[$a] ?? $a;
}
?>
<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= htmlspecialchars($user['username']) ?> · Moderasyon · DialoPal</title>
<?php include 'admin_style.php'; ?>
<style>
  .grid{ display:grid; grid-template-columns: 1fr 320px; gap:22px; align-items:start; }
  @media (max-width: 800px){ .grid{ grid-template-columns:1fr; } }
  .info{ padding:14px 18px; font-size:14px; line-height:1.8; }
  .decide{ padding:16px 18px; display:flex; flex-direction:column; gap:10px; }
  .decide label{ font-size:13px; font-weight:600; }
  .decide select, .decide textarea{
    width:100%; font-family:inherit; font-size:14px; border:1px solid var(--line-strong); border-radius:var(--r-md); background:var(--field); padding:8px 10px;
  }
  .chatlog{ padding:12px 18px; font-size:13px; line-height:1.5; max-height:320px; overflow-y:auto; border-bottom:1px solid var(--line); }
  .chatlog .who{ font-weight:600; }
  .chatlog .who.target{ color:var(--bad); }
  .chatlog .t{ color:var(--muted); font-size:11px; }
  .chatlog h4{ margin:0 0 8px; font-size:12px; color:var(--muted); }
  .error{ background:var(--bad-soft); color:var(--bad); padding:12px 16px; border-radius:12px; margin-bottom:18px; }
</style>
</head>
<body class="admin">
<div class="wrap">
  <div class="admin-top">
    <h1><?= htmlspecialchars($user['username']) ?></h1>
    <div><a href="admin.php">← Şikayet listesi</a></div>
  </div>

  <?php if (isset($_GET['error'])): ?>
    <div class="error"><?= htmlspecialchars($_GET['error']) ?></div>
  <?php endif; ?>
  <?php if (isset($_GET['done'])): ?>
    <div class="flash">İşlem kaydedildi.</div>
  <?php endif; ?>

  <div class="grid">
    <div>
      <div class="panel">
        <h2>Şikayetler (<?= count($reports) ?>, bekleyen <?= $pendingCount ?>)</h2>
        <?php if (!$reports): ?>
          <div class="empty">Bu kullanıcı hakkında şikayet yok.</div>
        <?php else: ?>
          <div class="table-wrap"><table>
            <tr><th>Tarih</th><th>Şikayet eden</th><th>Sebep</th><th>Durum</th></tr>
            <?php foreach ($reports as $r): ?>
              <tr>
                <td class="muted"><?= htmlspecialchars(date('d.m.Y H:i', strtotime($r['created_at']))) ?></td>
                <td><?= htmlspecialchars($r['reporter']) ?></td>
                <td>
                  <span class="badge <?= in_array($r['reason'], ['taciz', 'uygunsuz_icerik', 'yas'], true) ? 'red' : '' ?>"><?= htmlspecialchars(REPORT_REASONS[$r['reason']] ?? $r['reason']) ?></span>
                  <?php if ($r['details']): ?><div style="margin-top:4px"><?= nl2br(htmlspecialchars($r['details'])) ?></div><?php endif; ?>
                </td>
                <td>
                  <?php if ($r['status'] === 'pending'): ?>
                    <span class="badge orange">Bekliyor</span>
                  <?php else: ?>
                    <span class="badge green"><?= htmlspecialchars(actionLabel($r['action_taken'], $actionLabels)) ?></span>
                    <div class="muted"><?= htmlspecialchars($r['reviewer'] ?? '') ?></div>
                    <?php if ($r['admin_note']): ?><div class="muted">Not: <?= htmlspecialchars($r['admin_note']) ?></div><?php endif; ?>
                  <?php endif; ?>
                </td>
              </tr>
            <?php endforeach; ?>
          </table></div>
        <?php endif; ?>
      </div>

      <div class="panel">
        <h2>Şikayet edilen sohbetler</h2>
        <?php if (!$evidence): ?>
          <div class="empty">Bu sohbetlerde kayıtlı mesaj yok.</div>
        <?php else: foreach ($evidence as $mid => $msgs): ?>
          <div class="chatlog">
            <h4>Sohbet #<?= (int) $mid ?> · son <?= count($msgs) ?> mesaj</h4>
            <?php foreach ($msgs as $m): ?>
              <div>
                <span class="t"><?= htmlspecialchars(date('d.m H:i', strtotime($m['created_at']))) ?></span>
                <span class="who <?= (int) $m['sender_id'] === $userId ? 'target' : '' ?>"><?= htmlspecialchars($m['username']) ?>:</span>
                <?= htmlspecialchars($m['content']) ?>
              </div>
            <?php endforeach; ?>
          </div>
        <?php endforeach; endif; ?>
      </div>
    </div>

    <div>
      <div class="panel">
        <h2>Hesap</h2>
        <div class="info">
          <div><b>E-posta:</b> <?= htmlspecialchars($user['email']) ?></div>
          <div><b>Seviye:</b> <?= htmlspecialchars($user['level'] ?: '-') ?></div>
          <div><b>Kayıt:</b> <?= htmlspecialchars(date('d.m.Y', strtotime($user['created_at']))) ?></div>
          <div><b>Son giriş:</b> <?= $user['last_login'] ? htmlspecialchars(date('d.m.Y H:i', strtotime($user['last_login']))) : '-' ?></div>
          <div>
            <?php if ($user['is_admin']): ?><span class="badge">Moderatör</span><?php endif; ?>
            <?php if (!$user['is_active']): ?><span class="badge red">Askıda</span><?php endif; ?>
            <?php if ($isRestricted): ?><span class="badge orange">Kısıtlı · <?= htmlspecialchars(date('d.m.Y H:i', strtotime($user['restricted_until']))) ?>'e kadar</span><?php endif; ?>
            <?php if ($user['warned_at']): ?><span class="badge">Son uyarı: <?= htmlspecialchars(date('d.m.Y', strtotime($user['warned_at']))) ?></span><?php endif; ?>
            <?php if ($user['is_active'] && !$isRestricted && !$user['is_admin']): ?><span class="badge green">Aktif</span><?php endif; ?>
          </div>
        </div>
      </div>

      <div class="panel">
        <h2>Karar ver</h2>
        <form class="decide" action="admin_action.php" method="POST"
              onsubmit="return this.action_type.value !== 'suspend' || confirm('Hesap askıya alınacak ve kullanıcı giriş yapamayacak. Emin misin?');">
          <input type="hidden" name="csrf_token" value="<?= htmlspecialchars(csrf_token()) ?>">
          <input type="hidden" name="user_id" value="<?= (int) $userId ?>">

          <label for="action_type">İşlem</label>
          <select name="action_type" id="action_type" onchange="document.getElementById('daysRow').style.display = this.value === 'restrict' ? '' : 'none'">
            <?php if ($pendingCount > 0): ?>
              <option value="dismiss">Şikayeti reddet (ihlal yok)</option>
            <?php endif; ?>
            <?php if (!$user['is_admin']): ?>
              <option value="warn">Uyar</option>
              <option value="restrict">Geçici kısıtla (eşleşme yok)</option>
              <?php if ($user['is_active']): ?><option value="suspend">Askıya al (giriş yapamaz)</option><?php endif; ?>
            <?php endif; ?>
            <?php if ($isRestricted): ?><option value="unrestrict">Kısıtlamayı kaldır</option><?php endif; ?>
            <?php if (!$user['is_active']): ?><option value="unsuspend">Askıyı kaldır</option><?php endif; ?>
          </select>

          <div id="daysRow" style="display:none">
            <label for="days">Süre</label>
            <select name="days" id="days">
              <?php foreach (MOD_RESTRICT_DAYS as $d): ?>
                <option value="<?= $d ?>" <?= $d === 3 ? 'selected' : '' ?>><?= $d ?> gün</option>
              <?php endforeach; ?>
            </select>
          </div>

          <label for="note">Not (yalnızca moderatörler görür)</label>
          <textarea name="note" id="note" rows="3" maxlength="1000"></textarea>

          <button type="submit" class="btn">Kaydet</button>
          <?php if ($pendingCount > 0): ?>
            <div class="muted">Reddet / uyar / kısıtla / askıya al, bekleyen <?= $pendingCount ?> şikayetin hepsini kapatır.</div>
          <?php endif; ?>
        </form>
      </div>
    </div>
  </div>
</div>
</body>
</html>
