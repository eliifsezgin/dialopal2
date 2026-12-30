// Kelime avı: sohbet mesajlarında bir kelime seçilince "Avla" düğmesi çıkar.
// Kullanım: <script src="assets/word_hunt.js" data-csrf="..."></script>
(function () {
  const csrf = document.currentScript.dataset.csrf;
  const messages = document.getElementById('messages');
  if (!messages) return;

  const WORD_RE = /^[\p{L}][\p{L}'’\-]*(\s[\p{L}][\p{L}'’\-]*){0,2}$/u;

  // Seçimin yanında beliren düğme
  const pop = document.createElement('button');
  pop.type = 'button';
  pop.className = 'hunt-pop';
  pop.hidden = true;
  // Basınca seçim kalkmasın (yoksa düğme tıklanmadan gizlenir)
  pop.addEventListener('mousedown', (e) => e.preventDefault());
  pop.addEventListener('touchstart', (e) => { e.preventDefault(); pop.click(); }, { passive: false });
  document.body.appendChild(pop);

  // Pencere
  const modal = document.createElement('div');
  modal.className = 'modal-bg';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'huntTitle');
  modal.innerHTML = `
    <div class="modal">
      <h3 id="huntTitle">Kelimeyi avla</h3>
      <p>Kelime listene eklenir ve tekrar kartlarında karşına çıkar.</p>
      <form id="huntForm">
        <div class="field"><label for="huntWord">Kelime</label><input id="huntWord" name="word" lang="en" maxlength="40" required></div>
        <div class="field"><label for="huntTr">Türkçe anlamı</label><input id="huntTr" name="translation" maxlength="100" required placeholder="ör. ödünç almak"></div>
        <div class="small muted" id="huntCtx" style="margin-top:8px"></div>
        <div class="alert" id="huntMsg" style="display:none"></div>
        <div class="actions-row">
          <button type="button" class="btn light" data-close>Vazgeç</button>
          <button type="submit" class="btn">Listeme ekle</button>
        </div>
      </form>
    </div>`;
  document.body.appendChild(modal);

  const form = modal.querySelector('#huntForm');
  const wordIn = modal.querySelector('#huntWord');
  const trIn = modal.querySelector('#huntTr');
  const ctxEl = modal.querySelector('#huntCtx');
  const msgEl = modal.querySelector('#huntMsg');
  let context = '';

  function post(params) {
    return fetch('word_hunt.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      credentials: 'same-origin',
      body: new URLSearchParams({ csrf_token: csrf, ...params })
    }).then(r => r.json());
  }

  function showMsg(kind, text) {
    msgEl.className = 'alert ' + kind;
    msgEl.textContent = text;
    msgEl.style.display = 'block';
  }

  async function open(word, ctx) {
    pop.hidden = true;
    context = ctx || '';
    wordIn.value = word || '';
    trIn.value = '';
    msgEl.style.display = 'none';
    ctxEl.textContent = context ? '“' + context + '”' : '';
    modal.classList.add('open');
    (word ? trIn : wordIn).focus();
    if (word) {
      try {
        const data = await post({ action: 'lookup', word });
        if (data.translation && !trIn.value) trIn.value = data.translation;
        if (data.in_list) showMsg('info', 'Bu kelime zaten listende.');
      } catch (e) { /* çeviri önerisi olmadan devam */ }
    }
  }
  function close() { modal.classList.remove('open'); }
  window.openWordHunt = () => open('', '');

  modal.addEventListener('click', (e) => { if (e.target === modal || e.target.hasAttribute('data-close')) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { close(); pop.hidden = true; } });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const data = await post({ action: 'add', word: wordIn.value, translation: trIn.value, context });
      if (!data.success) { showMsg('error', data.message || 'Eklenemedi.'); return; }
      showMsg('success', data.already
        ? `“${data.word}” zaten listendeydi.`
        : `“${data.word}” listene eklendi! Tekrar kartlarında göreceksin.`);
      if (data.already) { setTimeout(close, 1300); return; }
      if (window.DialoPal) setTimeout(() => DialoPal.showRewards(data.rewards), 1600);

      // Kelime "Tekrar" sekmesine uçar, oradaki sayaç bir artar
      const from = form.querySelector('button[type=submit]').getBoundingClientRect();
      setTimeout(() => {
        close();
        const tab = document.querySelector('.nav a[href="review.php"]');
        if (!tab || !window.DialoPal) return;
        DialoPal.flyTo(from, tab, '' + data.word);
        setTimeout(() => {
          let c = tab.querySelector('.count');
          if (!c) {
            c = document.createElement('span');
            c.className = 'count';
            c.textContent = '0';
            tab.appendChild(c);
          }
          c.textContent = Number(c.textContent || 0) + 1;
          c.setAttribute('aria-label', c.textContent + ' bekleyen');
        }, DialoPal.reducedMotion ? 0 : 850);
      }, 700);
    } catch (err) {
      showMsg('error', 'Bağlantı sorunu, tekrar dene.');
    }
  });

  // Seçim değişince düğmeyi göster/gizle
  function onSelect() {
    const sel = window.getSelection();
    const text = sel ? sel.toString().trim().replace(/[.,!?;:"“”()]+$/u, '').replace(/^[.,!?;:"“”()]+/u, '') : '';
    if (!text || !WORD_RE.test(text) || sel.rangeCount === 0) { pop.hidden = true; return; }
    const node = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
    const bubble = node && node.closest('.msg');
    if (!bubble || !messages.contains(bubble)) { pop.hidden = true; return; }

    const rect = sel.getRangeAt(0).getBoundingClientRect();
    pop.textContent = 'Avla: ' + text;
    pop.hidden = false;
    const left = Math.min(Math.max(8, rect.left + rect.width / 2 - pop.offsetWidth / 2), window.innerWidth - pop.offsetWidth - 8);
    const top = rect.top - pop.offsetHeight - 8 < 8 ? rect.bottom + 8 : rect.top - pop.offsetHeight - 8;
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
    const meta = bubble.querySelector('.meta');
    const ctx = bubble.textContent.replace(meta ? meta.textContent : '', '').trim();
    pop.onclick = () => { open(text, ctx); window.getSelection().removeAllRanges(); };
  }
  document.addEventListener('selectionchange', () => setTimeout(onSelect, 0));
  messages.addEventListener('scroll', () => { pop.hidden = true; });
})();
