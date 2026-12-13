/* ===========================================================================
   XylemRadio — the reader. On air and Rundown.

   On air is one district's script, large, with figures marked and glossary
   words underlined. Rundown is the same script as timecoded cues, so a
   presenter knows before they go on whether it fits the segment. Both are the
   same content: a presenter switches between preparing and performing inside
   the same minute.

   No framework. Every control comes from js/components.js.
   =========================================================================== */
(function () {
  'use strict';

  var D = window.KARAMOJA, C = window.C;
  var WPM = 150;                       /* broadcast pace, words per minute */
  var state = { district: D.districts[0], variant: 'full', view: 'desk' };

  var $ = function (s) { return document.querySelector(s); };
  var all = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  /* ---------------------------------------------------------------- text -- */

  /* {{673,000}} marks a figure a presenter must not misread.
     [[drought]] marks a glossary word a caller may ask about. */
  function markup(line) {
    return C.esc(line)
      .replace(/\{\{(.+?)\}\}/g, function (_, n) { return '<span class="fig">' + n + '</span>'; })
      .replace(/\[\[(.+?)\]\]/g, function (_, t) {
        return '<span class="glossTerm" data-term="' + t.toLowerCase() + '">' + t + '</span>';
      });
  }
  function plain(line) { return String(line).replace(/\{\{|\}\}|\[\[|\]\]/g, ''); }
  function seconds(lines) {
    var words = lines.map(plain).join(' ').trim().split(/\s+/).length;
    return Math.round(words / WPM * 60);
  }
  function clock(s) {
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }
  function levelLabel(id) {
    var l = D.levels.filter(function (x) { return x.id === id; })[0];
    return l ? l.label : id;
  }

  /* ----------------------------------------------------------- chrome ----- */

  function renderChrome() {
    $('#viewSwitch').innerHTML = C.segmented([
      C.button({ label: 'Desk',    variant: 'ghost', size: 'md', pressed: true,  data: { view: 'desk' } }),
      C.button({ label: 'On air',  variant: 'ghost', size: 'md', pressed: false, data: { view: 'air' } }),
      C.button({ label: 'Rundown', variant: 'ghost', size: 'md', pressed: false, data: { view: 'rundown' } })
    ]);

    $('#themeSwitch').innerHTML = C.button({
      variant: 'ghost', size: 'md', icon: 'moon',
      ariaLabel: 'Switch theme', id: 'themeBtn'
    });

    all('[data-view]').forEach(function (b) {
      b.addEventListener('click', function () { setView(b.getAttribute('data-view')); });
    });
    $('#themeBtn').addEventListener('click', function () {
      setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });
  }

  function renderToolbar() {
    var canSpeak = 'speechSynthesis' in window;
    $('#toolrow').innerHTML =
      C.button({
        label: 'Listen', variant: 'secondary', size: 'md', icon: 'speaker',
        id: 'listen', disabled: !canSpeak,
        title: canSpeak ? null : 'This browser has no speech synthesis.'
      }) +
      C.button({ label: 'Copy script', variant: 'secondary', size: 'md', icon: 'copy', id: 'copy' }) +
      C.segmented([
        C.button({ label: 'Full read',      variant: 'ghost', size: 'md', pressed: true,  id: 'vFull' }),
        C.button({ label: 'Thirty seconds', variant: 'ghost', size: 'md', pressed: false, id: 'vShort' })
      ]) +
      /* Deliberately disabled. An unchecked machine translation going to air
         is the failure the broadcaster workshop existed to prevent; the
         presenter translates this live, as they already do. */
      C.button({
        label: 'Ngakarimojong, needs a speaker', variant: 'secondary', size: 'md', disabled: true,
        title: 'A machine translation would go to air unchecked. The presenter translates this live.'
      });

    if (canSpeak) {
      $('#listen').addEventListener('click', function () {
        if (speaking) stopSpeech(); else startSpeech();
      });
    }
    $('#copy').addEventListener('click', copyScript);
    $('#vFull').addEventListener('click', function () { setVariant('full'); });
    $('#vShort').addEventListener('click', function () { setVariant('short'); });
  }

  /* ------------------------------------------------------------------ nav -- */

  function renderNav() {
    $('#nav').innerHTML = D.levels.map(function (lvl) {
      var inLevel = D.districts.filter(function (d) { return d.level === lvl.id; });
      if (!inLevel.length) return '';
      return '<nav class="navGroup">' +
             '<h2 class="navGroupHead">' + C.esc(lvl.label) + C.badge(inLevel.length) + '</h2>' +
             inLevel.map(function (d) {
               return C.navItem({
                 key: d.id, name: d.name, meta: d.sub,
                 current: d.id === state.district.id
               });
             }).join('') + '</nav>';
    }).join('') +
    '<div class="navFoot"><p>Nine districts, grouped by the reading in the script. ' +
    'As broadcast, ' + C.esc(D.asOf) + '.</p></div>';

    all('.dsNavItem').forEach(function (b) {
      b.addEventListener('click', function () { select(b.getAttribute('data-key')); });
    });
  }

  /* ----------------------------------------------------------------- lede -- */

  function renderLede() {
    var L = D.lede;
    if (!L) return;
    $('#ledeSev').innerHTML   = C.chip({ label: L.severity, tone: 'moderate', size: 'sm' });
    $('#ledeKick').textContent = L.kicker;
    $('#ledeWhen').textContent = 'Updated ' + D.asOf;
    $('#ledeHead').textContent = L.headline;
    $('#ledeStand').textContent = L.stand;
    $('#ledeStats').innerHTML = L.stats.map(function (s) {
      return '<li>' + C.stat({ value: s.v, label: s.k, cite: s.t }) + '</li>';
    }).join('');
  }

  /* ----------------------------------------------------------------- main -- */

  function renderMain() {
    var d = state.district;

    $('#eyebrow').innerHTML =
      C.chip({ label: levelLabel(d.level), tone: d.level, size: 'sm' }) +
      '<span class="eyebrowText">' + C.esc(d.eyebrow) + '</span>';
    $('#zonetitle').textContent = d.name;
    $('#standfirst').textContent = d.standfirst;

    var lines = d[state.variant];

    $('#script').innerHTML = lines.map(function (l, i) {
      return '<p style="animation-delay:' + (i * 70) + 'ms">' + markup(l) + '</p>';
    }).join('');

    $('#rundown').innerHTML = lines.map(function (l, i) {
      return '<div class="cue"><span class="cueTime">' + clock(seconds(lines.slice(0, i))) +
             '</span><span class="cueLine">' + markup(l) + '</span></div>';
    }).join('');

    $('#timing').textContent = seconds(lines) + ' seconds at broadcast pace';

    $('#caveatTitle').textContent = D.caveat.title;
    $('#caveatBody').textContent = D.caveat.body;

    $('#actions').innerHTML = d.actions.map(function (a) {
      return '<div class="action"><span class="actionBody">' + C.esc(a[0]) +
             (a[1] ? ' <span class="actionCite">' + C.esc(a[1]) + '</span>' : '') +
             '</span></div>';
    }).join('');

    $('#vFull').setAttribute('aria-pressed', String(state.variant === 'full'));
    $('#vShort').setAttribute('aria-pressed', String(state.variant === 'short'));
  }

  /* ------------------------------------------------------------ reference -- */

  function renderReference() {
    $('#facts').innerHTML = D.facts.map(C.factRow).join('');

    /* the words used in the current script come first */
    var used = {};
    all('#script .glossTerm, #rundown .glossTerm').forEach(function (e) {
      used[e.getAttribute('data-term')] = true;
    });
    var keys = Object.keys(D.glossary).sort(function (a, b) {
      return (used[b.toLowerCase()] ? 1 : 0) - (used[a.toLowerCase()] ? 1 : 0);
    });

    $('#glossary').innerHTML = '<dl class="glossList">' + keys.map(function (k) {
      return C.defRow({ key: k.toLowerCase(), term: k, body: D.glossary[k] });
    }).join('') + '</dl>';

    bindTerms();
  }

  function bindTerms() {
    all('.glossTerm').forEach(function (el) {
      var show = function () {
        var entry = document.querySelector('.dsDef[data-entry="' + el.getAttribute('data-term') + '"]');
        clearTerms();
        el.classList.add('active');
        if (entry) {
          entry.classList.add('active');
          entry.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      };
      el.addEventListener('mouseenter', show);
      el.addEventListener('click', show);
      el.addEventListener('mouseleave', clearTerms);
    });
  }
  function clearTerms() {
    all('.glossTerm.active, .dsDef.active').forEach(function (e) { e.classList.remove('active'); });
  }

  /* ---------------------------------------------------------------- speech -- */

  var speaking = false;

  function setListenLabel(text, pressed) {
    var b = $('#listen');
    if (!b) return;
    var span = b.querySelector('span');
    if (span) span.textContent = text;
    b.setAttribute('aria-pressed', String(pressed));
  }

  function stopSpeech() {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    speaking = false;
    setListenLabel('Listen', false);
    all('.speaking').forEach(function (e) { e.classList.remove('speaking'); });
  }

  function startSpeech() {
    if (!('speechSynthesis' in window)) return;
    var lines = state.district[state.variant];
    window.speechSynthesis.cancel();
    speaking = true;
    setListenLabel('Stop', true);

    lines.forEach(function (line, i) {
      var u = new SpeechSynthesisUtterance(plain(line));
      u.lang = 'en-GB';
      u.rate = 0.94;
      u.onstart = function () {
        all('.speaking').forEach(function (e) { e.classList.remove('speaking'); });
        var p = document.querySelectorAll('#script p')[i];
        var c = document.querySelectorAll('#rundown .cue')[i];
        if (p) p.classList.add('speaking');
        if (c) c.classList.add('speaking');
      };
      u.onend = function () { if (i === lines.length - 1) stopSpeech(); };
      u.onerror = function () { stopSpeech(); };
      window.speechSynthesis.speak(u);
    });
  }

  /* ------------------------------------------------------------------ copy --
     The presenter's real workflow is paste into WhatsApp, so plain text is
     the output that matters most. Citations travel with it. */

  function scriptText() {
    var d = state.district, lines = d[state.variant];
    return d.name + ', ' + D.place + ' (' + levelLabel(d.level) + ')\n' +
           D.programme + ', as of ' + D.asOf + '\n\n' +
           lines.map(plain).join('\n\n') + '\n\n' +
           'If asked where this comes from: ' + D.caveat.body + '\n\n' +
           'What to tell them to do:\n' +
           d.actions.map(function (a, i) {
             return (i + 1) + '. ' + a[0] + (a[1] ? ' [' + a[1] + ']' : '');
           }).join('\n');
  }

  function copyScript() {
    var text = scriptText(), b = $('#copy'), span = b.querySelector('span');
    var done = function (ok) {
      span.textContent = ok ? 'Copied' : 'Press Ctrl C';
      setTimeout(function () { span.textContent = 'Copy script'; }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
    } else {
      done(false);
    }
  }

  /* ----------------------------------------------------------------- state -- */

  function select(id) {
    var d = D.districts.filter(function (x) { return x.id === id; })[0];
    if (!d) return;
    stopSpeech();
    state.district = d;
    renderNav();
    renderMain();
    renderReference();
  }

  function setVariant(v) { stopSpeech(); state.variant = v; renderMain(); renderReference(); }

  function setView(v) {
    state.view = v;
    document.body.dataset.view = v;
    all('[data-view]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-view') === v));
    });
    if (v !== 'desk' && window.XR_DESK) window.XR_DESK.reset();
  }

  function setTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem('xr-theme', t); } catch (e) {}
    var b = $('#themeBtn');
    if (!b) return;
    b.setAttribute('aria-label', t === 'dark' ? 'Switch to light' : 'Switch to dark');
    b.innerHTML = C.icon(t === 'dark' ? 'sun' : 'moon', 'compact');
  }

  /* ------------------------------------------------------------------ boot -- */

  function init() {
    $('#place').textContent = D.place + ', ' + D.region + ' · ' + D.season;
    $('#stamp').textContent = 'Data ' + D.asOf;
    $('#srcLink').href = D.source;

    renderChrome();
    renderToolbar();

    var saved = null;
    try { saved = localStorage.getItem('xr-theme'); } catch (e) {}
    setTheme(saved || 'light');

    renderLede();
    renderNav();
    renderMain();
    renderReference();
    if (window.XR_DESK) window.XR_DESK.boot();
    setView('desk');

    window.addEventListener('beforeunload', stopSpeech);

    document.addEventListener('keydown', function (e) {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      var i = D.districts.indexOf(state.district);
      var n = e.key === 'ArrowDown' ? i + 1 : i - 1;
      if (n >= 0 && n < D.districts.length) {
        select(D.districts[n].id);
        e.preventDefault();
      }
    });
  }

  window.XR = {
    open: function (id) { select(id); setView('air'); window.scrollTo(0, 0); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
