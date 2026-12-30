/* Görev sözlüğü: Kiki, Londra ve günün ifadesi metinlerindeki kelime ve kalıplar.
   İşaretler arasındaki blok saf JSON'dur; sunucu (api/brain_lib.php) yalnızca buradaki anahtarları deftere ekler.
   "book" isim ve fiil olarak iki ayrı anlamdır; fiil olanı defterde "book (v.)" diye saklanır. */
(function(root){
const data=/*GLOSSARY-JSON*/{
 "to go": {"word": "to go", "pos": "kalıp", "tr": "paket (götürmek üzere)", "ex": "Could I get this to go?", "exTr": "Bunu paket alabilir miyim?", "similar": "takeaway", "opposite": "for here", "blank": "Could I get this ___ ___?", "ans": "to go", "match": ["to go"]},
 "boarding": {"word": "boarding", "pos": "isim", "tr": "biniş (uçağa)", "ex": "Boarding starts at 14:00.", "exTr": "Biniş 14:00’te başlıyor.", "similar": "getting on", "opposite": "landing", "blank": "___ starts at 14:00.", "ans": "boarding", "match": ["boarding"]},
 "departure": {"word": "departure", "pos": "isim", "tr": "kalkış", "ex": "Departure is at 14:30.", "exTr": "Kalkış 14:30’da.", "similar": "leaving", "opposite": "arrival", "blank": "___ is at 14:30.", "ans": "departure", "match": ["departure", "departures"]},
 "gate": {"word": "gate", "pos": "isim", "tr": "kapı (havalimanında biniş kapısı)", "ex": "Your gate has changed from A3 to B7.", "exTr": "Kapınız A3’ten B7’ye değişti.", "similar": "", "opposite": "", "blank": "Your ___ has changed.", "ans": "gate", "match": ["gate"]},
 "passport": {"word": "passport", "pos": "isim", "tr": "pasaport", "ex": "Pack your passport.", "exTr": "Pasaportunu valize koy.", "similar": "", "opposite": "", "blank": "Pack your ___.", "ans": "passport", "match": ["passport"]},
 "umbrella": {"word": "umbrella", "pos": "isim", "tr": "şemsiye", "ex": "Leave the umbrella at home.", "exTr": "Şemsiyeyi evde bırak.", "similar": "", "opposite": "", "blank": "Leave the ___ at home.", "ans": "umbrella", "match": ["umbrella"]},
 "headphones": {"word": "headphones", "pos": "isim", "tr": "kulaklık", "ex": "Pack your headphones.", "exTr": "Kulaklığını valize koy.", "similar": "earphones", "opposite": "", "blank": "Pack your ___.", "ans": "headphones", "match": ["headphones"]},
 "leave at home": {"word": "leave … at home", "pos": "kalıp", "tr": "… evde bırakmak", "ex": "Leave the umbrella at home.", "exTr": "Şemsiyeyi evde bırak.", "similar": "don’t take", "opposite": "take with you", "blank": "___ the umbrella ___ ___.", "ans": "leave at home", "match": ["leave the umbrella at home"]},
 "suitcase": {"word": "suitcase", "pos": "isim", "tr": "valiz", "ex": "What colour is your suitcase?", "exTr": "Valizin ne renk?", "similar": "luggage", "opposite": "", "blank": "My ___ is blue.", "ans": "suitcase", "match": ["suitcase"]},
 "boarding pass": {"word": "boarding pass", "pos": "isim", "tr": "biniş kartı", "ex": "May I see your boarding pass?", "exTr": "Biniş kartınızı görebilir miyim?", "similar": "ticket", "opposite": "", "blank": "May I see your ___ ___?", "ans": "boarding pass", "match": ["boarding pass"]},
 "here you are": {"word": "here you are", "pos": "kalıp", "tr": "buyurun (bir şey uzatırken)", "ex": "Here you are.", "exTr": "Buyurun.", "similar": "here it is", "opposite": "", "blank": "___ you are.", "ans": "here", "match": ["here you are"]},
 "reservation": {"word": "reservation", "pos": "isim", "tr": "rezervasyon", "ex": "Do you have a reservation?", "exTr": "Rezervasyonunuz var mı?", "similar": "booking", "opposite": "", "blank": "Do you have a ___?", "ans": "reservation", "match": ["reservation"]},
 "book#n": {"word": "book", "pos": "isim", "tr": "kitap", "ex": "There is a book on the desk.", "exTr": "Masada bir kitap var.", "similar": "", "opposite": "", "blank": "There is a ___ on the desk.", "ans": "book", "match": []},
 "book#v": {"word": "book (v.)", "pos": "fiil", "tr": "rezervasyon yapmak, yer ayırtmak", "ex": "I booked a room for two nights.", "exTr": "İki gecelik oda ayırttım.", "similar": "reserve", "opposite": "cancel", "blank": "I ___ a room for two nights.", "ans": "booked", "match": ["booked"]},
 "platform": {"word": "platform", "pos": "isim", "tr": "peron", "ex": "The train leaves from platform six.", "exTr": "Tren altıncı perondan kalkıyor.", "similar": "track", "opposite": "", "blank": "The train leaves from ___ six.", "ans": "platform", "match": ["platform"]},
 "instead of": {"word": "instead of", "pos": "kalıp", "tr": "… yerine", "ex": "Platform six instead of platform four.", "exTr": "Dördüncü peron yerine altıncı peron.", "similar": "rather than", "opposite": "", "blank": "Platform six ___ ___ platform four.", "ans": "instead of", "match": ["instead of"]},
 "help": {"word": "Could you help me?", "pos": "kalıp", "tr": "Bana yardım edebilir misiniz?", "ex": "I’m looking for flight DW204. Could you help me?", "exTr": "DW204 uçuşunu arıyorum. Yardım edebilir misiniz?", "similar": "Can you help me?", "opposite": "", "blank": "Could you ___ me?", "ans": "help", "match": ["could you help me"]},
 "attention": {"word": "attention", "pos": "isim", "tr": "dikkat (anons başında)", "ex": "Attention, passengers on flight DW204.", "exTr": "DW204 uçuşunun yolcularının dikkatine.", "similar": "", "opposite": "", "blank": "___, passengers.", "ans": "attention", "match": ["attention"]}
}/*GLOSSARY-JSON*/
/* Metindeki sözlük girişlerini işaretler: en uzun kalıp önce. Dönüş: [[parça, anahtar|null], ...] */
function mark(text){
 const list=[];for(const [k,g] of Object.entries(data))for(const m of g.match)list.push([m,k])
 list.sort((a,b)=>b[0].length-a[0].length)
 const out=[];let rest=String(text)
 while(rest){
  let best=null
  for(const [m,k] of list){const re=new RegExp('(^|[^a-z])('+m.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')(?![a-z])','i'),x=re.exec(rest);if(x){const at=x.index+x[1].length;if(!best||at<best.at)best={at,len:x[2].length,k}}}
  if(!best){out.push([rest,null]);break}
  if(best.at)out.push([rest.slice(0,best.at),null])
  out.push([rest.slice(best.at,best.at+best.len),best.k]);rest=rest.slice(best.at+best.len)
 }
 return out
}
root.DW=root.DW||{}
root.DW.glossary={data,mark}
if(typeof module!=='undefined'&&module.exports)module.exports={data,mark}
})(typeof window!=='undefined'?window:globalThis)
