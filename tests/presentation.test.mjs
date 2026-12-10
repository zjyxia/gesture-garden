import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
for(const file of ['js/weekly.js','js/audio.mjs','restaurant/app.js','restaurant/data.js','restaurant/index.html']){
 assert.equal(/\p{Script=Han}/u.test(read(file)),false,`${file} exposes English text only`);
}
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
console.log('PASS: English UI, sharp scene assets, click arrow, camera-only mode and shared viewport at three desktop sizes.');
