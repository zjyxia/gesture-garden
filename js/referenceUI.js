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
  const start = make('consent', `<img class="ref-background" src="assets/reference/start.jpg" alt="Grow by Hand. Till: sweep to loosen soil. Sow: make a fist then open. Pick: pinch and move left or right. Camera video stays on this device and is never recorded or uploaded." />${button('refStart','Enable Camera',100,695,525,82)}${button('refSkip','Not Now',100,792,525,68)}`);
  start.querySelector('#refStart').onclick = () => game.beginPreview(false);
  start.querySelector('#refSkip').onclick = () => game.beginPreview(true);
  const garden = make('overview', `<img class="ref-background" src="assets/reference/garden.png" alt="Sunny garden with two wooden raised beds. Till, sow, then pinch and move left or right to harvest." /><div class="ref-name">Grow by Hand</div><b class="ref-hud-count ref-tomato">00</b><b class="ref-hud-count ref-corn">00</b>${button('refCamera','Camera gestures',1145,25,230,65)}${button('refEnd','End Game',1390,25,250,65)}${[0,1].map(i=>`<div class="ref-crop-window" style="left:${420+i*580}px"><div class="ref-stage"></div></div>${button('refPlot'+i,'Plot '+(i?'B':'A'),440+i*580,110,550,615)}<span class="ref-state" style="left:${690+i*580}px">EMPTY</span><span class="ref-timer" style="left:${520+i*580}px"></span>`).join('')}`);
  garden.querySelector('#refCamera').onclick = () => game.openGestureDock();
  garden.querySelector('#refEnd').onclick = () => game.endGame();
  const hitboxes = [0,1].map(i=> garden.querySelector('#refPlot'+i));
  hitboxes.forEach((el,i)=>el.onclick=()=>game.onPlotClick(i));
  // Pointer gestures use the same visible bed bounds as the reference composition.
  const oldPinch = game.onPinchStart.bind(game);
  game.onPinchStart = payload => {
    const original = game.plotUI.map(ui=>ui.el);
    game.plotUI.forEach((ui,i)=>ui.el=hitboxes[i]);
    try { oldPinch(payload); } finally { game.plotUI.forEach((ui,i)=>ui.el=original[i]); }
  };
  const result = make('result', `<img class="ref-background" src="assets/reference/result.png" alt="Grow by Hand. Harvest Complete! A basket of tomatoes and corn." /><b class="ref-result-number" id="refTomatoes" style="top:428px">00</b><b class="ref-result-number" id="refCorn" style="top:567px">00</b><div class="ref-total">0 crops harvested</div>${button('refReplay','Play Again',130,777,600,103)}`);
  result.querySelector('#refReplay').onclick=()=>game.replay();
  const stages=[...garden.querySelectorAll('.ref-stage')];
  const states=[...garden.querySelectorAll('.ref-state')];
  const timers=[...garden.querySelectorAll('.ref-timer')];
  function sync() {
    const scale = Math.min(innerWidth / 1672, innerHeight / 941);
    document.documentElement.style.setProperty('--reference-scale',scale);
    garden.querySelector('.ref-tomato').textContent=String(game.state.counts.tomato).padStart(2,'0');
    garden.querySelector('.ref-corn').textContent=String(game.state.counts.corn).padStart(2,'0');
    game.state.plots.forEach((plot,i)=>{
      const stage=game.stageOf(plot);
      const key=stage?`${plot.crop}-${stage.key}`:'';
      if(stages[i].dataset.key!==key){
        stages[i].dataset.key=key;
        stages[i].style.backgroundImage=key?`url("assets/reference/${key}.png")`:'none';
      }
      stages[i].style.opacity=key && !(game.state.mode==='harvesting'&&game.state.activePlot===i)?'1':'0';
      states[i].textContent=stage?({seedling:'SEEDLING',immature:'GROWING',mature:'READY'}[stage.key]):plot.status.toUpperCase();
      timers[i].textContent=stage&&stage.key!=='mature'?`${Math.ceil(stage.remain/1000)}s · ${stage.key==='seedling'?'Young plant next':'Mature next'}`:plot.status==='tilled'?'Choose a seed':'';
      hitboxes[i].setAttribute('aria-label',`Plot ${i?'B':'A'}: ${states[i].textContent}`);
    });
    result.querySelector('#refTomatoes').textContent=String(game.state.counts.tomato).padStart(2,'0');
    result.querySelector('#refCorn').textContent=String(game.state.counts.corn).padStart(2,'0');
    result.querySelector('.ref-total').textContent=`${game.state.counts.tomato+game.state.counts.corn} ${(game.state.counts.tomato+game.state.counts.corn)===1?"crop":"crops"} harvested`;
    requestAnimationFrame(sync);
  }
  // Preload all six stages so the ordered growth transitions never flash blank.
  for(const crop of ['tomato','corn'])for(const stage of ['seedling','immature','mature']){
    const image=new Image(); image.src=`assets/reference/${crop}-${stage}.png`;
  }
  sync();
}
