// Only the outer game creates this player; activity frames reuse its API.
// Exact music and sounds from the local game folder supplied by the user.
export const AUDIO_CONFIG={bgm:'./assets/audio/bgm.wav',volume:0.08,effects:{till:'./assets/audio/till.wav',sow:'./assets/audio/sow.wav',harvest:'./assets/audio/harvest.wav'}};
export function createGameAudio(host,doc,config=AUDIO_CONFIG){
  const player=config.bgm?new host.Audio(config.bgm):null;
  let enabled=true,unlocked=false,pending=false;
  const effects=new Map();let duckTimer;
  function effect(name){
    const source=config.effects?.[name];if(!source)return;
    unlock();
    if(!effects.has(name)){const sound=new host.Audio(source);sound.preload='auto';sound.volume=.8;effects.set(name,sound);}
    const sound=effects.get(name);sound.currentTime=0;sound.play().catch(()=>{});
    if(player){player.volume=.035;host.clearTimeout(duckTimer);duckTimer=host.setTimeout(()=>{player.volume=config.volume;},((Number.isFinite(sound.duration)?sound.duration:1)+.15)*1000);}
  }
  const button=doc.getElementById('globalMusic');
  if(player){player.loop=true;player.preload='auto';player.volume=config.volume;}
  function update(){if(!button)return;button.hidden=!player;button.textContent=enabled?'♫':'♫ ×';button.setAttribute('aria-pressed',String(enabled&&!!player));button.setAttribute('aria-label',enabled?'Pause background music':'Play background music');}
  async function resume(){
    if(!player||!enabled||!unlocked||doc.hidden||!player.paused||pending)return;
    pending=true;try{await player.play();}catch{}finally{pending=false;}
  }
  function unlock(){unlocked=true;return resume();}
  function toggle(){enabled=!enabled;if(enabled)unlock();else player?.pause();update();}
  for(const name of ['pointerdown','keydown'])doc.addEventListener(name,unlock,{capture:true});
  doc.addEventListener('visibilitychange',()=>{if(doc.hidden)player?.pause();else resume();});
  if(button)button.onclick=toggle;
  update();
  // Try immediately; blocked autoplay is retried on the first click or key.
  unlock();
  return {unlock,toggle,effect,get enabled(){return enabled;},get ready(){return !!player;}};
}
