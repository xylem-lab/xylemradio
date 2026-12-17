/* Machine Ngakarimojong for the 15 standing readings.

   NOT a speaker's text. Sunflower (Sunbird AI) translated each reading
   through api.sunbird.ai on 13 December 2026, then applyGlossary() in
   ngakarimojong.js put Gordon's workshop word back wherever the model had
   reached for its own: akamu to awonite for drought, and five more. The
   same pass folds the eng character to the chart's Ng spelling.

   Measured before the swap, on the 13 readings standing that day: the
   model used the workshop's agreed word ZERO times out of six chances.
   That is why the swap exists, and why this file is not simply the API
   output. The eight line 4s re-translated later the same day went the same
   way: the glossary pass put a workshop word back into every one of them.

   Line 4 was refreshed on 13 December after the instructions changed, six
   of them gaining a phone number, and after the line started being
   resolved the way board.js resolves it, so five readings now carry their
   district's own action rather than their own. Lines 1 to 3 are untouched
   from the first pass: re-translating a sentence that has not moved only
   trades one draft for another and throws away whatever the first got
   right.

   BAKED IN, not fetched. Three reasons. The API takes about seven seconds
   a reading, which is far too slow for a sheet somebody opens to press one
   button. These thirteen do not change between runs, so fetching them
   again every time buys nothing. And a browser call would put the API key
   in page source, where anyone loading the board can read it; nothing here
   needs a key at all.

   This is NOT the  field in data.js. That one is reserved for text a
   speaker wrote or checked, and it still has no entries. When Gordon's
   text lands, it wins and this file stops being read for that reading. */
