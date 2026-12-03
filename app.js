'use strict';
/* SYSTEM - UI shell only. No voice, no AI, no old code. */
function $(id){return document.getElementById(id);}
function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;}
var SC=CR.sceneState;

/* local store (phone only) */
var store={get:function(k,d){try{var v=localStorage.getItem('sys_'+k);return v===null?d:JSON.parse(v);}catch(e){return d;}},set:function(k,v){try{localStorage.setItem('sys_'+k,JSON.stringify(v));}catch(e){}}};
var S={colour:store.get('colour','teal'),plan:store.get('plan','normal'),codePrem:store.get('codePrem',''),codeVip:store.get('codeVip',''),fx:store.get('fx',true),textSize:store.get('textSize','normal')};

var PALETTE={red:['#ff2244','#c4122f','#5a0716'],teal:['#2dd4bf','#0f766e','#0c2b28'],cyan:['#67e8f9','#1a8fb3','#063a4d'],purple:['#b66bff','#6a2fb3','#2a0f4d'],gold:['#ffc83d','#b3801a','#4d3306']};
function applyColour(){var p=PALETTE[S.colour]||PALETTE.teal,r=document.documentElement.style;r.setProperty('--neon',p[0]);r.setProperty('--red',p[1]);r.setProperty('--deep',p[2]);}
applyColour();
var SIZES={chhota:'14px',normal:'16px',bada:'18px'};
function applyTextSize(){document.documentElement.style.fontSize=SIZES[S.textSize]||'16px';}
applyTextSize();
SC.fx=S.fx;

var toastT=null;
function toast(m){var t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(function(){t.classList.remove('on');},2200);}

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

/* ---------- mic: native voice when available, animation-only otherwise ---------- */
function setStatus(t){$('micStatus').textContent=t||'';}
function micIdle(){SC.session=false;$('btnMic').classList.remove('live');}
var micWatch=null;
$('btnMic').addEventListener('click',function(){
  if(window.SystemBridge){
    if(SC.session){clearTimeout(micWatch);micIdle();setStatus('');window.SystemBridge.stopListening();}
    else{
      SC.session=true;this.classList.add('live');setStatus('SUN RAHA HOON...');
      var self=this;
      micWatch=setTimeout(function(){if(SC.session){window.UI.onMicError('start');}},5000);
      try{window.SystemBridge.startListening();}catch(e){clearTimeout(micWatch);window.UI.onMicError('start');}
    }
  }else{
    SC.session=!SC.session;
    this.classList.toggle('live',SC.session);
  }
});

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

