import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import * as campaign from '../js/campaign.mjs';

// Exercise the real coordinator with deterministic scene controls and iframe ports.
const elements=new Map();
class Element {
  hidden=false; dataset={}; style={}; disabled=false; textContent=''; innerHTML='';
  classList={add(){},remove(){},toggle(){}};
  contentWindow={resumeWeeklyFarm(){},pauseGardenAudio(){},weeklyPause(){}};
  focus(){} setAttribute(){} replaceChildren(){} querySelectorAll(selector){
    const kind=selector==='[data-store]'?'store':selector==='[data-load]'?'load':null;
    if(selector==='[data-pause]'){const el=element('pauseRestart');el.dataset.pause='restart';return [el];}
    if(!kind)return [];
    return [1,2,3].map(slot=>{const el=element(kind+slot);el.dataset[kind]=String(slot);return el;});
  }
  querySelector(id){return element(id);} addEventListener(){}
}
function element(id){if(!elements.has(id))elements.set(id,new Element());return elements.get(id);}
const storage=new Map();
const documentEvents={};
const document={getElementById:element,querySelector:element,body:new Element(),activeElement:new Element(),addEventListener(name,handler){documentEvents[name]=handler;},removeEventListener(){}};
const slots=new Map();let apiFailure=false;
const fetch=async(path,options={})=>{
 if(apiFailure)return {ok:false};
 const slot=Number(path.split('/').pop());
 if(options.method==='POST'){slots.set(slot,JSON.parse(options.body));return {ok:true,json:async()=>({saved:true})};}
 return {ok:true,json:async()=>slot?slots.get(slot):[1,2,3].map(slot=>({slot,exists:slots.has(slot),day:slots.get(slot)?.day,clock:'10:00'}))};
};
const context=vm.createContext({fetch,...campaign,performance:{now:()=>0},requestAnimationFrame(){},createGameAudio:()=>({unlock(){},toggle(){}}),document,console,Audio:class{play(){return Promise.resolve();}},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},setTimeout(){return 1;},clearTimeout(){},window:{addEventListener(){},confirm(){return true;}}});
const run=code=>vm.runInContext(code,context);
run(readFileSync(new URL('../js/weekly.js',import.meta.url),'utf8').replace(/^import .*;\n/gm,''));
async function settle(){for(let i=0;i<12;i++){if(!element('cinematic').hidden){if(element('cinematic').innerHTML.includes('id="visitYes"'))element('visitYes').onclick();else element('sceneNext').onclick();}await Promise.resolve();}}
assert.equal(run('activity'),null,'Opening cannot auto-enter farming');
assert.equal(run('state.tutorial'),'arrival');
assert.equal(element('endPanel').dataset.view,'start');
assert.equal(element('cinematic').hidden,true);
await element('startNewGame').onclick();
assert.equal(element('endPanel').hidden,false,'New game waits for a slot');
assert.equal(run('activeFileSlot'),null);
await element('store1').onclick();
assert.equal(run('activeFileSlot'),1);
assert.equal(slots.get(1).day,1);
await Promise.resolve();assert.equal(run('state.tutorial'),'arrival','Chapter waits without a click');
await settle();
assert.equal(run('state.tutorial'),'explore');
assert.equal(run('activity'),null,'Opening leads to the map');
for(const target of ['farm','market','tutorial'])assert.ok(element('calendarView').innerHTML.includes(`data-go="${target}"`));
// Every first-day order works, and completing the meal never advances automatically.
for(const order of [['farm','market','tutorial'],['farm','tutorial','market'],['market','farm','tutorial'],['market','tutorial','farm'],['tutorial','farm','market'],['tutorial','market','farm']]){
 run('state=freshState();state.tutorial="explore";transitioning=false;showHub()');
 for(const target of order){
  run(`route('${target}')`);await settle();assert.equal(run('activity'),target);
  if(target==='farm'){run("addHarvest('tomato',1);finishFarm()");}
  else if(target==='market'){run('leaveMarket()');}
  else {run('syncRestaurant({kitchen:{day:1,served:1}});finishRestaurant()');}
  await settle();assert.equal(run('state.day'),1);assert.equal(run('activity'),null);
 }
 assert.equal(run('state.tutorial'),'done');
 run('skipDay()');
 assert.equal(element('cinematic').dataset.scene,'night');
 assert.equal(run('state.day'),1,'Day changes only after the night page');
 element('sceneNext').onclick();await Promise.resolve();
 assert.equal(run('state.day'),2);assert.equal(element('cinematic').dataset.scene,'dawn');
 await settle();
}
// Leaving an unfinished activity is allowed and preserves the checklist.
run('state=freshState();state.tutorial="explore";transitioning=false;enterActivity("farm");finishFarm()');await settle();
assert.equal(run('state.firstDay.farm'),false);assert.equal(run('activity'),null);
run('enterActivity("tutorial");syncRestaurant({kitchen:{day:1,served:0}});finishRestaurant()');await settle();
assert.equal(run('state.firstDay.meal'),false);assert.equal(run('state.day'),1);
run('skipDay()');await settle();assert.equal(run('state.day'),2,'Resting is allowed on an unfinished first day');
run('state=freshState();transitioning=false;showHub()');
run('state.tutorial="done";state.firstDay={farm:true,shop:true,meal:true};advanceDay()');await settle();
run("route('farm')");await settle();assert.equal(run('activity'),null,'Business days gate farming');
run("route('restaurant')");await settle();assert.equal(run('activity'),'restaurant');
run('syncRestaurant({money:1020,inventory:{tomato:2},kitchen:{day:2,served:2}});finishRestaurant()');await settle();
assert.equal(run('state.restaurantDone'),true);
run("route('restaurant')");await settle();assert.equal(run('activity'),null,'Cannot reopen completed service');
run('skipDay()');await settle();assert.equal(run('state.day'),3);
run('state.day=6;state.restaurantDone=true;skipDay()');await settle();
assert.equal(run('state.day'),7);assert.equal(run('activity'),'social');
run('syncRestaurant({kitchen:{day:7,phase:"chat",metMara:true,completed:[0]}})');
run("route('market')");await settle();assert.equal(run('activity'),'market');
run("buy('egg')");const eggs=run('state.inventory.egg');
run('syncRestaurant({inventory:{egg:0}})');
assert.equal(run('state.inventory.egg'),eggs,'Inactive kitchen cannot overwrite market purchases');
run('skipDay()');await settle();assert.equal(run('state.day'),8);
assert.equal(run('state.friendship.completed[0]'),0,'Friendship carries across weeks');
const saved=campaign.hydrate(JSON.parse(storage.get('little-garden-story-v2')));
assert.equal(saved.day,8);assert.equal(saved.inventory.egg,eggs);
assert.equal(campaign.hydrate({version:2,money:-10,day:-1}).day,1);
assert.equal(campaign.hydrate({version:2,money:-10}).money,0);
for(let day=1;day<=21;day++)assert.equal(campaign.isBusiness(day),[2,4,6].includes(campaign.weekday(day)));
for(const crop of ['tomato','corn'])for(const stage of ['seedling','immature','mature'])assert.ok(existsSync(new URL(`../assets/source/${crop}-${stage}.png`,import.meta.url)));
console.log('PASS: first-day gates, harvest, purchase/sale, dinner retry/completion, business schedule, Sunday travel, shared inventory, friendship, save hydration, crop assets.');
console.log('Coordinator/DOM-port tests only; browser rendering and real camera gestures require an interactive browser.');

