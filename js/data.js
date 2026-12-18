/* XylemRadio ,  Karamoja, Uganda.

   Transcribed from the project's own broadcast scripts:
   "Radio Transcripts", November 2026 Workshop Documents.
   Programme: Our Community, Our Climate.

   `level`  the drought reading the script gives: moderate | mild | normal | unstated
   `effect` what that does here: harms | both | helps
   These stay separate. In Karamoja the rain is now arriving after a failed
   season, so the same condition is relief and flood risk at once.

   Two districts are deliberately `unstated`. The script's counts (2 moderate,
   4 mild, 3 normal) are complete, but it names only five districts. Abim and
   Karenga are one mild and one normal, and nothing on record says which.
   We show that rather than guess.                                           */

window.KARAMOJA = {
  place: 'Karamoja',
  region: 'Uganda',
  season: 'March to September growing season',
  asOf: '20 Nov 2026',
  /* The same moment, machine readable, so the arrival stamps can drop
     the year inside the board's own year and show it outside. */
  asOfISO: '2026-11-20T18:00:00+03:00',

  /* Every standing reading carries `arrived`: when it LANDED on this board,
     which is not the period it describes. A reading about September can
     arrive in November, and the presenter needs the second one to know
     whether they have already read it out.

     PROTOTYPE VALUES. The readings themselves are real (IPC, the government
     declaration, the ministry's rainfall), but no ingest timestamp came with
     them, so these are modelled: East Africa Time, clustered so readings from
     one source release share a moment, and all on or before asOf. Replace
     them with the real ingest time when the pipeline supplies one, and do
     not quote them as fact before then. */
  programme: 'Our Community, Our Climate',

  /* Where "See more" points when a reading does not name its own page
     (2026-12-14, Pradeep). It used to be the SERVIR page below, on EVERY
     message, which made a reading we generated ourselves, like auto-enso
     off the NOAA index or an Open-Meteo rainfall alert, send a listener to
     somebody else's forecast that says nothing about it. A link under a
     reading is a claim about where the reading came from, so it defaults
     to the board the reading is actually on. */
  source: 'https://xylem-lab.github.io/xylemradio/',

  /* Named once, here, and pointed at by srcPage on the readings it backs.
     README.md records this page AS the SERVIR Global Risk Platform, which
     is why the four readings citing ICPAC or SERVIR carry it and nothing
     else does. */
  sourcePages: {
    servir: 'https://bensonkenduiywo.github.io/EA_OND/#uganda'
  },

  /* The platform's own vocabulary for how urgent a place is. Karamoja as a
     whole is rated 3 ,  the only "act now" zone in Uganda. */
  zoneRating: { level: 3, label: 'Act now' },
  hotLabel: {
    3: 'Act now', 2: 'Prepare and target', 1: 'Monitor', 0: 'Low concern or opportunity'
  },

  /* `stated` is the count the SCRIPT gives for the region. It is not the
     number of districts we can place on the map: the script's counts are
     complete (2 + 4 + 3 = 9) but it names only five districts, so one mild
     and one normal have no home. The legend prints "3 of 4" where those
     differ, which is the honest way to show a gap rather than hide it. */
  levels: [
    { id: 'moderate', label: 'Moderate drought',        stated: 2 },
    { id: 'mild',     label: 'Mild drought',            stated: 4 },
    { id: 'normal',   label: 'Normal',                  stated: 3 },
    { id: 'unstated', label: 'Not named in the script', stated: 2 }
  ],

  lede: {
    what: 'Broadcast notes for radio presenters in Karamoja. Written to be read aloud.',
    kicker: 'Drought, and now rain',
    severity: 'Act now',
    headline: 'The rains are arriving after a season that already failed, and they bring their own danger.',
    stand: 'Nine districts, mixed conditions. The rain that brings back pasture also floods low ground.',
    stats: [
      { v: '98%', k: 'of crops failed across Karamoja', t: 'Daily Monitor, 21 Oct 2026' },
      { v: '673,000', k: 'people facing severe hunger', t: 'IPC analysis, cited by MP Faith Nakut' },
      { v: '154,200', k: 'young children needing hunger care', t: 'Save the Children, IPC projection Nov 2026 to Feb 2027' },
      { v: '63%', k: 'chance of heavier rain than usual', t: 'ICPAC seasonal outlook, October to December' }
    ]
  },

  facts: [
    { k: 'Season driver', v: 'El Nino', n: 'World Meteorological Organization.' },
    { k: 'Rains', v: 'Delayed, continuing', n: 'Uganda Ministry of Water and Environment. September to December rains began late after the June to August dry period.' },
    { k: 'Analogue years', v: '1997 and 2023', n: 'ICPAC. In both, October to December rain was wetter than normal across most of the region.' },
    { k: 'Government', v: 'Drought declared July', n: 'Six-month emergency response targeting 300,000 households across all nine districts.' }
  ],

  /* Lifted from Climate_Terms_for_translation.docx. Each term carries the
     plain meaning AND what the presenter should stress ,  the second column is
     the one that matters on air, and it is theirs, not ours. */
  glossary: {
    'drought': 'An extended period of unusually dry conditions caused by insufficient rainfall. It can lead to shortages of water in soils, rivers and reservoirs. ON AIR: drought is not simply the usual dry season. Effects depend on location, timing and duration.',
    'dry spell': 'A period with little or no rain. It can happen inside the rainy season and is usually shorter and less severe than drought. ON AIR: a dry spell does not automatically mean the whole season has failed.',
    'forecast': 'Weather or climate conditions expected in a particular place and period. ON AIR: explain what is expected, where, when, and how likely it is.',
    'warning': 'An official message that a hazardous event is expected or occurring and people may need to take protective action. ON AIR: explain the danger, the area, the timing and the recommended action.',
    'advisory': 'Information explaining expected conditions or potential problems, with guidance to support decisions. ON AIR: explain what it means for listeners and what they can consider doing.',
    'rainfall onset': 'The beginning of the rainy season for the area. It is more than simply the first shower. ON AIR: do not describe the first rain as the start of reliable seasonal rains.',
    'below-normal rainfall': 'Rainfall in the lower category compared with the historical record for the same place and period. ON AIR: it does not mean no rain. Explain likelihood, not certainty.',
    'heavy rainfall': 'Rainfall that is large in amount or intense over a set period, measured against the local thresholds. ON AIR: state the place, the time and the possible effects. The same amount can have very different consequences in different places.',
    'probability': 'The chance that something will happen. ON AIR: a high chance is not certainty, and a low chance does not mean impossible.',
    'risk': 'The possibility of harm or loss when a hazard meets people, livelihoods or assets that are exposed. ON AIR: risk depends on vulnerability and ability to cope, not only on how strong the hazard is.',
    'impact': 'The effect an event has on people, livelihoods, property or the environment. ON AIR: separate the event from the effect. A dry spell is a condition; crop stress is an impact.',
    'preparedness': 'The plans, resources and arrangements made in advance so people can respond to possible hazards. ON AIR: ask for a realistic preparation rather than only saying "be ready".'
  },

  districts: [
    {
      id: 'kotido', name: 'Kotido', level: 'moderate', effect: 'harms',
      sub: 'Severe strain on livestock and late crops',
      standfirst: 'The hardest hit district, and the one where deaths from starvation were reported.',
      full: [
        'In Kotido, the water shortage this season has reached a moderate [[drought]].',
        'Water and pasture have been under severe strain for livestock and late-planted crops.',
        'Local agricultural authorities reported that about {{98 percent}} of crops across the sub-region were lost, and that at least {{19 people}} had died of starvation here.',
        'If your child looks thin, has lost weight, or is not eating well, take them to the nearest health facility for screening.',
        'The government declared a drought in July. Monthly cash support and malnutrition treatment are running in the three hardest-hit districts. If you are not yet registered, ask your local council or health worker how to sign up.'
      ],
      short: [
        'Kotido is in a moderate [[drought]]. Water and pasture are under severe strain.',
        'If your child looks thin or is not eating well, go to the nearest health facility for screening.',
        'Cash support and malnutrition treatment are running here. Ask your local council how to register.'
      ],
      actions: [
        ['Take thin or weak children to the nearest health centre. Child helpline: 116.', 'Save the Children', 'food'],
        ['Ask your council how to sign up for government help.', 'WFP', 'aid'],
        ['Move herds early. They are already going sooner than usual.', 'FEWS NET', 'pasture']
      ]
    },
    {
      id: 'kaabong', name: 'Kaabong', level: 'moderate', effect: 'harms',
      sub: 'Sorghum and maize hit mid-season',
      standfirst: 'The same picture as Kotido. Crops failed before reaching full yield.',
      full: [
        'In Kaabong, the situation is similar to Kotido.',
        'Farmers are seeing sorghum and maize suffer from mid-season moisture deficits before reaching full yield.',
        'FEWS NET reported that the eastern and northern parts of the region, from Kaabong to Amudat, were very dry during the season.',
        'The rains now coming are good news for pasture and water points. But watch low ground. The region is being urged to prepare for riverine and flash floods, waterlogging, and water-borne disease.'
      ],
      short: [
        'Kaabong is in a moderate [[drought]]. Sorghum and maize failed before full yield.',
        'The rains now arriving will help pasture, but prepare for flooding on low ground.'
      ],
      actions: [
        ['Clear drains now, before low ground floods. Fire and rescue: 0800 121 222.', 'Karamoja News, ICPAC', 'rain'],
        ['Take thin or weak children for a health check.', 'Save the Children', 'food']
      ]
    },
    {
      id: 'moroto', name: 'Moroto', level: 'mild', effect: 'both',
      sub: 'Not as hard hit, but careful water use',
      standfirst: 'A milder reading than the north, with the same instruction: use water carefully.',
      full: [
        'Moroto is having a mild [[drought]].',
        'This area is not as hard hit as Kotido or Kaabong, but it still needs careful water use to protect local herds and household reserves.',
        'The regional climate centre gives the Karamoja cluster a {{63 percent}} chance of above-normal rain from October to December.',
        'That is good for pasture and water points. It also raises the [[risk]] of flooding and landslides in flood-prone places.'
      ],
      short: [
        'Moroto is in a mild [[drought]]. Use water carefully to protect herds and household reserves.',
        'Above-normal rain is likely through December. Good for pasture, but watch flood-prone ground.'
      ],
      actions: [
        ['Protect your water stores and the water points your herds use. Water office: 0200 907 749.', null, 'pasture'],
        ['Check low ground near you. It floods first when rain keeps on.', 'FEWS NET', 'rain']
      ]
    },
    {
      id: 'napak', name: 'Napak', level: 'mild', effect: 'both',
      sub: 'Careful water use for herds',
      standfirst: 'Mild drought. The same guidance as Moroto and Amudat.',
      full: [
        'Napak is having a mild [[drought]].',
        'Not as hard hit, but careful water use is still needed for local herds and household reserves.',
        'Livestock are already moving. Low water availability has started to drive migrations earlier than usual, which normally begin in November.',
        'If you are moving animals, plan your routes early.'
      ],
      short: [
        'Napak is in a mild [[drought]]. Keep using water carefully.',
        'Livestock migrations have started early this year. Plan your routes ahead.'
      ],
      actions: [
        ['Move herds early and plan the route before you go.', 'FEWS NET', 'pasture'],
        ['Protect your water stores at home.', null, 'dry']
      ]
    },
    {
      id: 'amudat', name: 'Amudat', level: 'mild', effect: 'both',
      sub: 'Dry through the season, rain now coming',
      standfirst: 'Named by FEWS NET as part of the very dry eastern belt, now rated mild.',
      full: [
        'Amudat is having a mild [[drought]].',
        'FEWS NET reported the belt from Kaabong to Amudat was very dry through the season.',
        'The rains now arriving should help pasture and water points here.',
        'Government plans to distribute short-cycle and drought-tolerant seed for off-season planting. Ask your local council whether it has reached your area.'
      ],
      short: [
        'Amudat is in a mild [[drought]], after a very dry season.',
        'Short-cycle and drought-tolerant seed is being distributed for off-season planting. Ask your local council.'
      ],
      actions: [
        ['Ask about fast-growing seed that stands up to dry spells.', 'FEWS NET', 'crop'],
        ['Plant with this rain where the ground is not already soaked.', null, 'rain']
      ]
    },
    {
      id: 'nabilatuk', name: 'Nabilatuk', level: 'normal', effect: 'helps',
      sub: 'Normal conditions this season',
      standfirst: 'One of the three districts with normal conditions. Good news, said as good news.',
      full: [
        'On a more hopeful note, Nabilatuk has normal conditions this season.',
        'This is good news for gardens, for animals, and for water sources as we come out of the main harvest.',
        'Normal here does not mean the region is fine. Neighbouring districts are still in [[drought]], and support is still running.'
      ],
      short: [
        'Nabilatuk has normal conditions this season. Good for gardens, animals and water sources.',
        'Neighbouring districts are still in drought.'
      ],
      actions: [
        ['Build water stores now, before the next dry months. Water office: 0200 907 749.', null, 'pasture']
      ]
    },
    {
      id: 'nakapiripirit', name: 'Nakapiripirit', level: 'normal', effect: 'helps',
      sub: 'Normal conditions this season',
      standfirst: 'Normal conditions, with the same caution about flooding as everywhere else.',
      full: [
        'Nakapiripirit also has normal conditions this season.',
        'Good for gardens, animals and water sources as we transition out of the main harvest.',
        'With above-normal rain likely through December, keep an eye on low ground and drainage even here.'
      ],
      short: [
        'Nakapiripirit has normal conditions. Good for gardens, animals and water.',
        'Above-normal rain is still likely. Watch drainage and low ground.'
      ],
      actions: [
        ['Clear your drains before the heavier rain arrives. Fire and rescue: 0800 121 222.', null, 'rain']
      ]
    },
    {
      id: 'abim', name: 'Abim', level: 'unstated', effect: 'both',
      sub: 'Condition not named in the script',
      standfirst: 'The counts say one more district is mild and one more is normal. The script does not say which of Abim and Karenga is which.',
      full: [
        'For Abim we do not have a district reading we can broadcast.',
        'The regional counts are clear: two districts in moderate [[drought]], four mild, three normal.',
        'But the script names only five districts, and Abim is not one of them.',
        'Do not guess on air. Say what is true for the region, and tell listeners we will confirm this district as soon as we have it.'
      ],
      short: [
        'We do not have a confirmed reading for Abim.',
        'Give the regional picture and say we will confirm this district when we have it.'
      ],
      actions: [
        ['Check with the project team before you read anything on air.', null, 'gap']
      ]
    },
    {
      id: 'karenga', name: 'Karenga', level: 'unstated', effect: 'both',
      sub: 'Condition not named in the script',
      standfirst: 'Same as Abim. The count is known, the district is not named.',
      full: [
        'For Karenga we do not have a district reading we can broadcast.',
        'The regional counts are clear, but the script names only five of the nine districts and Karenga is not one of them.',
        'Do not guess on air. Give the regional picture and confirm the district later.'
      ],
      short: [
        'We do not have a confirmed reading for Karenga.',
        'Give the regional picture and confirm this district when we have it.'
      ],
      actions: [
        ['Check with the project team before you read anything on air.', null, 'gap']
      ]
    }
  ],

  /* The call-in block. The script ends on this every time: the programme is a
     two-way thing, and the questions are as much the product as the figures. */
  callIn: {
    title: 'Now this is where we need YOUR voice',
    questions: [
      'How are the recent rains affecting your household, your animals, and your water point?',
      'Are you seeing pasture recover, or are you still walking far to find water?',
      'Have you received food support or seed? Has your child been screened for malnutrition?',
      'Do you know of any local or NGO efforts helping families in your district?'
    ],
    close: 'Call our live hotline, or send us a message on WhatsApp. Your stories matter to us and to the wider community.'
  },

  updates: [
    { id: 'u-icpac', date: '2026-11-20',
      title: 'Expect heavier rain than usual through December',
      body: 'Good for pasture, but low ground will flood. Clear drains and move herds off river flats.',
      src: 'ICPAC seasonal outlook, via Karamoja News' },
    { id: 'u-ipc', date: '2026-11-12',
      title: 'A quarter more children need hunger care',
      body: '154,200 young children now, up from 122,100 last season. Take thin infants for care.',
      src: 'Save the Children, citing IPC' },
    { id: 'u-monitor', date: '2026-10-21',
      title: '98 percent of crops failed across Karamoja',
      body: 'Almost nothing was harvested. 19 people in Kotido have died of hunger.',
      src: 'Daily Monitor' }
  ],

  /* =======================================================================
     THE SEASON, AS A DATED SPINE.

     The script gives ONE district reading, taken on 20 November. It does not
     give a week-by-week severity curve, and we are not going to invent one.
     What the record DOES give is a set of dated events and a set of standing
     conditions with start dates, and that is enough to answer the question a
     presenter actually has in week five: is this still true?

     `months`   what the record says happened, month by month. A month the
                record does not speak to separately is marked `thin`, and
                says so on screen rather than filling the gap.
     `standing` a condition with a start and, where the record gives one, an
                end. `basis` is the honest part: 'started' means the record
                dates the condition itself; 'recorded' means we only know
                when it entered the record.
     `scene`    which ambient the screen takes. Derived from documented
                rainfall state, never from severity.
     ======================================================================= */
  /* The categories an alert can carry. `fed` says whether anything in the
     record currently produces one; the six marked false are in the agreed
     taxonomy but have no source yet (Catherine owns that question). A pin
     and an alert row both read their glyph and tint from here. */
  cats: {
    rain:   { label: 'Rain',       fed: true  },
    dry:    { label: 'Drought',    fed: true  },
    crop:   { label: 'Crops',      fed: true  },
    food:   { label: 'Food',       fed: true  },
    health: { label: 'Health',     fed: true  },
    aid:    { label: 'Response',   fed: true  },
    season: { label: 'Season',     fed: true  },
    gap:    { label: 'No reading', fed: true  },
    heat:   { label: 'Heat',       fed: false },
    water:  { label: 'Water',      fed: false },
    stock:  { label: 'Livestock',  fed: true  }, pasture: { label: 'Pasture', fed: true }
  },

  timeline: {
    from: '2026-03',
    to: '2027-02',
    note: 'The record dates events, not a weekly severity curve. Months the script does not speak to separately are marked.',

    months: [
      { id: '2026-03', label: 'Mar', full: 'March 2026', scene: 'growing', phase: 'observed', thin: true,
        head: 'The March to September growing season opens.',
        src: 'Programme record. The script names the season but not this month.' },
      { id: '2026-04', label: 'Apr', full: 'April 2026', scene: 'growing', phase: 'observed', thin: true,
        head: 'The growing season is under way.',
        src: 'No separate reading for this month on record.' },
      { id: '2026-05', label: 'May', full: 'May 2026', scene: 'growing', phase: 'observed', thin: true,
        head: 'The growing season is under way.',
        src: 'No separate reading for this month on record.' },
      { id: '2026-06', label: 'Jun', full: 'June 2026', scene: 'dry', phase: 'observed',
        head: 'The dry period begins. The rains are withheld from June to August.',
        src: 'Uganda Ministry of Water and Environment.' },
      { id: '2026-07', label: 'Jul', full: 'July 2026', scene: 'dry', phase: 'observed',
        head: 'The government declares a drought and opens a six-month emergency response across all nine districts.',
        src: 'Broadcast script. 300,000 households targeted.' },
      { id: '2026-08', label: 'Aug', full: 'August 2026', scene: 'dry', phase: 'observed',
        head: 'The dry period runs to the end of August.',
        src: 'Uganda Ministry of Water and Environment.' },
      { id: '2026-09', label: 'Sep', full: 'September 2026', scene: 'late', phase: 'observed',
        head: 'The September to December rains are due. They begin late.',
        src: 'Uganda Ministry of Water and Environment.' },
      { id: '2026-10', label: 'Oct', full: 'October 2026', scene: 'rain', phase: 'observed',
        head: 'Near-total crop loss is reported across the sub-region, and the first deaths from starvation in Kotido.',
        src: 'Daily Monitor, 21 October 2026.' },
      { id: '2026-11', label: 'Nov', full: 'November 2026', scene: 'rain', phase: 'observed',
        head: 'The district readings go to air. Two districts are in moderate drought, and the rain now arriving carries its own danger.',
        src: 'Broadcast script, 20 November 2026.' },
      { id: '2026-12', label: 'Dec', full: 'December 2026', scene: 'rain', phase: 'projected',
        head: 'Above-normal rain is expected to continue through December.',
        src: 'ICPAC seasonal outlook. Projected, not observed.' },
      { id: '2027-01', label: 'Jan', full: 'January 2027', scene: 'ahead', phase: 'projected',
        head: 'The six-month emergency response opened in July reaches its end.',
        src: 'Broadcast script. Projected from the declared six-month term.' },
      { id: '2027-02', label: 'Feb', full: 'February 2027', scene: 'ahead', phase: 'projected',
        head: 'The IPC projection window closes.',
        src: 'IPC analysis, November 2026 to February 2027. Projected, not observed.' }
    ],

    standing: [
      { id: 's-dry', arrived: '2026-08-07T17:30:00+03:00', from: '2026-06', to: '2026-08', basis: 'started', tone: 'warning', cat: 'pasture',
        label: 'No rain from June to August',
        body: 'Three dry months left water points low and pasture thin.',
        act: ['Ask your local council which water points still work. Water office: 0200 907 749.', 'Broadcast script, November 2026'],
        src: 'Uganda Ministry of Water and Environment' },
      { id: 's-declared', arrived: '2026-08-07T17:30:00+03:00', from: '2026-07', to: '2027-01', basis: 'started', tone: 'moderate', cat: 'dry',
        label: 'Government declared drought in all nine districts',
        body: 'Help runs for six months and reaches 300,000 homes.',
        act: ['Ask your local council or health worker how to sign up.', 'Broadcast script, November 2026'],
        src: 'Broadcast script. Six-month emergency response, 300,000 households' },
      { id: 's-late', arrived: '2026-10-02T14:15:00+03:00', from: '2026-09', to: null, basis: 'started', tone: 'warning', cat: 'rain',
        label: 'The rains came late this season',
        body: 'Planting slipped past its window, so this harvest will be small.',
        act: ['Ask your sub-county office about seed that ripens quickly.', 'Broadcast script, November 2026'],
        src: 'Uganda Ministry of Water and Environment' },
      { id: 's-loss', arrived: '2026-11-12T08:50:00+03:00', from: '2026-10', to: null, basis: 'started', tone: 'moderate', cat: 'crop',
        label: '98 percent of crops failed across Karamoja',
        body: 'Families have almost nothing to harvest this year. Most will need to buy food.',
        act: ['Ask your local council how to register for food or cash help.', 'Broadcast script, November 2026'],
        src: 'Daily Monitor, 21 October 2026' },
      { id: 's-deaths', arrived: '2026-11-14T11:05:00+03:00', from: '2026-10', to: null, basis: 'started', tone: 'moderate', cat: 'food',
        districts: ['kotido'],
        label: '19 people in Kotido have died of hunger',
        body: 'Food ran out here months ago. Take thin or weak children for care now.',
        act: ['Ask the village health team to visit anyone too weak to walk. Health line: 0800 100 066.', 'Broadcast script, November 2026'],
        src: 'Daily Monitor, 21 October 2026' },
      /* The window ran to December until 2026-12-13. The SERVIR Uganda
         hotspot page's November update says the rains are expected to
         continue into early 2027, which is two months of flood exposure
         our own reading was telling presenters had ended. The household
         action is unchanged: clearing drains and moving herds off low
         ground is what a listener does either way. What changed is how
         long they have to keep doing it. */
      { id: 's-rain', arrived: '2026-11-06T15:20:00+03:00', from: '2026-10', to: '2027-02', basis: 'started', tone: 'info', cat: 'rain',
        label: 'Expect heavier rain than usual',
        body: 'The forecast says more rain than normal, running into early 2027.',
        act: ['Clear drains and move herds off low ground. Fire and rescue: 0800 121 222.', 'ICPAC seasonal outlook'],
        src: 'ICPAC seasonal outlook, October to December, 63 percent chance. Extended window: SERVIR Uganda hotspot analysis, November update', srcPage: 'servir' },

      /* Karamoja is rated act now partly for being flood-prone, and a
         response is already moving. Nothing on the board said so: every
         flood reading we had told a listener what to do themselves, and
         none told them help was being placed nearby or that they could
         ask whether their own area was on the mapped list. That is the
         kind of thing a presenter can only pass on if somebody puts it
         in front of them. Sourced to the Daily Monitor report the
         hotspot analysis cites as U1, not to the analysis itself. */
      { id: 's-flood', arrived: '2026-11-20T09:00:00+03:00', from: '2026-10', to: null, basis: 'started', tone: 'warning', cat: 'aid',
        label: 'Supplies are being moved in before the rains',
        body: 'The government and Red Cross have mapped areas at risk of landslides and flooding.',
        act: ['Ask your sub-county if your area is on the risk list. Red Cross: 0800 211 088.', 'Daily Monitor'],
        src: 'Daily Monitor, 27 October 2026, via the SERVIR Uganda hotspot analysis', srcPage: 'servir' },
      /* A proper name belongs in the body, never the headline
         (2026-12-13, Pradeep, revising his own 2026-12-12 call).

         This rule outlived the reading it was written on. s-enso, the hand
         written ocean card, was removed the same day: tools/fetch_live_alerts.py
         now produces auto-enso from NOAA's Oceanic Nino Index every morning,
         carrying the live figure, and two cards saying the same thing with
         only one of them current is exactly the drift this file exists to
         stop. The rule below is enforced in that generator now, which is why
         it is still written out here in full.

         The 12 Dec decision took "El Nino" out of this reading entirely,
         on the grounds that it names a pattern rather than describing one.
         Half right. It does not belong in the headline, which has to land
         on its own. But a name is a HANDLE: the listener will hear it from
         government radio, from the sub-county, from an NGO at the market.
         If our broadcast is the only one that never says it, they cannot
         tie our warning to the thing everyone else is naming, and the
         alternative is absurd on its face ("there will be extra water in
         the sea"). So the rule is: the headline says what is happening,
         the body names it. The same goes for a named storm or flood.

         The strength was never here either. "Warmer than usual" is true
         of half a degree; NOAA has this at +2.5 and better than a 90
         percent chance of a very strong event, running into early 2027.
         This card's whole job is to make the rain reading believable, so
         the magnitude is the part that was doing the work.

         The Ngakarimojong chart carries 'el nino' (Eputiput), so the name
         now reaches the body in both languages. */
      /* Re-issued with the 20 Nov release (2026-12-11). This is the ONE
         district reading in the fixture that lands inside the three-day
         new window, which is what gives Kotido and Kaabong their radar
         sweep; without it nothing on the map is ever new and the state
         cannot be seen. Like every `arrived` here it is a modelled ingest
         time, not a quoted fact: the reading itself still describes
         September, which is why its body says so. Put it back to
         '2026-10-30T10:35:00+03:00' to quiet the map. */
      { id: 's-moderate', arrived: '2026-11-20T09:12:00+03:00', from: '2026-09', to: null, basis: 'recorded', tone: 'moderate', cat: 'pasture',
        districts: ['kotido', 'kaabong'],
        reading: true, short: 'Moderate drought',
        label: 'Moderate drought in Kotido and Kaabong',
        body: 'Water and pasture are worst here. This reading is from September, so check locally.',
        act: ['Ask your local council which water points still have water. Water office: 0200 907 749.', 'Broadcast script, September 2026'],
        src: 'Broadcast script, September 2026' },
      { id: 's-mild', arrived: '2026-10-30T10:35:00+03:00', from: '2026-09', to: null, basis: 'recorded', tone: 'mild', cat: 'pasture',
        districts: ['moroto', 'napak', 'amudat'],
        reading: true, short: 'Mild drought',
        label: 'Mild drought in Moroto, Napak and Amudat',
        body: 'Pasture here is thin but holding. This reading is from September, so check locally.',
        src: 'Broadcast script, September 2026' },
      /* Was "Normal conditions in Nabilatuk and Nakapiripirit" (fixed
         2026-12-13). Our September drought reading puts these two at normal,
         and the SERVIR hotspot analysis we link to as "See more" rates ALL
         NINE districts "act now" on a different basis: El Nino exposure,
         agro-pastoral livelihoods and food insecurity, not drought class.
         Both are true, but a presenter reading the old headline could tell
         listeners those districts are fine while the page behind our own
         source link says act now. So the headline states the local fact and
         the body states the regional rating. */
      /* Livestock, added 2026-12-13. The board carried nothing on animals,
         in a region the hotspot analysis classifies as agro-pastoral. Its
         interventions are food aid first and then "vaccinate livestock and
         rehabilitate water points"; its one "what to watch" is livestock
         condition into the 2027 lean season. Sourced to FAO GIEWS, which is
         where that guidance comes from (G1 in the platform's own table),
         rather than to the platform page that relays it. */
      { id: 's-stock', arrived: '2026-11-18T09:00:00+03:00', from: '2026-10', to: null, basis: 'started', tone: 'warning', cat: 'stock',
        label: 'Get herds vaccinated before the rains',
        body: 'Animals are the main livelihood here. Wet ground spreads disease and losing them now means no income through 2027.',
        act: ['Ask your sub-county which water points work now. Ask when vaccination comes next.', 'FAO GIEWS'],
        src: 'FAO GIEWS anticipatory actions, via the SERVIR Uganda hotspot analysis', srcPage: 'servir' },
      { id: 's-normal', arrived: '2026-10-30T10:35:00+03:00', from: '2026-09', to: null, basis: 'recorded', tone: 'normal', cat: 'pasture',
        districts: ['nabilatuk', 'nakapiripirit'],
        reading: true, short: 'Pasture holding',
        label: 'Pasture and water are holding in Nabilatuk',
        body: 'No drought here, but other districts have it worse. The region still needs food and livestock help.',
        src: 'Broadcast script, September 2026. Regional rating: SERVIR Global Risk Platform', srcPage: 'servir' },
      /* The "no local reading" notice is GONE (2026-12-13, Pradeep: "if
         there is a circle, it means there should be an alert"). It was a
         row in the feed, a chip in the filters and a circle on the map,
         and all three promised something to read where there was nothing.
         Abim and Karenga still carry their names on the map; they simply
         carry no circle, which is now the map's one rule: a circle is a
         reading. The absence shows as absence.

         The `gap` category stays defined in `cats` above as a label, so a
         future reading can use it, but nothing claims it today. */
      /* A reading carries its local text as ngk: { label, body }, written or
         checked by a speaker, never machine translated (see localText() in
         board.js). Until one is present the push sheet sends English and
         says so rather than labelling English as a Ngakarimojong draft. */
      { id: 's-ipc', arrived: '2026-11-20T09:12:00+03:00', from: '2026-11', to: '2027-02', basis: 'started', tone: 'moderate', cat: 'food',
        label: '673,000 people face severe hunger',
        body: 'This runs from November to February. Most families will need food help.',
        act: ['Ask your sub-county office whether your home is on the help list.', 'IPC analysis, November 2026 to February 2027'],
        src: 'IPC analysis, November 2026 to February 2027' },
      { id: 's-child', arrived: '2026-11-20T09:12:00+03:00', from: '2026-11', to: '2027-02', basis: 'started', tone: 'moderate', cat: 'health',
        label: '154,200 young children need hunger care',
        body: 'That is a quarter more than last season.',
        act: ['Take thin or weak infants to a health centre. Child helpline: 116.', 'Save the Children'],
        src: 'Save the Children, citing IPC' },
      { id: 's-support', arrived: '2026-09-25T12:00:00+03:00', from: '2026-07', to: '2027-01', basis: 'started', tone: 'info', cat: 'aid',
        districts: ['kotido', 'kaabong', 'moroto'],
        label: 'Cash and food help are running here',
        body: 'Nutrition care runs alongside it. Ask your council or health worker how to sign up.',
        src: 'Broadcast script, three hardest-hit districts' },

      /* ===== LIVE ALERTS: GENERATED, DO NOT EDIT BY HAND =====

         tools/fetch_live_alerts.py rewrites everything between these two
         markers on each run and never touches a line outside them, so the
         readings above are yours and stay put. A generated entry carries
         gen: true and the time it was fetched. Its ngk, if a speaker ever
         writes one, is carried forward by id across runs.

         Nothing reaches this block until it has passed tools/check_copy.py
         as a staged list, so a generated reading that breaks a copy gate is
         dropped rather than shipped. */

      { id: "auto-dry-amudat",
        gen: true,
        fetched: "2026-12-18T08:57:49Z",
        arrived: "2026-12-18T08:57:48Z",
        from: "2026-12",
        to: null,
        basis: "recorded",
        tone: "warning",
        cat: "dry",
        districts: ["amudat"],
        label: "No rain in Amudat for 10 days",
        body: "Water points and pasture come under strain when this runs on.",
        act: ["Ask your local council which water points still work.", "Open-Meteo"],
        src: "Open-Meteo daily observations, 10 consecutive days under 1 mm to 2026-12-17" },
      { id: "auto-dry-karenga",
        gen: true,
        fetched: "2026-12-18T08:57:49Z",
        arrived: "2026-12-18T08:57:49Z",
        from: "2026-12",
        to: null,
        basis: "recorded",
        tone: "warning",
        cat: "dry",
        districts: ["karenga"],
        label: "No rain in Karenga for 11 days",
        body: "Water points and pasture come under strain when this runs on.",
        act: ["Ask your local council which water points still work.", "Open-Meteo"],
        src: "Open-Meteo daily observations, 11 consecutive days under 1 mm to 2026-12-17" },
      { id: "auto-dry-kotido",
        gen: true,
        fetched: "2026-12-18T08:57:49Z",
        arrived: "2026-12-18T08:57:47Z",
        from: "2026-12",
        to: null,
        basis: "recorded",
        tone: "warning",
        cat: "dry",
        districts: ["kotido"],
        label: "No rain in Kotido for 11 days",
        body: "Water points and pasture come under strain when this runs on.",
        act: ["Ask your local council which water points still work.", "Open-Meteo"],
        src: "Open-Meteo daily observations, 11 consecutive days under 1 mm to 2026-12-17" },
      { id: "auto-dry-moroto",
        gen: true,
        fetched: "2026-12-18T08:57:49Z",
        arrived: "2026-12-18T08:57:48Z",
        from: "2026-12",
        to: null,
        basis: "recorded",
        tone: "warning",
        cat: "dry",
        districts: ["moroto"],
        label: "No rain in Moroto for 10 days",
        body: "Water points and pasture come under strain when this runs on.",
        act: ["Ask your local council which water points still work.", "Open-Meteo"],
        src: "Open-Meteo daily observations, 10 consecutive days under 1 mm to 2026-12-17" },
      { id: "auto-dry-nabilatuk",
        gen: true,
        fetched: "2026-12-18T08:57:49Z",
        arrived: "2026-12-18T08:57:48Z",
        from: "2026-12",
        to: null,
        basis: "recorded",
        tone: "warning",
        cat: "dry",
        districts: ["nabilatuk"],
        label: "No rain in Nabilatuk for 11 days",
        body: "Water points and pasture come under strain when this runs on.",
        act: ["Ask your local council which water points still work.", "Open-Meteo"],
        src: "Open-Meteo daily observations, 11 consecutive days under 1 mm to 2026-12-17" },
      { id: "auto-dry-nakapiripirit",
        gen: true,
        fetched: "2026-12-18T08:57:49Z",
        arrived: "2026-12-18T08:57:48Z",
        from: "2026-12",
        to: null,
        basis: "recorded",
        tone: "warning",
        cat: "dry",
        districts: ["nakapiripirit"],
        label: "No rain in Nakapiripirit for 10 days",
        body: "Water points and pasture come under strain when this runs on.",
        act: ["Ask your local council which water points still work.", "Open-Meteo"],
        src: "Open-Meteo daily observations, 10 consecutive days under 1 mm to 2026-12-17" },
      { id: "auto-dry-napak",
        gen: true,
        fetched: "2026-12-18T08:57:49Z",
        arrived: "2026-12-18T08:57:48Z",
        from: "2026-12",
        to: null,
        basis: "recorded",
        tone: "warning",
        cat: "dry",
        districts: ["napak"],
        label: "No rain in Napak for 11 days",
        body: "Water points and pasture come under strain when this runs on.",
        act: ["Ask your local council which water points still work.", "Open-Meteo"],
        src: "Open-Meteo daily observations, 11 consecutive days under 1 mm to 2026-12-17" },
      { id: "auto-enso",
        gen: true,
        fetched: "2026-12-18T08:57:49Z",
        arrived: "2026-12-18T08:57:49Z",
        from: "2026-12",
        to: null,
        basis: "recorded",
        tone: "warning",
        cat: "season",
        label: "Heavy rain is likely into early 2027",
        body: "A strong El Nino, at plus 2.73. Low ground and crossings flood first.",
        act: ["Clear drains and check roofs now. Fire and rescue: 0800 121 222.", "Uganda Fire and Rescue Services"],
        src: "NOAA CPC Oceanic Nino Index, SON 2026" },

      /* ===== END LIVE ALERTS ===== */
    ]
  },

  caveat: {
    title: 'Say this if a caller asks where it comes from',
    body: 'The figures in this programme come from several independent sources: national and regional forecasters, food security and humanitarian analysts, and our own analysis of satellite rainfall data. We bring them together and explain what they mean for Karamoja. The district readings are an analysis, not an official government forecast.'
  }
};

/* the view layer still reads window.KENYA; keep one name for it */
window.KENYA = window.KARAMOJA;

/* ---------------------------------------------------------------
   Derived fields. The eyebrow is the one line the reader shows above a
   district name: the reading, in the words the script uses for it.
   Kept here rather than in the view so that adding a country stays a
   data change.
   --------------------------------------------------------------- */
(function (D) {
  var EYE = {
    moderate: 'Moderate drought. Severe strain on livestock and late crops.',
    mild:     'Mild drought. Careful water use for herds and reserves.',
    normal:   'Normal conditions this season.',
    unstated: 'No district reading on record.'
  };
  D.districts.forEach(function (d) { d.eyebrow = EYE[d.level]; });
})(window.KARAMOJA);
