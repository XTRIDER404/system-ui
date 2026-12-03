'use strict';
/* SYSTEM - single-screen voice assistant. Apna code, apna design. */
function $(id){return document.getElementById(id);}
function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;}
var SC=CR.sceneState;

/* local store (phone only) */
var store={get:function(k,d){try{var v=localStorage.getItem('sys_'+k);return v===null?d:JSON.parse(v);}catch(e){return d;}},set:function(k,v){try{localStorage.setItem('sys_'+k,JSON.stringify(v));}catch(e){}}};
var S={
  colour:store.get('colour','teal'),plan:store.get('plan','normal'),
  codePrem:store.get('codePrem',''),codeVip:store.get('codeVip',''),
  fx:store.get('fx',true),textSize:store.get('textSize','normal'),
  fname:store.get('fname',''),lname:store.get('lname',''),
  voice:store.get('voice','male'),apiKey:store.get('apiKey',''),
  avatar:store.get('avatar',''),muted:store.get('muted',false),
  memory:store.get('memory',[]),reminders:store.get('reminders',[])
};

var PALETTE={red:['#ff2244','#c4122f','#5a0716'],teal:['#2dd4bf','#0f766e','#0c2b28'],cyan:['#67e8f9','#1a8fb3','#063a4d'],purple:['#b66bff','#6a2fb3','#2a0f4d'],gold:['#ffc83d','#b3801a','#4d3306']};
function applyColour(){var p=PALETTE[S.colour]||PALETTE.teal,r=document.documentElement.style;r.setProperty('--neon',p[0]);r.setProperty('--red',p[1]);r.setProperty('--deep',p[2]);}
applyColour();
var SIZES={chhota:'14px',normal:'16px',bada:'18px'};
function applyTextSize(){document.documentElement.style.fontSize=SIZES[S.textSize]||'16px';}
applyTextSize();
SC.fx=S.fx;

var toastT=null;
function toast(m){var t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(function(){t.classList.remove('on');},2600);}

/* ---------- intro ---------- */
var BP=0;
var msgs=['BOOTING','LOADING UI','SYSTEM READY'];
var mi=0;
var bt=setInterval(function(){
  BP=Math.min(1,BP+.045+Math.random()*.02);
  $('bootFill').style.width=(BP*100)+'%';
  SC.bootP=BP;
  $('bootMsg').textContent=msgs[Math.min(msgs.length-1,Math.floor(BP*msgs.length))];
  if(BP>=1){clearInterval(bt);setTimeout(enterHQ,450);}
},110);
$('boot').addEventListener('click',function(){if(BP<1){clearInterval(bt);enterHQ();}});
function enterHQ(){
  if(SC.mode==='hq')return;
  SC.mode='hq';
  $('boot').classList.remove('on');
  if(!store.get('logged',false)){
    $('login').classList.add('on');
  }else{
    $('hq').classList.add('on');
  }
}
$('btnGoogle').addEventListener('click',function(){
  store.set('logged',true);
  $('login').classList.remove('on');
  $('hq').classList.add('on');
  toast('Welcome Boss');
});

/* ---------- HUD states (idle / listening / thinking / speaking) ---------- */
function setHud(state,txt){
  var s=$('hudStatus');
  if(txt!==undefined)s.textContent=txt;
  var live=(state==='listening'||state==='speaking');
  $('waveL').classList.toggle('live',live);
  $('waveR').classList.toggle('live',live);
  $('btnMic').classList.toggle('live',state==='listening');
  if(state!=='idle')$('hudRow').classList.add('full');
  SC.session=(state==='listening');
}
function hudIdle(){$('hudStatus').textContent='Mic dabao shuru karne ke liye';$('waveL').classList.remove('live');$('waveR').classList.remove('live');$('btnMic').classList.remove('live');SC.session=false;}

/* ---------- voice (offline Vosk via native bridge) ---------- */
var listening=false;
function modelStatus(){try{if(window.SystemBridge&&SystemBridge.voskModelStatus)return SystemBridge.voskModelStatus();}catch(e){}return 'none';}
function sherpaStatus(){try{if(window.SystemBridge&&SystemBridge.sherpaStatus)return SystemBridge.sherpaStatus();}catch(e){}return 'none';}
var curEngine='vosk';
function refreshModelLine(){
  var ml=$('modelLine');ml.innerHTML='';
  var s=sherpaStatus(),v=modelStatus();
  if(s==='downloading'){ml.textContent='Hindi AI voice download ho raha hai...';return;}
  if(v==='downloading'){ml.textContent='Voice download ho raha hai...';return;}
  if(s==='ready'||s==='loading'){ml.textContent='';return;}
  if(s==='missing'){
    ml.appendChild(document.createTextNode('Behtar Hindi AI voice (ek baar 375 MB download)'+(v==='ready'?' - abhi Vosk se chalega':'')+'.'));
    var b=el('button','','Download karo');b.onclick=function(){startSherpaDownload();};ml.appendChild(b);
    return;
  }
  if(v==='ready'||v==='loading'){ml.textContent='';return;}
  if(s==='none'&&v==='none')return;
  ml.appendChild(document.createTextNode('Offline voice abhi nahi hai (ek baar 42 MB download).'));
  var b2=el('button','','Download karo');b2.onclick=function(){startModelDownload();};ml.appendChild(b2);
}
function startModelDownload(){
  $('modelLine').textContent='Download shuru ho raha hai...';
  try{SystemBridge.voskDownload();}catch(e){refreshModelLine();}
}
function startSherpaDownload(){
  $('modelLine').textContent='Download shuru ho raha hai (375 MB, WiFi accha rahe)...';
  try{SystemBridge.sherpaDownload();}catch(e){refreshModelLine();}
}
$('btnMic').addEventListener('click',function(){
  if(listening){try{if(curEngine==='sherpa')SystemBridge.sherpaListen();else SystemBridge.voskStop();}catch(e){}return;}
  var s=sherpaStatus(),v=modelStatus();
  if(s==='ready'||s==='loading'){curEngine='sherpa';try{SystemBridge.sherpaListen();}catch(e){toast('Voice start nahi hua. Dubara dabao.');}return;}
  if(v==='ready'){curEngine='vosk';try{SystemBridge.voskListen();}catch(e){toast('Voice start nahi hua. Dubara dabao.');}return;}
  if(s==='downloading'||v==='downloading'){toast('Voice download ho raha hai, thoda ruko.');return;}
  if(s==='missing'){startSherpaDownload();return;}
  if(v==='missing'){startModelDownload();return;}
});

