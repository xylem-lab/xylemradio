/* ===========================================================================
   THE DESK — what a presenter opens before a five-minute segment.

   One stack of cards beside a map. Two kinds of card share the stack and are
   told apart by their mark, never by their place:

     update     something ARRIVED. Unread dot. Opening it clears the dot.
     condition  a district reading. Pinned. Opening it clears nothing,
                because the reading is still true tomorrow.

   That split is the product, not a style choice. Karamoja is rated "act now"
   all season. If a district were a notification it would be "read" on day two
   and the screen would be empty while two districts were still in moderate
   drought: the exact failure Catherine named: no new news is not the same as
   no news.

   THE MAP'S JOB is to answer "where is this district", and to show the
   pattern across the region at a glance. It is a panel, not a canvas. It does
   not zoom: a nine-district region fits whole at any panel size, and panning
   a map that already fits is motion for its own sake. Focus is carried by
   fill, stroke and label weight instead.

   AN EXPANDED CARD is a trigger and a panel as SIBLINGS. The action lives in
   the panel. Nesting a button inside a button is invalid HTML; the parser
   closes the outer one and the card breaks open, which is what it did.
   =========================================================================== */
(function () {
  'use strict';

  var D = window.KARAMOJA, G = window.GEO, C = window.C;
  var $ = function (s) { return document.querySelector(s); };
  var all = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  var read = {};
  try { read = JSON.parse(localStorage.getItem('xr-read') || '{}'); } catch (e) {}

  var LEVEL_FILL = { moderate: 4, mild: 3, normal: 1, unstated: 2 };

  function plain(l) { return String(l).replace(/\{\{|\}\}|\[\[|\]\]/g, ''); }

  function ago(iso) {
    var d = Math.round((Date.parse(D.asOfISO || '2026-11-20') - Date.parse(iso)) / 864e5);
    if (d <= 0) return 'today';
    if (d === 1) return 'yesterday';
    if (d < 7) return d + 'd ago';
    return Math.round(d / 7) + 'w ago';
  }

  function levelLabel(id) {
    var l = D.levels.filter(function (x) { return x.id === id; })[0];
    return l ? l.label : id;
  }

  /* ---------------------------------------------------------------- map -- */

  var LABEL_PX = 11;   /* screen px, not user units. The viewBox is 1000 wide
                          and the panel is ~320, so a label sized in user
                          units renders at roughly 3x whatever you wrote. */

  function renderMap() {
    var svg = $('#deskmap');
    svg.setAttribute('viewBox', '0 0 ' + G.w + ' ' + G.h);
    /* meet, not slice: the whole region is always visible. slice on a
       1000x1926 box cropped seven of the nine districts. */
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

    svg.innerHTML =
      D.districts.map(function (d) {
        var g = G.zones[d.id];
        if (!g) return '';
        return '<path class="mapArea" data-district="' + C.esc(d.id) +
               '" data-level="' + C.esc(d.level) + '" d="' + g.d + '">' +
               '<title>' + C.esc(d.name + ' · ' + levelLabel(d.level)) + '</title></path>';
      }).join('') +
      D.districts.map(function (d) {
        var p = G.labels[d.id];
        if (!p) return '';
        return '<text class="mapLabel" data-district="' + C.esc(d.id) +
               '" x="' + p[0] + '" y="' + p[1] + '">' + C.esc(d.name) + '</text>';
      }).join('');

    sizeLabels();
  }

  /* Labels are set in user units, so their rendered size depends on how the
     viewBox maps to the box. Solve for the scale and write back the size that
     lands at LABEL_PX on screen. */
  function sizeLabels() {
    var svg = $('#deskmap');
    if (!svg) return;
    var box = svg.getBoundingClientRect();
    if (!box.width || !box.height) return;
    var scale = Math.min(box.width / G.w, box.height / G.h);
    if (!scale) return;
    var size = LABEL_PX / scale;
    all('.mapLabel').forEach(function (t) { t.setAttribute('font-size', size.toFixed(1)); });
  }

  function focusDistrict(id) {
    $('#deskmap').setAttribute('data-focus', id || '');
    all('.mapArea, .mapLabel').forEach(function (el) {
      el.setAttribute('data-on', String(!id || el.getAttribute('data-district') === id));
      el.setAttribute('data-focused', String(!!id && el.getAttribute('data-district') === id));
    });
  }

  /* -------------------------------------------------------------- legend -- */

  function renderLegend() {
    $('#mapLegend').innerHTML = D.levels.map(function (l) {
      /* placed is what is on the map; stated is what the script says the
         region has. Where they differ the script named fewer districts than
         it counted, and the legend says so rather than quietly showing one
         number. */
      var placed = D.districts.filter(function (d) { return d.level === l.id; }).length;
      var count = placed === l.stated ? String(placed) : placed + ' of ' + l.stated;
      return '<li><span class="legendSwatch" data-level="' + C.esc(l.id) + '"></span>' +
             '<span class="legendLabel">' + C.esc(l.label) + '</span>' +
             C.badge(count) + '</li>';
    }).join('');
  }

  /* --------------------------------------------------------------- cards -- */

  function cardModels() {
    var out = [];

    D.updates.forEach(function (u) {
      out.push({
        kind: 'update', id: u.id, district: null, level: null,
        meta: u.src, when: ago(u.date),
        title: u.title, body: u.body, isRead: !!read[u.id]
      });
    });

    var order = { moderate: 0, mild: 1, unstated: 2, normal: 3 };
    D.districts.slice().sort(function (a, b) {
      return order[a.level] - order[b.level] || a.name.localeCompare(b.name);
    }).forEach(function (d) {
      out.push({
        kind: 'condition', id: 'd-' + d.id, district: d.id, level: d.level,
        meta: null, when: 'since ' + D.asOf.replace(/ 2026$/, ''),
        title: d.name, body: d.sub, ref: d, isRead: true
      });
    });

    /* The workshop's terms, as one card at the end of the stack. A caller can
       ask about any of them, not only the one that happens to be marked in
       the card the presenter has open. */
    out.push({
      kind: 'glossary', id: 'glossary', district: null, level: null,
      meta: null, when: 'translated at the November workshop',
      title: 'Words a caller may ask about',
      body: 'What each term means, and what to stress when you say it.',
      isRead: true
    });

    return out;
  }

  function cardHtml(c, i) {
    var head, panel;

    if (c.kind === 'condition') {
      var d = c.ref;
      head =
        '<span class="cardMeta">' +
          C.pin('Standing reading') +
          C.chip({ label: levelLabel(c.level), tone: c.level, size: 'sm' }) +
          '<span class="cardWhen">' + C.esc(c.when) + '</span>' +
        '</span>' +
        '<span class="cardTitleRow">' +
          C.meter(c.level, LEVEL_FILL[c.level]) +
          '<span class="cardTitle">' + C.esc(c.title) + '</span>' +
        '</span>' +
        '<span class="cardBody">' + C.esc(c.body) + '</span>';

      panel =
        '<p class="panelSay">' + C.esc(plain(d.short[0])) + '</p>' +
        '<ul class="panelActs">' + d.actions.map(function (a) {
          return '<li>' + C.esc(a[0]) +
                 (a[1] ? ' <span class="panelCite">' + C.esc(a[1]) + '</span>' : '') +
                 '</li>';
        }).join('') + '</ul>' +
        '<div class="panelFoot">' +
          C.button({
            label: 'Read it on air', variant: 'secondary', size: 'md',
            icon: 'arrow', data: { go: d.id }
          }) +
        '</div>';
    } else if (c.kind === 'glossary') {
      var terms = Object.keys(D.glossary).sort();

      head =
        '<span class="cardMeta">' +
          C.pin('Reference') +
          C.badge(String(terms.length)) +
          '<span class="cardWhen">' + C.esc(c.when) + '</span>' +
        '</span>' +
        '<span class="cardTitleRow"><span class="cardTitle">' + C.esc(c.title) + '</span></span>' +
        '<span class="cardBody">' + C.esc(c.body) + '</span>';

      panel =
        '<dl class="panelWords">' +
          terms.map(function (k) {
            return C.defRow({ key: k, term: k, body: D.glossary[k] });
          }).join('') +
        '</dl>';
    } else {
      head =
        '<span class="cardMeta">' +
          C.mark(c.isRead ? 'read' : 'unread') +
          '<span class="cardSrc">' + C.esc(c.meta) + '</span>' +
          '<span class="cardWhen">' + C.esc(c.when) + '</span>' +
        '</span>' +
        '<span class="cardTitleRow"><span class="cardTitle">' + C.esc(c.title) + '</span></span>' +
        '<span class="cardBody">' + C.esc(c.body) + '</span>';

      panel =
        '<ul class="panelActs">' +
          '<li>Source: ' + C.esc(c.meta) + '.</li>' +
          '<li>This did not change a district reading on its own. ' +
             'The pinned cards are what you read out.</li>' +
        '</ul>';
    }

    /* C.disclosure emits the trigger and the panel as siblings. The action
       sits in the panel, so it is never inside the trigger. */
    return C.card({
      className: 'deskCard',
      data: { kind: c.kind, id: c.id, district: c.district || '', read: String(c.isRead) },
      style: 'animation-delay:' + (i * 40) + 'ms',
      children: C.disclosure({ id: c.id, head: head, panel: panel })
    });
  }

  /* --------------------------------------------------------------- render -- */

  function unreadCount() {
    return D.updates.filter(function (u) { return !read[u.id]; }).length;
  }

  function headline() {
    var mod = D.districts.filter(function (d) { return d.level === 'moderate'; }).length;
    var n = unreadCount();
    return '<b>' + mod + ' districts in moderate drought</b>' +
           '<span class="sep" aria-hidden="true">·</span>' +
           '<span>' + D.districts.length + ' districts</span>' +
           '<span class="sep" aria-hidden="true">·</span>' +
           '<span id="newCount">' + (n ? n + ' new' : 'nothing new since ' + D.asOf) + '</span>';
  }

  function render() {
    $('#stackhead').innerHTML = headline();
    $('#stacklist').innerHTML = cardModels().map(cardHtml).join('');
    $('#stackfoot').textContent =
      'Pinned cards are district readings and stay until the reading changes. ' +
      'Dotted cards arrived and clear when you open them. As broadcast, ' + D.asOf + '.';

    all('.dsTrigger').forEach(function (t) {
      t.addEventListener('click', function () { toggle(t); });
    });
    all('[data-go]').forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        window.XR.open(b.getAttribute('data-go'));
      });
    });
    all('.mapArea').forEach(function (p) {
      p.addEventListener('click', function () {
        var t = document.querySelector('.deskCard[data-district="' +
                p.getAttribute('data-district') + '"] .dsTrigger');
        if (t) { toggle(t, true); t.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      });
    });
  }

  function toggle(trigger, forceOpen) {
    var card = trigger.closest('.deskCard');
    var panel = document.getElementById(trigger.getAttribute('aria-controls'));
    var open = trigger.getAttribute('aria-expanded') === 'true';

    all('.dsTrigger').forEach(function (o) {
      o.setAttribute('aria-expanded', 'false');
      var p = document.getElementById(o.getAttribute('aria-controls'));
      if (p) p.hidden = true;
    });

    if (open && !forceOpen) { focusDistrict(null); return; }

    trigger.setAttribute('aria-expanded', 'true');
    if (panel) panel.hidden = false;

    /* only an update can be read. a reading is still true tomorrow. */
    if (card.getAttribute('data-kind') === 'update' && card.getAttribute('data-read') !== 'true') {
      card.setAttribute('data-read', 'true');
      var m = card.querySelector('.dsMark');
      if (m) m.setAttribute('data-kind', 'read');
      read[card.getAttribute('data-id')] = 1;
      try { localStorage.setItem('xr-read', JSON.stringify(read)); } catch (e) {}
      var n = unreadCount();
      var el = document.getElementById('newCount');
      if (el) el.textContent = n ? n + ' new' : 'nothing new since ' + D.asOf;
    }

    focusDistrict(card.getAttribute('data-district') || null);
  }

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(sizeLabels, 120);
  });

  window.XR_DESK = {
    boot: function () { renderMap(); renderLegend(); render(); },
    reset: function () { focusDistrict(null); }
  };
})();
