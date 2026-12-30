<?php /* Ana sayfa günlük rota kartı; yalnızca dashboard.php içinden kullanılır. */ if (!isset($planSteps)) { http_response_code(404); exit; } ?>
  <?php if (!in_array('plan', $hiddenCards, true)): ?>
  <section class="card plan-card" id="plan" aria-labelledby="planTitle">
    <div class="plan-head">
      <h2 id="planTitle">Bugünkü rotan</h2>
      <span class="badge <?= $planLeft ? '' : 'green' ?>"><?= $planLeft ? "$planLeft dk kaldı" : '✓ Rota tamam' ?></span>
    </div>
    <form method="POST" class="seg" aria-label="Günlük süre">
      <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>"><input type="hidden" name="pref" value="minutes">
      <?php foreach ([5, 10, 20] as $m): ?>
        <button type="submit" name="value" value="<?= $m ?>" class="btn sm <?= $m === $minutes ? '' : 'light' ?>" aria-pressed="<?= $m === $minutes ? 'true' : 'false' ?>"><?= $m ?> dk</button>
      <?php endforeach; ?>
    </form>
    <ol class="plan-steps">
      <?php foreach ($planSteps as [$kind, $min, $title, $desc, $href, $done]): ?>
        <li class="<?= $done ? 'done' : '' ?>">
          <span class="plan-ico" aria-hidden="true"><?= $done ? icon('check') : $min ?></span>
          <span class="plan-txt"><b><?= e($title) ?> · <?= $min ?> dk</b><small><?= e($desc) ?></small></span>
          <?php if ($kind === 'reflect' && !$done): ?>
            <form method="POST" class="reflect" id="reflect" aria-label="Günü değerlendir">
              <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>"><input type="hidden" name="pref" value="reflect">
              <?php foreach (['kolay' => 'Kolaydı', 'iyi' => 'İyiydi', 'zor' => 'Zorlandım'] as $v => $l): ?>
                <button type="submit" name="value" value="<?= $v ?>" class="btn light sm"><?= $l ?></button>
              <?php endforeach; ?>
            </form>
          <?php elseif (!$done): ?>
            <a class="btn light sm" href="<?= e($href) ?>">Başla</a>
          <?php else: ?>
            <span class="sr-only">tamamlandı</span>
          <?php endif; ?>
        </li>
      <?php endforeach; ?>
    </ol>
    <form method="POST" class="hide-card"><input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>"><input type="hidden" name="pref" value="hide"><button class="link-btn" name="value" value="plan">Bu kartı gizle</button></form>
  </section>
  <?php endif; ?>
