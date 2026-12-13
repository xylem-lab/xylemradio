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
    "s-dry": "Emam edou ageun Olap Loikanyetape tari Olap Loitomonetadiop\nKotoma Karamoja, Uganda\nIpu ngilapyo ngulu awonite ikes itoodiunitos akipi ngina edit ka ekiwale ngina edit.\nKingit ekansulo kon ngolo eyai akipi nguna eringa isitiyao.",
    "s-declared": "Abu apugan kolimok akidupori na awonite anakwapin a nguna ikanyarei.\nAni bo Karamoja, Uganda\nEjaasi akingarakinio ngina eyai ngilapyo ngikanikapei ido edoluni ngitogoi 300,000.\nKingit ekansulo kon kori eswaman ngolo ka angaleu epite ngolo iwadikaere.",
    "s-late": "Abu edou bu akiporo apak na\nKotoma Karamoja, Uganda\nAbu akoru kibiroros aneni kec, aso ebuni akilem na aruwor naedit.\nKingit eyapiesi kon ngolo a sub-county nuikamunitos ekinyomit ngolo epoloi atipei.",
    "s-loss": "98 percent ngolo a ngimomwa abu kibiroros Karamoja\nKotoma Karamoja, Uganda\nEjaasi ngikalia ka ngiboro ngidi ngulu epedorete akilem ekaru lo. Epedorete ngulu alalak agwelun akimuj.\nKingit ekansulo kon ngolo a ngitunga epite ngolo iwadikaere akingarakinio ngina a ngamuja kori ngisilinga.",
    "s-deaths": "Itunga 19 alo Kotido atwakata anguna ka etenge\nKotoma Karamoja, Uganda\nAbu akimuj tolema ne ilapio lu atuboros. Yanga ngidwe ngulu epalag kori ngulu epalag akiyar neni eyaunere akiyok.\nKingit etimu ngolo angaleu alore aipejokin idiotunganan daadang ngini epalag nooi nyepedori alosit.",
    "s-rain": "Etemokisi akiru ngina apolon nooi akilo ngina etapit\nAni Karamoja, Uganda\nEbala akirot ngina a kolong atemar ebuni akiru ngina epol akilo ngina etapit.\nKilakara ngakipi ka tolot ngityang aneni a ngakwap a ngina edit.",
    "s-enso": "Epoloi akipi ngina ka anam akilo ngina etapit ekaru lo\nAneni a Karamoja, Uganda\nIkaru ikwa lu eyaunitos edou ngolo apolon ka akilelebun na akipi.\nKitemokisi ngakipi nguna elosete ka toanyutu atemar ejokuna ngatuny eringa edou nyedoluno.",
    "s-moderate": "Eringa awonite ngina edit eyai Kotido ka Kaabong\nAni Karamoja, Uganda\nAkipi ka aiboisio nguna ejaas ngakipi ikes nguna aronok nooi. Erae akiro nu nguna a Olap Loikanyetaongon, angun kicamitae akirot ngin alokiding kus.\nKingit ekansulo kon ngolo ayaunete ngakipi nguna eringa eyakatar ngakipi.",
    "s-mild": "Ejai awonite ngina edit Moroto, Napak ka Amudat\nAni bo Karamoja, Uganda\nEpedori akoru ayaun ngikito ngulu cicik nai eyaununete. Erae akiro nu nguna elomunito alo Olap Loikanyetaongon, angun kitemokisi aiboisit kon.",
    "s-normal": "Ejokuna ngakiro nguna a Nabilatuk ka Nakapiripirit\nAni bo Karamoja, Uganda\nEjaasi akimuj ka ngakipi ne. Nyerae ngidisitriktan ngice, nyelimu atemar ejokuna Karamoja.",
    "s-ipc": "Itunga 673,000 ejaas ka etenge loepol noi\nKotoma Karamoja, Uganda\nErai na ageun Olap Loitomonetadiop kitoni Olap Loiyareit. Ikalia luipu epote akiwar aingarakinio naka inyamat.\nKingit eyapiesi kon loka sub-county arai ejai ekal kon toma aiwadikaet naka aingarakinio.",
    "s-child": "Idwe ngulu edisiak ngulu edolete 154,200 ekotosi akingarakinio anguna ka etenge\nAni bo Karamoja, Uganda\nErae ngin atutubet ngina a ngaarei akilo apaki ngina a kolong.\nYau ngidwe ngulu edisiak kori ngulu epalag neni a adekis aanyun.",
    "s-support": "Ejaasi ikapun ka agangat na akimuj ne\nKotoma Karamoja, Uganda\nEjai aitemonokin naka enyame da. Ingit ekansulo kon arai eswaman loka angaleu epone loka aiwadikaun."
  };
}());
