// Kelime oyunları: eşleştirme, harf karıştırma, süreye karşı test.
// Hepsi #stage içine çizilir; bitince onFinish({score, total, ms}) çağrılır.
(function () {
  const DP = (window.DialoPal = window.DialoPal || {});
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const firstMeaning = (t) => t.replace(/\([^)]*\)/g, '').split(/[,;/]/)[0].trim();

  /* ---------- Eşleştir: 6 çift ---------- */
  function match(stage, words, onFinish) {
    const pairs = words.slice(0, 6);
    const start = performance.now();
    let mistakes = 0, found = 0, picked = null;
    stage.replaceChildren();
    const info = el('p', 'game-info', 'İngilizce kelimeyi Türkçe karşılığıyla eşleştir.');
    const grid = el('div', 'match-grid');
    const tiles = shuffle([
      ...pairs.map((w) => ({ id: w.id, text: w.word, lang: 'en' })),
      ...pairs.map((w) => ({ id: w.id, text: firstMeaning(w.translation), lang: 'tr' })),
    ]);
    tiles.forEach((t) => {
      const b = el('button', 'tile', t.text);
      b.type = 'button';
      b.lang = t.lang;
      b.addEventListener('click', () => {
        if (b.classList.contains('ok') || b === picked) return;
        if (t.lang === 'en' && DP.speak) DP.speak(t.text);
        if (!picked) { picked = b; picked.t = t; b.classList.add('sel'); return; }
        const a = picked; picked = null;
        a.classList.remove('sel');
        if (a.t.id === t.id && a.t.lang !== t.lang) {
          a.classList.add('ok'); b.classList.add('ok');
          a.disabled = b.disabled = true;
          if (++found === pairs.length) {
            const ms = performance.now() - start;
            onFinish({ score: Math.max(1, pairs.length * 3 - mistakes), total: pairs.length * 3, ms });
          }
        } else {
          mistakes++;
          [a, b].forEach((x) => { x.classList.remove('bad'); void x.offsetWidth; x.classList.add('bad'); setTimeout(() => x.classList.remove('bad'), 700); });
        }
      });
      grid.appendChild(b);
    });
    stage.append(info, grid);
  }

  /* ---------- Harf karıştır: 6 kelime ---------- */
  function scramble(stage, words, onFinish) {
    const list = words.filter((w) => /^[a-z]{3,10}$/i.test(w.word)).slice(0, 6);
    if (!list.length) { stage.textContent = 'Bu oyun için uygun kelime bulunamadı.'; return; }
    let i = 0, score = 0;
    const start = performance.now();
    function round() {
      const w = list[i];
      const target = w.word.toLowerCase();
      let letters = shuffle(target.split(''));
      if (letters.join('') === target && target.length > 1) letters = letters.reverse();
      stage.replaceChildren();
      const prog = el('p', 'game-info', `${i + 1} / ${list.length} · Anlamı: `);
      prog.appendChild(el('b', null, firstMeaning(w.translation)));
      const answer = el('div', 'scr-answer');
      const pool = el('div', 'scr-pool');
      let typed = [];
      const draw = () => {
        answer.replaceChildren(...target.split('').map((_, k) => el('span', 'slot' + (typed[k] ? ' filled' : ''), typed[k]?.ch || '')));
      };
      letters.forEach((ch) => {
        const b = el('button', 'letter', ch);
        b.type = 'button';
        b.addEventListener('click', () => {
          typed.push({ ch, b });
          b.disabled = true;
          draw();
          if (typed.length === target.length) check();
        });
        pool.appendChild(b);
      });
      const undo = el('button', 'btn light sm', 'Geri al');
      undo.type = 'button';
      undo.addEventListener('click', () => { const t = typed.pop(); if (t) { t.b.disabled = false; draw(); } });
      const skip = el('button', 'btn ghost sm', 'Pas geç');
      skip.type = 'button';
      skip.addEventListener('click', () => next(false));
      const row = el('div', 'game-row');
      row.append(undo, skip);
      function check() {
        const ok = typed.map((t) => t.ch).join('') === target;
        answer.classList.add(ok ? 'good' : 'bad');
        if (ok) { score += 2; DP.speak && DP.speak(target); setTimeout(() => next(true), 700); }
        else setTimeout(() => { answer.classList.remove('bad'); typed.forEach((t) => (t.b.disabled = false)); typed = []; draw(); }, 600);
      }
      function next() { i++; i < list.length ? round() : onFinish({ score, total: list.length * 2, ms: performance.now() - start }); }
      // Klavyeden de yazılabilsin
      stage.onkeydown = null;
      document.onkeydown = (e) => {
        if (!stage.isConnected || list[i] !== w) return;
        if (e.key === 'Backspace') { undo.click(); e.preventDefault(); return; }
        const b = [...pool.children].find((x) => !x.disabled && x.textContent === e.key.toLowerCase());
        if (b) b.click();
      };
      draw();
      stage.append(prog, answer, pool, row);
    }
    round();
  }

  /* ---------- Çoktan seçmeli test (süreli veya düello) ---------- */
  // opts.seconds: süre sınırı (60) | opts.fixed: kelimeler sırayla, hepsi sorulur (düello)
  function quiz(stage, words, pool, onFinish, opts = {}) {
    const seconds = opts.seconds || 0;
    const order = opts.fixed ? words.slice() : shuffle(words);
    let i = 0, score = 0, ended = false;
    const start = performance.now();
    stage.replaceChildren();
    const top = el('div', 'quiz-top');
    const scoreEl = el('span', 'quiz-score', '0 doğru');
    const timer = el('span', 'quiz-timer', seconds ? seconds + ' sn' : `1 / ${order.length}`);
    top.append(scoreEl, timer);
    const bar = el('div', 'progress');
    const fill = el('span');
    fill.style.width = '100%';
    bar.appendChild(fill);
    const q = el('div', 'quiz-word');
    q.lang = 'en';
    const opts4 = el('div', 'quiz-options');
    stage.append(top, bar, q, opts4);

    let tick;
    if (seconds) {
      tick = setInterval(() => {
        // Oyun kapatıldı ya da başka oyuna geçildi: sayacı durdur
        if (!top.isConnected) { clearInterval(tick); ended = true; return; }
        const left = Math.max(0, seconds - (performance.now() - start) / 1000);
        timer.textContent = Math.ceil(left) + ' sn';
        fill.style.width = (left / seconds * 100) + '%';
        if (left <= 0) finish();
      }, 200);
    }
    function finish() {
      if (ended) return;
      ended = true;
      clearInterval(tick);
      onFinish({ score, total: opts.fixed ? order.length : i, ms: Math.round(performance.now() - start) });
    }
    function ask() {
      if (i >= order.length) { if (opts.fixed || !seconds) return finish(); order.push(...shuffle(words)); }
      const w = order[i];
      if (!seconds) { timer.textContent = `${i + 1} / ${order.length}`; fill.style.width = ((i) / order.length * 100) + '%'; }
      q.textContent = w.word;
      const right = firstMeaning(w.translation);
      const wrong = shuffle(pool.map(firstMeaning).filter((t) => t && t !== right && !w.translation.includes(t))).slice(0, 3);
      opts4.replaceChildren();
      shuffle([right, ...wrong]).forEach((t) => {
        const b = el('button', 'btn light opt', t);
        b.type = 'button';
        b.addEventListener('click', () => {
          if (ended) return;
          opts4.querySelectorAll('button').forEach((x) => (x.disabled = true));
          const ok = t === right;
          b.classList.add(ok ? 'good' : 'bad');
          if (!ok) [...opts4.children].find((x) => x.textContent === right)?.classList.add('good');
          if (ok) { score++; scoreEl.textContent = score + ' doğru'; }
          i++;
          setTimeout(ask, ok ? 350 : 900);
        });
        opts4.appendChild(b);
      });
    }
    ask();
  }

  DP.games = { match, scramble, quiz, shuffle };
})();
