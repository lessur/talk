(function(){
'use strict';
var KEY='talk.v2',OLD='talk.v1';
var COLORS=['#2f7d4f','#1d5fa8','#b3261e','#8a4fb5','#c26a00','#00796b','#555b66','#a1306b'];
var QUICK=[['Yes','Yes'],['No','No'],['Thank you','Thank you'],['Please','Please'],['Wait','Please wait a moment'],
  ['I need help','I need help, please'],['Repeat','Could you say that again, please?'],["I can't talk",'I have lost my voice and I am not allowed to speak. Please bear with me.']];
var NEEDS=[['Water','Could I have some water, please?'],['Bathroom','I need to use the bathroom'],['Hungry','I am hungry'],['Tired','I am tired and need to rest'],
  ['In pain','I am in pain'],['Too hot','I am too hot'],['Too cold','I am too cold'],['Medicine','I need my medicine']];
// Colour schemes. "pal" gives each of the 8 button colours a tone in that scheme, so buttons stay told apart; the colour stored on a button never changes.
var SCHEMES={
  bright:{name:'Bright (colourful)'},
  slate:{name:'Slate (calm blues)',pal:['#2f4858','#33658a','#3d5a80','#4a6572','#42596b','#2b4162','#546a7b','#385170'],meta:'#1c2733'},
  sage:{name:'Sage (soft natural tones)',pal:['#4b6b57','#5b7366','#66684f','#7a6252','#855f4d','#4f6b73','#6b5670','#566b45'],meta:'#2a3a30'},
  graphite:{name:'Graphite (dark)',pal:['#3a3f47','#444b55','#2f353d','#4a4f58','#3d444d','#353a42','#50565f','#2c3138'],meta:'#0a0c0f'},
  paper:{name:'Paper (light, minimal)',pal:['#2f4858','#33658a','#3d5a80','#4a6572','#42596b','#2b4162','#546a7b','#385170'],meta:'#14213d'}
};
function shade(c){var s=SCHEMES[state.scheme],i=COLORS.indexOf(c);return s&&s.pal&&i>=0?s.pal[i]:c}
function $(i){return document.getElementById(i)}
function uid(){return Math.random().toString(36).slice(2,9)}
function el(tag,cls,text){var n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n}
function tilesFor(list,tab,start){return list.map(function(d,i){return{id:uid(),tab:tab,label:d[0],text:d[1],color:COLORS[(i+(start||0))%COLORS.length]}})}
function fresh(){
  return {v:2,tabs:[{id:'quick',name:'Quick',kind:'grid'},{id:'needs',name:'Needs',kind:'grid'},{id:'phrases',name:'Phrases',kind:'list'}],
    tiles:tilesFor(QUICK,'quick').concat(tilesFor(NEEDS,'needs',2)),phrases:[],history:[],tab:'quick',voice:'',online:[],rate:1,big:true,size:'m',scheme:'bright'};
}
function normalise(s){
  if(!s||!Array.isArray(s.tabs)||!s.tabs.length||!Array.isArray(s.tiles))return null;
  s.v=2;s.phrases=Array.isArray(s.phrases)?s.phrases:[];s.history=Array.isArray(s.history)?s.history:[];
  s.tabs=s.tabs.filter(function(t){return t&&t.id&&t.id!=='history'}).map(function(t){return{id:String(t.id),name:String(t.name||'Tab'),kind:t.kind==='list'?'list':'grid'}});
  if(!s.tabs.length)return null;
  s.rate=+s.rate||1;s.size=['s','m','l'].indexOf(s.size)>=0?s.size:'m';s.big=s.big!==false;s.voice=s.voice||'';s.scheme=SCHEMES[s.scheme]?s.scheme:'bright';s.online=Array.isArray(s.online)?s.online.map(String):[];
  if(s.tab!=='history'&&!s.tabs.some(function(t){return t.id===s.tab}))s.tab=s.tabs[0].id;
  return s;
}
function load(){
  try{var s=normalise(JSON.parse(localStorage.getItem(KEY)));if(s)return s}catch(e){}
  try{ // the first version kept just a list of buttons; bring them across and leave the old copy where it is
    var o=JSON.parse(localStorage.getItem(OLD));
    if(o&&Array.isArray(o.tiles)){
      var s2=fresh();s2.tabs=[{id:'quick',name:'Quick',kind:'grid'},{id:'phrases',name:'Phrases',kind:'list'}];
      s2.tiles=o.tiles.map(function(t){return{id:t.id||uid(),tab:'quick',label:t.label,text:t.text,color:t.color||COLORS[0]}});
      s2.voice=o.voice||'';s2.rate=+o.rate||1;s2.big=o.big!==false;return s2;
    }
  }catch(e){}
  return fresh();
}
var state=load();
function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}}
var editing=false,cur=null,rowCtx=null,editPhrase=null;

