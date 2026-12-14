/* The two lines of a broadcast that depend on WHICH DISTRICT, resolved in
   ONE place (2026-12-14).

   It lived in four: board.js built the message, make_swahili.py and
   make_translation_sheet.py built the drafts, check_copy.py gated them.
   They drifted, and nobody could see it because each file looked right on
   its own. What the app sent and what the sheet told Gordon it sends were
   different lines on four readings, and the sheet's own header promised
   they were the same.

   Two rules live here. Both are about a reading that covers several
   districts, which is where every copy disagreed.

   PLACE. The line names EVERY district the reading covers, in the
   reading's own order, the way the headline above it already does. The app
   used to send the zone of whichever alert survived the collapse to one
   row, which was the alphabetically first district: a reading headlined
   "Moderate drought in Kotido and Kaabong" went out saying it was about
   Kaabong, so a presenter in Kotido read out a place that was not theirs.

   ACTION. A district's action wins over the reading's own, because advice
   for a named place beats advice for the region, but ONLY when it is
   advice about THIS reading. Actions used to be [text, source] with no
   subject on them and the first one was taken, so Kaabong's flood advice
   went out under a drought reading and again under a cash-aid one: "Clear
   drains now, before low ground floods" told people in a drought to
   prepare for a flood. Actions carry a third field now, the category they
   answer, and an action is only reached for when it matches the reading's.
   Where no district answers this reading, the reading's own act stands. */
(function (root) {
  'use strict';

  function districtsOf(r, districts) {
    return (r.districts || []).map(function (z) {
      return districts.filter(function (d) { return d.id === z; })[0];
    }).filter(Boolean);
  }

  /* Every district named, in the reading's order, then the country.
     A reading with no district is the whole sub-region. */
  function placeLine(r, districts, region, acrossLabel) {
    var ds = districtsOf(r, districts);
    if (!ds.length) return (acrossLabel || 'Across Karamoja') + ', ' + region;
    var names = ds.map(function (d) { return d.name; });
    var list = names.length === 1 ? names[0]
             : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
    return list + ', ' + region;
  }

  /* The first district that has advice ABOUT THIS READING, else the
     reading's own. Returns the [text, source] pair, or null. */
  function action(r, districts) {
    var ds = districtsOf(r, districts);
    for (var i = 0; i < ds.length; i++) {
      var acts = ds[i].actions || [];
      for (var j = 0; j < acts.length; j++) {
        if (acts[j][2] && acts[j][2] === r.cat) return acts[j];
      }
    }
    return r.act || null;
  }

  var api = { placeLine: placeLine, action: action };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.XR_MESSAGE = api;
}(typeof window !== 'undefined' ? window : globalThis));
