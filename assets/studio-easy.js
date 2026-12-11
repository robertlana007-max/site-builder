/* Website Studio: the easy way. No typing needed: pick what the website is for from pictures,
   answer three optional questions (by typing or speaking), pick a colour, and the website is built.
   It writes a plain prompt and sends it through the normal build form, so it uses the same engine. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var R = window.GTNStudioRegion || {};
  var roman = R.cc === 'PK' || R.cc === 'IN' || R.cc === 'BD';
  // English, with Roman Urdu / Hindi next to it for South Asian visitors
  var T = function (en, ru) { return roman && ru ? en + ' · ' + ru : en; };
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var speechLang = R.cc === 'PK' ? 'ur-PK' : R.cc === 'IN' ? 'hi-IN' : (navigator.language || 'en-US');

  // [engine type keyword, emoji, label, Roman Urdu]
  var KINDS = [
    ['online shop', '🛍️', 'Online shop', 'Online dukan'], ['fashion', '👗', 'Clothes', 'Kapray'], ['online shop selling shoes', '👟', 'Shoes', 'Jootay'],
    ['restaurant', '🍽️', 'Restaurant', 'Restaurant'], ['cafe', '☕', 'Café', 'Café'], ['bakery', '🧁', 'Bakery & sweets', 'Bakery / mithai'],
    ['salon', '💇', 'Beauty salon', 'Beauty parlour'], ['barber', '💈', 'Barber', 'Nai / barber'], ['gym', '🏋️', 'Gym', 'Gym'],
    ['dentist', '🦷', 'Dentist', 'Daanton ka doctor'], ['clinic', '🩺', 'Clinic / doctor', 'Clinic / doctor'], ['school', '🏫', 'School', 'School'],
    ['tutor', '📚', 'Tuition / tutor', 'Tuition'], ['online course', '🎓', 'Online course', 'Online course'], ['real estate', '🏠', 'Property', 'Property / plot'],
    ['construction', '🏗️', 'Builder', 'Construction'], ['plumber', '🔧', 'Plumber', 'Plumber'], ['electrician', '💡', 'Electrician', 'Electrician'],
    ['cleaning', '🧹', 'Cleaning', 'Safai'], ['mechanic', '🚗', 'Car repair', 'Mechanic'], ['car dealer', '🚙', 'Car dealer', 'Gaari showroom'],
    ['phone repair', '📱', 'Phone repair', 'Mobile repair'], ['hotel', '🏨', 'Hotel', 'Hotel'], ['travel agency', '✈️', 'Travel agency', 'Travel agency'],
    ['wedding', '💍', 'Wedding', 'Shaadi'], ['event', '🎉', 'Event', 'Event'], ['photographer', '📷', 'Photographer', 'Photographer'],
    ['jewellery', '💎', 'Jewellery', 'Zewar'], ['florist', '💐', 'Flowers', 'Phool'], ['pet shop', '🐾', 'Pet shop', 'Pet shop'],
    ['vet', '🐶', 'Vet', 'Janwaron ka doctor'], ['law firm', '⚖️', 'Lawyer', 'Wakeel'], ['accountant', '🧾', 'Accountant', 'Accountant'],
    ['agency', '📣', 'Agency', 'Agency'], ['mobile app', '📲', 'App', 'App'], ['portfolio', '🎨', 'Portfolio', 'Portfolio'],
    ['resume', '📄', 'CV / resume', 'CV'], ['blog', '✍️', 'Blog', 'Blog'], ['musician', '🎵', 'Music', 'Music'],
    ['nonprofit', '🤝', 'Charity', 'Charity / NGO'], ['yoga', '🧘', 'Yoga', 'Yoga'], ['business', '💼', 'Other business', 'Koi aur kaam']
  ];
  var COLOURS = [['blue', '#2563eb'], ['green', '#16a34a'], ['red', '#dc2626'], ['purple', '#7c3aed'], ['pink', '#db2777'], ['orange', '#ea580c'], ['gold', '#b8860b'], ['black', '#18181b'], ['teal', '#0d9488'], ['navy', '#1e3a8a']];

  var hero = $('stHomeForm'); if (!hero) return;
  var st = { kind: null, colour: '', dark: false };

  // the big "no typing" button above the prompt box
  var open = document.createElement('button');
  open.type = 'button'; open.className = 'st-easy-open'; open.id = 'stEasyBtn';
  open.innerHTML = '<span class="ez-emo" aria-hidden="true">👆</span><span><b>' + T('Easy way: no typing', 'Asaan tareeqa, likhna nahi') + '</b><small>' + T('Tap pictures and answer 3 questions', 'Tasveer chuno aur 3 sawal') + '</small></span><span class="ez-go" aria-hidden="true">→</span>';
  hero.parentNode.insertBefore(open, hero);

  // mic button inside the prompt box
  if (SR) {
    var bar = hero.querySelector('.st-askbar');
    var mic = document.createElement('button');
    mic.type = 'button'; mic.className = 'tb ez-mic'; mic.id = 'stMic'; mic.title = T('Speak instead of typing', 'Bol kar likhwao');
    mic.innerHTML = '<span aria-hidden="true">🎤</span><span class="sr">' + mic.title + '</span>';
    bar.insertBefore(mic, $('aiwGo'));
    mic.addEventListener('click', function () { listen($('aiwPrompt'), mic, true); });
  }

  var dlg = document.createElement('dialog');
  dlg.className = 'st-easy'; dlg.id = 'stEasy'; dlg.setAttribute('aria-labelledby', 'ezH');
  dlg.innerHTML =
    '<div class="ez-head"><button type="button" class="ib" id="ezBack" title="Back"><span aria-hidden="true">←</span><span class="sr">Back</span></button><h2 id="ezH"></h2><button type="button" class="ib" id="ezClose" title="Close"><span aria-hidden="true">✕</span><span class="sr">Close</span></button></div>' +
    '<div class="ez-dots" aria-hidden="true"><i></i><i></i><i></i></div>' +
    '<div class="ez-step" data-s="1"><div class="ez-grid" id="ezKinds"></div></div>' +
    '<div class="ez-step" data-s="2" hidden>' +
      field('ezName', T('Name of your shop or business', 'Dukan / kaam ka naam'), 'e.g. Ali Sweets', 'text') +
      field('ezCity', T('City', 'Shehar'), R.city || 'e.g. London', 'text') +
      field('ezPhone', T('Phone or WhatsApp number', 'Phone ya WhatsApp number'), R.phone || '', 'tel') +
      '<p class="ez-note">' + T('All optional. Leave empty and we fill in samples you can change later.', 'Khali chhor do to hum baad mein badalne wali misaal daal denge.') + '</p>' +
      '<button type="button" class="go wide" id="ezNext2">' + T('Next', 'Aagay') + ' →</button></div>' +
    '<div class="ez-step" data-s="3" hidden><div class="ez-cols" id="ezCols"></div>' +
      '<div class="ez-mode"><button type="button" data-dark="0" aria-pressed="true">☀️ ' + T('Light', 'Roshan') + '</button><button type="button" data-dark="1" aria-pressed="false">🌙 ' + T('Dark', 'Andhera') + '</button></div>' +
      '<button type="button" class="go wide big" id="ezBuild">✨ ' + T('Make my website', 'Website banao') + '</button></div>';
  document.body.appendChild(dlg);

  function field(id, label, ph, type) {
    return '<label class="ez-f" for="' + id + '"><span>' + label + '</span><span class="ez-in"><input id="' + id + '" type="' + type + '" autocomplete="off" placeholder="' + esc(ph) + '"' + (type === 'tel' ? ' inputmode="tel"' : '') + '>' +
      (SR ? '<button type="button" class="tb ez-mic" data-for="' + id + '" title="' + T('Speak', 'Bolo') + '"><span aria-hidden="true">🎤</span><span class="sr">Speak</span></button>' : '') + '</span></label>';
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  $('ezKinds').innerHTML = KINDS.map(function (k, i) {
    return '<button type="button" class="ez-kind" data-i="' + i + '"><span class="ez-emo" aria-hidden="true">' + k[1] + '</span><span>' + k[2] + (roman && k[3] !== k[2] ? '<small>' + k[3] + '</small>' : '') + '</span></button>';
  }).join('');
  $('ezCols').innerHTML = COLOURS.map(function (c) {
    return '<button type="button" class="ez-col" data-c="' + c[0] + '" style="--c:' + c[1] + '" aria-pressed="false"><i aria-hidden="true"></i><span>' + c[0] + '</span></button>';
  }).join('');

  var TITLES = { 1: T('What is your website for?', 'Website kis kaam ki hai?'), 2: T('A few details', 'Thori maloomat'), 3: T('Pick a colour', 'Rang chuno') };
  var step = 1;
  function go(n) {
    step = n;
    [].forEach.call(dlg.querySelectorAll('.ez-step'), function (s) { s.hidden = +s.dataset.s !== n; });
    [].forEach.call(dlg.querySelectorAll('.ez-dots i'), function (d, i) { d.className = i < n ? 'on' : ''; });
    $('ezH').textContent = TITLES[n];
    $('ezBack').style.visibility = n > 1 ? 'visible' : 'hidden';
    var f = dlg.querySelector('.ez-step:not([hidden]) input, .ez-step:not([hidden]) button');
    if (f && n > 1) f.focus();
  }
  open.addEventListener('click', function () { go(1); if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); });
  $('ezClose').addEventListener('click', function () { stopListen(); dlg.close(); });
  $('ezBack').addEventListener('click', function () { if (step > 1) go(step - 1); });
  $('ezKinds').addEventListener('click', function (e) { var b = e.target.closest('.ez-kind'); if (!b) return; st.kind = KINDS[+b.dataset.i]; go(2); });
  $('ezNext2').addEventListener('click', function () { stopListen(); go(3); });
  [].forEach.call(dlg.querySelectorAll('.ez-f input'), function (inp) { inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); var n = inp.closest('.ez-f').nextElementSibling; var ni = n && n.querySelector && n.querySelector('input'); if (ni) ni.focus(); else go(3); } }); });
  $('ezCols').addEventListener('click', function (e) {
    var b = e.target.closest('.ez-col'); if (!b) return;
    st.colour = st.colour === b.dataset.c ? '' : b.dataset.c;
    [].forEach.call($('ezCols').children, function (x) { x.setAttribute('aria-pressed', String(x.dataset.c === st.colour)); });
  });
  dlg.querySelector('.ez-mode').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; st.dark = b.dataset.dark === '1';
    [].forEach.call(this.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); });
  });
  dlg.addEventListener('click', function (e) { var m = e.target.closest('.ez-mic[data-for]'); if (m) listen($(m.dataset.for), m, false); });

  function clean(s) { return String(s || '').replace(/["“”<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60); }
  $('ezBuild').addEventListener('click', function () {
    stopListen();
    var k = st.kind || KINDS[KINDS.length - 1];
    var name = clean($('ezName').value), city = clean($('ezCity').value), phone = clean($('ezPhone').value).replace(/[^\d+()\s-]/g, '');
    var p = 'A ' + k[0] + ' website' + (name ? ' called "' + name + '"' : '') + (city ? ' in ' + city : '') + '.';
    if (phone) p += ' Phone ' + phone + '. WhatsApp ' + phone + '.';
    if (st.colour) p += ' ' + st.colour.charAt(0).toUpperCase() + st.colour.slice(1) + ' colour.';
    if (st.dark) p += ' Dark look.';
    $('aiwPrompt').value = p;
    dlg.close();
    hero.requestSubmit ? hero.requestSubmit() : hero.dispatchEvent(new Event('submit', { cancelable: true }));
  });

  // ---------- speech ----------
  var rec = null, recBtn = null;
  function stopListen() { if (rec) { try { rec.stop(); } catch (e) { } } }
  function listen(input, btn, append) {
    if (rec) { var same = recBtn === btn; stopListen(); if (same) return; }
    try { rec = new SR(); } catch (e) { return; }
    rec.lang = input && input.type === 'tel' ? 'en-US' : speechLang;
    rec.interimResults = true; rec.continuous = false;
    var base = append && input.value ? input.value.replace(/\s*$/, ' ') : '';
    recBtn = btn; btn.classList.add('on'); btn.setAttribute('aria-pressed', 'true');
    rec.onresult = function (e) {
      var t = ''; for (var i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
      input.value = base + (input.type === 'tel' ? t.replace(/[^\d+]/g, '') : t);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    };
    rec.onend = rec.onerror = function () { btn.classList.remove('on'); btn.setAttribute('aria-pressed', 'false'); rec = null; recBtn = null; };
    try { rec.start(); } catch (e) { rec.onend(); }
  }
})();
