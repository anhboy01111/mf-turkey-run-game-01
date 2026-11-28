import { GROUND_Y, PHYSICS } from './constants.js';

export class TurkeyPlayer {
  constructor() {
    this.reset();
  }

  reset() {
    this.worldX = 340;
    this.y = GROUND_Y;
    this.vy = 0;
    this.vx = 0;
    this.width = 56;
    this.height = 54;
    this.grounded = true;
    this.flapsLeft = 1;
    this.facing = 1;
    this.stamina = 100;
    this.dashTimer = 0;
    this.invulnTimer = 0;
    this.hidden = false;
    this.hideSpot = null;
    this.lives = 3;
    this.animTime = 0;
  }

  update(dt, input, hideSpots) {
    this.animTime += dt;
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);

    if (this.hidden) {
      this.vx = 0;
      this.vy = 0;
      this.stamina = Math.min(100, this.stamina + PHYSICS.staminaRegen * 1.4 * dt);
      if (this.hideSpot) {
        this.worldX = this.hideSpot.worldX;
        this.y = GROUND_Y;
      }
      return;
    }

    if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dt);
      this.vx = this.facing * PHYSICS.dashSpeed;
    } else {
      let dir = 0;
      if (input.left) dir -= 1;
      if (input.right) dir += 1;
      if (dir !== 0) this.facing = dir;
      this.vx = dir * PHYSICS.moveSpeed;
      this.stamina = Math.min(100, this.stamina + PHYSICS.staminaRegen * dt);
    }

    this.worldX = Math.max(80, this.worldX + this.vx * dt);
    this.vy += PHYSICS.gravity * dt;
    this.y += this.vy * dt;

    if (this.y >= GROUND_Y) {
      this.y = GROUND_Y;
      this.vy = 0;
      this.grounded = true;
      this.flapsLeft = 1;
    } else {
      this.grounded = false;
    }

    this.nearHideSpot = null;
    for (const spot of hideSpots) {
      if (Math.abs(spot.worldX - this.worldX) < 58 && this.grounded) {
        this.nearHideSpot = spot;
        break;
      }
    }
  }

  jump(sound) {
    if (this.hidden) return false;
    if (this.grounded) {
      this.vy = PHYSICS.jumpVelocity;
      this.grounded = false;
      sound.playJump();
      return true;
    }
    if (this.flapsLeft > 0) {
      this.vy = PHYSICS.flapVelocity;
      this.flapsLeft -= 1;
      sound.playJump();
      return true;
    }
    return false;
  }

  dash(sound) {
    if (this.hidden || this.dashTimer > 0 || this.stamina < PHYSICS.dashCost) return false;
    this.stamina -= PHYSICS.dashCost;
    this.dashTimer = PHYSICS.dashDuration;
    this.vy = Math.min(this.vy, -80);
    sound.playDash();
    return true;
  }

  toggleHide(sound) {
    if (this.hidden) {
      this.hidden = false;
      this.hideSpot = null;
      sound.playHide();
      return true;
    }
    if (this.nearHideSpot) {
      this.hidden = true;
      this.hideSpot = this.nearHideSpot;
      this.worldX = this.hideSpot.worldX;
      sound.playHide();
      return true;
    }
    return false;
  }
}

export class FarmerChaser {
  constructor() {
    this.reset();
  }

  reset() {
    this.worldX = 80;
    this.y = GROUND_Y;
    this.alert = false;
    this.alertTimer = 0;
    this.searchPhase = 0;
    this.animTime = 0;
  }

  update(dt, turkey, stage, sound) {
    this.animTime += dt;
    this.searchPhase += dt * 2.2;
    const dist = turkey.worldX - this.worldX;
    const canSee = !turkey.hidden && dist < 560 && dist > -120;

    if (canSee && !this.alert) {
      this.alert = true;
      this.alertTimer = 1.6;
      sound.playAlert();
    } else if (turkey.hidden && dist > 90) {
      this.alert = false;
    }

    if (this.alertTimer > 0) this.alertTimer = Math.max(0, this.alertTimer - dt);

    const rubberBand = dist > 480 ? 1.32 : dist < 170 ? 0.92 : 1.0;
    const speed = turkey.hidden
      ? stage.farmerBaseSpeed * 0.42
      : stage.farmerBaseSpeed * (this.alert ? 1.12 : 0.88) * rubberBand;

    this.worldX += speed * dt;
    if (turkey.worldX - this.worldX > 640) {
      this.worldX = turkey.worldX - 640;
    }
  }
}

export class OvenHazard {
  constructor(worldX) {
    this.worldX = worldX;
    this.y = GROUND_Y;
    this.width = 74;
    this.height = 84;
    this.phase = Math.random() * Math.PI * 2;
  }
}

export class CarvingKnife {
  constructor(worldX, y, vx, vy = 0) {
    this.worldX = worldX;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.angle = 0;
    this.radius = 22;
    this.dodged = false;
  }

  update(dt) {
    this.worldX += this.vx * dt;
    this.y += this.vy * dt;
    this.angle += dt * 11;
  }
}

export class HideSpot {
  constructor(worldX, kind = 'hay') {
    this.worldX = worldX;
    this.y = GROUND_Y;
    this.kind = kind;
  }
}

export class Collectible {
  constructor(worldX, y, kind = 'corn') {
    this.worldX = worldX;
    this.y = y;
    this.kind = kind;
    this.collected = false;
    this.bobPhase = Math.random() * Math.PI * 2;
  }
}

export class ParticleSystem {
  constructor() {
    this.items = [];
  }

  emit(worldX, y, color, count = 8, speed = 180) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const mag = (0.35 + Math.random() * 0.85) * speed;
      this.items.push({
        worldX,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag - 60,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        size: 4 + Math.random() * 5,
        color,
      });
    }
  }

  update(dt) {
    for (let i = this.items.length - 1; i >= 0; i -= 1) {
      const p = this.items[i];
      p.worldX += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 420 * dt;
      p.life -= dt;
      if (p.life <= 0) this.items.splice(i, 1);
    }
  }
}
