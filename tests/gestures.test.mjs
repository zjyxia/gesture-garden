import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const html=readFileSync(new URL('../gesture-test-hub.html',import.meta.url),'utf8');
const pages=JSON.parse(html.match(/<script[^>]*id="pages"[^>]*>([\s\S]*?)<\/script>/)[1]);
for(const [key,page] of Object.entries(pages)){
  const source=[...page.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].at(-1)[1];
  new vm.Script(source);
  let algorithms=source.slice(0,source.indexOf('const ui='));
  if(key==='pick')algorithms+=source.slice(source.indexOf('function makeTracks'),source.indexOf("const ctx=ui.canvas"));
  algorithms+=source.slice(source.indexOf('function contentRect'),source.indexOf('function draw()'));
  const context=vm.createContext({});
  vm.runInContext(algorithms,context);
  const results=vm.runInContext('[...runSelfTests(),...runAlignmentTests()]',context);
  for(const result of results)assert.ok(result.ok,`${key}: ${result.name}: ${result.error||''}`);
  assert.match(source,/detectForVideo/);
  assert.doesNotMatch(source,/else if\(hands.length>1\)/);
  console.log(`PASS: ${key}: ${results.length} gesture and coordinate checks`);
}
