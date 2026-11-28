import { SoundManager } from './audio.js';
import { GameEngine } from './engine.js';

const canvas = document.getElementById('game-canvas');
const hud = document.getElementById('hud');
const hudStage = document.getElementById('hud-stage');
const hudScore = document.getElementById('hud-score');
const hudDistance = document.getElementById('hud-distance');
const hudProgress = document.getElementById('hud-progress');
const hudStamina = document.getElementById('hud-stamina');
const hudLives = document.getElementById('hud-lives');
const hudBanner = document.getElementById('hud-banner');

const screenTitle = document.getElementById('screen-title');
const screenEnd = document.getElementById('screen-end');
const endCard = document.getElementById('end-card');
const endBadge = document.getElementById('end-badge');
const endTitle = document.getElementById('end-title');
const endSubtitle = document.getElementById('end-subtitle');
const statScore = document.getElementById('stat-score');
const statDistance = document.getElementById('stat-distance');
const statKnives = document.getElementById('stat-knives');
const statBest = document.getElementById('stat-best');

const btnStart = document.getElementById('btn-start');
const btnRestart = document.getElementById('btn-restart');
const btnMenu = document.getElementById('btn-menu');
const btnMute = document.getElementById('btn-mute');

const sound = new SoundManager();

const ui = {
  showTitle() {
    hud.classList.add('hidden');
    screenEnd.classList.add('hidden');
    screenTitle.classList.remove('hidden');
    hudBanner.classList.add('hidden');
  },
  showPlaying() {
    screenTitle.classList.add('hidden');
    screenEnd.classList.add('hidden');
    hud.classList.remove('hidden');
  },
  showEnd({ outcome, score, distanceM, knivesDodged, bestScore }) {
    hud.classList.remove('hidden');
    screenTitle.classList.add('hidden');
    screenEnd.classList.remove('hidden');
    hudBanner.classList.add('hidden');

    endCard.classList.remove('escaped', 'caught');
    endCard.classList.add(outcome);

    if (outcome === 'escaped') {
      endBadge.textContent = 'FREEDOM ACHIEVED!';
      endTitle.textContent = 'YOU ESCAPED!';
      endSubtitle.textContent = 'Gobble! You outran Farmer Ezekiel, dodged the 450°F oven, and reached Freedom Woods!';
    } else {
      endBadge.textContent = 'THANKSGIVING DINNER';
      endTitle.textContent = 'CAUGHT BY THE FARMER!';
      endSubtitle.textContent = 'Farmer Ezekiel cornered you near the roasting pan. Dash and hide to survive!';
    }

    statScore.textContent = String(score);
    statDistance.textContent = `${distanceM}m`;
    statKnives.textContent = String(knivesDodged);
    statBest.textContent = String(bestScore);
  },
  updateHud({ stageName, score, distanceM, goalM, stamina, lives }) {
    hudStage.textContent = stageName;
    hudScore.textContent = String(score);
    hudDistance.textContent = `${distanceM} / ${goalM}m`;
    hudProgress.style.width = `${Math.min(100, (distanceM / goalM) * 100)}%`;
    hudStamina.style.width = `${Math.max(0, Math.min(100, stamina))}%`;
    hudLives.textContent = '❤️'.repeat(Math.max(0, lives)) + '🖤'.repeat(Math.max(0, 3 - lives));
  },
  setBanner(text) {
    if (!text) {
      hudBanner.classList.add('hidden');
      hudBanner.textContent = '';
    } else {
      hudBanner.textContent = text;
      hudBanner.classList.remove('hidden');
    }
  },
};

const engine = new GameEngine(canvas, sound, ui);
window.__TURKEY_GAME__ = engine;

btnStart.addEventListener('click', () => engine.startGame());
btnRestart.addEventListener('click', () => engine.startGame());
btnMenu.addEventListener('click', () => engine.showTitle());
btnMute.addEventListener('click', () => {
  const muted = sound.toggleMute();
  btnMute.textContent = muted ? '🔇' : '🔊';
});

canvas.addEventListener('click', () => {
  if (engine.mode === 'playing') {
    engine.turkey.toggleHide(sound);
  }
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') engine.input.left = true;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') engine.input.right = true;
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
    e.preventDefault();
    if (engine.mode === 'title') {
      engine.startGame();
    } else if (engine.mode === 'playing') {
      engine.turkey.jump(sound);
    }
  }
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
    if (engine.mode === 'playing') engine.turkey.dash(sound);
  }
  if (e.code === 'KeyE') {
    if (engine.mode === 'playing') engine.turkey.toggleHide(sound);
  }
  if (e.code === 'KeyM') {
    const muted = sound.toggleMute();
    btnMute.textContent = muted ? '🔇' : '🔊';
  }
  if (e.code === 'KeyR' && (engine.mode === 'escaped' || engine.mode === 'caught')) {
    engine.startGame();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') engine.input.left = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') engine.input.right = false;
});

const params = new URLSearchParams(window.location.search);
const scene = params.get('scene');
if (scene) {
  engine.applyPreviewScene(scene);
} else {
  engine.showTitle();
  engine.startLoop();
}
