/* The workshop glossary, and the rule that it wins.
   =================================================
   34 terms agreed at Gordon's workshops, transcribed from
   "TRANSLATED CLIMATE SCIENCE ENGLISH WORDS INTO NGAKARIMOJONG LANGUAGE".

   Why this file exists. On 2026-12-09 we put 15 of these English terms
   through Sunbird's Sunflower API. It agreed with the chart on ONE. For
   "drought", the word in nearly every alert this product will ever send,
   the chart says Awonite and the API says Akamu. The API's Karamojong is
   fluent; it is simply DIFFERENT Karamojong from the one the audience was
   taught. On a drought warning that is the whole failure.

   So the API drafts and the chart governs (gate 32). This is not a
   fallback for when the API is down: it runs on every response.

   Orthography (gate 33): the API writes the eng as the single letter
   U+014B, the chart writes "Ng". A presenter reading off a screen must
   never meet two spellings of one sound, so we normalise to the chart. */

(function () {
  'use strict';

  /* English term -> the workshop's Ngakarimojong. Where the chart offers
     alternatives separated by a slash, `say` is the one to read on air and
     `alts` holds the rest, so nothing agreed at the workshop is thrown away. */
  var CHART = [
    { en: 'impact',            say: 'Ngatakanunueta' },
    { en: 'crop production',   say: 'Akitare ngikinyum' },
    { en: 'soil moisture',     say: 'Asisiuk angalup' },
    { en: 'advisory',          say: 'Nguna kitiyakina' },
    { en: 'drought',           say: 'Awonite' },
    { en: 'dry spell',         say: 'Awonite ngina eyapaana' },
    { en: 'decision',          say: 'Atubunet' },
    { en: 'rainfall',          say: 'Akiru', alts: ['Akilim ka akiru'] },
    { en: 'severity',          say: 'Ngina a ronon nooi' },
    { en: 'prepare',           say: 'Kitemokino' },
    { en: 'probability',       say: 'Engayagatae', alts: ['Ngaye', 'Ngikiyanakar'] },
    { en: 'warning',           say: 'Acoit' },
    { en: 'climate',           say: 'Ngakiwalet' },
    { en: 'unusual',           say: 'Nyikote Sek', alts: ['Ngikote neni palem'] },
    { en: 'wind',              say: 'Ekuwam' },
    { en: 'usual',             say: 'Ikote Sek', alts: ['Nguna Palem'] },
    { en: 'preparedness',      say: 'Akitemonokin' },
    { en: 'early warning',     say: 'Tocoite eringa' },
    { en: 'plan',              say: 'Ayeun' },
    { en: 'below normal rainfall', say: 'Akiru Ngina Inyipuno adeper ngina palem sek' },
    { en: 'weather',           say: 'Ekiwale' },
    { en: 'la nina',           say: 'Elimilim' },
    { en: 'el nino',           say: 'Eputiput', alts: ['Akiru ngina iyatakina adepar ngina sek'] },
    { en: 'forecast',          say: 'Akirereiyor' },
    { en: 'heavy rainfall',    say: 'Akiru ngina apolon' },
    { en: 'risk',              say: 'Akidupori' },
    { en: 'rainfall onset',    say: 'Akiceereet' },
    { en: 'vulnerable',        say: 'Apalago' },
    { en: 'hazard',            say: 'Areianyio' },
    { en: 'disaster',          say: 'Eron' },
    { en: 'mitigation',        say: 'Akinyipun' },
    { en: 'adaptation',        say: 'Acamun', alts: ['Anaikin'] },
    { en: 'prevention',        say: 'Akiretakin', alts: ['Akiuriar'] },
    { en: 'resilience',        say: 'Atitinyikiin', alts: ['Angirikiin'] }
  ];

  /* What the API said instead, measured 2026-12-09 against the chart. Each
     of these is a term Sunflower produced for a charted concept. Finding one
     in a response means the API reached for its own vocabulary, so we put
     the workshop's word back.

     This list is EVIDENCE, not a guess: every entry was observed in a real
     response. Add to it only from an observed response, never from a hunch,
     and never add a word that is merely similar, because overriding a word
     the workshop did not rule on would be the same mistake in reverse. */
  var API_VARIANTS = [
    /* The model leaves the proper noun in English, so no Ngakarimojong
       variant ever matched and the workshop's own word never landed.
       Added 2026-12-13, when 'El Nino' entered the English body: on a
       Ngakarimojong broadcast the handle a listener recognises is
       Eputiput, which is what the workshop agreed it should be. */
    { from: 'El Nino',            to: 'Eputiput',       of: 'el nino' },
    { from: 'Akamu',              to: 'Awonite',        of: 'drought' },
    { from: 'Apak na akamu',      to: 'Awonite ngina eyapaana', of: 'dry spell' },
    { from: 'Ekuse ka etepe',     to: 'Ngakiwalet',     of: 'climate' },
    { from: 'Akwap',              to: 'Ekiwale',        of: 'weather' },
    { from: 'Akilem akimoru naepol', to: 'Akiru ngina apolon', of: 'heavy rainfall' },
    { from: 'Akilem akimoru',     to: 'Akiru',          of: 'rainfall' },
    { from: 'Akiro nu akitodunet', to: 'Akirereiyor',   of: 'forecast' },
    { from: 'Akirot na akiyapara', to: 'Acoit',         of: 'warning' },
    { from: 'Akirot na sek',      to: 'Tocoite eringa', of: 'early warning' },
    { from: 'Ationis',            to: 'Akidupori',      of: 'risk' },
    { from: 'Akangas',            to: 'Eron',           of: 'disaster' },
    { from: 'Ainapeta',           to: 'Ayeun',          of: 'plan' },
    { from: 'Apolou na ationis',  to: 'Ngina a ronon nooi', of: 'severity' },
    { from: 'Ekuwuam',            to: 'Ekuwam',         of: 'wind' }
  ];

  /* Longest first, so "Apak na akamu" is replaced as one phrase before the
     bare "Akamu" inside it can be. Replacing short before long would leave
     "Apak na Awonite", which is neither the chart's phrase nor the API's. */
  var ORDERED = API_VARIANTS.slice().sort(function (a, b) {
    return b.from.length - a.from.length;
  });

  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  /* Gate 33. The API writes the eng as U+014B; the chart writes Ng. Case is
     carried across so a word that opened a sentence still does. */
  function normaliseEng(s) {
    return String(s)
      .replace(/Ŋ/g, 'Ng')
      .replace(/ŋ/g, function (m, i, whole) {
        /* Capitalise only where a SENTENCE starts. The chart writes the
           headword "Ngina a ronon nooi" with a capital but "Akiru ngina
           apolon" without, so capitalising every word-initial eng would
           put a capital inside the chart's own phrases. */
        return /(^|[.!?]\s+)$/.test(whole.slice(0, i)) ? 'Ng' : 'ng';
      });
  }

  /* Gate 34. Any surviving run of three or more capitals is an English
     acronym the translator passed straight through. We do not try to
     translate it here: the English source has to be rewritten and sent
     again, so we report it and let the caller fail the gate. */
  function acronymsIn(s) {
    return (String(s).match(/\b[A-Z]{3,}\b/g) || []).filter(function (a) {
      return a !== 'NGA';
    });
  }

  /* Gate 35. Karamojong is agglutinative, so some growth is normal; past
     1.5x the English the sentence was too complex to begin with.

     Plus three words of slack (2026-12-13, Pradeep). The ratio alone
     failed a message at 42 words against a ceiling of 41, which is not
     the failure this gate was written for: it is meant to catch a
     sentence that BALLOONS, at twice the English or more, not one that
     lands a word over. A bare ratio also punishes the shortest messages
     hardest, because a fixed amount of grammatical overhead is a far
     bigger fraction of a 27-word message than of a 60-word one, so the
     cards most likely to trip it were the tightest ones rather than the
     worst ones. Three words is roughly that overhead. At 27 words in
     English the effective ceiling becomes 1.63x, still nowhere near the
     doubling the gate is for. */
  function withinCeiling(en, ka) {
    var w = function (s) { return String(s).trim().split(/\s+/).filter(Boolean).length; };
    return w(ka) <= Math.ceil(w(en) * 1.5) + 3;
  }

  /* The one entry point. Takes the English that was sent and the Karamojong
     that came back, returns the string a presenter may actually see, plus
     everything a reviewer needs to judge it. */
  function applyGlossary(english, karamojong) {
    var out = normaliseEng(karamojong);
    var swaps = [];

    ORDERED.forEach(function (v) {
      var re = new RegExp('\\b' + esc(v.from) + '\\b', 'gi');
      if (re.test(out)) {
        /* Keep the case of the word being REPLACED, not the chart's. The
           chart lists headwords capitalised (`Awonite`, `Akidupori`) because
           it is a glossary, but the API returns them mid-sentence in lower
           case. Substituting the headword verbatim produced
           "Eringa Awonite ngina edit", a capital sitting inside a sentence
           on every swap. Presenters read this aloud off a phone, and a
           stray capital is the kind of thing that makes a line look
           machine-made at a glance. */
        out = out.replace(re, function (hit) {
          var isUpper = hit.charAt(0) === hit.charAt(0).toUpperCase() &&
                        hit.charAt(0) !== hit.charAt(0).toLowerCase();
          return isUpper
            ? v.to.charAt(0).toUpperCase() + v.to.slice(1)
            : v.to.charAt(0).toLowerCase() + v.to.slice(1);
        });
        swaps.push(v);
      }
    });

    var acronyms = acronymsIn(out);
    var fits = withinCeiling(english, out);

    return {
      text: out,
      swaps: swaps,
      /* Gate 36. Sunbird rates Karamojong at its lowest tier of three, so
         nothing from the API is clean until a person says so. This flag is
         cleared by a presenter or by Gordon, never by this code. */
      needsCheck: true,
      gates: {
        g33_orthography: out.indexOf('ŋ') === -1 && out.indexOf('Ŋ') === -1,
        g34_noAcronyms: acronyms.length === 0,
        g35_expansion: fits
      },
      acronyms: acronyms,
      /* True only when nothing blocks it. A false here means the ENGLISH
         needs fixing, not the translation. */
      ok: acronyms.length === 0 && fits
    };
  }

  /* ---- Which charted terms a message actually uses ----------------------
     The workshop chart is 34 terms of climate-science vocabulary. It cannot
     translate a broadcast (measured: the nine live readings use 153 distinct
     English words and the chart holds 5 of them), and a glossary could not
     build a Ngakarimojong sentence even at full coverage, because the
     language carries meaning in verb morphology and noun classes that
     word-swapping destroys. What the chart CAN do is the job it was made
     for: give a presenter the agreed word for a term, so the one they say
     on air is the one the workshop settled on.

     Two rules make the match honest:

     WORD BOUNDARIES, never substrings. "planting slipped past its window"
     contains the letters of `plan`, but the concept is sowing, not a
     drought response plan (Ayeun). A substring match put the workshop's
     word against the wrong idea, which is worse than showing nothing,
     because the presenter has no way to see that it misfired.

     LONGEST FIRST, with the matched span claimed. The chart holds both
     `warning` and `early warning`, both `rainfall` and `heavy rainfall`.
     Scanning long to short and blanking each hit stops "early warning"
     from also reporting the generic `warning` underneath it, which would
     hand the presenter two different words for one phrase. */
  function termsIn(text) {
    if (!text) return [];
    var hay = String(text).toLowerCase();
    var ordered = CHART.slice().sort(function (a, b) {
      return b.en.length - a.en.length;
    });
    var found = [];
    ordered.forEach(function (t) {
      var re = new RegExp('\\b' + esc(t.en) + '\\b', 'g');
      if (!re.test(hay)) return;
      found.push(t);
      /* Blank the span so a shorter term inside it cannot match too. The
         replacement keeps the ORIGINAL length, so every later offset still
         lines up with the text being scanned. */
      hay = hay.replace(new RegExp('\\b' + esc(t.en) + '\\b', 'g'),
                        function (mt) { return new Array(mt.length + 1).join('\u0000'); });
    });
    /* Back into the order they are read in, so the strip follows the
       message rather than the chart's own sorting. */
    return found.sort(function (a, b) {
      return String(text).toLowerCase().indexOf(a.en) -
             String(text).toLowerCase().indexOf(b.en);
    });
  }

  function lookup(englishTerm) {
    var k = String(englishTerm).toLowerCase().trim();
    for (var i = 0; i < CHART.length; i++) if (CHART[i].en === k) return CHART[i];
    return null;
  }

  window.NGAKARIMOJONG = {
    chart: CHART,
    variants: API_VARIANTS,
    applyGlossary: applyGlossary,
    normaliseEng: normaliseEng,
    lookup: lookup,
    termsIn: termsIn,
    source: 'Gordon workshop chart, Ngakarimojong, 34 terms'
  };
}());
