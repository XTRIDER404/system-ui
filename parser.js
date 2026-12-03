// Command parser. B = bridge object (Bridge in the app, mock in tests). Returns reply text.
var NUMW={"ek":1,"एक":1,"do":2,"दो":2,"teen":3,"तीन":3,"char":4,"chaar":4,"चार":4,"paanch":5,"panch":5,"पांच":5,"पाँच":5,"chhe":6,"cheh":6,"छह":6,"छे":6,"saat":7,"सात":7,"aath":8,"आठ":8,"nau":9,"नौ":9,"das":10,"दस":10,"gyarah":11,"ग्यारह":11,"barah":12,"बारह":12,"pandrah":15,"पंद्रह":15,"bees":20,"बीस":20,"tees":30,"तीस":30,"paintees":35,"chalis":40,"चालीस":40,"pachas":50,"पचास":50};
var SITES={"youtube":"https://www.youtube.com","यूट्यूब":"https://www.youtube.com","google":"https://www.google.com","गूगल":"https://www.google.com","gmail":"https://mail.google.com","facebook":"https://www.facebook.com","instagram":"https://www.instagram.com","flipkart":"https://www.flipkart.com","amazon":"https://www.amazon.in","github":"https://github.com"};
var ALIAS={"फोन":"phone","फ़ोन":"phone","कैमरा":"camera","गैलरी":"gallery","सेटिंग":"settings","सेटिंग्स":"settings","व्हाट्सएप":"whatsapp","व्हाट्सऐप":"whatsapp","व्हाट्स एप":"whatsapp","यूट्यूब":"youtube","क्रोम":"chrome","कैलकुलेटर":"calculator","घड़ी":"clock","क्लॉक":"clock","मैसेज":"messages","इंस्टाग्राम":"instagram","गूगल":"google","जीमेल":"gmail","प्ले स्टोर":"play store","फोटो":"photos","संपर्क":"contacts","कॉन्टैक्ट":"contacts"};
function pnorm(t){t=(t||"").toLowerCase().trim().replace(/[,!?।]|\.(?=\s|$)/g," ").replace(/\s+/g," ").trim();
 return t}