/* speak (mute aware) */
function say(t){
  $('reply').textContent=t;
  if(S.muted)return;
  setHud('speaking','SYSTEM bol raha hai...');
  try{if(window.SystemBridge&&SystemBridge.speak)SystemBridge.speak(t);}catch(e){}
  setTimeout(hudIdle,Math.min(6000,900+t.length*55));
}

/* ---------- command handling ---------- */
var asstB={
  torch:function(on){return SystemBridge.torch(on);},
  timer:function(s){return SystemBridge.setTimer(s);},
  alarm:function(h,m){return SystemBridge.setAlarm(h,m);},
  url:function(u){return SystemBridge.openUrl(u);},
  call:function(n){return SystemBridge.dialContact(n);},
  openApp:function(t){return SystemBridge.tryOpenApp(t);},
  waSend:function(name,msg){return waStart(name,msg);},
  pause:function(){try{return SystemBridge.acPause?SystemBridge.acPause():false;}catch(e){return false;}},
  remember:function(line){
    S.memory.push(line);if(S.memory.length>50)S.memory=S.memory.slice(-50);
    store.set('memory',S.memory);
    return 'Yaad rakh liya. Ab '+S.memory.length+' baatein yaad hain.';
  }
};
function geminiErrMsg(e){
  if(e==='nokey')return 'Gemini key nahi daali. Profile (upar avatar) me free key daalo, phir AI jawab dega.';
  if(e==='badkey')return 'API key galat hai. Profile me sahi Gemini key daalo (aistudio.google.com/apikey).';
  if(e==='blocked')return 'Ye API key blocked ya expire ho gayi hai. AI Studio se nayi free key banao aur Profile me daalo.';
  if(e==='quota')return 'Aaj ki free Gemini limit khatam ho gayi. Kal phir try karo ya doosri key daalo.';
  if(e==='network')return 'Internet nahi chal raha. Connection on karke dubara bolo.';
  if(e==='empty')return 'AI se koi jawab nahi aaya. Dubara bolo.';
  return 'Gemini se dikkat ('+e+'). Thodi der baad dubara bolo.';
}
/* -> Promise of {t:text} or {err:code}; err: nokey|badkey|blocked|quota|network|empty|HTTP <status> */
function gemini(prompt){
  return new Promise(function(res){
    if(!S.apiKey){res({err:'nokey'});return;}
    fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key='+encodeURIComponent(S.apiKey),{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({contents:[{parts:[{text:prompt}]}]})
    }).then(function(r){
      if(!r.ok){
        if(r.status===400){res({err:'badkey'});return;}
        if(r.status===401||r.status===403){res({err:'blocked'});return;}
        if(r.status===429){res({err:'quota'});return;}
        res({err:'HTTP '+r.status});return;
      }
      r.json().then(function(j){
        try{var o=j.candidates[0].content.parts[0].text;o=(o||'').trim();res(o?{t:o}:{err:'empty'});}
        catch(e){res({err:'empty'});}
      }).catch(function(){res({err:'empty'});});
    }).catch(function(){res({err:'network'});});
  });
}
/* free-form command -> structured action (JSON) via Gemini; null = no key/failure */
function brainAct(t){
  if(!S.apiKey)return Promise.resolve({err:'nokey'});
  var mem=S.memory.slice(-10).join('; ');
  var p='Tum SYSTEM ho, '+(S.fname||'Santosh')+' (Boss) ka voice assistant. User ka command samajh ke SIRF ek JSON object do, koi aur text nahi, koi markdown nahi. '+
    'Sirf ye actions allowed hain: '+
    '{"a":"open","app":"APPNAME"} koi app/site kholna. '+ 
    '{"a":"call","who":"NAAM"} kisi ko call (dialer khulega). '+
    '{"a":"wa","who":"NAAM","msg":"MESSAGE"} whatsapp par message. '+
    '{"a":"youtube","q":"QUERY"} youtube par search/play. '+
    '{"a":"search","q":"QUERY"} google search. '+
    '{"a":"alarm","h":GHANTA_0_23,"m":MINUTE} alarm lagana. '+
    '{"a":"timer","sec":SECONDS} timer lagana. '+
    '{"a":"torch","on":true} torch chalu; {"a":"torch","on":false} band. '+
    '{"a":"pause"} chalta video/media rokna. '+
    '{"a":"remember","text":"BAAT"} koi baat hamesha yaad rakhni hai. '+
    '{"a":"answer","text":"JAWAB"} koi sawaal ya baat: Hinglish (Roman) me 1-2 line ka chhota jawab. '+
    'Naam Hinglish me jo bola wo hi rakho. Time AM/PM ko 24-ghante me badlo (subah=AM, shaam/raat=PM).'+(mem?' Yaad rakhi baatein: '+mem:'')+' Command: '+t;
  return gemini(p).then(function(g){
    if(g.err)return g;
    var txt=g.t;
    var m=txt.replace(/```json|```/g,'').trim();
    var i=m.indexOf('{'),j=m.lastIndexOf('}');
    if(i<0||j<=i)return {a:'answer',text:m};
    try{var o=JSON.parse(m.slice(i,j+1));return (o&&o.a)?o:null;}catch(e){return {a:'answer',text:m};}
  });
}
function execAct(o){
  if(!o||!o.a)return 'Samajh nahi aaya, dubara bolo.';
  switch(o.a){
    case 'open':{var ap=String(o.app||'').toLowerCase().trim();if(!ap)return 'Kaun sa app?';if(asstB.openApp(ap))return ap+' khol raha hoon.';asstB.url('https://www.google.com/search?q='+encodeURIComponent(o.app));return 'App nahi mila, Google par dhoondh raha hoon: '+o.app;}
    case 'call':{if(!o.who)return 'Kisko call karna hai?';var r=asstB.call(o.who);if(r==='notfound')return o.who+' naam ka contact nahi mila.';if(r==='permission')return 'Contacts ki permission do, phir wahi bolo.';return 'Dialer khol diya: '+o.who+'. Call button tum dabao.';}
    case 'wa':{if(!o.who||!o.msg)return 'Kisko kya bhejna hai?';return asstB.waSend(o.who,o.msg);}
    case 'youtube':{var q=o.q||'';asstB.url('https://www.youtube.com/results?search_query='+encodeURIComponent(q));return 'YouTube par '+q+' khoj raha hoon.';}
    case 'search':{var q2=o.q||'';asstB.url('https://www.google.com/search?q='+encodeURIComponent(q2));return 'Google par '+q2+' khoj raha hoon.';}
    case 'alarm':{var h=parseInt(o.h),mn=parseInt(o.m)||0;if(isNaN(h)||h>23||mn>59)return 'Time samajh nahi aaya. Bolo: subah 6 baje alarm.';return asstB.alarm(h,mn)?('Alarm laga diya: '+(h<10?'0':'')+h+':'+(mn<10?'0':'')+mn+'.'):'Alarm nahi lag paya.';}
    case 'timer':{var s=parseInt(o.sec);if(!s||s<1)return 'Kitne time ka timer?';return asstB.timer(s)?('Timer laga diya: '+Math.round(s/60*10)/10+' minute.'):'Timer nahi lag paya.';}
    case 'torch':{var tr=asstB.torch(!!o.on);return tr==='ok'?(o.on?'Torch chalu kar di.':'Torch band kar di.'):'Torch nahi chal payi.';}
    case 'pause':{return asstB.pause()?'Media rok diya.':'Koi media chal nahi raha tha ya rok nahi paya.';}
    case 'remember':{return asstB.remember(String(o.text||'').trim()||'kuch');}
    case 'answer':{return String(o.text||'Samajh nahi aaya.');}
  }
  return 'Samajh nahi aaya, dubara bolo.';
}
function handle(t){
  $('heard').textContent='Suna: '+t;
  var r;try{r=parseCmd(t,asstB);}catch(e){r='Kuch gadbad ho gayi, dubara bolo.';}
  if(r&&r.indexOf('Ye command abhi nahi aata')===0){
    if(S.apiKey){
      setHud('thinking','Soch raha hoon...');
      $('reply').textContent='...';
      brainAct(t).then(function(act){
        if(!act||act.err){say(geminiErrMsg(act?act.err:'empty'));return;}
        var out;try{out=execAct(act);}catch(e){out='Kaam nahi ho paya, dubara bolo.';}
        say(out);
      });
      return;
    }
    say(r+' AI wale jawab ke liye Profile me free Gemini key daalo.');
    return;
  }
  say(r);
}
function asstSend(){var v=$('asstTxt');if(v.value.trim()){handle(v.value.trim());v.value='';}}
$('btnAsstGo').addEventListener('click',asstSend);
$('asstTxt').addEventListener('keydown',function(e){if(e.key==='Enter')asstSend();});

