import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
assert.ok(existsSync(new URL('../js/ui.js',import.meta.url)));
assert.match(read('js/ui.js'),/little-garden-language/);
const weekly=read('js/weekly.js');
assert.ok(!weekly.includes('storyboard.png'),'Do not enlarge small storyboard panels');
assert.ok(!weekly.includes('Next chapter'));
assert.match(weekly,/aria-label="Turn the page"/);
for(const file of ['assets/source/garden.png','market-assets/shop-background.png','restaurant/assets/kitchen.png','restaurant/assets/woman1-idle.png','restaurant/assets/woman2-idle.png','restaurant/assets/man-idle.png'])assert.ok(existsSync(new URL('../'+file,import.meta.url)));
assert.match(read('gesture-test-hub.html'),/const previewOnly = embedded;/);
assert.match(read('gesture-test-hub.html'),/skeletonToggle.checked=true/,'Camera preview must retain hand skeleton feedback');
const style=new Map();
for(const [width,height,hudHeight] of [[2048,1200,78],[1366,768,78],[800,600,115]]){
 const context=vm.createContext({innerWidth:width,innerHeight:height,document:{querySelector:()=>({getBoundingClientRect:()=>({height:hudHeight})}),documentElement:{style:{setProperty:(k,v)=>style.set(k,parseFloat(v))}},getElementById:()=>({addEventListener(){}})},ResizeObserver:class{observe(){}},addEventListener(){},setTimeout(){}});
 vm.runInContext(read('js/viewport.js'),context);
 assert.ok(style.get('--scene-width')<=width-32);
 assert.ok(style.get('--scene-top')+style.get('--scene-height')<=height-33);
 assert.ok(Math.abs(style.get('--scene-width')/style.get('--scene-height')-1671/941)<1e-8);
}
console.log('PASS: bilingual UI entry, sharp scene assets, click arrow, camera-only mode and shared viewport at three desktop sizes.');

const languageStore=new Map();
const languageDocument={body:null,readyState:'loading',addEventListener(){},querySelectorAll(){return [];}};
const uiContext=vm.createContext({window:{addEventListener(){}},document:languageDocument,localStorage:{getItem:key=>languageStore.get(key),setItem:(key,value)=>languageStore.set(key,value)}});
vm.runInContext(read('js/ui.js'),uiContext);
const ui=uiContext.window.GameUI;
assert.equal(ui.language,'en');
assert.equal(ui.translate('Saved games'),'Saved games');
ui.setLanguage('zh');
assert.equal(ui.translate('Saved games'),'游戏存档');
assert.equal(ui.translate('Choose a Save slot to keep a file copy.'),'请选择存档槽位保存游戏。');
assert.equal(ui.translate('Day 7 · Slot 2'),'第 7 天 · 槽位 2');
vm.runInContext(read('restaurant/zh-dialogue.js'),uiContext);
assert.equal(ui.translate('Hello! We are closed today. We open again on Tuesday.'),'你好！今天店里歇业，周二才开门。');
ui.setLanguage('en');
assert.equal(ui.translate('Saved games'),'Saved games');
assert.equal(languageStore.get('little-garden-language'),'en');
console.log('PASS: default English, Chinese interface and authored dialogue, language persistence and English restoration.');

ui.setLanguage('zh');
for(const [source,expected] of [
 ['Tilling · Plot A','正在松土 · 菜地 A'],
 ['EMPTY','未开垦'],['Camera','摄像头'],['Curl · open','握指 · 张开'],
 ['0 crops · 996 coins in purse','收获 0 份 · 结余 996 金币'],
 ['Progress saved to Slot 2.','进度已保存到槽位 2。'],
 ['5s · Mature next','5 秒后成熟']
])assert.equal(ui.translate(source),expected);
ui.setLanguage('en');
assert.equal(ui.translate('Tilling · Plot A'),'Tilling · Plot A');
console.log('PASS: dynamic Chinese garden states, diary totals, save feedback and language restoration.');

let writes=0,display='';
const hud={firstChild:{nodeType:3},get textContent(){return display;},set textContent(value){writes++;display=value;}};
ui.setLanguage('zh');
for(let i=0;i<1000;i++)ui.setText(hud,'Tomato & corn skillet');
assert.equal(writes,1,'Unchanged order text is written once, without English frames');
assert.equal(display,'番茄炒玉米');
ui.setLanguage('en');ui.setText(hud,'Tomato & corn skillet');
assert.equal(writes,2);assert.equal(display,'Tomato & corn skillet');
console.log('PASS: 1000 unchanged order updates produce one localized DOM write.');

// Simulate a controller mutation and ensure translation finishes in the observer
// delivery itself, without scheduling a later paint-frame callback.
vm.runInContext(read('js/ui.js').replace('window.GameUI={','window.testChanged=changed;window.GameUI={'),uiContext);
uiContext.window.GameUI.setLanguage('zh');
const parent={closest(){return null;}};
const changedText={nodeType:3,isConnected:true,parentElement:parent,nodeValue:'Chopping Tomato'};
uiContext.window.testChanged([{type:'characterData',target:changedText}]);
assert.equal(changedText.nodeValue,'切菜中 番茄');
changedText.nodeValue='Cooking';
uiContext.window.testChanged([{type:'characterData',target:changedText}]);
assert.equal(changedText.nodeValue,'翻炒中');
assert.ok(!read('js/ui.js').includes('requestAnimationFrame(flush)'));
console.log('PASS: mutated labels are localized before the observer returns, without a raw-English frame.');

const newest=uiContext.window.GameUI;newest.setLanguage('zh');
assert.equal(newest.translate('3 coins each · 8 in bag'),'每份 3 金币 · 持有 8 份');
assert.equal(newest.translate('Well done!'),'干得好！');
assert.equal(newest.translate('You’ve successfully cooked your first meal!'),'你成功完成了第一次烹饪！');
assert.equal(newest.translate('All out of ingredients'),'食材已经清空了');
assert.equal(newest.translate('That’s all for today. Stock up on ingredients tomorrow.'),'今天的营业结束，明天去准备些食材吧');

newest.setLanguage('zh');
assert.equal(newest.translateRecord('You: 去河边散步'),'你：去河边散步');
assert.equal(newest.translateRecord('Mara: 河边散步挺好。'),'玛拉：河边散步挺好。');
newest.setLanguage('en');
assert.equal(newest.translateRecord('You: 去河边散步'),'You: 去河边散步');
assert.equal(newest.translateRecord('玛拉：河边散步挺好。'),'Mara: 河边散步挺好。');
assert.match(read('css/update.css'),/#saveSlots\{order:9\}/);
assert.match(read('css/update.css'),/#multiRest \.control-label\{display:none\}/);
console.log('PASS: bilingual transcript speaker labels and menu/calendar presentation rules.');