function tabById(id){return state.tabs.filter(function(t){return t.id===id})[0]}
function curTab(){return state.tab==='history'?{id:'history',name:'History',kind:'history'}:tabById(state.tab)||state.tabs[0]}
function tabsOf(kind){return state.tabs.filter(function(t){return t.kind===kind})}
function fillTabSelect(sel,tabs,pick){sel.innerHTML='';tabs.forEach(function(t){var o=el('option',null,t.name);o.value=t.id;sel.appendChild(o)});if(pick)sel.value=pick}
var toastTimer=null;
function toast(msg){var t=$('toast');t.textContent=msg;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(function(){t.hidden=true},2200)}

/* ---- voices: only ones that run on the phone, so typed words never go to an online speech service ---- */
var voices=[];
function isOnline(v){return v.localService===false}
function allowed(v){return !isOnline(v)||state.online.indexOf(v.voiceURI)>=0}   // an online voice is used only after the person said yes to it
function pickVoice(){
  var v=voices.filter(function(x){return x.voiceURI===state.voice&&allowed(x)})[0];
  if(v)return v;
  var ok=voices.filter(allowed);
  return ok.filter(function(x){return /^en/i.test(x.lang)})[0]||ok[0]||null;
}
function loadVoices(){
  voices=(window.speechSynthesis&&speechSynthesis.getVoices())||[];
  var sel=$('voice');sel.innerHTML='';
  voices.forEach(function(v){var o=el('option',null,v.name+' ('+v.lang+')'+(isOnline(v)?' - online':''));o.value=v.voiceURI;sel.appendChild(o)});
  var p=pickVoice();if(p)sel.value=p.voiceURI;
  $('voicenote').textContent=voices.some(isOnline)?'Voices marked "online" send your words over the internet to make the sound. You are asked before one is used. The other voices run on the phone itself.':'These voices run on the phone itself, so your words stay on it.';
}
if(window.speechSynthesis){loadVoices();speechSynthesis.onvoiceschanged=loadVoices}

/* ---- speaking ---- */
var hideTimer=null,safety=null;
function setSpeaking(on){$('stop').hidden=!on}
function addHistory(text){
  state.history=state.history.filter(function(h){return h.text!==text});
  state.history.unshift({id:uid(),text:text,t:Date.now()});
  if(state.history.length>300)state.history.length=300;
  save();if(state.tab==='history')renderView();
}
function speak(text,opts){
  text=(text||'').trim();if(!text)return;
  if(opts&&opts.record)addHistory(text);
  if(!window.speechSynthesis){alert('This browser cannot speak.');return}
  speechSynthesis.cancel();
  var u=new SpeechSynthesisUtterance(text);
  var v=pickVoice();if(v){u.voice=v;u.lang=v.lang}
  u.rate=state.rate||1;
  var now=$('now');
  if(state.big){now.textContent=text;now.hidden=false}
  setSpeaking(true);
  function end(){clearTimeout(safety);setSpeaking(false);clearTimeout(hideTimer);hideTimer=setTimeout(function(){now.hidden=true},state.big?1200:0)}
  u.onend=end;u.onerror=end;
  clearTimeout(safety);safety=setTimeout(end,Math.min(120000,6000+text.length*120)); // some phones never report the end
  speechSynthesis.speak(u);
}
function stopSpeaking(){if(window.speechSynthesis)speechSynthesis.cancel();$('now').hidden=true;setSpeaking(false)}
$('now').addEventListener('click',stopSpeaking);
$('stop').addEventListener('click',stopSpeaking);
$('quick').addEventListener('submit',function(e){e.preventDefault();var t=$('quicktext').value;if(!t.trim())return;speak(t,{record:true});$('quicktext').value='';$('quicktext').blur()});

