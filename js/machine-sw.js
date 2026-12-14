/* Machine Swahili for the 15 standing readings.

   NOT a speaker's text, and not checked by one. Sunflower (Sunbird AI)
   translated each line through api.sunbird.ai, target language `swa`. It
   is offered in the push sheet as a machine draft and the sheet says so.

   NO GLOSSARY PASS, unlike machine-ngk.js. Gordon's workshop chart is
   Ngakarimojong vocabulary; applying it here would drop Ngakarimojong
   words into Swahili sentences. For the same reason the sheet hides the
   "Say it this way" rail in Swahili: those are the Ngakarimojong words
   for the terms, and they are not Swahili.

   NOBODY HAS CHECKED THESE. The Ngakarimojong drafts exist to be marked up
   at Gordon's workshops, which is a real review step with real speakers.
   Swahili has no such step in this project, so these drafts are further
   from verified than the Ngakarimojong ones, not closer, despite Swahili
   being the better served language. Find a speaker before this goes to a
   group that acts on it.

   TRANSLATED LINE BY LINE, then joined, so the API cannot change the line
   count. Each line is gated on its own against the English line it came
   from: no acronym runs, and within ceil(english * 1.5) + 3 words, the
   rule withinCeiling() applies in ngakarimojong.js.

   BAKED IN, not fetched, for the same three reasons machine-ngk.js is: the
   API takes seconds per line, these do not change between runs, and a
   browser call would put the API key in page source.

   Regenerate with tools/make_swahili.py when the English copy moves.
   Generated 2026-12-14. */

(function () {
  'use strict';

  window.MACHINE_SW = {
    "auto-enso": "Mvua kubwa inatarajiwa kuanza mwanzoni mwa 2027\nKote Karamoja, Uganda\nEl Nino kali, kwa kuongeza 2.73. Eneo la chini na mabonde yamefurika kwanza.\nSafisha mifereji na ukague paa sasa. Moto na uokoaji: 0800 121 222.",
    "s-child": "Watoto wadogo 154,200 wanahitaji huduma ya lishe.\nKote Karamoja, Uganda\nHiyo ni robo zaidi kuliko msimu uliopita.\nWapeleke watoto wachanga na dhaifu katika kituo cha afya. Simu ya msaada kwa watoto: 116.",
    "s-deaths": "Watu 19 katika Kotido wamekufa kwa njaa.\nKotido, Uganda\nChakula kiliisha hapa miezi kadhaa iliyopita. Chukua watoto wembamba au dhaifu kwa huduma sasa.\nWapeleke watoto wembamba au dhaifu katika kituo cha afya kilicho karibu zaidi. Simu ya msaada kwa watoto: 116.",
    "s-declared": "Serikali ilitangaza ukame katika wilaya zote tisa.\nKote Karamoja, Uganda\nMsaada unaendelea kwa miezi sita na kufikia nyumba 300,000.\nUliza baraza lako la mitaa au mfanyakazi wa afya jinsi ya kujisajili.",
    "s-dry": "Hakuna mvua kutoka Juni hadi Agosti\nKote Karamoja, Uganda\nMiezi mitatu ya ukame ilisababisha maji kupungua na malisho kuwa madogo.\nUliza baraza lako la mitaa ni maeneo gani ya maji bado yanafanya kazi. Ofisi ya Maji: 0200 907 749.",
    "s-flood": "Vifaa vinapelekwa kabla ya mvua.\nKote Karamoja, Uganda\nSerikali na Shirika la Msalaba Mwekundu wametambua maeneo yaliyo hatarini kupata maporomoko ya ardhi na mafuriko.\nUliza kata yako kama eneo lako liko kwenye orodha ya hatari. Msalaba Mwekundu: 0800 211 088.",
    "s-ipc": "Watu 673,000 wanakabiliwa na njaa kali.\nKote Karamoja, Uganda\nHii inaendelea kutoka Novemba hadi Februari. Familia nyingi zitahitaji msaada wa chakula.\nUliza ofisi ya kata yako kama nyumba yako iko katika orodha ya msaada.",
    "s-late": "Mvua zilikuja kuchelewa msimu huu\nKote Karamoja, Uganda\nMmea ulipita dirisha lake, hivyo mavuno haya yatakuwa madogo.\nUliza ofisi ya kata yako kuhusu mbegu ambayo huchanua haraka.",
    "s-loss": "Asilimia 98 ya mazao yalishindwa katika Karamoja\nKote Karamoja, Uganda\nFamilia hazina chochote cha kuvuna mwaka huu. Nyingi zitahitaji kununua chakula.\nUliza baraza lako la eneo jinsi ya kujiandikisha kupata msaada wa chakula au pesa taslimu.",
    "s-mild": "Ukame mdogo katika Moroto, Napak na Amudat\nMoroto, Uganda\nMashamba hapa ni madogo lakini yanadumu. Soma hii ni kutoka mwezi wa Septemba, hivyo angalia eneo lako.\nLinda hifadhi zako za maji na maeneo ya maji ambayo mifugo yako hutumia. Ofisi ya Maji: 0200 907 749.",
    "s-moderate": "Ukame wa wastani katika Kotido na Kaabong\nKotido, Uganda\nMaji na malisho ni mabaya zaidi hapa. Soma hii ni ya Septemba, hivyo angalia eneo lako.\nWapeleke watoto wembamba au dhaifu kwenye kituo cha afya kilicho karibu zaidi. Msaada kwa watoto: 116.",
    "s-normal": "Makao na maji yanapatikana Nabilatuk\nNabilatuk, Uganda\nHakuna ukame hapa, lakini wilaya nyingine zina tatizo kubwa zaidi. Kanda bado inahitaji msaada wa chakula na mifugo.\nJenga akiba ya maji sasa, kabla ya miezi mingine ya ukame. Ofisi ya Maji: 0200 907 749.",
    "s-rain": "Tarajia mvua nzito kuliko kawaida\nKote Karamoja, Uganda\nMatabiri yanatabiri mvua zaidi kuliko kawaida, hadi mwanzoni mwa 2027.\nSafisha mifereji na uondoe makundi ya wanyama kwenye maeneo ya chini. Moto na uokoaji: 0800 121 222.",
    "s-stock": "Wape wanyama chanjo kabla ya mvua\nKote Karamoja, Uganda\nWanyama ndio chanzo kikuu cha kipato hapa. Ardhi yenye unyevu inaeneza magonjwa na kuwapoteza sasa kunamaanisha hakuna mapato kufikia mwaka wa 2027.\nMuulize serikali ya kijiji ni maeneo gani ya maji yanayofanya kazi sasa. Muulize wakati wa chanjo utakapokuja tena.",
    "s-support": "Msaada wa pesa na chakula unatolewa hapa\nKotido, Uganda\nUtunzaji wa lishe unafanyika sambamba na hilo. Uliza baraza lako au mfanyakazi wa afya jinsi ya kujisajili.\nWapeleke watoto wembamba au dhaifu kwenye kituo cha afya kilicho karibu. Msaada wa watoto: 116.",
  };

  /* Held back: a line here broke a gate, so machineText() does not see the
     reading and its card falls back to English. Nothing reads this object. */
  window.MACHINE_SW_HELD = {
  };
}());
