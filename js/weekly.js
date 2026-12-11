import {CLOCK_STEP_SECONDS,CLOCK_STEP_MINUTES,DAY_START_MINUTES,DAY_DURATION_SECONDS,DAYS,weekday,isBusiness,freshState,hydrate,nextDay,canEnter} from './campaign.mjs';
import { createGameAudio } from './audio.mjs';
const gameAudio=createGameAudio(window,document);window.GameAudio=gameAudio;
const STORAGE_KEY='little-garden-story-v2';
const $=id=>document.getElementById(id);
let state;try{state=hydrate(JSON.parse(localStorage.getItem(STORAGE_KEY)));}catch{state=freshState();}
let scheduleDay=null,dialogGardenFrozen=null,renderedWeekDay=null;
let activeFileSlot=null,fileSaveChain=Promise.resolve();
let activity=null,transitioning=false,sceneCancel=null;
const farmFrame=$('farmFrame'),kitchenFrame=$('kitchenFrame'),calendarView=$('calendarView'),activityView=$('activityView'),marketScreen=$('marketScreen');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function save(){queueFileSave();try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state));if(!activeFileSlot)$('saveStatus').textContent='Choose a Save slot to keep a file copy.';}catch{$('saveStatus').textContent='Storage is unavailable. Keep this tab open to retain progress.';}}
function updateHud(){
 $('weekLabel').textContent=`WEEK ${Math.ceil(state.day/7)}`;$('dateLabel').textContent=DAYS[weekday(state.day)-1].toUpperCase();$('dayLabel').textContent=`DAY ${state.day}`;$('moneyValue').textContent=state.money;
 for(const [id,key] of [['countTomato','tomato'],['countCorn','corn'],['countEgg','egg'],['countBeef','beef'],['countTomatoSeed','tomatoSeed'],['countCornSeed','cornSeed']])$(id).textContent=state.inventory[key];
 updateSchedule();
 const today=weekday(state.day),weekStart=state.day-today+1;
 if(renderedWeekDay!==state.day){renderedWeekDay=state.day;
 $('hudWeek').innerHTML=DAYS.map((name,i)=>{
  const n=i+1,plan=n===7?'Coffee':[2,4,6].includes(n)?'Kitchen':'Garden';
  return `<li class="hud-week-day${n===today?' is-today':''}${n<today?' is-past':''}"${n===today?' aria-current="date"':''} aria-label="${name}, day ${weekStart+i}: ${plan}${n===today?', today':''}" title="${name} · ${plan==='Garden'?'Garden & shop':plan==='Coffee'?'Coffee with Mara':'Kitchen'}"><span>${name.slice(0,3).toUpperCase()}</span><b>${weekStart+i}</b><small>${plan}</small></li>`;
 }).join('');}
 $('endGame').disabled=transitioning;
 $('skipDay').disabled=transitioning||firstMaraPending();
 $('returnHub').hidden=activity==='restaurant';
 $('returnHub').disabled=activity==='restaurant'||firstMaraPending();
}
function artwork(key){
 const indoor=['meal','opening','neighbors'].includes(key),shop=key==='market';
 const background=key==='inheritance'?'story-assets/opening-letter.png':key==='arrival'?'story-assets/town-map.png':key==='door'?'restaurant/assets/mara-door.webp':['inheritance','letter','night','dawn'].includes(key)?'story-assets/town-map.png':shop?'market-assets/shop-background.png':indoor?'restaurant/assets/kitchen.png':'assets/source/garden.png';
 const people=indoor?['woman2','man','woman1'].map((name,i)=>`<img class="scene-person person-${i}" src="./restaurant/assets/${name}-idle.png" alt="" draggable="false">`).join(''):'';
 return `<div class="scene-art" aria-hidden="true"><img class="scene-background" src="./${background}" alt="">${people}${indoor?'<img class="scene-counter" src="./restaurant/assets/kitchen.png" alt="">':''}${shop?'<div class="market-keeper scene-keeper" data-pose="wave"><span></span></div>':''}</div>`;
}
const scenes={
 inheritance:['inheritance','A letter from the village','One rainy afternoon, a letter arrives: your grandmother has left you her little farm, the cottage, and the old village kitchen. Tucked inside is a small brass key.'],
 letter:['letter','A few words she left behind','“Plant something. Cook something. Leave a place at the table for a friend.” With her words in your pocket, you leave the city and follow the road to Little Garden.'],
 arrival:['arrival','A little place to call home','The key turns. Beyond the cottage, two garden beds wait in the sunlight. There are tomatoes and corn in the pantry, and the village shop is just down the path. This place is yours now.'],
 night:['night','Good night, Little Garden','The windows glow, the paths grow quiet, and the village settles beneath the stars. Tomorrow is another beginning.'],
 dawn:['dawn','A new morning','The first light slips over the rooftops. The village wakes, and a new day is yours to make.'],
 garden:['garden','Day One · Welcome home','Your first morning begins in the garden. Loosen the soil, sow a seed, and harvest your first crop.'],
 harvest:['harvest','Your first harvest','Keep a little for dinner, and take the rest into town.'],
 market:['market','Meet the shopkeeper','“Ah, you are looking after the cottage! Welcome! I have seeds and supplies whenever you need them.”'],
 meal:['meal','Your first homemade meal','Turn your harvest into dinner. Chop, cook, and plate a tomato and corn skillet. Take your time—there is no rush tonight.'],
 dinner:['neighbors','A warm welcome','“That smells wonderful! If you are cooking again tomorrow, I would happily buy a plate.” Perhaps tomorrow, you could cook a little extra.'],
 opening:['opening','Open for business','Your neighbors are coming for lunch. Turn the sign, prepare your ingredients, and welcome your first customer.'],
 morning:['arrival','A morning of your own','Tend the garden, visit the shop, or take it slow. It is your day.'],
 toGarden:['garden','Out to the garden','You pick up your basket and step into the morning light.'],
 toShop:['market','A walk into town','The shop bell rings. “Good to see you again! What do you need today?”'],
 home:['arrival','Back at the cottage','Your basket is home. There is still time to make today your own.'],
 rest:['arrival','A quiet evening','The light fades across the cottage. Put your feet up; tomorrow can wait.'],
 sunday:['opening','Sunday · Taking a little break','The CLOSED sign stays on the door today. There are no orders to fill—just a little time for company.'],
 company:['door','A visitor on Sunday','A cyclist stops outside. You hear a gentle knock at the door.'],
 goodbye:['neighbors','Until next time','“Thanks for the company. See you next week!” The village settles into a quiet Sunday evening.'],
 closed:['meal','A good day’s work','The last plate is cleared, and the kitchen grows quiet. Your earnings and remaining ingredients are saved.']
};
scenes.inheritance=['inheritance','A Letter from the Village','A letter arrives with a brass key. Your grandmother has left you her farm, cottage, and village kitchen.'];
scenes.arrival=['arrival','Your First Day','Harvest a crop, visit the shop, and cook your first meal. Do them in any order.'];
function cutscene(key){return new Promise(resolve=>{
 const [art,title,line]=scenes[key];transitioning=true;updateHud();
 const overlay=$('cinematic');overlay.dataset.scene=key;overlay.hidden=false;
 overlay.innerHTML=`${artwork(art)}${['night','dawn'].includes(key)?'<div class="sky-light" aria-hidden="true"></div><div class="sky-orb" aria-hidden="true"></div><div class="sky-stars" aria-hidden="true">✧ · ✦ · ✧</div>':''}<div class="cinema-shade"></div><div class="cinema-copy"><p class="eyebrow">LITTLE GARDEN · DAY ${state.day}</p><h1>${title}</h1><p>${line}</p><div class="cinema-actions"><button id="sceneNext" class="page-arrow" type="button" aria-label="Turn the page">➜</button></div></div>`;
 const previous=document.activeElement;let done=false;
 function finish(){if(done)return;done=true;overlay.onclick=null;transitioning=false;sceneCancel=null;updateHud();previous?.focus?.();resolve();}
 // No timeout: the chapter stays on screen until a deliberate click.
 $('sceneNext').onclick=event=>{event?.stopPropagation();gameAudio.unlock();finish();};
 overlay.onclick=event=>{if(key==='night'||event.target.closest?.('button,a'))return;gameAudio.unlock();finish();};
 $('sceneNext').focus();sceneCancel=finish;
 if(key==='dawn')setTimeout(finish,1400);
 if(key==='night'){$('sceneNext').disabled=true;setTimeout(()=>{$('sceneNext').disabled=false;},1400);}
 });}