(function () {
  window.MACHINE_NGK = {
    "auto-dry-abim": "Emam akiru alo Abim adaun ngirwa 10\nAbim, Uganda\nEpedorete aiboisio nuka akipi ka aipit akitiya nguna aronok apaki ngina itiyaa ngun.\nKingit ekansulo kon ngolo eyai aiboisit ngina eringa isitiyaete akipi.",
    "auto-dry-karenga": "Emam akiru alo Karenga adaun ngirwa 10\nKarenga, Uganda\nEpedorete aiboisio nguna a ngakipi ka nguna a ngikito akitiya nguna aronok apaki ngina itiyaa inges.\nKingit ekansulo kon ngolo a ngitunga ngulu eringa itiyae ngakipi.",
    "auto-dry-kotido": "Emam edou alo Kotido adaun ngirwa 10\nKotido, Uganda\nEpedorete aiboisio nguna a ngakipi ka nguna a ngikito akitiya nguna aronok ani kiyatakinor ngun.\nKingit ekansulo kon ngolo eyai ngakipi nguna eringa itiyae.",
    "auto-dry-nabilatuk": "Emam akiru alo Nabilatuk adaun ngirwa 10\nNabilatuk, Uganda\nEpedorete aiboisio nu akimuj ka akipi akiyengun apaki ngina itiyaa ngakiro ngun.\nKingit ekansulo kon ngolo eyai aiboisit ngina eringa itiyae.",
    "auto-dry-napak": "Emam edou Napak adaun ngirwa 10\nNapak, Uganda\nEpedorete aiboisio nu akile ka akipi akitiya nguna aronok erae kiyatakinor ngun.\nKingit ekansulo kon ngolo eyai aiboisit ngina itiyae ngakipi.",
    "auto-enso": "Epedori akiru naepol ayaun ageunet naka 2027\nKotoma Karamoja, Uganda\nEputiput loegogong, keda +2.73. Ejaasi alupok nuikidioko ka aiboisio nu elomarete akipi losodit.\nKilacakinete irotin lu elosere akipi ka koanyanaar atuluru kwapekwana. Akim ka alakun: 0800 121 222.",
    "s-child": "Idwe ngulu edisiak 154,200 ekotosi akiyar ngina nyamat\nAneni a Karamoja, Uganda\nErae ngin atutubet ngina apolon akilo apaki ngina atubor.\nYanga ngidwe ngulu cicik kori ngulu epalag tooma aiboisit ngina angaleu. Etelekaaran ngolo ka idwe: 116.",
    "s-deaths": "Itunga 19 alo Kotido atwakata anguna ka etenge\nKotido, Uganda\nApotu inyamat kiyalolongi ne ilapio lu atuboros. Yau ngidwe ngulu epalag ka ngulu edisiak anguna ka akiyok ikes tokona.\nYanga ngidwe ngulu cicik kori ngulu epalag tooma aiboisit ngina eyai amukian. Etelebision ngolo a ngidwe: 116.",
    "s-declared": "Abu apugan kolimok atemar ejai awonite aiboisio ngun ikanyaongon\nKotoma Karamoja, Uganda\nIngarakinit akiro ngun adaun ilapio ikanyape ido edoluni ngikalia 300,000.\nKingit ekansulo kon kori eswaman ngolo ka angaleu epone loka aiwadikaun.",
    "s-dry": "Emam akiru ageun Olap Loikanyetape tari Olap Loitomonetadiop\nAni Karamoja, Uganda\nIyarei ngilapyo ngulu aoyak ikes itiditeuna ngakipi ka ngalupok.\nKingit ekansulo kon ngolo a kwap ngakiro nguna eringa itiyae. Ewai ngolo a ngakipi: 0200 907 749.",
    "s-flood": "Eutai aijulakin iboro eringa edou nyedoi\nKotoma Karamoja, Uganda\nEjaasi apugan ka Red Cross keda akiro nuikamunitos aiboisio nuepedorete aibiror ka akalele.\nKingit ekalokon ngolo a sub-county erae eyai aiboisit kon neni eyakar akidupori. Red Cross: 0800 211 088.",
    "s-ipc": "Itunga 673,000 ejaas ka etenge loepol noi\nKotoma Karamoja, Uganda\nErai na ageun Olap Loitomonetadiop kitoni Olap Loiyareit. Ikalia luipu epote akiwar aingarakinio naka inyamat.\nIngisak eyapiesi kon loka sub-county arai ejai ekal kon toma aiwadikaeta nuka aingarakinio.",
    "s-late": "Abu edou kisyak akipor apaki na\nKotoma Karamoja, Uganda\nAponi kisibwounai akoru, angun erai akilem na ngina edit.\nKingit eyapiesi kon ngolo a sub-county nuikamunitos ekinyomit ngolo epoloi atipei.",
    "s-loss": "98 ngikaru ngulu a ngimomwa apotu tolemutu Karamoja\nAni erai Karamoja, Uganda\nEjaasi ngikalia ka ngiboro ngidi ngulu epedorete akilem ekaru lo. Epedorete ngulu alalak agwelun akimuj.\nKingit ekansulo kon ngolo a kwap epite ngolo iwadikaere akingarakinio ngina a akimuj kori ngina a ikapun.",
    "s-mild": "Eringa awonite ngina edit alo Moroto, Napak ka Amudat\nMoroto, Napak ka Amudat, Uganda\nEpedori akipi akitiya ngina edit nai eyai. Erae akirot na ngina elomunit anakaru ngina a ngikaru ngikanikaomwon, angun kireo aiboisit kon.\nKiyok ngakipi kon ka ngakipi nguna itosomaete ngamesekin kon. Ewai ngolo a ngakipi: 0200 907 749.",
    "s-moderate": "Ejai awonite ngina edit alo Kotido ka Kaabong\nKotido ka Kaabong, Uganda\nAkipi ka aiboisio nu itorere ngamesekin ikes erono nooi. Erae akirot na ngina elomunit alo Olap Loikanyetaongon, nai toanyuwa a ne alotaun kon.\nKisibwouna ngityang sek. Elosi ikes atipei akilo ngina etapit.",
    "s-normal": "Ejaasi aiboisit ka akipi Nabilatuk\nNabilatuk ka Nakapiripirit, Uganda\nEmamete awonite ne, nai ejaasi idisitriktan ice ka awonite naepol noi. Eringa atutubet ngin ekoto agangat naka inyamat ka itiang.\nKisubakisi ngiboro ngulu eya ngakipi tokona, eringa nyedolo ngilapyo ngulu awonite. Eofisi ngolo a ngakipi: 0200 907 749.",
    "s-rain": "Ekot iyes akigeno edou loepol adepar ngolo etapit\nKotoma Karamoja, Uganda\nEbala akimorikina ebe ebuni akiru ngina epol nooi, akitodol ageunet naka 2027.\nKilipit akipi ka tolema ngamesekin alokwap. Akim ka alakun: 0800 121 222.",
    "s-stock": "Kilipite ngityang akitacakinio eringa edou nyedoi\nAni Karamoja, Uganda\nErae ngityang ngulu epolok nooi a ngiboro a ngulu itiyaete ikes. Ekiwale ngina etepia eyauni adeka ka akinyasun ikes tokona apolou keng erae amamukar ikapun alotooma 2027.\nKingitakinae ngitunga ngulu a sub-county ngolo itiyae ngakipi tokona. Kingitakinae apaki ngina ebunio akimuk kire.",
    "s-support": "Ejaasi ikapun ka ingarakinio a ngamuja ne\nKotido, Kaabong ka Moroto, Uganda\nEjai akiyatakinio ngina a ngamuja. Kingit ekansulo kon kori eswaman ngolo a ngaokot epite ngolo iwadikaere.\nKingit ekansulo kon epite ngolo ayaunere akirot naka aingarakinio a ngina apugan."
  };

  /* Held back: these failed a gate in ngakarimojong.js, so
     machineText() does not see them and their cards fall back to
     English with the glossary rail. Nothing reads this object. */
  window.MACHINE_NGK_HELD = {

  };
}());
