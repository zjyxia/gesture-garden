import { Game } from './game.js?v=2026.12.02-1200';
import { assetStore } from './assetLoader.js?v=2026.12.02-1200';

async function boot() {
  await assetStore.load();
  const game = new Game();
  window.__garden = game;
  window.__gardenAssets = assetStore;
  assetStore.loadRemainingInBackground();
}

boot();