/* ---------- side buttons: mute, camera, keyboard ---------- */
function refreshMute(){$('btnMute').classList.toggle('on',S.muted);}
refreshMute();
$('btnMute').addEventListener('click',function(){
  S.muted=!S.muted;store.set('muted',S.muted);refreshMute();
  toast(S.muted?'Awaaz band (mute)':'Awaaz chalu');
  if(S.muted){try{if(SystemBridge.speakStop)SystemBridge.speakStop();}catch(e){}}
});
$('btnKb').addEventListener('click',function(){
  var tr=$('typeRow');tr.classList.toggle('on');
  if(tr.classList.contains('on'))setTimeout(function(){$('asstTxt').focus();},80);
});
$('btnCam').addEventListener('click',openCam);

/* ---------- camera watching mode ---------- */
var camStream=null,camFacing='environment';
function openCam(){
  $('cam').classList.add('on');
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){
    $('camHint').textContent='Camera is SYSTEM version me nahi chalega. Naya APK aayega, tab kaam karega.';
    return;
  }
  startCam();
}
function startCam(){
  stopCamStream();
  navigator.mediaDevices.getUserMedia({video:{facingMode:camFacing},audio:false}).then(function(st){
    camStream=st;$('camVid').srcObject=st;
    $('camHint').textContent='Screen dabao, main bataunga kya dikh raha hai';
  }).catch(function(){
    $('camHint').textContent='Camera nahi khul paya. Naya SYSTEM APK chahiye (camera permission), ya permission do.';
  });
}
function stopCamStream(){if(camStream){try{camStream.getTracks().forEach(function(t){t.stop();});}catch(e){}camStream=null;}}
function closeCam(){stopCamStream();$('cam').classList.remove('on');}
$('btnCamX').addEventListener('click',closeCam);
$('btnCamFlip').addEventListener('click',function(){camFacing=(camFacing==='environment')?'user':'environment';startCam();});
$('camVid').addEventListener('click',function(){
  var v=$('camVid');
  if(!camStream||!v.videoWidth)return;
  var c=document.createElement('canvas');c.width=Math.min(768,v.videoWidth);c.height=Math.round(v.videoHeight*c.width/v.videoWidth);
  c.getContext('2d').drawImage(v,0,0,c.width,c.height);
  var b64=c.toDataURL('image/jpeg',0.7).split(',')[1];
  visionAsk(b64);
});
$('btnCamGal').addEventListener('click',function(){$('camFile').click();});
$('camFile').addEventListener('change',function(){
  var f=this.files&&this.files[0];if(!f)return;
  var rd=new FileReader();
  rd.onload=function(){
    var img=new Image();
    img.onload=function(){
      var c=document.createElement('canvas');var w=Math.min(768,img.width);c.width=w;c.height=Math.round(img.height*w/img.width);
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      visionAsk(c.toDataURL('image/jpeg',0.7).split(',')[1]);
    };
    img.src=rd.result;
  };
  rd.readAsDataURL(f);this.value='';
});
function visionAsk(b64){
  if(!S.apiKey){$('camHint').textContent='Photo samajhne ke liye Profile me free Gemini API key daalo.';return;}
  $('camHint').textContent='Dekh raha hoon...';
  fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key='+encodeURIComponent(S.apiKey),{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({contents:[{parts:[{text:'Is photo me kya hai? Hinglish (Roman script) me 1-2 line me batao, seedha.'},{inline_data:{mime_type:'image/jpeg',data:b64}}]}]})
  }).then(function(r){
    if(!r.ok){
      var e=r.status===400?'badkey':(r.status===401||r.status===403)?'blocked':r.status===429?'quota':'HTTP '+r.status;
      $('camHint').textContent=geminiErrMsg(e);return;
    }
    r.json().then(function(j){
      var ans='';try{ans=j.candidates[0].content.parts[0].text;}catch(e){}
      if(ans){closeCam();say(ans);}else{$('camHint').textContent='Samajh nahi aaya. Dubara dabao.';}
    }).catch(function(){$('camHint').textContent='Jawab padh nahi paya. Dubara try karo.';});
  }).catch(function(){$('camHint').textContent=geminiErrMsg('network');});
}