const visits={
 farm:['garden','Shall we visit the garden?','Loosen the soil, sow a seed, and gather your first harvest.','Visit the garden'],
 market:['market','Shall we visit the shop?','Buy seeds and ingredients, or sell your harvest.','Visit the shop'],
 tutorial:['meal','Ready to cook your first dinner?','Make a tomato and corn skillet before the day ends.','Start cooking'],
 restaurant:['opening','Ready to open for lunch?','Check your pantry, then welcome your neighbors.','Open the kitchen'],
 social:['door','Someone is at the door','The kitchen is closed today. There is time for coffee and a conversation.','Open the door']
};
function askActivity(which){return new Promise(resolve=>{
 const forced=which==='social'&&firstMaraPending();
 const [art,title,line,yes]=forced?['door','A knock at the door','You hear a knock. A woman in a blue work jacket is waiting outside.','Say hello']:visits[which];transitioning=true;updateHud();
 const overlay=$('cinematic');overlay.dataset.scene='choice';overlay.hidden=false;overlay.onclick=null;
 overlay.innerHTML=`${artwork(art)}<div class="cinema-shade"></div><div class="cinema-copy"><p class="eyebrow">${forced?'SUNDAY · DAY 7':`DAY ${state.day} · YOUR CHOICE`}</p><h1>${title}</h1><p>${line}</p><div class="cinema-actions"><button id="visitYes" type="button">${yes}</button>${forced?'':'<button id="visitLater" type="button">Maybe later</button>'}</div></div>`;
 let done=false;
 function choose(accepted){if(done)return;done=true;overlay.hidden=true;overlay.replaceChildren();transitioning=false;sceneCancel=null;gameAudio.unlock();if(accepted)enterActivity(which);else showHub();resolve(accepted);}
 $('visitYes').onclick=()=>choose(true);if(!forced)$('visitLater').onclick=()=>choose(false);$('visitYes').focus();sceneCancel=()=>choose(forced);
 });}
