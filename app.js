(function(){
'use strict';
var KEY='talk.v1';
var COLORS=['#2f7d4f','#1d5fa8','#b3261e','#8a4fb5','#c26a00','#00796b','#555b66','#a1306b'];
var DEFAULT=[['Yes','Yes'],['No','No'],['Thank you','Thank you'],['Please','Please'],['Wait','Please wait a moment'],
  ['I need help','I need help, please'],['Water','Could I have some water, please?'],['Bathroom','I need to use the bathroom'],
  ['Repeat','Could you say that again, please?'],["I can't talk",'I have lost my voice and I am not allowed to speak. Please bear with me.']];
var state=load();
var editing=false,cur=null;
function $(i){return document.getElementById(i)}
function uid(){return Math.random().toString(36).slice(2,9)}
function load(){
  try{var s=JSON.parse(localStorage.getItem(KEY));if(s&&Array.isArray(s.tiles))return s}catch(e){}
  return {tiles:DEFAULT.map(function(d,i){return{id:uid(),label:d[0],text:d[1],color:COLORS[i%COLORS.length]}}),voice:'',rate:1,big:true};
}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}}

var voices=[];
function pickVoice(){
  var v=voices.filter(function(x){return x.voiceURI===state.voice})[0];
  if(v)return v;
  return voices.filter(function(x){return /^en/i.test(x.lang)})[0]||voices[0]||null;
}
function loadVoices(){
  voices=(window.speechSynthesis&&speechSynthesis.getVoices())||[];
  var sel=$('voice');sel.innerHTML='';
  voices.forEach(function(v){var o=document.createElement('option');o.value=v.voiceURI;o.textContent=v.name+' ('+v.lang+')';sel.appendChild(o)});
  var p=pickVoice();if(p)sel.value=p.voiceURI;
}
if(window.speechSynthesis){loadVoices();speechSynthesis.onvoiceschanged=loadVoices}

var hideTimer=null;
function speak(text){
  text=(text||'').trim();if(!text)return;
  if(!window.speechSynthesis){alert('This browser cannot speak.');return}
  speechSynthesis.cancel();
  var u=new SpeechSynthesisUtterance(text);
  var v=pickVoice();if(v){u.voice=v;u.lang=v.lang}
  u.rate=state.rate||1;
  var now=$('now');
  if(state.big){now.textContent=text;now.hidden=false}
  function end(){clearTimeout(hideTimer);hideTimer=setTimeout(function(){now.hidden=true},state.big?1200:0)}
  u.onend=end;u.onerror=end;
  speechSynthesis.speak(u);
}
$('now').addEventListener('click',function(){this.hidden=true});
$('stop').addEventListener('click',function(){if(window.speechSynthesis)speechSynthesis.cancel();$('now').hidden=true});
$('quick').addEventListener('submit',function(e){e.preventDefault();speak($('quicktext').value)});

