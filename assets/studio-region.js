/* Visitor region for the Website Studio and its landing pages: sample prompts follow the visitor's country
   (city, currency, phone format). Detected from the time zone and browser languages only; nothing is sent anywhere.
   If assets/site.js has set window.GTNRegion, its country wins. A country or city typed in a prompt always wins over this. */
(function () {
  'use strict';
  var US = 'New_York Chicago Denver Los_Angeles Phoenix Anchorage Detroit Boise Juneau Adak Indiana/Indianapolis Kentucky/Louisville Menominee'.split(' ');
  var TZ = {
    'Asia/Karachi': 'PK', 'Asia/Kolkata': 'IN', 'Asia/Calcutta': 'IN', 'Asia/Dhaka': 'BD', 'Asia/Dubai': 'AE', 'Asia/Riyadh': 'SA', 'Asia/Qatar': 'QA', 'Asia/Kuwait': 'KW',
    'Europe/London': 'GB', 'Europe/Dublin': 'IE', 'Europe/Berlin': 'DE', 'Europe/Paris': 'FR', 'Europe/Madrid': 'ES', 'Europe/Rome': 'IT', 'Europe/Amsterdam': 'NL', 'Europe/Lisbon': 'PT', 'Europe/Istanbul': 'TR',
    'Africa/Lagos': 'NG', 'Africa/Nairobi': 'KE', 'Africa/Johannesburg': 'ZA', 'Africa/Cairo': 'EG', 'Africa/Casablanca': 'MA',
    'Asia/Singapore': 'SG', 'Asia/Manila': 'PH', 'Asia/Jakarta': 'ID', 'Asia/Kuala_Lumpur': 'MY', 'Asia/Tokyo': 'JP',
    'America/Toronto': 'CA', 'America/Vancouver': 'CA', 'America/Edmonton': 'CA', 'America/Winnipeg': 'CA', 'America/Halifax': 'CA', 'America/Mexico_City': 'MX', 'America/Sao_Paulo': 'BR', 'Pacific/Honolulu': 'US', 'Pacific/Auckland': 'NZ'
  };
  US.forEach(function (z) { TZ['America/' + z] = 'US'; });
  // city, second city, currency (as the engine writes it), price factor and rounding vs US dollars, sample phone, is the phone a real reserved fictional range?
  var P = {
    US: ['Austin', 'Denver', '$', 1, 1, '+1 555 0142', 1], CA: ['Toronto', 'Vancouver', 'CA$', 1.36, 1, '+1 555 0177', 1],
    GB: ['London', 'Manchester', '£', 0.8, 1, '+44 7700 900123', 1], AU: ['Sydney', 'Melbourne', 'A$', 1.5, 1, '+61 491 570 156', 1],
    IE: ['Dublin', 'Cork', '€', 0.92, 1, '+353 00 000 0000'], DE: ['Berlin', 'Munich', '€', 0.92, 1, '+49 000 0000000'], FR: ['Paris', 'Lyon', '€', 0.92, 1, '+33 0 00 00 00 00'],
    ES: ['Madrid', 'Barcelona', '€', 0.92, 1, '+34 000 000 000'], IT: ['Rome', 'Milan', '€', 0.92, 1, '+39 000 000 0000'], NL: ['Amsterdam', 'Utrecht', '€', 0.92, 1, '+31 0 0000 0000'], PT: ['Lisbon', 'Porto', '€', 0.92, 1, '+351 000 000 000'],
    PK: ['Karachi', 'Lahore', 'Rs', 280, 50, '+92 000 0000000'], IN: ['Mumbai', 'Bengaluru', '₹', 83, 10, '+91 00000 00000'], BD: ['Dhaka', 'Chittagong', '৳', 118, 10, '+880 0000 000000'],
    AE: ['Dubai', 'Abu Dhabi', 'AED', 3.67, 5, '+971 00 000 0000'], SA: ['Riyadh', 'Jeddah', 'SAR', 3.75, 5, '+966 00 000 0000'], QA: ['Doha', 'Doha', 'QAR', 3.64, 5, '+974 0000 0000'],
    TR: ['Istanbul', 'Izmir', '₺', 33, 10, '+90 000 000 0000'], EG: ['Cairo', 'Alexandria', 'EGP', 48, 5, '+20 000 000 0000'], MA: ['Casablanca', 'Marrakech', 'MAD', 10, 5, '+212 000 000000'],
    NG: ['Lagos', 'Abuja', '₦', 1500, 500, '+234 000 000 0000'], KE: ['Nairobi', 'Mombasa', 'KES', 130, 50, '+254 000 000000'], ZA: ['Cape Town', 'Johannesburg', 'R', 18, 5, '+27 00 000 0000'],
    MX: ['Mexico City', 'Guadalajara', 'MX$', 17, 5, '+52 00 0000 0000'], BR: ['São Paulo', 'Rio de Janeiro', 'R$', 5, 1, '+55 00 00000 0000'], PH: ['Manila', 'Cebu', '₱', 57, 10, '+63 000 000 0000'], MY: ['Kuala Lumpur', 'Penang', 'RM', 4.7, 1, '+60 00 000 0000'], ID: ['Jakarta', 'Bali', 'Rp', 16000, 1000, '+62 000 0000 0000']
  };
  var NEUTRAL = ['London', 'Manchester', '£', 0.8, 1, '+44 7700 900123', 1];
  function langs() { var l = []; try { l = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || '']).slice(0, 4); } catch (e) {} return l.map(function (x) { return String(x || ''); }); }
  function detect() {
    var g = window.GTNRegion, cc = '';
    if (g) cc = String((typeof g === 'string' ? g : g.country || g.cc || '') || '').toUpperCase();
    if (!/^[A-Z]{2}$/.test(cc)) {
      cc = '';
      try { var z = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; cc = TZ[z] || (/^Australia\//.test(z) ? 'AU' : ''); } catch (e) {}
    }
    if (!cc) langs().some(function (l) { var m = /[-_]([A-Za-z]{2})$/.exec(l); if (m && P[m[1].toUpperCase()]) { cc = m[1].toUpperCase(); return true; } return false; });
    return cc;
  }
  var cc = detect(), p = P[cc] || NEUTRAL, lang = (langs()[0] || 'en').slice(0, 2).toLowerCase();
  function price(usd) {
    var v = usd * p[3], r = p[4];
    v = r > 1 ? Math.max(r, Math.round(v / r) * r) : (v < 10 ? Math.round(v * 2) / 2 : Math.round(v));
    var n = v % 1 ? v.toFixed(2) : String(v);
    if (r >= 50) n = Number(v).toLocaleString('en');
    return /^[A-Z]{2,3}$|^Rs$|^Rp$|^RM$/.test(p[2]) ? p[2] + ' ' + n : p[2] + n;
  }
  function wa() { return p[5]; }
  function examples() {
    var c = p[0], c2 = p[1], ph = p[5], ex = [
      ['Bakery with menu', "A website for Lina's Bakery in " + c + '. Menu: sourdough ' + price(6) + ', croissant ' + price(2.5) + ', chocolate cake ' + price(28) + '. Warm colours, phone ' + ph + ' with WhatsApp, email lina@example.com, open Mon-Sat 7am-7pm.'],
      ['App landing page', 'A modern landing page for Flowbase, a task app for small teams. Blue and purple colours, features, pricing with a free plan, testimonials and FAQ.'],
      ['Online shop', 'An online shop called Urban Thread in ' + c + ' selling denim jacket ' + price(89) + ', linen shirt ' + price(45) + ', canvas tote ' + price(25) + ' and wool beanie ' + price(19) + ', with free shipping over ' + price(75) + '.'],
      ['Dentist, 4 pages', 'Website for Bright Smile Dental in ' + c2 + ' with pages: home, services, about, contact. Online booking, phone ' + ph + ', teal colours.'],
      ['Wedding', 'Wedding website for Sara & Ali, 14 June 2027 in ' + c + ', with countdown, schedule and RSVP.']
    ];
    var LX = {
      es: ['En español', 'Quiero una página web para mi cafetería Café Lumbre en ' + (cc === 'ES' || cc === 'MX' ? c : 'Madrid') + ', con menú, horario y reservas, teléfono ' + ph + '.'],
      fr: ['En français', 'Je veux un site pour mon salon de coiffure Belle Mèche à ' + (cc === 'FR' ? c : 'Paris') + ', avec les prix, l\'équipe et la prise de rendez-vous.'],
      ar: ['بالعربية', 'موقع لمطعم اسمه "بيت الزعتر" في ' + (cc === 'AE' ? 'دبي' : cc === 'SA' ? 'الرياض' : cc === 'EG' ? 'القاهرة' : 'دبي') + ' مع قائمة الطعام والحجز.'],
      hi: ['हिंदी में', 'मेरी मिठाई की दुकान "मीठा घर" के लिए वेबसाइट बनाइए, ' + (cc === 'IN' ? c : 'Mumbai') + ' में, मेन्यू और व्हाट्सऐप के साथ।'],
      ur: ['اردو میں', 'میری کپڑوں کی دکان "رنگ محل" کے لیے ویب سائٹ بنائیں، ' + (cc === 'PK' ? 'کراچی' : 'دبئی') + ' میں، قیمتوں اور واٹس ایپ کے ساتھ۔']
    };
    if (LX[lang]) ex.push(LX[lang]);
    if (cc === 'PK' || cc === 'IN') ex.push(['Roman Urdu / Hindi', 'mere restaurant ki website bana do, naam Spice Route, ' + c + ' mein, WhatsApp ' + ph + ', menu with prices, green colour']);
    return ex;
  }
  window.GTNStudioRegion = { cc: cc, known: !!P[cc], city: p[0], city2: p[1], cur: p[2], phone: p[5], phoneIsSample: !p[6], lang: lang, price: price, wa: wa, examples: examples,
    // true when a number is one of the obviously-sample patterns above (shown with a "sample" note in the editor)
    isSamplePhone: function (n) { return /(?:^|\s)0{2,5}[\s-]?0{3,}/.test(String(n || '').replace(/^\+\d{1,3}\s/, ' ')); } };
})();