function hideActivities(){farmFrame.classList.remove('is-visible');kitchenFrame.classList.remove('is-visible');marketScreen.hidden=true;activityView.hidden=true;}
function showHub(){$('cinematic').hidden=true;state.location=null;activity=null;document.body.dataset.activity='home';hideActivities();calendarView.hidden=false;renderCalendar();save();}
function renderCalendar(){
 const business=isBusiness(state.day),sunday=weekday(state.day)===7;
 calendarView.classList.add('town-map-view');
 calendarView.innerHTML=`<img class="town-map-art" src="./story-assets/town-map.png" alt="Village map: shop on the left, kitchen at the top, garden on the right, riverside coffee table below left and cottage below right"><div class="hub-shade"></div><div class="hub-copy"><p class="eyebrow">${DAYS[weekday(state.day)-1].toUpperCase()} · VILLAGE MAP</p><h1>${sunday?'Time for company.':business?(state.restaurantDone?'A good day’s work.':'The kitchen is waiting.'):state.day===1&&state.tutorial!=='done'?'Your first day begins.':'Make today your own.'}</h1><p>${sunday?'The restaurant is closed. Visit Mara, tend the garden, or take a walk into town.':business?'Tuesday, Thursday & Saturday · Open for lunch.':state.day===1&&state.tutorial!=='done'?'Choose any path. Harvest a crop, visit the shop, and cook a meal—in any order.':'Choose a destination on the map.'}</p></div><nav class="scene-destinations" aria-label="Places to visit">${hubChoices(business,sunday)}</nav><div class="week-note">Mon / Wed / Fri · Garden & shop &nbsp; | &nbsp; Tue / Thu / Sat · Kitchen &nbsp; | &nbsp; Sun · Company</div>`;
 calendarView.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>route(b.dataset.go));updateHud();
}
function hotspot(target,label,sub,cls){return `<button class="destination ${cls}" data-go="${target}"><span>${label}</span><small>${sub}</small></button>`;}
function hubChoices(business,sunday){
 if(state.day===1){
  const p=state.firstDay;
  return hotspot('farm','Little Garden',p.farm?'✓ First harvest complete':'Harvest your first crop','at-garden')+hotspot('market','Village Shop',p.shop?'✓ Shop visited':'Meet the shopkeeper','at-shop')+(p.meal?'<div class="destination at-kitchen completed-place"><span>Village Kitchen</span><small>✓ First meal complete</small></div>':hotspot('tutorial','Village Kitchen','Cook your first meal','at-kitchen'))+(state.tutorial==='done'?hotspot('skip','Your Cottage','All three complete · Rest until tomorrow','at-rest'):'');
 }
 if(business)return (!state.restaurantDone?hotspot('restaurant','Village Kitchen','Open for lunch','at-kitchen'):'')+hotspot('skip',state.restaurantDone?'Rest until tomorrow':'Take today off','Move to the next day','at-rest');
 return hotspot('farm','Little Garden','Tend your two plots','at-garden')+hotspot('market','Village Shop','Buy seeds · trade harvest','at-shop')+hotspot('skip','Your Cottage','Rest until tomorrow','at-rest')+(sunday?hotspot('social','Meet Mara','Coffee & conversation','at-coffee'):'');
}
function refreshFirstDay(){
 if(state.day!==1)return;
 if(state.harvested>0)state.firstDay.farm=true;
 state.tutorial=Object.values(state.firstDay).every(Boolean)?'done':'explore';
}
async function tutorialRoute(){
 if(state.tutorial==='arrival'){
  await cutscene('inheritance');await cutscene('arrival');
  state.introSeen=true;refreshFirstDay();save();
 }
 showHub();
}
async function route(target){
 if(transitioning)return;
 if(firstMaraPending()){await askActivity('social');return;}
 if(['social','tutorial'].includes(activity))kitchenFrame.contentWindow.weeklyPause?.();
 if(target==='continue')return tutorialRoute();
 if(target==='skip')return skipDay();

 if(!canEnter(state,target))return;
 if(activity==='farm'){try{farmFrame.contentWindow.__garden.leaveWeeklyFarm(false);return;}catch{}}
 await askActivity(target);
}
function enterActivity(which){
 state.location=which;
 hideActivities();calendarView.hidden=true;activityView.hidden=false;activity=which;document.body.dataset.activity=which;
 $('activityTitle').textContent=({farm:'Little Garden',market:'Village Shop',restaurant:'Village Kitchen',tutorial:'Your First Dinner',social:'Sunday with Mara'})[which];
 $('activityKicker').textContent=which==='farm'&&state.day===1?'TILL · SOW · HARVEST AT LEAST ONE CROP':which==='tutorial'?'CHOP · COOK · PLATE':'A LITTLE COUNTRY LIFE';
 if(which==='market'){if(state.day===1){state.firstDay.shop=true;refreshFirstDay();}marketScreen.hidden=false;renderMarket();playSound('entry');keeperLine('Welcome back! Seeds for the garden, or something for dinner?','wave');}
 else{const frame=which==='farm'?farmFrame:kitchenFrame;frame.classList.add('is-visible');if(!frame.dataset.loaded){frame.dataset.loaded='1';frame.src=which==='farm'?'./garden.html?weekly=1':'./restaurant/index.html?weekly=1';}else startFrame(frame);}
 updateHud();save();
}
function startFrame(frame){if(frame===farmFrame&&activity==='farm')frame.contentWindow.__garden?.resumeWeeklyFarm();else if(frame===kitchenFrame&&['restaurant','tutorial','social'].includes(activity))frame.contentWindow.weeklyStartRestaurant?.();}
farmFrame.onload=()=>startFrame(farmFrame);kitchenFrame.onload=()=>startFrame(kitchenFrame);
async function returnHome(){
 if(transitioning||activity==='restaurant'||firstMaraPending())return;
 if(activity==='farm'){farmFrame.contentWindow.__garden?.leaveWeeklyFarm(false);return;}
 if(activity==='market'){leaveMarket();return;}
 if(['social','tutorial'].includes(activity))kitchenFrame.contentWindow.weeklyPause?.();
 activity=null;hideActivities();showHub();
}
async function finishFarm(advance=false){
 refreshFirstDay();save();
 activity=null;hideActivities();if(advance)return advanceDay();showHub();
}
async function leaveMarket(){
 activity=null;hideActivities();
 refreshFirstDay();save();
 showHub();
}
async function finishRestaurant(advance=false){
 const was=activity;if(!['restaurant','tutorial','social'].includes(was))return;
 activity=null;hideActivities();
 if(was==='tutorial'){
  if(state.kitchen?.served>0){state.firstDay.meal=true;refreshFirstDay();save();}
  else {state.kitchen=null;save();}
  showHub();return;
 }
 if(was==='social'){showHub();return;}
 state.restaurantDone=true;save();if(advance)return advanceDay();showHub();
}
async function advanceDay(targetDay=state.day+1){
 if(transitioning)return;
 captureProgress();
 freezeGarden();
 await cutscene('night');
 while(state.day<targetDay)state=nextDay(state);
 state.elapsed=0;state.location=null;state.atStart=false;
 activity=null;save();updateHud();
 await cutscene('dawn');
 showHub();
 if(firstMaraPending())await askActivity('social');
}
async function skipDay(){
 if(transitioning||firstMaraPending())return;
 await advanceDay();
}
function setSeedCount(crop,delta){const key=crop==='tomato'?'tomatoSeed':'cornSeed';if(state.inventory[key]+delta<0)return false;state.inventory[key]+=delta;save();updateHud();return true;}
function addHarvest(crop,amount=1){if(!['tomato','corn'].includes(crop)||!Number.isFinite(amount)||amount<1)return;state.inventory[crop]+=amount;state.harvested+=amount;state.journal.harvest[crop]+=amount;refreshFirstDay();save();updateHud();}
function saveGarden(garden){state.garden=JSON.parse(JSON.stringify(garden));save();}
function syncRestaurant(data={}){
 if(!['restaurant','tutorial','social'].includes(activity))return;
 if(data.inventory)for(const key of ['tomato','corn','egg','beef'])if(Number.isFinite(data.inventory[key]))state.inventory[key]=Math.max(0,Math.floor(data.inventory[key]));
 if(Number.isFinite(data.money)){const money=Math.max(0,Math.floor(data.money));state.journal.kitchenIncome+=Math.max(0,money-state.money);state.money=money;}
 if(data.kitchen){state.kitchen=JSON.parse(JSON.stringify(data.kitchen));state.friendship=Object.fromEntries(['events','metMara','completed','theme','line','visitedDay','replies','dialogueHistory','maraTurns','noteHistory','openingIndex','doorIntroSeen','doorIntroIndex','knownFactIds','startedThemes'].filter(k=>data.kitchen[k]!==undefined).map(k=>[k,data.kitchen[k]]));}
 save();updateHud();
}
  const goods=[
    {id:'tomatoSeed',label:'Tomato seeds',icon:'🍅',price:2,kind:'seed'},
    {id:'cornSeed',label:'Corn seeds',icon:'🌽',price:2,kind:'seed'},
    {id:'tomato',label:'Tomatoes',icon:'🍅',price:4,kind:'pantry'},
    {id:'corn',label:'Corn',icon:'🌽',price:4,kind:'pantry'},
    {id:'egg',label:'Farm eggs',icon:'🥚',price:4,kind:'pantry'},
    {id:'beef',label:'Beef',icon:'🥩',price:8,kind:'pantry'},
  ];
  function toastMarket(text){$('marketToast').textContent=text;setTimeout(()=>{if($('marketToast').textContent===text)$('marketToast').textContent='';},2300);}
  function renderMarket(){
    const pantry=goods.filter(g=>g.kind==='pantry');
    $('marketCounter').innerHTML=`<p class="eyebrow">THE VILLAGE PANTRY</p><h2>Good things for the week.</h2><p>Bring your harvest to the counter, or stock up for the kitchen.</p><div class="market-balance"><span>Your purse</span><strong>✦ ${state.money} coins</strong></div><div class="market-section">Seeds for your plots</div><div class="market-items">${goods.filter(g=>g.kind==='seed').map(renderGood).join('')}</div><div class="market-section">Pantry goods</div><div class="market-items">${pantry.map(renderGood).join('')}</div><p class="market-section">Fresh from your garden</p><div class="market-items">${renderProduce('tomato','Tomatoes','🍅')}${renderProduce('corn','Corn','🌽')}</div><p class="market-note">Keep tomatoes and corn for your next meal. Buy seeds to keep your garden growing.</p><button class="market-leave" id="marketLeave" type="button">Leave the shop</button>`;
    $('marketCounter').querySelectorAll('[data-buy]').forEach(button=>button.addEventListener('click',()=>buy(button.dataset.buy)));
    $('marketCounter').querySelectorAll('[data-sell]').forEach(button=>button.addEventListener('click',()=>sell(button.dataset.sell)));
    $('marketLeave').addEventListener('click',()=>{leaveMarket();});
  }
  function renderGood(g){return `<div class="market-item"><span class="item-emoji" aria-hidden="true">${g.icon}</span><span><strong>${g.label}</strong><small>${g.price} coins · in bag ${state.inventory[g.id]||0}</small></span><button type="button" data-buy="${g.id}" ${state.money<g.price?'disabled':''}>Buy</button></div>`;}
  function renderProduce(id,label,icon){return `<div class="market-item"><span class="item-emoji" aria-hidden="true">${icon}</span><span><strong>${label}</strong><small>3 coins each · ${state.inventory[id]} in bag</small></span><button type="button" data-sell="${id}" ${state.inventory[id]<1?'disabled':''}>Sell 1</button></div>`;}
  function buy(id){const good=goods.find(item=>item.id===id);if(!good||state.money<good.price)return;state.money-=good.price;state.journal.spent+=good.price;state.inventory[id]=(state.inventory[id]||0)+1;save();updateHud();renderMarket();toastMarket(`${good.label} added to your pantry.`);playSound('trade');keeperLine('Here you go. Hope you make something lovely!','thanks');}
  function sell(id){if(!['tomato','corn'].includes(id)||state.inventory[id]<1)return;if(state.day===1 && !state.firstDay.meal && state.inventory[id]<=1){toastMarket('Keep one for your first dinner.');return;}state.inventory[id]--;state.money+=3;state.journal.shopIncome+=3;save();updateHud();renderMarket();toastMarket('Harvest sold · +3 coins.');playSound('trade');keeperLine('Fresh from your garden? These look wonderful.','thanks');}