/* ---- tabs ---- */
function renderTabs(){
  var l=$('tablist');l.innerHTML='';
  state.tabs.concat([{id:'history',name:'History'}]).forEach(function(t){
    var b=el('button',null,t.name);b.type='button';b.setAttribute('role','tab');b.setAttribute('aria-selected',String(t.id===state.tab));b.dataset.tab=t.id;
    b.addEventListener('click',function(){go(t.id)});l.appendChild(b);
  });
  var on=l.querySelector('[aria-selected=true]');if(on&&on.scrollIntoView)try{on.scrollIntoView({inline:'nearest',block:'nearest'})}catch(e){}
}
function go(id){state.tab=id;editing=false;save();render();$('view').scrollTop=0}

/* ---- the main area ---- */
function render(){
  document.documentElement.dataset.size=state.size;
  if(state.scheme==='bright')delete document.documentElement.dataset.scheme;else document.documentElement.dataset.scheme=state.scheme;
  var mt=document.querySelector('meta[name=theme-color]');if(mt)mt.setAttribute('content',(SCHEMES[state.scheme].meta)||'#14213d');
  $('view').className='sz-'+state.size;
  renderTabs();renderView();
  $('quick').hidden=editing;$('editbar').hidden=!editing;
}
function renderView(){
  var v=$('view'),t=curTab();v.innerHTML='';
  if(t.kind==='grid')return renderGrid(v,t);
  var items,isHist=t.kind==='history';
  var bar=el('div','listbar');
  if(isHist){
    bar.appendChild(el('p','hint','Everything you speak from the type box is kept here, on this phone only.'));
    if(state.history.length){var c=el('button',null,'Clear all');c.type='button';c.addEventListener('click',clearHistory);bar.appendChild(c)}
    items=state.history.map(function(h){return{id:h.id,text:h.text}});
  }else{
    var a=el('button','go','+ Add phrase');a.type='button';a.addEventListener('click',function(){openPhrase(null)});bar.appendChild(a);
    items=state.phrases.filter(function(p){return p.tab===t.id}).map(function(p){return{id:p.id,text:p.text}});
  }
  v.appendChild(bar);
  if(!items.length){v.appendChild(el('div','empty',isHist?'Nothing yet. Type something in the box below and tap Speak, and it will be listed here. You can turn any line into a button, move it to a list, or delete it.':'No phrases here yet. Tap + Add phrase, or move a line over from History.'));return}
  var wrap=el('div','items');
  items.forEach(function(it){
    var row=el('div','item'),say=el('button','say',it.text),more=el('button','more','⋯');
    say.type='button';more.type='button';more.setAttribute('aria-label','Options for this phrase');
    say.addEventListener('click',function(){speak(it.text)});
    more.addEventListener('click',function(){openRow(isHist?'history':'list',it.id,it.text,t.id)});
    row.appendChild(say);row.appendChild(more);wrap.appendChild(row);
  });
  v.appendChild(wrap);
}
function renderGrid(v,t){
  var g=el('div','grid'+(editing?' editing':''));g.id='grid';
  var mine=state.tiles.filter(function(x){return x.tab===t.id});
  mine.forEach(function(tile,i){
    var d=el('div','tile',tile.label||tile.text);d.style.background=shade(tile.color);d.style.setProperty('--tc',shade(tile.color));d.dataset.id=tile.id;
    d.addEventListener('click',function(e){if(justDragged){e.stopPropagation();return}editing?openEditor(tile):speak(tile.text)});
    if(editing){
      attachDrag(d);
      [['l','◀',-1],['r','▶',1]].forEach(function(m){
        var w=el('div','mv '+m[0]),b=el('button',null,m[1]);b.type='button';b.setAttribute('aria-label',m[2]<0?'Move earlier':'Move later');
        b.addEventListener('click',function(e){e.stopPropagation();move(tile,m[2])});w.appendChild(b);d.appendChild(w);
      });
    }
    g.appendChild(d);
  });
  v.appendChild(g);
  if(!mine.length)v.appendChild(el('div','empty',editing?'No buttons on this tab yet. Tap + Add button.':'No buttons on this tab yet. Open the ⋯ menu and choose Edit buttons, or make one from a line in History.'));
}
// put this tab's buttons in a new order, leaving every other tab's buttons where they are
function reorderTab(tabId,ids){
  var mine=state.tiles.filter(function(x){return x.tab===tabId}).sort(function(a,b){return ids.indexOf(a.id)-ids.indexOf(b.id)}),k=0;
  state.tiles=state.tiles.map(function(x){return x.tab===tabId?mine[k++]:x});save();
}
function move(tile,dir){
  var ids=state.tiles.filter(function(x){return x.tab===tile.tab}).map(function(x){return x.id}),i=ids.indexOf(tile.id),j=i+dir;
  if(j<0||j>=ids.length)return;ids.splice(i,1);ids.splice(j,0,tile.id);reorderTab(tile.tab,ids);render();
}