/* ---------- sheets ---------- */
function openSheetShow(){var sh=$('sheet');sh.classList.add('show');void sh.offsetWidth;sh.classList.add('in');}
function closeSheet(){var sh=$('sheet');sh.classList.remove('in');setTimeout(function(){sh.classList.remove('show');},300);}
$('sheet').addEventListener('click',function(e){if(e.target===$('sheet'))closeSheet();});
function sheetHead(title,sub){
  var b=$('sheetBody');b.innerHTML='';
  var h=el('h3');var tw=el('span');tw.appendChild(document.createTextNode(title));
  if(sub){var sm=el('small','',sub);tw.appendChild(sm);}
  h.appendChild(tw);var x=el('button','sbtn','X');x.onclick=function(){closeSheet();};h.appendChild(x);b.appendChild(h);return b;
}

/* ---------- Controls (menu) ---------- */
function openControls(){
  var b=sheetHead('SYSTEM CONTROLS','Phone par kya kya allowed hai');
  /* colour */
  var cr=el('div','row');var cl=el('div');cl.appendChild(document.createTextNode('Colour'));cr.appendChild(cl);
  var sw=el('div','swatches');
  Object.keys(PALETTE).forEach(function(k){
    var s=el('button','swatch'+(S.colour===k?' on':''));s.style.background=PALETTE[k][0];s.style.color=PALETTE[k][0];s.setAttribute('aria-label',k);
    s.onclick=function(){S.colour=k;store.set('colour',k);applyColour();[].forEach.call(sw.children,function(c){c.classList.remove('on');});s.classList.add('on');};
    sw.appendChild(s);
  });
  cr.appendChild(sw);b.appendChild(cr);
  /* screen control (touch control) - real */
  var acOn=false;try{acOn=!!(window.SystemBridge&&SystemBridge.acEnabled&&SystemBridge.acEnabled());}catch(e){}
  var sr=el('div','row'),sl=el('div');sl.appendChild(document.createTextNode('Screen control'));sl.appendChild(el('small','','SYSTEM tap, type aur scroll kar sakta hai'));
  var stg=el('button','switch'+(acOn?' on':''));stg.setAttribute('aria-label','screen control');
  stg.onclick=function(){
    var on=false;try{on=!!(SystemBridge.acEnabled&&SystemBridge.acEnabled());}catch(e){}
    if(!on){try{SystemBridge.acOpenSettings();}catch(e){}
      toast('Settings me: Accessibility > SYSTEM > ON > Allow');
    }else{toast('Band karne ke liye Settings > Accessibility > SYSTEM > OFF');try{SystemBridge.acOpenSettings();}catch(e){}}
    setTimeout(openControls,600);
  };
  sr.appendChild(sl);sr.appendChild(stg);b.appendChild(sr);
  /* coming-in-next-apk toggles */
  function soonRow(title,sub){
    var r=el('div','row'),l=el('div');l.appendChild(document.createTextNode(title));l.appendChild(el('small','',sub));
    var tg=el('button','switch');tg.setAttribute('aria-label',title);
    tg.onclick=function(){toast('Ye agle SYSTEM APK me aayega, ban raha hai');};
    r.appendChild(l);r.appendChild(tg);r.style.opacity='.55';b.appendChild(r);
  }
  soonRow('Screen reading','SYSTEM screen par kya hai padh sakta hai');
  soonRow('Hey SYSTEM','"Hey SYSTEM" bolo to kahin se bhi khule');
  soonRow('Bubble on Hey SYSTEM','Wake word par floating bubble dikhega');
  soonRow('Call assistant','Incoming call me madad (permission chahiye)');
  soonRow('Notification access','Notifications padhna, sirf tumhare kahne par');
  var warn=el('small','','Google Pay / PhonePe jaise payment apps screen access ON hone par payment block kar dete hain. Pay karne se pehle Screen control band kar do. SYSTEM payment apps me khud kabhi tap nahi karta.');
  warn.style.cssText='display:block;color:#8b8fa3;font-size:11.5px;margin:14px 2px 4px;line-height:1.6';b.appendChild(warn);
  b.appendChild(el('div','sec','AUR THODI SETTINGS'));
  var fr=el('div','row'),fl=el('div');fl.appendChild(document.createTextNode('Background particles'));fl.appendChild(el('small','','Aasman me chhote chhote star dots'));
  var fsw=el('button','switch'+(S.fx?' on':''));fsw.setAttribute('aria-label','particles');
  fsw.onclick=function(){S.fx=!S.fx;store.set('fx',S.fx);SC.fx=S.fx;fsw.classList.toggle('on',S.fx);};
  fr.appendChild(fl);fr.appendChild(fsw);b.appendChild(fr);
  var tr=el('div','row'),tl=el('div');tl.appendChild(document.createTextNode('Text size'));tl.appendChild(el('small','','App ke akshar kitne bade'));
  var seg=el('div','seg');
  [['chhota','Chhota'],['normal','Normal'],['bada','Bada']].forEach(function(sd){
    var sb=el('button','segBtn'+(S.textSize===sd[0]?' on':''),sd[1]);
    sb.onclick=function(){S.textSize=sd[0];store.set('textSize',S.textSize);applyTextSize();[].forEach.call(seg.children,function(c){c.classList.remove('on');});sb.classList.add('on');};
    seg.appendChild(sb);
  });
  tr.appendChild(tl);tr.appendChild(seg);b.appendChild(tr);
  openSheetShow();
}

