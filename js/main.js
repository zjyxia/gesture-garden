import { Game } from './game.js?v=action-sheets';
import { mountReferenceUI } from './referenceUI.js?v=clear-garden-summary';
const game = new Game();
window.__garden = game;
mountReferenceUI(game);
