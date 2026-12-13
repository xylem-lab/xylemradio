/* ===========================================================================
   THE SEASON — the whole screen.

   One control drives four channels. Moving the scrubber changes the ground,
   the headline, the reading and the standing list together, because all four
   are views of one fact: what was true on this date.

   WHY THIS AND NOT A FEED. A feed answers "what arrived?". A presenter in
   week five needs "is this still true?", and those are the same question only
   on the day something arrives. Karamoja is rated "act now" all season: in a
   feed the screen would read as all clear by day two while two districts sat
   in moderate drought. Nothing here clears on view. A condition leaves the
   list when the RECORD says it ended, and not before.

   WHAT WE REFUSE TO DRAW. The script gives one district reading, taken on
   20 November. It gives no weekly severity curve, so we do not draw one.
   Before that date the hero says what the region was doing and labels itself
   "Regional", because an absence of evidence is shown, not filled in.

   A SCENE IS NOT A SEVERITY. The ground is derived from documented rainfall
   state only. Rainfall happens to have a sky; the other alert categories get
   their own ground and their own motion layer in the same two slots, which
   is why nothing below reads the word "weather".
   =========================================================================== */
(function () {
  'use strict';

  var D = window.KARAMOJA, C = window.C, T = D.timeline;
  var $ = function (s) { return document.querySelector(s); };

  /* The regional state, restating the documented rainfall state the scene is
     already drawn from. Never a severity: that only comes from a reading. */
  var REGION_STATE = {
    growing: 'Growing season',
    dry:     'Dry period',
    late:    'Rains running late',
    rain:    'Rains arriving',
    ahead:   'Season ahead'
  };

  var SEVERITY = { moderate: 4, mild: 3, unstated: 2, normal: 1 };
  var MOTES = { rain: 34, dry: 16, growing: 14, late: 12, ahead: 8 };

  var state = {
    i: 8,                 /* November 2026, the date the readings went to air */
    district: 'kotido',
    playing: false,
    timer: null
  };

  function month() { return T.months[state.i]; }

  function districtName(id) {
    var d = D.districts.filter(function (x) { return x.id === id; })[0];
    return d ? d.name : id;
  }

  function activeAt(mid, districtId) {
    return T.standing.filter(function (s) {
      if (s.from > mid) return false;
      if (s.districts && s.districts.indexOf(districtId) === -1) return false;
      return true;
    });
  }

  function hasEnded(s, mid) { return !!(s.to && s.to < mid); }

  /* The hero. A district reading where the record gives one, the regional
     state where it does not, and a chip that says which you are looking at. */
  function reading(mid, districtId) {
    /* Only a READING can be the hero. An impact ("19 deaths reported here")
       is a standing condition and belongs in the list: putting it in the
       hero slot would state it as the district's condition, which is a
       different claim from the one the record makes. */
    var own = activeAt(mid, districtId).filter(function (s) {
      return s.reading && !hasEnded(s, mid);
    });

    if (own.length) {
      var top = own[0];
      return { label: top.short, tone: top.tone, scope: 'District reading', src: top.src };
    }
    var m = T.months[T.months.map(function (x) { return x.id; }).indexOf(mid)];
    return {
      label: REGION_STATE[m.scene],
      tone: null,
      scope: 'Regional',
      src: m.src
    };
  }

  /* ------------------------------------------------------------- ground -- */

  var liveGround = 'A';

  function paintScene(scene) {
    var next = liveGround === 'A' ? $('#groundB') : $('#groundA');
    var prev = liveGround === 'A' ? $('#groundA') : $('#groundB');
    next.style.background =
      'linear-gradient(176deg, var(--scene-' + scene + '-from) 0%, var(--scene-' + scene + '-to) 100%)';
    next.setAttribute('data-on', 'true');
    prev.removeAttribute('data-on');
    liveGround = liveGround === 'A' ? 'B' : 'A';

    $('#season').setAttribute('data-scene', scene);
    paintMotion(scene);
  }

  function paintMotion(scene) {
    var host = $('#seasonMotion');
    var n = MOTES[scene] || 12;
    host.style.setProperty('--mote', 'var(--scene-' + scene + '-mote)');
    var out = '';
    for (var i = 0; i < n; i++) {
      var dur = (scene === 'rain' ? 1.6 + Math.random() * 1.6 : 9 + Math.random() * 11);
      out += '<span class="seasonMote" style="left:' + (Math.random() * 100).toFixed(2) + '%;' +
             '--d:' + dur.toFixed(2) + 's;--delay:' + (Math.random() * dur).toFixed(2) + 's"></span>';
    }
    host.innerHTML = out;
  }

  /* ------------------------------------------------------------- render -- */

  function renderMonth() {
    var m = month();
    var r = reading(m.id, state.district);
    var still = activeAt(m.id, state.district);
    var running = still.filter(function (s) { return !hasEnded(s, m.id); });

    paintScene(m.scene);

    $('#phaseChip').innerHTML = C.chip({
      label: m.phase === 'projected' ? 'Projected' : 'Observed',
      tone: m.phase === 'projected' ? 'unstated' : 'info'
    });

    $('#seasonHead').textContent = m.head;

    $('#seasonNowTop').innerHTML =
      (r.tone ? C.meter(r.tone, SEVERITY[r.tone] || 1) : '') +
      C.chip({ label: r.scope, tone: r.tone === null ? 'unstated' : 'neutral' });

    $('#seasonRead').textContent = r.label;

    $('#seasonMeta').innerHTML =
      '<span>' + C.esc(districtName(state.district)) + '</span>' +
      '<span class="seasonMetaDot" aria-hidden="true">·</span>' +
      '<span>' + C.esc(m.full) + '</span>' +
      '<span class="seasonMetaDot" aria-hidden="true">·</span>' +
      '<span>' + C.esc(r.src) + '</span>' +
      (m.thin ? '<span class="seasonMetaDot" aria-hidden="true">·</span><span>' +
                C.esc(T.note) + '</span>' : '');

    $('#stillHeading').textContent = running.length
      ? 'Still true in ' + m.full
      : 'Nothing on record is running yet';

    $('#stillList').innerHTML = still.length
      ? still.map(function (s) {
          var ended = hasEnded(s, m.id);
          var since = s.basis === 'recorded' ? 'On record since ' : 'Since ';
          var when = ended
            ? 'Ran ' + stamp(s.from) + ' to ' + stamp(s.to)
            : since + stamp(s.from) + (s.to ? ', to ' + stamp(s.to) : '') + '. ' + s.src;
          return '<li class="seasonStillRow" data-ended="' + ended + '">' +
                 (ended ? '' : C.pin('Standing condition')) +
                 '<span class="seasonStillText">' +
                 '<span class="seasonStillLabel">' + C.esc(s.label) + '</span>' +
                 '<span class="seasonStillWhen">' + C.esc(when) + '</span>' +
                 '</span></li>';
        }).join('')
      : '<li class="seasonStillEmpty">The record opens the season here. Nothing has started yet.</li>';

    var ticks = $('#scrubHost').querySelectorAll('.dsScrubTick');
    Array.prototype.forEach.call(ticks, function (t, i) {
      if (i === state.i) { t.setAttribute('data-on', 'true'); } else { t.removeAttribute('data-on'); }
    });
    var input = $('#scrubHost').querySelector('.dsScrubInput');
    if (input) {
      input.value = String(state.i);
      input.setAttribute('aria-valuetext', m.full + '. ' + r.label);
    }
  }

  function stamp(id) {
    var m = T.months.filter(function (x) { return x.id === id; })[0];
    return m ? m.label + ' ' + id.slice(0, 4) : id;
  }

  function renderChrome() {
    $('#scrubHost').innerHTML = C.scrubber({
      id: 'seasonScrub',
      max: T.months.length - 1,
      value: state.i,
      ticks: T.months.map(function (m) { return m.label; }),
      dim: T.months.map(function (m, i) { return m.phase === 'projected' ? i : -1; })
             .filter(function (i) { return i > -1; }),
      ariaLabel: 'Scrub the season, March 2026 to February 2027'
    });

    $('#playHost').innerHTML = C.button({
      size: 'sm', variant: 'secondary', icon: state.playing ? 'pause' : 'play',
      ariaLabel: state.playing ? 'Stop playing the season' : 'Play the season',
      id: 'playBtn'
    });

    $('#rail').innerHTML = D.districts.map(function (d) {
      return C.button({
        size: 'sm',
        variant: d.id === state.district ? 'secondary' : 'ghost',
        label: d.name,
        pressed: d.id === state.district,
        data: { district: d.id }
      });
    }).join('');

    $('#themeSwitch').innerHTML = C.button({
      size: 'sm', variant: 'ghost', icon: 'moon',
      ariaLabel: 'Switch light and dark', id: 'themeBtn'
    });
  }

  /* -------------------------------------------------------------- wiring -- */

  function go(i) {
    state.i = Math.max(0, Math.min(T.months.length - 1, i));
    renderMonth();
  }

  function stop() {
    state.playing = false;
    clearInterval(state.timer);
    state.timer = null;
    renderChrome();
    renderMonth();
    wire();
  }

  function play() {
    state.playing = true;
    state.i = 0;
    renderChrome();
    renderMonth();
    wire();
    state.timer = setInterval(function () {
      if (state.i >= T.months.length - 1) { stop(); return; }
      go(state.i + 1);
    }, 900);
  }

  function wire() {
    var input = $('#scrubHost').querySelector('.dsScrubInput');
    if (input) {
      input.addEventListener('input', function () {
        if (state.playing) { clearInterval(state.timer); state.playing = false; renderChrome(); wire(); }
        go(parseInt(input.value, 10));
      });
    }
    var p = $('#playBtn');
    if (p) p.addEventListener('click', function () { state.playing ? stop() : play(); });

    Array.prototype.forEach.call(document.querySelectorAll('[data-district]'), function (b) {
      b.addEventListener('click', function () {
        state.district = b.getAttribute('data-district');
        renderChrome();
        renderMonth();
        wire();
      });
    });

    var t = $('#themeBtn');
    if (t) t.addEventListener('click', function () {
      var root = document.documentElement;
      root.setAttribute('data-theme', root.getAttribute('data-theme') === 'light' ? 'dark' : 'light');
    });
  }

  function boot() {
    renderChrome();
    renderMonth();
    wire();
    document.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') go(state.i + 1);
      if (e.key === 'ArrowLeft') go(state.i - 1);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else { boot(); }

  window.XR_SEASON = { go: go, boot: boot };
})();