/* ---------- Profile & Memory ---------- */
function collapseRow(title,count){
  var w=el('div');var r=el('div','row'),l=el('div');l.appendChild(document.createTextNode(title));
  r.appendChild(l);r.appendChild(el('span','',(count!==undefined?String(count):'')+' ▾'));
  var body=el('div');body.style.display='none';
  r.style.cursor='pointer';r.onclick=function(){body.style.display=body.style.display==='none'?'block':'none';};
  w.appendChild(r);w.appendChild(body);return{wrap:w,body:body};
}
function openProfile(){
  var b=sheetHead('PROFILE & MEMORY','Sirf is phone me save hota hai');
  /* avatar */
  var av=el('div','avatarBig',(S.fname||'S').charAt(0).toUpperCase()+(S.lname||'K').charAt(0).toUpperCase());
  if(S.avatar){av.style.backgroundImage='url('+S.avatar+')';av.style.backgroundSize='cover';av.textContent='';}
  av.style.cursor='pointer';av.title='Photo badlo';
  var af=el('input');af.type='file';af.accept='image/*';af.style.display='none';
  af.onchange=function(){
    var f=af.files&&af.files[0];if(!f)return;
    var rd=new FileReader();rd.onload=function(){
      var img=new Image();img.onload=function(){
        var c=document.createElement('canvas');c.width=c.height=160;
        var s=Math.min(img.width,img.height);
        c.getContext('2d').drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,160,160);
        S.avatar=c.toDataURL('image/jpeg',0.75);store.set('avatar',S.avatar);openProfile();
      };img.src=rd.result;
    };rd.readAsDataURL(f);
  };
  av.onclick=function(){af.click();};
  b.appendChild(av);b.appendChild(af);
  b.appendChild(el('div','pnameTxt',(S.fname||'Santosh')+' '+(S.lname||'Kumar')));
  var bw=el('div');bw.style.cssText='text-align:center;margin-top:4px';bw.appendChild(el('span','badge '+S.plan,S.plan.toUpperCase()+' USER'));b.appendChild(bw);
  /* name */
  b.appendChild(el('div','sec','NAAM'));
  var n1=el('input');n1.placeholder='First name';n1.value=S.fname;b.appendChild(n1);
  var n2=el('input');n2.placeholder='Last name';n2.value=S.lname;b.appendChild(n2);
  /* voice */
  b.appendChild(el('div','sec','VOICE'));
  var vr=el('div','seg');vr.style.margin='4px 0 8px';
  [['male','Male (gehri)'],['female','Female (patli)']].forEach(function(vd){
    var vb=el('button','segBtn'+(S.voice===vd[0]?' on':''),vd[1]);
    vb.onclick=function(){S.voice=vd[0];store.set('voice',S.voice);[].forEach.call(vr.children,function(c){c.classList.remove('on');});vb.classList.add('on');toast('Voice save ho gayi. Agle APK me lagegi.');};
    vr.appendChild(vb);
  });
  b.appendChild(vr);
  /* api key */
  b.appendChild(el('div','sec','API KEY (optional, Gemini free)'));
  var kw=el('div');kw.style.cssText='display:flex;gap:8px;align-items:center';
  var ki=el('input');ki.type='password';ki.placeholder='aistudio.google.com/apikey se free key';ki.value=S.apiKey;ki.style.flex='1';
  var sh=el('button','sbtn','SHOW');sh.onclick=function(){ki.type=ki.type==='password'?'text':'password';sh.textContent=ki.type==='password'?'SHOW':'HIDE';};
  kw.appendChild(ki);kw.appendChild(sh);b.appendChild(kw);
  var kn=el('small','','Key na ho to bhi chalega. Key daalne par AI se jawab aur photo samajhna chalu. Key sirf is phone me rehti hai.');
  kn.style.cssText='display:block;color:#8b8fa3;font-size:11px;margin:2px 2px 8px';b.appendChild(kn);
  /* memory */
  b.appendChild(el('div','sec','MEMORY (hamesha yaad rahega)'));
  var mt=el('textarea');mt.placeholder='Jo kuch SYSTEM ko hamesha yaad rakhna ho, yahan likho. Ek line = ek baat.';mt.value=S.memory.join('\n');b.appendChild(mt);
  b.appendChild(el('small','',S.memory.length+' baatein saved. Bolo "yaad rakho ..." to bhi add hoti hain.'));
  /* saved / reminders collapsibles */
  var sc=collapseRow('Saved by SYSTEM',S.memory.length);
  S.memory.forEach(function(mn){var d=el('div','row');d.appendChild(el('small','',mn));sc.body.appendChild(d);});
  if(!S.memory.length)sc.body.appendChild(el('small','','Abhi kuch saved nahi.'));
  b.appendChild(sc.wrap);
  var rc=collapseRow('Reminders',S.reminders.length);
  S.reminders.forEach(function(rn){var d=el('div','row');d.appendChild(el('small','',rn));rc.body.appendChild(d);});
  if(!S.reminders.length)rc.body.appendChild(el('small','','Koi reminder nahi. Bolo: subah 6 baje alarm.'));
  b.appendChild(rc.wrap);
  var ro=collapseRow('Routines','jald');
  ro.body.appendChild(el('small','','Routines agle update me aayenge.'));
  b.appendChild(ro.wrap);
  /* save */
  var sv=el('button','saveBtn','SAVE');sv.onclick=function(){
    S.fname=n1.value.trim();S.lname=n2.value.trim();store.set('fname',S.fname);store.set('lname',S.lname);
    S.apiKey=ki.value.trim();store.set('apiKey',S.apiKey);
    S.memory=mt.value.split('\n').map(function(x){return x.trim();}).filter(function(x){return x;});store.set('memory',S.memory);
    toast('Save ho gaya');openProfile();
  };b.appendChild(sv);
  /* plan */
  b.appendChild(el('div','sec','PLAN BADLO'));
  var sel=S.plan;
  var rows={};
  var ci=el('input');ci.type='password';ci.placeholder='Code likho';ci.style.display='none';
  var act=el('button','saveBtn','ACTIVATE');act.style.display='none';
  function refresh(){
    ['normal','premium','vip'].forEach(function(k){
      var r=rows[k];r.style.background=sel===k?'rgba(45,212,191,.08)':'none';
      var tag=r.querySelector('.tag');if(tag)tag.remove();
      if(S.plan===k){var t=el('span','tag','ACTIVE');t.style.marginLeft='8px';r.firstChild.appendChild(t);}
    });
    var need=sel!=='normal'&&sel!==S.plan;
    ci.style.display=need?'block':'none';act.style.display=need?'block':'none';
    if(sel==='normal'&&S.plan!=='normal'){act.style.display='block';act.textContent='NORMAL PE JAO';}
    else act.textContent='ACTIVATE';
    if(sel===S.plan){ci.style.display='none';act.style.display='none';}
  }
  [['normal','Normal','Basic'],['premium','Premium','Premium code chahiye'],['vip','VIP','VIP code chahiye']].forEach(function(pd){
    var r=el('div','row'),l=el('div');l.appendChild(document.createTextNode(pd[1]));l.appendChild(el('small','',pd[2]));
    r.appendChild(l);r.appendChild(el('span','badge '+pd[0],pd[0].toUpperCase()));
    r.style.cssText='cursor:pointer;border-radius:10px;padding-left:8px;padding-right:8px';
    r.onclick=function(){sel=pd[0];refresh();};
    rows[pd[0]]=r;b.appendChild(r);
  });
  b.appendChild(ci);b.appendChild(act);
  act.onclick=function(){
    if(sel==='normal'){S.plan='normal';}
    else{
      var c=ci.value.trim();
      if(sel==='vip'&&c&&S.codeVip&&c===S.codeVip)S.plan='vip';
      else if(sel==='premium'&&c&&S.codePrem&&c===S.codePrem)S.plan='premium';
      else{toast('Galat code');return;}
    }
    store.set('plan',S.plan);toast('Plan active: '+S.plan.toUpperCase());openProfile();
  };
  refresh();
  openSheetShow();
}

