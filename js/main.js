import { Game } from './game.js?v=organized-assets';
import { mountReferenceUI } from './referenceUI.js?v=clear-garden-summary';
const game = new Game();
window.__garden = game;
mountReferenceUI(game);

// Quiet background level, with room for action sounds.
const backgroundMusic = new Audio(new URL('../assets/audio/bgm.wav', import.meta.url).href);
backgroundMusic.loop = true;
backgroundMusic.volume = 0.08;
backgroundMusic.preload = 'auto';
let musicStarted = false;
let musicEnabled = true;

function startBackgroundMusic() {
  if (!musicEnabled || document.hidden || !backgroundMusic.paused) return;
  backgroundMusic.play().then(() => {
    musicStarted = true;
  }).catch(() => {
    // A later user interaction can retry if playback is blocked.
  });
}

document.addEventListener('pointerdown', startBackgroundMusic, { capture: true });
document.addEventListener('click', startBackgroundMusic, { capture: true });
document.addEventListener('keydown', startBackgroundMusic, { capture: true });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    backgroundMusic.pause();
  } else if (musicStarted) {
    startBackgroundMusic();
  }
});
const successSounds = Object.fromEntries(['till', 'sow', 'harvest'].map((name) => {
  const sound = new Audio(new URL('../assets/audio/' + name + '.wav?v=original-sowing', import.meta.url).href);
  sound.preload = 'auto';
  sound.volume = 0.8;
  return [name, sound];
}));
let musicRestoreTimer;
document.addEventListener('garden:success', (event) => {
  const sound = successSounds[event.detail];
  if (!sound) return;
  sound.currentTime = 0;
  backgroundMusic.volume = 0.035;
  clearTimeout(musicRestoreTimer);
  sound.play().catch(() => {});
  const duration = Number.isFinite(sound.duration) ? sound.duration : 1;
  musicRestoreTimer = setTimeout(() => {
    backgroundMusic.volume = 0.08;
  }, (duration + 0.15) * 1000);
});
const musicButton = document.createElement('button');
musicButton.type = 'button';
musicButton.className = 'music-toggle';
musicButton.setAttribute('aria-label', 'Pause background music');
musicButton.setAttribute('aria-pressed', 'true');
musicButton.textContent = '♫';
musicButton.title = 'Pause music';
document.querySelector('#refCamera').parentElement.append(musicButton);
musicButton.addEventListener('click', () => {
  musicEnabled = !musicEnabled;
  if (musicEnabled) startBackgroundMusic();
  else backgroundMusic.pause();
  musicButton.textContent = musicEnabled ? '♫' : '♫ ×';
  musicButton.setAttribute('aria-pressed', String(musicEnabled));
  musicButton.setAttribute('aria-label', musicEnabled ? 'Pause background music' : 'Resume background music');
  musicButton.title = musicEnabled ? 'Pause music' : 'Resume music';
});