/* ---- drag a button anywhere (mouse: drag; finger: press and hold a moment, then drag, so scrolling still works) ---- */
var justDragged=false;
function attachDrag(d){
  d.addEventListener('pointerdown',function(e){
    if(e.target.closest('.mv')||(e.pointerType==='mouse'&&e.button!==0))return;
    var g=$('grid'),v=$('view'),tabId=curTab().id,touch=e.pointerType!=='mouse',sx=e.clientX,sy=e.clientY,px=sx,py=sy,gx=0,gy=0,live=false,hold=null,tick=null;
    function place(){d.style.transform='none';var r=d.getBoundingClientRect();d.style.transform='translate('+(px-gx-r.left)+'px,'+(py-gy-r.top)+'px) scale(1.04)'}
    function over(){
      d.style.pointerEvents='none';var hit=document.elementFromPoint(px,py);d.style.pointerEvents='';
      var t=hit&&hit.closest&&hit.closest('.tile');
      if(t&&t!==d&&t.parentNode===g){var kids=Array.prototype.slice.call(g.children);g.insertBefore(d,kids.indexOf(d)<kids.indexOf(t)?t.nextSibling:t)}
      place();
    }
    function start(){
      live=true;var r=d.getBoundingClientRect();gx=sx-r.left;gy=sy-r.top;
      d.classList.add('drag');if(navigator.vibrate)try{navigator.vibrate(15)}catch(x){}
      tick=setInterval(function(){var vr=v.getBoundingClientRect();if(py>vr.bottom-70)v.scrollTop+=14;else if(py<vr.top+70)v.scrollTop-=14;over()},30);
      place();
    }
    function block(ev){if(live)ev.preventDefault()}
    function mv(ev){
      px=ev.clientX;py=ev.clientY;
      if(!live){if(Math.abs(px-sx)+Math.abs(py-sy)>(touch?10:5)){if(touch)finish(false);else start()}return}
      ev.preventDefault();over();
    }
    function finish(commit){
      clearTimeout(hold);clearInterval(tick);
      document.removeEventListener('pointermove',mv);document.removeEventListener('pointerup',up);document.removeEventListener('pointercancel',cancel);document.removeEventListener('touchmove',block);
      if(!live)return;
      d.classList.remove('drag');d.style.transform='';
      if(commit)reorderTab(tabId,Array.prototype.map.call(g.children,function(c){return c.dataset.id}));
      justDragged=true;setTimeout(function(){justDragged=false},60);render();
    }
    function up(){finish(true)}
    function cancel(){finish(false)}
    document.addEventListener('pointermove',mv);document.addEventListener('pointerup',up);document.addEventListener('pointercancel',cancel);
    document.addEventListener('touchmove',block,{passive:false});
    if(touch)hold=setTimeout(start,320);
  });
}

