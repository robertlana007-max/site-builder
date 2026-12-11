/* Shared landing for the two tool pages that lead into the Website Studio (../builder/).
   Each page supplies only its intro and feature list; the prompt box, buttons, examples and old-site notice come from here. */
(function () {
  'use strict';
  var root = document.getElementById('stLanding'); if (!root) return;
  var REG = window.GTNStudioRegion || { examples: function () { return []; }, price: function (n) { return '$' + n; }, city: 'London', city2: 'Manchester', phone: '+44 7700 900123' };
  var scratch = root.getAttribute('data-scratch') === '1';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function studio(hash) { return '../builder/' + (hash ? '#' + hash : ''); }
  var EX = REG.examples(), byName = {}; EX.forEach(function (x) { byName[x[0]] = x[1]; });
  var SHOTS = [['bakery', 'Bakery with menu', 'Menu, prices, opening hours and WhatsApp'], ['app', 'App landing page', 'Features, pricing and FAQ'], ['shop', 'Online shop', 'Products, cart and checkout by message'], ['dentist', 'Dentist, 4 pages', 'Services, booking and contact pages']];
  var box = document.createElement('div');
  box.innerHTML =
    '<form class="sl-ask" id="slForm" action="../builder/">' +
      '<label for="slPrompt">Describe your website</label>' +
      '<textarea id="slPrompt" maxlength="6000" placeholder="e.g. A website for my bakery in ' + esc(REG.city) + ' with a menu, prices, opening hours and WhatsApp"></textarea>' +
      '<div class="sl-bar"><button type="submit" class="btn">Build my website</button><a class="btn ghost" href="' + studio('') + '">Open Website Studio</a>' +
      (scratch ? '<a class="btn ghost" href="' + studio('scratch') + '">Start from scratch</a>' : '') +
      '<span class="sl-hint">Free · no sign-up · any language</span></div>' +
      '<p class="sl-msg" id="slMsg" role="status" aria-live="polite"></p>' +
    '</form>' +
    '<div class="sl-chips" aria-label="Example prompts">' + EX.map(function (x, i) { return '<button type="button" data-i="' + i + '" title="' + esc(x[1]) + '">' + esc(x[0]) + '</button>'; }).join('') + '</div>' +
    '<div class="sl-old" id="slOld" hidden>You have a site from the old Website Builder. <a href="' + studio('') + '">Open it in Website Studio</a> to keep editing it.</div>' +
    '<h2>Examples</h2><div class="sl-ex">' + SHOTS.map(function (s) { var p = byName[s[1]] || ''; return '<a href="' + studio(p ? 'prompt=' + encodeURIComponent(p) : '') + '"><img src="../assets/builder-examples/' + s[0] + '.jpg" width="640" height="400" loading="lazy" alt="Example website: ' + esc(s[1]) + '"><span>' + esc(s[1]) + '<small>' + esc(s[2]) + '</small></span></a>'; }).join('') + '</div>';
  var intro = root.querySelector('.sl-lead'), anchor = intro ? intro.nextSibling : root.firstChild;
  while (box.firstChild) root.insertBefore(box.firstChild, anchor);
  var ta = document.getElementById('slPrompt');
  root.querySelector('.sl-chips').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; ta.value = EX[+b.getAttribute('data-i')][1]; ta.focus(); });
  document.getElementById('slForm').addEventListener('submit', function (e) {
    e.preventDefault(); var t = ta.value.trim();
    if (t.length < 2) { document.getElementById('slMsg').textContent = 'Describe your website first, or open the Website Studio to start from a template.'; ta.focus(); return; }
    location.href = studio('prompt=' + encodeURIComponent(t.slice(0, 6000)));
  });
  ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); document.getElementById('slForm').requestSubmit(); } });
  try { var o = JSON.parse(localStorage.getItem('gtn-website-builder') || 'null'); if (o && Array.isArray(o.blocks) && o.blocks.length && !localStorage.getItem('gtn-website-builder-moved')) document.getElementById('slOld').hidden = false; } catch (e) {}
})();
