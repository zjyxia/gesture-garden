import { Game } from './game.js?v=2026.12.03-17';
import { mountReferenceUI } from './referenceUI.js?v=2026.12.03-17';
const game = new Game();
window.__garden = game;
mountReferenceUI(game);
