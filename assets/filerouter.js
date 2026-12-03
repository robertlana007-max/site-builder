// The "Open with" sheet of the filerouter feature: works out what a file is (MIME type, name and the first bytes)
// and lists the tools that fit it best, each with a short action. Loaded on demand by assets/handoff.js, which also
// does the actual handoff (IndexedDB + /<tool>/?file=<id>). Data: window.FR_DATA from src/filerouter-build.js.
(function () {
  var H = window.GTNHandoff, DATA = window.FR_DATA || {}, root = document.documentElement;
  var TOOLS = {}; (window.TOOLS || []).forEach(function (t) { TOOLS[t[0]] = t; });
  var calm = function () { return root.hasAttribute('data-calm') || root.hasAttribute('data-lite') || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); };

  // ---------- what is this file? ----------
  var INFO = {
    pdf: ['PDF document', 'PDF'], image: ['Picture', 'IMG'], svg: ['SVG drawing', 'SVG'], heic: ['iPhone photo (HEIC)', 'HEIC'], video: ['Video', 'VID'],
    audio: ['Audio', 'AUD'], docx: ['Word document', 'DOC'], doc: ['Old Word document (.doc)', 'DOC'], xlsx: ['Spreadsheet', 'XLS'], pptx: ['PowerPoint slides', 'PPT'],
    ppt: ['Old PowerPoint file (.ppt)', 'PPT'], csv: ['CSV table', 'CSV'], json: ['JSON data', 'JSON'], md: ['Markdown text', 'MD'], code: ['Web code', '</>'],
    xml: ['XML file', 'XML'], sql: ['SQL file', 'SQL'], subs: ['Subtitles', 'SRT'], text: ['Text file', 'TXT'], zip: ['ZIP archive', 'ZIP'],
    ged: ['Family tree (GEDCOM)', 'GED'], lock: ['Locked file', 'LOCK'], other: ['File', 'FILE']
  };
  var EXT = {
    pdf: 'pdf', jpg: 'image', jpeg: 'image', jfif: 'image', png: 'image', webp: 'image', gif: 'image', bmp: 'image', avif: 'image', ico: 'image', tif: 'image', tiff: 'image',
    svg: 'svg', heic: 'heic', heif: 'heic', hif: 'heic', mp4: 'video', m4v: 'video', mov: 'video', webm: 'video', mkv: 'video', avi: 'video', '3gp': 'video', wmv: 'video', flv: 'video', ts: 'video', mts: 'video',
    mp3: 'audio', wav: 'audio', m4a: 'audio', aac: 'audio', ogg: 'audio', oga: 'audio', opus: 'audio', flac: 'audio', amr: 'audio', wma: 'audio', aiff: 'audio', aif: 'audio', m4r: 'audio',
    docx: 'docx', doc: 'doc', xlsx: 'xlsx', xlsm: 'xlsx', xlsb: 'xlsx', xls: 'xlsx', ods: 'xlsx', pptx: 'pptx', ppsx: 'pptx', potx: 'pptx', ppt: 'ppt',
    csv: 'csv', tsv: 'csv', json: 'json', md: 'md', markdown: 'md', html: 'code', htm: 'code', css: 'code', js: 'code', mjs: 'code', xml: 'xml', sql: 'sql',
    srt: 'subs', vtt: 'subs', txt: 'text', text: 'text', log: 'text', ini: 'text', yaml: 'text', yml: 'text', zip: 'zip', ged: 'ged', gedcom: 'ged', gtnlock: 'lock'
  };
  var MIME = { pdf: 'application/pdf', svg: 'image/svg+xml', heic: 'image/heic', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', csv: 'text/csv', json: 'application/json', md: 'text/markdown', xml: 'text/xml', text: 'text/plain', zip: 'application/zip' };
  var SUBMIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', bmp: 'image/bmp', mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', flac: 'audio/flac', m4a: 'audio/mp4' };
  function extOf(n) { var m = /\.([a-z0-9]+)$/i.exec(n || ''); return m ? m[1].toLowerCase() : ''; }
  function byMime(t) {
    t = (t || '').toLowerCase();
    if (!t || t === 'application/octet-stream') return '';
    if (t === 'application/pdf') return 'pdf';
    if (/hei[cf]/.test(t)) return 'heic';
    if (t === 'image/svg+xml') return 'svg';
    if (/^image\//.test(t)) return 'image';
    if (/^video\//.test(t)) return 'video';
    if (/^audio\//.test(t)) return 'audio';
    if (/wordprocessingml/.test(t)) return 'docx';
    if (t === 'application/msword') return 'doc';
    if (/spreadsheetml|ms-excel|opendocument\.spreadsheet/.test(t)) return 'xlsx';
    if (/presentationml/.test(t)) return 'pptx';
    if (/powerpoint/.test(t)) return 'ppt';
    if (/csv|tab-separated/.test(t)) return 'csv';
    if (/json/.test(t)) return 'json';
    if (/markdown/.test(t)) return 'md';
    if (/xml/.test(t)) return 'xml';
    if (/sql/.test(t)) return 'sql';
    if (/html|css|javascript/.test(t)) return 'code';
    if (/zip/.test(t)) return 'zip';
    if (/^text\//.test(t)) return 'text';
    return '';
  }
  function ascii(b, s, e) { var o = ''; for (var i = s; i < e && i < b.length; i++) o += String.fromCharCode(b[i]); return o; }
  // The first bytes say more than the name: a ".jpg" from a phone can really be HEIC, and shared files often have no type.
  function sniff(b) {
    if (b.length < 4) return null;
    var h4 = ascii(b, 0, 4);
    if (h4 === '%PDF') return { k: 'pdf' };
    if (b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF) return { k: 'image', s: 'jpg' };
    if (b[0] === 0x89 && h4.slice(1) === 'PNG') return { k: 'image', s: 'png' };
    if (h4 === 'GIF8') return { k: 'image', s: 'gif' };
    if (b[0] === 0x42 && b[1] === 0x4D && b.length > 26 && b[14] < 200) return { k: 'image', s: 'bmp' };
    if (h4 === 'RIFF') { var r = ascii(b, 8, 12); if (r === 'WEBP') return { k: 'image', s: 'webp' }; if (r === 'WAVE') return { k: 'audio', s: 'wav' }; if (r === 'AVI ') return { k: 'video', s: 'avi' }; }
    if (ascii(b, 4, 8) === 'ftyp') {
      var br = ascii(b, 8, 12).toLowerCase();
      if (/^(heic|heix|hevc|hevx|heim|heis|mif1|msf1)$/.test(br)) return { k: 'heic' };
      if (/^avi[fs]$/.test(br)) return { k: 'image', s: 'avif' };
      if (/^(m4a |m4b |m4p )$/.test(br)) return { k: 'audio', s: 'm4a' };
      if (br === 'qt  ') return { k: 'video', s: 'mov' };
      return { k: 'video', s: 'mp4' };
    }
    if (b[0] === 0x1A && b[1] === 0x45 && b[2] === 0xDF && b[3] === 0xA3) return { k: 'video', s: 'webm' };
    if (h4 === 'OggS') return { k: 'audio', s: 'ogg' };
    if (h4 === 'fLaC') return { k: 'audio', s: 'flac' };
    if (ascii(b, 0, 3) === 'ID3' || (b[0] === 0xFF && (b[1] & 0xE0) === 0xE0)) return { k: 'audio', s: 'mp3' };
    if (b[0] === 0xD0 && b[1] === 0xCF && b[2] === 0x11 && b[3] === 0xE0) return { k: 'ole' }; // old Office: .doc .xls .ppt
    if (h4 === 'PK\u0003\u0004' || h4 === 'PK\u0005\u0006') return { k: 'zip' };
    // text?
    var bad = 0, n = Math.min(b.length, 2048);
    for (var i = 0; i < n; i++) { var c = b[i]; if (c === 0) { bad = n; break; } if (c < 9 || (c > 13 && c < 32)) bad++; }
    if (bad > n * 0.02) return null;
    var t = ascii(b, 0, n).replace(/^\uFEFF|^\xEF\xBB\xBF/, '').trim();
    if (/^<svg[\s>]/i.test(t) || (/^<\?xml/i.test(t) && /<svg[\s>]/i.test(t))) return { k: 'svg' };
    if (/^<\?xml|^<[a-z][\w:-]*[\s>]/i.test(t) && !/^<(!doctype html|html|head|body|div|p)[\s>]/i.test(t)) return { k: 'xml' };
    if (/^<!doctype html|^<html/i.test(t)) return { k: 'code' };
    if (/^[{\[]/.test(t)) { try { JSON.parse(t); return { k: 'json' }; } catch (e) { if (n === b.length) return { k: 'text' }; return { k: /^[{\[]\s*"/.test(t) || /^\[\s*[{\[]/.test(t) ? 'json' : 'text' }; } }
    if (/^\d+\r?\n\d\d:\d\d:\d\d[,.]\d+ --> /.test(t) || /^WEBVTT/.test(t)) return { k: 'subs' };
    if (/^0 HEAD/.test(t)) return { k: 'ged' };
    var lines = t.split(/\r?\n/).slice(0, 6).filter(Boolean);
    if (lines.length > 1 && lines.every(function (l) { return (l.match(/,/g) || []).length === (lines[0].match(/,/g) || []).length && /,/.test(l); })) return { k: 'csv' };
    return { k: 'text' };
  }
  function zipKind(f) { // which Office file is inside a ZIP: look at the names in its central directory
    var tail = f.slice(Math.max(0, f.size - 65536));
    return tail.arrayBuffer().then(function (a) {
      var s = ascii(new Uint8Array(a), 0, a.byteLength);
      if (/word\/document/.test(s)) return 'docx';
      if (/xl\/workbook/.test(s)) return 'xlsx';
      if (/ppt\/presentation/.test(s)) return 'pptx';
      if (/content\.xml/.test(s) && /spreadsheet/.test(s)) return 'xlsx';
      return 'zip';
    }, function () { return 'zip'; });
  }
  function detect(f) {
    var ext = extOf(f.name), byExt = EXT[ext] || '', bm = byMime(f.type);
    return f.slice(0, 4096).arrayBuffer().then(function (a) { return sniff(new Uint8Array(a)); }, function () { return null; }).then(function (s) {
      var k = '', sub = '';
      if (s && s.k === 'zip') return zipKind(f).then(function (z) { return done(byExt && /docx|xlsx|pptx/.test(byExt) && z === 'zip' ? byExt : z, ''); });
      if (s && s.k === 'ole') k = byExt === 'xlsx' ? 'xlsx' : byExt === 'ppt' ? 'ppt' : byExt === 'doc' ? 'doc' : (byExt || 'doc');
      else if (s && s.k === 'text') k = /^(text|csv|json|md|code|xml|sql|subs|ged|svg)$/.test(byExt) ? byExt : (/^(csv|json|md|code|xml|sql|text)$/.test(bm) ? bm : 'text');
      else if (s) { k = s.k; sub = s.s || ''; if (k === 'xml' && /svg|code/.test(byExt)) k = byExt; }
      else k = byExt || bm || 'other';
      if (k === 'image' && !sub) sub = ext === 'jpeg' || ext === 'jfif' ? 'jpg' : ext;
      return done(k, sub);
    });
    function done(k, sub) {
      var type = SUBMIME[sub] || (bm === k && f.type) || MIME[k] || f.type || '';
      var label = INFO[k][0];
      if (k === 'image' && sub) label = sub.toUpperCase() + ' picture';
      if ((k === 'video' || k === 'audio') && sub) label = sub.toUpperCase() + ' ' + k;
      return { file: f, kind: k, sub: sub, type: type, label: label, badge: k === 'image' && sub ? sub.toUpperCase() : (k === 'video' || k === 'audio') && sub ? sub.toUpperCase().slice(0, 4) : INFO[k][1] };
    }
  }
  // the file as the tool should see it: the right type, and a name with an extension
  function normal(d) {
    var f = d.file, name = f.name || 'file', ext = { jpg: 'jpg', png: 'png', webp: 'webp', gif: 'gif', bmp: 'bmp', mp4: 'mp4', mov: 'mov', webm: 'webm', mp3: 'mp3', wav: 'wav', ogg: 'ogg', m4a: 'm4a', flac: 'flac' }[d.sub] || { pdf: 'pdf', heic: 'heic', svg: 'svg', docx: 'docx', xlsx: 'xlsx', pptx: 'pptx', csv: 'csv', json: 'json', text: 'txt', md: 'md', zip: 'zip', xml: 'xml' }[d.kind];
    if (!extOf(name) && ext) name += '.' + ext;
    if (name === f.name && (f.type || '') === d.type) return f;
    try { return new File([f], name, { type: d.type, lastModified: f.lastModified }); } catch (e) { return f; }
  }

  // ---------- which tools, in what order ----------
  // [slug, action]. The order is the ranking; tools that take many files move up when several are opened.
  var A = {
    pdf: [['compress-pdf', 'Compress', 'Make it smaller for email'], ['merge-pdf', 'Merge', 'Join with other PDFs'], ['edit-pdf', 'Edit the text'], ['pdf-to-word', 'Convert to Word'], ['protect-pdf', 'Add a password'],
      ['sign-pdf', 'Sign it'], ['pdf-to-jpg', 'Convert to JPG'], ['split-pdf', 'Split it'], ['pdf-to-text', 'Extract text'], ['organize-pdf', 'Reorder pages'], ['rotate-pdf', 'Rotate pages'],
      ['delete-pdf-pages', 'Delete pages'], ['add-page-numbers-to-pdf', 'Add page numbers'], ['watermark-pdf', 'Add a watermark'], ['pdf-to-png', 'Convert to PNG'], ['pdf-to-excel', 'Convert to Excel'],
      ['ocr-pdf', 'Make a scan searchable'], ['unlock-pdf', 'Remove the password'], ['redact-pdf', 'Black out private parts'], ['crop-pdf', 'Crop pages'], ['fill-pdf-form', 'Fill in the form'],
      ['flatten-pdf', 'Flatten forms'], ['grayscale-pdf', 'Make it black and white'], ['extract-images-from-pdf', 'Save its pictures'], ['pdf-booklet', 'Print as a booklet'],
      ['pdf-page-resize', 'Change page size'], ['pdf-metadata-editor', 'Edit title and author'], ['compare-pdf', 'Compare two PDFs'], ['read-along', 'Read it aloud'], ['warranty-tracker', 'Keep as a warranty receipt']],
    image: [['image-compressor', 'Compress', 'Smaller file, same look'], ['image-converter', 'Convert'], ['jpg-to-pdf', 'Make it a PDF'], ['image-resizer', 'Resize'], ['crop-image', 'Crop'],
      ['background-remover', 'Remove the background'], ['image-to-text', 'Extract text'], ['photo-editor', 'Edit and adjust'], ['image-text-editor', 'Change the words in it'], ['passport-photo-maker', 'Make a passport photo'],
      ['rotate-flip-image', 'Rotate or flip'], ['watermark-image', 'Add a watermark'], ['exif-remover', 'Remove location and camera data'], ['blur-image', 'Blur it'], ['face-blur', 'Blur faces'],
      ['image-upscaler', 'Make it bigger and sharper'], ['photo-filters', 'Add a filter'], ['collage-maker', 'Make a collage'], ['merge-images', 'Join pictures'], ['gif-maker', 'Make a GIF'],
      ['social-media-image-resizer', 'Resize for social media'], ['no-crop-image', 'Fit without cropping'], ['profile-picture-maker', 'Make a profile picture'], ['meme-generator', 'Make a meme'],
      ['photo-to-sketch', 'Turn into a sketch'], ['photo-colorizer', 'Colour an old photo'], ['image-to-svg', 'Convert to SVG'], ['qr-code-scanner', 'Read a QR code in it'], ['color-palette-from-image', 'Get its colours'],
      ['document-scanner', 'Clean up a document photo'], ['round-corners-image', 'Round the corners'], ['image-border', 'Add a border'], ['image-splitter', 'Split into tiles'], ['favicon-generator', 'Make a website icon']],
    heic: [['heic-to-jpg', 'Convert to JPG', 'Opens on every device'], ['file-locker', 'Lock with a password']],
    svg: [['svg-to-png', 'Convert to PNG'], ['favicon-generator', 'Make a website icon'], ['code-minifier', 'Minify the code'], ['xml-formatter', 'Format the code'], ['image-compressor', 'Make it a JPG or WebP']],
    video: [['video-compressor', 'Compress', 'Smaller file for sharing'], ['video-to-mp3', 'Extract the audio (MP3)'], ['video-trimmer', 'Trim it'], ['video-converter', 'Convert'], ['video-to-gif', 'Make a GIF'],
      ['mute-video', 'Remove the sound'], ['merge-videos', 'Join videos'], ['rotate-video', 'Rotate'], ['video-speed-changer', 'Speed up or slow down'], ['video-to-vertical', 'Make it vertical'],
      ['add-music-to-video', 'Add music'], ['add-text-to-video', 'Add text'], ['subtitle-generator', 'Make subtitles'], ['video-to-images', 'Save frames as pictures'], ['reverse-video', 'Play it backwards'],
      ['noise-remover', 'Remove background noise'], ['audio-volume-booster', 'Make it louder']],
    audio: [['audio-converter', 'Convert', 'MP3, WAV, M4A and more'], ['audio-cutter', 'Cut it'], ['audio-joiner', 'Join with others'], ['audio-volume-booster', 'Make it louder'], ['noise-remover', 'Remove background noise'],
      ['audio-speed-pitch', 'Change speed or pitch'], ['vocal-remover', 'Remove the vocals'], ['subtitle-generator', 'Turn speech into text'], ['voice-changer', 'Change the voice'], ['bpm-finder', 'Find the tempo (BPM)'],
      ['audio-waveform-video', 'Make a waveform video']],
    docx: [['word-to-pdf', 'Make it a PDF'], ['read-along', 'Read it aloud']],
    doc: [['file-locker', 'Lock with a password']],
    xlsx: [['excel-to-pdf', 'Make it a PDF'], ['excel-csv-converter', 'Convert to CSV or JSON'], ['report-card-maker', 'Make report cards']],
    pptx: [['powerpoint-to-pdf', 'Make it a PDF']],
    ppt: [['file-locker', 'Lock with a password']],
    csv: [['excel-csv-converter', 'Convert to Excel'], ['json-csv-yaml-converter', 'Convert to JSON or YAML'], ['chart-maker', 'Make a chart'], ['excel-to-pdf', 'Make it a PDF'], ['markdown-table-generator', 'Make a Markdown table'],
      ['flashcards', 'Turn into flashcards'], ['gantt-chart-maker', 'Make a Gantt chart'], ['org-chart-maker', 'Make an org chart'], ['label-sheet-maker', 'Print address labels'], ['report-card-maker', 'Make report cards'],
      ['text-to-pdf', 'Print as text PDF'], ['find-and-replace', 'Find and replace']],
    json: [['json-formatter', 'Format and check'], ['json-csv-yaml-converter', 'Convert to CSV or YAML'], ['json-to-typescript', 'Make TypeScript types'], ['excel-csv-converter', 'Convert to Excel'], ['chart-maker', 'Make a chart'],
      ['find-and-replace', 'Find and replace'], ['text-to-pdf', 'Print as PDF']],
    md: [['markdown-to-html', 'Convert to HTML'], ['text-to-pdf', 'Make it a PDF'], ['word-counter', 'Count words'], ['find-and-replace', 'Find and replace'], ['read-along', 'Read it aloud']],
    code: [['code-minifier', 'Minify'], ['find-and-replace', 'Find and replace'], ['text-to-pdf', 'Print as PDF'], ['html-entity-encoder', 'Encode HTML entities']],
    xml: [['xml-formatter', 'Format and check'], ['find-and-replace', 'Find and replace'], ['text-to-pdf', 'Print as PDF']],
    sql: [['sql-formatter', 'Format'], ['find-and-replace', 'Find and replace'], ['text-to-pdf', 'Print as PDF']],
    subs: [['find-and-replace', 'Fix words'], ['word-frequency-counter', 'Most used words'], ['text-to-pdf', 'Print as PDF']],
    text: [['text-to-pdf', 'Make it a PDF'], ['word-counter', 'Count words'], ['find-and-replace', 'Find and replace'], ['text-to-speech', 'Read it aloud'], ['case-converter', 'Change case'],
      ['remove-duplicate-lines', 'Remove duplicate lines'], ['sort-lines', 'Sort lines'], ['word-frequency-counter', 'Most used words'], ['spell-checker', 'Check spelling'], ['readability-checker', 'Check readability'],
      ['read-along', 'Read along'], ['markdown-to-html', 'Treat as Markdown'], ['flashcards', 'Turn into flashcards']],
    zip: [['file-locker', 'Lock with a password']],
    ged: [['family-tree-maker', 'Open the family tree']],
    lock: [['file-locker', 'Unlock it']],
    other: []
  };
  var ANY = [['file-locker', 'Lock with a password'], ['hash-generator', 'Get its checksum']];
  // tools that take the file's text in their text box (no file input of their own)
  var TEXTUAL = { 'json-formatter': 1, 'json-to-typescript': 1, 'word-counter': 1, 'text-to-speech': 1, 'case-converter': 1, 'remove-duplicate-lines': 1, 'sort-lines': 1, 'spell-checker': 1, 'readability-checker': 1, 'html-entity-encoder': 1 };
  var TEXTKINDS = /^(text|csv|json|md|code|xml|sql|subs)$/;
  function inputsFor(slug, kind) {
    return (DATA[slug] || []).filter(function (i) { var k = ' ' + i[1] + ' '; return k.indexOf(' ' + kind + ' ') >= 0 || k.indexOf(' any ') >= 0; });
  }
  var COMBINE = { 'merge-pdf': 1, 'jpg-to-pdf': 1, 'collage-maker': 1, 'merge-images': 1, 'gif-maker': 1, 'merge-videos': 1, 'audio-joiner': 1, 'organize-pdf': 1 };
  function rank(kind, sub, n) {
    var seen = {}, out = [];
    var add = function (slug, act, note, base) {
      if (seen[slug] || !TOOLS[slug]) return;
      var ins = inputsFor(slug, kind);
      if (!ins.length && !(TEXTUAL[slug] && TEXTKINDS.test(kind))) return; // the tool could not take this file
      var multi = ins.some(function (i) { return i[2]; }), score = base;
      if (n > 1) score += !multi ? -30 : COMBINE[slug] ? 60 : 0; // several files: tools that join them first, one-file tools last
      seen[slug] = 1; out.push({ slug: slug, act: act, note: note || '', score: score, multi: multi });
    };
    (A[kind] || []).forEach(function (a, i) { add(a[0], label(a, kind, sub, n), a[2], 200 - i); });
    // every other tool whose file box takes this kind of file
    Object.keys(DATA).forEach(function (slug) {
      if (seen[slug]) return;
      var ins = inputsFor(slug, kind).filter(function (i) { return i[1] !== 'any'; });
      if (ins.length) add(slug, 'Open in ' + TOOLS[slug][1], '', 50);
    });
    ANY.forEach(function (a, i) { add(a[0], a[1], '', 10 - i); });
    return out.sort(function (a, b) { return b.score - a.score; });
  }
  function label(a, kind, sub, n) {
    var t = a[1];
    if (a[0] === 'image-converter') t = sub === 'png' ? 'Convert to JPG' : sub === 'jpg' ? 'Convert to PNG or WebP' : sub ? 'Convert to JPG or PNG' : 'Convert format';
    if (n > 1 && a[0] === 'jpg-to-pdf') t = 'Make one PDF';
    if (n > 1 && a[0] === 'merge-pdf') t = 'Merge into one PDF';
    if (n > 1 && a[0] === 'merge-videos') t = 'Join into one video';
    if (n > 1 && a[0] === 'audio-joiner') t = 'Join into one track';
    return t;
  }
  // text and links shared from other apps
  var URL_ACTS = [['qr-code-generator', 'Make a QR code'], ['url-encoder', 'Encode or decode the link'], ['utm-builder', 'Add tracking tags (UTM)']];
  var YT_ACTS = [['youtube-thumbnail-downloader', 'Get the video thumbnail']];
  var TEXT_ACTS = [['word-counter', 'Count words'], ['text-to-speech', 'Read it aloud'], ['qr-code-generator', 'Make a QR code'], ['text-to-pdf', 'Make it a PDF'], ['case-converter', 'Change case'],
    ['spell-checker', 'Check spelling'], ['find-and-replace', 'Find and replace'], ['remove-duplicate-lines', 'Remove duplicate lines'], ['sort-lines', 'Sort lines'], ['readability-checker', 'Check readability'],
    ['text-to-handwriting', 'Write it by hand'], ['fancy-text-generator', 'Fancy letters'], ['social-media-character-counter', 'Count characters for social media'], ['base64-encoder', 'Encode as Base64'],
    ['hash-generator', 'Make a hash'], ['morse-code-translator', 'Turn into Morse code'], ['text-to-binary', 'Turn into binary'], ['bionic-reading', 'Bionic reading'], ['teleprompter', 'Use as a teleprompter'],
    ['big-text-display', 'Show it big']];

  // ---------- the sheet ----------
  var ICONS = { // one small glyph per category, on the category colour
    'PDF tools': '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
    'Image tools': '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 16l-5-5-8 9"/>',
    'Media tools': '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9l5 3-5 3z"/>',
    'Developer tools': '<polyline points="8 6 2 12 8 18"/><polyline points="16 6 22 12 16 18"/>',
    'Text tools': '<path d="M4 6h16M4 10h10M4 14h16M4 18h8"/>',
    'Social media tools': '<circle cx="12" cy="12" r="9"/><path d="M8 12h8M12 8v8"/>'
  };
  var DEF = '<path d="M5 12h14M13 6l6 6-6 6"/>';
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function size(n) { return window.fmtBytes ? fmtBytes(n) : Math.round(n / 1024) + ' KB'; }
  function actButton(r, onPick) {
    var t = TOOLS[r.slug], b = el('button', 'fr-act');
    b.type = 'button'; b.style.setProperty('--c', t[3]);
    b.innerHTML = '<span class="fr-ico"><svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[t[2]] || DEF) + '</svg></span><span class="fr-txt"><b></b><small></small></span><span class="fr-go" aria-hidden="true">→</span>';
    b.querySelector('b').textContent = r.act;
    b.querySelector('small').textContent = t[1] + (r.note ? ' · ' + r.note : '');
    b.addEventListener('click', function () { b.classList.add('busy'); onPick(r.slug); });
    return b;
  }
  function group(title, list, onPick, chained) {
    var sec = el('section', 'fr-group');
    if (title) sec.appendChild(el('h3', '', title));
    if (!list.length) { sec.appendChild(el('p', 'fr-none', 'No tool here opens this kind of file yet. You can still lock it with a password or check it with a hash in the tools below.')); return sec; }
    var top = list.length <= 9 ? list.length : 7, ul = el('div', 'fr-acts');
    list.slice(0, top).forEach(function (r) { ul.appendChild(actButton(r, onPick)); });
    sec.appendChild(ul);
    if (list.length > top) {
      var d = el('details', 'fr-more'), s = el('summary', '', 'More tools for this (' + (list.length - top) + ')'), more = el('div', 'fr-acts');
      list.slice(top).forEach(function (r) { more.appendChild(actButton(r, onPick)); });
      d.appendChild(s); d.appendChild(more); sec.appendChild(d);
    }
    return sec;
  }
  var dlg = null;
  function sheet() {
    if (dlg) return dlg;
    dlg = el('dialog', 'fr-sheet'); dlg.setAttribute('aria-labelledby', 'frT');
    dlg.innerHTML = '<div class="fr-head"><h2 id="frT">What would you like to do?</h2><button type="button" class="x" aria-label="Close">×</button></div><div class="fr-body"></div>';
    dlg.querySelector('.x').addEventListener('click', function () { close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });
    dlg.addEventListener('close', function () { root.classList.remove('fr-lock'); });
    document.body.appendChild(dlg);
    return dlg;
  }
  function close() { if (dlg && dlg.open) dlg.close(); }

  // payload: { files: [File], text, url, title }; opts.into: render into this element instead of a dialog
  function open(payload, opts) {
    opts = opts || {};
    var files = (payload.files || []).filter(Boolean);
    return Promise.all(files.map(detect)).then(function (ds) {
      var box, body;
      if (opts.into) { box = opts.into; box.innerHTML = ''; body = box; }
      else { box = sheet(); body = box.querySelector('.fr-body'); body.innerHTML = ''; }
      box.querySelector && box.querySelector('#frT') && (box.querySelector('#frT').textContent = opts.chained ? 'Use your result in another tool' : 'What would you like to do?');
      if (ds.length) {
        var list = el('ul', 'fr-files');
        ds.slice(0, 6).forEach(function (d) {
          var li = el('li'); li.appendChild(el('span', 'fr-badge k-' + d.kind, d.badge));
          var tx = el('span', 'fr-ftxt'); tx.appendChild(el('b', '', d.file.name || 'File')); tx.appendChild(el('small', '', d.label + ' · ' + size(d.file.size)));
          li.appendChild(tx); list.appendChild(li);
        });
        if (ds.length > 6) list.appendChild(el('li', 'fr-moref', '+ ' + (ds.length - 6) + ' more'));
        body.appendChild(list);
        // one group per kind of file
        var kinds = [], by = {};
        ds.forEach(function (d) { if (!by[d.kind]) { by[d.kind] = []; kinds.push(d.kind); } by[d.kind].push(d); });
        kinds.forEach(function (k) {
          var g = by[k], n = g.length, sub = g[0].sub;
          var title = kinds.length > 1 ? 'For your ' + (n > 1 ? n + ' ' : '') + INFO[k][0].toLowerCase() + (n > 1 ? 's' : '') : (n > 1 ? 'For all ' + n + ' files' : '');
          body.appendChild(group(title, rank(k, sub, n).filter(function (r) { return r.slug !== opts.from; /* not back into the tool it came from */ }), function (slug) {
            H.go(slug, { files: g.map(normal) }, 'file');
          }));
        });
        if (ds.some(function (d) { return d.kind === 'doc' || d.kind === 'ppt'; })) body.appendChild(el('p', 'fr-note', 'Old Office files (.doc, .ppt) cannot be opened here. Save them as .docx or .pptx in Word or PowerPoint first, then try again.'));
      }
      // shared text and links
      var text = (payload.text || '').trim(), url = (payload.url || '').trim();
      if (!url) { var m = /https?:\/\/[^\s<>"']+/i.exec(text); if (m) url = m[0]; }
      if (url || text) {
        var item = { text: text || url, url: url, title: payload.title || '' };
        var pre = el('blockquote', 'fr-quote', (url && (!text || text === url) ? url : text).slice(0, 280));
        body.appendChild(pre);
        var pick = function (slug) { var it = { text: item.text, url: item.url, title: item.title }; if (/^(qr-code-generator|url-encoder|utm-builder|youtube-)/.test(slug) && url) it.text = url; H.go(slug, it, 'text'); };
        var ok = function (a) { return TOOLS[a[0]]; };
        if (url) {
          var ua = (/youtu\.?be/i.test(url) ? YT_ACTS : []).concat(URL_ACTS).filter(ok).map(function (a, i) { return { slug: a[0], act: a[1], score: 0 }; });
          body.appendChild(group('For the link', ua, pick));
        }
        if (text && text !== url) body.appendChild(group(url ? 'For the text' : '', TEXT_ACTS.filter(ok).map(function (a) { return { slug: a[0], act: a[1], score: 0 }; }), pick));
      }
      if (!ds.length && !text && !url) body.appendChild(el('p', 'fr-none', 'Nothing came through. Please try sharing it again.'));
      if (!opts.into) {
        body.appendChild(el('p', 'fr-safe', 'Your file stays on this device. The tool opens with it already loaded.'));
        if (!box.open) { root.classList.add('fr-lock'); box.classList.toggle('fr-anim', !calm()); box.showModal(); }
        var first = body.querySelector('.fr-act'); if (first && window.matchMedia && matchMedia('(hover: hover)').matches) first.focus();
      }
      return ds;
    });
  }
  window.FR = { open: open, close: close, detect: detect, rank: rank };
})();
