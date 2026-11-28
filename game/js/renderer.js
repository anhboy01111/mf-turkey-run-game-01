import { CANVAS_HEIGHT, CANVAS_WIDTH, GROUND_Y } from './constants.js';

export class GameRenderer {
  constructor(ctx) {
    this.ctx = ctx;
    this.shakeTime = 0;
  }

  triggerShake(duration = 0.25) {
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  render(state, dt) {
    const ctx = this.ctx;
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);

    ctx.save();
    if (this.shakeTime > 0) {
      const mag = 9 * (this.shakeTime / 0.25);
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    const { cameraX, stage, turkey, farmer, ovens, knives, hideSpots, collectibles, particles, popups, time } = state;

    this.drawBackground(cameraX, stage, time);
    this.drawGround(cameraX, stage);

    for (const spot of hideSpots) {
      this.drawHideSpot(spot, cameraX, turkey);
    }

    for (const oven of ovens) {
      this.drawOven(oven, cameraX, time);
    }

    for (const item of collectibles) {
      if (!item.collected) this.drawCollectible(item, cameraX, time);
    }

    this.drawFarmer(farmer, cameraX, turkey, time);
    this.drawTurkey(turkey, cameraX, time);

    for (const knife of knives) {
      this.drawKnife(knife, cameraX);
    }

    this.drawParticles(particles, cameraX);
    this.drawPopups(popups, cameraX);

    ctx.restore();
  }

  drawBackground(cameraX, stage, time) {
    const ctx = this.ctx;
    const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    grad.addColorStop(0, stage.skyTop);
    grad.addColorStop(1, stage.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, GROUND_Y);

    // Harvest sun / kitchen glow
    ctx.save();
    ctx.fillStyle = stage.id === 'kitchen' ? 'rgba(239, 68, 68, 0.22)' : 'rgba(251, 191, 36, 0.26)';
    ctx.beginPath();
    ctx.arc(980, 155, 95, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = stage.id === 'kitchen' ? 'rgba(251, 146, 60, 0.5)' : 'rgba(253, 224, 71, 0.65)';
    ctx.beginPath();
    ctx.arc(980, 155, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Parallax hills / barn silhouettes
    ctx.fillStyle = stage.id === 'kitchen' ? 'rgba(41, 37, 36, 0.65)' : 'rgba(69, 26, 3, 0.45)';
    for (let i = -1; i < 6; i += 1) {
      const hillX = ((i * 340 - cameraX * 0.22) % (340 * 6)) - 220;
      ctx.beginPath();
      ctx.moveTo(hillX, GROUND_Y);
      ctx.quadraticCurveTo(hillX + 170, GROUND_Y - 145, hillX + 340, GROUND_Y);
      ctx.closePath();
      ctx.fill();
    }

    // Stage props: fence posts or kitchen tiles/shelves
    if (stage.id === 'kitchen') {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 2;
      const offset = -(cameraX * 0.55) % 80;
      for (let x = offset; x < CANVAS_WIDTH; x += 80) {
        ctx.beginPath();
        ctx.moveTo(x, 220);
        ctx.lineTo(x, GROUND_Y);
        ctx.stroke();
      }
    } else {
      const postOffset = -(cameraX * 0.6) % 140;
      ctx.fillStyle = '#5c2d16';
      ctx.fillRect(0, GROUND_Y - 52, CANVAS_WIDTH, 8);
      ctx.fillRect(0, GROUND_Y - 26, CANVAS_WIDTH, 8);
      for (let x = postOffset; x < CANVAS_WIDTH + 140; x += 140) {
        ctx.fillStyle = '#451a03';
        ctx.fillRect(x, GROUND_Y - 68, 16, 68);
      }
    }

    // Floating autumn leaves
    ctx.fillStyle = 'rgba(245, 158, 11, 0.6)';
    for (let i = 0; i < 12; i += 1) {
      const lx = ((i * 130 + time * 45 - cameraX * 0.35) % (CANVAS_WIDTH + 80) + (CANVAS_WIDTH + 80)) % (CANVAS_WIDTH + 80) - 40;
      const ly = 90 + Math.sin(time * 1.5 + i) * 60 + (i % 4) * 85;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(time + i);
      ctx.fillRect(-5, -3, 10, 6);
      ctx.restore();
    }
  }

  drawGround(cameraX, stage) {
    const ctx = this.ctx;
    const grad = ctx.createLinearGradient(0, GROUND_Y, 0, CANVAS_HEIGHT);
    grad.addColorStop(0, stage.groundTop);
    grad.addColorStop(1, stage.groundBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, GROUND_Y, CANVAS_WIDTH, CANVAS_HEIGHT - GROUND_Y);

    ctx.fillStyle = stage.id === 'kitchen' ? '#a8a29e' : '#d97706';
    ctx.fillRect(0, GROUND_Y, CANVAS_WIDTH, 6);

    const tileOffset = -(cameraX % 96);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
    for (let x = tileOffset; x < CANVAS_WIDTH; x += 96) {
      ctx.fillRect(x, GROUND_Y + 22, 46, 8);
    }
  }

  drawHideSpot(spot, cameraX, turkey) {
    const ctx = this.ctx;
    const sx = spot.worldX - cameraX;
    if (sx < -120 || sx > CANVAS_WIDTH + 120) return;

    ctx.save();
    ctx.translate(sx, GROUND_Y);

    if (spot.kind === 'barrel') {
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.roundRect(-30, -68, 60, 68, 10);
      ctx.fill();
      ctx.fillStyle = '#451a03';
      ctx.fillRect(-31, -54, 62, 7);
      ctx.fillRect(-31, -22, 62, 7);
    } else {
      // Golden haystack bale
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.roundRect(-38, -62, 76, 62, 16);
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.roundRect(-32, -56, 64, 18, 10);
      ctx.fill();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2;
      ctx.strokeRect(-22, -40, 44, 24);
    }

    if (turkey.nearHideSpot === spot && !turkey.hidden) {
      ctx.fillStyle = 'rgba(28, 16, 8, 0.88)';
      ctx.beginPath();
      ctx.roundRect(-36, -98, 72, 24, 8);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('[E] HIDE', 0, -82);
    }
    ctx.restore();
  }

  drawOven(oven, cameraX, time) {
    const ctx = this.ctx;
    const sx = oven.worldX - cameraX;
    if (sx < -140 || sx > CANVAS_WIDTH + 140) return;

    const pulse = 0.75 + Math.sin(time * 9 + oven.phase) * 0.25;
    ctx.save();
    ctx.translate(sx, GROUND_Y);

    // Heat aura
    ctx.fillStyle = `rgba(239, 68, 68, ${0.18 * pulse})`;
    ctx.beginPath();
    ctx.arc(0, -45, 68, 0, Math.PI * 2);
    ctx.fill();

    // Oven body
    ctx.fillStyle = '#292524';
    ctx.beginPath();
    ctx.roundRect(-37, -86, 74, 86, 8);
    ctx.fill();
    ctx.strokeStyle = '#78716c';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Glowing fire window
    const fireGrad = ctx.createLinearGradient(0, -64, 0, -16);
    fireGrad.addColorStop(0, '#fef08a');
    fireGrad.addColorStop(0.5, '#f97316');
    fireGrad.addColorStop(1, '#dc2626');
    ctx.fillStyle = fireGrad;
    ctx.beginPath();
    ctx.roundRect(-25, -62, 50, 42, 6);
    ctx.fill();

    // Oven grill bars
    ctx.strokeStyle = 'rgba(28, 25, 23, 0.75)';
    ctx.lineWidth = 3;
    for (let x = -15; x <= 15; x += 15) {
      ctx.beginPath();
      ctx.moveTo(x, -62);
      ctx.lineTo(x, -20);
      ctx.stroke();
    }

    // 450F badge
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.roundRect(-22, -82, 44, 15, 4);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('450°F', 0, -71);

    ctx.restore();
  }

  drawKnife(knife, cameraX) {
    const ctx = this.ctx;
    const sx = knife.worldX - cameraX;
    if (sx < -100 || sx > CANVAS_WIDTH + 100) return;

    ctx.save();
    ctx.translate(sx, knife.y);
    ctx.rotate(knife.angle);

    // Motion ring
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 1.4);
    ctx.stroke();

    // Steel blade
    ctx.fillStyle = '#e5e7eb';
    ctx.beginPath();
    ctx.moveTo(-8, -6);
    ctx.lineTo(28, -4);
    ctx.lineTo(32, 3);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f9fafb';
    ctx.fillRect(-4, -5, 28, 3);

    // Wooden handle
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.roundRect(-26, -5, 20, 10, 3);
    ctx.fill();

    ctx.restore();
  }

  drawCollectible(item, cameraX, time) {
    const ctx = this.ctx;
    const sx = item.worldX - cameraX;
    if (sx < -60 || sx > CANVAS_WIDTH + 60) return;

    const bob = Math.sin(time * 4 + item.bobPhase) * 6;
    ctx.save();
    ctx.translate(sx, item.y + bob);

    if (item.kind === 'pie') {
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Golden corn
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.ellipse(0, 0, 10, 16, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#16a34a';
      ctx.beginPath();
      ctx.ellipse(-6, 8, 5, 10, -0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawFarmer(farmer, cameraX, turkey, time) {
    const ctx = this.ctx;
    const sx = farmer.worldX - cameraX;
    if (sx < -220 || sx > CANVAS_WIDTH + 220) return;

    const stride = Math.sin(farmer.animTime * 11) * 8;
    ctx.save();
    ctx.translate(sx, GROUND_Y);

    // Searchlight cone
    ctx.save();
    const coneGrad = ctx.createLinearGradient(20, -68, 340, -10);
    coneGrad.addColorStop(0, farmer.alert ? 'rgba(239, 68, 68, 0.32)' : 'rgba(253, 224, 71, 0.24)');
    coneGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(22, -68);
    ctx.lineTo(350, -135 + Math.sin(farmer.searchPhase) * 28);
    ctx.lineTo(350, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Boots & overalls
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(-16 + stride * 0.5, -18, 12, 18);
    ctx.fillRect(4 - stride * 0.5, -18, 12, 18);

    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.roundRect(-22, -74, 44, 58, 10);
    ctx.fill();

    // Plaid shirt shoulders
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.roundRect(-24, -84, 48, 22, 8);
    ctx.fill();

    // Head & angry brow
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.arc(0, -98, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(2, -105);
    ctx.lineTo(13, -100);
    ctx.stroke();

    // Straw hat
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.ellipse(0, -113, 28, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.roundRect(-16, -130, 32, 18, 6);
    ctx.fill();

    // Pitchfork
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(14, -55);
    ctx.lineTo(54, -95 + Math.sin(time * 8) * 4);
    ctx.stroke();
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(54, -95);
    ctx.lineTo(66, -106);
    ctx.moveTo(49, -101);
    ctx.lineTo(61, -112);
    ctx.moveTo(59, -89);
    ctx.lineTo(71, -100);
    ctx.stroke();

    // Alert badge
    if (farmer.alert || !turkey.hidden) {
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(0, -150, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '900 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', 0, -144);
    }

    ctx.restore();
  }

  drawTurkey(turkey, cameraX, time) {
    const ctx = this.ctx;
    const sx = turkey.worldX - cameraX;

    if (turkey.invulnTimer > 0 && Math.floor(turkey.invulnTimer * 16) % 2 === 0) {
      ctx.save();
      ctx.globalAlpha = 0.45;
      this.drawTurkeySprite(turkey, sx, time);
      ctx.restore();
      return;
    }
    this.drawTurkeySprite(turkey, sx, time);
  }

  drawTurkeySprite(turkey, sx, time) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(sx, turkey.y);
    if (turkey.hidden) {
      ctx.globalAlpha = 0.38;
      ctx.scale(0.82, 0.72);
    } else {
      ctx.scale(turkey.facing, 1);
    }

    const bob = turkey.grounded ? Math.abs(Math.sin(turkey.animTime * 14)) * 4 : 0;

    // Dash trail
    if (turkey.dashTimer > 0) {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.35)';
      ctx.beginPath();
      ctx.ellipse(-28, -26, 26, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tail feathers fan
    const featherColors = ['#dc2626', '#ea580c', '#f59e0b', '#eab308', '#b45309'];
    for (let i = 0; i < 5; i += 1) {
      ctx.save();
      ctx.translate(-14, -26 - bob);
      ctx.rotate(-0.9 + i * 0.28);
      ctx.fillStyle = featherColors[i];
      ctx.beginPath();
      ctx.ellipse(-16, 0, 18, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Legs
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    const legSwing = Math.sin(turkey.animTime * 16) * 8;
    ctx.beginPath();
    ctx.moveTo(-4, -14);
    ctx.lineTo(-4 + legSwing, 0);
    ctx.moveTo(6, -14);
    ctx.lineTo(6 - legSwing, 0);
    ctx.stroke();

    // Body
    ctx.fillStyle = '#7c2d12';
    ctx.beginPath();
    ctx.ellipse(0, -24 - bob, 22, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wing
    const flap = turkey.grounded ? Math.sin(time * 10) * 0.15 : Math.sin(time * 24) * 0.6;
    ctx.save();
    ctx.translate(0, -25 - bob);
    ctx.rotate(flap);
    ctx.fillStyle = '#9a3412';
    ctx.beginPath();
    ctx.ellipse(-2, 2, 13, 8, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Head & neck
    ctx.fillStyle = '#7c2d12';
    ctx.beginPath();
    ctx.arc(16, -42 - bob, 12, 0, Math.PI * 2);
    ctx.fill();

    // Red wattle
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.ellipse(22, -33 - bob, 4, 7, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Beak
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(26, -44 - bob);
    ctx.lineTo(37, -40 - bob);
    ctx.lineTo(26, -37 - bob);
    ctx.closePath();
    ctx.fill();

    // Eye
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(19, -45 - bob, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(20.5, -45 - bob, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawParticles(particles, cameraX) {
    const ctx = this.ctx;
    for (const p of particles.items) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.worldX - cameraX, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawPopups(popups, cameraX) {
    const ctx = this.ctx;
    ctx.save();
    ctx.font = '800 18px sans-serif';
    ctx.textAlign = 'center';
    for (const pop of popups) {
      ctx.globalAlpha = Math.max(0, pop.life);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.worldX - cameraX, pop.y);
    }
    ctx.restore();
  }
}