run("enterActivity('restaurant')");
assert.equal(element('returnHub').hidden,true,'Kitchen must not show a redundant return button');
run("enterActivity('tutorial')");
assert.equal(element('returnHub').hidden,false,'First dinner allows a return to the map');
run("enterActivity('farm')");
assert.equal(element('returnHub').hidden,false,'Returning from the garden remains available');
run('state.day=7;updateHud()');
assert.match(element('hudWeek').innerHTML,/aria-current="date"[^>]*aria-label="Sunday, day 7: Coffee, today"/);
run('state.day=8;updateHud()');
assert.match(element('hudWeek').innerHTML,/aria-current="date"[^>]*aria-label="Monday, day 8: Garden, today"/);
assert.equal((element('hudWeek').innerHTML.match(/aria-current=/g)||[]).length,1);
assert.match(element('hudWeek').innerHTML,/<b>14<\/b>/);
// Diary uses accumulated earnings, not the starting purse or current inventory.
run('state=freshState();state.day=3;state.tutorial="done";activity="market"');
run("addHarvest('tomato',2);sell('tomato');buy('cornSeed')");
assert.equal(run('state.journal.harvest.tomato'),2);
assert.equal(run('state.journal.shopIncome'),3);
assert.equal(run('state.journal.spent'),2);
run('activity="restaurant";syncRestaurant({money:1009,kitchen:{day:3,events:[{day:3,recipe:"corn",success:true}],completed:[0,1],metMara:true}})');
run('syncRestaurant({money:1009,kitchen:{day:3,events:[{day:3,recipe:"corn",success:true}],completed:[0,1],metMara:true}})');
assert.equal(run('state.journal.kitchenIncome'),8,'Repeated saves must not duplicate income');
assert.equal(run('diaryData().meals.length'),1);
assert.equal(run('diaryData().completed'),2);
run('confirmEndGame()');assert.equal(run('transitioning'),true);
run('cancelEndGame()');assert.equal(run('state.ended'),false);
run('confirmEndGame()');element('confirmEnd').onclick();
assert.equal(run('state.ended'),true);
assert.match(element('endPanel').innerHTML,/My village diary/);
assert.match(element('endPanel').innerHTML,/11 coins/);
assert.equal(campaign.hydrate(JSON.parse(storage.get('little-garden-story-v2'))).ended,true);
element('saveDiary').onclick();
assert.equal(run('state.atStart'),true);
assert.equal(run('activity'),null);
assert.match(element('endPanel').innerHTML,/Start a new game/);
assert.equal(run('savedDiaries().length'),1);
assert.equal(run('savedDiaries()[0].snapshot.money'),1009);
run('openDiary();saveDiaryAndReturn()');
assert.equal(run('savedDiaries().length'),1,'Opening a saved diary does not duplicate it');
assert.equal(campaign.hydrate(JSON.parse(storage.get('little-garden-story-v2'))).atStart,true);
await run('startNewGame()');await element('store2').onclick();
assert.equal(run('state.day'),1);assert.equal(run('state.money'),1000);
assert.equal(run('state.harvested'),0);
assert.equal(run('savedDiaries()[0].snapshot.money'),1009,'New games retain completed game archives');
const legacy=campaign.hydrate({version:2,day:9,money:1300,garden:{counts:{tomato:5,corn:7}}});
assert.equal(legacy.journal.harvest.tomato,5);
assert.equal(legacy.journal.legacy,true);
assert.equal(legacy.journal.kitchenIncome,0,'Do not invent old earnings from current balance');
assert.equal(legacy.journal.sinceDay,9);
console.log('PASS: journal totals, earnings deduplication, saved ending/resume and honest legacy migration.');

