/* Aşama 5 · Londra rotasına bağlı yeni mekânlar (Otel, Metro), hazırlanan mekânlar ve davetli eşli görev.
   İşaretler arasındaki blok saf JSON'dur; sunucu (api/places_lib.php) cevapları buradan değerlendirir. Kişiler, oda ve hatlar kurmacadır. */
(function(root){
const data=/*PLACES-JSON*/{
 "hotel": {"story": "hotel.key", "title": "Otel · anahtar kartı", "char": 4, "art": 5, "xp": 25,
  "intro": "Londra’daki otelindesin: rezervasyon Green adına, iki gece. Odan 214. Akşam döndüğünde anahtar kartın kapıyı açmıyor. Resepsiyona git.",
  "steps": [
   {"id": "h1.ask", "type": "keywords", "skill": "speaking", "topic": "help", "prompt": "Good evening. How can I help you?",
    "groups": [["key card", "keycard", "card", "key"], ["not working", "isnt working", "doesnt work", "does not work", "is not working", "broken", "wont open", "doesnt open", "not open"], ["could i", "can i", "could you", "can you", "new one", "another one", "new card", "replace"]],
    "hint": ["Önce sorunu, sonra isteğini söyle.", "My key card isn’t working. Could I get a new one?"]},
   {"id": "h2.room", "type": "text", "skill": "speaking", "topic": "hotel", "prompt": "Of course. What’s your room number?", "accepted": ["214", "two one four", "two fourteen"], "wrong": {"204": "room", "241": "room", "124": "room"},
    "skipIf": {"step": "h1.ask", "any": ["214", "two one four", "two fourteen"]}, "hint": ["Kartın kılıfında yazıyor.", "It’s room …"]},
   {"id": "h3.close", "type": "choice", "skill": "speaking", "topic": "polite", "prompt": "Here’s your new key card. Is there anything else?", "options": ["No, that’s all. Thank you.", "Yes, I am a key card.", "Goodbye, room."], "correct": 0, "hint": ["Teşekkür edip konuşmayı kapat.", "No, that’s all …"]}
  ],
  "whys": {"group0": "Neyin çalışmadığını söyle: key card.", "group1": "Sorunu söyle: “isn’t working”.", "group2": "Sadece sorunu söyledin. Çözüm iste: “Could I get a new one?”", "room": "Kartın kılıfındaki numaraya bak.", "choice": "Bu cümle burada anlamlı değil. Teşekkür ederek kapat."},
  "reward": {"kind": "key", "title": "Anahtar kartı · Oda 214", "city": "London", "phrases": ["My key card isn’t working.", "Could I get a new one?"]}},
 "metro": {"story": "metro.museum", "title": "Metro · müzeye giden yol", "char": 0, "art": 3, "xp": 25,
  "intro": "Ertesi gün Londra’da müzeye gideceksin. Riverside istasyonundasın. Haritada kırmızı hat Riverside’dan Central’a, mavi hat Central’dan Museum’a, yeşil hat Central’dan Park’a gidiyor.",
  "steps": [
   {"id": "m1.ask", "type": "keywords", "skill": "speaking", "topic": "help", "prompt": "Ask the station assistant how to get to the museum.", "groups": [["how", "where", "which", "could you tell", "can you tell"], ["museum"]], "hint": ["Nereye gitmek istediğini sor.", "Excuse me, how do I get to the museum?"]},
   {"id": "m2.route", "type": "order", "skill": "listening", "topic": "directions", "prompt": "Take the red line to Central. Change at Central and take the blue line. Get off at Museum.", "items": ["Take the red line to Central.", "Change at Central and take the blue line.", "Get off at Museum."], "hint": ["Önce kırmızı hat, sonra aktarma, en son iniş.", ""]},
   {"id": "m3.line", "type": "choice", "skill": "reading", "topic": "directions", "prompt": "You are at Central. Which line do you take?", "options": ["Blue line to Museum", "Green line to Park"], "correct": 0, "wrongKeys": ["wrongLine"], "hint": ["Tarifteki renk hangisiydi?", ""]},
   {"id": "m4.platform", "type": "text", "skill": "listening", "topic": "announcement", "prompt": "Which platform does the blue line leave from now?", "transcript": "Attention please. The blue line to Museum now leaves from platform two instead of platform five.", "accepted": ["2", "two"], "wrong": {"5": "oldPlatform", "five": "oldPlatform"}, "hint": ["“instead of”dan önceki peron yenisidir.", "Platform …"]}
  ],
  "whys": {"group0": "Bir soru kalıbıyla sor: How / Where …?", "group1": "Nereye gitmek istediğini söyle: the museum.", "order": "Sıra doğru değil. Tarifi yeniden dinle.", "wrongLine": "Görevli: “Go back one stop and change to the blue line.” Yeşil hat parka gider.", "oldPlatform": "Beş eski peron. Anons “instead of” ile yenisini söyledi.", "unknown": "Anonstaki yeni peronu yaz."},
  "reward": {"kind": "city", "title": "Şehir kartı · Museum hattı", "city": "London", "phrases": ["Change at Central and take the blue line.", "instead of"]}},
 "soon": [["cinema", "DialoCinema · Sinema", "Maya otobüsü neden kaçırdı? “ran out of time”"], ["mall", "DialoMall · Alışveriş", "25 birim bütçe, “Do you have a cheaper one?”"], ["clinic", "DialoHospital · Klinik", "Randevu alma (sağlık bilgisi istenmez)"], ["kitchen", "DialoKitchen · Mutfak", "Tarif sırası: First / Then / Finally"], ["radio", "DialoRadio · Radyo", "Hava bülteni: “It will rain after lunch”"], ["office", "DialoOffice · Ofis", "“Could we move our meeting to Friday?”"], ["park", "DialoPark · Park", "Buluşma noktası: fountain / red bench"], ["observatory", "DialoObservatory · Gözlemevi", "“The sky may clear after midnight”"]],
 "pair": {"title": "Eşli görev · Edinburgh uçuşu", "xp": 10,
  "roles": {"flight": {"see": "Flight DW311 to Edinburgh · Gate C4 · Boarding 16:10", "tr": "Sen uçuş bilgisini görüyorsun. Arkadaşın terminal haritasını görüyor."}, "map": {"see": "Terminal map: Gate C4 is after security. Turn right after the bookshop.", "tr": "Sen terminal haritasını görüyorsun. Arkadaşın uçuş bilgisini görüyor."}},
  "questions": {"flight": [["q.where", "Where is gate C4?"], ["q.how", "How do I get to gate C4?"]], "map": [["q.gate", "Which gate is your flight?"], ["q.time", "What time does boarding start?"]]},
  "answers": {"q.where": [["right"], ["bookshop", "book shop", "security"]], "q.how": [["right"], ["bookshop", "book shop", "security"]], "q.gate": [["c4", "c 4", "c four"]], "q.time": [["16:10", "4:10", "ten past four", "4 10", "16 10", "four ten"]]},
  "solo": {"q.where": "It’s after security. Turn right after the bookshop.", "q.how": "Go through security and turn right after the bookshop.", "q.gate": "Gate C4.", "q.time": "Boarding starts at 16:10."}}
}/*PLACES-JSON*/
root.DW=root.DW||{}
root.DW.places=data
if(typeof module!=='undefined'&&module.exports)module.exports=data
})(typeof window!=='undefined'?window:globalThis)
