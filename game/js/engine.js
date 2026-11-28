import {
  CANVAS_WIDTH,
  GOAL_DISTANCE_M,
  GROUND_Y,
  PIXELS_PER_METER,
  getStageForDistance,
} from './constants.js';
import {
  CarvingKnife,
  Collectible,
  FarmerChaser,
  HideSpot,
  OvenHazard,
  ParticleSystem,
  TurkeyPlayer,
} from './entities.js';
import { GameRenderer } from './renderer.js';

export class GameEngine {
  constructor(canvas, sound, ui) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.ui = ui;
    this.renderer = new GameRenderer(this.ctx);

    this.turkey = new TurkeyPlayer();
    this.farmer = new FarmerChaser();
    this.particles = new ParticleSystem();

    this.mode = 'title';
    this.input = { left: false, right: false };
    this.ovens = [];
    this.knives = [];
    this.hideSpots = [];
    this.collectibles = [];
    this.popups = [];

    this.cameraX = 0;
    this.score = 0;
    this.bestScore = this.loadBestScore();
    this.knivesDodged = 0;
    this.nextSpawnX = 650;
    this.knifeTimer = 2.0;
    this.time = 0;
    this.lastFrame = 0;
    this.bannerTimer = 0;
    this.running = false;
  }

  loadBestScore() {
    try {
      return Number(localStorage.getItem('gobble_dash_best') || 0);
    } catch {
      return 0;
    }
  }

  saveBestScore(val) {
    try {
      localStorage.setItem('gobble_dash_best', String(val));
    } catch {
      // ignore storage restrictions
    }
  }

  startLoop() {
    if (this.running) return;
    this.running = true;
    this.lastFrame = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
      this.lastFrame = now;
      this.update(dt);
      this.draw(dt);
      if (this.running) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  resetRun() {
    this.turkey.reset();
    this.farmer.reset();
    this.particles.items = [];
    this.ovens = [];
    this.knives = [];
    this.hideSpots = [];
    this.collectibles = [];
    this.popups = [];
    this.cameraX = 0;
    this.score = 0;
    this.knivesDodged = 0;
    this.nextSpawnX = 620;
    this.knifeTimer = 1.8;
    this.bannerTimer = 0;
    this.populateAhead(1800);
  }

  startGame() {
    this.resetRun();
    this.mode = 'playing';
    this.ui.showPlaying();
    this.showBanner('RUN! FARMER EZEKIEL IS RIGHT BEHIND YOU!', 2.5);
  }

  showTitle() {
    this.resetRun();
    this.mode = 'title';
    this.ui.showTitle();
  }

  showBanner(text, duration = 2.0) {
    this.bannerTimer = duration;
    this.ui.setBanner(text);
  }

  addPopup(worldX, y, text, color = '#fde047') {
    this.popups.push({ worldX, y, text, color, life: 1.0 });
  }

  populateAhead(targetX) {
    while (this.nextSpawnX < targetX) {
      const meters = Math.floor(this.nextSpawnX / PIXELS_PER_METER);
      const stage = getStageForDistance(meters);
      const spotKind = stage.id === 'kitchen' ? 'barrel' : 'hay';

      if (Math.random() < 0.58) {
        this.hideSpots.push(new HideSpot(this.nextSpawnX, spotKind));
      }

      const ovenOffset = 150 + Math.random() * 140;
      if (Math.random() < (stage.id === 'kitchen' ? 0.85 : 0.68)) {
        this.ovens.push(new OvenHazard(this.nextSpawnX + ovenOffset));
      }

      if (Math.random() < 0.8) {
        const isPie = Math.random() < 0.18;
        this.collectibles.push(
          new Collectible(
            this.nextSpawnX + 90 + Math.random() * 150,
            GROUND_Y - (isPie ? 115 : 52 + Math.random() * 65),
            isPie ? 'pie' : 'corn'
          )
        );
      }

      this.nextSpawnX += stage.id === 'kitchen' ? 320 : 380;
    }
  }

  spawnKnife(stage) {
    const fromRight = Math.random() < 0.72;
    const spawnX = fromRight ? this.cameraX + CANVAS_WIDTH + 60 : this.farmer.worldX + 50;
    const vx = fromRight ? -(420 + Math.random() * 180) : (460 + Math.random() * 120);
    const y = GROUND_Y - (42 + Math.random() * 135);
    this.knives.push(new CarvingKnife(spawnX, y, vx, (Math.random() - 0.5) * 35));
    this.knifeTimer = stage.knifeRate * (0.75 + Math.random() * 0.5);
  }

  update(dt) {
    this.time += dt;
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.ui.setBanner('');
    }

    if (this.mode !== 'playing') {
      this.particles.update(dt);
      return;
    }

    const meters = Math.min(GOAL_DISTANCE_M, Math.max(0, Math.floor((this.turkey.worldX - 340) / PIXELS_PER_METER)));
    const stage = getStageForDistance(meters);

    this.turkey.update(dt, this.input, this.hideSpots);
    this.farmer.update(dt, this.turkey, stage, this.sound);

    const targetCamX = Math.max(0, this.turkey.worldX - 420);
    this.cameraX += (targetCamX - this.cameraX) * Math.min(1, dt * 8);

    this.populateAhead(this.cameraX + CANVAS_WIDTH + 600);

    this.knifeTimer -= dt;
    if (this.knifeTimer <= 0) {
      this.spawnKnife(stage);
    }

    for (let i = this.knives.length - 1; i >= 0; i -= 1) {
      const k = this.knives[i];
      k.update(dt);
      if (!k.dodged && Math.abs(k.worldX - this.turkey.worldX) < 18 && this.turkey.y < k.y - 30) {
        k.dodged = true;
        this.knivesDodged += 1;
        this.score += 35;
        this.addPopup(this.turkey.worldX, this.turkey.y - 68, '+35 DODGE!', '#93c5fd');
      }
      if (k.worldX < this.cameraX - 240 || k.worldX > this.cameraX + CANVAS_WIDTH + 240) {
        this.knives.splice(i, 1);
      }
    }

    // Collectibles
    for (const item of this.collectibles) {
      if (item.collected) continue;
      const dx = Math.abs(item.worldX - this.turkey.worldX);
      const dy = Math.abs(item.y - (this.turkey.y - 26));
      if (dx < 36 && dy < 38) {
        item.collected = true;
        this.sound.playPickup();
        if (item.kind === 'pie') {
          this.score += 150;
          if (this.turkey.lives < 3) this.turkey.lives += 1;
          this.particles.emit(item.worldX, item.y, '#fb923c', 14);
          this.addPopup(item.worldX, item.y - 20, '+150 PIE & +1 LIFE!', '#86efac');
        } else {
          this.score += 50;
          this.turkey.stamina = Math.min(100, this.turkey.stamina + 30);
          this.particles.emit(item.worldX, item.y, '#facc15', 10);
          this.addPopup(item.worldX, item.y - 20, '+50 CORN', '#fde047');
        }
      }
    }

    // Hazard collisions
    if (this.turkey.invulnTimer <= 0 && !this.turkey.hidden) {
      for (const oven of this.ovens) {
        const dx = Math.abs(oven.worldX - this.turkey.worldX);
        if (dx < 42 && this.turkey.y > GROUND_Y - 72) {
          this.hitTurkey('SCORCHED BY THE 450°F OVEN!');
          break;
        }
      }
      if (this.turkey.invulnTimer <= 0) {
        for (const knife of this.knives) {
          const dx = Math.abs(knife.worldX - this.turkey.worldX);
          const dy = Math.abs(knife.y - (this.turkey.y - 26));
          if (dx < 34 && dy < 32) {
            this.hitTurkey('CLIPPED BY A CARVING KNIFE!');
            break;
          }
        }
      }
    }

    // Farmer capture check
    if (!this.turkey.hidden && Math.abs(this.turkey.worldX - this.farmer.worldX) < 38 && this.turkey.y > GROUND_Y - 95) {
      this.finishRun('caught', meters);
      return;
    }

    // Score progression & escape check
    this.score = Math.max(this.score, meters * 2);
    if (meters >= GOAL_DISTANCE_M) {
      this.score += 500 + this.turkey.lives * 100;
      this.sound.playWin();
      this.finishRun('escaped', GOAL_DISTANCE_M);
      return;
    }

    this.particles.update(dt);
    for (let i = this.popups.length - 1; i >= 0; i -= 1) {
      this.popups[i].y -= 38 * dt;
      this.popups[i].life -= dt;
      if (this.popups[i].life <= 0) this.popups.splice(i, 1);
    }

    this.ui.updateHud({
      stageName: stage.name,
      score: this.score,
      distanceM: meters,
      goalM: GOAL_DISTANCE_M,
      stamina: this.turkey.stamina,
      lives: this.turkey.lives,
    });
  }

  hitTurkey(reason) {
    this.turkey.lives -= 1;
    this.turkey.invulnTimer = 1.35;
    this.turkey.vy = -420;
    this.sound.playHit();
    this.renderer.triggerShake(0.28);
    this.particles.emit(this.turkey.worldX, this.turkey.y - 24, '#ef4444', 14, 240);
    this.showBanner(reason, 1.8);

    if (this.turkey.lives <= 0) {
      const meters = Math.min(GOAL_DISTANCE_M, Math.max(0, Math.floor((this.turkey.worldX - 340) / PIXELS_PER_METER)));
      this.finishRun('caught', meters);
    }
  }

  finishRun(outcome, meters) {
    this.mode = outcome;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.saveBestScore(this.bestScore);
    }
    this.ui.showEnd({
      outcome,
      score: this.score,
      distanceM: meters,
      knivesDodged: this.knivesDodged,
      bestScore: this.bestScore,
    });
  }

  draw(dt) {
    const meters = Math.min(GOAL_DISTANCE_M, Math.max(0, Math.floor((this.turkey.worldX - 340) / PIXELS_PER_METER)));
    const stage = getStageForDistance(meters);
    this.renderer.render(
      {
        cameraX: this.cameraX,
        stage,
        turkey: this.turkey,
        farmer: this.farmer,
        ovens: this.ovens,
        knives: this.knives,
        hideSpots: this.hideSpots,
        collectibles: this.collectibles,
        particles: this.particles,
        popups: this.popups,
        time: this.time,
      },
      dt
    );
  }

  applyPreviewScene(scene) {
    this.resetRun();
    if (scene === 'title') {
      this.mode = 'title';
      this.turkey.worldX = 520;
      this.farmer.worldX = 250;
      this.ovens = [new OvenHazard(860)];
      this.knives = [new CarvingKnife(990, GROUND_Y - 125, -420)];
      this.ui.showTitle();
      this.draw(0.016);
      return;
    }

    if (scene === 'farmyard') {
      this.mode = 'playing';
      this.turkey.worldX = 3200;
      this.cameraX = this.turkey.worldX - 420;
      this.farmer.worldX = this.turkey.worldX - 310;
      this.farmer.alert = true;
      this.hideSpots = [new HideSpot(this.turkey.worldX + 42, 'hay'), new HideSpot(this.turkey.worldX + 410, 'hay')];
      this.ovens = [new OvenHazard(this.turkey.worldX + 260)];
      this.knives = [new CarvingKnife(this.turkey.worldX + 510, GROUND_Y - 120, -420)];
      this.collectibles = [new Collectible(this.turkey.worldX + 160, GROUND_Y - 78, 'corn')];
      this.score = 640;
      this.ui.showPlaying();
      this.ui.updateHud({
        stageName: 'STAGE 1 · AUTUMN FARMYARD',
        score: 640,
        distanceM: 158,
        goalM: GOAL_DISTANCE_M,
        stamina: 82,
        lives: 3,
      });
      this.showBanner('SPOTLIGHT! PRESS [E] TO HIDE IN THE HAYSTACK!', 5);
      this.draw(0.016);
      return;
    }

    if (scene === 'kitchen') {
      this.mode = 'playing';
      this.turkey.worldX = 14800;
      this.turkey.y = GROUND_Y - 95;
      this.turkey.dashTimer = 0.16;
      this.cameraX = this.turkey.worldX - 430;
      this.farmer.worldX = this.turkey.worldX - 245;
      this.farmer.alert = true;
      this.ovens = [new OvenHazard(this.turkey.worldX + 145), new OvenHazard(this.turkey.worldX + 580)];
      this.knives = [
        new CarvingKnife(this.turkey.worldX + 320, GROUND_Y - 145, -480),
        new CarvingKnife(this.turkey.worldX + 480, GROUND_Y - 75, -520),
      ];
      this.hideSpots = [new HideSpot(this.turkey.worldX + 420, 'barrel')];
      this.collectibles = [new Collectible(this.turkey.worldX + 240, GROUND_Y - 140, 'pie')];
      this.score = 2480;
      this.ui.showPlaying();
      this.ui.updateHud({
        stageName: 'STAGE 3 · KITCHEN GAUNTLET',
        score: 2480,
        distanceM: 803,
        goalM: GOAL_DISTANCE_M,
        stamina: 68,
        lives: 2,
      });
      this.showBanner('KITCHEN GAUNTLET! DODGE THE 450°F OVEN & CARVING KNIVES!', 5);
      this.draw(0.016);
      return;
    }

    if (scene === 'escaped') {
      this.turkey.worldX = 18500;
      this.score = 3250;
      this.knivesDodged = 14;
      this.bestScore = 3250;
      this.finishRun('escaped', GOAL_DISTANCE_M);
      this.draw(0.016);
    }
  }
}