const sounds={entry:new Audio('./assets/audio/shop-entry.wav'),trade:new Audio('./assets/audio/shop-trade.wav')};
function playSound(name){const a=sounds[name];a.volume=.35;a.currentTime=0;a.play().catch(()=>{});}
let keeperTimer;
function keeperLine(line,pose){document.querySelector('.market-keeper').dataset.pose=pose;$('keeperLine').textContent=line;clearTimeout(keeperTimer);keeperTimer=setTimeout(()=>document.querySelector('.market-keeper').dataset.pose='wave',2200);}
let endPreviousFocus=null,farmWasFrozen=false;
$('endGame').onclick=confirmEndGame;
$('endPanel').onkeydown=event=>{
 if(event.key==='Escape'&&$('endPanel').dataset.view==='confirm'){event.preventDefault();cancelEndGame();return;}
 if(event.key!=='Tab')return;
 const buttons=[...$('endPanel').querySelectorAll('button')];
 const first=buttons[0],last=buttons.at(-1);
 if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
 else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
};
$('skipDay').onclick=skipDay;$('returnHub').onclick=returnHome;
window.WeeklyGame={get elapsed(){return state.elapsed||0;},get clock(){return clockLabel();},getState:()=>JSON.parse(JSON.stringify(state)),setSeedCount,addHarvest,saveGarden,syncRestaurant,finishFarm,finishRestaurant,route,returnHome,get activity(){return activity;},get transitioning(){return transitioning||!$('gameDialog').hidden;}};
window.addEventListener('pagehide',()=>{if(activity==='farm'){const g=farmFrame.contentWindow.__garden;if(g)saveGarden({plots:g.state.plots,counts:g.state.counts});}else if(['social','restaurant','tutorial'].includes(activity))kitchenFrame.contentWindow.weeklyPause?.();save();});
showStartPage();