/* ---------- Plan codes (owner) ---------- */
function openPlan(){
  var b=sheetHead('PLAN','Sab kuch is phone me, koi payment nahi');
  b.appendChild(el('div','sec','ABHI KA PLAN'));
  var cur=el('div','row'),cl=el('div');
  var nm=S.plan==='vip'?'VIP':S.plan==='premium'?'Premium':'Normal';
  cl.appendChild(document.createTextNode(nm));
  var tg=el('span','tag','ACTIVE');tg.style.marginLeft='8px';cl.appendChild(tg);
  cl.appendChild(el('small','',S.plan==='vip'?'Sab features (jab add honge)':S.plan==='premium'?'Zyada features (jab add honge)':'Basic'));
  cur.appendChild(cl);cur.appendChild(el('span','badge '+S.plan,S.plan.toUpperCase()));b.appendChild(cur);
  b.appendChild(el('div','sec','OWNER: CODES SET KARO'));
  var p1=el('input');p1.type='password';p1.placeholder='Premium code (naya)';b.appendChild(p1);
  var p2=el('input');p2.type='password';p2.placeholder='VIP code (naya)';b.appendChild(p2);
  var sv=el('button','saveBtn','CODES SAVE KARO');sv.onclick=function(){
    if(p1.value.trim()){S.codePrem=p1.value.trim();store.set('codePrem',S.codePrem);}
    if(p2.value.trim()){S.codeVip=p2.value.trim();store.set('codeVip',S.codeVip);}
    toast('Codes save ho gaye (sirf is phone me)');openPlan();};b.appendChild(sv);
  var nt=el('small','','Codes sirf is phone me rehte hain. Koi payment ya server nahi.');nt.style.cssText='display:block;color:#8b8fa3;font-size:11px;margin:10px 2px';b.appendChild(nt);
  openSheetShow();
}

