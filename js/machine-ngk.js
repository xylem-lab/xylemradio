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
    "s-dry": "Emam edou ageun Olap Loikanyetape tari Olap Loitomonetadiop\nKotoma Karamoja, Uganda\nIpunga ngilapyo ngiuni ngulu emam akimyet ikes itoodiunitos akipi ka akilem ngina edit.\nKingit ekansulo kon ngolo eyai akipi nguna eringa itiyae.",
    "s-declared": "Abu apugan kolimo awonite anadisitriktan ngun ngolikanyaongon\nAneni a Karamoja, Uganda\nAingarakinio eya ngilapyo ngikanikapei ido edoluni ngireria 300,000.\nKingit ekansulo kon kori eswaman ngolo ka angaleu epite ngolo iwadikaere.",
    "s-late": "Abu edou bu akiporo apak na\nKotoma Karamoja, Uganda\nAbu akoru kibiror anapak ke, aso ebuni akilem na aruwor naedit.\nKingit eyapiesi kon loka sub-county nuikamunitos ekinyomit loepoloi atipei.",
    "s-loss": "98 ngikaru ngulu a ngimomwa apotu tolemutu Karamoja\nKotoma Karamoja, Uganda\nEjaasi ngikalia ka ngiboro ngidi ngulu epedorete alemun ekaru lo. Epedorete ngulu alalak agwel ngamuja.\nKingit ekansulo kon ngolo a kwap epite ngolo iwadikaere akingarakinio ngina a ngamuja kori ngina a ngisilinga.",
    "s-deaths": "Itunga 19 alo Kotido atwakata anguna ka etenge\nKotido, Uganda\nAbu akimuj kiyooko ne ngilapyo ngulu alunyarosi. Yau ngidwe ngulu epalag ka ngulu edisiak anguna ka akiyok ikes tokona.\nKingit etimu ngolo a ngaokot a ngina a ecalo aipejokin idiotunganan daadang ngini epalag nooi ngini nyepedori alosit.",
    "s-rain": "Ekot iyes akigeno edou loepol adepar ngolo a kire\nAneni a Karamoja, Uganda\nEbala akirot ngina a kire ebe edou ngolo epol nooi, ido elosi tari ngikaru ngulu ageunet ngulu a 2027.\nKilakara ngakipi ka tolot ngityang alokwap ngolo edit.",
    "s-flood": "Eutai aijulakin iboro eringa edou egeuna\nKotoma Karamoja, Uganda\nEjaasi apugan ka Red Cross keda akiro nuikamunitos aiboisio nuepedorete aibiror ka akilelebun.\nKingit ekalokon loka sub-county arai ejai aiboisit kon toma aiwadikaet naka akidupori.",
    "s-enso": "Epoloi eicor akolong adepar ngina etapit ekaru lo\nAni Karamoja, Uganda\nIkaru ikwa lu apotu koyangau edou ngolo apolon ka akilelebun na akipi.\nKitemokisi ngakipi nguna elosete ka toanyutu atemar epolokinitae ngatuny eringa edou nyedolu.",
    "s-moderate": "Ejai awonite naedit ko Kotido ka Kaabong\nKotido, Uganda\nAkipi ka aiboisio nu itorere ngamesekin erae nguna aronok nooi. Erae akiro nu nguna elomunito alo Olap Loikanyetaongon, nai kireu aiboisit kon.\nKingit ekansulo kon ngolo eyakar ngakipi nguna eringa eyakatar ngakipi.",
    "s-mild": "Eringa awonite ngina edit eyai Moroto, Napak ka Amudat\nMoroto, Uganda\nEtapit aiboisit na akoru aruwor ngina edit nai eringa iwuapit. Erae akiro nu nguna elomunito alo Olap Loikanyetaongon, angun kireu aiboisit kon.",
    "s-stock": "Kisitiya ngamesekin eringa edou nyedoi\nAni Karamoja, Uganda\nErae ngityang ngulu epolok nooi a ngiboro a ngulu itiyaete ikes. Ekiwale ngina elelebunet eyauni adekasinei ka akimorikin ikes tokona apolou keng erae amamukau ikapun alotooma 2027.\nKingit ekalokon ngolo a sub-county ngakiro nguna itemokino kitemokinio ngakipi ka apaki ngina etakanunia akimorikin ngamesekin.",
    "s-normal": "Ejaasi aiboisit ka ngakipi tooma Nabilatuk\nNabilatuk, Uganda\nEmamete awonite ne, nai ejaasi ngidisitriktan ngice ka awonite ngina erono nooi. Eringa atutubet ekoto akimuj ka akingarakinio ngina a ngityang.",
    "s-ipc": "Itunga 673,000 ejaas ka etenge loepol noi\nKotoma Karamoja, Uganda\nErai na ageun Olap Loitomonetadiop kitoni Olap Loiyareit. Ikalia luipu epote aipuda agangat naka inyamat.\nIngisit eyapiesikon loka sub-county arai ejai ekal kon toma aiwadikaeta nuka agangat.",
    "s-child": "Idwe ngulu edisiak ngulu edolete 154,200 ekotosi akiyar ngina a ngileec\nAneni a Karamoja, Uganda\nErae ngin atutubet ngina epol akilo apaki ngina a ngikaru a ngulu atuboros.\nYau ngidwe ngulu edisiak ngulu emam ibore kori ngulu egogongo neni a adekis aanyunet.",
    "s-support": "Ejaasi aingarakinio naka ikapun ka inyamat ne\nKotido, Uganda\nEjai akiro nuikamunitos akimuj. Ingisi ekansulo kon kori eswaman loka angaleu epone loka aiwadikaun."
  };
}());