/* ---- edit mode and the button editor ---- */
$('done').addEventListener('click',function(){editing=false;render()});
$('add').addEventListener('click',function(){openEditor(null)});
var chosen=COLORS[0];
function drawSwatches(){
  var s=$('swatches');s.innerHTML='';
  COLORS.forEach(function(c){var b=el('button');b.type='button';b.style.background=shade(c);b.setAttribute('aria-label','Colour '+(COLORS.indexOf(c)+1));
    if(c===chosen)b.className='on';b.addEventListener('click',function(){chosen=c;drawSwatches()});s.appendChild(b)});
}
function openEditor(t){
  cur=t;var grids=tabsOf('grid');
  $('elabel').value=t?t.label:'';$('etext').value=t?t.text:'';
  fillTabSelect($('etab'),grids,t?t.tab:(curTab().kind==='grid'?curTab().id:grids[0]&&grids[0].id));
  chosen=t?t.color:COLORS[state.tiles.length%COLORS.length];
  $('edelete').style.display=t?'':'none';drawSwatches();$('editor').showModal();
}
$('ecancel').addEventListener('click',function(){$('editor').close()});
$('edelete').addEventListener('click',function(){
  if(cur&&confirm('Delete this button?')){state.tiles=state.tiles.filter(function(x){return x!==cur});save();render()}
  $('editor').close();
});
$('editform').addEventListener('submit',function(e){
  e.preventDefault();
  var text=$('etext').value.trim(),label=$('elabel').value.trim(),tab=$('etab').value;
  if(!text&&!label||!tab){$('editor').close();return}
  if(cur){cur.label=label||text;cur.text=text||label;cur.color=chosen;cur.tab=tab}
  else state.tiles.push({id:uid(),tab:tab,label:label||text,text:text||label,color:chosen});
  if(tab!==state.tab){state.tab=tab;}
  save();render();$('editor').close();
});

/* ---- lines in a list or in History ---- */
function openPhrase(p){editPhrase=p;$('ptext').value=p?p.text:'';$('phrasedlg').showModal();$('ptext').focus()}
$('pcancel').addEventListener('click',function(){$('phrasedlg').close()});
$('phraseform').addEventListener('submit',function(e){
  e.preventDefault();var t=$('ptext').value.trim();
  if(t){if(editPhrase)editPhrase.text=t;else state.phrases.push({id:uid(),tab:curTab().id,text:t});save();render()}
  $('phrasedlg').close();
});
function clearHistory(){if(confirm('Clear all of your history?')){state.history=[];save();renderView()}}
function openRow(src,id,text,tabId){
  rowCtx={src:src,id:id,text:text,tab:tabId};
  $('rowtitle').textContent=text;
  var grids=tabsOf('grid'),lists=tabsOf('list').filter(function(t){return t.id!==tabId});
  fillTabSelect($('mk-tab'),grids);$('mk-tab').parentNode.hidden=!grids.length;
  fillTabSelect($('mv-tab'),lists);$('mvbox').hidden=!lists.length;$('nolist').hidden=!!lists.length||(src==='list'&&tabsOf('list').length>1);
  $('mv').textContent=src==='history'?'Move to list':'Move';
  $('rowedit').hidden=src!=='list';
  $('rowdlg').showModal();
}
$('rowclose').addEventListener('click',function(){$('rowdlg').close()});
$('mk').addEventListener('click',function(){
  var tab=$('mk-tab').value,txt=rowCtx.text,label=txt.length>40?txt.slice(0,39)+'…':txt;
  state.tiles.push({id:uid(),tab:tab,label:label,text:txt,color:COLORS[state.tiles.length%COLORS.length]});save();
  $('rowdlg').close();toast('Button added to '+tabById(tab).name);render();
});
$('mv').addEventListener('click',function(){
  var tab=$('mv-tab').value;if(!tab)return;
  if(rowCtx.src==='history'){state.history=state.history.filter(function(h){return h.id!==rowCtx.id});state.phrases.push({id:uid(),tab:tab,text:rowCtx.text})}
  else state.phrases.forEach(function(p){if(p.id===rowCtx.id)p.tab=tab});
  save();$('rowdlg').close();toast('Moved to '+tabById(tab).name);render();
});
$('rowedit').addEventListener('click',function(){var p=state.phrases.filter(function(x){return x.id===rowCtx.id})[0];$('rowdlg').close();if(p)openPhrase(p)});
$('rowdel').addEventListener('click',function(){
  if(rowCtx.src==='history')state.history=state.history.filter(function(h){return h.id!==rowCtx.id});
  else state.phrases=state.phrases.filter(function(p){return p.id!==rowCtx.id});
  save();$('rowdlg').close();render();
});

