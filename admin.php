<?php
session_start();
require 'db_connect.php';
require 'csrf.php';
require 'moderation_lib.php';

$me = requireAdmin($pdo);
$tab = ($_GET['tab'] ?? 'pending') === 'sanctioned' ? 'sanctioned' : 'pending';

$stats = $pdo->query(
    "SELECT
        (SELECT COUNT(*) FROM user_reports WHERE status = 'pending') AS pending_reports,
        (SELECT COUNT(DISTINCT reported_id) FROM user_reports WHERE status = 'pending') AS reported_users,
        (SELECT COUNT(*) FROM users WHERE restricted_until > NOW()) AS restricted_users,
        (SELECT COUNT(*) FROM users WHERE is_active = 0) AS suspended_users"
)->fetch(PDO::FETCH_ASSOC);

if ($tab === 'pending') {
    // Bekleyen şikayetler, kullanıcı bazında; en çok farklı kişiden şikayet alan en üstte
    $rows = $pdo->query(
        "SELECT u.id, u.username, u.is_active, u.restricted_until,
                COUNT(*) AS report_count,
                COUNT(DISTINCT r.reporter_id) AS reporter_count,
                GROUP_CONCAT(DISTINCT r.reason) AS reasons,
                MAX(r.created_at) AS last_report
         FROM user_reports r JOIN users u ON u.id = r.reported_id
         WHERE r.status = 'pending'
         GROUP BY u.id, u.username, u.is_active, u.restricted_until
         ORDER BY reporter_count DESC, last_report DESC"
    )->fetchAll(PDO::FETCH_ASSOC);
} else {
    $rows = $pdo->query(
        "SELECT id, username, is_active, restricted_until, warned_at
         FROM users
         WHERE is_active = 0 OR restricted_until > NOW()
         ORDER BY username"
    )->fetchAll(PDO::FETCH_ASSOC);
}

$reasonBadges = function (?string $csv): string {
    $out = '';
    foreach (array_filter(explode(',', (string) $csv)) as $r) {
        $cls = in_array($r, ['taciz', 'uygunsuz_icerik', 'yas'], true) ? 'badge red' : 'badge';
        $out .= '<span class="' . $cls . '">' . htmlspecialchars(REPORT_REASONS[$r] ?? $r) . '</span>';
    }
    return $out;
};
?>
<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Moderasyon · DialoPal</title>
<?php include 'admin_style.php'; ?>
</head>
<body class="admin">
<div class="wrap">
  <div class="admin-top">
    <h1>Moderasyon paneli</h1>
    <div>
      <span class="muted" style="color:#fff;opacity:.8"><?= htmlspecialchars($me['username']) ?></span>
      <a href="dashboard.php">← Uygulamaya dön</a>
    </div>
  </div>

  <?php if (isset($_GET['done'])): ?>
    <div class="flash">İşlem kaydedildi.</div>
  <?php endif; ?>

  <div class="cards">
    <div class="card"><div class="label">Bekleyen şikayet</div><div class="value"><?= (int) $stats['pending_reports'] ?></div></div>
    <div class="card"><div class="label">Şikayet edilen kişi</div><div class="value"><?= (int) $stats['reported_users'] ?></div></div>
    <div class="card"><div class="label">Kısıtlı</div><div class="value"><?= (int) $stats['restricted_users'] ?></div></div>
    <div class="card"><div class="label">Askıda</div><div class="value"><?= (int) $stats['suspended_users'] ?></div></div>
  </div>

  <div style="margin-bottom:12px">
    <a class="btn <?= $tab === 'pending' ? '' : 'light' ?>" href="admin.php">Bekleyen şikayetler</a>
    <a class="btn <?= $tab === 'sanctioned' ? '' : 'light' ?>" href="admin.php?tab=sanctioned">Kısıtlı / askıdaki hesaplar</a>
  </div>

  <div class="panel">
    <?php if (!$rows): ?>
      <div class="empty"><?= $tab === 'pending' ? 'İncelenecek şikayet yok. ' : 'Kısıtlı veya askıda hesap yok.' ?></div>
    <?php elseif ($tab === 'pending'): ?>
      <div class="table-wrap"><table>
        <tr><th>Kullanıcı</th><th>Şikayet</th><th>Sebepler</th><th>Son şikayet</th><th></th></tr>
        <?php foreach ($rows as $r): ?>
          <tr>
            <td>
              <b><?= htmlspecialchars($r['username']) ?></b>
              <?php if (!$r['is_active']): ?><span class="badge red">Askıda</span><?php endif; ?>
              <?php if ($r['restricted_until'] && strtotime($r['restricted_until']) > time()): ?><span class="badge orange">Kısıtlı</span><?php endif; ?>
              <?php if ($r['reporter_count'] >= REPORT_RESTRICT_THRESHOLD): ?><div class="muted">Eşleştirmeden otomatik çıkarıldı</div><?php endif; ?>
            </td>
            <td><?= (int) $r['report_count'] ?> <span class="muted">(<?= (int) $r['reporter_count'] ?> kişi)</span></td>
            <td><?= $reasonBadges($r['reasons']) ?></td>
            <td class="muted"><?= htmlspecialchars(date('d.m.Y H:i', strtotime($r['last_report']))) ?></td>
            <td><a class="btn" href="admin_user.php?id=<?= (int) $r['id'] ?>">İncele</a></td>
          </tr>
        <?php endforeach; ?>
      </table></div>
    <?php else: ?>
      <div class="table-wrap"><table>
        <tr><th>Kullanıcı</th><th>Durum</th><th></th></tr>
        <?php foreach ($rows as $r): ?>
          <tr>
            <td><b><?= htmlspecialchars($r['username']) ?></b></td>
            <td>
              <?php if (!$r['is_active']): ?><span class="badge red">Askıda</span><?php endif; ?>
              <?php if ($r['restricted_until'] && strtotime($r['restricted_until']) > time()): ?>
                <span class="badge orange">Kısıtlı · <?= htmlspecialchars(date('d.m.Y H:i', strtotime($r['restricted_until']))) ?>'e kadar</span>
              <?php endif; ?>
            </td>
            <td><a class="btn light" href="admin_user.php?id=<?= (int) $r['id'] ?>">Aç</a></td>
          </tr>
        <?php endforeach; ?>
      </table></div>
    <?php endif; ?>
  </div>
</div>
</body>
</html>