run('sceneCancel?.();state=freshState();state.day=5;state.tutorial="done";state.money=1123;showStartPage()');
assert.match(element('endPanel').innerHTML,/Continue your game/);
slots.set(3,{...campaign.freshState(),day:5,tutorial:'done',money:1123});
await element('continueGame').onclick();
assert.equal(element('endPanel').hidden,false,'Continue waits for a file slot');
await element('load3').onclick();
assert.equal(run('state.day'),5);assert.equal(run('state.money'),1123);
assert.equal(element('endPanel').hidden,true);
assert.equal(run('transitioning'),false);
console.log('PASS: title menu continues the current game without resetting progress.');

const migrated=campaign.hydrate({version:2,day:1,tutorial:'meal',harvested:1});
assert.equal(migrated.firstDay.farm,true);assert.equal(migrated.firstDay.shop,true);assert.equal(migrated.firstDay.meal,false);
assert.equal(migrated.tutorial,'explore');
console.log('PASS: all six first-day activity orders, unfinished exits, night/dawn boundaries and old tutorial migration.');

// Shared day timer applies to every scene and waits for confirmation.
for(const place of [null,'farm','market','restaurant','social']){
 run('state=freshState();state.day=8;state.tutorial="done";state.elapsed=179;transitioning=false;');
 run('activity='+JSON.stringify(place));
 element('endPanel').hidden=true;element('gameDialog').hidden=true;
 run('lastClockTick=0;lastClockSave=100000;tickDay(2000)');
 assert.equal(run('state.elapsed'),180);
 assert.equal(element('gameDialog').hidden,false);
 assert.match(element('gameDialog').innerHTML,/The Day Is Done/);
 assert.match(element('gameDialog').innerHTML,/>Sure</);
 assert.equal(run('state.day'),8,'Time stops pending the confirmation');
 element('daySure').onclick();
 assert.equal(element('cinematic').dataset.scene,'night');
 await settle();
 assert.equal(run('state.day'),9);
 assert.equal(run('state.elapsed'),0);
}
run('state=freshState();state.day=6;state.tutorial="done";transitioning=false;restCalendar()');
assert.match(element('gameDialog').innerHTML,/data-day="7"/);
assert.match(element('gameDialog').innerHTML,/data-day="8"[^>]*disabled/);
assert.equal((element('gameDialog').innerHTML.match(/data-day=/g)||[]).length,7);
assert.equal(campaign.nextDay({...campaign.freshState(),kitchen:{round:{cut:['tomato']}}}).kitchen.round.cut[0],'tomato');
console.log('PASS: shared 19:00 deadline in five scenes, confirmation before night, daily reset, Sunday rest boundary and prepared food carryover.');