/* ---- the ⋯ menu ---- */
Object.keys(SCHEMES).forEach(function(k){var o=el('option',null,SCHEMES[k].name);o.value=k;$('scheme').appendChild(o)});
function openOnly(id){['menudlg','tabsdlg','settings','privacy','install'].forEach(function(d){if($(d).open)$(d).close()});$(id).showModal()}
$('menubtn').addEventListener('click',function(){
  var t=curTab();$('m-edit').hidden=t.kind!=='grid';$('menudlg').showModal();
});
$('m-close').addEventListener('click',function(){$('menudlg').close()});
$('m-edit').addEventListener('click',function(){$('menudlg').close();editing=true;render()});
$('m-tabs').addEventListener('click',function(){openOnly('tabsdlg');drawTabs()});
$('m-voice').addEventListener('click',function(){
  $('rate').value=state.rate;$('rateout').textContent=state.rate+'×';$('showbig').checked=!!state.big;$('size').value=state.size;$('scheme').value=state.scheme;
  var p=pickVoice();if(p)$('voice').value=p.voiceURI;openOnly('settings');
});
$('m-privacy').addEventListener('click',function(){openOnly('privacy')});
$('m-install').addEventListener('click',function(){
  var ua=navigator.userAgent||'',ios=/iPhone|iPad|iPod/.test(ua)||(/Mac/.test(ua)&&navigator.maxTouchPoints>1),and=/Android/.test(ua);
  $('d-ios').open=ios;$('d-android').open=and;$('d-other').open=false;$('installnow').hidden=!deferredInstall;openOnly('install');
});
['tabsclose','settingsclose','privacyclose','installclose'].forEach(function(id){$(id).addEventListener('click',function(){this.closest('dialog').close()})});

/* tabs manager */
function drawTabs(){
  var box=$('tabrows');box.innerHTML='';
  state.tabs.forEach(function(t,i){
    var r=el('div','trow'),inp=el('input');inp.value=t.name;inp.maxLength=20;inp.setAttribute('aria-label','Tab name');
    inp.addEventListener('change',function(){t.name=inp.value.trim()||t.name;inp.value=t.name;save();renderTabs()});
    var k=el('small',null,t.kind==='list'?'List':'Buttons');
    var up=el('button',null,'▲'),dn=el('button',null,'▼'),rm=el('button','danger','✕');
    up.type=dn.type=rm.type='button';up.disabled=i===0;dn.disabled=i===state.tabs.length-1;rm.disabled=state.tabs.length===1;
    up.setAttribute('aria-label','Move tab earlier');dn.setAttribute('aria-label','Move tab later');rm.setAttribute('aria-label','Delete tab');
    up.addEventListener('click',function(){swapTab(i,-1)});dn.addEventListener('click',function(){swapTab(i,1)});
    rm.addEventListener('click',function(){removeTab(t)});
    [inp,k,up,dn,rm].forEach(function(n){r.appendChild(n)});box.appendChild(r);
  });
}
function swapTab(i,d){var t=state.tabs.splice(i,1)[0];state.tabs.splice(i+d,0,t);save();drawTabs();renderTabs()}
function removeTab(t){
  var n=t.kind==='list'?state.phrases.filter(function(p){return p.tab===t.id}).length:state.tiles.filter(function(x){return x.tab===t.id}).length;
  if(!confirm('Delete the tab "'+t.name+'"'+(n?' and its '+n+(t.kind==='list'?' phrase':' button')+(n>1?'s':''):'')+'?'))return;
  state.tabs=state.tabs.filter(function(x){return x!==t});state.tiles=state.tiles.filter(function(x){return x.tab!==t.id});state.phrases=state.phrases.filter(function(p){return p.tab!==t.id});
  if(state.tab===t.id)state.tab=state.tabs[0].id;save();drawTabs();render();
}
$('tabadd').addEventListener('submit',function(e){
  e.preventDefault();var name=$('newtab').value.trim();if(!name)return;
  var t={id:uid(),name:name,kind:$('newkind').value};state.tabs.push(t);$('newtab').value='';save();drawTabs();render();
});

