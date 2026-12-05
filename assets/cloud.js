// Accounts. Only loaded when config.json has a "firebase" block.
// Offers Google sign-in plus email and password (sign in, create account, reset password),
// and syncs the small object the site keeps in localStorage (pinned tools, recent tools,
// saved entries) to one Firestore document per user.
(function () {
  var cfg = window.FIREBASE_CONFIG;
  if (!cfg || !window.Store) return;
  var SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  var auth = null, doc = null, user = null, timer, ready, usersDb = null;
  var ME = document.currentScript; // toolsync: where assets/toolsync.js is, and its version (data-ts, set by build.js)

  function load(name) {
    return new Promise(function (ok, fail) {
      var s = document.createElement('script');
      s.src = SDK + name; s.onload = ok; s.onerror = function () { fail(new Error('Could not load ' + name)); };
      document.head.appendChild(s);
    });
  }
  function uniq(a) { return a.filter(function (x, i) { return typeof x === 'string' && a.indexOf(x) === i; }); }
  // Keep everything pinned on either side; for the rest, the more recently changed side wins.
  function merge(local, remote) {
    remote = remote || {};
    var r = { favs: remote.favs || [], recent: remote.recent || [], inputs: remote.inputs || {}, prefs: remote.prefs || null, t: +remote.t || 0, my: remote.my || null };
    var newer = local.t >= r.t ? local : r, older = newer === local ? r : local, inputs = {}, k;
    for (k in older.inputs) inputs[k] = older.inputs[k];
    for (k in newer.inputs) inputs[k] = newer.inputs[k];
    return { favs: uniq(local.favs.concat(r.favs)), recent: uniq(newer.recent.concat(older.recent)).slice(0, 12), inputs: inputs, prefs: newer.prefs || older.prefs || local.prefs, t: Math.max(local.t, r.t), my: newer.my || older.my || {} }; // my: the My space layout
  }
  function push() {
    if (!doc) return;
    clearTimeout(timer);
    timer = setTimeout(function () {
      if (!doc) return;
      var s = Store.read();
      doc.set(own(s), OWN).catch(function () {});
    }, 1500);
  }
  // Only these fields belong to the tools. Other fields in the same document (the Live Charts page keeps
  // its data in "charts") must be left alone, so writes replace these fields and nothing else.
  var OWN = { mergeFields: ['favs', 'recent', 'inputs', 'prefs', 't', 'my'] };
  function own(s) { return { favs: s.favs || [], recent: s.recent || [], inputs: s.inputs || {}, prefs: s.prefs === undefined ? null : s.prefs, t: +s.t || 0, my: s.my || {} }; }
  // Plain-language messages for the errors people actually hit.
  function why(e) {
    var c = (e && e.code) || '';
    if (/invalid-credential|wrong-password|user-not-found|invalid-login/.test(c)) return 'The email or password is not right. Check them, or create an account if you are new.';
    if (c === 'auth/email-already-in-use') return 'There is already an account with this email. Use Sign in instead.';
    if (c === 'auth/weak-password') return 'Choose a password with at least 6 characters.';
    if (c === 'auth/invalid-email') return 'That email address does not look right.';
    if (c === 'auth/missing-password') return 'Type your password.';
    if (c === 'auth/too-many-requests') return 'Too many tries. Wait a few minutes and try again.';
    if (c === 'auth/network-request-failed') return 'No internet connection. Check it and try again.';
    if (c === 'auth/popup-blocked') return 'Your browser blocked the Google window. Allow pop-ups for this site and try again.';
    if (c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request') return '';
    if (c === 'auth/operation-not-allowed') return 'This way of signing in is not switched on yet. Please use Continue with Google.';
    if (c === 'auth/requires-recent-login') return 'For your safety, sign out, sign in again, and then try once more.';
    if (c === 'auth/unauthorized-domain') return 'This website address is not allowed to sign in yet. The site owner needs to add it in Firebase.';
    return 'Something went wrong. Please try again.';
  }

  // In Lite mode the Firebase scripts (several hundred KB) are only fetched for someone who signed in on this device
  // before (gtnSignedIn), or when they press a sign-in button. Otherwise they load straight away, as before.
  var SEEN = 'gtnSignedIn';
  function seen(on) { try { if (on) localStorage.setItem(SEEN, '1'); else localStorage.removeItem(SEEN); } catch (e) {} }
  function boot() { if (!ready) { ready = start(); ready.catch(function () {}); } return ready; } // if the Firebase scripts cannot load, the dialog reports it when used
  function start() { return load('firebase-app-compat.js').then(function () {
    return Promise.all([load('firebase-auth-compat.js'), load('firebase-firestore-compat.js')]);
  }).then(function () {
    firebase.initializeApp(cfg);
    auth = firebase.auth();
    var db = firebase.firestore();
    usersDb = db;
    auth.onAuthStateChanged(function (u) {
      user = u; doc = null; clearTimeout(timer); seen(!!u);
      if (window.GTNAuth.onChange) window.GTNAuth.onChange(u);
      toolsync(u, false); // toolsync
      if (!u) return;
      var ref = db.collection('users').doc(u.uid);
      ref.get().then(function (snap) {
        if (user !== u) return; // signed out again while loading
        var m = merge(Store.read(), snap.exists ? snap.data() : null);
        Store.replace(m);
        doc = ref;
        return ref.set(own(m), OWN);
      }).catch(function () { if (window.toast) toast('Could not sync right now. Your tools are still saved on this device.'); });
    });
    document.addEventListener('gtn:change', push);
  }); }
  // ---------- toolsync: the data people keep inside tools (cash book, habits, notes ...) is saved to users/{uid}/tools by
  // assets/toolsync.js. It is fetched only for a signed-in visitor: on tool pages (in Lite mode once the page is idle), and when Settings opens.
  var tsLoading = false;
  function toolsync(u, forSettings) {
    if (window.GTNToolSync) { GTNToolSync.user(u); return; }
    if (!u || tsLoading || !ME || !ME.src) return;
    if (!forSettings && !document.documentElement.getAttribute('data-slug')) return;
    var go = function () {
      if (tsLoading || window.GTNToolSync) return; tsLoading = true;
      var s = document.createElement('script'); s.async = true;
      s.src = ME.src.replace(/cloud\.js(\?.*)?$/, 'toolsync.js') + '?v=' + encodeURIComponent(ME.getAttribute('data-ts') || '1');
      s.onerror = function () { tsLoading = false; };
      document.head.appendChild(s);
    };
    if (!forSettings && document.documentElement.hasAttribute('data-lite')) { // Lite mode: after the page has loaded and gone quiet
      var idle = function () { (window.requestIdleCallback || setTimeout)(go, { timeout: 4000 }); };
      if (document.readyState === 'complete') idle(); else window.addEventListener('load', idle);
    } else go();
  }
  // Delete every tool-data document of this user. keepOff leaves a note that switches tool saving off on the other devices too.
  function wipeTools(uid, keepOff) {
    var col = usersDb.collection('users').doc(uid).collection('tools');
    return col.get().then(function (snap) {
      var refs = []; snap.forEach(function (d) { refs.push(d.ref); });
      var jobs = [];
      for (var i = 0; i < refs.length; i += 400) {
        var b = usersDb.batch(); refs.slice(i, i + 400).forEach(function (r) { b.delete(r); }); jobs.push(b.commit());
      }
      return Promise.all(jobs);
    }).then(function () { if (keepOff) return col.doc('_settings').set({ off: true, at: Date.now() }); });
  }
  function flushTools() { // save what a tool changed in the last seconds before signing out
    if (!window.GTNToolSync) return Promise.resolve();
    return Promise.race([GTNToolSync.flush().catch(function () {}), new Promise(function (ok) { setTimeout(ok, 4000); })]);
  }

  var known = false; try { known = !!localStorage.getItem(SEEN); } catch (e) {}
  if (!document.documentElement.hasAttribute('data-lite') || known) boot();

  // The page's sign-in dialog calls these. Each returns a promise that rejects with a readable message.
  var run = function (fn) { return boot().then(fn).catch(function (e) { var m = why(e); throw new Error(m); }); };
  var before = window.GTNAuth || {}; // the page may already have attached its onChange listener
  window.GTNAuth = {
    onChange: before.onChange,
    on: true,
    user: function () { return user; },
    google: function () { return run(function () { return auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()); }); },
    // for windows where a popup cannot open: leaves the page, signs in, comes back signed in
    googleRedirect: function () { seen(true); return run(function () { return auth.signInWithRedirect(new firebase.auth.GoogleAuthProvider()); }); },
    ready: function () { return boot(); },
    signIn: function (email, pass) { return run(function () { return auth.signInWithEmailAndPassword(email, pass); }); },
    signUp: function (name, email, pass) {
      return run(function () {
        return auth.createUserWithEmailAndPassword(email, pass).then(function (r) {
          return name ? r.user.updateProfile({ displayName: name }).then(function () { if (window.GTNAuth.onChange) window.GTNAuth.onChange(r.user); }) : r;
        });
      });
    },
    reset: function (email) { return run(function () { return auth.sendPasswordResetEmail(email); }); },
    signOut: function () { return run(function () { return flushTools().then(function () { return auth.signOut(); }); }); },
    updateName: function (name) {
      return run(function () { var u = auth.currentUser; return u.updateProfile({ displayName: name }).then(function () { if (window.GTNAuth.onChange) window.GTNAuth.onChange(u); }); });
    },
    deleteAccount: function () {
      return run(function () {
        var u = auth.currentUser; doc = null;
        if (window.GTNToolSync) GTNToolSync.stop(); // toolsync
        return wipeTools(u.uid, false).catch(function () {}).then(function () { return usersDb.collection('users').doc(u.uid).delete().catch(function () {}); }).then(function () { return u.delete(); });
      });
    },
    // toolsync: used by assets/toolsync.js and the Settings dialog
    db: function () { return usersDb; },
    toolsync: function () { toolsync(user, true); },
    deleteToolData: function () { return run(function () { return wipeTools(auth.currentUser.uid, true); }); }
  };
})();
