/* Machine Ngakarimojong for the 13 standing readings.

   NOT a speaker's text. Sunflower (Sunbird AI) translated each reading
   through api.sunbird.ai on 13 December 2026, then applyGlossary() in
   ngakarimojong.js put Gordon's workshop word back wherever the model had
   reached for its own: akamu to awonite for drought, and five more. The
   same pass folds the eng character to the chart's Ng spelling.

   Measured before the swap: across the 13 readings the model used the
   workshop's agreed word ZERO times out of six chances. That is why the
   swap exists, and why this file is not simply the API output.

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
    "s-dry": "Emam akiru ageun Olap Loikanyetape tari Olap Loitomonetadiop\nAni Karamoja, Uganda\nIyarei ngilapyo ngulu aoyak ikes itiditeuna ngakipi ka ngalupok.\nKingit ekansulo kon ngolo eyai ngakipi nguna eringa itiyae.",
    "s-declared": "Abu apugan kolimok atemar ejai awonite aiboisio ngun ikanyaongon\nKotoma Karamoja, Uganda\nIngarakinit akiro ngun adaun ilapio ikanyape ido edoluni ngikalia 300,000.\nKingit ekansulo kon kori eswaman ngolo ka angaleu epone loka aiwadikaun.",
    "s-late": "Abu edou kisyak akipor apaki na\nKotoma Karamoja, Uganda\nAponi kisibwounai akoru, angun erai akilem na ngina edit.\nKingit eyapiesi kon ngolo a sub-county nuikamunitos ekinyomit ngolo epoloi atipei.",
    "s-loss": "98 ngikaru ngulu a ngimomwa apotu tolemutu Karamoja\nAni erai Karamoja, Uganda\nEjaasi ngikalia ka ngiboro ngidi ngulu epedorete akilem ekaru lo. Epedorete ngulu alalak agwelun akimuj.\nKingit ekansulo kon ngolo a kwap epite ngolo iwadikaere akingarakinio ngina a akimuj kori ngina a ikapun.",
    "s-deaths": "Itunga 19 alo Kotido atwakata anguna ka etenge\nKotido, Uganda\nApotu inyamat kiyalolongi ne ilapio lu atuboros. Yau ngidwe ngulu epalag ka ngulu edisiak anguna ka akiyok ikes tokona.\nKingit etimu ngolo a ngangaleu alore aipejokin idiotunganan daadang ngini epalag nooi nyepedori alosit.",
    "s-flood": "Eutai aijulakin iboro eringa edou nyedoi\nKotoma Karamoja, Uganda\nEjaasi apugan ka Red Cross keda akiro nuikamunitos aiboisio nuepedorete aibiror ka akalele.\nKingit sub-county kon arai ejai aiboisit kon toma aiwadikaet naka akidupori.",
    "s-enso": "Epolokinit ekiwale ngina aoyan nooi akilo ngina etapit ekaru lo\nAni bo Karamoja, Uganda\nEputiput ngolo agogongon nooi, tari ngikaru ngulu egeunete 2027. Ikwa ngikaru ngul eyaunito edou ngolo apolon ka akilelebunet ngina akipi ne.\nKitemokisi ngakipi nguna elosete ka toanyutu atemar ejokuna ngatuny eringa edou nyedoluno.",
    "s-moderate": "Ejai awonite ngina edit alo Kotido ka Kaabong\nKotido, Uganda\nAkipi ka aiboisio nu itorere ngamesekin ikes erono nooi. Erae akirot na ngina elomunit alo Olap Loikanyetaongon, nai toanyuwa a ne alotaun kon.\nKingit ekansulo kon ngolo eyakar ngakipi nguna eringa eyakatar ngakipi.",
    "s-mild": "Eringa awonite ngina edit alo Moroto, Napak ka Amudat\nMoroto, Uganda\nEpedori akipi akitiya ngina edit nai eyai. Erae akirot na ngina elomunit anakaru ngina a ngikaru ngikanikaomwon, angun kireo aiboisit kon.",
    "s-stock": "Kilipite ngityang akitacakinio eringa edou nyedoi\nAni Karamoja, Uganda\nErae ngityang ngulu epolok nooi a ngiboro a ngulu itiyaete ikes. Ekiwale ngina etepia eyauni adeka ka akinyasun ikes tokona apolou keng erae amamukar ikapun alotooma 2027.\nKingitakisi ngikapolok kus ngulu a sub-county nguna itemokino kitiyata ngakipi ka apaki ngina eponito akiyatakin akitacakinio ngityang.",
    "s-normal": "Ejaasi aiboisit ka akipi Nabilatuk\nNabilatuk, Uganda\nEmamete awonite ne, nai ejaasi idisitriktan ice ka awonite naepol noi. Eringa atutubet ngin ekoto agangat naka inyamat ka itiang.",
    "s-ipc": "Itunga 673,000 ejaas ka etenge loepol noi\nKotoma Karamoja, Uganda\nErai na ageun Olap Loitomonetadiop kitoni Olap Loiyareit. Ikalia luipu epote akiwar aingarakinio naka inyamat.\nIngisak eyapiesi kon loka sub-county arai ejai ekal kon toma aiwadikaeta nuka aingarakinio.",
    "s-child": "Idwe ngulu edisiak 154,200 ekotosi akiyar ngina nyamat\nAneni a Karamoja, Uganda\nErae ngin atutubet ngina apolon akilo apaki ngina atubor.\nYau ngidwe ngulu epalag ka ngulu epalag neni a adekis aanyun.",
    "s-support": "Ejaasi ikapun ka ingarakinio a ngamuja ne\nKotido, Uganda\nEjai akiyatakinio ngina a ngamuja. Kingit ekansulo kon kori eswaman ngolo a ngaokot epite ngolo iwadikaere."
  };

  /* Held back: these failed a gate in ngakarimojong.js, so machineText()
     does not see them and their cards fall back to English with the
     glossary rail. Nothing reads this object. It exists so the drafts are
     not lost and so the omission above is visible rather than looking
     like a reading nobody translated. They still reach Gordon on the
     sheet, which is generated from the API output and not from here.
     A gate failure usually means the ENGLISH grew too complex: see
     withinCeiling() and gate 35. */
  window.MACHINE_NGK_HELD = {
    "s-rain": "Ekot iyes akigeno edou loepol adepar ngolo etapit\nKotoma Karamoja, Uganda\nEbala akirot ngina a ngakiro ebe edou ngolo epol adepar ngolo a ngapakio a daadang, ido elosi tari ageunet naka 2027.\nKitemokisi ngakipi nguna elosete ka tolot ngityang alokwap ngina edit."
  };
}());