function pnum(t){return t.split(" ").map(function(w){return NUMW.hasOwnProperty(w)?String(NUMW[w]):w}).join(" ")}
function pany(t,a){for(var i=0;i<a.length;i++){if(t.indexOf(a[i])>=0)return true}return false}
function pstrip(t,words){var re=new RegExp("(^| )("+words.join("|")+")(?= |$)","g");return t.replace(re," ").replace(/\s+/g," ").trim()}
var FILL=["karo","kar do","kardo","kar","do","dena","de do","please","plz","mujhe","mere","liye","ke liye","zara","jara","ek","na","जरा","करो","कर दो","दो","प्लीज"];
function parseCmd(raw,B){
 var t=pnorm(raw); if(!t) return "Kuch sunai nahi diya, dubara bolo.";
 var now=new Date();
 // torch
 if(/torch|flash ?light|टॉर्च|टोर्च|फ्लैश|फ़्लैश|टार्च/.test(t)){
  var off=/band|bandh|off|बंद|बन्द|ऑफ/.test(t);
  var r=B.torch(!off);
  return r==="ok"?(off?"Torch band kar di.":"Torch chalu kar di."):(r==="noflash"?"Is phone me torch nahi mili.":"Torch nahi chal payi.");
 }
 // timer
 if(/timer|टाइमर/.test(t)){
  t=pnum(t);var m=t.match(/(\d+)\s*(minute|minat|min|मिनट|second|sec|सेकंड|सेकेंड|ghanta|ghante|hour|घंटा|घंटे)/);
  if(!m) return "Kitne minute ka timer? Bolo: 5 minute ka timer.";
  var n=parseInt(m[1]),u=m[2],sec=/second|sec|सेक/.test(u)?n:(/ghant|hour|घंट/.test(u)?n*3600:n*60);
  return B.timer(sec)?("Timer laga diya: "+n+" "+u+"."):"Timer nahi lag paya.";
 }
 // alarm
 if(/alarm|अलार्म/.test(t)){
  t=pnum(t);var h=null,mi=0,m1=t.match(/(\d{1,2})\s*[:.]\s*(\d{2})/);
  if(m1){h=parseInt(m1[1]);mi=parseInt(m1[2])}
  else{var m2=t.match(/(\d{1,2})\s*(?:baje|bje|बजे)?\s*(\d{1,2})?/);if(m2){h=parseInt(m2[1]);if(m2[2])mi=parseInt(m2[2])}}
  if(h===null||h>24||mi>59) return "Kitne baje ka alarm? Bolo: subah 6 baje alarm.";
  var pm=/shaam|sham|raat|rat |night|dopahar|pm|evening|शाम|रात|दोपहर/.test(t),am=/subah|savere|morning|am |सुबह|सवेरे/.test(t);
  if(pm&&h<12) h+=12; if(am&&h===12) h=0;
  var hh=h%24;
  return B.alarm(hh,mi)?("Alarm laga diya: "+(hh<10?"0":"")+hh+":"+(mi<10?"0":"")+mi+"."):"Alarm nahi lag paya.";
 }
 // time / date
 if(/\b(time|samay|waqt)\b|टाइम|समय|वक्त|कितने बजे|kitne baje/.test(t)){
  var hr=now.getHours(),mn=now.getMinutes();return "Abhi "+((hr%12)||12)+":"+(mn<10?"0":"")+mn+(hr<12?" AM":" PM")+" hue hain."}
 if(/\b(date|tarikh|tareekh|din)\b|तारीख|तिथि|डेट/.test(t)){
  var D=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"],M=["January","February","March","April","May","June","July","August","September","October","November","December"];
  return "Aaj "+now.getDate()+" "+M[now.getMonth()]+" "+now.getFullYear()+", "+D[now.getDay()]+" hai."}
 // call
 var OPENW=/kholo|khol|open|start|chalu|chalao|launch|खोलो|खोल|ओपन|चालू|चलाओ/;
 if(!OPENW.test(t)&&/\bcall\b|\bphone\b|\bdial\b|कॉल|फोन|फ़ोन/.test(t)){
  var name=pstrip(t.replace(/कॉल|फोन|फ़ोन/g," "),["call","phone","dial","lagao","laga","ko","karo","kar","do","dena","de","please","mujhe","mere","ka","ki","number","नंबर","लगाओ","को"]);
  name=name.replace(/\s+/g," ").trim();
  if(!name) return "Kisko call karna hai? Bolo: mummy ko call karo.";
  var res=B.call(name);
  if(res==="ok"||res.indexOf("ok:")===0) return "Dialer khol diya: "+(res.length>3?res.slice(3):name)+". Call button tum dabao.";
  if(res==="permission") return "Contacts ki permission do, phir wahi bolo.";
  if(res==="notfound") return name+" naam ka contact nahi mila.";
  return "Call nahi ho paya.";
 }
 // remember (memory)
 if(/^(yaad rakh|remember|याद रख)/.test(t)){
  var mm=t.replace(/^(yaad rakho|yaad rakhna|yaad rakh|remember|याद रखो|याद रखना|याद रख)/,"").replace(/^(ki|ke|ka|ये|ye)\s+/,"").trim();
  if(!mm) return "Kya yaad rakhna hai? Bolo: yaad rakho ...";
  return B.remember?B.remember(mm):"Memory is version me nahi hai.";
 }
 // pause media
 if(/pause|video roko|rok do|ruk jao|band karo|रोको|बंद करो/.test(t)&&B.pause){
  var pr=B.pause();
  return pr?"Media rok diya. Dobara chalane ke liye wahi app kholo.":"Koi media chal nahi raha tha ya rok nahi paya.";
 }
 // whatsapp message (opens chat with text ready; user taps send)
 if(/whatsapp|व्हाट्सएप|व्हाट्सऐप|व्हाट्स एप/.test(t)&&/bhejo|bhej|send|likho|likh|message|मैसेज|भेजो|लिखो/.test(t)){
  var wm=t.match(/^whatsapp\s+(?:par|pe|me|mein)\s+(.+?)\s+ko\s+(.+?)(?:\s+ka\s+message)?\s+(?:bhejo|bhej do|bhej|send karo|send|likho|likh do|likh|message karo)$/)
    ||t.match(/^(.+?)\s+ko\s+(?:whatsapp\s+(?:par|pe|me|mein)\s+)?(.+?)(?:\s+ka\s+message)?\s+(?:whatsapp\s+(?:par|pe|me|mein)\s+)?(?:bhejo|bhej do|bhej|send karo|send|likho|likh do|likh|message karo|karo)$/);
  if(wm){
   var wn=pstrip(wm[1],FILL).replace(/\s+/g," ").trim();
   var wmsg=wm[2].replace(/^["']|["']$/g,"").trim();
   if(wn&&wmsg&&B.waSend) return B.waSend(wn,wmsg);
  }
  return "Kisko kya bhejna hai? Bolo: mummy ko whatsapp par hello bhejo.";
 }
 // youtube search
 var y=t.match(/^youtube (?:par|pe|me|mein|on|search)\s+(.+)$/)||t.match(/^(.+?)\s+youtube (?:par|pe|me|mein)(?: search| khojo| chalao| play)?(?: karo)?$/)||t.match(/^(?:यूट्यूब|youtube) (?:पर|पे|में)\s+(.+)$/);
 if(y){var q=pstrip(y[1],["search","karo","khojo","dhundo","chalao","play","सर्च","करो"]);B.url("https://www.youtube.com/results?search_query="+encodeURIComponent(q));return "YouTube par "+q+" khoj raha hoon."}
 // google search
 var s=t.replace(/^google (?:par|pe|me|mein|on) /,"google ").match(/^(?:search|google|khojo|dhundo|ढूंढो|खोजो|सर्च|गूगल)\s+(.+)$/)||t.match(/^(.+?)\s+(?:search karo|search kar|khojo|dhundo|ढूंढो|खोजो|सर्च करो)$/);
 if(s){var q2=pstrip(s[1],["search","karo","khojo","dhundo","kar","सर्च","करो"]);B.url("https://www.google.com/search?q="+encodeURIComponent(q2));return "Google par "+q2+" khoj raha hoon."}
 // open
 var dm=t.match(/\b((?:[a-z0-9-]+\.)+(?:com|in|org|net|co|io)(?:\/\S*)?)/);
 if(dm){B.url("https://"+dm[1]);return dm[1]+" khol raha hoon."}
 var target=pstrip(t,["kholo","khol","open","start","chalu","chalao","launch","app","ko","karo","kar","do","please","खोलो","खोल","ओपन","चालू","चलाओ","ऐप","एप","एप्प","को","करो"]);
 target=target.replace(/\s+/g," ").trim();
 if(!target) return "Kaun sa app kholna hai?";
 if(!OPENW.test(t)&&target.split(" ").length>2) return "Ye command abhi nahi aata: "+raw;
 var skey=null;for(var k in SITES){if(target===k){skey=k}}
 if(ALIAS[target])target=ALIAS[target];
 if(B.openApp(target)) return target+" khol raha hoon.";
 if(skey){B.url(SITES[skey]);return skey+" khol raha hoon."}
 if(/kholo|khol|open|start|chalu|खोलो|खोल|ओपन/.test(t)) return target+" naam ka app nahi mila.";
 return "Ye command abhi nahi aata: "+raw;
}
if(typeof module!=="undefined")module.exports={parseCmd:parseCmd,pnorm:pnorm};
