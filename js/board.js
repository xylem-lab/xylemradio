/* ===========================================================================
   The board.

   Apple Weather's shape, settled 2026-12-08: a rail of places on the left,
   one card per district carrying its own condition, and one stage on the
   right showing whatever the rail has selected. The rail is the navigation.
   The switch at the top of the stage only chooses how the selection is shown
   - as its alerts, or on the map.

   What this is NOT, deliberately: it is not a scrubber, and it is not a
   presenter's screen. The 8 December call settled that a presenter has a
   phone and a WhatsApp group, not a dashboard. The person in front of this
   is whoever at Xylem decides what to send, and the one question they have
   is whether anything needs sending.

   Honesty rules this file keeps:
   - An alert says where it came from. Every row carries its source.
   - A district with no reading says so. It never inherits a neighbour's.
   - NOTHING ON SCREEN IS DECORATION THAT COULD BE READ AS DATA. Two things
     were removed on 2026-12-08 for breaking this: rain drops that fell over
     the whole map whenever the month's rainfall scene said "rain", beside
     districts whose alerts said the rains had failed; and a red / amber /
     green wash over the districts that nothing on screen explained. A colour
     or a motion that a reader can interpret has to be answerable, and if it
     cannot be labelled in the interface it does not go on the interface.
   - Nothing here is live. The readings were taken on 20 November 2026 and
     the board animates on load only. When a feed exists this is a data
     swap, not a rewrite.
   =========================================================================== */