run('showStartPage()');
apiFailure=true;await run('startNewGame()');
assert.equal(element('endPanel').hidden,false,'Failed connection cannot enter a new game');
apiFailure=false;
console.log('PASS: new game requires a saved slot, Continue loads from a slot, failed connections stay at the title.');

await run('startNewGame()');
const beforeFailedWrite=run('state');
apiFailure=true;await element('store1').onclick();
assert.equal(run('state'),beforeFailedWrite,'Failed initial write preserves current state');
assert.equal(element('endPanel').hidden,false);
apiFailure=false;
run('window.confirm=()=>{throw Error("Unexpected overwrite dialog")}');await run('startNewGame()');await element('store1').onclick();
assert.equal(element('endPanel').hidden,true,'Overwrite starts directly without a confirmation dialog');
assert.equal(slots.get(1).day,1);
run('sceneCancel?.()');
run('window.confirm=()=>true;state.day=11;pauseMenu()');
element('pauseRestart').onclick();
assert.equal(element('endPanel').hidden,false,'Restart returns directly to the start menu');
assert.equal(run('state.day'),11,'Restart does not immediately reset the old game');
assert.equal(run('activeFileSlot'),null);
console.log('PASS: failed writes are blocked; overwrite proceeds without confirmation; restart returns to the menu.');

element('skipDay').textContent='stable moon control';
element('returnHub').textContent='stable map control';
for(let i=0;i<100;i++)run('updateHud()');
assert.equal(element('skipDay').textContent,'stable moon control');
assert.equal(element('returnHub').textContent,'stable map control');
console.log('PASS: repeated HUD updates preserve rest and map control nodes.');


// Real elapsed seconds, including uneven frames, advance exactly one half-hour per ten seconds.
run('sceneCancel?.();state=freshState();state.day=8;state.tutorial="done";transitioning=false;activity=null;lastClockTick=0;lastClockSave=100000');
element('endPanel').hidden=true;element('gameDialog').hidden=true;
for(const [now,label] of [[9999,'10:00'],[10000,'10:30'],[19999,'10:30'],[20000,'11:00'],[170000,'18:30']]){
 run(`tickDay(${now})`);assert.equal(run('clockLabel()'),label);
}
for(const pause of ['menu','story','title','hidden','kitchen']){
 run('state.elapsed=0;lastClockTick=0;transitioning=false;activity=null');
 element('gameDialog').hidden=pause!=='menu';element('endPanel').hidden=pause!=='title';
 document.hidden=pause==='hidden';
 run('transitioning='+String(pause==='story'));
 if(pause==='kitchen'){run('activity="restaurant"');element('kitchenFrame').contentWindow.weeklyClockPaused=()=>true;}
 run('tickDay(10000)');assert.equal(run('state.elapsed'),0,pause+' pauses the clock');
 element('kitchenFrame').contentWindow.weeklyClockPaused=()=>false;
}
document.hidden=false;element('gameDialog').hidden=true;element('endPanel').hidden=true;
run('state.elapsed=0;activity=null;transitioning=false;lastClockTick=-900000');
documentEvents.visibilitychange();run('tickDay(10000)');
assert.equal(run('state.elapsed'),10,'Returning from a hidden tab discards hidden time');
assert.equal(run('clockLabel()'),'10:30');
run('state.day=8;scheduleDay=null;updateSchedule()');assert.equal(element('multiRest').textContent,'Monday');
run('state.day=9;updateSchedule()');assert.equal(element('multiRest').textContent,'Tuesday');
assert.equal(typeof element('endGame').onclick,'function');
console.log('PASS: 10-second half-hours, pause conditions, background resume and weekday action updates.');