/* ---------- Settings ---------- */
function openSettings(){
  var b=sheetHead('SETTINGS','');
  var cr=el('div','row');var cl=el('div');cl.appendChild(document.createTextNode('Colour'));cr.appendChild(cl);
  var sw=el('div','swatches');
  Object.keys(PALETTE).forEach(function(k){
    var s=el('button','swatch'+(S.colour===k?' on':''));s.style.background=PALETTE[k][0];s.style.color=PALETTE[k][0];s.setAttribute('aria-label',k);
    s.onclick=function(){S.colour=k;store.set('colour',k);applyColour();[].forEach.call(sw.children,function(c){c.classList.remove('on');});s.classList.add('on');};
    sw.appendChild(s);
  });
  cr.appendChild(sw);b.appendChild(cr);
  var pr=el('div','row'),pl=el('div');pl.appendChild(document.createTextNode('Plan'));pl.appendChild(el('small','','Normal / Premium / VIP'));
  pr.appendChild(pl);pr.appendChild(el('span','badge '+S.plan,S.plan.toUpperCase()));
  pr.style.cursor='pointer';pr.onclick=function(){openPlan();};b.appendChild(pr);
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

/* ---------- Plan ---------- */
function openPlan(){
  var b=sheetHead('PLAN','Sab kuch is phone me, koi payment nahi');
  b.appendChild(el('div','sec','ABHI KA PLAN'));
  var cur=el('div','row'),cl=el('div');
  var nm=S.plan==='vip'?'VIP':S.plan==='premium'?'Premium':'Normal';
  cl.appendChild(document.createTextNode(nm));
  var tg=el('span','tag','ACTIVE');tg.style.marginLeft='8px';cl.appendChild(tg);
  cl.appendChild(el('small','',S.plan==='vip'?'Sab features (jab add honge)':S.plan==='premium'?'Zyada features (jab add honge)':'Basic'));
  cur.appendChild(cl);cur.appendChild(el('span','badge '+S.plan,S.plan.toUpperCase()));b.appendChild(cur);
  b.appendChild(el('div','sec','PLAN BADLO (activation code)'));
  var ci=el('input');ci.type='password';ci.placeholder='Code likho';b.appendChild(ci);
  var act=el('button','saveBtn','ACTIVATE');act.onclick=function(){
    var c=ci.value.trim();
    if(c&&S.codeVip&&c===S.codeVip)S.plan='vip';
    else if(c&&S.codePrem&&c===S.codePrem)S.plan='premium';
    else{toast('Galat code');return;}
    store.set('plan',S.plan);toast('Plan active: '+S.plan.toUpperCase());openPlan();};b.appendChild(act);
  var no=el('button','saveBtn ghostBtn','Normal plan pe jao');no.onclick=function(){S.plan='normal';store.set('plan','normal');toast('Normal plan active');openPlan();};b.appendChild(no);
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

/* ---------- Profile ---------- */
function openProfile(){
  var b=sheetHead('PROFILE','');
  var av=el('div','avatarBig','SK');b.appendChild(av);
  b.appendChild(el('div','pnameTxt','Santosh Kumar'));
  var bw=el('div');bw.style.cssText='text-align:center;margin-top:8px';bw.appendChild(el('span','badge '+S.plan,S.plan.toUpperCase()+' USER'));b.appendChild(bw);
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

$('btnSet').addEventListener('click',openSettings);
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

window.UI={skip:function(){store.set('logged',true);enterHQ();},login:function(){enterHQ();},logout:function(){store.set('logged',false);},setBoot:function(p){clearInterval(bt);BP=p;SC.bootP=p;$('bootFill').style.width=(p*100)+'%';},openSettings:openSettings,openPlan:openPlan,openProfile:openProfile};

/* native bridge callbacks */
function mkSet(l){var o={};for(var i=0;i<l.length;i++)o[l[i]]=true;return o;}
var OPEN_VERBS=mkSet(['kholo','khol','kholdo','kholiye','kholna','open','launch','chalu','chalao','start','खोलो','खोल','खोलिए','खोलना','ओपन','चालू','चलाओ']);
var FILLERS=mkSet(['do','de','dena','karo','kar','kardo','please','plz','pls','ko','ka','ki','ke','app','apps','application','mujhe','mere','meri','liye','zara','jara','na','ji','jaldi','ek','the','a','दो','दे','करो','कर','को','का','की','ऐप','एप','एप्लिकेशन','मुझे','ज़रा','जरा','जी','ना']);
var APP_ALIAS={'व्हाट्सएप':'whatsapp','वॉट्सएप':'whatsapp','यूट्यूब':'youtube','कैमरा':'camera','क्रोम':'chrome','इंस्टाग्राम':'instagram','फेसबुक':'facebook','गैलरी':'gallery','सेटिंग्स':'settings','जीमेल':'gmail','टेलीग्राम':'telegram','मैप्स':'maps','whats':'whatsapp'};
function parseOpenCmd(t){
  window.__noapp=false;
  var m=String(t||'').toLowerCase().replace(/[.,!?;:।"'()\-]/g,' ');
  m=m.replace(/\bwhats\s+app\b/g,'whatsapp').replace(/\byou\s+tube\b/g,'youtube').replace(/\s+/g,' ').trim();
  if(!m)return null;
  var tok=m.split(' '),hasVerb=false,rest=[];
  for(var i=0;i<tok.length;i++){var w=tok[i];
    if(OPEN_VERBS[w]){hasVerb=true;continue;}
    if(FILLERS[w]){continue;}
    rest.push(w);}
  if(!hasVerb)return null;
  if(!rest.length){window.__noapp=true;return null;}
  if(rest.length>3)return null;
  var n=rest.join(' ');
  if(APP_ALIAS[n])n=APP_ALIAS[n];
  return n;
}
window.UI.onListening=function(){clearTimeout(micWatch);setStatus('SUN RAHA HOON...');};
window.UI.onCommand=function(t){
  clearTimeout(micWatch);
  setStatus('"'+t+'"');
  var app=parseOpenCmd(t);
  if(app&&window.SystemBridge){window.SystemBridge.openApp(app);}
  else if(window.__noapp){toast('App ka naam bolo, jaise "whatsapp kholo"');micIdle();setTimeout(function(){setStatus('');},2500);}
  else{toast('Sun liya: '+t);micIdle();setTimeout(function(){setStatus('');},2500);}
};
window.UI.onOpenResult=function(ok,label){
  micIdle();
  if(ok){setStatus('');toast(label+' khul raha hai');}
  else{setStatus('');toast('App nahi mila');}
};
window.UI.onMicError=function(code){
  micIdle();clearTimeout(micWatch);
  var ERR={'1':'Network timeout hua. Internet check karo, phir mic dabao.','2':'Network error aaya. Internet check karo.','3':'Awaaz record nahi ho payi. Mic kisi aur app me to nahi chal raha?','4':'Speech server ne jawab nahi diya. Thodi der baad try karo.','5':'Recognizer me dikkat aayi. Mic dubara dabao.','6':'Kuch bola nahi gaya. Mic dabao aur bolo.','7':'Samajh nahi aaya. Dubara saaf bolo.','8':'Recognizer abhi busy hai. Ek second ruko.','9':'Mic ki permission nahi mili. Settings me allow karo.','10':'Bahut zyada requests ho gayi. Thodi der ruko.','11':'Speech service disconnect ho gayi. Dubara try karo.','12':'Ye language support nahi ho rahi.','13':'Ye language abhi available nahi hai.','perm':'Mic ki permission chahiye. Dialog me ALLOW dabao.','start':'Recognizer start nahi hua. Phone ki voice service check karni padegi.','empty':'Kuch sunai nahi diya. Dubara bolo.','novoiceapp':'Phone me koi voice app nahi mila. Play Store se Google app install/update karo.','cancel':'Voice dialog band ho gaya. Mic dabao, dubara bolo.'};
  var c=String(code==null?'':code);
  var msg=ERR[c]||'Ajeeb error aaya (code '+c+'). Mic dubara dabao.';
  toast(msg);setStatus('MIC ERROR '+c.toUpperCase()+': '+msg);
  setTimeout(function(){if(!SC.session)setStatus('');},7000);
};



/* ---------- ASSISTANT (offline voice + commands) ---------- */
var asstB={
  torch:function(on){return SystemBridge.torch(on);},
  timer:function(s){return SystemBridge.setTimer(s);},
  alarm:function(h,m){return SystemBridge.setAlarm(h,m);},
  url:function(u){return SystemBridge.openUrl(u);},
  call:function(n){return SystemBridge.dialContact(n);},
  openApp:function(t){return SystemBridge.tryOpenApp(t);},
  waSend:function(name,msg){return waStart(name,msg);},
  pause:function(){try{return SystemBridge.acPause?SystemBridge.acPause():false;}catch(e){return false;}}
};
function asstSay(t){$('asstReply').textContent=t;try{if(window.SystemBridge&&SystemBridge.speak)SystemBridge.speak(t);}catch(e){}}
function asstRefreshModel(){
  if(!window.SystemBridge||!SystemBridge.voskModelStatus){$('asstModel').textContent='Voice ke liye naya SYSTEM version chahiye (update aayega).';return;}
  var st=SystemBridge.voskModelStatus();
  if(st==='ready'||st==='loading'){$('asstModel').textContent='Voice taiyaar (offline)';$('btnAsstDl').style.display='none';}
  else if(st==='downloading'){$('asstModel').textContent='Voice download ho raha hai...';$('btnAsstDl').style.display='none';}
  else{$('asstModel').textContent='Offline voice abhi nahi hai. Ek baar download karo (internet chahiye).';$('btnAsstDl').style.display='inline-block';}
  try{$('btnAsstAc').style.display=(window.SystemBridge&&SystemBridge.acEnabled&&!SystemBridge.acEnabled())?'inline-block':'none';}catch(e){$('btnAsstAc').style.display='none';}
}
function openAssistant(){$('asst').classList.add('on');asstRefreshModel();}
function closeAssistant(){$('asst').classList.remove('on');}
$('btnAsst').addEventListener('click',openAssistant);
$('btnAsstX').addEventListener('click',closeAssistant);
$('btnAsstDl').addEventListener('click',function(){$('btnAsstDl').style.display='none';$('asstModel').textContent='Download shuru...';try{SystemBridge.voskDownload();}catch(e){}});
$('btnAsstAc').addEventListener('click',function(){
  try{SystemBridge.acOpenSettings();}catch(e){}
  asstSay('Settings me: Accessibility > Downloaded apps (ya Installed services) > SYSTEM > ON > Allow/OK. Phir wapas aa jao.');
});
$('btnAsstMic').addEventListener('click',function(){if(window.SystemBridge&&SystemBridge.voskListen)SystemBridge.voskListen();});
function asstHandle(t){
  $('asstHeard').textContent='Suna: '+t;
  var r;try{r=parseCmd(t,asstB);}catch(e){r='Kuch gadbad ho gayi, dubara bolo.';}
  asstSay(r);
}
function asstSend(){var v=$('asstTxt');if(v.value.trim()){asstHandle(v.value.trim());v.value='';}}
$('btnAsstGo').addEventListener('click',asstSend);
$('asstTxt').addEventListener('keydown',function(e){if(e.key==='Enter')asstSend();});

/* vosk callbacks from native shell */
window.UI.onVoskListening=function(){$('asstHeard').textContent='SUN RAHA HOON... bolo';$('btnAsstMic').classList.add('live');};
window.UI.onVoskPartial=function(t){$('asstHeard').textContent=t;};
window.UI.onVoskCommand=function(t){$('btnAsstMic').classList.remove('live');asstHandle(t);};
window.UI.onVoskNoModel=function(){$('btnAsstMic').classList.remove('live');asstRefreshModel();$('asstReply').textContent='Pehle voice download karo (button upar).';};
window.UI.onVoskDownload=function(p){$('asstModel').textContent='Voice download: '+p+'%';};
window.UI.onVoskModelReady=function(){asstRefreshModel();asstSay('Voice taiyaar hai. Mic dabao aur bolo.');};
window.UI.onVoskDownloadError=function(m){$('asstModel').textContent='Download nahi hua: '+m;$('btnAsstDl').style.display='inline-block';};
window.UI.onVoskError=function(c){
  $('btnAsstMic').classList.remove('live');
  var m={permission:'Mic ki permission do, phir mic dabao.',start:'Voice start nahi hua. Dubara dabao ya type karo.',cancel:'Mic band. Dubara dabao.',empty:'Kuch sunai nahi diya, dubara bolo.'};
  $('asstReply').textContent=m[c]||('Mic error: '+c);
};
window.UI.onVoskCallResult=function(res,name){
  if(res&&res.indexOf('ok')===0)asstSay('Dialer khol diya: '+(res.length>3?res.slice(3):name)+'. Call button tum dabao.');
  else if(res==='notfound')asstSay(name+' naam ka contact nahi mila.');
  else asstSay('Contacts ki permission nahi mili.');
};

/* whatsapp send: contact lookup then wa.me link (he taps send himself) */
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
  if(!num){asstSay(p.name+' naam ka contact nahi mila.');return;}
  var d=String(num).replace(/[^0-9]/g,'');
  if(d.length===10)d='91'+d;
  else if(d.length===11&&d.charAt(0)==='0')d='91'+d.slice(1);
  if(d.length<10){asstSay(p.name+' ka number sahi nahi mila.');return;}
  SystemBridge.openUrl('https://wa.me/'+d+'?text='+encodeURIComponent(p.msg));
  var who=nm||p.name;
  if(SystemBridge.acEnabled&&SystemBridge.acEnabled()){
    asstSay('WhatsApp khul raha hai: '+who+'. Message bhej raha hoon...');
    setTimeout(function(){
      var r;try{r=SystemBridge.acClick('Send');}catch(e){r='off';}
      if(r==='ok'){asstSay('Bhej diya '+who+' ko.');}
      else if(r==='blocked'){asstSay('Is app me touch control band rakha hai. Send tum dabao.');}
      else if(r==='off'){asstSay('Touch control off ho gaya. WhatsApp me send tum dabao.');}
      else{asstSay('WhatsApp khula hai, message likha hai. Send tum dabao.');}
    },2800);
  }else{
    asstSay('WhatsApp khul raha hai: '+who+'. Message likh ke ready hai, send tum dabao. Touch control ON karoge to main khud bhej dunga.');
  }
};
