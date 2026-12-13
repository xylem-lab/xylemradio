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
    "s-dry": "Emam akiru ngina elomuni ageun Olap Loikanyetape tari Olap Loitomonetadiop\nAni Karamoja, Uganda\nEjaasi ngilapyo ngiuni ngulu emam akiru nguna eyaunitos ngakipi ka ngisubuna ngulu cicik.\nKingit ekansulo kon ngolo a kwap ngolo eringa itiyae ngakipi.",
    "s-declared": "Abu apugan kitodu ebe ejai awonite kotoma odisitriktan ngul ikanyaongon\nKotoma Karamoja, Uganda\nIngarakinit aingarakinio ngin adaun ilapio ngikanikapei ido edoluni ngitogoi ngulu edolete 300,000.\nKingit ekansulo kon kori eswaman ngolo ka angaleu epite ngolo iwadikaere.",
    "s-late": "Abu edou bu akitodol apak na\nKotoma Karamoja, Uganda\nAbu akoru kibiror anabokinet keng, angun ebuni akilem na aruwor ngina edit.\nKingit eyapiesi kon ngolo a sub-county nuikamunitos ekinyomit ngolo epedori akilem atipei.",
    "s-loss": "98 percent ngikinyom apotu tolemaata Karamoja\nKotoma Karamoja, Uganda\nEjaasi ngikalia ka ibore ngini edit nooi ngini epedori akitukun ekaru lo. Epedorete ngulu alalak agwel akimuj.\nKingit ekansulo kon ngolo a kwap epite ngolo iwadikaere akingarakinio ngina a akimuj kori ngina a ikapun.",
    "s-deaths": "Itunga 19 alo Kotido atwakata anguna ka etenge\nKotido, Uganda\nAbu akimuj tolema ne ngilapyo ngulu alunyarosi. Yau ngidwe ngulu edisiak kori ngulu epalag anguna ka akiyok ikes tokona.\nKingit etimu ngolo ka angaleu alore aanyun idiotunganan ngini epalag nooi nyepedori alosit.",
    "s-rain": "Kitemok akiporo ngina apolon nooi akilo ngina etapit\nAneni a Karamoja, Uganda\nEbala akimorikina ebe epote akiporo ngina alalak akilo ngina etapit.\nKilakara ngakipi ka tolot ngityang alokwap ngina edit.",
    "s-enso": "Epol akolong nooi akilo ngina etapit ekaru lo\nAni bo Karamoja, Uganda\nIkaru ikwa lu apotu koyangau edou ngolo apolon ka akiporor ne.\nKilipakisi ngakipi nguna elosete ka toanyutu atemar ejokuna ngatuny eringa edou nyedoluno.",
    "s-moderate": "Ejai awonite ngina edit alo Kotido ka Kaabong\nKotido, Uganda\nAkipi ka aiboisio nu itorere ikes erono nooi. Erae akirot na ngina elomunit alo Olap Loikanyetaongon, nai toanyuwa lokwap.\nKingit ekansulo kon ngolo eyai akipi nguna eringa eyakatar akipi.",
    "s-mild": "Eliyo ngolo edit aneni a Moroto, Napak ka Amudat\nMoroto, Uganda\nEjokuna akoru ne nai eyai. Erae akirot na ngina a ngolap Loikanyetaongon, nai toanyuwa neni kus.",
    "s-stock": "Kilipite ngityang akitac ekato eringa edou nyedoluno\nAni Karamoja, Uganda\nErae ngityang ngulu epolok nooi ngulu itiyaete akiyar kane. Ekiwale ngina emukule eyauni adekasinei ka alemar ikes tokona apolou keng erae amamukau ikapun ngulu itiyaete ngikaru 2027.\nKingitakisi ngitunga ngulu a sub-county ngulu itemokino toruworosi ngakipi ka ngirwa ngulu etakanunere akimuke ngityang.",
    "s-normal": "Ejaasi aiboisit ka akipi Nabilatuk\nNabilatuk, Uganda\nEmamete awonite ne, nai ejaasi idisitriktan ice keda ngun erono nooi. Eringa atutubet ngin ekoto agangat naka inyamat ka itiang.",
    "s-ipc": "Itunga 673,000 ejaas ka etenge loepol noi\nKotoma Karamoja, Uganda\nErai na elosi ageun Olap Loitomonetadiop kitoni Olap Loiyareit. Ikalia luipu epote akiwar aingarakinio naka inyamat.\nKingit eyapiesi kon loka sub-county arai ejai ekal kon toma aiwadikaeta nuka aingarakinio.",
    "s-child": "Idwe ngulu edisiak ngulu edolete 154,200 ekotosi akingarakinio anguna ka etenge\nAneni a Karamoja, Uganda\nErae ngin atutubet ngina epol akilo apaki ngina atubor.\nYau ngidwe ngulu edisiak ngulu emam ibore kori ngulu egogong nooi neni a adekis aanyunet.",
    "s-support": "Ejaasi agangat naka ikapun ka inyamat ne\nKotido, Uganda\nEjai akiro nuikamunitos akimuj. Ingit ekansulo kon kori eswaman loka angaleu epone loka aiwadikaun."
  };
}());