function pauseForEnding(){
 endPreviousFocus=document.activeElement;
 if(activity==='farm'){
  const g=farmFrame.contentWindow.__garden;
  if(g?.state){farmWasFrozen=g.state.frozen;g.state.frozen=true;saveGarden({plots:g.state.plots,counts:g.state.counts});}
 } else if(['restaurant','tutorial','social'].includes(activity))kitchenFrame.contentWindow.weeklyPause?.();
 transitioning=true;updateHud();
}
function confirmEndGame(){
 if(transitioning)return;
 pauseForEnding();
 const panel=$('endPanel');panel.dataset.view='confirm';panel.hidden=false;
 panel.innerHTML=`<div class="end-confirm"><p class="eyebrow">ONE LAST PAGE</p><h1>Close your diary for today?</h1><p>Save your progress and look back on your harvests, meals and friendships. This game will be kept in your saved diaries.</p><div class="diary-actions"><button id="confirmEnd">End & open diary</button><button id="cancelEnd">Keep playing</button></div></div>`;
 $('cancelEnd').onclick=cancelEndGame;
 $('confirmEnd').onclick=()=>{state.ended=true;save();if(activity==='farm')farmFrame.contentWindow.__garden?.closeGestureDock?.();openDiary();};
 $('cancelEnd').focus();
}
function cancelEndGame(){
 $('endPanel').hidden=true;transitioning=false;
 if(activity==='farm'&&farmFrame.contentWindow.__garden?.state)farmFrame.contentWindow.__garden.state.frozen=farmWasFrozen;
 updateHud();endPreviousFocus?.focus?.();
}
function diaryData(){
 const friendship=state.friendship||{},events=friendship.events||state.kitchen?.events||[];
 const meals=events.filter(e=>e.success===true||e.outcome==='served');
 const recipes={corn:'Tomato & corn skillet',egg:'Tomato & eggs',beef:'Tomato & beef'};
 const counts=Object.entries(recipes).map(([id,name])=>({name,count:meals.filter(e=>e.recipe===id).length}));
 return {friendship,meals,counts,completed:[...new Set(friendship.completed||[])].filter(i=>[0,1,2,3].includes(i)).length};
}
function openDiary(){
 transitioning=true;updateHud();
 const {friendship,meals,counts,completed}=diaryData(),j=state.journal;
 const panel=$('endPanel');panel.dataset.view='diary';panel.hidden=false;
 const topics=['The first coffee','After closing','The old bridge','The blue bicycle'];
 const mealDays=[...new Set(meals.map(e=>e.day))].sort((a,b)=>a-b);
 panel.innerHTML=`<div class="diary-shell"><header class="diary-heading"><div><p class="eyebrow">LITTLE GARDEN · WEEK ${Math.ceil(state.day/7)} · DAY ${state.day}</p><h1>My village diary</h1></div><span class="diary-bookmark">A little life, well lived</span></header><div class="diary-book"><article class="diary-page"><p class="diary-date">${DAYS[weekday(state.day)-1]} · Day ${state.day}</p><h2>What I grew & made</h2><p class="diary-prose">I came here with a few seeds. These are the little things I made along the way.</p><section><h3>From my garden</h3><div class="diary-harvest"><div>🍅 <b>${j.harvest.tomato}</b><span>Tomatoes harvested</span></div><div>🌽 <b>${j.harvest.corn}</b><span>Corn harvested</span></div></div><p>${state.harvested} crops harvested in total.</p></section><section><h3>From my kitchen</h3><p><strong>${meals.length}</strong> meals served with care.</p><ul class="diary-totals">${counts.map(r=>`<li><span>${r.name}</span><b>${r.count}</b></li>`).join('')}</ul><div class="diary-meal-log">${mealDays.length?mealDays.map(day=>`<p><b>Day ${day}</b> · ${meals.filter(e=>e.day===day).length} ${day===1?'homemade dinner':'meals served'}</p>`).join(''):'<p>The first meal is still ahead of me.</p>'}</div></section></article><article class="diary-page"><p class="diary-date">The things I will remember</p><h2>A living & a friendship</h2><section><h3>My little earnings</h3><ul class="diary-totals"><li><span>Harvest sales</span><b>+${j.shopIncome}</b></li><li><span>Kitchen earnings</span><b>+${j.kitchenIncome}</b></li><li class="diary-total"><span>Total earned</span><b>${j.shopIncome+j.kitchenIncome} coins</b></li><li><span>Supplies bought</span><b>−${j.spent}</b></li><li><span>Coins in my purse</span><b>${state.money}</b></li></ul><p class="diary-fine">Starting money is not counted as earnings.${j.legacy?` Income and purchases are recorded from Day ${j.sinceDay}; earlier transactions were not saved.`:''}</p></section><section><h3>Getting to know Mara</h3><div class="diary-hearts" aria-label="${completed} of 4 conversations completed">${topics.map((_,i)=>`<span class="${i<completed?'filled':''}">♥</span>`).join('')}</div><p>${completed} / 4 conversations completed · ${friendship.metMara?'A familiar face in the village':'We have yet to meet'}</p><ul class="diary-topics">${topics.map((name,i)=>`<li>${(friendship.completed||[]).includes(i)?'✓':'○'} ${name}</li>`).join('')}</ul><p class="diary-fine">${(friendship.maraTurns||[]).length} personal replies shared. Every conversation brings us a little closer.</p></section></article></div><footer class="diary-footer"><span>Your progress is saved. You can safely close this tab.</span><button id="saveDiary">Save & return to start</button></footer></div>`;
 $('saveDiary').onclick=saveDiaryAndReturn;
 $('saveDiary').focus();
}

