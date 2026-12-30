// Ses: sesli okuma () ve telaffuz tanıma (). Tarayıcının kendi
// SpeechSynthesis / SpeechRecognition özelliklerini kullanır; harici servis yok.
// Desteklenmeyen tarayıcıda ilgili düğmeler gizlenir.
(function () {
  const DP = (window.DialoPal = window.DialoPal || {});
  const synth = window.speechSynthesis;
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  DP.canSpeak = !!synth;
  DP.canListen = !!Recognition;

  /* ---------- Sesli okuma ---------- */
  // Yalnızca İngilizce sesler kullanılır. Türkçe bir ses İngilizce kelimeyi Türkçe
  // okunuşla seslendirir (ör. Microsoft Tolga); bu öğrenciye yanlış telaffuz öğretir.
  let voice = null;
  function voiceScore(v) {
    if (!/^en([-_]|$)/i.test(v.lang)) return -1;
    let s = 0;
    if (/en[-_]US/i.test(v.lang)) s += 20; else if (/en[-_]GB/i.test(v.lang)) s += 15; else s += 5;
    if (/natural|neural/i.test(v.name)) s += 40;          // Edge doğal sesleri (Aria, Jenny, Guy…)
    else if (/online/i.test(v.name)) s += 30;
    else if (/^google/i.test(v.name)) s += 25;            // Chrome: Google US English
    else if (/samantha|alex|ava|allison|susan|zira|david|mark|daniel|serena/i.test(v.name)) s += 10;
    if (/novelty|whisper|bad news|bells|bubbles|cellos|jester|organ|trinoids|zarvox|albert|fred|junior|ralph|kathy|bahh|boing|deranged|good news|hysterical|pipe|superstar/i.test(v.name)) s -= 50;
    return s;
  }
  function pickVoice() {
    if (!synth) return;
    const ranked = synth.getVoices().map((v) => [voiceScore(v), v]).filter(([s]) => s >= 0).sort((a, b) => b[0] - a[0]);
    voice = ranked.length ? ranked[0][1] : null;
  }
  if (synth) { pickVoice(); synth.addEventListener?.('voiceschanged', pickVoice); }

  let warned = false;
  function noVoiceHelp() {
    if (warned) return;
    warned = true;
    const msg = 'Bu tarayıcıda İngilizce ses yok, bu yüzden kelimeyi Türkçe sesle yanlış okumamak için seslendirmiyorum. '
      + 'Çözüm: Windows Ayarlar → Zaman ve dil → Konuşma → <b>Ses ekle</b> → <b>English (United States)</b> kur ve sayfayı yenile; '
      + 'ya da siteyi Chrome veya Edge ile aç (doğal İngilizce sesleri var).';
    if (DP.toast) DP.toast(msg, 9000); else alert(msg.replace(/<[^>]+>/g, ''));
  }

  DP.speak = function (text, { rate = 0.95, button } = {}) {
    if (!synth || !text) return;
    if (!voice) pickVoice();          // sesler sayfa açıldıktan sonra yüklenmiş olabilir
    if (!voice) { noVoiceHelp(); return; }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    if (voice) u.voice = voice;
    u.rate = rate;
    if (button) {
      button.classList.add('speaking');
      u.onend = u.onerror = () => button.classList.remove('speaking');
    }
    synth.speak(u);
  };

  function speakButton(getText, label = 'Dinle') {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'speak-btn';
    b.setAttribute('aria-label', label);
    b.title = label + ' (yavaş için Shift ile tıkla)';
    b.textContent = '';
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      DP.speak(getText(), { rate: e.shiftKey ? 0.6 : 0.95, button: b });
    });
    return b;
  }
  DP.speakButton = speakButton;

  // data-speak özniteliği olan öğelerin yanına eklenir
  function attach(root) {
    if (!synth) return;
    root.querySelectorAll('[data-speak]:not([data-speak-ready])').forEach((el) => {
      el.dataset.speakReady = '1';
      const text = el.dataset.speak || el.textContent;
      el.appendChild(speakButton(() => el.dataset.speak || text));
    });
    // Sohbette karşı tarafın İngilizce mesajları
    root.querySelectorAll('.messages .msg.theirs:not([data-speak-ready])').forEach((m) => {
      m.dataset.speakReady = '1';
      const meta = m.querySelector('.meta');
      const text = () => {
        const clone = m.cloneNode(true);
        clone.querySelectorAll('.meta, .speak-btn, .correction, b').forEach((x) => x.remove());
        return clone.textContent.trim();
      };
      const b = speakButton(text, 'Mesajı dinle');
      b.classList.add('in-msg');
      if (meta) meta.prepend(b); else m.appendChild(b);
    });
  }
  attach(document);
  const msgs = document.getElementById('messages');
  if (msgs && synth) new MutationObserver(() => attach(msgs)).observe(msgs, { childList: true });

  /* ---------- Telaffuz tanıma ---------- */
  // Bir kez dinler; sonucu {heard, alternatives} olarak döner
  DP.listen = function () {
    return new Promise((resolve, reject) => {
      if (!Recognition) { reject(new Error('unsupported')); return; }
      const r = new Recognition();
      r.lang = 'en-US';
      r.interimResults = false;
      r.maxAlternatives = 5;
      let done = false;
      r.onresult = (e) => {
        done = true;
        const alts = [...e.results[0]].map((a) => a.transcript.trim());
        resolve({ heard: alts[0] || '', alternatives: alts });
      };
      r.onerror = (e) => { if (!done) { done = true; reject(new Error(e.error || 'error')); } };
      r.onend = () => { if (!done) { done = true; resolve({ heard: '', alternatives: [] }); } };
      r.start();
    });
  };

  const clean = (s) => s.toLowerCase().replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim();
  // Söylenen, hedef kelimeyi/cümleyi içeriyor mu?
  DP.pronunciationMatches = function (target, alternatives) {
    const t = clean(target);
    return alternatives.some((a) => {
      const h = clean(a);
      return h === t || (' ' + h + ' ').includes(' ' + t + ' ');
    });
  };
})();
