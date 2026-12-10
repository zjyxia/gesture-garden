// Reference artwork remains intact; accessible controls and live values are HTML.
export function mountReferenceUI(game) {
  const make = (screen, html) => {
    const frame = document.createElement('div');
    frame.className = 'reference-view';
    frame.innerHTML = html;
    game.refs.screens[screen].append(frame);
    return frame;
  };
  const button = (id, label, x,y,w,h) => `<button id="${id}" class="ref-control" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px" aria-label="${label}" title="${label}"><span>${label}</span></button>`;
  const start = make('consent', `<div class="welcome-card"><h1>Grow by Hand</h1><p class="subtitle">Plant, grow and harvest with your hands.</p><ol class="instructions"><li><b>Till</b><span>Side palm · sweep</span></li><li><b>Sow</b><span>Curl your fingers, then open</span></li><li><b>Pick</b><span>Pinch · pull left or right</span></li></ol><div class="privacy"><h2>Camera access</h2><p>Used only to recognize hand gestures. Video stays on this device and is never recorded or uploaded.</p></div></div><div class="hero-title" role="img" aria-label="Grow by Hand"></div><div class="live-bed hero-bed"></div><div class="welcome-plants"></div><div class="hero-corn"></div>${button('refStart','Enable Camera',100,695,525,82)}${button('refSkip','Not Now',100,792,525,68)}`);
  start.querySelector('#refStart').onclick = () => game.beginPreview(false);
  start.querySelector('#refSkip').onclick = () => game.beginPreview(true);
  const garden = make('overview', `<header class="new-hud"><h1>🌱 Grow by Hand</h1><span>🍅 Tomatoes <b class="ref-tomato">00</b></span><span>🌽 Corn <b class="ref-corn">00</b></span></header><aside class="tutorial"><h2>Grow with your hands</h2><ol class="instructions"><li><b>Till</b><span>Side palm · sweep</span></li><li><b>Sow</b><span>Curl · open</span></li><li><b>Pick</b><span>Pinch · pull left or right</span></li></ol></aside>${button('refCamera','Camera',1150,30,220,65)}${[0,1].map(i=>`<div class="live-bed" style="left:${440+i*580}px"></div><div class="ref-crop-window" style="left:${420+i*580}px"><div class="ref-stage"></div></div>${button('refPlot'+i,'Plot '+(i?'B':'A'),440+i*580,110,550,615)}<div class="plot-label" style="left:${510+i*580}px">Plot ${i?'B':'A'}<span class="ref-state">EMPTY</span></div><span class="ref-timer" style="left:${520+i*580}px"></span>`).join('')}`);
  garden.insertAdjacentHTML('afterbegin', `
    <svg class="ref-filter-defs" width="0" height="0" aria-hidden="true">
      <filter id="ref-harvest-outline" x="-10%" y="-10%" width="120%" height="120%">
        <feMorphology in="SourceAlpha" operator="dilate" radius="3" result="expanded" />
        <feFlood flood-color="#ffe59a" />
        <feComposite in2="expanded" operator="in" />
        <feComposite in2="SourceAlpha" operator="out" result="outline" />
        <feMerge>
          <feMergeNode in="outline" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </svg>`);
  garden.append(game.refs.tillingSheet, game.refs.seedSheet, game.refs.seedMenu);
  const cameraButton = garden.querySelector('#refCamera');
  cameraButton.setAttribute('aria-controls', 'gestureDock');
  cameraButton.onclick = () => {
    if (game.refs.gestureDock.hidden) game.openGestureDock();
    else game.closeGestureDock();
  };

  const hitboxes = [0,1].map(i=> garden.querySelector('#refPlot'+i));
  hitboxes.forEach(el => { el.style.height = '726px'; });
  hitboxes.forEach((el,i)=>el.onclick=()=>game.onPlotClick(i));
  // Pointer gestures use the same visible bed bounds as the reference composition.
  const oldPinch = game.onPinchStart.bind(game);
  game.onPinchStart = payload => {
    const original = game.plotUI.map(ui=>ui.el);
    game.plotUI.forEach((ui,i)=>ui.el=hitboxes[i]);
    try { oldPinch(payload); } finally { game.plotUI.forEach((ui,i)=>ui.el=original[i]); }
  };
  const result = make('result', `<header class="summary-title">Grow by Hand · Harvest Summary</header><section class="summary-card"><h1>Harvest Complete!</h1><p>Your garden’s harvest</p><div class="summary-row">🍅 Tomatoes <b id="refTomatoes">00</b></div><div class="summary-row">🌽 Corn <b id="refCorn">00</b></div><div class="ref-total">0 crops harvested</div><button id="refReplay" class="ref-control" type="button"><span>Play Again</span></button></section><img class="harvest-basket" src="assets/source/basket.png" alt="A basket of tomatoes and corn" />`);
  result.querySelector('#refReplay').onclick=()=>game.replay();
  const stages=[...garden.querySelectorAll('.ref-stage')];
  const states=[...garden.querySelectorAll('.ref-state')];
  const timers=[...garden.querySelectorAll('.ref-timer')];
  const beds = [...garden.querySelectorAll('.live-bed')];
  const rendered=new WeakMap();
  function setText(node,value){if(rendered.get(node)!==value){rendered.set(node,value);if(window.GameUI?.setText)window.GameUI.setText(node,value);else node.textContent=value;}}
  let lastSync=-Infinity;
  function sync(now=0) {
    if(document.hidden||now-lastSync<100){requestAnimationFrame(sync);return;}
    lastSync=now;
    const screen = document.querySelector('#app .screen.is-active');
    const scale = Math.min(screen.clientWidth / 1672, screen.clientHeight / 941);
    cameraButton.setAttribute('aria-expanded', String(!game.refs.gestureDock.hidden));
    document.documentElement.style.setProperty('--reference-scale',scale);
    setText(garden.querySelector('.ref-tomato'),String(game.state.counts.tomato).padStart(2,'0'));
    setText(garden.querySelector('.ref-corn'),String(game.state.counts.corn).padStart(2,'0'));
    game.state.plots.forEach((plot,i)=>{
      const stage=game.stageOf(plot);
      const selected = game.state.activePlot === i;
      beds[i].classList.toggle('is-selected', selected);
      stages[i].classList.toggle('is-harvest-selected', selected && stage?.key === 'mature');
      states[i].parentElement.classList.toggle('is-selected', selected);
      hitboxes[i].setAttribute('aria-pressed', String(selected));
      const key=stage?`${plot.crop}-${stage.key}`:'';
      if(stages[i].dataset.key!==key){
        stages[i].dataset.key=key;
        stages[i].replaceChildren();
        if(key) drawPlants(stages[i],plot.crop,stage.key);
      }
      stages[i].classList.toggle('is-harvesting',game.state.mode==='harvesting'&&game.state.activePlot===i);
      stages[i].style.opacity=key?'1':'0';
      setText(states[i],stage?({seedling:'SEEDLING',immature:'GROWING',mature:'READY'}[stage.key]):plot.status.toUpperCase());
      setText(timers[i],stage&&stage.key!=='mature'?`${Math.ceil(stage.remain/1000)}s · ${stage.key==='seedling'?'Young plant next':'Mature next'}`:plot.status==='tilled'?'Choose a seed':'');
      const label=`Plot ${i?'B':'A'}: ${rendered.get(states[i])}`;
      if(hitboxes[i].dataset.rawLabel!==label){hitboxes[i].dataset.rawLabel=label;hitboxes[i].setAttribute('aria-label',label);}
    });
    setText(result.querySelector('#refTomatoes'),String(game.state.counts.tomato).padStart(2,'0'));
    setText(result.querySelector('#refCorn'),String(game.state.counts.corn).padStart(2,'0'));
    setText(result.querySelector('.ref-total'),`${game.state.counts.tomato+game.state.counts.corn} ${(game.state.counts.tomato+game.state.counts.corn)===1?"crop":"crops"} harvested`);
    requestAnimationFrame(sync);
  }
  // Preload all six stages so the ordered growth transitions never flash blank.
  for(const crop of ['tomato','corn'])for(const stage of ['seedling','immature','mature']){
    const image=new Image(); image.src=`assets/source/${crop}-${stage}.png`;
  }
  document.querySelectorAll(".live-bed").forEach(drawBed);
  const hero=start.querySelector(".welcome-plants"); drawPlants(hero,"tomato","mature");
  sprite("corn-mature.png",[.39,.10,.23,.83]).then(c=>{c.className="plant-sprite corn mature";start.querySelector(".hero-corn").append(c);});
  sprite("logo.png",[0,0,1,1]).then(c=>start.querySelector(".hero-title").append(c));
  sync();
}