function savedDiaries(){
 const raw=localStorage.getItem('little-garden-diaries-v1');
 if(!raw)return [];
 const list=JSON.parse(raw);
 if(!Array.isArray(list))throw Error('Invalid diary archive');
 return list.filter(entry=>entry?.snapshot?.version===2&&typeof entry.id==='string');
}
function saveDiaryAndReturn(){
 try{
  const id=state.archiveId||`diary-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
  const snapshot=JSON.parse(JSON.stringify({...state,archiveId:id,ended:true,atStart:true}));
  const diaries=savedDiaries(),entry={id,snapshot};
  const found=diaries.findIndex(d=>d.id===id);
  if(found<0)diaries.push(entry);else diaries[found]=entry;
  localStorage.setItem('little-garden-diaries-v1',JSON.stringify(diaries));
  state.archiveId=id;
  localStorage.setItem(STORAGE_KEY,JSON.stringify(snapshot));
  state=snapshot;
 }catch{
  $('endPanel').querySelector('.diary-footer span').textContent='Could not save your diary. Free browser storage and try again; this game is still open.';
  return;
 }
 activity=null;hideActivities();showStartPage();
}
function showStartPage(){
 activeFileSlot=null;
 activity=null;hideActivities();calendarView.hidden=true;$('cinematic').hidden=true;transitioning=true;updateHud();
 let diaries=[];try{diaries=savedDiaries();}catch{}
 const canContinue=!state.atStart&&(state.ended||state.day>1||state.tutorial!=='arrival');
 const panel=$('endPanel');panel.dataset.view='start';panel.hidden=false;
 panel.innerHTML=`<div class="start-card"><p class="eyebrow">A NEW BEGINNING</p><h1>Little Garden</h1><p>A few seeds. A warm kitchen. A village to call home.</p><div class="diary-actions">${canContinue?'<button id="continueGame">Continue your game</button>':''}<button id="startNewGame">Start a new game</button><button id="startSlots">Save slots</button></div><section class="saved-diaries"><h2>Saved diaries</h2>${diaries.length?diaries.slice(-5).reverse().map((entry,i)=>`<button class="saved-diary" data-diary="${esc(entry.id)}"><span>My village diary · Day ${entry.snapshot.day}</span><small>${entry.snapshot.harvested||0} crops · ${entry.snapshot.money} coins in purse</small></button>`).join(''):'<p>Your finished games will appear here.</p>'}</section><p class="start-save-note">Use Save slots to keep your progress.</p></div>`;
 $('startNewGame').onclick=startNewGame;
 $('startSlots').onclick=()=>openSlots();
 if(canContinue)$('continueGame').onclick=()=>openSlots('load');
 panel.querySelectorAll('[data-diary]').forEach(button=>button.onclick=()=>{
  const entry=diaries.find(d=>d.id===button.dataset.diary);if(!entry)return;
  state=hydrate(entry.snapshot);state.atStart=false;state.ended=true;openDiary();
 });
 $('startNewGame').focus();
}
function startNewGame(){return openSlots('new');}
function beginSavedGame(slot,snapshot){
 activity=null;
 for(const frame of [farmFrame,kitchenFrame]){frame.dataset.loaded='';frame.src='about:blank';}
 activeFileSlot=slot;state=snapshot;transitioning=false;sceneCancel=null;closeDialog();
 $('endPanel').hidden=true;save();showHub();tutorialRoute();
}

function firstMaraPending(){
 return state.day===7&&!state.friendship?.doorIntroSeen&&!state.friendship?.metMara;
}
function clockLabel(){
 const minutes=DAY_START_MINUTES+Math.floor((state.elapsed||0)/CLOCK_STEP_SECONDS)*CLOCK_STEP_MINUTES;
 return `${String(Math.floor(minutes/60)).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`;
}
function updateSchedule(){
 const plan=day=>weekday(day)===7?'Mara · Garden · Shop':isBusiness(day)?'Kitchen':'Garden · Shop';
 if(scheduleDay!==state.day){
 scheduleDay=state.day;
 const dayName=DAYS[weekday(state.day)-1];
 if(window.GameUI)window.GameUI.setText($('multiRest'),dayName);else $('multiRest').textContent=dayName;
 $('multiRest').setAttribute('aria-label',window.GameUI?.translate(dayName)||dayName);
 $('todayPlan').innerHTML=`<small>Today</small><strong>${DAYS[weekday(state.day)-1]}</strong><span>${plan(state.day)}</span>`;
 $('tomorrowPlan').innerHTML=`<small>Tomorrow</small><strong>${DAYS[weekday(state.day+1)-1]}</strong><span>${plan(state.day+1)}</span>`;
 }
 if($('gameClock').textContent!==clockLabel())$('gameClock').textContent=clockLabel();
}
function captureProgress(){
 if(activity==='farm'){
  const garden=farmFrame.contentWindow.__garden;
  if(garden)state.garden=JSON.parse(JSON.stringify({plots:garden.state.plots,counts:garden.state.counts}));
 }else if(['restaurant','tutorial','social'].includes(activity))kitchenFrame.contentWindow.weeklyPause?.();
 state.location=activity;
}
let pendingFileSave=null,lastFileSnapshot='',savingFiles=false;
function queueFileSave(){
 if(!activeFileSlot)return;
 const body=JSON.stringify({...state,location:activity});
 const fingerprint=activeFileSlot+':'+body;
 if(fingerprint===lastFileSnapshot)return;
 lastFileSnapshot=fingerprint;
 pendingFileSave={slot:activeFileSlot,body};
 if(savingFiles)return;
 savingFiles=true;
 fileSaveChain=(async()=>{
  try{
   while(pendingFileSave){
    const {slot,body}=pendingFileSave;pendingFileSave=null;
    const response=await fetch('/api/saves/'+slot,{method:'POST',headers:{'Content-Type':'application/json'},body});
    if(!response.ok)throw Error();
    $('saveStatus').textContent='Progress saved to Slot '+slot+'.';
   }
  }catch{lastFileSnapshot='';$('saveStatus').textContent='Could not save to file. Open Save slots to retry.';}
  finally{savingFiles=false;}
 })();
}
async function saveApi(path,options){
 const response=await fetch('/api/saves'+path,options);
 if(!response.ok)throw Error('Could not access saved games. Start the game with its launcher and try again.');
 return response.json();
}
function openDialog(html){
 if($('gameDialog').hidden&&activity==='farm'){
  const garden=farmFrame.contentWindow.__garden;
  if(garden){dialogGardenFrozen=garden.state.frozen;garden.state.frozen=true;}
 }
 kitchenFrame.contentWindow.weeklyStopAudio?.();
 $('gameDialog').innerHTML='<div class="dialog-card">'+html+'</div>';
 $('gameDialog').hidden=false;
 $('gameDialog').querySelector('button')?.focus();
}
function closeDialog(){
 $('gameDialog').hidden=true;
 if(dialogGardenFrozen!==null&&activity==='farm'){
  const garden=farmFrame.contentWindow.__garden;
  if(garden)garden.state.frozen=dialogGardenFrozen;
 }
 dialogGardenFrozen=null;
}
async function openSlots(mode='both'){
 captureProgress();
 openDialog('<h2>Saved games</h2><p>Loading slots…</p>');
 try{
  await fileSaveChain;
  const slots=await saveApi('');
  openDialog('<h2>Saved games</h2>'+(mode==='new'?'<p>Choose a slot for your new game.</p>':'')+slots.map(slot=>`<div class="slot-row"><div><strong>Slot ${slot.slot}</strong><p>${slot.error?'Unreadable save':slot.day?'Day '+slot.day+' · '+slot.clock:'Empty slot'}</p></div><button ${mode==='load'?'hidden':''} data-store="${slot.slot}">${slot.exists?'Overwrite':mode==='new'?'Start':'Save'}</button><button ${['save','new'].includes(mode)?'hidden':''} data-load="${slot.slot}" ${!slot.day?'disabled':''}>Load</button></div>`).join('')+'<p id="slotMessage" role="status"></p><button id="closeSlots">Close</button>');
  let slotBusy=false;
  $('closeSlots').onclick=()=>{if(!slotBusy)closeDialog();};
  $('gameDialog').querySelectorAll('[data-store]').forEach(button=>button.onclick=async()=>{
   if(slotBusy)return;
   captureProgress();
   slotBusy=true;button.disabled=true;$('closeSlots').disabled=true;
   try{
    await fileSaveChain;
    const snapshot=mode==='new'?freshState():state;
    await saveApi('/'+button.dataset.store,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(snapshot)});
    activeFileSlot=Number(button.dataset.store);
    if(mode==='new'){beginSavedGame(activeFileSlot,snapshot);return;}
    $('slotMessage').textContent='Saved to Slot '+activeFileSlot+'.';
    await openSlots(mode);
   }catch(error){$('slotMessage').textContent=error.message;button.disabled=false;slotBusy=false;$('closeSlots').disabled=false;}
  });
  $('gameDialog').querySelectorAll('[data-load]').forEach(button=>button.onclick=async()=>{
   if(slotBusy)return;slotBusy=true;button.disabled=true;$('closeSlots').disabled=true;
   try{
    await fileSaveChain;
    const snapshot=await saveApi('/'+button.dataset.load);
    activity=null;
    for(const frame of [farmFrame,kitchenFrame]){frame.dataset.loaded='';frame.src='about:blank';}
    activeFileSlot=Number(button.dataset.load);state=hydrate(snapshot);
    state.atStart=false;transitioning=false;closeDialog();$('endPanel').hidden=true;
    if(state.ended)openDiary();else if(!state.introSeen&&state.tutorial==='arrival'){showHub();tutorialRoute();}else resumeLocation();
   }catch(error){$('slotMessage').textContent=error.message;button.disabled=false;slotBusy=false;$('closeSlots').disabled=false;}
  });
 }catch(error){openDialog('<h2>Saved games</h2><p>'+esc(error.message)+'</p><button id="closeSlots">Close</button>');$('closeSlots').onclick=closeDialog;}
}
function resumeLocation(){
 const target=state.location;
 if(firstMaraPending()){showHub();askActivity('social');}
 else if(target&&canEnter(state,target))enterActivity(target);
 else showHub();
}
function restCalendar(){
 if(transitioning||firstMaraPending())return;
 let selected=null;
 const dates=Array.from({length:7},(_,index)=>state.day+index+1);
 openDialog('<h2>Rest until which day?</h2><div class="rest-calendar">'+dates.map(day=>`<button data-day="${day}" aria-pressed="false" ${state.day<7&&day>7?'disabled title="Meet Mara first"':''}><span>${DAYS[weekday(day)-1].slice(0,3)}</span><strong>${day}</strong></button>`).join('')+'</div><div class="dialog-actions"><button id="restConfirm" disabled>Confirm</button><button id="restCancel">Cancel</button></div>');
 $('gameDialog').querySelectorAll('[data-day]').forEach(button=>button.onclick=()=>{
  selected=Number(button.dataset.day);
  $('gameDialog').querySelectorAll('[data-day]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
  $('restConfirm').disabled=false;
 });
 $('restCancel').onclick=closeDialog;
 $('restConfirm').onclick=()=>{closeDialog();advanceDay(selected);};
}
function dayFinished(){
 if(transitioning||!$('gameDialog').hidden||!$('endPanel').hidden)return;
 captureProgress();
 freezeGarden();
 openDialog('<h2>The Day Is Done</h2><p>That’s enough work for today. Time to get some rest.</p><button id="daySure">Sure</button>');
 $('daySure').onclick=()=>{closeDialog();advanceDay();};
}
$('saveSlots').onclick=pauseMenu;
$('multiRest').onclick=restCalendar;
let lastClockTick=performance.now(),lastClockSave=0;
// Background tabs may suspend animation frames: discard the hidden interval on return.
document.addEventListener('visibilitychange',()=>{lastClockTick=performance.now();});
function tickDay(now){
 const delta=Math.max(0,(now-lastClockTick)/1000);lastClockTick=now;
 const childPaused=['restaurant','tutorial','social'].includes(activity)&&kitchenFrame.contentWindow.weeklyClockPaused?.();
 if(!document.hidden&&!transitioning&&$('endPanel').hidden&&$('gameDialog').hidden&&!childPaused){
  state.elapsed=Math.min(DAY_DURATION_SECONDS,(state.elapsed||0)+delta);
  updateSchedule();
  if(state.elapsed>=DAY_DURATION_SECONDS)dayFinished();
  if(now-lastClockSave>5000){captureProgress();save();lastClockSave=now;}
 }
 requestAnimationFrame(tickDay);
}
requestAnimationFrame(tickDay);

function freezeGarden(){
 if(activity!=='farm')return;
 const garden=farmFrame.contentWindow.__garden;
 if(garden){garden.state.frozen=true;garden.driver.stop();garden.closeGestureDock();}
}

function pauseMenu(){
 captureProgress();
 openDialog('<h2>Paused</h2><div class="pause-actions">'+[
  ['resume','▶','Return to game'],['save','▣','Save'],['load','▤','Load'],
  ['language','文','Language'],['restart','↻','Restart'],['end','⏻','End game']
 ].map(([id,icon,label])=>`<button data-pause="${id}" title="${label}"><span class="pause-icon" aria-hidden="true">${icon}</span><span>${label}</span></button>`).join('')+'</div>');

 $('gameDialog').querySelectorAll('[data-pause]').forEach(button=>button.onclick=()=>{
  const action=button.dataset.pause;
  if(action==='resume')closeDialog();
  if(action==='save')openSlots('save');
  if(action==='load')openSlots('load');
  if(action==='end'){closeDialog();confirmEndGame();}
  if(action==='restart'){captureProgress();save();closeDialog();freezeGarden();showStartPage();}
  if(action==='language'){
   openDialog('<h2>Language</h2><div class="dialog-actions"><button id="languageEnglish" lang="en" data-no-translate>English</button><button id="languageChinese" lang="zh-CN" data-no-translate>中文</button></div>');
   $('languageEnglish').onclick=()=>{window.GameUI.setLanguage('en');pauseMenu();};
   $('languageChinese').onclick=()=>{window.GameUI.setLanguage('zh');pauseMenu();};
  }
 });
}