/* settings */
$('voice').addEventListener('change',function(){
  var sel=this,v=voices.filter(function(x){return x.voiceURI===sel.value})[0];
  if(v&&!allowed(v)){
    if(!confirm('"'+v.name+'" is an online voice. To make the sound, it sends the words you speak over the internet to the company behind that voice. Use it anyway?')){var p=pickVoice();if(p)sel.value=p.voiceURI;return}
    state.online.push(v.voiceURI);
  }
  state.voice=sel.value;save();
});
$('rate').addEventListener('input',function(){state.rate=parseFloat(this.value);$('rateout').textContent=state.rate+'×';save()});
$('showbig').addEventListener('change',function(){state.big=this.checked;save()});
$('scheme').addEventListener('change',function(){state.scheme=this.value;save();render()});
$('size').addEventListener('change',function(){state.size=this.value;save();render()});
$('test').addEventListener('click',function(){speak('Hello, this is how I sound.')});

/* privacy and backup */
$('b-save').addEventListener('click',function(){
  var blob=new Blob([JSON.stringify(state,null,1)],{type:'application/json'}),a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download='talk-backup.json';document.body.appendChild(a);a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1500);
});
$('b-restore').addEventListener('click',function(){$('b-file').click()});
$('b-file').addEventListener('change',function(){
  var f=this.files&&this.files[0],inp=this;if(!f)return;
  var r=new FileReader();
  r.onload=function(){
    var s=null;try{s=normalise(JSON.parse(r.result))}catch(e){}
    if(!s)alert('That file is not a Talk backup.');
    else if(confirm('Replace everything on this phone with the backup?')){state=s;save();loadVoices();render();$('privacy').close();toast('Backup restored')}
    inp.value='';
  };
  r.readAsText(f);
});
$('b-clearhist').addEventListener('click',function(){if(confirm('Clear all of your history?')){state.history=[];save();render();toast('History cleared')}});
$('b-erase').addEventListener('click',function(){
  if(!confirm('Erase every button, tab, phrase and history item on this phone?'))return;
  try{localStorage.removeItem(KEY);localStorage.removeItem(OLD)}catch(e){}
  state=fresh();save();render();$('privacy').close();toast('Everything erased')
});

/* install prompt (Android Chrome offers one) */
var deferredInstall=null;
window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();deferredInstall=e});
$('installnow').addEventListener('click',function(){if(deferredInstall){deferredInstall.prompt();deferredInstall=null;$('install').close()}});

/* keep the dock above the on-screen keyboard */
function fit(){var vv=window.visualViewport;if(!vv)return;var a=$('app');a.style.height=vv.height+'px';a.style.top=vv.offsetTop+'px'}
if(window.visualViewport){visualViewport.addEventListener('resize',fit);visualViewport.addEventListener('scroll',fit);fit()}

if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')){
  window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})});
}
render();
})();
