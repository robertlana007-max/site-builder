// Voice search (loaded by personal.js when someone presses the microphone in a search box).
// Uses the browser's own speech service (Web Speech API). The words go into the normal forgiving search
// (site.js finder); "open <tool>" opens the tool straight away when one result clearly wins.
(function () {
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return;
  var LKEY = 'gtnVoiceLang';
  // language picker: the visitor's own language first, then common ones
  var LANGS = [['en-US', 'English (US)'], ['en-GB', 'English (UK)'], ['en-IN', 'English (India)'], ['es-ES', 'Español (España)'], ['es-MX', 'Español (México)'],
    ['pt-BR', 'Português (Brasil)'], ['pt-PT', 'Português (Portugal)'], ['fr-FR', 'Français'], ['de-DE', 'Deutsch'], ['it-IT', 'Italiano'], ['nl-NL', 'Nederlands'],
    ['pl-PL', 'Polski'], ['tr-TR', 'Türkçe'], ['ru-RU', 'Русский'], ['uk-UA', 'Українська'], ['ar-SA', 'العربية'], ['ur-PK', 'اردو'], ['fa-IR', 'فارسی'],
    ['hi-IN', 'हिन्दी'], ['bn-BD', 'বাংলা'], ['id-ID', 'Bahasa Indonesia'], ['ms-MY', 'Bahasa Melayu'], ['fil-PH', 'Filipino'], ['vi-VN', 'Tiếng Việt'],
    ['th-TH', 'ไทย'], ['zh-CN', '中文 (简体)'], ['zh-TW', '中文 (繁體)'], ['ja-JP', '日本語'], ['ko-KR', '한국어'], ['sw-KE', 'Kiswahili']];
  function lang() {
    var l = ''; try { l = localStorage.getItem(LKEY) || ''; } catch (e) {}
    return l || navigator.language || 'en-US';
  }
  // "open" in many languages, at the start (most languages) or the end (Hindi, Urdu, Turkish, Japanese, Korean ...)
  var OPEN_START = /^(please\s+)?(open( up)?|launch|start|go to|show( me)?|abrir|abre|abra|ouvrir|ouvre|ouvrez|öffne|öffnen|apri|aprire|open|otwórz|aç|открой|открыть|відкрий|افتح|buka|bukalah|mở|เปิด|打开|打開|開く|열어|fungua|buksan)\s+(the\s+|la\s+|el\s+|le\s+|o\s+|a\s+|il\s+|die\s+|der\s+|das\s+)?/i;
  var OPEN_END = /\s*(kholo|kholiye|kholen|खोलो|खोलें|खोलिए|کھولو|کھولیں|açın|aç|を開いて|開いて|を開く|開く|열어줘|열어|打开)$/i;
  var cur = null; // { rec, input, btn, panel, final, open, err }

  function panelFor(input) {
    var f = input.closest('.finder'), p = document.createElement('div');
    p.className = 'pz-vpanel'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Voice search');
    var opts = LANGS.slice(), mine = lang(), has = opts.some(function (o) { return o[0].toLowerCase() === mine.toLowerCase(); });
    if (!has) opts.unshift([mine, mine]);
    p.innerHTML = '<div class="pz-vrow"><span class="pz-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span class="pz-vsay" aria-live="polite">Listening… say a tool or what you want to do</span>' +
      '<button type="button" class="pz-vstop">Stop</button></div>' +
      '<p class="pz-vheard notranslate" translate="no" hidden></p>' +
      '<div class="pz-vfoot"><label>Language <select class="pz-vlang" aria-label="Speech language">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0].toLowerCase() === mine.toLowerCase() ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>' +
      '<small>Tip: say “open merge PDF”. Your browser turns speech into text with its own speech service, which may need internet and may send the sound to the browser maker (such as Google or Apple). Nothing is sent to us.</small></div>';
    f.insertAdjacentElement('afterend', p);
    p.querySelector('.pz-vstop').addEventListener('click', function () { stop(true); });
    p.querySelector('.pz-vlang').addEventListener('change', function () {
      try { localStorage.setItem(LKEY, this.value); } catch (e) {}
      var i = cur && cur.input, b = cur && cur.btn; stop(true); if (i) start(i, b); // listen again in the new language
    });
    return p;
  }
  function say(t, bad) { if (!cur) return; var s = cur.panel.querySelector('.pz-vsay'); s.textContent = t; cur.panel.classList.toggle('pz-verr', !!bad); }
  function heard(t) { if (!cur) return; var h = cur.panel.querySelector('.pz-vheard'); h.hidden = !t; h.textContent = t ? '“' + t + '”' : ''; }

  function clean(t) { return String(t || '').replace(/[.。!?¿¡,،]+$/g, '').replace(/\s+/g, ' ').trim(); }
  function command(t) {
    var q = clean(t), open = false, m;
    if ((m = q.match(OPEN_START)) && q.length > m[0].length) { q = q.slice(m[0].length); open = true; }
    else if ((m = q.match(OPEN_END)) && q.length > m[0].length) { q = q.slice(0, q.length - m[0].length); open = true; }
    return { q: clean(q), open: open };
  }
  function results(input) { var box = input.closest('dialog') ? document.getElementById('palResults') : document.getElementById('heroResults'); return box; }

  function finish(text) {
    var c = cur; if (!c) return;
    var cmd = command(text), input = c.input;
    stop(false);
    if (!cmd.q) return;
    input.value = cmd.q;
    input.focus();
    input.dispatchEvent(new Event('input', { bubbles: true }));
    if (window.GTNPersonal) GTNPersonal.event('voice');
    if (!cmd.open) return;
    // open only when one tool clearly wins; otherwise the visitor picks from the list
    var sc = input.gtnScores || [], box = results(input), first = box && box.querySelector('a.f-item'), close = box && box.querySelector('.f-none');
    var clear = first && !close && sc[0] >= 8 && (sc.length < 2 || sc[0] >= sc[1] + 4 || sc[0] >= sc[1] * 1.5);
    if (clear) {
      if (window.toast) toast('Opening ' + first.firstChild.nextSibling.textContent + '…');
      setTimeout(function () { location.href = first.href; }, 450);
    } else if (first && window.toast) toast('Pick the tool you meant from the list.');
  }

  function stop(abort) {
    var c = cur; if (!c) return; cur = null;
    try { abort ? c.rec.abort() : c.rec.stop(); } catch (e) {}
    c.btn.setAttribute('aria-pressed', 'false'); c.btn.classList.remove('on');
    if (c.panel && !c.keep) c.panel.remove();
  }
  var WHY = {
    'not-allowed': 'The microphone is blocked for this site. Allow it from the lock or camera icon in the address bar, then press the microphone again.',
    'service-not-allowed': 'Your browser does not allow its speech service here. You can still type your search.',
    'audio-capture': 'No microphone was found. Plug one in or check that no other app is using it.',
    'network': 'The speech service needs an internet connection. Connect and try again, or type your search.',
    'no-speech': 'Nothing was heard. Press the microphone and speak a little louder.',
    'language-not-supported': 'This language is not available for speech here. Choose another one below.',
    'aborted': ''
  };
  function fail(code) {
    var c = cur; if (!c) return;
    var msg = WHY[code] != null ? WHY[code] : 'Voice search stopped. Please try again.';
    if (!msg) return stop(true);
    c.keep = true; // keep the panel open to show the problem
    stop(true);
    cur = null;
    var p = c.panel; p.classList.add('pz-verr', 'pz-vdone');
    p.querySelector('.pz-vsay').textContent = msg;
    var b = p.querySelector('.pz-vstop'); b.textContent = 'Close';
    b.onclick = function () { p.remove(); };
    clearTimeout(p._t); p._t = setTimeout(function () { if (p.isConnected) p.remove(); }, 12000);
  }

  function start(input, btn) {
    document.querySelectorAll('.pz-vpanel').forEach(function (p) { p.remove(); });
    var rec;
    try { rec = new SR(); } catch (e) { if (window.toast) toast('Voice search is not available in this browser.'); return; }
    rec.lang = lang(); rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
    cur = { rec: rec, input: input, btn: btn, panel: panelFor(input), final: '' };
    var mine = cur;
    btn.setAttribute('aria-pressed', 'true'); btn.classList.add('on');
    rec.onresult = function (e) {
      if (cur !== mine) return;
      var fin = '', tmp = '';
      for (var i = 0; i < e.results.length; i++) { var r = e.results[i]; if (r.isFinal) fin += r[0].transcript; else tmp += r[0].transcript; }
      heard(fin || tmp);
      if (fin) { mine.final = fin; finish(fin); }
    };
    rec.onerror = function (e) { if (cur === mine) fail(e && e.error); };
    rec.onend = function () { if (cur !== mine) return; if (mine.final) finish(mine.final); else fail('no-speech'); };
    try { rec.start(); } catch (e) { fail('aborted'); }
  }

  window.GTNVoice = {
    toggle: function (input, btn) { if (cur && cur.btn === btn) return stop(true); if (cur) stop(true); start(input, btn); },
    stop: function () { stop(true); },
    parse: command // for tests
  };
  // closing the search dialog stops listening
  var pal = document.getElementById('palette');
  if (pal) pal.addEventListener('close', function () { if (cur && pal.contains(cur.input)) stop(true); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && cur) stop(true); });
})();
