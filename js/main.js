import { Game } from './game.js?v=local-source-integrated';
import { mountReferenceUI } from './referenceUI.js?v=local-source-integrated';
const game=new Game();window.__garden=game;mountReferenceUI(game);
// One outer BGM player stays alive through all scenes and activities.
for(const event of ['pointerdown','keydown'])document.addEventListener(event,()=>window.parent.GameAudio?.unlock(),{capture:true});
document.addEventListener('garden:success',event=>window.parent.GameAudio?.effect(event.detail));