(function () {
  'use strict';

  var K = window.KARAMOJA;
  var GEO = window.GEO;
  var T = K.timeline;

  /* The moment the board stands at: the last month the record observed. */
  var NOW = '2026-11';

  var SEV = { moderate: 4, warning: 4, mild: 3, info: 2, unstated: 2, normal: 1 };

  /* zone null is the region card. pane is how the stage shows the selection.
     cats and q are the rail's two filters: both narrow the SAME list, so the
     count on a card and the rows on the stage can never disagree. */
  /* Two selections, because the two surfaces answer different questions.
     `zone` is the district the CENTRE is showing, set from the rail: a
     district is a place you go to and read. `popZone` is the district whose
     popup is open on the MAP: a pin is a glance, not a destination, so it
     answers in place without taking the centre away from you. */
  /* `open` is the alert whose page is up; `push` is the alert being sent.
     They are separate because the push sheet can be opened straight off a
     row without reading the page first, which is the whole point of putting
     the act on the row. `marked` and `sent` are keyed by alert, so a reading
     keeps its state when the list is refiltered or the district changes. */
  /* Declared BEFORE state, which calls loadSent() in its own initialiser.
     As a `var` further down the file it hoisted as undefined, so every read
     went to the key "undefined" while every write went to the real one: the
     record saved and then vanished on refresh. */
  var SENT_KEY = 'xr.sent.v2';
  var READ_KEY = 'xr.read.v1';

  /* ---- New, and unread: two marks, cleared differently -------------------

     They answer different questions and so they cannot share a rule
     (2026-12-13, Pradeep). "New" is about the READING: it was filed in the
     last fortnight. Opening it does not make it older, so opening it does
     not clear the tag; only time does. "Unread" is about the READER: this
     one has not been looked at. Time does not read anything, so time never
     clears it; only opening it does.

     Run them together and you get the usual bug in both directions - a
     fortnight-old reading still flagged New because nobody opened it, or a
     reading filed this morning looking stale because somebody glanced at
     it. */
  var NEW_MS = 14 * 24 * 60 * 60 * 1000;

  /* Measured against the board's own as-of date, not the wall clock. Every
     reading in this prototype is dated to the November round, so a real
     Date.now() would mark the entire feed old and the tag would never be
     seen. `arrivedStamp` already reads the board's clock the same way. */
  function boardNow() {
    var d = new Date(K.asOfISO || Date.now());
    return isNaN(d) ? Date.now() : d.getTime();
  }

  function isNew(a) {
    var iso = a && a.standing && a.standing.arrived;
    if (!iso) return false;
    var t = new Date(iso);
    if (isNaN(t)) return false;
    return (boardNow() - t.getTime()) < NEW_MS;
  }

  function loadRead() {
    try { return JSON.parse(localStorage.getItem(READ_KEY)) || {}; }
    catch (e) { return {}; }
  }

  function markRead(k) {
    if (!k || state.read[k]) return false;
    state.read[k] = true;
    try { localStorage.setItem(READ_KEY, JSON.stringify(state.read)); }
    catch (e) {}
    return true;
  }

  var state = { zone: null, popZone: null, popKey: null, pane: 'map', cats: [], q: '', restOpen: false,
               earlierOpen: false,
               open: null, push: null, pending: null, marked: {}, sent: loadSent(), read: loadRead(), expanded: {}, histOpen: false,
               actsOpen: false, termsOpen: false,
               artLayer: 'observed', filtersOpen: false, sort: 'new', only: [],
               waLang: 'en', waEditing: false, waCustom: null };


  function $(sel) { return document.querySelector(sel); }

  function zoneName(id) {
    var d = (K.districts || []).filter(function (x) { return x.id === id; })[0];
    return (d && d.name) || (GEO.zones[id] && GEO.zones[id].name) || id;
  }

  function monthIndex(id) {
    for (var i = 0; i < T.months.length; i++) {
      if (T.months[i].id === id) return i;
    }
    return -1;
  }

  /* A condition is standing now if it had started by now and has not ended.

     A GENERATED reading is exempt, and has to be (2026-12-13). NOW is a fixed
     string, the date this board is written to be read as of, and T.months is a
     fixed twelve-month window. That is right for the hand-written readings:
     they describe a season someone transcribed, and freezing the clock is what
     lets the month strip and the "as of" line mean anything.

     A reading fetched from Open-Meteo or NOAA this morning is not in that
     world. Its `from` is a real month, which can sit past NOW or past the end
     of the window entirely, and monthIndex then returns -1 or an index above
     n. Either way the filter dropped it, so every live alert vanished the
     moment it arrived. auto-enso was the first to show it: it starts 2026-12,
     one month past a NOW of 2026-11, and never reached the rail.

     Dating a live reading backwards to fit the window would be worse than the
     bug, because the date is the one thing on it that is not a template. So
     the clock governs the authored readings and the fetched ones stand on
     their own. Their lifetime is the fetcher's job: tools/fetch_live_alerts.py
     rewrites the whole generated block each run, and a condition that has
     stopped is simply not written again. */
  function standingNow() {
    var n = monthIndex(NOW);
    return T.standing.filter(function (s) {
      if (s.gen === true) return true;
      var from = monthIndex(s.from);
      var to = s.to ? monthIndex(s.to) : null;
      return from > -1 && from <= n && (to === null || to >= n);
    });
  }

  /* ---- Alerts ------------------------------------------------------------
     A standing condition with districts becomes one alert per district. One
     without becomes a single region alert. The split is what makes the map
     possible: an alert with no place cannot be pinned anywhere, and faking a
     place for it would be the one thing this board must not do. */

  function buildAlerts() {
    var out = [];
    standingNow().forEach(function (s) {
      var cat = K.cats[s.cat] || K.cats.gap;
      if (s.districts && s.districts.length) {
        s.districts.forEach(function (z) {
          out.push({
            zone: z, where: zoneName(z), scope: 'district',
            cat: s.cat, catLabel: cat.label, tone: s.tone,
            line: s.label, src: s.src, reading: !!s.reading,
            standing: s, sev: SEV[s.tone] || 2,
            key: (z || 'region') + ':' + s.cat + ':' + (s.from || '')
          });
        });
      } else {
        out.push({
          zone: null, where: 'Across Karamoja', scope: 'region',
          cat: s.cat, catLabel: cat.label, tone: s.tone,
          line: s.label, src: s.src, reading: false,
          standing: s, sev: SEV[s.tone] || 2,
          key: 'region:' + s.cat + ':' + (s.from || '')
        });
      }
    });
    return out;
  }

  var ALERTS = buildAlerts();

  /* buildAlerts fans one reading out into one alert per district, which is
     what the map's pins and the old place cards needed: you had picked a
     place, so each reading appeared once inside it. A flat drawer has no
     place to scope by, so the same reading came back once per district and
     "Mild drought in Moroto, Napak and Amudat" was listed three times.
     One row per reading here, naming every district it covers. The row keeps
     the first district's key, so a bookmark or a push is still recorded
     against that district rather than against all of them. */
  function oneRowPerReading(list) {
    var seen = {}, out = [];
    list.forEach(function (a) {
      var id = (a.standing && a.standing.id) || a.key;
      if (seen[id]) return;
      seen[id] = 1;
      var copy = {}, k;
      for (k in a) if (Object.prototype.hasOwnProperty.call(a, k)) copy[k] = a[k];
      var st = a.standing;
      if (st && st.districts && st.districts.length > 1) {
        copy.where = joinNames(st.districts.map(zoneName));
      }
      out.push(copy);
    });
    return out;
  }

  function arrivedAt(a) {
    var t = new Date((a.standing && a.standing.arrived) || '');
    return isNaN(t) ? 0 : t.getTime();
  }

  /* Two orders, and the reader picks (2026-12-14, Pradeep, after Gordon
     Mwesigwa asked "how do we prioritise the newer alerts").

     NEWEST is the default now. The board is a queue of what has come in,
     and the first question somebody opening it has is what has come in
     since they last looked. The New tag and the unread dot already answer
     that per card; they did not answer it for the ORDER, so the newest
     reading could sit ninth and be found last.

     MOST SEVERE is kept, not deleted, because the argument for it is real:
     burying "19 people in Kotido have died of hunger" under a normal
     reading filed this morning is the worse mistake, and whoever is on air
     during a famine wants that order. Making it a choice says which one is
     running, which a fixed order never did. */
  function sortAlerts(list) {
    if (state.sort === 'new') {
      return list.slice().sort(function (a, b) {
        var d = arrivedAt(b) - arrivedAt(a);
        if (d) return d;
        /* Same moment: severity breaks the tie, so a batch that brought both
           a death toll and a normal reading still leads with the death toll. */
        if (b.sev !== a.sev) return b.sev - a.sev;
        /* Then the reading that NAMES A DISTRICT: a
           presenter opens this to find what is different where they
           broadcast, so among readings equally recent and equally bad, the
           one measured somewhere beats the one true everywhere. */
        var ad = a.scope === 'district' ? 0 : 1;
        var bd = b.scope === 'district' ? 0 : 1;
        if (ad !== bd) return ad - bd;
        return a.where.localeCompare(b.where);
      });
    }
    return list.slice().sort(function (a, b) {
      /* Severity still decides first. Burying "19 people in Kotido have
         died of hunger" under "Normal conditions in Nabilatuk" because the
         second one names a district would be the worse mistake. */
      if (b.sev !== a.sev) return b.sev - a.sev;
      /* Among readings that are equally bad, a NAMED PLACE leads
         (2026-12-12, Pradeep: "most top cards say Across Karamoja instead
         of helping a presenter see what's different per district").

         The tie used to fall through to an alphabetical sort on `where`,
         and "Across Karamoja" sorts before Abim, Amudat and every other
         district in the region. So the region-wide readings were not
         leading the feed because they mattered more; they were leading it
         because of the letter A. A presenter already knows the regional
         picture, and opens this to find what is different where they
         broadcast. */
      var ad = a.scope === 'district' ? 0 : 1;
      var bd = b.scope === 'district' ? 0 : 1;
      if (ad !== bd) return ad - bd;
      return a.where.localeCompare(b.where);
    });
  }

  /* ---- Short names -------------------------------------------------------
     A place card has one line for the warning, so it needs the condition, not
     the sentence. "Moderate drought reading stands" becomes "Moderate
     drought"; anything still long is cut on a word. */

  function shortOf(a) {
    var t = a.line
      .replace(/\s+reading stands$/i, '')
      .replace(/\s+recorded$/i, '')
      .replace(/\s+established$/i, '');
    /* Cut at a sentence first, then at a word. Cutting at a fixed 34 left
       "No district reading on record. Do", which reads as a broken string
       rather than a short one. */
    var stop = t.search(/[.;]\s/);
    if (stop > 10 && stop <= 40) t = t.slice(0, stop);
    if (t.length <= 38) return t.replace(/[,.;:]$/, '');
    var cut = t.slice(0, 38);
    var sp = cut.lastIndexOf(' ');
    return (sp > 20 ? cut.slice(0, sp) : cut).replace(/[,.;:]$/, '') + '...';
  }

  /* Which tones get the warning mark and the summary card. */
  var LOUD = { moderate: 1, warning: 1 };


  /* ---- The canvas wash ----------------------------------------------------
     What colour the centre column is. It reads the WORST standing tone of
     whatever the stage is showing, so pressing a district changes the room
     before you have read a line of it, the way Apple Weather's screen is
     already the weather when it opens. Tokens and the reasoning: CANVAS WASH
     in tokens.css.

     Four states, not six. The wash answers "how loud is it here", and six
     pale tints two points apart is not an answer anybody can read. */

  /* One ladder, read two ways. worstTone() ranks what is standing in a place;
     the wash turns that into how loud the page is, the scene into what the
     card's background shows. They differ in one row only: an OUTLOOK makes
     the page calm but never colours a card "normal", because an outlook is
     not a reading. */

  var TONE_RANK = { unstated: 0, info: 1, normal: 2, mild: 3, warning: 4, moderate: 5 };

  var WASH = {
    moderate: 'severe', warning: 'watch', mild: 'watch',
    normal: 'calm', info: 'calm', unstated: 'quiet'
  };

  var SCENE = {
    moderate: 'drought-hard', warning: 'drought-soft', mild: 'drought-soft',
    normal: 'clear', info: 'noread', unstated: 'noread'
  };

  function worstTone(list) {
    var out = 'unstated';
    list.forEach(function (a) {
      if ((TONE_RANK[a.tone] || 0) > (TONE_RANK[out] || 0)) out = a.tone;
    });
    return out;
  }

  function washOf(list) { return WASH[worstTone(list)] || 'quiet'; }

  /* ---- The structured read ------------------------------------------------
     The fields Pradeep asked for after walking through Apple's alert page:
     what, where, when, and the rest. Every one is read off the record. Apple
     shows IMPACTS and ACTION RECOMMENDED because a meteorological service
     issues them with the alert; this record does not hold them, so they are
     absent rather than written. */

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
                'August', 'September', 'October', 'November', 'December'];

  function monthName(id) {
    if (!id) return '';
    var p = id.split('-');
    return MONTHS[parseInt(p[1], 10) - 1] + ' ' + p[0];
  }

  var SEV_SAYS = {
    moderate: 'Moderate. The script names this district as hardest hit.',
    warning:  'Warning. Conditions are moving the wrong way.',
    mild:     'Mild. Named in the script, below the worst tier.',
    info:     'For information. An outlook, not a measurement.',
    normal:   'Normal. No drought named here.',
    unstated: 'Not stated. The round recorded no level.'
  };

  var BASIS_SAYS = {
    started:  'Recorded as having started, and not recorded as ended.',
    recorded: 'Recorded as observed on the date given.'
  };

  /* No `where` and no `meta` on a collapsed row. The place is the stage head
     above it, and the meta line repeated When and Issued by, which the
     expanded detail already lists as fields. Three blocks on a closed row,
     not five: Gordon's presenters want the final message, not the file
     (2026-12-08). */
  function rowOf(a, i) {
    var sent = state.sent[a.key];
    return {
      key: a.key,
      cat: a.cat, catLabel: a.catLabel,
      tone: a.tone, line: a.line, src: a.src, scope: a.scope,
      where: a.where,
      when: arrivedStamp(a.standing.arrived),
      period: monthName(a.standing.from),
      live: needsBroadcast(a),
      /* No trailing stop: the row's "more" affordance supplies its own
         "...", so a body ending in a period rendered "buy food.... more". */
      say: (a.standing.body || '').replace(/\s*[.;:]+\s*$/, ''),
      marked: !!state.marked[a.key],
      expanded: !!state.expanded[a.key],
      isNew: isNew(a),
      unread: !state.read[a.key],
      toneLabel: TONE_WORD[a.standing && a.standing.tone] || null,
      state: sent ? 'sent' : null,
      /* The state line says the ACT that happened and when, never a bare
         word like "done". A row that only said "Pushed" sent the reader
         looking for where and to whom. */
      /* The row ASKS (2026-12-11, Pradeep: "just keep it simple
         question-ish, broadcasted? yes no switcher"). A line reading
         "Broadcast 16:45" said a time when the question was whether it
         happened at all, and it sat beside a "Not sent" chip saying the
         opposite. One control, one fact. */
      /* Only the card you just broadcast from carries the question. */
      asking: !!(state.pending && state.pending.key === a.key),
      delay: i * 40
    };
  }

  function fieldsFor(a) {
    var st = a.standing;
    var where = st.districts && st.districts.length
      ? st.districts.map(zoneName).join(', ')
      : 'All nine districts. The record gives no district breakdown for this one.';
    var when = monthName(st.from) +
      (st.to ? ' to ' + monthName(st.to) : ', still standing. No end recorded.');

    /* No "What" field: the row's own title above it already is the what, and
       Apple does not repeat its title inside the card either. */
    return [
      { k: 'Where', v: where },
      { k: 'When', v: when },
      { k: 'Severity', v: SEV_SAYS[st.tone] || '' },
      { k: 'How it was recorded', v: BASIS_SAYS[st.basis] || '' },
      { k: 'Issued by', v: st.src }
    ];
  }

  /* ---- Scenes -------------------------------------------------------------
     What the card's background shows. It is driven by the district's own
     reading and nothing else, so a card can never show weather its alerts
     contradict.

     SCENE_VIDEO is the slot for real footage. Put a loop at the named path
     and the card plays it over the gradient; leave it empty and the gradient
     and its drifting layers stand in. Nothing else about the card changes,
     which is the point of keeping it a layer. */

  var SCENE_VIDEO = {
    /* 'drought-hard': 'media/drought-hard.mp4', */
  };

  /* A card's colour is the first thing read and the last thing doubted, so it
     has to say what the card says. Across Karamoja sat on a slate blue
     because it was "the region" rather than a reading, and a blue card over a
     drought declaration reads as rain: Pradeep opened it expecting heavy
     rain and found out it was a drought only by reading the column
     (2026-12-09).

     There is no neutral region scene now. The region is coloured by what is
     standing in it, exactly like a district, and three orange cards in a row
     is the correct answer when three places are in the same drought. */

  function sceneOf(list) {
    return SCENE[worstTone(list)] || 'noread';
  }

  /* ---- The filtered list --------------------------------------------------
     One function. The rail counts, the stage rows and the map pins all read
     from it, so there is one answer to "how many" on the screen. */

  function hay(a) {
    return (a.where + ' ' + a.line + ' ' + a.src + ' ' + a.catLabel).toLowerCase();
  }

  function shown() {
    var q = state.q.trim().toLowerCase();
    return ALERTS.filter(function (a) {
      if (state.cats.length && state.cats.indexOf(a.cat) === -1) return false;
      /* New and unread are the two marks already on the cards. They filter
         the way they read: New is about the READING and only time clears
         it, unread is about the READER and only opening clears it. */
      if (state.only.indexOf('new') > -1 && !isNew(a)) return false;
      if (state.only.indexOf('unread') > -1 && state.read[a.key]) return false;
      if (q && hay(a).indexOf(q) === -1) return false;
      return true;
    });
  }

  function inZone(list, z) {
    return list.filter(function (a) { return a.zone === z; });
  }

  /* ---- Rail ---------------------------------------------------------------
     Apple Weather's city list. The region card sits at the top because
     "Across Karamoja" is where most of what matters actually lives: seven of
     the standing conditions have no district at all. */

  /* The rail WAS one card per place and the stage chose how to show the
     selection. One screen now: every reading sits in the drawer and the map
     fills the rest, which is Citizen's shape and the one Pradeep asked for
     on 2026-12-11. Place cards are gone, so this only keeps the parts the
     drawer still needs. The readings themselves are painted by paintStage. */
  function paintRail() {
    if (!$('#railList')) return;
    return;
  }

  function paintRailLegacy() {
    var list = shown();
    var filtering = !!(state.q.trim() || state.cats.length || state.only.length);
    var zones = Object.keys(GEO.zones);
    var lead = [];
    var rest = [];

    /* Filtering is a selection, not a dimming. Searching "abim" used to leave
       all ten cards standing with a 0 and "Nothing matching", which is nine
       answers to a question nobody asked. A card with no match is gone. */
    if (filtering) {
      if (list.filter(function (a) { return a.scope === 'region'; }).length) lead.push(null);
      zones.forEach(function (z) { if (inZone(list, z).length) lead.push(z); });
    } else {
      /* Otherwise the rail opens on what needs a broadcast. A district is up
         top only if something severe is standing in it; the rest sit behind
         one line. Ten cards in ten colours is a palette, not a priority. */
      lead.push(null);
      zones.forEach(function (z) {
        (inZone(list, z).some(function (a) { return LOUD[a.tone]; }) ? lead : rest).push(z);
      });
    }

    var i = 0;
    var html = lead.map(function (z) { return cardFor(z, list, i++); }).join('');

    if (rest.length) {
      html += C.moreRow({
        open: state.restOpen,
        label: rest.length + (rest.length === 1 ? ' district' : ' districts') +
               ', nothing severe',
        body: rest.map(function (z) { return cardFor(z, list, i++); }).join('')
      });
    }

    if (!lead.length && !rest.length) {
      html = '<p class="railNone">Nothing matches.</p>';
    }

    $('#railList').innerHTML = html;
  }

  function cardFor(z, list, i) {
    var mine = z === null
      ? list.filter(function (a) { return a.scope === 'region'; })
      : inZone(list, z);
    var sorted = sortAlerts(mine);
    var lead = sorted[0] || null;
    var cats = [];
    sorted.forEach(function (a) { if (cats.indexOf(a.cat) === -1) cats.push(a.cat); });
    var scene = sceneOf(mine);

    return C.placeCard({
      zone: z === null ? 'region' : z,
      name: z === null ? 'Across Karamoja' : zoneName(z),
      when: K.asOf,
      figure: mine.length,
      scene: scene,
      tone: lead ? lead.tone : 'unstated',
      warn: lead ? shortOf(lead) : '',
      loud: !!(lead && LOUD[lead.tone]),
      more: mine.length > 1 ? mine.length - 1 : 0,
      quiet: state.q || state.cats.length || state.only.length ? 'Nothing matching' : 'No reading recorded',
      cats: cats,
      video: SCENE_VIDEO[scene] || null,
      on: state.zone === z,
      delay: i * 45
    });
  }

  /* ---- Filters ------------------------------------------------------------
     One chip per category present in the record, so the row never offers a
     filter that would empty the screen. */

  function catsPresent() {
    var out = [];
    ALERTS.forEach(function (a) { if (out.indexOf(a.cat) === -1) out.push(a.cat); });
    return out;
  }

  /* Three groups, labelled, because they are three different questions and
     an unlabelled wall of chips makes them look like one (2026-12-14).
     Sort picks ONE, show and category toggle MANY, and a reader can only
     tell which is which if the groups are named. */
  function filterGroup(k, chips) {
    return '<div class="xrFilterGroup">' +
      '<h4 class="xrFilterK">' + C.esc(k) + '</h4>' +
      '<div class="xrFilterChips">' + chips + '</div>' +
    '</div>';
  }

  function paintFilters() {
    var sorts = [{ id: 'new', label: 'Newest' }, { id: 'sev', label: 'Most severe' }];
    var sortHtml = sorts.map(function (o) {
      return C.chip({
        label: o.label, tone: 'outline',
        selected: state.sort === o.id, onClick: true, data: { sort: o.id }
      });
    }).join('');

    var nNew = ALERTS.filter(isNew).length;
    var nUnread = ALERTS.filter(function (a) { return !state.read[a.key]; }).length;
    var showHtml = [{ id: 'new', label: 'New', count: nNew },
                    { id: 'unread', label: 'Unread', count: nUnread }].map(function (o) {
      return C.chip({
        label: o.label, count: o.count, tone: 'outline',
        selected: state.only.indexOf(o.id) > -1, onClick: true, data: { only: o.id }
      });
    }).join('');

    var catHtml = C.chip({
      label: 'All', count: ALERTS.length, tone: 'outline',
      selected: state.cats.length === 0, onClick: true, data: { cat: '*' }
    }) + ALL_CATS.map(function (c) {
      var n = ALERTS.filter(function (a) { return a.cat === c; }).length;
      return C.chip({
        label: (K.cats[c] || { label: c }).label,
        count: n,
        tone: 'outline',
        selected: state.cats.indexOf(c) > -1,
        onClick: true,
        data: { cat: c }
      });
    }).join('');

    $('#railFilters').innerHTML =
      filterGroup('Sort', sortHtml) +
      filterGroup('Show', showHtml) +
      filterGroup('Category', catHtml);

    /* The chips live behind a Filters button, the way Citizen puts them: a
       nine-chip wall above the list pushed the readings themselves below
       the fold, which is the thing people came for. */
    var panel = $('#railFilters');
    panel.hidden = !state.filtersOpen;
    panel.setAttribute('data-open', String(!!state.filtersOpen));

    var btn = $('#railFilterBtn');
    if (btn) {
      btn.innerHTML = C.button({
        label: 'Filters',
        count: (state.cats.length + state.only.length) || null,
        icon: 'filter', size: 'md', variant: 'secondary',
        pressed: !!state.filtersOpen,
        data: { act: 'filters' }
      });
    }
  }

  /* ---- Stage --------------------------------------------------------------- */

  /* The centre is where you READ. The rail picks what it shows: the region
     by default, one district when a card is pressed, and back to the region
     when the same card is pressed again. Apple's public alerts page is this
     shape, which is the shape Pradeep asked for: one centred column of simple
     cards that open in place. The map's popover is a separate thing and does
     not touch this. */
  /* ---- Which previews are actually cut ------------------------------------
     A "more" that opens nothing is worse than no "more": seven of the nine
     readings fit inside the two-line clamp and still carried the word, so
     it promised text that was not there. The element's "..." is its own,
     not the sentence's.

     Whether a body overflows depends on the rail's width, the font and the
     text, so it cannot be decided when the markup is written: it is
     measured after layout. scrollHeight > clientHeight is the clamp
     reporting that it cut something; the stylesheet hides the button
     unless this says true. The 1px slack absorbs sub-pixel line heights,
     which otherwise report every row as cut. */
  function markClipped() {
    var rows = document.querySelectorAll('.xrAlertSayRow');
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      if (row.getAttribute('data-expanded') === 'true') continue;
      var say = row.querySelector('.xrAlertSay');
      if (!say) continue;
      row.setAttribute('data-clipped',
        say.scrollHeight > say.clientHeight + 1 ? 'true' : 'false');
    }
  }

  /* Re-measure when the rail changes width: a body that fits on two lines
     in a wide window is cut in a narrow one, and a row that silently lost
     its "more" is a row whose text is cut with no way to read it. */
  window.addEventListener('resize', function () {
    clearTimeout(markClipped._t);
    markClipped._t = setTimeout(markClipped, 150);
  });

  function paintStage() {
    var z = state.zone;
    /* Every reading, in one list. Scoping the drawer to the selected place
       is what the place cards were for, and they are gone: with one WhatsApp
       group there is one audience, so there is one pile to work through. */
    /* The rail is the QUEUE: what still has to reach a presenter. A
       reading that has gone out leaves it and lives in the history drawer
       until the cycle brings it back. The MAP still carries every reading,
       because the map reports conditions in the region, not the state of
       the operator's work. */
    var sorted = oneRowPerReading(sortAlerts(shown()))
      .filter(function (a) { return needsBroadcast(a); });

    /* The flag belongs to the PLACE, which is unambiguous: every reading on
       this board is Uganda. It is deliberately not on the language toggle,
       where it would be wrong in both directions: English is Uganda's
       official language, so the same flag is equally true of EN and of
       Ngakarimojong and separates nothing, and Ngakarimojong is a people's
       language rather than a state's. */
    var place = $('#stagePlace');
    /* On the map the chip is a PLACE label, so it names the place. It used
       to read "Across Karamoja", which is scope language borrowed from the
       reading rows ("Across Karamoja . Food" means a reading with no single
       district). Sitting on a map showing the whole region, that read as a
       caption on what you could already see. "Karamoja, Uganda" names the
       sub-region, which the basemap never writes, and the country, which
       only the flag was carrying. */
    place.innerHTML = '<img class="mapChipFlag" src="img/flags/ug.svg" alt="" width="18" height="12">' +
      '<span>' + C.esc(z === null ? 'Karamoja, Uganda' : zoneName(z)) + '</span>';

    var stage = document.querySelector('.stage');
    if (stage) stage.setAttribute('data-wash', washOf(sorted));

    /* The tally counts what is on screen, never the whole record. A list
       showing seven rows under a figure of twenty looks like it is hiding
       thirteen. */
    var filtered = state.cats.length || state.only.length || state.q.trim();
    var tallyEl = $('#railTally') || $('#stageTally');
    /* "Standing" was the right word when the rail held every reading. It
       holds the QUEUE now, so the same number under the same word would
       claim conditions had stopped standing because someone broadcast
       them. It says what it counts: what is left to send. */
    if (tallyEl) tallyEl.textContent = sorted.length
      ? (filtered
          ? sorted.length + (sorted.length === 1 ? ' reading' : ' readings') +
            ' matching, ' + K.asOf
          : sorted.length + ' to broadcast, ' + K.asOf)
      : (filtered ? 'Nothing matching here' : 'Everything has gone out, ' + K.asOf);


    /* Two readings lead; everything else, still standing, folds away. Eight
       open cards is the pile the stations face in a season: around twenty
       alerts, most of them irrelevant to any one presenter. Presenters
       want the final message, not a file to work through. The summary card
       above already names every severe reading, so nothing is lost by
       closing the rest. */
    /* Citizen scrolls one flat list. The fold existed because the stage was
       a page you read; a drawer is a list you scan, so everything is open. */
    var LEAD = sorted.length;
    var lead = sorted.slice(0, LEAD);
    var earlier = sorted.slice(LEAD);

    $('#alertList').innerHTML = lead.map(function (a, i) {
      return C.alertRow(rowOf(a, i));
    }).join('');

    $('#alertMore').innerHTML = earlier.length
      ? C.moreRow({
          open: state.earlierOpen,
          act: 'earlier',
          where: 'stage',
          label: earlier.length + ' earlier ' +
                 (earlier.length === 1 ? 'reading' : 'readings') + ', still standing',
          body: '<ul class="alertList">' + earlier.map(function (a, i) {
            return C.alertRow(rowOf(a, i + LEAD));
          }).join('') + '</ul>'
        })
      : '';

    var empty = $('#paneEmpty');
    empty.hidden = sorted.length > 0;
    empty.textContent = filtered
      ? 'Nothing here matches the filters.'
      : 'The ' + K.asOf + ' round recorded nothing for ' +
        (z === null ? 'the region' : zoneName(z)) + '.';

    markClipped();
  }

  /* ---- The summary card ---------------------------------------------------
     Only drawn when something on this place is actually severe. A standing
     "Severe conditions" banner over a district with nothing wrong is the
     same failure as the rain that fell over the whole map: a mark that says
     "look" where there is nothing to look at. */

  /* The "Severe conditions" card is GONE (2026-12-12, Pradeep: "it's kind
     of blocking the useful alerts"). It restated the top of the list above
     the list, so the first thing you scrolled past was a paragraph you were
     about to read again as rows.

     It comes back when there is an AI to write it: a real daily brief at
     06:00, or on demand, rather than a concatenation of the loud lines. */

  /* ---- Map ----------------------------------------------------------------
     A real basemap, not a diagram. Gordon's whole point about the region is
     physical - a hill stops a community radio's sound, the border districts
     pick up Kenyan signals instead of Ugandan ones - and none of that is
     legible on a flat polygon.

     geo.js stores the boundaries already projected to a 1000 x 1927 picture
     plane. Leaflet needs degrees, so we invert that projection. It is a plain
     equirectangular with a cos(lat) correction, which makes the inverse exact
     rather than approximate: the stored aspect ratio 1.9265 matches
     dlat / (dlon * cos(lat_mid)) to four decimals, so the two agree.

     The districts carry NO severity colour. A three-colour wash over a third
     of the screen each is the loudest thing a map can say, and nothing on
     screen said what it meant. Severity lives on the rail card and on the
     pin; the map says only which district is selected.                     */

  var BB = GEO.bbox;                       // [lonW, latS, lonE, latN]
  var DLON = BB[2] - BB[0];
  var DLAT = BB[3] - BB[1];

  function toLatLng(x, y) {
    return [BB[3] - (y / GEO.h) * DLAT, BB[0] + (x / GEO.w) * DLON];
  }

  /* The stored paths are M/L/Z only, so the parse stays this small. */
  function pathToLatLngs(d) {
    var out = [];
    var re = /([ML])\s*(-?[\d.]+)[, ](-?[\d.]+)/g, m;
    while ((m = re.exec(d))) out.push(toLatLng(parseFloat(m[2]), parseFloat(m[3])));
    return out;
  }

  function cssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  var map = null;
  var shapes = {};
  var markers = {};
  var tiles = [];

  /* Esri ships the same canvas in both themes. Leaving the light tiles under
     a dark shell was the state on 2026-12-08: a white map in a black frame,
     which is worse than either theme on its own. */
  /* The map is dark in BOTH themes. Glass is a material that blurs what is
     behind it, so a translucent pin over a near-white basemap is a white
     rectangle on white and has to be rescued by a shadow, which is the thing
     Pradeep asked to remove. A dark map gives the pins something to be made
     of. It is also how every map that carries floating cards is drawn
     (Citizen, Uber, Strava): the map is a photograph, not a document. */
  /* Both rows were the dark canvas, which is why the theme switch did
     nothing you could see: the board stayed dark and only the page behind
     it changed. The light row is Esri's Light Gray canvas now, so light
     means a light map under light glass. */
  var TILE_SET = {
    light: ['Canvas/World_Light_Gray_Base', 'Canvas/World_Light_Gray_Reference'],
    dark:  ['Canvas/World_Dark_Gray_Base',  'Canvas/World_Dark_Gray_Reference']
  };

  /* Karamoja keeps East Africa Time the year round, so the hour there is a
     fixed offset and needs no timezone table. Asked for by name with a
     fallback, because an environment with no full ICU data answers every
     timeZone with its own clock and would light the board for the wrong
     half of the world. */
  function karamojaHour() {
    try {
      return parseInt(new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Africa/Kampala', hour: '2-digit', hour12: false
      }).format(new Date()), 10);
    } catch (e) {
      return (new Date().getUTCHours() + 3) % 24;   /* EAT is UTC+3 */
    }
  }

  function auraOf(h) {
    if (h >= 5  && h < 9)  return 'dawn';
    if (h >= 9  && h < 16) return 'day';
    if (h >= 16 && h < 19) return 'dusk';
    return 'night';
  }

  function paintAura() {
    var rail = $('.rail');
    if (rail) rail.setAttribute('data-aura', auraOf(karamojaHour()));
  }

  /* ---- The basemap, as a VECTOR style ---------------------------------
     It was two Esri raster layers under one CSS filter. A raster basemap is
     a picture: the filter could not tell a lake from a field, so land and
     water came out the same shade, and the only borders on the screen were
     the nine district outlines we drew ourselves. A vector style ships land,
     water, boundaries and labels as separate layers, so each one takes a
     colour from tokens.css and the boundaries arrive across the WHOLE map,
     from the basemap, not from our polygons.

     OpenFreeMap's positron, which needs no key. (CARTO's own now answers
     every tile with "API KEY REQUIRED"; Esri's vector basemaps need an
     ArcGIS key too.) We recolour it rather than hand-writing 55 layers.   */

  var STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';
  var glLayer = null;

  /* The style is BUILT, not patched.

     Recolouring after load meant reaching into a live style and hoping the
     timing held, and it did not: the labels came back as soon as you zoomed
     out, and before that the first paint never ran at all. Both were the
     same mistake. Fetch the style once, make the board's own copy of it in
     memory, and hand maplibre a finished thing. Nothing to race. */

  var styleRaw = null;      /* positron as published, fetched once */

  /* Positron is a street map; this board is not. Roads, buildings, rails
     and every label it carries are noise behind a reading, so they are cut
     from the style rather than hidden in it. The board draws a pill on each
     of the nine districts itself, and the basemap was writing Kotido,
     Kaabong, Moroto and Abim a second time underneath. Outside Karamoja the
     ground is left unnamed on purpose: this board is about nine districts,
     and the land around them is context, which is shape, not a gazetteer. */
  var DROP = /^(building|aeroway|railway|road_area_pier|road_pier|highway|airport|water_name|waterway_line_label)/;

  /* ---- The Karamoja outline ---------------------------------------------

     One line around all nine districts, so the sub-region reads as a thing
     rather than as nine shapes that happen to touch. Without it the board
     drew district edges at the same weight as every other border on the
     map, and nothing on screen said where Karamoja stopped and the rest of
     Uganda, or Kenya, began.

     It is DISSOLVED from the nine rings rather than drawn by hand or
     shipped as a tenth polygon, because a hand-drawn outline is a second
     source of truth that drifts the first time a district boundary is
     corrected. The nine rings share their vertices exactly along shared
     borders (measured 2026-12-14: 451 edges, 141 of them appearing in two
     districts and none in more), so an edge that appears ONCE is on the
     outside and an edge that appears twice is internal. Keep the first,
     drop the second, chain what is left.

     Chaining is done edge-wise, not vertex-wise. Eleven vertices are
     tripoints where three districts meet, and the outline passes through
     each of those twice, giving it four edges at that node; a walk that
     consumes VERTICES stops dead there and leaves the boundary in
     seventeen pieces. Consuming edges instead closes it properly, and
     yields one ring of 216 points plus seven slivers of under a ten
     thousandth of its area, which are gaps in the source geometry rather
     than real holes. The largest ring is the outline; the slivers go. */
  var outlineCache = null;

  function karamojaOutline() {
    if (outlineCache) return outlineCache;
    var Z = window.ZONES_LL && window.ZONES_LL.zones;
    if (!Z) return (outlineCache = []);

    var key = function (p) { return p[0].toFixed(9) + ',' + p[1].toFixed(9); };
    var seen = {}, pt = {};
    Z.forEach(function (z) {
      var r = z.ring, i, a, b, e;
      for (i = 0; i < r.length - 1; i++) {
        a = key(r[i]); b = key(r[i + 1]);
        pt[a] = r[i]; pt[b] = r[i + 1];
        e = a < b ? a + '|' + b : b + '|' + a;
        seen[e] = (seen[e] || 0) + 1;
      }
    });

    var adj = {};
    Object.keys(seen).forEach(function (e) {
      if (seen[e] !== 1) return;                 /* internal: two districts */
      var ab = e.split('|');
      (adj[ab[0]] = adj[ab[0]] || []).push(ab[1]);
      (adj[ab[1]] = adj[ab[1]] || []).push(ab[0]);
    });

    var used = {}, rings = [];
    function edge(a, b) { return a < b ? a + '|' + b : b + '|' + a; }
    Object.keys(adj).forEach(function (start) {
      for (;;) {
        var open = adj[start].filter(function (b) { return !used[edge(start, b)]; });
        if (!open.length) break;
        var cur = start, ring = [pt[start]];
        for (;;) {
          var nx = adj[cur].filter(function (b) { return !used[edge(cur, b)]; });
          if (!nx.length) break;
          used[edge(cur, nx[0])] = 1;
          ring.push(pt[nx[0]]);
          cur = nx[0];
          if (cur === start) break;
        }
        if (ring.length > 3) rings.push(ring);
      }
    });

    /* Shoelace, on lat/lon directly: the rings are only ever compared with
       each other, so the projection does not matter and the units cancel. */
    function area(r) {
      var a = 0, i;
      for (i = 0; i < r.length - 1; i++) {
        a += r[i][1] * r[i + 1][0] - r[i + 1][1] * r[i][0];
      }
      return Math.abs(a / 2);
    }
    rings.sort(function (x, y) { return area(y) - area(x); });
    return (outlineCache = rings.length ? rings[0] : []);
  }

  /* The label layers positron publishes that this board keeps. Named one by
     one rather than by prefix, so a future positron release that adds
     label_hamlet or label_suburb does not quietly put it on the map:
     the list is the decision, and an unlisted layer is cut. */
  var KEEP_LABEL = /^(label_country_[123]|label_state|label_city|label_city_capital|label_town)$/;

  /* The nine names the board draws ITSELF, as pins, and therefore must not
     also receive from the basemap (2026-12-14). Each is both a district and
     its main town in OpenStreetMap, so the name can arrive on label_state
     and again on label_town; filtering by NAME rather than by layer catches
     both without having to know which class a given place carries.

     Said twice, the name is worse than said once: the basemap's copy sits
     at the town's real coordinates while ours sits at the district
     centroid, so the two land a few pixels apart and read as two places
     with one name. */
  var OURS = ['Kotido', 'Kaabong', 'Moroto', 'Napak', 'Amudat',
              'Nabilatuk', 'Nakapiripirit', 'Abim', 'Karenga'];

  /* A country is the frame; a town is a landmark. They get different ink
     and different weight, and neither competes with a pin. */
  function labelLayer(l) {
    var big = /country/.test(l.id);
    l.minzoom = 0;
    l.filter = ['all', l.filter || ['all'],
      ['match', ['coalesce', ['get', 'name:latin'], ['get', 'name'], ''],
        OURS, false, true]];
    l.layout = Object.assign({}, l.layout, {
      'text-size': big ? 13 : 11,
      'text-padding': 6,
      /* A basemap name never displaces a pin, so it yields rather than
         fights: maplibre drops a label it cannot place, which is the
         behaviour we want when a town sits under a reading. */
      'text-allow-overlap': false,
      'text-ignore-placement': false
    });
    l.paint = {
      'text-color': cssVar(big ? '--map-ink' : '--map-ink-dim'),
      'text-halo-color': cssVar('--map-ink-halo'),
      'text-halo-width': 1.1,
      'text-halo-blur': 0.4
    };
    return l;
  }

  function buildStyle() {
    var land  = cssVar('--map-land');
    var water = cssVar('--map-water');
    var edge  = cssVar('--map-edge');

    var st = JSON.parse(JSON.stringify(styleRaw));

    /* The SPRITE still goes; the GLYPHS now stay (2026-12-14).

       On 2026-12-11 both were deleted together, because every symbol layer
       was cut and a style left waiting on a font it never used never
       reported itself loaded: isStyleLoaded() stayed false forever and
       every runtime call that checks it, setLayout and setPaint included,
       threw "Style is not done loading".

       The names are back (Pradeep), so the fonts have to be. That old
       failure was a style asking for a resource NO layer needed; here the
       place labels genuinely need the three Noto stacks positron asks for,
       and all three answer 200 from tiles.openfreemap.org. The sprite is a
       different matter and is still dropped: it carries road shields and
       airport marks, and every layer that would have drawn one is cut
       below, so keeping it would reintroduce exactly the old bug. */
    delete st.sprite;

    st.layers = st.layers.filter(function (l) {
      /* Labels we keep, and the reason we keep each one (2026-12-14).

         Until today every symbol layer was cut, on the reasoning that a
         name we did not place is a name we cannot vouch for. That holds for
         a road or a stream. It does not hold for the frame: with nothing
         named at all, the nine districts floated on blank ground and a
         reader could not tell which country they were looking at, or that
         Kenya is the land to the east. A board about nine districts still
         has to say where the nine districts ARE.

         So country, region and town or city names stay, and nothing else.
         Villages go: at this zoom they are noise, and they are the class
         most likely to land on top of a pin. */
      if (l.type === 'symbol') return KEEP_LABEL.test(l.id);
      return !DROP.test(l.id);
    }).map(function (l) {
      if (l.type === 'symbol') return labelLayer(l);
      if (l.type === 'background') {
        l.paint = { 'background-color': land };
        return l;
      }
      if (l.id === 'water') { l.paint = { 'fill-color': water }; return l; }
      if (l.id === 'waterway') { l.paint = { 'line-color': water, 'line-width': 0.6 }; return l; }

      /* The borders, from the basemap, over the whole map, instead of nine
         hand-drawn outlines. 0.3px for a district line, a shade more for a
         country, which is a different kind of edge. */
      /* ONE sub-national level, not four (2026-12-11, Pradeep: "why's the
         borders colliding and creating duplicate here").

         positron's boundary_3 draws admin levels 3 THROUGH 6. In Uganda
         that is the district (4) alongside other sub-national levels, separate OSM
         relations tracing nearly the same edge from different ways, so the
         map drew the same border twice, a few pixels apart, wandering in
         and out of each other. Districts are what this board is about, so
         it keeps level 4 and drops the rest. */
      if (l.id === 'boundary_3') {
        l.filter = ['all',
          ['==', ['typeof', ['get', 'admin_level']], 'number'],
          ['==', ['get', 'admin_level'], 4],
          ['!=', ['get', 'maritime'], 1],
          ['!=', ['get', 'disputed'], 1],
          ['!', ['has', 'claimed_by']]
        ];
      }

      if (/^boundary/.test(l.id)) {
        /* positron gates district lines (boundary_3, admin levels 3 to 6)
           at minzoom 8, and this board sits at 7.5, so at its own view the
           basemap drew no district edges at all: every outline on screen
           was one of our nine polygons. Dropping the gate is what actually
           delivers borders across the whole map rather than only around
           the districts we happen to hold data for. */
        l.minzoom = 0;
        l.paint = {
          'line-color': edge,
          'line-width': l.id === 'boundary_3' ? 0.3 : 0.6,
          'line-opacity': 1
        };
        return l;
      }

      /* Parks, woods and built-up areas are shades of the same ground. The
         board does not report on them, and three greens behind a drought
         reading say something the data does not. */
      if (l.type === 'fill') { l.paint = { 'fill-color': land }; return l; }
      return l;
    });

    /* WATER GOES ABOVE THE BORDERS (2026-12-11, Pradeep).

       A district boundary really does run through Lake Kyoga: admin lines
       cross water, and OpenStreetMap draws them there. But the geometry out
       on the lake is a coarse, near-straight polyline with none of the
       detail the shoreline has, so against open water it read as a stray
       rough line rather than a border. Painting the water last hides each
       boundary where it leaves land, which is what most basemaps do and why
       their coastlines look clean. The borders over land are untouched. */
    var wet = st.layers.filter(function (l) {
      return l.id === 'water' || l.id === 'waterway';
    });
    if (wet.length) {
      st.layers = st.layers.filter(function (l) { return wet.indexOf(l) < 0; });
      var last = -1;
      st.layers.forEach(function (l, i) {
        if (/^boundary/.test(l.id)) last = i;
      });
      /* After the last boundary, or back at the front if the style somehow
         carries none, so water never ends up under the ground fill. */
      var at = last < 0 ? 1 : last + 1;
      st.layers = st.layers.slice(0, at).concat(wet, st.layers.slice(at));
    }

    return st;
  }

  /* The GL map is built inside the layer's onAdd and the bridge gives no
     event for it: Leaflet's own 'add' fires while getMaplibreMap() is still
     undefined, and Leaflet defers onAdd until the map has a view, which it
     does not have when paintTiles first runs. */
  function whenGL(layer, fn) {
    var tries = 0;
    (function look() {
      var gl = layer && layer.getMaplibreMap && layer.getMaplibreMap();
      if (gl) { fn(gl); return; }
      if (++tries > 200) return;            /* ~10s, then give up quietly */
      setTimeout(look, 50);
    })();
  }

  function paintTiles() {
    if (!map) return;

    if (!styleRaw) {
      fetch(STYLE_URL)
        .then(function (r) { return r.json(); })
        .then(function (raw) { styleRaw = raw; paintTiles(); })
        .catch(function () { /* No basemap. The shapes and pins still draw. */ });
      return;
    }

    /* Built once, restyled on a theme change. Tearing the layer down and
       raising a second WebGL map every time the theme flipped threw away a
       loaded style to fetch the same one again. */
    if (glLayer) {
      whenGL(glLayer, function (gl) { gl.setStyle(buildStyle()); });
      return;
    }

    tiles.forEach(function (t) { map.removeLayer(t); });
    tiles = [];

    glLayer = L.maplibreGL({
      style: buildStyle(),
      attribution: 'OpenFreeMap, OpenStreetMap contributors',
      /* The reading pins and district shapes are Leaflet overlays sitting on
         top, and they do not tilt, so neither does the ground under them. */
      interactive: false
    }).addTo(map);
  }

  function shapeStyle(z) {
    var on = state.zone === z;
    return {
      color: cssVar(on ? '--map-focus' : '--map-edge'),
      /* NO stroke at rest (2026-12-11, Pradeep). The basemap draws every
         district boundary itself now, so our nine polygons were tracing a
         second line over the first: the same edge twice, which is what made
         the region read as a mesh laid on the map. The shape stays for its
         CLICKS, which a zero-width stroke and a transparent fill still take,
         and steps up to 2 when it is selected, where the line is carrying a
         state rather than a shape. */
      weight: on ? 2 : 0,
      fillColor: cssVar('--map-pick'),
      fillOpacity: on ? 1 : 0,
      opacity: 1
    };
  }

  var HOME_ZOOM = 8;

  /* ---- The zoom control --------------------------------------------------
     A slider you drag from bottom to top, with a step at each end.

     The slider holds 0..1000 rather than the zoom number itself, because the
     map's own range is fractional (zoomSnap is 0) and a step of 1 over the
     whole span gives a drag that feels continuous. Position maps linearly
     onto minZoom..maxZoom, so the middle of the track is the middle of the
     range, which is what a reader assumes a slider means. */

  /* ---- Wheel and trackpad zoom -------------------------------------------
     2026-12-11, Pradeep: "the zoom in and out is too hard", then "same when
     try to scroll with my 2 fingers on scrollpad".

     Leaflet's ScrollWheelZoom collects wheel events, waits out a debounce
     and then steps the zoom once per batch. On a mouse wheel, where one
     notch is one event, that reads fine. On a trackpad, where a two-finger
     scroll is a stream of small deltas, it turns a smooth gesture into a
     few jumps, and no value of wheelPxPerZoomLevel changes that: it is the
     batching, not the ratio.

     So the board handles the wheel itself: every event moves the zoom by its
     own delta, with no debounce and no animation, about the pointer rather
     than the map's centre. That is what makes it track the fingers.

     macOS sends a pinch as a wheel event with ctrlKey set, and its deltas
     run several times larger than a scroll's, so it gets its own rate. */

  var WHEEL_RATE = 0.012;   /* zoom levels per pixel of scroll */
  var PINCH_RATE = 0.03;    /* ... and per pixel of a trackpad pinch */

  function wheelZoom() {
    var host = $('#mapLeaf');
    if (!host || !map) return;

    host.addEventListener('wheel', function (e) {
      /* The zoom control floats over the map and stops its own wheel
         events, so anything arriving here is on the ground itself. */
      e.preventDefault();

      var d = e.deltaY;
      if (e.deltaMode === 1) d *= 16;        /* reported in lines */
      else if (e.deltaMode === 2) d *= 400;  /* ... or in pages */

      var next = map.getZoom() - d * (e.ctrlKey ? PINCH_RATE : WHEEL_RATE);
      var lo = map.getMinZoom();
      var hi = map.getMaxZoom();
      if (!isFinite(hi)) hi = 14;
      if (isFinite(lo)) next = Math.max(lo, next);
      next = Math.min(hi, next);

      /* About the pointer, so the thing under the fingers stays under them,
         and unanimated, because the gesture is already continuous. */
      map.setZoomAround(map.mouseEventToContainerPoint(e), next, { animate: false });
    }, { passive: false });
  }

  var ZOOM_STEPS = 1000;

  function zoomBounds() {
    var lo = map.getMinZoom();
    var hi = map.getMaxZoom();
    /* Leaflet leaves maxZoom at Infinity when no layer declares one, and a
       slider cannot span to Infinity. 14 is the vector source's own last
       level, past which it only overzooms. */
    if (!isFinite(hi)) hi = 14;
    if (!isFinite(lo)) lo = 0;
    return [lo, hi];
  }

  function paintZoom() {
    var host = $('#mapZoom');
    if (!host || !map) return;

    host.innerHTML =
      C.button({ icon: 'plus', size: 'sm', variant: 'ghost',
                 ariaLabel: 'Zoom in', className: 'mapZoomStep',
                 data: { act: 'zoomin' } }) +
      C.slider({ id: 'mapZoomSlider', vertical: true, cls: 'mapZoomSlider',
                 min: 0, max: ZOOM_STEPS, step: 1, value: 0,
                 label: 'Zoom level' }) +
      C.button({ icon: 'minus', size: 'sm', variant: 'ghost',
                 ariaLabel: 'Zoom out', className: 'mapZoomStep',
                 data: { act: 'zoomout' } });

    var sl = $('#mapZoomSlider');

    /* The map and the slider each drive the other, so a guard stops the
       round trip: without it, setting the slider from a moveend fires input,
       which calls setZoom, which fires moveend. */
    var echo = false;

    function fromMap() {
      if (echo) return;
      var b = zoomBounds();
      var t = (map.getZoom() - b[0]) / (b[1] - b[0]);
      echo = true;
      sl.value = String(Math.round(Math.max(0, Math.min(1, t)) * ZOOM_STEPS));
      echo = false;
    }

    sl.addEventListener('input', function () {
      if (echo) return;
      var b = zoomBounds();
      var z = b[0] + (Number(sl.value) / ZOOM_STEPS) * (b[1] - b[0]);
      echo = true;
      /* setZoom, not flyTo: the drag is already continuous, so an animation
         on every input event would lag a frame behind the thumb. */
      map.setZoom(z, { animate: false });
      echo = false;
    });

    /* Leaflet would otherwise read a drag on the slider as a drag on the
       map underneath it, and pan while you zoom. */
    L.DomEvent.disableClickPropagation(host);
    L.DomEvent.disableScrollPropagation(host);

    map.on('zoom zoomend', fromMap);
    fromMap();
  }

  function paintMap() {
    if (map) return;
    map = L.map('mapLeaf', {
      zoomControl: false, attributionControl: true,

      /* Eased, not stepped (2026-12-11, Pradeep: "the zoom in and out is too
         hard", "ease the map movement").

         zoomSnap 0 lets the map rest at any fraction, so a wheel gesture or
         a slider drag lands where it was let go instead of jumping to the
         nearest quarter. wheelPxPerZoomLevel 50 (from Leaflet's 60) is the
         one that answers "had to zoom in too many times": it is how many
         pixels of scroll buy a whole level, so a lower number covers more
         ground per gesture. The debounce keeps a trackpad's fling from
         arriving as forty separate zooms.

         inertia makes a pan carry and settle rather than stopping dead
         under the finger, and easeLinearity below 0.3 is what makes it
         decelerate instead of gliding to a flat halt. */
      zoomSnap: 0,
      zoomDelta: 1,
      /* Leaflet's own wheel zoom is OFF (see wheelZoom below). Tuning
         wheelPxPerZoomLevel did not fix the trackpad, because the problem
         was never the ratio: Leaflet batches wheel events on a debounce and
         steps the zoom per batch, so a continuous two-finger scroll arrives
         as a handful of jumps. */
      scrollWheelZoom: false,
      zoomAnimation: true,
      inertia: true,
      /* 800, from Leaflet's 3000 (2026-12-11, Pradeep: "the move
         sensitivity is still slow, increase it to match the scroll").

         A drag itself is 1:1 with the pointer and cannot be made faster
         without the map sliding out from under the finger. What CAN move is
         what happens after you let go: deceleration is how hard the map
         brakes, so a low number lets a flick carry a long way instead of
         stopping where the finger stopped. That is the part that was
         reading as slow next to the new wheel zoom. */
      inertiaDeceleration: 800,
      inertiaMaxSpeed: 2400,
      easeLinearity: 0.15
    });

    /* Esri's Light Gray Canvas. Chosen after the alternatives failed on their
       own terms, each recorded so the next person does not retry them:
       CARTO Voyager now answers every basemap tile with "API KEY REQUIRED";
       Esri World_Imagery draws a grid of hairlines at the zoom that fits
       Karamoja, which is the Landsat mosaic's own seams, not a Leaflet
       fractional-zoom artefact (measured: the tiles were already 256.5px).
       This one is seamless, keyless, and already carries the district and
       town names, so the board does not have to draw them. */
    paintTiles();
    paintAura();
    paintZoom();
    wheelZoom();

    map.fitBounds([[BB[1], BB[0]], [BB[3], BB[2]]], { padding: [10, 10] });
    HOME_ZOOM = map.getZoom();

    Object.keys(GEO.zones).forEach(function (z) {
      /* The shape is NOT pressable (2026-12-11, Pradeep).

         It used to open the district's readings, which left the map with no
         empty ground on it: every pixel belonged to some district, so a
         click meant to dismiss the open panel opened the next one instead,
         and there was nowhere to put the thought "I am done reading this".
         Citizen has the same map and the same panel, and only its pins take
         a click, for exactly this reason. So the pins are the only way in,
         and the ground is the way out.

         The polygons stay: they are what the selected-district fill is
         drawn on, and they cost nothing while they are strokeless and
         non-interactive. */
      shapes[z] = L.polygon(pathToLatLngs(GEO.zones[z].d),
        Object.assign({ interactive: false }, shapeStyle(z))).addTo(map);
    });

    paintOutline();
    renderPins();
    /* Re-lay the pins whenever the zoom crosses a tier or moves districts
       far enough to stop colliding. Leaflet keeps each marker at its own
       latlng, so without this the map keeps whatever arrangement it was
       built with and the clustering would only ever be right at one zoom. */
    map.on('zoomend', function () {
      paintRegionName();
      var sig = pinLayoutSig();
      if (sig === lastPinSig) return;
      lastPinSig = sig;
      renderPins();
    });
  }

  /* The outline, and the one word that says what it encloses -------------- */

  var outlineShape = null, regionName = null;

  function paintOutline() {
    var ring = karamojaOutline();
    if (!map || !ring.length) return;
    if (outlineShape) { map.removeLayer(outlineShape); outlineShape = null; }
    outlineShape = L.polygon(ring, {
      interactive: false,
      fill: false,
      color: cssVar('--map-karamoja'),
      weight: 1.6,
      opacity: 1,
      /* Round joins, because the dissolved ring carries every jog of nine
         district borders and a mitre on a 2-degree turn throws a spike. */
      lineJoin: 'round',
      lineCap: 'round',
      className: 'xrKaramojaEdge'
    }).addTo(map);
    paintRegionName();
  }

  /* The word Karamoja, only when the districts are too small to name
     themselves (2026-12-14). Above SPREAD_AT each district carries its own
     label and a region name over the top of them is a second answer to a
     question already answered. Below it the districts collapse into
     clusters, their names go, and without this the outline encloses nine
     anonymous shapes. Same threshold as the pins, so the map never shows
     both kinds of name at once or neither. */
  function paintRegionName() {
    if (!map) return;
    var wide = SPREAD_AT !== null && map.getZoom() < SPREAD_AT;
    if (!wide) {
      if (regionName) { map.removeLayer(regionName); regionName = null; }
      return;
    }
    if (regionName) return;
    var Zc = (window.ZONES_LL && window.ZONES_LL.centroids) || {};
    var ids = Object.keys(Zc);
    if (!ids.length) return;
    /* The mean of the nine district centroids, which is inside the shape
       for a region this convex, where a bounding-box centre need not be. */
    var lat = 0, lon = 0;
    ids.forEach(function (i) { lat += Zc[i][0]; lon += Zc[i][1]; });
    regionName = L.marker([lat / ids.length, lon / ids.length], {
      interactive: false,
      keyboard: false,
      icon: L.divIcon({
        className: 'xrRegionNameWrap',
        html: '<span class="xrRegionName">Karamoja</span>',
        iconSize: [0, 0]
      })
    }).addTo(map);
  }

  /* ---- Pins, and what happens to them as you zoom out --------------------

     Measured on 2026-12-13 at 1024x768, thirteen circles over nine
     districts: at home zoom no two pins overlap and the closest pair sits
     38px apart, and zooming IN never crowds, because the spread offsets are
     drawn in screen pixels while the districts keep separating. Zooming OUT
     is where it breaks, and it breaks completely: 15 overlapping pairs one
     step below home, 61 two steps below, and 67 of a possible 78 at the
     minimum, where the closest pair is 0px apart. A map whose pins are all
     one blob is not showing nine districts, it is showing a stain.

     So there are two tiers, and the threshold is the measurement, not a
     guess: at or above home zoom, every reading keeps its own circle, as
     before. Below it, a district collapses to one circle carrying its worst
     reading and a count, and districts whose circles would still collide
     merge into a cluster that zooms rather than opens.                     */

  /* Wide enough for two CLUSTER circles, not two pins. This was derived
     when a cluster was 44px against a pin's 36: 44 between centres plus
     10 of air, and 46 (sized for pins) let a pair collide at one zoom.

     A cluster is 36px now and carries no label, so the same arithmetic
     gives 46 and this could come down. It is left at 54 deliberately: the
     number was arrived at by looking at a real pair at a real zoom, and
     nobody has looked since. Over-merging shows fewer circles than it
     needs to; under-merging overlaps them, which is the failure this
     constant exists to prevent. Re-measure before lowering it. */
  var CLUSTER_PX = 54;
  var SPREAD_AT = null;    /* set from HOME_ZOOM once fitBounds has run */
  var lastPinSig = '';

  function pinLayoutSig() {
    if (!map) return '';
    return (map.getZoom() >= SPREAD_AT ? 'spread' : 'tight') + ':' +
           clustersNow().map(function (g) {
             return g.map(function (o) { return o.z; }).join('+');
           }).join('|');
  }

  /* Greedy nearest-first grouping in SCREEN space, which is the only space
     the question is asked in: two districts collide because their pins land
     on the same pixels, not because they are close on the ground. Nine
     items, so the quadratic pass is free. The seed is taken worst-first, so
     a cluster inherits the severity of the loudest thing in it rather than
     of whichever district happened to be first in the file. */
  function clustersNow() {
    if (!map) return [];
    var pts = Object.keys(GEO.zones).map(function (z) {
      var p = GEO.labels[z];
      var ll = toLatLng(p[0], p[1]);
      var here = sortAlerts(inZone(shown(), z));
      return { z: z, ll: ll, pt: map.latLngToContainerPoint(ll), here: here,
               sev: here[0] ? here[0].sev : 0 };
    });
    if (map.getZoom() >= SPREAD_AT) {
      return pts.map(function (o) { return [o]; });
    }
    /* A district with nothing standing never joins a cluster (2026-12-13).
       A cluster circle says "N districts are under here, zoom in", and
       counting a quiet district in that N promises a reading that is not
       there, which is the same lie the "no local reading" pin told. Quiet
       districts drop out and keep their own name label at every zoom. */
    var quiet = pts.filter(function (o) { return !o.here.length; });
    pts = pts.filter(function (o) { return o.here.length; });
    /* Merge repeatedly until nothing is close enough to merge, rather than
       in one pass. A cluster is DRAWN at its members' centroid, so forming
       one moves the circle away from the district that seeded it and can
       push it within touching distance of the next cluster along. A single
       pass cannot see that, which is exactly how one overlapping pair
       survived at mid zoom. This converges: every pass strictly reduces the
       group count, and there are nine of them. */
    var groups = pts.map(function (o) { return [o]; });
    var mid = function (g) {
      var x = 0, y = 0;
      g.forEach(function (o) { x += o.pt.x; y += o.pt.y; });
      return { x: x / g.length, y: y / g.length };
    };
    var merged = true;
    while (merged) {
      merged = false;
      outer:
      for (var i = 0; i < groups.length; i++) {
        for (var j = i + 1; j < groups.length; j++) {
          var a = mid(groups[i]), b = mid(groups[j]);
          if (Math.sqrt(Math.pow(a.x - b.x, 2) +
                        Math.pow(a.y - b.y, 2)) < CLUSTER_PX) {
            groups[i] = groups[i].concat(groups[j]);
            groups.splice(j, 1);
            merged = true;
            break outer;
          }
        }
      }
    }
    /* Worst first INSIDE each group, so renderPins can take members[0] as
       the cluster's tone without re-sorting. */
    groups.forEach(function (g) { g.sort(function (x, y) { return y.sev - x.sev; }); });
    return groups.concat(quiet.map(function (o) { return [o]; }));
  }

  function renderPins() {
    if (!map) return;
    if (SPREAD_AT === null) SPREAD_AT = HOME_ZOOM - 0.2;

    Object.keys(markers).forEach(function (z) { map.removeLayer(markers[z]); });
    markers = {};

    var spread = map.getZoom() >= SPREAD_AT;
    clustersNow().forEach(function (members, i) {
      if (members.length > 1) {
        var worst = members[0];          /* clustersNow seeds worst-first */
        var lat = 0, lon = 0;
        members.forEach(function (m) { lat += m.ll[0]; lon += m.ll[1]; });
        var html = C.mapCluster({
          places: members.length,
          tone: worst.here[0] ? worst.here[0].tone : 'unstated',
          zones: members.map(function (m) { return m.z; }),
          ariaLabel: members.length + ' districts, zoom in to separate them',
          delay: i * 55
        });
        markers['cluster:' + members.map(function (m) { return m.z; }).join('+')] =
          L.marker([lat / members.length, lon / members.length], {
            icon: L.divIcon({ className: 'xrPinHost', html: html, iconSize: null })
          }).addTo(map);
        return;
      }

      var o = members[0], z = o.z, here = o.here, lead = here[0] || null;
      /* One circle per standing reading, in the order the panel lists them,
         so the pins and the panel that opens from them agree. A district
         with nothing standing still gets its single "no reading" pin. */
      var html = C.mapPinGroup({
        zone: z, name: zoneName(z),
        cat: lead ? lead.cat : 'gap',
        tone: lead ? lead.tone : 'unstated',
        collapsed: !spread,
        readings: here.map(function (a) {
          return {
            key: a.key,
            cat: a.cat, catLabel: a.catLabel, tone: a.tone,
            /* The rail chips every unsent reading; the MAP sweeps only
               the severe ones. Nine districts all pulsing at once is a
               screensaver, not a signal. */
            live: needsBroadcast(a) && !!LOUD[a.tone]
          };
        }),
        on: state.zone === z,
        onKey: state.popZone === z ? state.popKey : null,
        delay: i * 55
      });
      markers[z] = L.marker(o.ll, {
        icon: L.divIcon({ className: 'xrPinHost', html: html, iconSize: null })
      }).addTo(map);
    });
  }

  function repaintMap() {
    /* The outline takes a token, so it has to be re-read on a theme flip
       like every other painted thing here: a Leaflet path keeps the colour
       string it was given, not the variable it came from. */
    if (outlineShape) outlineShape.setStyle({ color: cssVar('--map-karamoja') });
    Object.keys(shapes).forEach(function (z) { shapes[z].setStyle(shapeStyle(z)); });
    Object.keys(markers).forEach(function (z) {
      var el = markers[z].getElement();
      if (!el) return;
      /* Every circle in the group, not just the first: with one reading
         open only ITS circle is pressed, and a district opened from its
         shape (no reading named) presses them all. */
      Array.prototype.forEach.call(el.querySelectorAll('.xrPin'), function (btn) {
        var on = state.popZone === z &&
                 (!state.popKey || btn.getAttribute('data-key') === state.popKey);
        btn.setAttribute('aria-pressed', String(on));
      });
    });
  }

  /* ---- The message, and the two sheets -----------------------------------

     The Broadcast tab is gone. It was a third destination for a thing that
     is an ACT on one reading, not a place: eight share UIs on Mobbin
     (Substack, TikTok, Salesforce, Asana, Dropbox, Fiverr, Bonsai, Adobe
     Express) and not one of them gives sharing a tab. Every one is a small
     box reached from the thing being shared. Nextdoor, which is almost this
     product, puts the share arrow on the alert row itself.

     So: the row carries the two acts, pressing the row opens the reading's
     own page, and pushing opens a sheet over whichever of the two you were
     looking at. One reading, one decision, one place to make it.           */

  var WPM = 140;   /* a careful read-aloud pace, slower than conversation */

  function joinNames(list) {
    if (list.length === 1) return list[0];
    return list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1];
  }

  function alertByKey(k) {
    return ALERTS.filter(function (a) { return a.key === k; })[0] || null;
  }

  function districtOf(z) {
    return (K.districts || []).filter(function (d) { return d.id === z; })[0] || null;
  }

  /* Catherine's three slots, 2 Dec: what is happening, what it means, what to
     do. Built for ONE reading, because that is what the operator decided to
     send. The old builder took a district and swept up whatever led the pile,
     which meant the message and the row you pressed could disagree. */
  /* The language is part of the MESSAGE, not a label on the sheet. Until
     2026-12-11 picking Ngakarimojong changed the card's heading and added a
     "check it against Gordon's chart" note while messageText still built the
     English, so the sheet announced a Ngakarimojong draft and WhatsApp
     received English. An operator reading the heading had no way to catch
     it. A language with no text now says so and blocks the send.

     A reading carries its local text as `ngk: { label, body }` on the
     standing entry in data.js. That text is written or checked by a speaker:
     Sunbird rates Karamojong "Basic", its lowest tier, and against Gordon's
     workshop chart its output scored 1 clear hit and 11 misses on 15 terms
     (notes/api-vs-gordon-wordlist.md), which is not a quality to machine
     translate an evacuation instruction at. */
  function localText(st, lang) {
    if (lang === 'en') return null;
    var t = st && st[lang];
    return (t && t.label && t.body) ? t : null;
  }

  /* The machine's Ngakarimojong for a reading, glossary-corrected, or null.
     A SPEAKER'S text always wins: localText() is checked first everywhere
     this is used, so the day Gordon's text lands for a reading this file
     stops being read for it, with no code change.

     Null is also what a FAILED draft returns (2026-12-13). machine-ngk.js
     holds those in MACHINE_NGK_HELD instead, which nothing reads, so a
     translation that broke a gate cannot reach a presenter looking exactly
     like one that passed. The card falls back to English with the glossary
     rail, which is the honest state: we have no Ngakarimojong we trust for
     it yet. */
  /* One store per machine language, named here and nowhere else, so adding
     a language is a line in this map and a line in LANGS rather than a
     third copy of every branch below (2026-12-14, Swahili). */
  /* Ngakarimojong is OUT of this map (2026-12-27, Pradeep), so every
     Ngakarimojong card falls to AID below: English carrying the workshop
     words. Two reasons, and either alone is enough.

     The vocabulary. Against Gordon's own 15 workshop terms the machine
     scored 1 clear hit and 11 misses (notes/api-vs-gordon-wordlist.md).
     Gordon read the push sheet on 26 Dec and said the language in it is
     largely Ateso, not Ngakarimojong. Measured on character 4-grams it
     leans Ngakarimojong, not Ateso (corpus/README.md), so his words are
     about the vocabulary rather than the language: right language, wrong
     words. To a speaker that reads as foreign either way.

     The numbers went stale. The Sunbird key had been returning 401 on
     every daily run since at least 21 Dec and the script treats a failed
     translation as 'keep what you have', so the Kotido line sat at 10
     days in Ngakarimojong while the English counted on to 20. A presenter
     reading the local line on air broadcast a wrong number for a week.

     This is a line in a map, deliberately. A speaker's text on a standing
     reading has always won over the machine, so the day Gordon's lines
     land they show with no code change, and putting ngk back is this one
     line plus MACHINE_NGK in tools/fetch_live_alerts.py. Kiswahili is
     untouched: nobody has checked it either, but it was never measured
     wrong and it is not what Gordon reads. */
  var MACHINE = { sw: 'MACHINE_SW' };

  function machineText(st, lang) {
    var store = window[MACHINE[lang]];
    return (st && store && store[st.id]) || null;
  }

  /* "See more" is a claim about where the reading came from, so it follows
     the reading, not the app (2026-12-14, Pradeep). A reading that names a
     source page gets that page; everything else, our own generated alerts
     included, gets the board it is published on. Before this every message
     carried the SERVIR link, so an ENSO reading off the NOAA index sent a
     listener to a forecast that never mentioned it. */
  function seeMore(st) {
    var pages = K.sourcePages || {};
    return (st && st.srcPage && pages[st.srcPage]) || K.source;
  }

  function messageFor(a, lang) {
    /* Place and action both come from js/message.js now, which is the one
       copy of these two rules (2026-12-14). Resolving them off `a` meant
       resolving them off ONE ZONE, the alphabetically first district left
       standing after the row collapse, so a reading covering three
       districts named one of them and carried that one's advice, chosen by
       nothing but the alphabet. The reading knows which districts it
       covers; the row does not. */
    var act = XR_MESSAGE.action(a.standing, K.districts);
    var place = XR_MESSAGE.placeLine(a.standing, K.districts, K.region);
    var want = lang || 'en';
    var loc  = localText(a.standing, want);
    if (want !== 'en' && !loc) {
      return { missing: want, title: a.line,
               place: place,
               context: a.standing.body || '',
               action: act ? act[0] : '',
               issuedBy: (act && act[1]) ? act[1] : (a.standing.src || ''),
               url: seeMore(a.standing) };
    }
    return {
      title: loc ? loc.label : a.line,
      place: place,
      context: loc ? loc.body : (a.standing.body || ''),
      /* act[1] is the SOURCE, not part of the instruction. Concatenating it
         put "WFP" and "FEWS NET" into the line a listener hears, which fails
         copy gate 9, and rendered the word "null" wherever a source was
         absent. The source belongs in `issuedBy`, off the four lines. */
      action: act ? act[0] : '',
      issuedBy: (act && act[1]) ? act[1] : (a.standing.src || ''),
      url: seeMore(a.standing)
    };
  }

  /* The four citizen lines, then the link, and nothing else. Gate 5 wants
     "See more:" on its own line and no URL inside lines 1 to 4; gate 30
     keeps the source alive but OFF the message, in the detail drawer. */
  function messageText(m) {
    var out = [m.title, m.place, m.context];
    if (m.action) out.push(m.action);
    out.push('', 'See more: ' + m.url);
    return out.join('\n').trim();
  }

  function readTime(text) {
    var words = text.split(/\s+/).filter(Boolean).length;
    var secs = Math.round(words / WPM * 60);
    var m = Math.floor(secs / 60);
    return { words: words, say: m ? m + ' min ' + (secs % 60) + ' s' : secs + ' s' };
  }

  /* Only the terms this message actually uses. A glossary of everything is a
     reference book; a glossary of the words in front of you is a prompt. */
  function termsIn(text) {
    var hay = text.toLowerCase();
    return Object.keys(K.glossary || {}).filter(function (t) {
      return hay.indexOf(t.toLowerCase()) > -1;
    }).map(function (t) {
      var full = K.glossary[t];
      var cut = full.indexOf('ON AIR:');
      return {
        term: t,
        means: cut > -1 ? full.slice(0, cut).trim() : full,
        onAir: cut > -1 ? full.slice(cut + 7).trim() : ''
      };
    });
  }

  /* Flags on the language marks, Pradeep's call, asked for three times.
     The reservation is recorded rather than argued again: English is
     Uganda's official language, so neither flag separates the two by
     country, and Ngakarimojong is a people's language rather than a
     state's. What the pair does carry is "the one from outside" against
     "the one from here", which is the distinction a presenter is actually
     making, and the language name is spelled out beside the dots either
     way. */
  var LANGS = [
    { id: 'en',  code: 'EN', name: 'English',       flag: 'gb' },
    { id: 'ngk', code: 'Ng', name: 'Ngakarimojong', flag: 'ug' },
    /* Tanzania, not Uganda (2026-12-14, Pradeep). Swahili is official in
       Uganda too, but Ngakarimojong already has that flag, and two
       identical circles side by side lose the one thing a flag is for.
       Tanzania is where the language is from and the flag it is read by,
       so it tells this circle apart at a glance, which an "Sw" in text
       among two flags did not. The code is still the fallback in langDot
       for a language with no flag at all. */
    { id: 'sw',  code: 'Sw', name: 'Kiswahili', flag: 'tz' }
  ];

  /* ---- One group, so no picker ------------------------------------------
     (2026-12-13, Pradeep: "we only need one group, right? We only send it
     to one WhatsApp group".) The sheet offered three audiences - all
     presenters, Mainstream (3), Community radios (3) - and two of them
     were never real. Gordon ruled out presenter-side structure entirely:
     Xylem operates the board and the presenters sit in a SINGLE WhatsApp
     group, which is also why there is no presenter dashboard.

     A picker with one true option is worse than no picker. It asks a
     question that has one answer, it implies the other answers exist, and
     the first time somebody picks "Community radios" expecting a narrower
     send, the message goes to exactly the same people. So this is a stated
     FACT in the sheet now, not a control: the sender reads where it goes
     and cannot get it wrong. Bring the picker back the day there is a
     second group to pick. */
  var WA_GROUP = 'Karamoja presenters';

  /* "20 Nov, 2:14 PM". Date and time, in East Africa Time, because the
     people reading this board are in Moroto and a stamp in the viewer's own
     timezone would tell a presenter in Kampala one thing and a reviewer in
     Maryland another about the same reading. The year is dropped inside the
     current year and shown outside it, so the common case stays short. */
  /* ---- Has this gone out yet? --------------------------------------------

     The board's primary state is not how fresh a reading is, it is whether
     a presenter has heard it. Nothing is automated across that gap: an
     operator carries every alert to the WhatsApp groups by hand, so
     "not sent" is their work queue, and it is the one thing the rail
     should lead with.

     It is a DATE, never a boolean. The brief is frequent and dated, and a
     week with no change keeps the previous week's message. So a reading is
     not retired by one broadcast: the same drought goes out again next
     week while it still holds. A boolean would mark a standing emergency finished forever and
     empty the queue after week one, which is the opposite of that.

     So a reading needs broadcasting when it has never gone out, when it has
     changed since it last went out, or when the cycle has rolled over. */

  /* A week, matching the weekly schedule the community stations run on.
     It is the one number to change if they settle on another rhythm. */
  var BROADCAST_CYCLE_MS = 7 * 24 * 60 * 60 * 1000;

  /* It survives a refresh (2026-12-11, Pradeep: "I refreshed and the
     broadcast 16:45 is gone"). Whether a presenter has heard a reading is
     the one thing on this board the operator knows and the data does not,
     so losing it on reload throws away the only record of their work.
     localStorage, because the prototype has no server to write to. */
  function loadSent() {
    try { return JSON.parse(localStorage.getItem(SENT_KEY)) || {}; }
    catch (e) { return {}; }
  }

  function saveSent() {
    try { localStorage.setItem(SENT_KEY, JSON.stringify(state.sent)); }
    catch (e) { /* a private window; the board still works for this session */ }
  }

  function needsBroadcast(a) {
    var rec = a && state.sent[a.key];
    if (!rec || !rec.at) return true;
    var at = new Date(rec.at);
    if (isNaN(at)) return true;
    /* Re-issued since it last went out, so what the presenters heard is no
       longer what the board holds. */
    var arrived = a.standing && a.standing.arrived && new Date(a.standing.arrived);
    if (arrived && !isNaN(arrived) && arrived > at) return true;
    return (Date.now() - at) > BROADCAST_CYCLE_MS;
  }

  /* The reading's DATE, with no clock time. Nothing arrives on its own
     here: every reading was written by hand from a broadcast script, an
     agency report or a news story, and `arrived` is an authored field.
     Printing "20 Nov, 9:12 AM" made the rail read as an inbox receiving a
     live feed, which is a pipeline that does not exist. A date still
     orders the rail and still ages a reading; a minute claims a moment.
     Real send times are different and keep theirs: those come from
     `stampOf(now)` when the operator actually presses broadcast. */
  function arrivedStamp(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d)) return '';
    var opts = { timeZone: 'Africa/Kampala', day: 'numeric', month: 'short' };
    var here = new Date(K.asOfISO || iso);
    if (d.getUTCFullYear() !== here.getUTCFullYear()) opts.year = 'numeric';
    try {
      return new Intl.DateTimeFormat('en-GB', opts).format(d);
    } catch (e) {
      return iso.slice(0, 10);
    }
  }

  var TONE_WORD = {
    moderate: 'Moderate', warning: 'Warning', mild: 'Mild',
    normal: 'Normal', info: 'Noted', unstated: 'No reading'
  };

  /* A source arrives as a clause plus its qualifiers. The qualifier belongs
     on the reading, not on the byline. */
  function sourceShort(src) {
    return String(src || '').split(/[,.](?:\s|$)/)[0].trim();
  }

  /* How long this LASTS, which is what the tile's heading asks
     (2026-12-14, Gordon Mwesigwa: "I could not understand what you meant
     in this panel").

     It answered a different question. "Since December 2026" says when a
     condition STARTED, and a reader under a heading asking how long wants
     to know when it ENDS. On auto-enso the old line was not even true on
     its own terms: that reading begins in December and the board's clock
     is 20 November, so "Since" dated a thing that had not happened yet.

     Four states, because the record holds four: a span that has closed, a
     span still to run, a condition standing with no end filed, and a
     forecast whose start is still ahead. Each SAYS which it is instead of
     printing a date and leaving the reader to infer the kind. The anchor
     date is not thrown away, it moves to the note underneath, where it
     answers "measured from when" without displacing the answer. */
  function monthsAhead(to) {
    var a = NOW.split('-'), b = to.split('-');
    var k = (+b[0] - +a[0]) * 12 + (+b[1] - +a[1]);
    return k <= 0 ? 'This month'
         : k === 1 ? '1 month from now'
         : k + ' months from now';
  }

  function lastsFor(st) {
    var from = st.from || '', to = st.to || '';
    if (to && to < NOW) {
      return { v: 'Ended ' + monthName(to),
               n: 'Ran ' + monthName(from) + ' to ' + monthName(to) };
    }
    if (to) {
      return { v: 'Until ' + monthName(to), n: monthsAhead(to) };
    }
    if (from && from > NOW) {
      return { v: 'No end date on record',
               n: 'Expected to begin ' + monthName(from) };
    }
    return { v: 'No end date on record',
             n: from ? 'Standing since ' + monthName(from) : '' };
  }

  function sinceShort(st) {
    return st.to ? monthName(st.from) + ' to ' + monthName(st.to)
                 : 'Since ' + monthName(st.from);
  }

  /* The season spine with this reading's span marked on it. A month the
     record does not speak to stays in: that is a fact about the record,
     and dropping it would make the span look better attested. */
  function spanMonths(st) {
    var from = st.from || '', to = st.to || '';
    return ((K.timeline && K.timeline.months) || []).map(function (m) {
      return {
        label: m.label,
        scene: m.scene,
        now: m.id === NOW,
        inSpan: !!from && m.id >= from && (!to || m.id <= to)
      };
    });
  }

  /* ---- Live rainfall, from Open-Meteo --------------------------------

     Keyless and CORS-open, so the page can ask for it directly. Answers are
     kept per district for the session: opening four readings for Kotido
     should cost one request, not four.                                   */

  var RAIN = {};          /* zone id (or 'region') -> {state, days} */
  /* MEASURED, not estimated (2026-12-27). These were the extent of the
     printed map FRAME, but they were applied to the whole PNG, and the PNG
     is a published figure: a title above the frame, tick labels left and
     below, a colour bar under that. Leaflet stretched all of that furniture
     across the bounds, so the data inside the frame was squeezed inward and
     Karamoja's rain landed about 68km north and 33km east of Karamoja.
     Pradeep saw it as borders that did not line up with anything.

     The figure carries its own axis labels, so the georeference is readable
     off the image rather than guessed: the six longitude labels sit 208.3px
     apart and the seven latitude labels 208.25px, giving 41.66 px/deg east
     and 41.65 px/deg north. Square pixels, plate carree, which is why
     L.CRS.EPSG4326 is right. Both PNGs are now cropped to the frame's
     interior (x 76..1330, y 82..1499 of the original 1362x1627) and these
     are that interior's corners. The pane already draws its own heading,
     legend and source line, so nothing was lost with the furniture.

     Re-crop and re-measure together if the figure is ever replaced: a new
     render with a different margin makes these numbers wrong again, and
     wrong quietly, because a stretched raster still looks like a map. */
  var ART_BOUNDS = [[-11.9328, 21.8315], [22.0888, 51.9323]];

  function rainKeyOf(a) { return a.zone || 'region'; }

  /* state.open holds the reading's KEY, not the reading. */
  function openRainKey() {
    var a = state.open ? alertByKey(state.open) : null;
    return a ? rainKeyOf(a) : null;
  }

  function coordsFor(zone) {
    var C2 = window.ZONES_LL && window.ZONES_LL.centroids;
    if (zone && C2 && C2[zone]) return C2[zone];
    return [2.75, 34.25];          /* the sub-region, roughly its middle */
  }

  function loadRain(a) {
    var k = rainKeyOf(a);
    if (RAIN[k]) return RAIN[k];
    var ll = coordsFor(a.zone);
    RAIN[k] = { state: 'loading', days: [] };
    var url = 'https://api.open-meteo.com/v1/forecast' +
      '?latitude=' + ll[0].toFixed(3) + '&longitude=' + ll[1].toFixed(3) +
      '&daily=precipitation_sum&past_days=92&forecast_days=16' +
      '&timezone=Africa%2FKampala';

    fetch(url).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    }).then(function (j) {
      var t = (j.daily && j.daily.time) || [];
      var mm = (j.daily && j.daily.precipitation_sum) || [];
      /* The API's own last observed day, rather than the clock: the board
         runs on a fixed date and the two do not have to agree. */
      var cut = t.length - 16;
      RAIN[k] = {
        state: 'ready',
        days: t.map(function (d, i) {
          return { d: shortDay(d), mm: mm[i] || 0, future: i >= cut };
        })
      };
      /* Refresh the rain TILE, never the whole sheet (2026-12-12, Pradeep:
         "the modal is being opened twice. Once it opens and then it closes
         again, then opens again"). Open-Meteo answers about 300ms after the
         sheet opens; repainting everything threw away the panel's markup
         mid-entry, so the entry animation restarted and the mini map was
         torn down and rebuilt. It looked like a second open because, in
         every way that shows, it was one. */
      if (openRainKey() === k) refreshRain();
    }).catch(function (err) {
      /* Only the request failing is the request failing. Letting a repaint
         error land here is what made a working API report itself down. */
      if (RAIN[k] && RAIN[k].state === 'ready') { throw err; }
      RAIN[k] = { state: 'failed', days: [] };
      if (openRainKey() === k) refreshRain();
    });

    return RAIN[k];
  }

  /* Swap one tile in place. Everything else on the sheet, the mini map
     included, is left exactly as it stands. */
  function refreshRain() {
    var old = document.getElementById('xrRainTile');
    if (!old) return;
    var a = state.open ? alertByKey(state.open) : null;
    if (!a) return;
    var rain = loadRain(a);
    var body = rain.state === 'failed'
      ? '<p class="xrChartWait">Rainfall is not answering right now.</p>'
      : C.rainChart({
          days: rain.days,
          wait: 'Asking Open-Meteo for the daily totals...',
          alt: 'Daily rainfall, the last three months and the next sixteen days'
        });
    var k = rain.state === 'ready'
      ? 'Rain here: ' + Math.round(rainTotal(rain.days)) + ' mm in the last 3 months'
      : 'Rain here, day by day';
    old.innerHTML = '<h3 class="xrTileK">' + C.esc(k) + '</h3>' + body;
  }

  function shortDay(iso) {
    var m = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    var p = String(iso).split('-');
    return p[2].replace(/^0/, '') + ' ' + m[(+p[1] || 1) - 1];
  }

  function rainTotal(days) {
    var past = days.filter(function (d) { return !d.future; });
    return past.reduce(function (n, d) { return n + d.mm; }, 0);
  }

  /* ---- The live map ---------------------------------------------------

     The published raster, georeferenced, with the districts over it. Plate
     carree, because that is what the image is: in Leaflet's default
     Mercator the raster would stretch away from the equator and the
     outlines would drift off it.                                         */

  var artMap = null, artRaster = null;

  function mountArtMap(a) {
    var host = document.getElementById('xrLiveMap');
    if (!host || !window.L || !window.ZONES_LL) return;

    if (artMap) { artMap.remove(); artMap = null; }

    artMap = L.map(host, {
      crs: L.CRS.EPSG4326,
      attributionControl: false,
      zoomControl: true,
      minZoom: 3, maxZoom: 9,
      /* Plate carree's integer zoom steps double the scale each time, so
         fitBounds has to drop to the step BELOW the one that fits and the
         region lands at half the size asked for. Fractional zoom lets the
         fit be exact. */
      zoomSnap: 0, zoomDelta: 0.5, wheelPxPerZoomLevel: 120,
      maxBounds: ART_BOUNDS, maxBoundsViscosity: 0.9
    });

    artRaster = L.imageOverlay(
      'media/rain-ond-' + (state.artLayer || 'observed') + '.png',
      ART_BOUNDS, { opacity: 1, className: 'xrRaster' }
    ).addTo(artMap);

    var on = (a.standing.districts && a.standing.districts.length)
               ? a.standing.districts : null;

    /* Leaflet writes the stroke as an SVG attribute, which cannot read a
       CSS variable, so the token is resolved here instead of a literal
       being written into the file. */
    var pin = getComputedStyle(document.documentElement)
                .getPropertyValue('--art-pin').trim();

    var under = getComputedStyle(document.documentElement)
                   .getPropertyValue('--art-pin-under').trim();

    /* Two passes. The raster runs from dark red to white, so a single
       stroke colour disappears over part of its own map: the dark halo
       goes down first and the light line sits inside it. */
    if (under) {
      window.ZONES_LL.zones.forEach(function (z) {
        var lit = !on || on.indexOf(z.id) > -1;
        L.polygon(z.ring, {
          color: under, weight: lit ? 4.5 : 2, opacity: lit ? 0.75 : 0.3,
          fill: false, interactive: false
        }).addTo(artMap);
      });
    }

    window.ZONES_LL.zones.forEach(function (z) {
      var lit = !on || on.indexOf(z.id) > -1;
      L.polygon(z.ring, {
        className: 'xrZonePoly',
        color: pin,
        weight: lit ? 1.75 : 0.75,
        opacity: lit ? 1 : 0.55,
        fill: true,
        fillOpacity: lit ? 0.07 : 0,
        interactive: true
      }).bindTooltip(z.name, { direction: 'top', className: 'xrZoneTip' })
        .addTo(artMap);
    });

    /* invalidateSize FIRST. The sheet is mid-animation when this runs, so
       Leaflet measures a container that is not its final size yet and fits
       the bounds to the wrong frame, which is why Karamoja came out at
       70px in a 300px map. */
    setTimeout(function () {
      if (!artMap) return;
      artMap.invalidateSize();
      /* Karamoja's own extent with a little air. */
      artMap.fitBounds([[1.05, 32.9], [4.55, 35.7]], { padding: [8, 8] });
    }, 0);
  }

  function setArtLayer(which) {
    state.artLayer = which;
    if (artRaster) artRaster.setUrl('media/rain-ond-' + which + '.png');
    var box = document.querySelector('.xrLayerPick');
    if (box) {
      box.querySelectorAll('[data-artlayer]').forEach(function (b) {
        b.setAttribute('aria-pressed',
          String(b.getAttribute('data-artlayer') === which));
      });
    }
  }

  /* ---- The alert's page ----------------------------------------------

     Apple Weather's shape: a hero that names the place and the number, a
     wide column of the things you read and watch, and a narrow rail of
     small tiles you look up. Everything in it is either the record or a
     live reading, never a restatement of the headline.                   */

  function tile(o) {
    return '<section class="xrTile"' +
      (o.id ? ' id="' + o.id + '"' : '') +
      (o.span ? ' data-span="' + o.span + '"' : '') + '>' +
      '<h3 class="xrTileK">' + C.esc(o.k) + '</h3>' +
      o.body +
    '</section>';
  }

  function alertPage(a) {
    var st = a.standing;
    var d  = a.zone ? districtOf(a.zone) : null;
    var sent = state.sent[a.key];
    var on = st.districts && st.districts.length ? st.districts : [];
    var rain = loadRain(a);

    var terms = termsIn((st.body || '') + ' ' + a.line);

    var rainBody = rain.state === 'failed'
      ? '<p class="xrChartWait">Rainfall is not answering right now.</p>'
      : C.rainChart({
          days: rain.days,
          wait: 'Asking Open-Meteo for the daily totals...',
          alt: 'Daily rainfall, the last three months and the next sixteen days'
        });

    var rainK = rain.state === 'ready'
      ? 'Rain here: ' + Math.round(rainTotal(rain.days)) + ' mm in the last 3 months'
      : 'Rain here, day by day';

    return '<div class="xrPage">' +
      '<header class="xrPageHead">' +
        /* The same mark the map pin carries: the category glyph with the
           severity badged into its corner. It was the bare category icon,
           so the sheet's own mark said less than the pin the presenter
           tapped to open it. The badge cuts against --bg-elevated, which
           is this header's fill, so the ring reads as a gap rather than a
           disc. The title block already says the severity in words, so the
           mark stays decorative. */
        '<span class="xrPageGlyph" aria-hidden="true">' +
          C.catSev({ cat: a.cat, tone: st.tone, px: 24, box: 40 }) + '</span>' +
        '<div class="xrPageTitles">' +
          '<h2 class="xrPageTitle">' + C.esc(a.line) + '</h2>' +
          '<p class="xrPageSub">' + C.esc(a.where) + ' · ' + C.esc(a.catLabel) + '</p>' +
        '</div>' +
        /* How bad it is, beside the headline. In the rail it was four tiles
           down, which is no use for the one thing you need to know before
           you read a word of it. */
        /* One cluster, so all three sit on the headline's own line rather
           than centring against the two-line title block. */
        '<span class="xrPageActs">' +
          /* The severity mark rides inside its own pill, so the shape that
             says "warning" on the map says it here too and the word is not
             the only carrier. It takes the pill's own ink rather than the
             status colour: on a 16% tint the -bright fill would be a second
             louder note inside a thing that is already the right colour. */
          '<span class="xrPageSev" data-tone="' + C.esc(st.tone) + '">' +
            '<span class="xrPageSevMark" aria-hidden="true">' +
              C.sevIcon(st.tone, null, 12) +
            '</span>' +
            C.esc(TONE_WORD[st.tone] || st.tone) +
          '</span>' +
          /* `stamp`, not `time`: the sent record carries a dated stamp now,
             and the old field is gone, so this read "Sent undefined". The
             fallback keeps any record written before the change readable
             rather than printing a hole in the header. */
          C.chip({ label: sent
                     ? 'Sent ' + (sent.stamp || sent.time || '')
                     : 'Not sent yet',
                   tone: sent ? 'success' : 'warning' }) +
          C.button({ icon: 'close', size: 'sm', variant: 'ghost',
                     ariaLabel: 'Close', data: { act: 'closesheet' } }) +
        '</span>' +
      '</header>' +

      '<div class="xrPageBody">' +
        '<div class="xrBento">' +

          '<div class="xrWide">' +
            '<section class="xrTile xrTileLede">' +
              '<p class="xrLedeText">' + C.esc(st.body || a.line) + '</p>' +
            '</section>' +

            tile({ k: rainK, body: rainBody, id: 'xrRainTile' }) +

            tile({ k: 'Where we are in the year', body:
              C.seasonStrip({ months: spanMonths(st), label: sinceShort(st) }) }) +

            '<section class="xrTile xrTileMap">' +
              '<div class="xrTileHead">' +
                '<h3 class="xrTileK">More rain than usual, or less</h3>' +
                '<span class="xrLayerPick">' +
                  C.button({ label: 'Observed', size: 'sm', variant: 'ghost',
                             pressed: (state.artLayer || 'observed') === 'observed',
                             data: { artlayer: 'observed' } }) +
                  C.button({ label: 'With forecast', size: 'sm', variant: 'ghost',
                             pressed: state.artLayer === 'forecast',
                             data: { artlayer: 'forecast' } }) +
                '</span>' +
              '</div>' +
              C.liveMap({
                id: 'xrLiveMap',
                legend: 'media/rain-ond-legend.png',
                legendK: 'Compared with a normal year',
                legendAlt: 'Scale, 30 to 300 percent of average'
              }) +
              '<p class="xrArtSrc">CHIRPS3, 1 Oct to 5 Dec 2026. ' +
                'Climate Hazards Center, via FEWS NET.</p>' +
            '</section>' +

            (d && d.actions && d.actions.length
              ? tile({ k: 'What to tell listeners', body:
                  '<div class="xrEvList">' + d.actions.map(function (x) {
                    return C.evidenceRow({ fact: x[0], src: x[1] });
                  }).join('') + '</div>' })
              : '') +
          '</div>' +

          '<aside class="xrRail">' +
            /* The caption has to earn the tile (2026-12-12, Pradeep:
               "Everything it says is for all 9 districts, right? What is
               the difference? Why do we even need that?").

               It said "All nine districts" under a map of all nine
               districts, one line below a row that already said "Across
               Karamoja": the same fact three times, and no answer to the
               only question a presenter has, which is whether this was
               MEASURED where they broadcast.

               That is the real difference, and it is not the same for
               every reading. Six of the fourteen name districts because
               someone took a reading there. The other eight are regional
               statements, true everywhere and measured nowhere in
               particular, and a presenter must not read one out as a
               local condition. The caption now says which kind this is. */
            tile({ k: 'Where', body:
              '<figure class="xrPlaceFig">' + C.miniMap({ on: on, label: a.where }) +
                '<figcaption>' +
                  (on.length
                    ? C.esc(joinNames(on.map(zoneName))) +
                      '<span class="xrPlaceNote">Measured in ' +
                      (on.length === 1 ? 'this district' : 'these districts') +
                      '</span>'
                    : 'All nine districts' +
                      '<span class="xrPlaceNote">A regional reading. ' +
                      'Conditions on the ground still differ by district.</span>') +
                '</figcaption></figure>' }) +

            tile({ k: 'How long', body: (function () {
              var L = lastsFor(st);
              return '<p class="xrTileV">' + C.esc(L.v) + '</p>' +
                (L.n ? '<p class="xrTileNote">' + C.esc(L.n) + '</p>' : '');
            }()) }) +

            tile({ k: 'Source', body:
              '<p class="xrTileV">' + C.esc(sourceShort(st.src)) + '</p>' }) +

            /* The other readings for this place USED to fold out here, as
               "8 more here" (removed 2026-12-13, Pradeep: "we are only
               showing them about that particular alert, so let's only show
               about that particular alert").

               This sheet answers one question, which is what to say about
               THIS reading. Eight more headlines underneath it are a second
               list competing with the one the presenter just came from, and
               every one of them is already on the board behind this sheet. */

            (terms.length
              ? '<section class="xrTile">' + C.moreRow({
                  open: !!state.termsOpen, act: 'termsfold',
                  label: 'How to say it: ' + terms.length + (terms.length === 1 ? ' word' : ' words'),
                  body: terms.map(C.termCard).join('')
                }) + '</section>'
              : '') +
          '</aside>' +

        '</div>' +
      '</div>' +

      '<footer class="xrPageFoot">' +
        C.button({ label: state.marked[a.key] ? 'Bookmarked' : 'Bookmark',
                   size: 'md', variant: 'secondary',
                   icon: state.marked[a.key] ? 'bookmarkOn' : 'bookmark',
                   pressed: !!state.marked[a.key], data: { mark: a.key } }) +
        C.button({ label: 'Copy', icon: 'copy', size: 'md', variant: 'secondary',
                   data: { act: 'copyalert' } }) +
        '<span class="xrPageSpacer"></span>' +
        C.broadcastButton({ sent: sent, data: { push: a.key } }) +
      '</footer>' +
    '</div>';
  }

  /* ---- The push sheet -------------------------------------------------- */

  var PUSH_TEXT = '';

  function pushSheet(a) {
    /* A language the reading has no text for is now unavailable rather than
       selectable-with-a-warning. No reading has Ngakarimojong text yet, so
       the warning fired on all thirteen and became furniture: a banner that
       is always on says nothing. The mark is disabled with the reason on
       its tooltip, and the sheet quietly stays in English. When Gordon's
       text lands for some readings, those enable on their own. */
    /* (The `avail` this comment described was dead: a second one below
       overwrote it before anything read it. Removed 2026-12-14.) */
    /* ---- The switch always works now (2026-12-13, Pradeep) ---------------
       It was disabled on every reading, because no reading has Ngakarimojong
       text. Picking it now gives the closest thing that TRULY exists: the
       English message with the workshop's agreed word for each term in it.

       What it must never do is label English as a Ngakarimojong draft. That
       was the 11 December bug: the sheet announced a draft, WhatsApp
       received English, and the operator had no way to see it. The danger
       is not the sheet, it is the group: presenters read what lands there
       and speak it on air.

       So there are two modes and the label says which:
         FULL  a speaker's text exists, and it is sent.
         AID   it does not, so the message is English, said to be English,
               carrying the workshop words for its terms.
       A word-for-word swap is NOT offered. Ngakarimojong is Nilotic: nouns
       inflect and the verb carries agreement, so dropping "Awonite" into an
       English frame makes neither language, and it would be read aloud. */
    /* Read off LANGS rather than naming a language, so a new one needs no
       edit here (2026-12-14). An unknown stored value falls back to
       English instead of rendering a sheet for a language that is gone. */
    var useLang = LANGS.some(function (l) { return l.id === state.waLang; })
      ? state.waLang : 'en';
    var full = useLang !== 'en' && !!localText(a.standing, useLang);
    var mach = useLang !== 'en' && !full && machineText(a.standing, useLang);
    var avail = {};
    LANGS.forEach(function (l) { avail[l.id] = true; });
    /* Three states now, not two (2026-12-13, Pradeep: "when I switch to the
       language, it should give me the other language's message so I could
       send it on WhatsApp right away").
         FULL     a speaker wrote it. Sent as it stands.
         MACHINE  Sunflower wrote it and the glossary corrected its terms.
                  Sendable, and said in the sheet to be unchecked.
         AID      neither exists, so English carrying the workshop words.
       Machine text is allowed OUT because the alternative is English, which
       the audience does not read, and because the sheet never calls it
       anything but a machine draft. What it must not do is pass as a
       speaker's words, which is why the label and the banner say so and
       why the English stays on screen beside it. */
    var aid = useLang !== 'en' && !full && !mach;
    var m  = messageFor(a, aid ? 'en' : (full ? useLang : 'en'));

    /* The workshop's words for THIS message. They go out WITH it in either
       language: a presenter reading an English note still speaks
       Ngakarimojong on air, so the agreed word is wanted either way. One
       behaviour, so the strip below always means the same thing. */
    var sayTerms = (window.NGAKARIMOJONG &&
                    window.NGAKARIMOJONG.termsIn(messageText(m))) || [];
    var sayBlock = sayTerms.length
      ? '\n\nSay it this way:\n' + sayTerms.map(function (t) {
          return t.en + ': ' + t.say;
        }).join('\n')
      : '';

    /* In machine mode the body IS the machine's text; the English stays
       visible in the card above it, never sent, so the sender can see what
       the draft was made from before pressing. */
    PUSH_TEXT = state.waCustom !== null
      ? state.waCustom
      : (useLang !== 'en' && mach
          /* The source line goes on the machine draft too. The card renders
             it from m.url whatever the language, so leaving it off the sent
             text showed a link that was never sent. Same format as
             messageText(), which gate 5 wants on a line of its own. */
          ? mach + '\n\nSee more: ' + m.url
          : messageText(m) + sayBlock);
    var rt = readTime(PUSH_TEXT);
    var sent = state.sent[a.key];

    /* What the card displays. Identical to `m` except in machine mode,
       where the lines are split back off the machine's own text so the
       card and the send agree. The machine returns the same shape it was
       given, one line per line, so the split is positional. */
    var shown = m;
    if (useLang !== 'en' && mach) {
      var ml = mach.split('\n');
      /* Line 4 is its OWN line (2026-12-14, Pradeep). The context used to
         be every line from the third onward joined with a space, which
         glued the thing to do onto the end of the context paragraph and
         passed no action at all, so the card showed three lines where the
         send had four.

         The SENT text was never wrong: PUSH_TEXT uses the draft's own
         newlines. It was the PREVIEW that disagreed with it, which is
         worse than either being wrong on its own, because the preview is
         the thing somebody checks before they press.

         message_lines() writes three lines or four, so a draft with no
         line 4 leaves the action empty rather than falling back to the
         English one: a message that is Ngakarimojong for three lines and
         English for the fourth is not one anybody can read aloud. */
      shown = { title: ml[0] || m.title,
                place: ml[1] || m.place,
                context: ml[2] || m.context,
                action: ml[3] || '',
                url: m.url };
    }

    var langName = (LANGS.filter(function (l) { return l.id === useLang; })[0] || {}).name || '';
    var langNote = full && useLang !== 'en'
      ? 'Check against Gordon\'s word chart before it goes on air.'
      /* No warning banner on the machine draft (2026-12-13, Pradeep). This
         board is not published to presenters: it is his own prototype, he
         is the only one reading it, and Gordon's checked text replaces
         these the moment it arrives. The banner was guarding a risk that
         does not exist yet, and it pushed the message itself down the
         sheet. Put it back the day this reaches a real group. */
      : (useLang !== 'en' && mach)
        ? ''
      /* The language names itself here. It said "Ngakarimojong" in both
         strings, which was true while there was one translated language
         and became a lie the moment there were two (2026-12-14). */
      : aid
        ? (sayTerms.length
            ? langName + ' is not written for this reading yet, so the message is English. The workshop words for its terms go with it.'
            : langName + ' is not written for this reading yet, so the message is English. None of the workshop terms appear in it.')
        : '';

    return '<div class="xrPush">' +
      '<header class="xrPushHead">' +
        '<div class="xrPageTitles">' +
          '<h2 class="xrPageTitle">Push to WhatsApp</h2>' +
          '<p class="xrPageSub">' + C.esc(a.where) + ' · ' +
            rt.words + ' words · ' + rt.say + ' read</p>' +
        '</div>' +
        C.button({ icon: 'close', size: 'sm', variant: 'ghost',
                   ariaLabel: 'Close', data: { act: 'closepush' } }) +
      '</header>' +

      '<div class="xrPushLangs">' +
        '<span class="xrPushK">Language</span>' +
        '<span class="xrLangs">' +
          LANGS.map(function (l) {
            var ok = avail[l.id];
            return C.langDot({
              code: l.code, flag: l.flag,
              name: ok ? l.name
                   : l.name + ' is not available for this reading yet. A speaker writes it; it is not machine translated.',
              on: useLang === l.id, disabled: !ok, data: { walang: l.id }
            });
          }).join('') +
        '</span>' +
        '<span class="xrPushLangName">' + C.esc(langName) + '</span>' +
      '</div>' +

      C.waCard({
        /* The card must show WHAT IS SENT. Passing the English structure
           while PUSH_TEXT held the machine's text would have displayed
           English and broadcast Ngakarimojong: the 11 December bug with the
           languages swapped, and harder to catch, because the sender reads
           a sentence they understand and sends one they do not. So in
           machine mode the card's own lines come off the machine text. */
        label: aid ? 'Message, English'
             : useLang !== 'en' ? 'Message, ' + langName
             : 'Message',
        editing: state.waEditing,
        rawText: PUSH_TEXT,
        action: shown.title, place: shown.place, context: shown.context,
        act: shown.action,
        url: m.url, langNote: langNote
      }) +

      /* ---- The words the workshop agreed on ------------------------------
         (2026-12-13, Pradeep: "why are we not using Gordon's workshop
         terms at least?") The chart was 34 verified terms sitting in
         ngakarimojong.js that NOTHING called: loaded by index.html and
         dead since the day it was written.

         It cannot translate the message, and this does not pretend to.
         What it does is the thing the workshop was actually for: a
         presenter reads the English note and speaks Ngakarimojong on air,
         so the agreed word is wanted at the moment of broadcast, not in a
         PDF. Where the two differ the presenter would otherwise reach for
         their own word, and nine presenters reach for nine words.

         It shows in ENGLISH mode above all, which is the mode that has a
         translation problem. It is not a draft and not a sentence: it is
         vocabulary, each term standing alone, which is the only form the
         chart can honestly take. Terms come from termsIn() in the shared
         module, word-boundary matched, so nothing here is guessed. */
      (function () {
        var terms = sayTerms;
        /* Not in machine mode. The swap has already put the workshop word
           INTO the sentence, so repeating it underneath says it twice, and
           the strip's own line ("Sent with the message") would be a lie:
           the machine draft is sent on its own. */
        if (useLang !== 'en' && mach) return '';
        /* The chart is NGAKARIMOJONG vocabulary. Showing it under a Swahili
           message would put Ngakarimojong words beside Swahili sentences
           and call them the words to say, which is worse than showing
           nothing: a presenter would read them out (2026-12-14). */
        if (useLang !== 'en' && useLang !== 'ngk') return '';
        if (!terms.length) return '';
        return '<div class="xrPushSay">' +
          '<span class="xrPushK">Say it this way</span>' +
          '<span class="xrPushSayList">' +
            terms.map(function (t) {
              return '<span class="xrSayPair">' +
                '<span class="xrSayEn">' + C.esc(t.en) + '</span>' +
                '<span class="xrSayNgk">' + C.esc(t.say) + '</span>' +
              '</span>';
            }).join('') +
          '</span>' +
          /* Where the words come from, because a presenter who does not
             recognise one has to know whether to trust it. These were
             agreed at Gordon's workshops; they are not a machine's
             output, and the difference is the whole reason they are here. */
          '<span class="xrPushSayFrom">Agreed at Gordon\'s workshops. ' +
            'Sent with the message.</span>' +
        '</div>';
      }()) +

      /* The destination has no row of its own any more (2026-12-13,
         Pradeep: "remove this entire line and have WhatsApp logo next to
         the broadcast button"). It went from three chips, to one stated
         fact, to nothing: the sheet is titled "Push to WhatsApp" and the
         commit button now carries the mark, so where it goes is said at
         the moment of pressing rather than in a line read earlier and
         forgotten. WA_GROUP is still what the send is recorded against. */

      /* `stamp`, not `time`: writeSent() records { groups, lang, at, stamp }
         and never wrote a `time`, so this line has been rendering
         "Pushed at ." with an empty slot where the hour goes, on every
         reading already broadcast. The row at line 1895 reads
         `sent.stamp || sent.time` and was right by accident. Fall back the
         same way, for records written before `stamp` existed. */
      (sent ? '<p class="xrPushSent">Pushed at ' +
              C.esc(sent.stamp || sent.time || 'an earlier time') +
              '. Sending again adds a second message.</p>' : '') +

      '<footer class="xrPushFoot">' +
        C.button({ label: 'Cancel', size: 'md', variant: 'secondary',
                   data: { act: 'closepush' } }) +
        C.broadcastButton({ sent: sent, data: { act: 'dosend' } }) +
      '</footer>' +
    '</div>';
  }

  /* ---- Painting the sheets --------------------------------------------- */

  function paintSheets() {
    var host = $('#sheetHost');
    var a = state.push ? alertByKey(state.push)
          : state.open ? alertByKey(state.open) : null;

    if (!a) {
      host.innerHTML = '';
      host.setAttribute('data-on', 'false');
      document.body.removeAttribute('data-sheet');
      return;
    }

    host.innerHTML = C.sheet({
      size: state.push ? 'push' : 'page',
      title: a.line,
      body: state.push ? pushSheet(a) : alertPage(a)
    });
    host.setAttribute('data-on', 'true');
    /* The page behind must not scroll under an open sheet, or the scrim
       moves and the sheet looks detached from it. */
    document.body.setAttribute('data-sheet', 'true');
    /* Leaflet measures the element, so it can only run once the sheet is
       actually in the document with a size. */
    if (state.open && document.getElementById('xrLiveMap')) {
      var mapFor = alertByKey(state.open);
      if (mapFor) mountArtMap(mapFor);
    }

    markClipped();
  }

  /* Opening a reading is what clears its unread dot, and the only thing
     that does. The repaint goes through paintStage(), which is what draws
     the rail: paintRail() is a stub that returns at once and
     paintRailLegacy() has no callers, so calling either looked right,
     changed nothing, and left the dot sitting on a reading already written
     to the read record. Only repaint when the mark actually moved. */
  function openAlert(k) {
    state.open = k; state.push = null;
    var changed = markRead(k);
    paintSheets();
    if (changed) paintStage();
  }

  function openPush(k) {
    state.push = k;
    state.waCustom = null;
    state.waEditing = false;
    paintSheets();
  }

  function closePush() {
    state.push = null;
    state.waCustom = null;
    state.waEditing = false;
    paintSheets();
  }

  function closeSheets() {
    if (artMap) { artMap.remove(); artMap = null; artRaster = null; }
    state.open = null; state.push = null;
    state.waCustom = null; state.waEditing = false;
    paintSheets();
  }

  /* ---- Broadcasting is two steps, because we cannot see WhatsApp --------

     The old doSend() wrote the sent record the instant the button was
     pressed, before WhatsApp had even opened. That is the app claiming
     something it has no way of knowing: the operator may have closed the
     tab, picked the wrong group, or changed their mind.

     So pressing the button only ARMS it. WhatsApp opens, and when the
     operator comes back to this tab we ask them, once, whether it went
     out. An operator relays each alert by hand into
     the group by hand, so they are the only one who knows. */

  function armSend() {
    var k = state.push;
    if (!k) return;
    state.pending = {
      key: k,
      groups: WA_GROUP,
      lang: (LANGS.filter(function (l) { return l.id === state.waLang; })[0] || {}).name
    };
    state.push = null;
    state.waCustom = null;
    state.waEditing = false;
    /* Nothing is recorded here. Arming only reveals the question on the
       card you pressed, which is where the operator is already looking. */
    paintRail();
    paintStage();
    paintSheets();
  }

  /* Answering Yes takes the card OUT of the list, and the ones under it
     rise into the gap (2026-12-12, Pradeep: "drag it out or swipe it out
     and then the bottom alerts come to the top and this goes to history").
     The record is written only once the card has left, so the list does
     not re-flow underneath the animation. */
  function markSent(key, yes) {
    if (!key) return;
    var li = document.querySelector('.xrAlert[data-key="' + key + '"]');
    if (yes && li && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      li.style.setProperty('--leaveH', li.offsetHeight + 'px');
      li.setAttribute('data-leaving', 'true');
      var done = false;
      var finish = function () {
        if (done) return;
        done = true;
        writeSent(key, true);
      };
      li.addEventListener('transitionend', finish, { once: true });
      setTimeout(finish, 700);   /* if the transition never fires */
      return;
    }
    writeSent(key, yes);
  }

  function writeSent(key, yes) {
    if (yes) {
      var now = new Date();
      var p = state.pending && state.pending.key === key ? state.pending : null;
      state.sent[key] = {
        groups: p ? p.groups : (state.sent[key] || {}).groups || '',
        lang: p ? p.lang : (state.sent[key] || {}).lang || '',
        at: now.toISOString(),
        stamp: stampOf(now)
      };
    } else {
      delete state.sent[key];
    }
    if (state.pending && state.pending.key === key) state.pending = null;
    saveSent();
    paintView();
    paintRail();
    paintStage();
    paintHist();
    paintMap();
  }

  function stampOf(d) {
    var day = d.getDate() + ' ' + ['Jan','Feb','Mar','Apr','May','Jun','Jul',
      'Aug','Sep','Oct','Nov','Dec'][d.getMonth()];
    var h = d.getHours();
    var m = String(d.getMinutes()).replace(/^(\d)$/, '0$1');
    var ap = h < 12 ? 'AM' : 'PM';
    h = h % 12; if (!h) h = 12;
    return day + ', ' + h + ':' + m + ' ' + ap;
  }

  function byKey(k) {
    /* ALERTS, not shown(): a reading being confirmed may already have
       dropped out of the current view, and the banner still has to name it. */
    return ALERTS.filter(function (a) { return a.key === k; })[0] || null;
  }

  /* The trigger, and the log it opens. Pradeep, 2026-12-11: "where to see
     the history/broadcasted alerts... a right drawer pops up on clicking
     somewhere on an icon on top right corner." A segmented To send /
     Broadcast switch was tried first and is gone: it split one list into
     two places you work, when the sent half is a record you only consult. */
  function paintView() {
    var host = $('#histBtn');
    if (!host) return;
    /* A history mark, not a mast with a count on it (2026-12-12, Pradeep).
       A second broadcast glyph a few pixels from the one on every card
       said the same word for two different things, and the number beside
       it read as a notification badge rather than a tally. */
    host.innerHTML = C.button({
      icon: 'history', size: 'md', variant: 'ghost', iconSize: 'standard',
      ariaLabel: 'Broadcast history',
      expanded: !!state.histOpen, controls: 'hist',
      data: { act: 'hist' }
    });
  }

  function paintHist() {
    var host = $('#hist');
    var scrim = $('#histScrim');
    if (!host) return;

    if (!state.histOpen) {
      /* Let it slide back out before it leaves the page. */
      if (!host.hidden) {
        host.setAttribute('data-on', 'false');
        if (scrim) scrim.setAttribute('data-on', 'false');
        setTimeout(function () {
          if (state.histOpen) return;
          host.hidden = true;
          host.innerHTML = '';
          if (scrim) scrim.hidden = true;
        }, 440);
      }
      return;
    }

    /* Newest first: the log answers "did this go out, and when", and the
       answer is nearly always about the last few. */
    var done = ALERTS.filter(function (a) { return !needsBroadcast(a); })
      .sort(function (x, y) {
        return String((state.sent[y.key] || {}).at || '')
          .localeCompare(String((state.sent[x.key] || {}).at || ''));
      });

    host.innerHTML =
      '<div class="histHead">' +
        '<h2 class="histTitle">Broadcast</h2>' +
        C.button({ icon: 'close', size: 'md', variant: 'ghost',
                   iconSize: 'standard', ariaLabel: 'Close broadcast history',
                   data: { act: 'histclose' } }) +
      '</div>' +
      '<div class="histBody">' +
        (done.length
          /* The SAME card as the rail (2026-12-12, Pradeep). A reading does
             not become a different kind of thing by going out, so it should
             not be drawn a different way: same icon, same tone, same
             headline, with the date it went out under it. */
          ? '<ul class="alertList histList">' + done.map(function (a, i) {
              var rec = state.sent[a.key] || {};
              return C.alertRow(Object.assign(rowOf(a, i), {
                when: rec.stamp || arrivedStamp(a.standing.arrived),
                asking: false
              }));
            }).join('') + '</ul>'
          : '<p class="histNone">Nothing has gone out yet. Press the mast on ' +
            'a reading to broadcast it.</p>') +
      '</div>';

    host.hidden = false;
    if (scrim) scrim.hidden = false;
    /* Next frame, so the browser has a closed state to animate FROM. */
    requestAnimationFrame(function () {
      host.setAttribute('data-on', 'true');
      if (scrim) scrim.setAttribute('data-on', 'true');
    });
  }

  function paintSwitch() {
    if (!$('#viewSwitch')) return;
    $('#viewSwitch').innerHTML = C.segmented([
      C.button({ label: 'Alerts', size: 'md', variant: 'ghost',
                 pressed: state.pane === 'alerts', data: { pane: 'alerts' } }),
      C.button({ label: 'Map', size: 'md', variant: 'ghost',
                 pressed: state.pane === 'map', data: { pane: 'map' } })
    ]);
  }

  var PANES = ['alerts', 'map'];

  function go(pane) {
    if (PANES.indexOf(pane) === -1) return;
    state.pane = pane;
    var pa = $('#paneAlerts'), pm = $('#paneMap');
    if (pa) pa.setAttribute('data-on', String(pane === 'alerts'));
    if (pm) pm.setAttribute('data-on', 'true');
    paintSwitch();
    /* The popover belongs to the map. It is fixed-positioned, so leaving the
       map would otherwise leave it floating over the alerts column. */
    if (pane !== 'map') closePop();
    if (pane === 'map') {
      paintMap();
      setTimeout(function () { map.invalidateSize(); repaintMap(); }, 0);
    }
  }

  /* Selecting a district must NOT re-render the rail. paintRail() rebuilds
     every card, which restarts every card's entrance animation, so the list
     you were reading restacked itself the moment you clicked one. Mark the
     selection on the nodes that are already there. */
  function markRail() {
    Array.prototype.forEach.call(document.querySelectorAll('.xrPlace'), function (el) {
      var z = el.getAttribute('data-zone');
      var on = (z === 'region' ? null : z) === state.zone;
      el.setAttribute('aria-pressed', String(on));
    });
  }

  /* ---- Rail: pick what the CENTRE shows ----------------------------------
     Pressing a card puts that district in the centre. Pressing the same card
     again puts the region back, which is the way out: before this a second
     click re-rendered the same thing and there was no going back.

     This must NOT call paintRail(). That rebuilds every card and restarts
     every entrance animation, so the list you were reading restacked itself
     the moment you clicked one. Mark the selection on the nodes already
     there instead.                                                        */

  function pick(z) {
    state.zone = (state.zone === z) ? null : z;
    state.waCustom = null;
    state.waEditing = false;
    markRail();
    paintStage();
    closeSheets();
    if (map) repaintMap();
    var body = document.querySelector('.stageBody');
    if (body) body.scrollTop = 0;
  }

  /* ---- Map: answer in place ----------------------------------------------
     A pin is a glance, not a destination. Pressing one opens its readings
     over the map, anchored to the pin, and leaves the centre alone. Pressing
     the same pin again closes it.                                         */

  function togglePop(z, anchorEl, key) {
    key = key || null;
    /* Pressing the open circle again closes it; pressing a SIBLING circle
       in the same district switches to that reading rather than closing,
       which is why the key is part of the comparison. */
    if (state.popZone === z && state.popKey === key) { closePop(); return; }
    openPop(z, anchorEl, key);
  }

  /* Opening a district leans the map in on it: the whole sub-region is the
     wrong frame once you have asked about one place. The popover is anchored
     to the pin, so it has to be re-placed when the pan finishes, otherwise
     its caret points where the pin used to be. */
  function leanIn(z) {
    if (!map || !shapes[z]) return;
    /* A lean, not a dive. Fitting one district's bounds filled the frame
       with it and threw away the sub-region, so the reader lost where they
       were. Centre on the district and step the zoom once. */
    map.flyTo(shapes[z].getBounds().getCenter(),
      Math.min(map.getZoom() + 0.75, HOME_ZOOM + 1.5), { duration: 0.6 });
  }

  /* The popover is anchored to a thing ON the map, so it has to move WITH
     the map. Placing it once and re-placing on moveend left it hanging in
     the old spot through the whole 0.6s fly and then snapping, which read
     as a glitch. Following every frame also means dragging or wheeling the
     map keeps the panel glued to its pin, which is what anchored means. */
  window.addEventListener('resize', function () { follow(); });

  function follow() {
    var pop = $('#pop');
    if (pop.hidden || !state.popZone) return;
    placePop(pop, pinEl(state.popZone));
  }

  function trackPin(on) {
    if (!map) return;
    map[on ? 'on' : 'off']('move zoom zoomanim', follow);
  }

  /* Following the PIN is only half of it. The panel is placed once, centred
     on the pin at the height it has at that moment - so expanding a row
     inside it grew it downward from a fixed top and pushed its last 140px
     off the bottom of the window, where no scroll can reach: the panel is
     position: fixed, so the page scrollbar moves the page and leaves it
     where it is. Anything that changes its size has to re-place it, which
     is one observer rather than a hook on every control inside it. */

  var popSizer = null;
  var placing = false;

  function watchPopSize(on) {
    if (typeof ResizeObserver === 'undefined') return;
    if (!popSizer) {
      popSizer = new ResizeObserver(function () {
        /* placePop writes max-height, which the observer would see as
           another resize. One level deep is enough to settle. */
        if (placing) return;
        placing = true;
        follow();
        placing = false;
      });
    }
    if (on) popSizer.observe($('#pop'));
    else popSizer.disconnect();
  }

  function leanOut() {
    if (!map) return;
    map.flyToBounds([[BB[1], BB[0]], [BB[3], BB[2]]],
      { padding: [10, 10], duration: 0.5 });
  }

  function closePop() {
    var had = state.popZone;
    trackPin(false);
    watchPopSize(false);
    state.popZone = null;
    state.popKey = null;
    $('#pop').hidden = true;
    if (map) repaintMap();
    if (had) leanOut();
  }

  function openPop(z, anchorEl, key) {
    /* A circle on the map is ONE reading, so pressing it answers about that
       reading alone. Pressing the district's shape names no reading and
       still opens everything standing there. */
    var all = sortAlerts(inZone(shown(), z));
    var at = key ? all.map(function (a) { return a.key; }).indexOf(key) : -1;
    if (at < 0) key = null;
    var list = key ? [all[at]] : all;
    var pop = $('#pop');

    state.popZone = z;
    state.popKey = key;

    /* NO glyph on the header (2026-12-11, Pradeep).

       It used to carry the district's leading CATEGORY, because back then
       the rows' tiles held categories too and every row here is the same
       district: three identical tiles down the left edge said nothing. The
       tile holds SEVERITY now, and severity is a property of each reading,
       not of the district: Kaabong's drought reading is moderate while its
       response reading is normal. So the rows get their own marks back, and
       the header stops showing one reading's category as though it covered
       both. The district's name and tally are the header. */
    $('#popGlyph').innerHTML = '';

    $('#popPlace').textContent = zoneName(z);
    /* With one reading open out of several, the line says WHICH one, so the
       reader knows the other circles beside it are the rest and not a
       different district. */
    /* The gap filter that used to sit here went with the notice it was
       written for (2026-12-13): a district with nothing standing now has
       no circle, so there is nothing to press and this panel never opens
       for one. The empty branch stays as the guard it always was. */
    $('#popTally').textContent = !all.length
      ? 'No reading recorded, ' + K.asOf
      : (key && all.length > 1)
        ? 'Reading ' + (at + 1) + ' of ' + all.length + ', ' + K.asOf
        : all.length + (all.length === 1 ? ' reading standing, ' : ' readings standing, ') + K.asOf;
    $('#popClose').innerHTML = C.button({
      icon: 'close', size: 'sm', variant: 'ghost',
      ariaLabel: 'Close', data: { act: 'popclose' }
    });
    $('#popList').innerHTML = list.length
      ? list.map(function (a, i) {
          /* Each card carries its OWN severity mark, as the rail's rows
             do. See the header note above for why this stopped being a
             repetition when the tile changed from category to severity. */
          return C.alertRow(rowOf(a, i));
        }).join('')
      : '<li class="popNone">No reading recorded for ' + zoneName(z) + '.</li>';

    pop.hidden = false;
    placePop(pop, anchorEl || pinEl(z));
    if (map) { repaintMap(); trackPin(true); leanIn(z); }
    watchPopSize(true);
  }

  /* The circle the panel is about, so the caret points at the reading the
     reader pressed and not at whichever of the group happens to be first. */
  function pinEl(z) {
    var m = markers[z];
    var el = m && m.getElement();
    if (!el) return null;
    var sel = state.popKey
      ? '.xrPin[data-key="' + state.popKey.replace(/"/g, '\\"') + '"]'
      : '.xrPin';
    return el.querySelector(sel) || el.querySelector('.xrPin') || el;
  }

  /* Anchored beside the pin, flipped to whichever side has room and clamped
     into the map. The caret follows the pin even when the panel has been
     pushed away from it, so the popup never loses the thing it is about. */
  function placePop(pop, anchorEl) {
    var hostEl = document.querySelector('#paneMap') || document.body;
    var host = hostEl.getBoundingClientRect();
    var a = anchorEl ? anchorEl.getBoundingClientRect() : host;
    var pad = 12;

    /* Cap against the MAP PANE, not the viewport. The CSS cap was
       min(620px, 100dvh - 32px), but the pane starts below the stage head,
       so on a short window a 620px panel hung past the bottom of the screen.
       Because the panel is position:fixed, the page scrollbar that appeared
       could not bring the hidden part into view - it scrolled the page and
       left the panel where it was, which is the "scroll is blocked" of it. */
    pop.style.maxHeight = Math.max(160, Math.min(620, host.height - pad * 2)) + 'px';

    var w = pop.offsetWidth;
    var h = pop.offsetHeight;

    /* Right of the pin unless that would run off the map. */
    var right = a.right + pad + w <= host.right - pad;
    var left = right ? a.right + pad : a.left - pad - w;
    left = Math.min(Math.max(host.left + pad, left), Math.max(host.left + pad, host.right - w - pad));

    var top = Math.min(
      Math.max(host.top + pad, a.top + a.height / 2 - h / 2),
      Math.max(host.top + pad, host.bottom - h - pad));

    pop.setAttribute('data-side', right ? 'right' : 'left');
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';

    var caretY = Math.min(Math.max(14, a.top + a.height / 2 - top - 6), Math.max(14, h - 26));
    pop.querySelector('.popCaret').style.top = caretY + 'px';
  }

  /* The handoff. Xylem reads the board here and pastes into the presenter
     WhatsApp group, so the draft has to leave as PLAIN TEXT, not as markup
     that arrives in WhatsApp full of asterisks. The button says what
     happened rather than flashing a toast somewhere else on the screen. */

  function copyOpenAlert(hostBtn) {
    var a = alertByKey(state.open || state.push);
    if (!a) return;
    var text = messageText(messageFor(a, state.waLang));
    var say = function (msg) {
      var label = hostBtn.querySelector('span') || hostBtn;
      var was = label.textContent;
      label.textContent = msg;
      setTimeout(function () { label.textContent = was; }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () { say('Copied'); },
        function () { say('Press Cmd C'); }
      );
      return;
    }
    say('Press Cmd C');
  }



  /* ---- Theme --------------------------------------------------------------- */

  function paintTheme() {
    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
    $('#themeSwitch').innerHTML = C.button({
      icon: dark ? 'sun' : 'moon', size: 'md', variant: 'ghost',
      ariaLabel: dark ? 'Light' : 'Dark', data: { act: 'theme' }
    });
  }

  /* ---- Boot ---------------------------------------------------------------- */

  var ALL_CATS = [];

  function boot() {
    ALL_CATS = catsPresent();

    $('#railSearch').innerHTML = C.searchBox({
      id: 'q', placeholder: 'Search readings, places, sources',
      label: 'Search readings'
    });

    paintTheme();
    paintFilters();
    paintRail();
    paintSwitch();
    paintStage();

    /* The map used to mount only when you switched to it. With one screen
       there is no switch, so nothing mounted it and the right half loaded
       blank. invalidateSize on the next tick because the drawer is still
       being laid out when this runs. */
    paintMap();
    paintView();
    paintHist();
    setTimeout(function () { if (map) { map.invalidateSize(); repaintMap(); } }, 0);

    var q = $('#q');
    var t = null;
    q.addEventListener('input', function () {
      clearTimeout(t);
      t = setTimeout(function () {
        state.q = q.value;
        closePop();
        paintRail();
        paintStage();
        if (map) repaintMap();
      }, 120);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (state.push) { closePush(); return; }
        if (state.open) { closeSheets(); return; }
        if (state.popZone) closePop();
      }
    });

    window.addEventListener('resize', function () {
      if (state.popZone) placePop($('#pop'), pinEl(state.popZone));
    });

    document.addEventListener('click', function (e) {
      var place = e.target.closest('.xrPlace');
      if (place) {
        var z = place.getAttribute('data-zone');
        pick(z === 'region' ? null : z);
        return;
      }
      /* A cluster is checked BEFORE the pin, because it carries .xrPin too
         and would otherwise be read as a district with no data-zone and
         open an empty panel. */
      var cl = e.target.closest('.xrCluster');
      if (cl && map) {
        var zs = (cl.getAttribute('data-zones') || '').split(' ').filter(Boolean);
        var lls = zs.map(function (z) {
          var p = GEO.labels[z]; return toLatLng(p[0], p[1]);
        });
        if (lls.length) map.fitBounds(lls, { padding: [80, 80], maxZoom: 9 });
        return;
      }
      var pin = e.target.closest('.xrPin');
      if (pin) {
        togglePop(pin.getAttribute('data-zone'), pin, pin.getAttribute('data-key'));
        return;
      }

      var sortChip = e.target.closest('#railFilters [data-sort]');
      if (sortChip) {
        state.sort = sortChip.getAttribute('data-sort');
        paintFilters(); paintRail(); paintStage(); closePop();
        if (map) repaintMap();
        return;
      }

      var onlyChip = e.target.closest('#railFilters [data-only]');
      if (onlyChip) {
        var o = onlyChip.getAttribute('data-only');
        var oi = state.only.indexOf(o);
        if (oi > -1) state.only.splice(oi, 1); else state.only.push(o);
        paintFilters(); paintRail(); paintStage(); closePop();
        if (map) repaintMap();
        return;
      }

      var chip = e.target.closest('#railFilters [data-cat]');
      if (chip) {
        var c = chip.getAttribute('data-cat');
        if (c === '*') {
          state.cats = [];
        } else {
          var i = state.cats.indexOf(c);
          if (i > -1) state.cats.splice(i, 1); else state.cats.push(c);
        }
        paintFilters();
        paintRail();
        paintStage();
        closePop();
        if (map) repaintMap();
        return;
      }

      /* ---- The sheets ------------------------------------------------ */

      /* One whole level per press, where the wheel and the slider both move
         continuously: this is the control for when you want exactly one. */
      var zstep = e.target.closest('[data-act="zoomin"], [data-act="zoomout"]');
      if (zstep && map) {
        map.setZoom(map.getZoom() +
          (zstep.getAttribute('data-act') === 'zoomin' ? 1 : -1));
        return;
      }

      if (e.target.closest('[data-act="closesheet"]')) { closeSheets(); return; }
      if (e.target.closest('[data-act="closepush"]'))  { closePush();  return; }

      /* Bookmarking is a personal mark, not a state in the flow, so it never
         moves the reading and never closes what is open. */
      var mark = e.target.closest('[data-mark]');
      if (mark) {
        var mk = mark.getAttribute('data-mark');
        if (state.marked[mk]) delete state.marked[mk];
        else state.marked[mk] = true;
        paintStage();
        if (state.open || state.push) paintSheets();
        return;
      }

      var push = e.target.closest('[data-push]');
      if (push) { openPush(push.getAttribute('data-push')); return; }

      var waLang = e.target.closest('[data-walang]');
      if (waLang) {
        state.waLang = waLang.getAttribute('data-walang');
        state.waCustom = null;
        state.waEditing = false;
        paintSheets();
        return;
      }

      var waEdit = e.target.closest('[data-act="waedit"]');
      if (waEdit) {
        if (state.waEditing) {
          var inp = $('#waInput');
          if (inp) state.waCustom = inp.value;
        }
        state.waEditing = !state.waEditing;
        paintSheets();
        return;
      }

      var copyAlert = e.target.closest('[data-act="copyalert"]');
      if (copyAlert) { copyOpenAlert(copyAlert); return; }

      var send = e.target.closest('[data-act="dosend"]');
      if (send) {
        var text = state.waEditing && $('#waInput') ? $('#waInput').value : PUSH_TEXT;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).catch(function () {});
        }
        window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
        armSend();
        return;
      }

      var hb = e.target.closest('[data-act="hist"], [data-act="histclose"], #histScrim');
      if (hb) {
        state.histOpen = hb.getAttribute('data-act') === 'hist' && !state.histOpen;
        paintView();
        paintHist();
        return;
      }

      /* ONE place records this (2026-12-11). The row's own Yes/No is it:
         a banner that asked the same question on return was a second way
         to write the same fact, and two flows for one truth is how a row
         ends up saying "Not sent" beside "Broadcast 16:45". */
      var yes = e.target.closest('[data-sent]');
      if (yes) { markSent(yes.getAttribute('data-sent'), true); return; }
      var no = e.target.closest('[data-unsent]');
      if (no) { markSent(no.getAttribute('data-unsent'), false); return; }

      var ftog = e.target.closest('[data-act="filters"]');
      if (ftog) { state.filtersOpen = !state.filtersOpen; paintFilters(); return; }

      var lay = e.target.closest('[data-artlayer]');
      if (lay) { setArtLayer(lay.getAttribute('data-artlayer')); return; }

      var fold = e.target.closest('[data-act="actsfold"], [data-act="termsfold"]');
      if (fold) {
        var which = { actsfold: 'actsOpen', termsfold: 'termsOpen' }[
          fold.getAttribute('data-act')];
        state[which] = !state[which];
        fold.closest('.xrMore').setAttribute('data-open', String(state[which]));
        fold.setAttribute('aria-expanded', String(state[which]));
        return;
      }

      var earlier = e.target.closest('[data-act="earlier"]');
      if (earlier) {
        state.earlierOpen = !state.earlierOpen;
        earlier.closest('.xrMore').setAttribute('data-open', String(state.earlierOpen));
        earlier.setAttribute('aria-expanded', String(state.earlierOpen));
        return;
      }

      var more = e.target.closest('[data-act="more"]');
      if (more) {
        state.restOpen = !state.restOpen;
        var wrap = more.closest('.xrMore');
        wrap.setAttribute('data-open', String(state.restOpen));
        more.setAttribute('aria-expanded', String(state.restOpen));
        return;
      }

      /* "more" unfolds the preview where it stands; it does NOT open the
         reading (2026-12-13, Pradeep: "I'm not expecting it to open the
         card and opening the modal, which is not expected"). It no longer
         has to be checked before the head: the button is a SIBLING of the
         head now, not a span inside it, which is what made the old one
         unable to do anything but pass its click upward.

         Toggled in place rather than through a repaint. A repaint rebuilds
         the rail's innerHTML and throws the list back to the top, which is
         exactly where the reader is not: they are seven rows down, at the
         row they just pressed. `state.expanded` keeps the same fact so a
         repaint for another reason does not refold the row. */
      var ex = e.target.closest('[data-expand]');
      if (ex) {
        var exKey = ex.getAttribute('data-expand');
        var exRow = ex.closest('.xrAlertSayRow');
        var opening = exRow.getAttribute('data-expanded') !== 'true';
        if (exKey) state.expanded[exKey] = opening;
        exRow.setAttribute('data-expanded', opening ? 'true' : 'false');
        ex.setAttribute('aria-expanded', opening ? 'true' : 'false');
        ex.textContent = opening ? 'less' : 'more';
        return;
      }

      /* Pressing the row opens the reading's own page. It no longer unfolds
         in place: one reading had two different presentations of the same
         five facts, and the inline one could not hold the evidence. */
      var head = e.target.closest('.xrAlertHead');
      if (head) { openAlert(head.getAttribute('data-open')); return; }

      /* ANYWHERE on the card opens it, not only the headline (2026-12-13,
         Pradeep: "clicking anywhere on the card should open it. Right now
         it only opens when I click on the title").

         The button covers the mark, the headline and the meta line, and
         that used to be the whole card. Then the preview moved out of it
         so "more" could be a real control, and the foot was always a
         sibling, so half the card had quietly stopped being pressable
         while still looking exactly like the half that was.

         This stays a FALLBACK under the button rather than replacing it.
         The button is what a keyboard and a screen reader reach, and an
         <li> with a click handler is reachable by neither; making the
         whole card a button instead is not available either, since it
         contains buttons of its own. So the card gets the mouse and the
         button keeps the focus ring.

         Every control inside the card is handled above and has returned
         by now. The guard is for the ones added later: a click that lands
         on any control opens nothing, so a new button dropped into a card
         does not silently inherit "and also opens the reading". */
      var card = e.target.closest('.xrAlert');
      if (card && !e.target.closest('button, a, input, select, [role="button"]')) {
        var cardHead = card.querySelector('.xrAlertHead');
        if (cardHead) { openAlert(cardHead.getAttribute('data-open')); return; }
      }

      /* The scrim. A press outside the panel closes the sheet above it, the
         push first, so Escape and a backdrop press agree with each other. */
      if (e.target.closest('#sheetHost') && !e.target.closest('.xrSheet')) {
        if (state.push) closePush(); else closeSheets();
        return;
      }

      if (e.target.closest('[data-act="popclose"]')) { closePop(); return; }

      /* Clicking anywhere that is not the popover or a pin closes it. */
      if (state.popZone && !e.target.closest('.pop') && !e.target.closest('.xrPin')) {
        closePop();
        return;
      }

      var sw = e.target.closest('#viewSwitch [data-pane]');
      if (sw) { go(sw.getAttribute('data-pane')); return; }

      if (e.target.closest('[data-act="theme"]')) {
        var r = document.documentElement;
        r.setAttribute('data-theme',
          r.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
        paintTheme();
        paintTiles();
        paintAura();
        if (map) repaintMap();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
