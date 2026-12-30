// AI yardımcıları: mesajın daha doğal hâli, sohbet karnesi, örnek cümle.
// <script src="assets/ai_tools.js" data-csrf="..."> ile yüklenir.
(function () {
  const DP = (window.DialoPal = window.DialoPal || {});
  const csrf = document.currentScript?.dataset.csrf || '';
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  async function call(params) {
    try {
      const res = await fetch('ai_tools.php', {
        method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ csrf_token: csrf, ...params })
      });
      return await res.json();
    } catch (e) {
      return { error: 'network', message: 'Bağlantı sorunu, tekrar dene.' };
    }
  }

  /* ---------- Daha doğal hâli: kendi mesajlarıma küçük bir düğme ---------- */
  function attachPolish(container) {
    const add = (msg) => {
      if (!msg.classList?.contains('mine') || msg.dataset.polish) return;
      msg.dataset.polish = '1';
      const b = el('button', 'polish-btn', 'Aa');
      b.type = 'button';
      b.title = 'Daha doğal hâli';
      b.setAttribute('aria-label', 'Bu mesajın daha doğal hâlini göster');
      b.addEventListener('click', async (e) => {
        e.stopPropagation();
        const next = msg.nextElementSibling;
        if (next?.classList.contains('polish-box')) { next.remove(); return; }
        const box = el('div', 'polish-box', 'Düşünüyorum…');
        msg.after(box);
        const text = [...msg.childNodes].filter((n) => n.nodeType === 3 || !n.matches?.('button, .time, .meta')).map((n) => n.textContent).join('').trim();
        const r = await call({ action: 'polish', text });
        box.replaceChildren();
        if (!r.success) { box.textContent = r.message || 'Olmadı, tekrar dene.'; box.classList.add('err'); return; }
        if (r.changed) {
          const s = el('div', 'polish-text', r.natural);
          s.lang = 'en';
          s.dataset.speak = r.natural;
          box.append(el('b', null, 'Daha doğal: '), s);
        }
        box.append(el('div', 'polish-note', r.note));
        DP.speakButton && r.changed && box.querySelector('.polish-text').append(DP.speakButton(() => r.natural));
      });
      msg.appendChild(b);
    };
    container.querySelectorAll('.msg.mine').forEach(add);
    new MutationObserver((list) => list.forEach((m) => m.addedNodes.forEach((n) => n.nodeType === 1 && add(n)))).observe(container, { childList: true });
  }

  /* ---------- Sohbet karnesi ---------- */
  async function report(source, id) {
    let dlg = document.getElementById('aiReport');
    if (!dlg) {
      dlg = el('dialog', 'ai-report');
      dlg.id = 'aiReport';
      document.body.appendChild(dlg);
      dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    }
    dlg.replaceChildren(el('h2', null, 'Sohbet karnesi'), el('div', 'spinner'), el('p', 'muted small', 'Mesajların inceleniyor…'));
    dlg.showModal();
    const r = await call({ action: 'report', source, id });
    const close = el('button', 'btn light sm', 'Kapat');
    close.type = 'button';
    close.onclick = () => dlg.close();
    dlg.replaceChildren(el('h2', null, 'Sohbet karnesi'));
    if (!r.success) {
      dlg.append(el('p', null, r.message || 'Karne hazırlanamadı.'), close);
      return;
    }
    const rep = r.report;
    dlg.append(el('div', 'stars', '★'.repeat(rep.score) + '☆'.repeat(5 - rep.score)), el('p', null, rep.summary));
    if (rep.strengths?.length) {
      dlg.append(el('h3', null, 'İyi yaptıkların'));
      const ul = el('ul');
      rep.strengths.forEach((s) => ul.appendChild(el('li', null, s)));
      dlg.append(ul);
    }
    if (rep.mistakes?.length) {
      dlg.append(el('h3', null, 'Düzeltmeler'));
      rep.mistakes.forEach((m) => {
        const box = el('div', 'fix');
        box.append(el('s', null, m.wrong), el('span', null, ' → '));
        const right = el('b', null, m.right);
        right.lang = 'en';
        box.append(right, el('div', 'small muted', m.why));
        dlg.append(box);
      });
    }
    if (rep.words?.length) {
      dlg.append(el('h3', null, 'Öğrenebileceğin kelimeler'));
      const list = el('div', 'report-words');
      rep.words.forEach((w) => {
        const b = el('button', 'btn light sm');
        b.type = 'button';
        b.append(el('b', null, w.word), document.createTextNode(' · ' + w.translation));
        b.addEventListener('click', async () => {
          b.disabled = true;
          const res = await fetch('word_hunt.php', {
            method: 'POST', credentials: 'same-origin',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ action: 'add', word: w.word, translation: w.translation, csrf_token: csrf })
          }).then((x) => x.json()).catch(() => ({}));
          if (res.success) { b.classList.add('added'); b.prepend('✓ '); DP.showRewards && DP.showRewards(res.rewards); }
          else { b.disabled = false; DP.toast && DP.toast(res.message || 'Eklenemedi.'); }
        });
        list.appendChild(b);
      });
      dlg.append(list, el('p', 'small muted', 'Tıkladığın kelime tekrar kartlarına eklenir.'));
    }
    dlg.append(close);
  }

  /* ---------- Örnek cümle ---------- */
  async function example(wordId, button, target) {
    button.disabled = true;
    const old = button.textContent;
    button.textContent = 'Yazılıyor…';
    const r = await call({ action: 'example', word_id: wordId });
    if (!r.success) {
      button.disabled = false;
      button.textContent = old;
      DP.toast && DP.toast(r.message || 'Cümle üretilemedi.');
      return;
    }
    const s = el('div', 'sentence', r.sentence);
    s.lang = 'en';
    s.dataset.speak = r.sentence;
    if (DP.speakButton) s.append(DP.speakButton(() => r.sentence));
    target.replaceChildren(s, el('div', 'sentence-tr', r.translation));
    button.remove();
  }

  DP.ai = { attachPolish, report, example };
})();
