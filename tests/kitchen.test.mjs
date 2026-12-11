import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const elements=new Map();
class Element{get firstElementChild(){return this.children[0]??{style:{}};}style={};dataset={};classList={add(){},remove(){},toggle(){}};children=[];innerHTML='';textContent='';append(x){this.children.push(x);}replaceChildren(){this.children=[];}focus(){}addEventListener(){}setAttribute(){}getAttribute(){return '';}querySelector(){return new Element();}remove(){}}
const el=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);};
let saved,finished=0;
const campaign={day:1,money:1000,inventory:{tomato:3,corn:3,egg:0,beef:0}};
const bridge={activity:'tutorial',getState:()=>structuredClone(campaign),syncRestaurant:data=>{saved=structuredClone(data);},finishRestaurant:()=>finished++};
const context=vm.createContext({console,URLSearchParams,location:{search:'?weekly=1'},innerWidth:1672,innerHeight:941,performance:{now:()=>0},document:{getElementById:el,createElement:()=>new Element(),body:new Element(),addEventListener(){}},addEventListener(){},requestAnimationFrame(){},setTimeout(){},clearTimeout(){},Audio:class{pause(){}play(){return Promise.resolve();}},window:{parent:{WeeklyGame:bridge}}});
const run=code=>vm.runInContext(code,context);
run(readFileSync(new URL('../restaurant/data.js',import.meta.url),'utf8'));
run(readFileSync(new URL('../restaurant/app.js',import.meta.url),'utf8').replace('preloadAssets();',''));
run('weeklyReady=true;startWeeklyRestaurant();');
assert.equal(run('state.phase'),'cooking');
run('state.queue[0].move=0;assignOrder();');assert.equal(run('state.order'),'corn');
run('state.seconds=200;state.remaining=.01;tickCooking(.1)');
assert.equal(run('state.failed'),0,'Tutorial order must not time out');
run('state.round.board=["tomato","corn"];state.work="cut";state.progress=0');
for(let i=0;i<14;i++)run('onSpace({code:"Space",target:{tagName:"BODY"},preventDefault(){},repeat:false})');
assert.deepEqual(Array.from(run('state.round.cut')),['tomato','corn']);
run('state.round.pan=["tomato","corn"];state.round.board=[];state.work="cook";state.progress=0');
for(let i=0;i<10;i++)run('onSpace({code:"Space",target:{tagName:"BODY"},preventDefault(){},repeat:false})');
assert.equal(run('state.round.cooked'),true);
run('resolveOrder(true)');assert.equal(finished,0,'First dinner stays in the restaurant until confirmation');assert.equal(run('modalType'),'service-notice');assert.match(el('modalContent').innerHTML,/Well done!/);run('handleAction("confirm-service-end")');assert.equal(finished,1);assert.equal(saved.money,1000,'Tutorial gives no restaurant income');
campaign.day=2;bridge.activity='restaurant';run('startWeeklyRestaurant();state.queue[0].move=0;assignOrder();resolveOrder(true)');
assert.ok(saved.money>1000,'Business service awards coins');
campaign.day=7;bridge.activity='social';run('startWeeklyRestaurant()');
campaign.inventory.egg=6;campaign.money=970;
run('startWeeklyRestaurant()');
assert.equal(run('state.inventory.egg'),6);assert.equal(run('state.money'),970,'Resuming chat imports current shared inventory and wallet');
console.log('PASS: real kitchen controller, dinner recipe, unlimited tutorial timer, chopping/cooking, service income, resumed Sunday inventory. DOM harness only.');
// Exercise the actual Sunday form against the backend contract.
context.AbortSignal={timeout:()=>undefined};
context.location.protocol='http:';
let sent;
context.fetch=async (url,options)=>{sent={url,payload:JSON.parse(options.body)};return {ok:true,json:async()=>({reply:'I fixed a bicycle this morning.',disclosures:[]})};};
run('sequence=null;modalType=null;state.theme=null;state.phase="chat"');
el('replyInput').value='How was your morning?';
await el('replyForm').onsubmit({preventDefault(){}});
assert.equal(sent.url,'/api/mara/chat');
assert.equal(sent.payload.message,'How was your morning?');
assert.equal(run('state.maraTurns.at(-1).reply'),'I fixed a bicycle this morning.');
assert.match(el('dialogueText').textContent,/I fixed a bicycle/);
const turns=run('state.maraTurns.length');
context.fetch=async()=>({ok:false,json:async()=>({error:'missing_key'})});
el('replyInput').value='Could we talk?';
await el('replyForm').onsubmit({preventDefault(){}});
assert.equal(run('state.maraTurns.length'),turns,'Failed API calls must not add fake NPC replies');
assert.equal(el('replyInput').value,'Could we talk?','Failed messages remain available for retry');
assert.match(el('hint').textContent,/Chat connection/);
console.log('PASS: Sunday chat sends context, saves API replies and keeps failed messages for retry without canned NPC responses.');
// First Sunday uses the supplied doorway art and only remembers verifiable meals.
run('state=freshState(7);sequence=null;startIntro()');
assert.equal(el('background').src,'assets/mara-door.webp');
assert.equal(run('sequence.kind'),'door');
assert.equal(el('dialogueSpeaker').textContent,'Player');
run('advanceChat()');assert.match(el('dialogueText').textContent,/cycling past/);
assert.doesNotMatch(el('dialogueText').textContent,/I had last time/);
assert.equal(run('state.doorIntroIndex'),1);
run('startIntro()');assert.equal(run('sequence.index'),1,'Door scene resumes its saved line');
run('state.events=[{day:6,customerId:"someone-else",recipe:"corn",outcome:"served"},{day:6,customerId:"mara",recipe:"corn",outcome:"timed_out"},{day:8,customerId:"mara",recipe:"corn",outcome:"served"}];startIntro()');
assert.equal(run('rememberedDish()'),undefined,'No invented meal from another guest, failed order or future event');
run('state.events.push({day:6,customerId:"mara",recipe:"corn",outcome:"served",success:true});startIntro()');
assert.match(run('sequence.lines[1]'),/Tomato & Corn Stir-Fry I had last time/);
assert.match(run('themeLine(0,4)'),/Tomato & Corn Stir-Fry/);
run('state.events.push({day:6,customerId:"mara",recipe:"egg",outcome:"served",success:true})');
assert.match(run('themeLine(0,4)'),/Tomato & Eggs/);
assert.doesNotMatch(run('themeLine(2,2)'),/then came here/,'Do not invent when the player restaurant visit occurred');
run('state=freshState(7);sequence=null;startIntro();advanceChat();advanceChat();advanceChat();advanceChat();advanceChat()');
assert.equal(run('state.doorIntroSeen'),true);assert.equal(run('state.theme'),0);
assert.equal(run('state.completed.length'),0,'Introduction facts do not prematurely complete a conversation');
run('notesModal()');assert.doesNotMatch(el('modalContent').innerHTML,/older sister/);assert.match(el('modalContent').innerHTML,/Gender.*Female/);assert.match(el('modalContent').innerHTML,/Age.*26/);assert.match(el('modalContent').innerHTML,/Height.*167 cm/);assert.match(el('modalContent').innerHTML,/Family.*🔒/);
run('closeModal()');
for(const [index,day] of [[0,7],[1,21],[2,35],[3,49]]){
 if(index){run(`state.day=${day};startChat()`);assert.equal(run('state.theme'),index,'Skipped Sundays do not skip chapters');for(let n=0;n<5;n++)run('advanceChat()');}
 for(let n=0;n<10;n++)run('advanceChat()');
 assert.equal(run('state.completed.length'),index+1);
 if(index<3){run('notesModal()');assert.doesNotMatch(el('modalContent').innerHTML,/older sister/);run('closeModal()');}
}
run('notesModal()');assert.match(el('modalContent').innerHTML,/older sister/);
assert.match(run('friendshipLabel()'),/4 \/ 4/);
console.log('PASS: door scene, saved line, truthful dish branches, four actual visits, skipped Sundays and spoiler-free profile.');

