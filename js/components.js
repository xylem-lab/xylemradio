/* ===========================================================================
   Shared component factory.

   The local stand-in for @/shared/components. Vanilla HTML has no import
   graph, so adoption is enforced by gate X8: a feature file that writes
   `<button` or a `.chip`/`.card`/`.badge` class of its own fails. Everything
   goes through here.

   Every function returns a markup STRING. Call sites escape their own data
   with C.esc before passing it in.
   =========================================================================== */
(function () {
  'use strict';

  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function attrs(o) {
    return Object.keys(o || {}).filter(function (k) {
      return o[k] !== undefined && o[k] !== null && o[k] !== false;
    }).map(function (k) {
      return ' ' + k + '="' + esc(o[k] === true ? '' : o[k]) + '"';
    }).join('');
  }

  /* ---- Icons -------------------------------------------------------------
     Five size tiers, matching the Phosphor scale the portal uses. There is no
     sixth; an off-tier size is drift. Weight is always stated.
     micro 12 | compact 14 | standard 16 | control 20 | header 24          */

  var SIZES = { micro: 12, compact: 14, standard: 16, control: 20, header: 24 };

  var PATHS = {
    speaker: 'M8 2.5 4.8 5.3H2.5v5.4h2.3L8 13.5zM11 5.6a3.4 3.4 0 0 1 0 4.8M13.2 3.4a6.5 6.5 0 0 1 0 9.2',
    copy:    'M10.7 5.3V3.9a1.4 1.4 0 0 0-1.4-1.4H3.9a1.4 1.4 0 0 0-1.4 1.4v5.4a1.4 1.4 0 0 0 1.4 1.4h1.4',
    copyBox: 'M5.3 5.3h8.2v8.2H5.3z',
    pin:     'M5.6 1.8h4.8l-.8 4 2.2 2.1v1H4.2v-1l2.2-2.1zM8 8.9v5.3',
    chevron: 'm4 6 4 4 4-4',
    sun:     'M8 .9v2M8 13.1v2M.9 8h2M13.1 8h2M3 3l1.4 1.4M11.6 11.6 13 13M13 3l-1.4 1.4M4.4 11.6 3 13',
    moon:    'M13.5 9.6A6 6 0 0 1 6.4 2.5a6 6 0 1 0 7.1 7.1Z',
    arrow:   'm6 3 5 5-5 5',
    play:    'M5.2 3.1 12.6 8l-7.4 4.9z',
    pause:   'M6 3.1v9.8M10 3.1v9.8',
    search:  'M7.1 12.2a5.1 5.1 0 1 0 0-10.2 5.1 5.1 0 0 0 0 10.2ZM10.8 10.8 14 14',
    close:   'M4.2 4.2 11.8 11.8M11.8 4.2 4.2 11.8',
    filter:'M2 3.4h12M4.4 8h7.2M6.6 12.6h2.8',
    bookmark:'M4.2 2.6h7.6v11l-3.8-2.5-3.8 2.5z',
    bookmarkOn:'M4.2 2.6h7.6v11l-3.8-2.5-3.8 2.5z',
    send:    'M14 2 7.2 8.8M14 2 9.7 14.2 7.2 8.8 1.8 6.3z',
    plus:    'M8 3.4v9.2M3.4 8h9.2',
    minus:   'M3.4 8h9.2',
    check:   'M3.4 8.3 6.5 11.4 12.6 5.2',
    /* A clock running backwards: the arrow returns anticlockwise to the
       dial. It is the history mark everywhere else, which is why it beats
       a second broadcast mast with a number on it. */
    history: 'M2.2 8a5.8 5.8 0 1 0 1.9-4.3M2.1 2.4v3.2h3.2M8 5.1V8l2.2 1.5',
    /* A mast throwing waves, not a paper plane (2026-12-11, Pradeep). The
       plane is mail: one message to one recipient. This goes out over a
       WhatsApp group to a room of radio presenters, which is a broadcast,
       and the icon should say the same thing the button does. */
    broadcast: 'M8 9.1a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM8 9.1 6.4 14.2h3.2z' +
               'M5.1 4.7a4 4 0 0 0 0 6.2M10.9 4.7a4 4 0 0 1 0 6.2' +
               'M3 2.6a7 7 0 0 0 0 10.4M13 2.6a7 7 0 0 1 0 10.4'
  };

  function icon(name, tier, opts) {
    var o = opts || {};
    var px = SIZES[tier || 'standard'];
    var extra = name === 'copy'
      ? '<rect x="5.3" y="5.3" width="8.2" height="8.2" rx="1.4" stroke="currentColor" stroke-width="1.5" fill="none"/>'
      : '';
    var circle = name === 'sun'
      ? '<circle cx="8" cy="8" r="3.2" stroke="currentColor" stroke-width="1.5" fill="none"/>'
      : '';
    return '<svg width="' + px + '" height="' + px + '" viewBox="0 0 16 16" fill="none"' +
           (o.label ? ' role="img" aria-label="' + esc(o.label) + '"' : ' aria-hidden="true"') +
           '>' + extra + circle +
           '<path d="' + PATHS[name] + '" stroke="currentColor" stroke-width="1.5"' +
           ' stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  /* ---- The one broadcast button ------------------------------------------
     (2026-12-13, Pradeep: "make the button consistent and a shared component
     instead of both hardcoded differently".) The reading drawer and the push
     sheet each commit the same act, and each had written its own: the drawer
     said "Broadcast to WhatsApp" with the mast icon, the sheet said
     "Broadcast" with a WhatsApp mark. Two labels and two icons for one act,
     drifting the way hand-rolled pairs always do, and the drawer DROPPED
     "to WhatsApp" exactly when it changed to "Broadcast again", so the one
     press that most needed its destination spelled out was the one that
     lost it.

     The mast, not the WhatsApp mark. The icon says what the button DOES and
     the words say where it goes; a logo in the glyph slot says the
     destination twice and the act not at all. The bubble glyph added
     earlier today goes with it rather than sitting unused, which is the
     same dead-code trap as the workshop chart.

     SENT state is part of the label, not a separate button. A second press
     sends a second message to the same group, and "Broadcast" on a reading
     already on air invites exactly that by looking untouched. */
  function broadcastButton(o) {
    o = o || {};
    return button({
      label: o.sent ? 'Broadcast again to WhatsApp' : 'Broadcast to WhatsApp',
      icon: 'broadcast',
      size: o.size || 'md',
      variant: 'primary',
      data: o.data
    });
  }

  /* ---- Button ------------------------------------------------------------
     size: lg 36 | md 32 | sm 28. There is no fourth tier.
     variant: primary | secondary | ghost | link | link-accent               */

  function button(o) {
    o = o || {};
    var size = o.size || 'md';
    var inner = (o.icon
                  ? icon(o.icon, o.iconSize || (size === 'sm' ? 'micro' : 'compact'))
                  : '') +
                (o.label ? '<span>' + esc(o.label) + '</span>' : '') +
                /* How many are on, in the button, so the panel can stay shut
                   and still say that it is filtering. */
                (o.count ? '<span class="dsBtnCount">' + esc(o.count) + '</span>' : '');
    return '<button type="button" class="dsBtn' + (o.className ? ' ' + o.className : '') + '"' +
           attrs({
             'data-variant': o.variant || 'secondary',
             'data-size': size,
             'data-icon-only': o.label ? null : 'true',
             'aria-pressed': o.pressed === undefined ? null : String(o.pressed),
             'aria-label': o.ariaLabel,
             'aria-controls': o.controls,
             'aria-expanded': o.expanded === undefined ? null : String(o.expanded),
             'title': o.title,
             'id': o.id,
             'disabled': o.disabled ? 'disabled' : null
           }) + Object.keys(o.data || {}).map(function (k) {
             return ' data-' + k + '="' + esc(o.data[k]) + '"';
           }).join('') + '>' + inner + '</button>';
  }

  /* ---- Chip --------------------------------------------------------------
     Passive metadata. sm 20 | md 24 | lg 32 (banner rows only). Label is
     12px regular at every tier; the ramp buys height, not type size.        */

  function chip(o) {
    o = o || {};
    return '<span class="dsChip"' + attrs({
      'data-tone': o.tone || 'neutral',
      'data-size': o.size || 'sm',
      'data-pressable': o.onClick ? 'true' : null,
      'role': o.onClick ? 'button' : null,
      'tabindex': o.onClick ? '0' : null,
      'aria-pressed': o.onClick ? String(!!o.selected) : null
    }) + Object.keys(o.data || {}).map(function (k) {
      return ' data-' + k + '=\"' + esc(o.data[k]) + '\"';
    }).join('') + '>' + esc(o.label) +
      (o.count !== undefined ? '<span class="dsChipCount">' + esc(o.count) + '</span>' : '') +
      /* A picked filter drops its border and takes the selection tint plus an
         x, which is what says "press again to remove". Never a solid fill:
         picking a filter is not a primary action. */
      (o.onClick && o.selected ? '<span class="dsChipX" aria-hidden=\"true\">' + xGlyph() + '</span>' : '') +
      '</span>';
  }

  function xGlyph() {
    return '<svg width=\"12\" height=\"12\" viewBox=\"0 0 16 16\" fill=\"none\" aria-hidden=\"true\">' +
           '<path d=\"M4.4 4.4 11.6 11.6M11.6 4.4 4.4 11.6\" stroke=\"currentColor\" ' +
           'stroke-width=\"1.7\" stroke-linecap=\"round\"/></svg>';
  }

  /* ---- Count badge -------------------------------------------------------
     Counts and people only. Never hand-rolled, never nested inside a chip.  */

  function badge(n) {
    return '<span class="dsBadge">' + esc(n) + '</span>';
  }

  /* ---- Attention marks ---------------------------------------------------
     unread: something new to read, clears when opened.
     pin:    a standing condition, clears never.
     The mark trails its label.                                              */

  function mark(kind) {
    return '<span class="dsMark" data-kind="' + esc(kind) + '" aria-hidden="true"></span>';
  }

  function pin(label) {
    return '<span class="dsPin" role="img" aria-label="' + esc(label || 'Standing reading') + '">' +
           icon('pin', 'micro') + '</span>';
  }

  /* ---- Level meter -------------------------------------------------------
     Four segments filled to the reading, so nine districts compare down a
     column without reading nine words.                                      */

  function meter(tone, filled) {
    var seg = '';
    for (var i = 0; i < 4; i++) {
      seg += '<i' + (i < filled ? ' data-on="true"' : '') + '></i>';
    }
    return '<span class="dsMeter" data-tone="' + esc(tone) + '" aria-hidden="true">' + seg + '</span>';
  }

  /* ---- Stat --------------------------------------------------------------
     A figure never ships without its source. The script cites every number
     inline; a tile that drops the citation is less honest than the script.  */

  function stat(o) {
    return '<div class="dsStat">' +
           '<span class="dsStatValue">' + esc(o.value) + '</span>' +
           '<span class="dsStatLabel">' + esc(o.label) + '</span>' +
           (o.cite ? '<span class="dsStatCite">' + esc(o.cite) + '</span>' : '') +
           '</div>';
  }

  /* ---- Card --------------------------------------------------------------
     An expandable card is a TRIGGER and a PANEL as siblings inside the card,
     never an action nested in the trigger. Nesting one interactive control
     inside another is invalid HTML: the parser closes the outer button and
     the card breaks open.                                                   */

  function card(o) {
    o = o || {};
    return '<article class="dsCard' + (o.className ? ' ' + o.className : '') + '"' +
           attrs({ 'id': o.id }) +
           Object.keys(o.data || {}).map(function (k) {
             return ' data-' + k + '="' + esc(o.data[k]) + '"';
           }).join('') +
           (o.style ? ' style="' + esc(o.style) + '"' : '') +
           '>' + (o.children || '') + '</article>';
  }

  function segmented(buttons) {
    return '<div class="dsSeg" role="group">' + buttons.join('') + '</div>';
  }

  function toolbar(children) {
    return '<div class="dsToolbar">' + children.join('') + '</div>';
  }

  /* ---- Disclosure ---------------------------------------------------------
     A header you press and a panel it opens, as SIBLINGS. This is the only
     way to build one, which is what makes "no nested interactive elements"
     structurally true rather than a thing to remember: the action lives in
     the panel, so it is never inside the trigger.

     Nesting a button in a button is invalid HTML. The parser closes the outer
     one at the inner tag, the card breaks open, and the action escapes it.  */

  function disclosure(o) {
    var panelId = 'panel-' + o.id;
    return '<button type="button" class="dsTrigger" aria-expanded="false"' +
             ' aria-controls="' + esc(panelId) + '">' + (o.head || '') + '</button>' +
           '<div class="dsPanel" id="' + esc(panelId) + '" hidden>' + (o.panel || '') + '</div>';
  }

  /* ---- Nav row ------------------------------------------------------------
     A sidebar row goes somewhere, so its label is link text and its selected
     state is the 8% terracotta wash, never a raised tile or a grey step.
     Written as --nav-selected-*, so one edit reaches every sidebar.        */

  function navItem(o) {
    return '<button type="button" class="dsNavItem"' + attrs({
      'aria-current': o.current ? 'true' : 'false',
      'data-key': o.key
    }) + '><span class="dsNavName">' + esc(o.name) + '</span>' +
      (o.meta ? '<span class="dsNavMeta">' + esc(o.meta) + '</span>' : '') +
      '</button>';
  }

  /* ---- Definition row -----------------------------------------------------
     A glossary term and what it means. Two stacked lines, so it takes the
     reading tier, not the single-line tier.                                */

  function defRow(o) {
    return '<div class="dsDef"' + attrs({ 'data-entry': o.key }) + '>' +
           '<dt class="dsDefTerm">' + esc(o.term) + '</dt>' +
           '<dd class="dsDefBody">' + esc(o.body) + '</dd></div>';
  }

  /* ---- Fact row -----------------------------------------------------------
     A labelled figure with its note. Same shape as the metadata row in the
     portal's inspector: label above, value, then the source line.          */

  function factRow(o) {
    return '<div class="dsFact">' +
           '<span class="dsFactKey">' + esc(o.k) + '</span>' +
           '<span class="dsFactValue">' + esc(o.v) + '</span>' +
           '<span class="dsFactNote">' + esc(o.n) + '</span></div>';
  }


  /* ---- Scrubber -----------------------------------------------------------
     One control bound to every channel on the screen: ground, headline,
     reading and the standing list all move from this. It is a native range,
     so it tracks a finger exactly and a keyboard works for free.

     Direct manipulation never overshoots. The spring curve belongs to things
     that ARRIVE; a scrubber settles on an ease-out, because a thumb that
     bounces past where the thumb was put reads as the control fighting back.
     The thumb takes --radius-control, not the pill: it is a small rectangle
     you press like any other.                                              */

  function scrubber(o) {
    o = o || {};
    var ticks = (o.ticks || []).map(function (t, i) {
      return '<span class="dsScrubTick"' +
             (i === o.value ? ' data-on="true"' : '') +
             (o.dim && o.dim.indexOf(i) > -1 ? ' data-dim="true"' : '') +
             '>' + esc(t) + '</span>';
    }).join('');
    return '<div class="dsScrub">' +
             '<input type="range" class="dsScrubInput"' + attrs({
               'id': o.id,
               'min': '0',
               'max': String(o.max),
               'step': '1',
               'value': String(o.value),
               'aria-label': o.ariaLabel || 'Scrub the season',
               'aria-valuetext': o.valueText
             }) + '>' +
             '<div class="dsScrubRail" aria-hidden="true">' + ticks + '</div>' +
           '</div>';
  }

  /* ---- Category glyphs ---------------------------------------------------
     One glyph per alert category. The glyph says WHAT KIND; the tint around
     it says HOW BAD; the label beside it says WHERE. Three channels, three
     jobs, so no category needs a colour of its own and the status hues keep
     meaning what they mean.

     Parts carrying a `catMove` class are the ones the stylesheet animates.
     They are drawn as separate elements for that reason only.              */

  /* ---- Category glyphs ---------------------------------------------------
     A glyph names the CONDITION, not the weather. The first cut drew a plain
     sun for drought, a steaming bowl for malnutrition and a heart for a
     treatment caseload, so every bad reading wore a pleasant picture. Each
     glyph here carries the part that makes it bad: cracked ground under the
     sun, an empty bowl, a wilted stem, a pulse through the heart.

     Rain is two opposite signals and they do NOT share a glyph. `rain` is rain
     arriving; `norain` is rain failing or late. One icon for both is why the
     board showed falling drops beside "rains running late".               */

  var CAT_ICONS = {
    /* Drought. Sun over split ground. The ground is the alert; the sun alone
       is a forecast for a nice day. */
    dry: '<g stroke="var(--ic-sun)" stroke-width="1.45" stroke-linecap="round">' +
         '<g class="catMove" data-d="ray"><path d="M8 .7v1.5M3.2 2.1l1.05 1.05M12.8 2.1l-1.05 1.05' +
         'M.9 6.1h1.5M13.6 6.1h1.5"/></g></g>' +
         '<circle cx="8" cy="5.3" r="2.45" fill="var(--ic-sun-core)" stroke="var(--ic-sun)" ' +
         'stroke-width="1.3"/>' +
         '<path d="M1 11.5c2.3-.85 4.2-1.2 7-1.2s4.7.35 7 1.2v3.6H1Z" fill="var(--ic-earth)"/>' +
         '<path class="catMove" data-d="crack" d="M4.4 10.5l.5 1.6-.9 1.5.6 1.5M11.5 10.5l-.55 1.7.85 1.4' +
         'M8 10.4l.45 1.4-.75 1.2" stroke="var(--ic-earth-crack)" stroke-width="1.05" ' +
         'stroke-linecap="round" stroke-linejoin="round" fill="none"/>',

    /* Rain arriving. A loaded dark cloud with heavy drops. */
    rain: '<path d="M4.5 9.9a2.55 2.55 0 0 1 .25-5.1 3.4 3.4 0 0 1 6.5.6 2.4 2.4 0 0 1-.5 4.5Z" ' +
          'fill="var(--ic-cloud-dark)"/>' +
          '<g stroke="var(--ic-drop)" stroke-width="1.9" stroke-linecap="round">' +
          '<path class="catMove" data-d="0" d="M5.3 11.5v2"/>' +
          '<path class="catMove" data-d="1" d="M8 11.9v2.3"/>' +
          '<path class="catMove" data-d="2" d="M10.7 11.5v2"/></g>',

    /* Rain failing or late. The same cloud, emptied and struck through. No
       drops at all, because drawing drops beside "the rains are late" is the
       board telling the reader the opposite of the reading. */
    /* The drops are drawn and then struck out, which says the rain was
       expected and has not come. A full-box diagonal was tried first and read
       as a prohibition sign - "no clouds allowed" - so the stroke now crosses
       only the drops. */
    norain: '<path d="M4.5 9.6a2.55 2.55 0 0 1 .25-5.1 3.4 3.4 0 0 1 6.5.6 2.4 2.4 0 0 1-.5 4.5Z" ' +
            'fill="none" stroke="var(--ic-cloud-dark)" stroke-width="1.45" stroke-linejoin="round"/>' +
            '<g stroke="var(--ic-slash)" stroke-width="1.5" stroke-linecap="round" opacity="0.45">' +
            '<path d="M5.4 11.2v1.5M8 11.5v1.7M10.6 11.2v1.5"/></g>' +
            '<path d="M3.9 14.3 12.1 10.5" stroke="var(--ic-earth-crack)" stroke-width="1.5" ' +
            'stroke-linecap="round"/>',

    /* Crops. A wilting stem with one leaf already on the ground. */
    crop: '<path d="M7.3 14.3c0-3.9.45-6.3 2-8.2" stroke="var(--ic-stem)" stroke-width="1.5" ' +
          'fill="none" stroke-linecap="round"/>' +
          '<path class="catMove" data-d="leaf-l" d="M7.5 9.4C5.3 10.2 3.7 9.3 3 7.1c2.3-.8 3.9.1 4.5 2.3Z" ' +
          'fill="var(--ic-wilt)"/>' +
          '<path class="catMove" data-d="leaf-r" d="M9.4 6.2c1.9-1.45 2.1-3.3 1-5.2-1.9 1.45-2.1 3.3-1 5.2Z" ' +
          'fill="var(--ic-wilt)"/>' +
          '<path d="M11 14.2c1.7-.2 2.6-1.05 2.8-2.6-1.7.2-2.6 1.05-2.8 2.6Z" fill="var(--ic-wilt-dry)"/>',

    /* Food. An empty bowl with a SPOON standing in it (2026-12-12,
       Pradeep: "it represents some food or something, but actual icon is
       different").

       The line under the old bowl was meant as a table edge and read as a
       SAUCER, so a half-disc above a line became a cup on a saucer and the
       hunger category looked like a cafe. The line is gone and a spoon
       takes its place: a spoon is eating and never drinking, so the shape
       cannot be read as a cup at any size. The bowl stays EMPTY, as it has
       been since 2026-12-08 - this category's readings are 673,000 people
       in crisis hunger, and a bowl with food drawn in it says the opposite
       of what the row says. */
    food: '<path d="M1.9 8.3h12.2a6.1 6.1 0 0 1-12.2 0Z" fill="none" stroke="var(--ic-bowl)" ' +
          'stroke-width="1.5" stroke-linejoin="round"/>' +
          '<path d="M11.55 9.2 12.95 4.6" stroke="var(--ic-steam)" stroke-width="1.35" ' +
          'stroke-linecap="round"/>' +
          '<ellipse cx="13.3" cy="3.05" rx="1.15" ry="1.6" transform="rotate(17 13.3 3.05)" ' +
          'fill="var(--ic-steam)"/>',

    /* Health. A caseload, not affection: the pulse is what makes it clinical. */
    health: '<path d="M8 13.6 3.1 8.8a2.95 2.95 0 0 1 4.2-4.15l.7.7.7-.7A2.95 2.95 0 0 1 12.9 8.8Z" ' +
            'fill="var(--ic-heart)"/>' +
            '<path class="catMove" data-d="beat" d="M3.9 8.9h1.9l1-2 1.5 3.5 1-1.5h1.8" ' +
            'stroke="var(--ic-pulse)" stroke-width="1.25" fill="none" stroke-linecap="round" ' +
            'stroke-linejoin="round"/>',

    /* Response. A relief box, marked. */
    aid: '<path d="M2.3 5.7h11.4v8H2.3z" fill="var(--ic-box)"/>' +
         '<path d="M2.3 5.7 3.9 2.5h8.2l1.6 3.2Z" fill="var(--ic-box-band)"/>' +
         '<path class="catMove" data-d="band" d="M8 7.7v4M6 9.7h4" stroke="var(--ic-box-cross)" ' +
         'stroke-width="1.5" stroke-linecap="round"/>',

    /* Season. The ocean signal, so a blue globe with a moving swell. */
    season: '<circle cx="8" cy="8" r="6.1" fill="var(--ic-globe)"/>' +
            '<path class="catMove" data-d="wave" d="M2.3 9c1.35-1.35 2.8-1.35 4.15 0s2.8 1.35 4.15 0 ' +
            '2.1-.95 2.9 0" stroke="var(--ic-wave)" stroke-width="1.5" fill="none" stroke-linecap="round"/>',

    gap: '<circle cx="8" cy="8" r="6.1" fill="none" stroke="var(--ic-gap)" stroke-width="1.5"/>' +
         '<path d="M6.3 6.4a1.8 1.8 0 1 1 2.4 1.7l-.7.45v.95" stroke="var(--ic-gap)" ' +
         'stroke-width="1.5" stroke-linecap="round" fill="none"/>' +
         '<circle cx="8" cy="11.4" r="0.85" fill="var(--ic-gap)"/>',

    /* Heat. A thermometer, not a second sun: the board already spends the sun
       on drought, and two yellow discs in one column tell nobody anything. */
    heat: '<path d="M6.2 9.7V3.5a1.8 1.8 0 0 1 3.6 0v6.2a3.1 3.1 0 1 1-3.6 0Z" fill="none" ' +
          'stroke="var(--ic-heat)" stroke-width="1.45" stroke-linejoin="round"/>' +
          '<circle cx="8" cy="11.9" r="1.85" fill="var(--ic-heat)"/>' +
          '<path class="catMove" data-d="merc" d="M8 10.2V5.6" stroke="var(--ic-heat)" ' +
          'stroke-width="1.6" stroke-linecap="round"/>',

    /* Water. A drop carrying a warning, not a tap running clean. */
    water: '<path d="M8 1.7c3.05 3.45 4.6 5.8 4.6 7.7a4.6 4.6 0 1 1-9.2 0c0-1.9 1.55-4.25 4.6-7.7Z" ' +
           'fill="var(--ic-drop)"/>' +
           '<path d="M8 6.5v3.1" stroke="var(--ic-drop-ink)" stroke-width="1.45" stroke-linecap="round"/>' +
           '<circle cx="8" cy="11.8" r="0.85" fill="var(--ic-drop-ink)"/>',

    /* Livestock and pasture. Dry tufts on bare ground. */
    /* One tuft, every blade rooted at the same point. Blades rooted at
       different points along the ground drew three separate curves that read
       as mountains, not grass. */
    stock: '<g class="catMove" data-d="sway" stroke="var(--ic-grass)" stroke-width="1.5" fill="none" ' +
           'stroke-linecap="round">' +
           '<path d="M8 13.6V6.1"/>' +
           '<path d="M8 13.6C7.5 10.4 6 8.5 3.6 7.5"/>' +
           '<path d="M8 13.6c.5-3.2 2-5.1 4.4-6.1"/></g>' +
           '<path d="M1.8 14.3h12.4" stroke="var(--ic-earth)" stroke-width="1.7" stroke-linecap="round"/>',

    /* Pasture is a FIELD: three short tufts along the ground, against
       stock's single tall plant on the same earth line. They share the
       grass token on purpose, because they are the same material; what
       separates them is one animal's feed against the whole range
       (2026-12-14, Gordon Mwesigwa asked for pasture as a filter). */
    pasture: '<g class="catMove" data-d="sway" stroke="var(--ic-grass)" stroke-width="1.5" ' +
             'fill="none" stroke-linecap="round">' +
             '<path d="M4.1 14.2c-.9-1.2-1.2-2.3-.8-3.4"/>' +
             '<path d="M4.1 14.2c.7-1.2.9-2.2.6-3.1"/>' +
             '<path d="M8 14.2c-1-1.7-1.3-3.1-.8-4.5"/>' +
             '<path d="M8 14.2c.9-1.7 1.2-3.1.8-4.5"/>' +
             '<path d="M11.9 14.2c-.9-1.2-1.2-2.3-.8-3.4"/>' +
             '<path d="M11.9 14.2c.7-1.2.9-2.2.6-3.1"/></g>' +
             '<path d="M1.8 14.3h12.4" stroke="var(--ic-earth)" stroke-width="1.7" ' +
             'stroke-linecap="round"/>',

    /* Kept for the night and cloud states a forecast feed will bring. */
    moon: '<path d="M13.4 9.7A6 6 0 0 1 6.3 2.6a6 6 0 1 0 7.1 7.1Z" fill="var(--ic-moon)"/>',
    cloud: '<path d="M4.6 11.4a2.75 2.75 0 0 1 .3-5.5 3.6 3.6 0 0 1 6.9.65 2.55 2.55 0 0 1-.55 4.85Z" ' +
           'fill="var(--ic-cloud-edge)" stroke="var(--ic-cloud-dark)" stroke-width="1.3" ' +
           'stroke-linejoin="round"/>',
    cloudDark: '<path d="M4.6 11.4a2.75 2.75 0 0 1 .3-5.5 3.6 3.6 0 0 1 6.9.65 2.55 2.55 0 0 1-.55 4.85Z" ' +
               'fill="var(--ic-cloud-dark)"/>'
  };

  function catIcon(cat, px) {
    var body = CAT_ICONS[cat] || CAT_ICONS.gap;
    return '<svg class="catGlyph" data-cat="' + esc(cat) + '" width="' + (px || 16) +
           '" height="' + (px || 16) + '" viewBox="0 0 16 16" fill="none"' +
           ' stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
           body + '</svg>';
  }

  /* ---- Severity marks ----------------------------------------------------
     These replaced the words "Moderate", "Warning", "Mild", "Noted". A
     presenter scanning thirteen rows reads a shape before a word, and these
     are shapes the world already agrees on.

     Every tone differs by SHAPE as well as colour, never by colour alone.
     Two amber triangles that differ only in saturation are one mark to a
     colour-blind reader and one mark again on a screen in direct sun, which
     is the room this board is for. Octagon for stop, triangle for caution,
     circle for everything that is not an alarm.

     The word is not lost: it rides on aria-label and title, so a screen
     reader and a hover still say "Moderate".                              */

  var SEV_ICONS = {
    /* Stop. The one shape nobody has to be taught. */
    moderate:
      '<path d="M5.45 1.1h5.1L14.9 5.45v5.1L10.55 14.9h-5.1L1.1 10.55v-5.1Z" ' +
        'fill="var(--sev-danger)"/>' +
      '<path d="M8 4.5v4.1" stroke="var(--sev-mark)" stroke-width="1.7" ' +
        'stroke-linecap="round"/>' +
      '<circle cx="8" cy="11.3" r="1" fill="var(--sev-mark)"/>',

    /* Caution. The road sign, with a dark mark because white will not hold
       on amber. */
    warning:
      '<path d="M8 1.5 15 14.2a.9.9 0 0 1-.8 1.3H1.8a.9.9 0 0 1-.8-1.3Z" ' +
        'fill="var(--sev-warn)" stroke="var(--sev-warn)" stroke-width="1.1" ' +
        'stroke-linejoin="round"/>' +
      '<path d="M8 6.2v3.4" stroke="var(--sev-mark-dark)" stroke-width="1.6" ' +
        'stroke-linecap="round"/>' +
      '<circle cx="8" cy="12.1" r=".95" fill="var(--sev-mark-dark)"/>',

    /* Low. A circle, not a third triangle: it is a note on the condition,
       not an alarm about it. */
    mild:
      '<circle cx="8" cy="8" r="6.8" fill="var(--sev-mild)"/>' +
      '<path d="M8 4.5v3.9" stroke="var(--sev-mark-dark)" stroke-width="1.6" ' +
        'stroke-linecap="round"/>' +
      '<circle cx="8" cy="11.1" r=".95" fill="var(--sev-mark-dark)"/>',

    /* Fine. A tick, which is the only mark that reads as "nothing to do". */
    normal:
      '<circle cx="8" cy="8" r="6.8" fill="var(--sev-ok)"/>' +
      '<path d="M4.9 8.3 6.9 10.4 11.2 5.9" fill="none" stroke="var(--sev-mark)" ' +
        'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',

    /* Noted. Context the presenter should carry, not a condition. */
    info:
      '<circle cx="8" cy="8" r="6.8" fill="var(--sev-info)"/>' +
      '<circle cx="8" cy="5" r="1" fill="var(--sev-mark)"/>' +
      '<path d="M8 7.3v4.1" stroke="var(--sev-mark)" stroke-width="1.7" ' +
        'stroke-linecap="round"/>',

    /* No reading. Grey and a question: the absence of data is itself worth
       saying, and it must not look like "fine". */
    unstated:
      '<circle cx="8" cy="8" r="6.8" fill="var(--sev-none)"/>' +
      '<path d="M5.9 6.2a2.15 2.15 0 1 1 2.6 2.1v1.1" fill="none" ' +
        'stroke="var(--sev-mark)" stroke-width="1.6" stroke-linecap="round" ' +
        'stroke-linejoin="round"/>' +
      '<circle cx="8.35" cy="11.6" r=".95" fill="var(--sev-mark)"/>'
  };

  function sevIcon(tone, label, px) {
    var body = SEV_ICONS[tone] || SEV_ICONS.unstated;
    return '<span class="xrAlertSev"' + attrs({
      'data-tone': tone || 'info',
      'role': 'img',
      'aria-label': label || tone,
      'title': label || tone
    }) + '>' +
      '<svg width="' + (px || 20) + '" height="' + (px || 20) + '" viewBox="0 0 16 16" ' +
        'fill="none" aria-hidden="true">' + body + '</svg>' +
    '</span>';
  }

  /* ---- Category, badged with severity -----------------------------------

     ONE drawing, used by the rail row and by the map pin, which is the
     whole point of it (2026-12-14, Pradeep). Before this the two disagreed:
     a row showed a severity mark and the pin at the same reading showed a
     category glyph, so the list and the map were two different pictures of
     one set of facts and nothing matched across the gap. A presenter
     working from the rail could not find the thing on the map.

     Which picture wins was argued twice before and both answers were half
     right. Category alone loses how bad it is. Severity alone loses the
     subject, and the counter-argument on 2026-12-13 was that the row says
     its subject in words one line down, so the glyph was repeating a label.
     True for the ROW. Never true for the PIN, which has no room for words
     at all, so the map had to carry both in one mark regardless.

     Docker's corner badge settles it without choosing: the subject is the
     icon, how bad it is rides on the corner. Nothing is dropped, the row
     and the pin are the same object, and the badge is small enough that the
     category still reads first, which is the right reading order for a
     glyph sitting beside a headline that already states the severity word.

     The badge carries the severity SHAPE, not just a colour: octagon,
     triangle, circle, exactly as the standalone mark does, so it survives
     a colour-blind reader and a screen in direct sun. */
  function catSev(o) {
    o = o || {};
    var px = o.px || 28;
    var box = o.box || px;
    /* Sized off the SLOT, not the glyph. The badge sits on the corner of
       the thing the reader sees as the object (on a pin, the circle), so a
       badge measured against the glyph inside it comes out too small to
       read a shape in. Half the slot (2026-12-14, Pradeep: "make sure the
       severity icons are bigger"): at 0.40 the octagon and the triangle
       were the same blob at arm's length from a shop-floor screen, and
       the shape is the half of this mark that survives colour blindness. */
    var badge = Math.max(14, Math.round(box * 0.50));
    /* The pair is ONE image to a screen reader, never two: two labels read
       as two things in a place a sighted reader sees one. And where the
       mark sits inside a control that already names the reading in full,
       as it does on a pin, it says nothing at all rather than announcing a
       shorter, worse version of the label above it. */
    var says = [o.catLabel, o.toneLabel].filter(Boolean).join(', ');
    return '<span class="xrCatSev"' + attrs({
      'data-tone': o.tone || 'info',
      'data-cat': o.cat || 'gap',
      'style': '--catsev: ' + px + 'px; --catsev-badge: ' + badge + 'px' +
               '; --catsev-box: ' + box + 'px',
      'role': says ? 'img' : null,
      'aria-hidden': says ? null : 'true',
      'aria-label': says || null,
      'title': says || null
    }) + '>' +
      catIcon(o.cat, px) +
      '<span class="xrCatSevBadge" aria-hidden="true">' +
        sevIcon(o.tone, null, badge) +
      '</span>' +
    '</span>';
  }

  /* ---- Slider ------------------------------------------------------------
     A continuous value you DRAG, which no other primitive here covers: the
     segmented switch picks one of a few, the stepper moves one unit at a
     time. Built here rather than in the board so the next one that needs a
     slider has one, which is the same reason catIcon and sevIcon live here.

     `vertical` turns it on its side with writing-mode, not a rotate(): a
     rotated range input keeps arrow keys mapped to the screen's old axis,
     so Up would lower the value. */
  function slider(o) {
    o = o || {};
    return '<input type="range"' + attrs({
      'class': 'xrSlider' + (o.vertical ? ' xrSlider--v' : '') + (o.cls ? ' ' + o.cls : ''),
      'id': o.id || null,
      'min': String(o.min == null ? 0 : o.min),
      'max': String(o.max == null ? 100 : o.max),
      'step': String(o.step == null ? 1 : o.step),
      'value': String(o.value == null ? 0 : o.value),
      'aria-label': o.label || null,
      'aria-orientation': o.vertical ? 'vertical' : null
    }) + '>';
  }

  /* ---- Alert row ---------------------------------------------------------
     The thing the whole screen is made of. Reading order is the one Pradeep
     asked for: the glyph (category) and the place, then what is true, then
     where it came from. A source line is not decoration here; an alert a
     presenter cannot attribute is one they should not read out.            */

  /* ---- Map pin -----------------------------------------------------------
     36px, on the control ladder, with the 44x44 boundary the stylesheet
     gives it. It is pressable because the map is how you pick a district.  */

  function mapPin(o) {
    o = o || {};
    return '<button type="button" class="xrPin"' + attrs({
      'data-tone': o.tone || 'unstated',
      'data-cat': o.cat || 'gap',
      'data-zone': o.zone,
      /* Which reading this circle IS. The panel that opens from a pin shows
         that reading alone, so the circle has to carry its identity, not
         just its district: before this, pressing any one of Kotido's three
         opened all three and the pin you pressed told you nothing. */
      'data-key': o.rkey || null,
      'data-live': o.live ? 'true' : null,
      'aria-pressed': String(!!o.on),
      'aria-label': o.ariaLabel,
      'style': (o.floating ? '' : 'left:' + o.x + '%;top:' + o.y + '%') +
               (o.delay ? ';--in-delay:' + o.delay + 'ms' : '') +
               ';--dx:' + (o.dx || 0) + 'px;--dy:' + (o.dy || 0) + 'px'
    }) + '>' +
      /* The radar. Three rings leave the circle on a stagger, which is what
         says "this one just arrived" without moving the pin itself: a pin
         that jumps is a pin you cannot aim at. Drawn only for a live
         reading, so a quiet map stays still. */
      (o.live ? '<span class="xrPinRadar" aria-hidden="true"></span>' : '') +
      /* The pin's own aria-label already says the district, the category and
         the severity in words, so the mark inside it is decorative here and
         must not announce a second, shorter version of the same thing. */
      /* 32, not 36. The pin is 36px BORDER-BOX with a 2px border, so its
         content box is 32: a 36px mark inside it overflows right and down
         rather than centring, which put every glyph 2px off centre in its
         circle (measured 2026-12-14). The badge still lands on the
         circle's corner, because 32px is exactly where the ring is. */
      catSev({ cat: o.cat, tone: o.tone, px: 20, box: 32 }) +
    '</button>';
  }

  /* Every reading standing in a district gets its OWN circle, set a little
     apart, the way Citizen draws one pin per incident. The earlier version
     packed the glyphs into a single wide pill, which read as one object
     with three pictures in it rather than as three things happening in one
     place; before that it was one glyph and a "3", which said how many
     without saying what.

     They share a district centroid rather than having real coordinates, so
     the spread is drawn, not measured: a pair sits side by side, three or
     more ride a flattened orbit starting at the top. The flattening keeps
     the group wider than it is tall, which leaves the name label clear and
     stops a tall stack reaching into the district above. */

  function pinSpread(n) {
    if (n <= 1) return [[0, 0]];
    if (n === 2) return [[-21, -4], [21, 4]];
    var r = 26, out = [], i;
    for (i = 0; i < n; i++) {
      var a = (-90 + i * (360 / n)) * Math.PI / 180;
      out.push([Math.cos(a) * r, Math.sin(a) * r * 0.78]);
    }
    return out;
  }

  function mapPinGroup(o) {
    o = o || {};
    var all = o.readings || [];
    /* A district with nothing standing gets its NAME and no circle
       (2026-12-13, Pradeep). A circle is a reading, so drawing one over a
       district nobody has measured promised a card that had nothing in it.
       The name stays: a map missing two of its nine district names is a
       worse map than one with two quiet districts. */
    if (!all.length) {
      return '<span class="xrPinGroup xrPinGroup--quiet">' +
        '<span class="xrPinName" style="--name-y:0px">' + esc(o.name) + '</span>' +
      '</span>';
    }
    /* COLLAPSED: the district stands as one circle (2026-12-13). Below home
       zoom the spread is what crowds the map, and a fan of three circles
       around a district that is 12px wide is not three readings, it is a
       smudge. The circle keeps the district's WORST reading, because that
       is the one a presenter must not miss, and the count says how many
       more are behind it. `all` arrives sorted, worst first. */
    var list = o.collapsed ? [all[0]] : all;
    var at = pinSpread(list.length);
    var low = Math.max.apply(null, at.map(function (p) { return p[1]; }));
    var behind = o.collapsed ? all.length : 0;
    return '<span class="xrPinGroup"' +
        attrs({ 'data-collapsed': o.collapsed ? 'true' : null }) + '>' +
      list.map(function (rd, i) {
        return mapPin({
          zone: o.zone, cat: rd.cat, tone: rd.tone, live: rd.live,
          rkey: o.collapsed ? null : rd.key,
          /* With a reading open, only ITS circle is pressed. onKey is the
             open one; without it the whole group follows o.on. */
          on: o.onKey ? (rd.key === o.onKey) : !!o.on,
          floating: true,
          delay: (o.delay || 0) + i * 45,
          dx: at[i][0], dy: at[i][1],
          ariaLabel: o.collapsed
            ? o.name + ', ' + (all.length === 1
                ? (rd.catLabel || rd.cat)
                : all.length + ' readings')
            : o.name + ', ' + (rd.catLabel || rd.cat)
        });
      }).join('') +
      (behind > 1
        ? '<span class="xrPinCount" aria-hidden="true">' + behind + '</span>'
        : '') +
      '<span class="xrPinName" style="--name-y:' + Math.round(low + 22) + 'px">' +
        esc(o.name) +
      '</span>' +
    '</span>';
  }

  /* ONE circle standing for several districts whose pins would otherwise be
     drawn on top of each other (2026-12-13). It is not a reading and never
     opens a panel: pressing it zooms until its districts separate, which is
     the only answer a cluster can honestly give. It carries how many PLACES
     are inside it, not how many readings, because at this size the question
     the shape raises is "what is under there", and it carries the worst tone
     among them so a cluster hiding a death toll does not read as calm. */
  function mapCluster(o) {
    o = o || {};
    return '<span class="xrPinGroup">' +
      '<button type="button" class="xrPin xrCluster"' + attrs({
        'data-tone': o.tone || 'unstated',
        'data-zones': (o.zones || []).join(' '),
        'aria-label': o.ariaLabel || ((o.places || 0) + ' districts, zoom in'),
        /* --dy raises the body so the TAIL's tip lands on the group's
           centroid: 18px of half-body plus the 4px the tail reaches past
           it. A pin has no tail and sits centred on its own point. */
        'style': (o.delay ? '--in-delay:' + o.delay + 'ms;' : '') +
                 '--dx:0px;--dy:-22px'
      }) + '>' +
        '<span class="xrClusterN">' + (o.places || 0) + '</span>' +
      '</button>' +
    '</span>';
  }

  /* ---- Disclosure --------------------------------------------------------
     One line standing in for a group of cards. It carries its own count, so
     collapsing never hides how much was collapsed: "7 districts, nothing
     severe" is an answer, where a bare "Show more" is a question.         */

  /* A "show the rest" row, which is NOT the disclosure above: that one is a
     stacked trigger over a panel of detail. This is a list affordance - the
     tail of a list that has more in it. They were both called disclosure(),
     so this one silently shadowed the shared component and nothing could
     reach it. One name, one thing. */

  function moreRow(o) {
    o = o || {};
    return '<div class="xrMore"' + attrs({
      'data-open': String(!!o.open),
      'data-where': o.where || null
    }) + '>' +
      '<button type="button" class="xrMoreBtn"' + attrs({
        'aria-expanded': String(!!o.open),
        'data-act': o.act || 'more'
      }) + '>' +
        '<span class="xrMoreLabel">' + esc(o.label) + '</span>' +
        '<span class="xrMoreChev" aria-hidden="true">' +
          icon('chevron', 'compact') + '</span>' +
      '</button>' +
      '<div class="xrMoreBody"><div class="xrMoreInner">' +
        (o.body || '') +
      '</div></div>' +
    '</div>';
  }

  /* ---- Broadcast section -------------------------------------------------
     A heading and its lines, set as something to READ ALOUD rather than
     scan: wide leading, one idea per paragraph, no chrome inside it. The
     presenter is looking at this while talking.                          */

  function scriptSection(o) {
    o = o || {};
    var lines = (o.lines || []).filter(Boolean);
    if (!lines.length) return '';
    return '<section class="scriptSec"' + attrs({ 'data-kind': o.kind || null }) + '>' +
      '<h3 class="scriptSecH">' + esc(o.heading) + '</h3>' +
      lines.map(function (l) {
        return '<p class="scriptLine">' + esc(l) + '</p>';
      }).join('') +
    '</section>';
  }

  /* A term the draft actually uses, with the guidance that came with it.
     The "On air" half is the station's own wording, not ours. */
  function termCard(o) {
    o = o || {};
    return '<div class="termCard">' +
      '<div class="termWord">' + esc(o.term) + '</div>' +
      '<p class="termSays">' + esc(o.means) + '</p>' +
      (o.onAir ? '<p class="termAir"><span class="termAirTag">On air</span>' +
                 esc(o.onAir) + '</p>' : '') +
    '</div>';
  }

  /* ---- Place card --------------------------------------------------------
     Apple Weather's city row, which is the shape Pradeep asked for on
     2026-12-08: the place, the figure, and the warning line underneath that
     names the first thing wrong and counts the rest ("Beach Hazards Statement
     & 1 More"). The card's own background carries the condition, so a reader
     scanning the rail sees which districts are in trouble before reading a
     word.

     The scene is a layer, not a colour: `data-scene` drives the gradient and
     the drifting layers in board.css, and a file named in SCENE_VIDEO is
     played over it instead. Nothing else about the card changes when real
     footage arrives.                                                      */

  function placeCard(o) {
    o = o || {};
    var more = o.more
      ? ' <em class="xrPlaceMore">and ' + esc(o.more) + ' more</em>'
      : '';
    return '<button type="button" class="xrPlace"' + attrs({
      'data-zone': o.zone,
      'data-scene': o.scene || 'none',
      'data-tone': o.tone || 'unstated',
      'aria-pressed': String(!!o.on),
      'style': o.delay ? '--in-delay:' + o.delay + 'ms' : null
    }) + '>' +
      '<span class="xrPlaceScene"' + (o.video ? ' data-vid="1"' : '') +
      ' aria-hidden="true">' +
        (o.video ? '<video class="xrPlaceVid" muted loop playsinline ' +
                   'preload="auto" src="' + esc(o.video) + '"></video>' : '') +
        '<span class="xrPlaceHaze"></span><span class="xrPlaceHaze2"></span>' +
      '</span>' +
      '<span class="xrPlaceInk">' +
        '<span class="xrPlaceHead">' +
          '<span class="xrPlaceNames">' +
            '<span class="xrPlaceName">' + esc(o.name) + '</span>' +
            '<span class="xrPlaceWhen">' + esc(o.when || '') + '</span>' +
          '</span>' +
          '<span class="xrPlaceFigure">' + esc(String(o.figure)) + '</span>' +
        '</span>' +
        '<span class="xrPlaceFoot">' +
          (o.warn
            ? '<span class="xrPlaceWarn">' + (o.loud ? warnGlyph() : '') +
              '<span>' + esc(o.warn) + more + '</span></span>'
            : '<span class="xrPlaceWarn xrPlaceQuiet"><span>' + esc(o.quiet || 'No reading') + '</span></span>') +
          '<span class="xrPlaceCats" aria-hidden="true">' +
            (o.cats || []).slice(0, 4).map(function (c) { return catIcon(c, 15); }).join('') +
          '</span>' +
        '</span>' +
      '</span></button>';
  }

  function warnGlyph(px) {
    px = px || 13;
    return '<svg class="xrWarnGlyph" width="' + px + '" height="' + px + '" viewBox="0 0 16 16" ' +
           'fill="none" aria-hidden="true">' +
           '<path d="M8 1.9 15 14.2H1Z" fill="currentColor"/>' +
           '<path d="M8 6v3.4" stroke="var(--warn-ink)" stroke-width="1.5" stroke-linecap="round"/>' +
           '<circle cx="8" cy="11.8" r="0.9" fill="var(--warn-ink)"/></svg>';
  }

  /* ---- Search ------------------------------------------------------------
     One field at the top of the rail, the position Apple Weather puts it in.
     It is the only text input on the screen, so it carries the field height
     and radius from the base system and nothing of its own.               */

  function searchBox(o) {
    o = o || {};
    return '<label class="xrSearch">' +
      '<span class="xrSearchGlyph" aria-hidden="true">' + icon('search', 'standard', { weight: 'regular' }) + '</span>' +
      '<input type="search" class="xrSearchInput"' + attrs({
        id: o.id, placeholder: o.placeholder || 'Search', 'aria-label': o.label || 'Search'
      }) + '>' +
      '</label>';
  }

  /* ---- Severe-conditions summary -----------------------------------------
     Apple's "Severe Weather" card, the one Pradeep pointed at: the mark and
     the heading, who issued it on the line below, a rule, then a sentence,
     then the count as the way in. It sits above everything else on the place
     because it is the only card that answers "does anything need sending". */

  function summaryCard(o) {
    o = o || {};
    return '<button type="button" class="xrSummary"' + attrs({
      'data-tone': o.tone || 'moderate'
    }) + '>' +
      '<span class="xrSummaryHead">' +
        '<span class="xrSummaryMark" aria-hidden="true">' + warnGlyph(26) + '</span>' +
        '<span class="xrSummaryTitles">' +
          '<span class="xrSummaryTitle">' + esc(o.title) + '</span>' +
          '<span class="xrSummaryIssuer">' + esc(o.issuer) + '</span>' +
        '</span>' +
      '</span>' +
      '<span class="xrSummaryRule" aria-hidden="true"></span>' +
      '<span class="xrSummaryBody">' + esc(o.body) + '</span>' +
      '<span class="xrSummaryLink">' + esc(o.link) + '</span>' +
      '</button>';
  }

  /* ---- Expandable alert ---------------------------------------------------
     Closed it is a title and a chevron, which is Apple's alert list. Open it
     is the structured read: what, where, when, how severe, how it was
     recorded, who issued it.

     A field the record does not hold is NOT written. Apple's cards carry
     IMPACTS and ACTION RECOMMENDED because the National Weather Service
     issues them; this record holds a label, a window, a basis and a source,
     and inventing the rest would put sentences on a broadcaster's screen
     that nobody wrote.                                                    */

  /* A row is a HEADLINE plus two acts, and nothing else. It used to carry a
     chevron and unfold five labelled fields in place, which is why the list
     read as "too much": every row was a potential half-page. The fields now
     live on the alert's own page, reached by pressing the row, and what stays
     here is what a scanning operator needs: what happened, where, and the two
     things they can do about it without opening anything. */
  function alertRow(o) {
    o = o || {};
    return '<li class="xrAlert"' + attrs({
      'data-key': o.key || null,
      'data-tone': o.tone || 'info',
      'data-cat': o.cat || 'gap',
      'data-scope': o.scope || 'district',
      'data-live': o.live ? 'true' : null,
      /* The whole card says "not opened yet", not only the dot
         (2026-12-13, Pradeep: "can the unread stuff be more distinctive,
         like a little elevated fill"). An 8px dot at the end of a headline
         is easy to miss down a list of nine; the fill is seen before any
         word is read. The dot stays: the fill says WHICH rows, the dot
         says which mark it is, and on a list where every row is unread the
         fill alone would read as the ordinary card. */
      'data-unread': o.unread ? 'true' : null,
      'data-state': o.state || null,
      'style': o.delay ? '--in-delay:' + o.delay + 'ms' : null
    }) + '>' +
      '<button type="button" class="xrAlertHead"' + attrs({ 'data-open': o.key }) + '>' +
        /* The tile is the MAP PIN (2026-12-12, Pradeep: "the icons here
           is still old ones"). It carries both facts at once: the
           category as the glyph, how bad it is as the ring around it.

           On 2026-12-11 this slot went from category to severity because
           a bare category glyph buried how bad the reading was. Severity
           alone then cost the other half: a column of red octagons said
           six readings were serious without saying one was drought and
           one was a death toll, and a presenter scanning the rail reads
           for subject first. A ring costs no space, so neither has to
           lose. It also means a reading is DRAWN THE SAME WAY wherever it
           appears - rail, history drawer, map - rather than being one
           picture in the list and a different picture on the map. */
        /* SEVERITY, not category (2026-12-13, Pradeep: "earlier we used to
           have severity-based icons, I want them").

           This slot has now been both. It was a severity mark, became a
           category glyph inside a severity ring on 2026-12-12, and is a
           severity mark again. The argument for the ring was that severity
           alone loses the subject, and that argument was weaker than it
           read: the row already says its subject in words one line down
           ("Kotido . Food"), so the glyph was spending the card's only
           picture repeating a label. Severity is the one thing on the row
           that is NOT written anywhere else, so it gets the picture.

           28px, up from 20 (Pradeep: "they're too small"). The slot was
           already 36 and the old 20px glyph sat in it at a ratio of 0.56,
           which is what the stylesheet above it calls "swimming in its
           tile". 28 fills the same slot at 0.78, so the mark grows by 40%
           and NOTHING else on the row moves: the slot, the head's gap and
           the foot's indent all stay where they are. The MAP keeps its category glyph in a severity ring: there
           is no room for a word beside a pin, so there the picture has to
           carry both. */
        (o.glyph === false ? '' : sevIcon(o.tone, o.toneLabel, 28)) +
        '<span class="xrAlertBody">' +
          /* Headline left, DATE hard right, the way Citizen's incident rows
             read. Nothing else shares this line: a date is the one thing
             narrow enough to sit beside a headline without deciding how the
             headline wraps, which is what the severity pill used to do.
             The pill and the acts are now in the foot. */
          '<span class="xrAlertTop">' +
            '<span class="xrAlertLine">' + esc(o.line) + '</span>' +
            (o.when ? '<span class="xrAlertWhen">' + esc(o.when) + '</span>' : '') +
            /* The unread dot TRAILS the line it marks, after the date, at
               the row's far right. A leading dot reads as a status light
               and shifts every headline off the column's left edge, so a
               list of them stops lining up. */
            (o.unread
              ? '<span class="xrUnread" role="img" aria-label="Unread"></span>'
              : '') +
          '</span>' +
          /* The meta line is place and category now; the date moved to the
             top right. */
          '<span class="xrAlertPlace">' +
            (o.where ? esc(o.where) + ' \u00b7 ' : '') + esc(o.catLabel) +
          '</span>' +
        '</span>' +
      '</button>' +
      /* The preview sits OUTSIDE the head button (2026-12-13, Pradeep:
         "clicking on more should actually extend the truncated text right
         there instead of opening the card"). It used to be the button's
         last child, so "more" could only ever be a span: a control nested
         inside a control is invalid markup and the outer one eats its
         clicks. Out here it can be a real button that does its own job.

         Indented by the mark's slot plus the head's gap, the same sum the
         foot uses, so the text column's left edge is unbroken down the
         whole card. */
      (o.say
        ? '<span class="xrAlertSayRow"' + attrs({
            'data-expanded': o.expanded ? 'true' : 'false'
          }) + '>' +
            '<span class="xrAlertSay">' + esc(o.say) + '</span>' +
            /* Shown only when the text is REALLY cut. Of nine readings only
               two overflow two lines, so seven rows were promising text
               that did not exist: the "..." was the element's own, not the
               sentence's. board.js measures each preview after layout and
               sets data-clipped; the stylesheet hides this button without
               it. Measured, not guessed, because whether a given body wraps
               past two lines depends on the rail's width. */
            '<button type="button" class="xrAlertMore"' + attrs({
              'data-expand': o.key || '',
              'aria-expanded': o.expanded ? 'true' : 'false'
            }) + '>' + (o.expanded ? 'less' : 'more') + '</button>' +
          '</span>'
        : '') +
      /* The foot: what the reading IS on the left, what you can DO about it
         hard right. It is a sibling of the head button, never a child of
         it, because nesting a control inside a control is invalid markup
         and steals the row's own clicks. That also moves the severity pill
         out of the headline's line, so the headline keeps the full width of
         the card and wraps the same way on every row. */
      '<span class="xrAlertFoot">' +
      '<span class="xrAlertMarks">' +
        /* "New" says the reading was JUST FILED. It is not a status and not
           an unread mark: it survives being opened and goes when it stops
           being true. It sits UNDER the text at the row's left edge
           (2026-12-13, Pradeep), not trailing the meta line, where it was
           pushing "Across Karamoja . Crops" around and landing in a
           different place on every row depending on how long the place name
           was. Down here every row's tag starts on the same left edge. */
        (o.isNew ? chip({ label: 'New', tone: 'new' }) : '') +
        /* The card asks ONLY after you started a broadcast from it
           (2026-12-12, Pradeep: "there should be this condition to show
           this broadcast yes or no... when you initiate broadcast, that
           is when it asks you").

           A Yes/No pair on all thirteen rows was wrong twice over: it put
           a decision on every card when the operator is doing one thing,
           and it asked a question nobody had raised yet. Now the row is
           quiet until you press the mast on it.

           One button, not two. "No" is the absence of an answer, and it
           needs no control: leave the card alone and it stays in the list
           exactly as it was. */
        (o.asking
          ? '<span class="xrAlertAsk">' +
              '<span class="xrAlertAskWord">Did it go out?</span>' +
              button({ label: 'Yes', size: 'sm', variant: 'primary',
                       data: { sent: o.key } }) +
            '</span>'
          : '') +
      '</span>' +
      '<span class="xrAlertActs">' +
        button({
          icon: o.marked ? 'bookmarkOn' : 'bookmark', size: 'md', variant: 'ghost',
          iconSize: 'standard',
          ariaLabel: o.marked ? 'Remove bookmark' : 'Bookmark this reading',
          pressed: !!o.marked, data: { mark: o.key }
        }) +
        button({
          icon: 'broadcast', size: 'md', variant: 'ghost', iconSize: 'standard',
          ariaLabel: 'Broadcast this reading to WhatsApp',
          data: { push: o.key }
        }) +
        '</span>' +
      '</span>' +
    '</li>';
  }


  function waCard(o) {
    o = o || {};
    var body = o.editing
      ? '<textarea class="waInput" id="waInput" rows="6" aria-label="Edit WhatsApp message">' +
        esc(o.rawText || '') + '</textarea>'
      : '<div class="waLines">' +
          '<p class="waAction">' + esc(o.action || '') + '</p>' +
          '<p class="waPlace">' + esc(o.place || '') + '</p>' +
          '<p class="waContext">' + esc(o.context || '') + '</p>' +
          /* LINE 4, the thing to do (2026-12-14). The card had four slots
             and none of them was this one: `waAction` holds the headline
             despite its name, so the preview rendered what is happening,
             where, and what it means, and stopped. messageText() has always
             put the action into the text that actually goes out, so a
             presenter reviewed three lines and broadcast four.

             That was survivable while line 4 was generic advice. It stopped
             being survivable the day the line started carrying a phone
             number: a number nobody can see before sending is a number
             nobody can check. */
          (o.act ? '<p class="waDo">' + esc(o.act) + '</p>' : '') +
          '<p class="waMore">See more: ' + esc(o.url || '') + '</p>' +
        '</div>';

    return '<div class="waCard">' +
      '<div class="waCardHead">' +
        '<span class="waCardLabel">' + esc(o.label || 'WhatsApp message') + '</span>' +
        button({
          label: o.editing ? 'Done' : 'Edit',
          size: 'sm', variant: 'ghost',
          data: { act: 'waedit' }
        }) +
      '</div>' +
      (o.langNote ? '<p class="waNote">' + esc(o.langNote) + '</p>' : '') +
      body +
      (o.gapNote ? '<p class="waGap">' + esc(o.gapNote) + '</p>' : '') +
    '</div>';
  }

  /* ---- The alert's own page ----------------------------------------------

     Every reading now opens here instead of unfolding inside the list. The
     list answers "what is there"; this answers "do I send it", which needs
     the figure, who issued it, how old it is and what it is NOT saying, all
     visible at once rather than one disclosure at a time. A bento grid is
     the right shape for that because the facts are of different sizes and a
     uniform list of five labelled rows made the biggest one look like the
     smallest.                                                              */

  function tile(o) {
    o = o || {};
    return '<div class="xrTile"' + attrs({
      'data-span': o.span ? String(o.span) : null,
      'data-tone': o.tone || null
    }) + '>' +
      '<p class="xrTileK">' + esc(o.k) + '</p>' +
      (o.body || '<p class="xrTileV">' + esc(o.v || '') + '</p>') +
    '</div>';
  }

  /* A language is picked by its own name in its own script, which is why
     every booking and learning app draws this as a circle of text and not a
     flag. A flag here would be worse than useless: Ngakarimojong has no
     flag, and putting a British one against English on a Ugandan broadcast
     tool says the wrong thing about which language belongs. */
  function langDot(o) {
    o = o || {};
    return '<button type="button" class="xrLang"' + attrs({
      'aria-pressed': String(!!o.on),
      'aria-label': o.name,
      'title': o.name,
      'disabled': o.disabled ? 'disabled' : null
    }) + Object.keys(o.data || {}).map(function (k) {
      return ' data-' + k + '="' + esc(o.data[k]) + '"';
    }).join('') + '>' +
      (o.flag
        ? '<img class="xrLangFlag" src="img/flags/' + esc(o.flag) + '.svg" alt="" width="36" height="36">'
        : '<span class="xrLangCode">' + esc(o.code) + '</span>') +
    '</button>';
  }

  /* No source, no line (2026-12-28). Seven district actions carry a null
     source and esc() turns null into '', so each drew an empty <p> that
     still cost a 16px line under the advice while its neighbours showed a
     source. The fix is NOT to give them one: three of the seven are the
     project's own instruction to the presenter ("Check with the project
     team before you read anything on air") and the rest are generic
     household guidance that no outside body issued. Crediting FEWS NET or
     a broadcast script for those would be a fabrication, which is worse
     than a blank. Absence is the honest signal, and it reads as absence
     only once the empty line is gone. */
  function evidenceRow(e) {
    var src = esc(e.src);
    return '<div class="xrEv">' +
      '<p class="xrEvFact">' + esc(e.fact) + '</p>' +
      (src ? '<p class="xrEvSrc">' + src + '</p>' : '') +
    '</div>';
  }

  /* The scrim and the panel. One shell for both sheets, because an alert's
     page and the push sheet differ in width and contents, not in behaviour. */
  function sheet(o) {
    o = o || {};
    return '<div class="xrSheet"' + attrs({
      'data-size': o.size || 'page',
      'role': 'dialog',
      'aria-modal': 'true',
      'aria-label': o.title || null
    }) + '>' + o.body + '</div>';
  }

  /* ---- The three things you LOOK at rather than read --------------------

     The page was eight grey boxes of sentences. A reading has a shape, a
     place and a span, and all three are in the record already, so they are
     drawn rather than described. Nothing here is decoration: the outline is
     the real district geometry, the strip is the real season spine, and the
     steps are the level the record gives.                                 */

  /* Nine districts, the named ones lit. Drawn from the same geometry the
     map pane uses, so the thumbnail and the map cannot disagree. */
  function miniMap(o) {
    o = o || {};
    var G = window.GEO;
    if (!G) return '';
    var on = o.on || [];
    var all = !on.length;
    var ids = Object.keys(G.zones);
    return '<svg class="xrMini" viewBox="0 0 ' + G.w + ' ' + G.h + '" ' +
      'preserveAspectRatio="xMidYMid meet" role="img" aria-label="' +
      esc(o.label || 'Karamoja') + '">' +
      ids.map(function (z) {
        return '<path d="' + G.zones[z].d + '" class="xrMiniZone" data-on="' +
               (all || on.indexOf(z) > -1) + '"/>';
      }).join('') +
    '</svg>';
  }

  /* The season as one line. A reading that runs June to August and one that
     started in November are the same sentence and a completely different
     shape, and the shape is the thing an operator is actually judging. */
  function seasonStrip(o) {
    o = o || {};
    var months = o.months || [];
    return '<div class="xrSeason" role="img" aria-label="' + esc(o.label || '') + '">' +
      months.map(function (m) {
        return '<span class="xrSeasonCell"' + attrs({
          'data-scene': m.scene || null,
          'data-in': m.inSpan ? 'true' : 'false',
          'data-now': m.now ? 'true' : null
        }) + '><span class="xrSeasonBar"></span>' +
          '<span class="xrSeasonLab">' + esc(m.label) + '</span></span>';
      }).join('') +
    '</div>';
  }

  /* Four rungs, filled to the level. A word says "moderate"; this says how
     far along moderate is, without reading anything. */
  var STEP_RANK = { normal: 1, info: 1, mild: 2, warning: 3, moderate: 4, unstated: 0 };

  function levelSteps(o) {
    o = o || {};
    var n = STEP_RANK[o.tone] || 0;
    return '<span class="xrSteps" data-tone="' + esc(o.tone || '') + '" role="img" ' +
      'aria-label="' + esc(o.label || '') + '">' +
      [1, 2, 3, 4].map(function (i) {
        return '<span class="xrStep" data-on="' + (i <= n) + '"></span>';
      }).join('') +
    '</span>';
  }

  /* ---- The real artifact ----------------------------------------------

     A published map, not a drawing of one. The image is CHIRPS3 seasonal
     rainfall as a percent of average, downloaded from the Climate Hazards
     Center via the FEWS NET Uganda page the record already cites, cropped
     to Uganda. Its own legend ships beside it, because a green-to-red wash
     with no scale is decoration.

     The district outline is drawn OVER it from the same geometry the map
     pane uses, georeferenced to the crop, so "where this is" and "what the
     rain did there" are one picture instead of two.                      */

  /* The crop's corners in degrees, and its pixel size. Change the crop and
     these change with it; nothing else needs to know. */
  /* Also measured (2026-12-27). These were round numbers, and round numbers
     are the tell: the crop was never cut on whole degrees. Its exact place
     in the full CHIRPS figure was found by matching pixels, 256 of 256
     exact, at x=348 y=714, which at the figure's own 41.66 px/deg makes the
     corners below. The old 28..40 by -3..7 drew the district outline about
     54km east of the rain it was meant to sit on. */
  var ART = { lon0: 28.3605, lon1: 40.6025, lat0: -3.0733, lat1: 6.9147,
              w: 510, h: 416 };

  /* Karamoja is about a fortieth of this map's width, so nine district
     outlines drawn at that size are a scribble, not a boundary. The
     silhouette goes down as one wash, a ring and a label say "here", and
     the district-by-district shape is the rail's job, at a size where it
     can actually be read. */
  function artOverlay(on) {
    var G = window.GEO;
    if (!G) return '';
    var b = G.bbox;
    var x = (b[0] - ART.lon0) / (ART.lon1 - ART.lon0) * ART.w;
    var y = (ART.lat1 - b[3]) / (ART.lat1 - ART.lat0) * ART.h;
    var w = (b[2] - b[0]) / (ART.lon1 - ART.lon0) * ART.w;
    var h = (b[3] - b[1]) / (ART.lat1 - ART.lat0) * ART.h;
    var ids = Object.keys(G.zones);
    var all = !on || !on.length;
    var cx = x + w / 2, cy = y + h / 2;
    var r = Math.max(w, h) / 2 + 7;

    return '<svg class="xrArtPin" viewBox="0 0 ' + ART.w + ' ' + ART.h + '" ' +
      'preserveAspectRatio="none" aria-hidden="true">' +
      '<g transform="translate(' + x.toFixed(2) + ',' + y.toFixed(2) + ') ' +
        'scale(' + (w / G.w).toFixed(5) + ',' + (h / G.h).toFixed(5) + ')">' +
        ids.map(function (z) {
          return '<path d="' + G.zones[z].d + '" class="xrArtZone" data-on="' +
                 (all || on.indexOf(z) > -1) + '"/>';
        }).join('') +
      '</g>' +
      '<circle class="xrArtRingUnder" cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) +
        '" r="' + r.toFixed(1) + '"/>' +
      '<circle class="xrArtRing" cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) +
        '" r="' + r.toFixed(1) + '"/>' +
      '<text class="xrArtLabelUnder" x="' + cx.toFixed(1) + '" y="' + (cy - r - 9).toFixed(1) +
        '" text-anchor="middle">Karamoja</text>' +
      '<text class="xrArtLabel" x="' + cx.toFixed(1) + '" y="' + (cy - r - 9).toFixed(1) +
        '" text-anchor="middle">Karamoja</text>' +
    '</svg>';
  }

  /* ---- Live rainfall -------------------------------------------------

     Real daily totals for this district from Open-Meteo, drawn the way
     Apple Weather draws its hourly strip: observed up to today, forecast
     after it, with the join marked. A reading that says the rains are late
     is worth more beside the rain than beside a sentence about the rain. */
  function rainChart(o) {
    o = o || {};
    var days = o.days || [];
    if (!days.length) {
      return '<p class="xrChartWait">' + esc(o.wait || 'Loading rainfall...') + '</p>';
    }
    var peak = Math.max.apply(null, days.map(function (d) { return d.mm; }).concat([4]));
    var firstFuture = -1;
    for (var i = 0; i < days.length; i++) {
      if (days[i].future) { firstFuture = i; break; }
    }
    return '<div class="xrChart">' +
      '<div class="xrChartBars" role="img" aria-label="' + esc(o.alt || '') + '">' +
        days.map(function (d, i) {
          return '<span class="xrBar"' + attrs({
            'data-future': d.future ? 'true' : null,
            'data-edge': i === firstFuture ? 'true' : null,
            'style': 'height:' + Math.max(1.5, d.mm / peak * 100).toFixed(1) + '%',
            'title': d.d + ': ' + d.mm.toFixed(1) + ' mm'
          }) + '></span>';
        }).join('') +
      '</div>' +
      '<div class="xrChartFoot">' +
        '<span>' + esc(days[0].d) + '</span>' +
        (firstFuture > -1 ? '<span class="xrChartNow">today</span>' : '') +
        '<span>' + esc(days[days.length - 1].d) + '</span>' +
      '</div>' +
    '</div>';
  }

  /* The map is mounted by board.js after this lands in the document;
     Leaflet needs a real element with a size before it will draw. */
  function liveMap(o) {
    o = o || {};
    return '<div class="xrLive">' +
      '<div class="xrLiveCanvas" id="' + esc(o.id || 'xrLiveMap') + '"></div>' +
      '<div class="xrLiveLegend">' +
        '<p class="xrLiveLegendK">' + esc(o.legendK || '') + '</p>' +
        '<img class="xrLiveLegendImg" src="' + esc(o.legend) + '" alt="' +
          esc(o.legendAlt || '') + '">' +
      '</div>' +
    '</div>';
  }

  function evidenceFigure(o) {
    o = o || {};
    return '<figure class="xrArt">' +
      '<div class="xrArtFrame">' +
        '<img class="xrArtImg" src="' + esc(o.src) + '" alt="' + esc(o.alt) + '" ' +
             'width="' + ART.w + '" height="' + ART.h + '" loading="lazy">' +
        artOverlay(o.on) +
      '</div>' +
      (o.legend ? '<img class="xrArtLegend" src="' + esc(o.legend) + '" ' +
                  'alt="Scale, 30 to 300 percent of average" loading="lazy">' : '') +
      '<figcaption class="xrArtCap">' +
        '<span class="xrArtWhat">' + esc(o.what) + '</span>' +
        '<span class="xrArtSrc">' + esc(o.src_label) + '</span>' +
      '</figcaption>' +
    '</figure>';
  }

  function statCell(o) {
    o = o || {};
    return '<div class="xrStat">' +
      '<p class="xrStatK">' + esc(o.k) + '</p>' +
      (o.body || '<p class="xrStatV">' + esc(o.v || '') + '</p>') +
    '</div>';
  }

  window.C = {
    esc: esc, icon: icon, button: button, chip: chip, badge: badge,
    broadcastButton: broadcastButton,
    moreRow: moreRow, scriptSection: scriptSection, termCard: termCard,
    mark: mark, pin: pin, meter: meter, stat: stat, card: card,
    segmented: segmented, toolbar: toolbar, SIZES: SIZES,
    navItem: navItem, defRow: defRow, factRow: factRow,
    disclosure: disclosure, scrubber: scrubber,
    catIcon: catIcon, catSev: catSev,
    slider: slider, sevIcon: sevIcon, alertRow: alertRow, mapPin: mapPin,
    mapPinGroup: mapPinGroup, mapCluster: mapCluster, CAT_ICONS: CAT_ICONS,
    placeCard: placeCard, searchBox: searchBox, summaryCard: summaryCard,
    waCard: waCard, tile: tile, langDot: langDot, sheet: sheet,
    evidenceRow: evidenceRow, miniMap: miniMap, seasonStrip: seasonStrip,
    levelSteps: levelSteps, statCell: statCell,
    evidenceFigure: evidenceFigure, rainChart: rainChart, liveMap: liveMap
  };
})();
