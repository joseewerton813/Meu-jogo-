class Enemy {
  constructor({ position, sprites, scale = 0.35, speed = 120, life = 100 }) {

    this.pos = { ...position };
    this.vel = { x: 0, y: 0 };
    this.scale = scale;
    this.speed = speed;
    this.facingRight = false;

    this.life = life;
    this.maxLife = life;

    this.state = "idle";
    this.attackCooldown = 0;
    this.attackRange = 70;
    this.damage = 10;
    this.hitOnce = false;

    this.anim = {
      idle:   new Animation({ src: sprites.idle.src, frames: sprites.idle.totalSpriteFrames }),
      run:    new Animation({ framesSrc: sprites.run.framesSrc, fps: 12 }),
      attack: new Animation({ framesSrc: sprites.attack.framesSrc, fps: 12, loop: false }),
      death:  new Animation({ framesSrc: sprites.death.framesSrc, fps: 10, loop: false }),
    };

    this.current = this.anim.idle;
  }

  // HITBOX RECEBER DANO
  getHurtbox() {
    const w = this.current.frameW * this.scale * 0.50;
    const h = this.current.frameH * this.scale * 0.60;
    return { x: this.pos.x - w / 2, y: this.pos.y - h, w, h };
  }

  // HITBOX DE ATAQUE
  getAttackBox() {
    const w = 60;
    const h = this.current.frameH * this.scale * 0.35;
    const x = this.facingRight ? this.pos.x : this.pos.x - w;
    const y = this.pos.y - h;
    return { x, y, w, h };
  }

  setState(s) {
    if (this.state === s) return;
    this.state = s;
    this.current = this.anim[s];
    this.current.reset();
    if (s === "attack") this.hitOnce = false;
  }

  takeDamage(d) {
    this.life = Math.max(0, this.life - d);
    if (this.life === 0 && this.state !== "death") {
      this.setState("death");
    }
  }

  update(dt, canvas, player) {

    // MORTE
    if (this.state === "death") {
      this.current.update(dt);

      const ended = this.current.index === this.current.frames - 1;
      if (ended && window.onEnemyKilled) window.onEnemyKilled();
      return;
    }

    // DISTÂNCIA
    const dist = player.pos.x - this.pos.x;
    const dir = Math.sign(dist);
    this.facingRight = dir > 0;

    const touching = rectsIntersect(this.getHurtbox(), player.getHurtbox());
    const inRange = touching || Math.abs(dist) <= this.attackRange;


    // NÃO ATACANDO
    if (this.state !== "attack") {

      if (!inRange) {
        // PERSEGUIR
        this.vel.x = this.speed * dir;
        this.pos.x += this.vel.x * dt;
        this.setState("run");

        // impedir empurrar player
        if (touching) {
          this.pos.x -= this.vel.x * dt;
          this.vel.x = 0;
        }
      } else {
        // ENCOSTOU → ATACAR
        if (this.attackCooldown <= 0) {
          this.setState("attack");
          this.attackCooldown = 0.8;
        } else {
          this.vel.x = 0;
          this.setState("idle");
        }
      }
    }

    // ATACANDO
    else {
      const hitFrame = this.current.index === 2;
      if (!this.hitOnce && hitFrame) {
        if (rectsIntersect(this.getAttackBox(), player.getHurtbox())) {
          player.takeDamage(this.damage);
          this.hitOnce = true;
        }
      }

      const finished = this.current.index === this.current.frames - 1;
      if (finished) this.setState("idle");
    }


    // COOLDOWN
    this.attackCooldown -= dt;
    if (this.attackCooldown < 0) this.attackCooldown = 0;


    // FÍSICA
    this.vel.y += GRAVITY * dt;
    this.pos.y += this.vel.y * dt;

    const ground = canvas.height - GROUND_OFFSET;
    if (this.pos.y > ground) {
      this.pos.y = ground;
      this.vel.y = 0;
    }

    this.current.update(dt);
  }

  // ✅ BARRA DE VIDA
  drawHealthBar(ctx) {
    const headY = this.pos.y - (this.current.frameH * this.scale);
    const barWidth = 60;
    const barHeight = 6;
    const margin = 10;

    const x = this.pos.x - barWidth / 2;
    const y = headY - margin;

    ctx.fillStyle = "red";
    ctx.fillRect(x, y, barWidth, barHeight);

    ctx.fillStyle = "lime";
    ctx.fillRect(x, y, (this.life / this.maxLife) * barWidth, barHeight);

    ctx.strokeStyle = "black";
    ctx.strokeRect(x, y, barWidth, barHeight);
  }

  draw(ctx) {
    this.current.draw(ctx, this.pos.x, this.pos.y, this.scale, !this.facingRight);
    this.drawHealthBar(ctx); // ✅ desenhar barra
  }
}

window.Enemy = Enemy;