run('state=freshState(7);state.completed=[];state.noteHistory=[{day:7,text:"Mara: 我在旧桥旁开自行车修理铺。"}];syncMaraKnowledge()');
assert.ok(run('state.knownFactIds.includes("job")'));
assert.ok(run('state.knownFactIds.includes("shop")'));
let soundTimer, soundDelay, cleared=0;
context.setTimeout=(callback,delay)=>{soundTimer=callback;soundDelay=delay;return 17;};
context.clearTimeout=()=>cleared++;
run('kitchenSounds.fry.pause=()=>{kitchenSounds.fry.stopped=true;};kitchenSound("fry");');
assert.equal(soundDelay,1000);
run('kitchenSound("fry");');
assert.ok(cleared>=2);
soundTimer();
assert.equal(run('kitchenSounds.fry.stopped'),true);
assert.equal(run('kitchenSounds.fry.currentTime'),0);
console.log('PASS: visible locked profile, default basic facts, Chinese fact discovery and one-second frying sound timeout.');

bridge.activity='restaurant';campaign.day=4;run('startWeeklyRestaurant();state.inventory={tomato:0,corn:0,egg:0,beef:0};state.round=emptyRound();');
const finishedBeforeShortage=finished;
run('handleShortage()');
assert.equal(finished,finishedBeforeShortage);
assert.equal(run('modalType'),'service-notice');
assert.match(el('modalContent').innerHTML,/All out of ingredients/);
run('handleAction("confirm-service-end")');
assert.equal(finished,finishedBeforeShortage+1);
console.log('PASS: first dinner and ingredient shortage require notice confirmation before leaving.');

run('state=freshState(7);notesModal()');
for(const category of ['Work','Everyday','History','Family']) {
 assert.equal(el('modalContent').innerHTML.split('<strong>'+category+'</strong>').length-1,1);
}
run('state.knownFactIds=["apprentice","return"];notesModal()');
assert.match(el('modalContent').innerHTML,/Left at seventeen/);
assert.match(el('modalContent').innerHTML,/Returned when/);
assert.doesNotMatch(el('modalContent').innerHTML,/Earned one puncture/);
console.log('PASS: one row per profile category, preserving unlocked facts and hiding undiscovered facts.');