function render(){
  var g=$('grid');g.innerHTML='';g.className=editing?'editing':'';
  state.tiles.forEach(function(t,i){
    var d=document.createElement('div');d.className='tile';d.style.background=t.color;d.textContent=t.label||t.text;
    d.dataset.id=t.id;
    d.addEventListener('click',function(e){if(justDragged){e.stopPropagation();return}editing?openEditor(t):speak(t.text)});
    if(editing){
      attachDrag(d);
      [['l','◀',-1],['r','▶',1]].forEach(function(m){
        var w=document.createElement('div');w.className='mv '+m[0];
        var b=document.createElement('button');b.type='button';b.textContent=m[1];b.setAttribute('aria-label',m[2]<0?'Move earlier':'Move later');
        b.addEventListener('click',function(e){e.stopPropagation();move(i,m[2])});
        w.appendChild(b);d.appendChild(w);
      });
    }
    g.appendChild(d);
  });
  $('editbar').hidden=!editing;$('edit').textContent=editing?'Editing…':'Edit';
}
var justDragged=false;
// Edit mode: drag a box anywhere (mouse: just drag; finger: press and hold a moment, then drag, so scrolling still works).
function attachDrag(d){
  d.addEventListener('pointerdown',function(e){
    if(e.target.closest('.mv')||(e.pointerType==='mouse'&&e.button!==0))return;
    var g=$('grid'),touch=e.pointerType!=='mouse',sx=e.clientX,sy=e.clientY,px=sx,py=sy,gx=0,gy=0,live=false,hold=null,tick=null;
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
      tick=setInterval(function(){var h=window.innerHeight;if(py>h-90)window.scrollBy(0,14);else if(py<150)window.scrollBy(0,-14);over()},30);
      place();
    }
    function block(ev){if(live)ev.preventDefault()}
    function move(ev){
      px=ev.clientX;py=ev.clientY;
      if(!live){if(Math.abs(px-sx)+Math.abs(py-sy)>(touch?10:5)){if(touch)finish(false);else start()}return}
      ev.preventDefault();over();
    }
    function finish(commit){
      clearTimeout(hold);clearInterval(tick);
      document.removeEventListener('pointermove',move);document.removeEventListener('pointerup',up);document.removeEventListener('pointercancel',cancel);document.removeEventListener('touchmove',block);
      if(!live)return;
      d.classList.remove('drag');d.style.transform='';
      if(commit){
        var ids=Array.prototype.map.call(g.children,function(c){return c.dataset.id});
        state.tiles.sort(function(a,b){return ids.indexOf(a.id)-ids.indexOf(b.id)});save();
      }
      justDragged=true;setTimeout(function(){justDragged=false},60);render();
    }
    function up(){finish(true)}
    function cancel(){finish(false)}
    document.addEventListener('pointermove',move);document.addEventListener('pointerup',up);document.addEventListener('pointercancel',cancel);
    document.addEventListener('touchmove',block,{passive:false});
    if(touch)hold=setTimeout(start,320);
  });
}
function move(i,dir){var j=i+dir;if(j<0||j>=state.tiles.length)return;var t=state.tiles.splice(i,1)[0];state.tiles.splice(j,0,t);save();render()}
$('edit').addEventListener('click',function(){editing=!editing;render()});
$('done').addEventListener('click',function(){editing=false;render()});
$('add').addEventListener('click',function(){openEditor(null)});

var chosen=COLORS[0];
function drawSwatches(){
  var s=$('swatches');s.innerHTML='';
  COLORS.forEach(function(c){var b=document.createElement('button');b.type='button';b.style.background=c;b.setAttribute('aria-label','Colour '+c);
    if(c===chosen)b.className='on';b.addEventListener('click',function(){chosen=c;drawSwatches()});s.appendChild(b)});
}
function openEditor(t){
  cur=t;$('elabel').value=t?t.label:'';$('etext').value=t?t.text:'';chosen=t?t.color:COLORS[state.tiles.length%COLORS.length];
  $('edelete').style.display=t?'':'none';drawSwatches();$('editor').showModal();
}
$('ecancel').addEventListener('click',function(){$('editor').close()});
$('edelete').addEventListener('click',function(){
  if(cur&&confirm('Delete this button?')){state.tiles=state.tiles.filter(function(x){return x!==cur});save();render()}
  $('editor').close();
});
$('editform').addEventListener('submit',function(e){
  e.preventDefault();
  var text=$('etext').value.trim(),label=$('elabel').value.trim();
  if(!text&&!label){$('editor').close();return}
  if(cur){cur.label=label||text;cur.text=text||label;cur.color=chosen}
  else state.tiles.push({id:uid(),label:label||text,text:text||label,color:chosen});
  save();render();$('editor').close();
});

$('settingsbtn').addEventListener('click',function(){
  $('rate').value=state.rate;$('rateout').textContent=state.rate+'×';$('showbig').checked=!!state.big;
  var p=pickVoice();if(p)$('voice').value=p.voiceURI;$('settings').showModal();
});
$('voice').addEventListener('change',function(){state.voice=this.value;save()});
$('rate').addEventListener('input',function(){state.rate=parseFloat(this.value);$('rateout').textContent=state.rate+'×';save()});
$('showbig').addEventListener('change',function(){state.big=this.checked;save()});
$('test').addEventListener('click',function(){speak('Hello, this is how I sound.')});
render();
})();