$('btnMenu').addEventListener('click',openControls);
$('btnProf').addEventListener('click',openProfile);

/* ---------- update check (GitHub Pages) ---------- */
var APPV=1; /* bundled fallback version; live version tracked in localStorage after first check */
function checkUpdate(){
  try{
    fetch('version.json?t='+Date.now(),{cache:'no-store'}).then(function(r){return r.json();}).then(function(j){
      if(!j||!j.v)return;
      var applied=store.get('appliedVer',APPV);
      if(j.v>applied){$('updBar').classList.add('on');window.__srvV=j.v;}
    }).catch(function(){});
  }catch(e){}
}
if(location.protocol.indexOf('http')===0)checkUpdate();
var updBtn=$('btnUpd');
if(updBtn)updBtn.addEventListener('click',function(){
  toast('Update ho raha hai...');
  $('updBar').classList.remove('on');
  var v=window.__srvV||APPV;
  function done(){store.set('appliedVer',v);location.reload();}
  if(navigator.serviceWorker&&navigator.serviceWorker.controller){
    navigator.serviceWorker.controller.postMessage('UPDATE');
    setTimeout(done,1800);
  }else{done();}
});

window.UI={skip:function(){store.set('logged',true);enterHQ();},login:function(){enterHQ();},logout:function(){store.set('logged',false);},setBoot:function(p){clearInterval(bt);BP=p;SC.bootP=p;$('bootFill').style.width=(p*100)+'%';},openSettings:openControls,openControls:openControls,openPlan:openPlan,openProfile:openProfile};

