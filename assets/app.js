// DialoPal ortak davranışları. Tüm sayfaların sonunda footer.php tarafından yüklenir.
//   1 Tema            5 Bildirim, ödül, kutlama
//   2 Sayfa girişi     6 Formlar (kontrol, yükleniyor)
//   3 Sayı ve çubuk    7 Şifre alanı
//   4 Sayfa geçişi     8 Girişte selamlaşan karakterler
// Sistemde "hareketi azalt" açıksa yalnızca işlevsel kısımlar çalışır.
(function () {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DP = (window.DialoPal = window.DialoPal || {});
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  DP.reducedMotion = reduced;

  /* ---------- 1. Tema ---------- */
  const root = document.documentElement;
  const paintTheme = () => {
    const meta = $('meta[name=theme-color]');
    if (meta) meta.content = getComputedStyle(root).getPropertyValue('--surface').trim();
  };
  DP.toggleTheme = function () {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    const apply = () => { root.dataset.theme = next; paintTheme(); };
    try { localStorage.setItem('dp_theme', next); } catch (e) {}
    // Destekleyen tarayıcıda iki tema birbirine yumuşakça geçer
    if (document.startViewTransition && !reduced) document.startViewTransition(apply); else apply();
  };
  paintTheme();

  /* ---------- 2. Sayfa girişi: bölümler sırayla yerine oturur ---------- */
  let order = 0;
  $$('main .card, main .notice, main .card-lg, main .chat-shell, main .group-title, main .section-title, main .intro, main .profile-head, main .welcome, main .stats, main .path, main .word-grid, .auth-form > *').forEach((el) => {
    if (el.parentElement.closest('.reveal')) return; // iç içe öğelerde yalnızca dıştaki
    el.classList.add('reveal');
    el.style.setProperty('--i', Math.min(order++, 9));
    el.addEventListener('animationend', (e) => { if (e.target === el) el.classList.remove('reveal'); });
  });
  // Sohbette açılıştaki mesajlar hareketsiz kalır, yalnızca yeni gelenler süzülür
  $$('.messages .msg, .messages .chat-note').forEach((m) => m.classList.add('settled'));

  /* ---------- 3. Sayılar ve ilerleme çubukları ---------- */
  $$('.stat .value, [data-count]').forEach((el) => {
    const node = [...el.childNodes].find((n) => n.nodeType === 3 && /\d/.test(n.textContent));
    const m = node && node.textContent.match(/^(\s*)(\d+)([\s\S]*)$/);
    if (!m || reduced || +m[2] < 2) return;
    const target = +m[2], start = performance.now(), dur = 900;
    (function step(now) {
      const t = Math.min(1, Math.max(0, (now - start) / dur));
      node.textContent = m[1] + Math.round(target * (1 - Math.pow(1 - t, 3))) + m[3];
      if (t < 1) requestAnimationFrame(step);
    })(start);
  });
  if (!reduced) $$('.progress > span[data-fill]').forEach((bar) => {
    bar.style.width = '0%';
    requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = bar.dataset.fill; }));
  });

  /* ---------- 4. Sayfa geçişi: yavaş yüklemede üstte ince bir çizgi ---------- */
  const line = document.createElement('div');
  line.className = 'nav-progress';
  document.body.appendChild(line);
  let lineTimer;
  const startLine = () => { clearTimeout(lineTimer); lineTimer = setTimeout(() => line.classList.add('on'), 180); };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || a.target || a.hasAttribute('download')) return;
    const url = new URL(a.href, location.href);
    if (url.origin === location.origin && (url.pathname !== location.pathname || url.search !== location.search)) startLine();
  });

  /* ---------- 5. Bildirim, ödül, kutlama ---------- */
  // Eski metinlerdeki emojiler arayüz diline uymadığı için ayıklanır
  const plain = (s) => String(s).replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]+\s*/gu, '').trim();
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let stack = null;
  DP.toast = function (html, ms = 3600) {
    if (!stack || !stack.isConnected) {
      stack = document.createElement('div');
      stack.className = 'toast-stack';
      stack.setAttribute('aria-live', 'polite');
      document.body.appendChild(stack);
    }
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = plain(html);
    stack.appendChild(t);
    setTimeout(() => t.classList.add('leaving'), ms);
    setTimeout(() => t.remove(), ms + 400);
    return t;
  };
  // Kutlama: marka renklerinde kısa bir konfeti patlaması
  DP.confetti = function (opts = {}) {
    if (reduced) return;
    const css = getComputedStyle(root), colors = ['--turq', '--coral', '--sun'].map((c) => css.getPropertyValue(c));
    const n = Math.min(46, Math.round((opts.count || 90) * 0.5)), spread = opts.spread || 300;
    for (let k = 0; k < n; k++) {
      const p = document.createElement('i'), a = Math.random() * Math.PI * 2, d = spread * (0.35 + Math.random() * 0.65);
      p.className = 'confetti';
      p.style.cssText = `left:${opts.x ?? innerWidth / 2}px;top:${opts.y ?? innerHeight * 0.34}px;background:${colors[k % 3]};` +
        `--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d * 0.6 + 60}px;--rot:${Math.random() * 540 - 270}deg;animation-delay:${Math.random() * 90}ms`;
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 1500);
    }
  };
  // Karakter resmi (PHP karşılığı: layout.php → char_html)
  DP.char = (pose, cls = '') => `<img class="char ${cls}" src="assets/karakter/${pose}.webp" alt="" width="128" height="128">`;
  DP.showRewards = function (list) {
    if (!Array.isArray(list)) return;
    list.forEach((r, i) => setTimeout(() => {
      DP.toast(DP.char(r.type === 'quest_all' ? 'lumi-heyecanli' : 'kiki-coskulu') + esc(r.text), 4000);
      if (['level', 'badge', 'quest_all'].includes(r.type)) DP.confetti();
    }, i * 700));
  };
  // Bir öğeden diğerine süzülen küçük etiket (avlanan kelime → Tekrar)
  DP.flyTo = function (from, toEl, text) {
    const to = toEl && toEl.getBoundingClientRect();
    if (reduced || !to || !to.width) return;
    const x = from.left + from.width / 2, y = from.top + from.height / 2;
    const f = document.createElement('div');
    f.className = 'fly-chip';
    f.textContent = plain(text);
    f.style.left = x + 'px';
    f.style.top = y + 'px';
    f.style.setProperty('--tx', to.left + to.width / 2 - x + 'px');
    f.style.setProperty('--ty', to.top + to.height / 2 - y + 'px');
    document.body.appendChild(f);
    f.addEventListener('animationend', () => {
      f.remove();
      toEl.classList.remove('bump');
      void toEl.offsetWidth;
      toEl.classList.add('bump');
    });
  };
  if (document.body.dataset.celebrate) setTimeout(() => DP.confetti(), 500);
  if (window.DP_REWARDS) setTimeout(() => DP.showRewards(window.DP_REWARDS), 700);

  /* ---------- 6. Formlar ----------
     <form data-form novalidate>: alanlar kontrol edilir, hata alanın altında gösterilir
     (metin: input'un data-msg özniteliği). Bütün formlarda gönderirken düğme "yükleniyor" olur. */
  $$('form[data-form]').forEach((form) => {
    const fields = $$('input:not([type=hidden]), select, textarea', form);
    const pw = $('#password', form), pw2 = $('#password_confirm', form);
    const valid = (f) => {
      if (f === pw2 && pw) f.setCustomValidity(f.value !== pw.value ? 'mismatch' : '');
      return f.checkValidity();
    };
    const mark = (f, ok) => {
      const wrap = f.closest('.field');
      if (!wrap) return;
      wrap.classList.toggle('is-bad', !ok);
      f.setAttribute('aria-invalid', String(!ok));
      let err = $('.field-error', wrap);
      if (ok) { err?.remove(); return; }
      if (!err) { err = document.createElement('p'); err.className = 'field-error'; err.setAttribute('role', 'alert'); wrap.appendChild(err); }
      err.textContent = f.dataset.msg || 'Bu alanı kontrol et.';
    };
    fields.forEach((f) => {
      f.addEventListener('blur', () => { if (f.value) mark(f, valid(f)); });
      f.addEventListener('input', () => { if (f.closest('.field.is-bad') && valid(f)) mark(f, true); });
    });
    form.addEventListener('submit', (e) => {
      const bad = fields.filter((f) => { const ok = valid(f); mark(f, ok); return !ok; });
      if (bad.length) { e.preventDefault(); bad[0].focus(); }
    });
  });
  document.addEventListener('submit', (e) => {
    if (e.defaultPrevented) return;
    const form = e.target, btn = e.submitter || $('button[type=submit]', form);
    if (form.dataset.sending) { e.preventDefault(); return; } // çift gönderimi engelle
    form.dataset.sending = '1';
    startLine();
    if (!btn) return;
    btn.classList.add('loading');
    btn.setAttribute('aria-busy', 'true');
    if (btn.dataset.loading) { btn.dataset.label = btn.textContent; btn.textContent = btn.dataset.loading; }
  });
  // Geri tuşuyla önbellekten dönülürse her şeyi eski hâline getir
  addEventListener('pageshow', () => {
    clearTimeout(lineTimer);
    line.classList.remove('on');
    $$('form[data-sending]').forEach((f) => delete f.dataset.sending);
    $$('.btn.loading').forEach((b) => {
      b.classList.remove('loading');
      b.removeAttribute('aria-busy');
      if (b.dataset.label) b.textContent = b.dataset.label;
    });
  });

  /* ---------- 7. Şifre alanı ---------- */
  window.togglePassword = function (id, btn) {
    const input = document.getElementById(id);
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    btn.textContent = show ? 'Gizle' : 'Göster';
    btn.setAttribute('aria-label', show ? 'Şifreyi gizle' : 'Şifreyi göster');
  };
  const pass = $('#password'), again = $('#password_confirm');
  const meter = $('.pw-meter'), pwText = $('#pwText'), matchText = $('#matchText');
  if (meter && pass) pass.addEventListener('input', () => {
    const v = pass.value;
    let s = 0;
    if (v.length >= 8) s = 2 + (v.length >= 12) + (/\p{Ll}/u.test(v) && /\p{Lu}/u.test(v)) + (/\d/.test(v) && /[^\p{L}\d]/u.test(v));
    else if (v) s = 1;
    s = Math.min(4, s);
    meter.dataset.score = s;
    if (pwText) pwText.textContent = !v ? '' : v.length < 8 ? `${8 - v.length} karakter daha` : ['', '', 'Yeterli', 'Güçlü', 'Çok güçlü'][s];
  });
  if (matchText && pass && again) [pass, again].forEach((f) => f.addEventListener('input', () => {
    const ok = again.value && again.value === pass.value;
    matchText.textContent = ok ? 'Şifreler eşleşiyor' : '';
    matchText.classList.toggle('ok', !!ok);
  }));
  $$('input[type=password]').forEach((input) => {
    const hint = input.closest('.field')?.querySelector('.caps-hint');
    if (!hint) return;
    const upd = (e) => { if (e.getModifierState) hint.hidden = !e.getModifierState('CapsLock'); };
    input.addEventListener('keydown', upd);
    input.addEventListener('keyup', upd);
    input.addEventListener('blur', () => { hint.hidden = true; });
  });

  /* ---------- 8. Giriş: Lumi ile Kiki sırayla selam verir ---------- */
  const talk = $('.duo-talk[data-pairs]');
  if (talk && !reduced) {
    const pairs = JSON.parse(talk.dataset.pairs), says = $$('.say', talk);
    let k = 0;
    const pop = (el) => { el.classList.remove('out', 'in'); void el.offsetWidth; el.classList.add('in'); };
    says.forEach((el, i) => { el.classList.add('out'); setTimeout(() => pop(el), 350 + i * 900); });
    setInterval(() => {
      if (document.hidden) return;
      k = (k + 1) % pairs.length;
      says.forEach((el, i) => {
        el.classList.remove('in');
        el.classList.add('out');
        setTimeout(() => {
          const [word, lang, name] = pairs[k][i];
          el.firstElementChild.textContent = word;
          el.firstElementChild.lang = lang;
          el.lastElementChild.textContent = name;
          pop(el);
        }, 350 + i * 900);
      });
    }, 4800);
    // Hata varsa gülümsemez; giriş gönderilince ikisi de sevinir
    $('form[data-form]')?.addEventListener('submit', (e) => { if (!e.defaultPrevented) $$('.char', talk).forEach((c) => c.classList.add('joy')); });
  }
  /* Uygulama olarak kurulabilsin (yalnızca https veya localhost) */
  if ('serviceWorker' in navigator && isSecureContext) {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();
