'use strict';
const goods = [
 {id:'tomato-seeds',name:'Tomato seeds',price:2,box:[3,66,10,23],note:'A little packet of summer. Ready for your next planting.'},
 {id:'corn-seeds',name:'Corn seeds',price:2,box:[13,66,10,23],note:'Golden beginnings for a new patch of corn.'},
 {id:'eggs',name:'Farm eggs',price:4,box:[24,67,10,23],note:'Fresh from the village hens. A pantry essential.'},
 {id:'carrots',name:'Carrots',price:3,box:[35,67,10,22],note:'Crisp, sweet carrots with their leafy tops still on.'},
 {id:'chicken',name:'Chicken',price:7,box:[46,68,11,21],note:'A hearty choice for a home-cooked supper.'},
 {id:'fish',name:'Fresh fish',price:6,box:[58,68,12,21],note:'Fresh fish, carefully packed for your kitchen.'},
 {id:'pork',name:'Pork',price:7,box:[71,68,13,21],note:'A generous cut for your favourite recipe.'},
 {id:'beef',name:'Beef',price:8,box:[85,68,13,21],note:'Something special for tonight’s table.'},
 {id:'rice',name:'Rice',price:4,box:[73,52,13,15],note:'A bowl of comfort starts with good rice.'},
 {id:'flour',name:'Flour',price:3,box:[86,50,12,18],note:'For warm loaves and flour-dusted mornings.'}
];
const produce=[{id:'tomatoes',name:'Tomatoes',price:3},{id:'corn',name:'Corn',price:3}];
const $=id=>document.getElementById(id);
const panel=$('panel');
const SAVE_KEY='harvest-counter-save-v1';
const freshState=()=>({coins:18,bag:{},harvest:{tomatoes:3,corn:2}});
let saveAvailable=true;
function loadState(){
 try {
  const raw=localStorage.getItem(SAVE_KEY);
  if(!raw)return freshState();
  const saved=JSON.parse(raw);
  const count=n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000;
  if(!saved||saved.version!==1||!count(saved.coins)||!saved.bag||!saved.harvest) return freshState();
  const clean=freshState();clean.coins=saved.coins;
  for(const g of goods){const n=saved.bag[g.id]??0;if(!count(n))return freshState();if(n)clean.bag[g.id]=n;}
  for(const p of produce){const n=saved.harvest[p.id];if(!count(n))return freshState();clean.harvest[p.id]=n;}
  return clean;
 }catch{return freshState();}
}
let state=loadState();
let panelCleanup=null;
let lastFocus=null;
function update(){
 try{localStorage.setItem(SAVE_KEY,JSON.stringify({version:1,...state}));saveAvailable=true;}catch{saveAvailable=false;}
 $('save-note').textContent=saveAvailable?'Progress saved on this browser':'Progress lasts until this page is closed';
 $('coins').textContent=state.coins;
 $('bag-count').textContent=Object.values(state.bag).reduce((a,b)=>a+b,0);
}
function tell(message){$('status').textContent=message;}
const dialogueCounts={};
const poseMotion={wave:'greet',present:'present',thanks:'bow',think:'think'};
function pose(name,motion=poseMotion[name]||'idle'){
 $('keeper').setAttribute('data-pose',name);
 $('keeper-portrait').setAttribute('data-pose',name);
 $('keeper').setAttribute('data-motion','idle');
 // Restart a gesture when the same action is triggered twice.
 void $('keeper').offsetWidth;
 $('keeper').setAttribute('data-motion',motion);
}
function speak(text,name='present',motion){
 $('dialogue-text').textContent=text;$('panel-quote').textContent=text;
 pose(name,motion);
}
function say(key,name='present',motion){
 const lines=SHOP_DIALOGUE[key];
 if(!lines)return;
 const at=dialogueCounts[key]||0;dialogueCounts[key]=at+1;
 speak(lines[at%lines.length],name,motion);
}
// Automatic visit flow. Cancel pending transitions whenever the player navigates.
let flowPhase='greeting';
let flowTimer=null;
function cancelFlowTimer(){if(flowTimer!==null){clearTimeout(flowTimer);flowTimer=null;}}
function setPhase(next){
 flowPhase=next;
 $('hotspots').inert=next!=='choice'&&next!=='trading';
 $('hotspots').setAttribute('aria-hidden',String($('hotspots').inert));
}
function later(fn,delay){cancelFlowTimer();flowTimer=setTimeout(()=>{flowTimer=null;fn();},delay);}
function showBubble(text,name,choices=[],motion){
 const actions=$('bubble-actions');
 const restoreFocus=actions.children&&Array.from(actions.children).includes(document.activeElement);
 actions.replaceChildren();$('speech-bubble').hidden=false;
 speak(text,name,motion);
 for(const [label,fn,primary] of choices)action(label,actions,fn,primary?'wood primary':'wood');
 if(restoreFocus)actions.children[0]?.focus({preventScroll:true});
}
function startVisit(){
 cancelFlowTimer();setPhase('greeting');
 if(panel.open)panel.close();
 $('hint').textContent='The shopkeeper is welcoming you';
 showBubble(SHOP_FLOW.greeting,'wave',[["Continue",askTrade,false]]);
 later(askTrade,2200);
}
function askTrade(){
 cancelFlowTimer();setPhase('choice');
 $('hint').textContent='Choose Buy or Sell in the shopkeeper’s bubble';
 showBubble(SHOP_FLOW.question,'present',[
  ['Buy',()=>browse(),true],['Sell',sell,false],['Leave',goodbye,false]
 ]);
}
function finishTrade(kind){
 cancelFlowTimer();setPhase('thanks');
 if(panel.open)panel.close();
 showBubble(kind==='buy'?SHOP_FLOW.bought:SHOP_FLOW.sold,'thanks',[["Continue",goodbye,false]]);
 $('hint').textContent='Trade complete';
 later(goodbye,3200);
}
function goodbye(){
 cancelFlowTimer();setPhase('farewell');
 if(panel.open)panel.close();
 showBubble(SHOP_FLOW.goodbye,'wave',[
  ['Visit again',startVisit,true],['New game',confirmReset,false]
 ],'farewell');
 $('hint').textContent='Visit finished · your progress is saved when browser storage is available';
}
function openPanel(title,kicker){
 cancelFlowTimer();setPhase('trading');$('speech-bubble').hidden=true;
 panelCleanup?.();panelCleanup=null;panel.className='';
 if(!panel.open)lastFocus=document.activeElement;
 $('panel-title').textContent=title;$('panel-kicker').textContent=kicker;$('panel-body').replaceChildren();
 if(!panel.open)panel.showModal();
 panel.scrollTop=0;$('panel-title').focus();
 return $('panel-body');
}
function closePanel(){panel.close();}
panel.addEventListener('close',()=>{panelCleanup?.();panelCleanup=null;if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});if(flowPhase==='trading')askTrade();});
$('close-panel').onclick=closePanel;
panel.addEventListener('click',e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePanel();}});
function node(tag,cls,text,parent){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;if(parent)parent.append(n);return n;}
function action(text,parent,fn,cls='wood'){const b=node('button',cls,text,parent);b.type='button';b.onclick=fn;return b;}
function product(g){
 let qty=1;
 const body=openPanel(g.name,'FRESH FROM OUR COUNTER');
 speak(g.note,'present');
 const art=node('div','product-art',undefined,body);art.setAttribute('aria-hidden','true');
 const im=node('img','',undefined,art);im.src='shop.jpg';im.alt='';
 // Scale the original scene to show only the selected counter item.
 const [x,y,w,h]=g.box;
 const scale=100/w;im.style.width=(100*scale)+'%';im.style.left=(-x*scale)+'%';
 // Compute crop in pixels when the modal has acquired its layout width.
 const place=()=>{const iw=art.clientWidth*scale;const ih=iw*941/1672;im.style.top=(-y/100*ih+(art.clientHeight-h/100*ih)/2)+'px';};
 requestAnimationFrame(place);
 const ro=new ResizeObserver(place);ro.observe(art);panelCleanup=()=>ro.disconnect();
 node('p','',g.note,body);
 node('div','balance-note','Your purse: '+state.coins+' coins',body);
 const line=node('div','price-line',undefined,body);
 const price=node('div','price',undefined,line);node('i','coin',undefined,price);const total=node('span','',String(g.price),price);node('small','','coins',price);
 const chooser=node('div','quantity',undefined,line);chooser.setAttribute('aria-label','Quantity');
 const minus=action('−',chooser,()=>{qty--;refresh();});minus.setAttribute('aria-label','Decrease quantity');
 const count=node('output','',String(qty),chooser);count.setAttribute('aria-label','Selected quantity');
 const plus=action('+',chooser,()=>{qty++;refresh();});plus.setAttribute('aria-label','Increase quantity');
 const buy=action('Buy for '+g.price+' coins',body,()=>{
  if(qty<1||state.coins<g.price*qty)return;
  const paid=g.price*qty;state.coins-=paid;state.bag[g.id]=(state.bag[g.id]||0)+qty;
  update();tell('Added '+qty+' × '+g.name.toLowerCase()+' to your bag · −'+paid+' coins');
  finishTrade('buy');
 },'wood primary buy-action');
 node('div','owned',(state.bag[g.id]||0)+' in your bag · '+g.price+' coins each',body);
 function refresh(){minus.disabled=qty<=1;plus.disabled=(qty+1)*g.price>state.coins;count.textContent=qty;total.textContent=qty*g.price;buy.disabled=state.coins<qty*g.price;buy.textContent=buy.disabled?'Not enough coins':'Buy for '+qty*g.price+' coins';}
 refresh();
 if(state.coins<g.price)say('short','think');
}
function bag(){
 const body=openPanel('Your market bag','PACKED WITH GOOD THINGS');
 say('bag','think');
 const list=node('div','inventory',undefined,body);
 node('div','section-label','Purchased goods',list);
 let any=false;
 for(const g of goods){if(!state.bag[g.id])continue;any=true;const r=node('div','inventory-row',undefined,list);node('span','',g.name,r);node('strong','','× '+state.bag[g.id],r);}
 if(!any)node('p','empty','Your bag is empty. Choose something from the counter.',list);
 node('div','section-label','Your garden harvest',list);
 for(const p of produce){const r=node('div','inventory-row',undefined,list);node('span','',p.name,r);node('strong','','× '+state.harvest[p.id],r);}
 const footer=node('div','panel-footer',undefined,body);action('Back to counter',footer,closePanel);action('Sell harvest',footer,sell,'wood primary');
}
function sell(){
 const body=openPanel('A fair trade','FROM YOUR GARDEN');
 say(produce.some(p=>state.harvest[p.id]>0)?'sell':'empty','think');
 node('p','','Freshly picked? I’ll give you 3 coins for every tomato or ear of corn.',body);
 const list=node('div','inventory',undefined,body);
 for(const p of produce){
  const r=node('div','inventory-row',undefined,list);const label=node('span','',p.name+' × '+state.harvest[p.id],r);node('small','','3 coins each',label);
  const b=action('Sell one',r,()=>{if(state.harvest[p.id]<1)return;state.harvest[p.id]--;state.coins+=p.price;update();tell('Sold 1 × '+p.name.toLowerCase()+' · +3 coins');finishTrade('sell');});b.disabled=!state.harvest[p.id];
 }
 const total=produce.reduce((sum,p)=>sum+state.harvest[p.id]*p.price,0);
 const b=action(total?'Sell all · '+total+' coins':'All harvest sold',body,()=>{
  if(!total)return;for(const p of produce)state.harvest[p.id]=0;state.coins+=total;update();tell('Harvest sold · +'+total+' coins');finishTrade('sell');
 },'wood primary buy-action');b.disabled=!total;
 if(!total)node('p','','Your harvest basket is empty. Start a new game to replenish this demo’s harvest.',body);
}
function confirmReset(){
 const body=openPanel('A fresh start?','NEW GAME');speak('Ready to begin again? Your current shopping progress will be reset.','think');node('p','','This resets your current bag and coins. You’ll start with 18 coins, 3 tomatoes and 2 ears of corn.',body);
 const f=node('div','panel-footer',undefined,body);action('Keep playing',f,closePanel);action('Start new game',f,()=>{state=freshState();update();startVisit();tell('New game started · 18 coins');},'wood primary');
}
for(const g of goods){const b=action('', $('hotspots'),()=>product(g),'hotspot');const [x,y,w,h]=g.box;Object.assign(b.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'});b.setAttribute('aria-label',g.name+', '+g.price+' coins');node('span','tag',g.name,b);}
$('bag-button').onclick=bag;
function browse(filter=null){
 const body=openPanel(filter==='seeds'?'Seeds for your garden':'Goods on the counter','SEEDS & PANTRY FAVOURITES');
 say('browse','present');
 node('p','','Select a favourite below, or choose it directly from the counter.',body);
 const list=node('div','inventory catalog',undefined,body);
 for(const g of goods){
  if(filter==='seeds'&&!g.id.endsWith('-seeds'))continue;
  const r=node('div','inventory-row',undefined,list);
  const label=node('span','',g.name,r);node('small','',g.price+' coins · '+(state.bag[g.id]||0)+' in your bag',label);
  const b=action('Choose',r,()=>product(g));b.setAttribute('aria-label','Choose '+g.name);
 }
}

let motionPaused=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function updateMotion(){
 document.documentElement.classList.toggle('motion-paused',motionPaused);
 $('motion-toggle').textContent=motionPaused?'Resume motion':'Pause motion';
 $('motion-toggle').setAttribute('aria-pressed',String(motionPaused));
}
$('motion-toggle').onclick=()=>{motionPaused=!motionPaused;updateMotion();};
updateMotion();update();startVisit();