// Runtime sprites use the supplied front-view images, with white sheet backgrounds keyed out.
async function sprite(file, rect) {
 const img=new Image(); img.src='assets/source/'+file; await img.decode();
 const [x,y,w,h]=rect; const canvas=document.createElement('canvas');
 canvas.width=Math.round(w*img.width);canvas.height=Math.round(h*img.height);
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(img,x*img.width,y*img.height,w*img.width,h*img.height,0,0,canvas.width,canvas.height);
 const pixels=ctx.getImageData(0,0,canvas.width,canvas.height),d=pixels.data;
 for(let i=0;i<d.length;i+=4){const lo=Math.min(d[i],d[i+1],d[i+2]); if(lo>230)d[i+3]=Math.round(d[i+3]*(255-lo)/25);}
 ctx.putImageData(pixels,0,0);return canvas;
}
function drawPlants(el,crop,stage){
 const key=el.dataset.key;
 const rect=crop==='corn'?[.39,.10,.23,.83]:[.01,.01,.32,.97];
 sprite(`${crop}-${stage}.png`,rect).then(canvas=>{
  if(key&&el.dataset.key!==key)return;
  const count=crop==='corn'?3:1;
  for(let i=0;i<count;i++){const c=document.createElement('canvas');c.width=canvas.width;c.height=canvas.height;c.getContext('2d').drawImage(canvas,0,0);c.className=`plant-sprite ${crop} ${stage} plant-${i}`;el.append(c);}
 }).catch(()=>{el.textContent='Plant image unavailable';});
}
function drawBed(el){
 sprite('bed.png',[.035,.08,.675,.365]).then(c=>{c.className='bed-soil';el.append(c);});
 sprite('bed.png',[.035,.715,.675,.19]).then(c=>{c.className='bed-front';el.append(c);});
}