/* ---------- sherpa (Hindi AI voice) callbacks ---------- */
window.UI.onSherpaListening=function(){listening=true;curEngine='sherpa';$('heard').textContent='';setHud('listening','SYSTEM sun raha hai... (band karne ke liye mic dabao)');};
window.UI.onSherpaDecoding=function(){listening=false;setHud('thinking','Samajh raha hoon...');};
window.UI.onSherpaCommand=function(t){listening=false;setHud('thinking','Soch raha hoon...');handle(t);};
window.UI.onSherpaNoModel=function(){listening=false;hudIdle();refreshModelLine();$('reply').textContent='Pehle Hindi AI voice download karo (button neeche).';};
window.UI.onSherpaDownload=function(p){$('modelLine').textContent='Hindi AI voice: '+p+'%';};
window.UI.onSherpaReady=function(){refreshModelLine();say('Nayi Hindi AI voice taiyaar hai. Mic dabao aur bolo.');};
window.UI.onSherpaLoaded=function(){refreshModelLine();};
window.UI.onSherpaDownloadError=function(m){$('modelLine').textContent='Download nahi hua: '+m;};
window.UI.onSherpaError=function(c){
  listening=false;hudIdle();
  var m={permission:'Mic ki permission do, phir mic dabao.',start:'Voice start nahi hua. Dubara dabao ya type karo.',empty:'Kuch sunai nahi diya, dubara bolo.'};
  $('reply').textContent=m[c]||('Mic error: '+c);
};

/* ---------- vosk callbacks from native shell ---------- */
window.UI.onVoskListening=function(){listening=true;$('heard').textContent='';setHud('listening','SYSTEM sun raha hai...');};
window.UI.onVoskPartial=function(t){$('heard').textContent=t;};
window.UI.onVoskCommand=function(t){listening=false;setHud('thinking','Soch raha hoon...');handle(t);};
window.UI.onVoskNoModel=function(){listening=false;hudIdle();refreshModelLine();$('reply').textContent='Pehle voice download karo (button neeche).';};
window.UI.onVoskDownload=function(p){$('modelLine').textContent='Voice download: '+p+'%';};
window.UI.onVoskModelReady=function(){refreshModelLine();say('Voice taiyaar hai. Mic dabao aur bolo.');};
window.UI.onVoskDownloadError=function(m){$('modelLine').textContent='Download nahi hua: '+m;};
window.UI.onVoskError=function(c){
  listening=false;hudIdle();
  var m={permission:'Mic ki permission do, phir mic dabao.',start:'Voice start nahi hua. Dubara dabao ya type karo.',cancel:'Mic band. Dubara dabao.',empty:'Kuch sunai nahi diya, dubara bolo.'};
  $('reply').textContent=m[c]||('Mic error: '+c);
};
window.UI.onVoskCallResult=function(res,name){
  if(res&&res.indexOf('ok')===0)say('Dialer khol diya: '+(res.length>3?res.slice(3):name)+'. Call button tum dabao.');
  else if(res==='notfound')say(name+' naam ka contact nahi mila.');
  else say('Contacts ki permission nahi mili.');
};

/* whatsapp send: contact lookup then wa.me link */
var waPending=null;
function waStart(name,msg){
  if(!window.SystemBridge||!SystemBridge.findContact)return 'Is SYSTEM version me ye command nahi hai (update aayega).';
  waPending={name:name,msg:msg};
  SystemBridge.findContact(name);
  return name+' ka number dhundh raha hoon...';
}
window.UI.onContactResult=function(nm,num){
  if(!waPending)return;
  var p=waPending;waPending=null;
  if(!num){say(p.name+' naam ka contact nahi mila.');return;}
  var d=String(num).replace(/[^0-9]/g,'');
  if(d.length===10)d='91'+d;
  else if(d.length===11&&d.charAt(0)==='0')d='91'+d.slice(1);
  if(d.length<10){say(p.name+' ka number sahi nahi mila.');return;}
  SystemBridge.openUrl('https://wa.me/'+d+'?text='+encodeURIComponent(p.msg));
  var who=nm||p.name;
  if(SystemBridge.acEnabled&&SystemBridge.acEnabled()){
    say('WhatsApp khul raha hai: '+who+'. Message bhej raha hoon...');
    setTimeout(function(){
      var r;try{r=SystemBridge.acClick('Send');}catch(e){r='off';}
      if(r==='ok'){say('Bhej diya '+who+' ko.');}
      else if(r==='blocked'){say('Is app me touch control band rakha hai. Send tum dabao.');}
      else if(r==='off'){say('Touch control off ho gaya. WhatsApp me send tum dabao.');}
      else{say('WhatsApp khula hai, message likha hai. Send tum dabao.');}
    },2800);
  }else{
    say('WhatsApp khul raha hai: '+who+'. Message likh ke ready hai, send tum dabao. Touch control ON karoge to main khud bhej dunga.');
  }
};

/* first paint */
refreshModelLine();
