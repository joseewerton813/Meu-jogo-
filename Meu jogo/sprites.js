//sprites.js
const GRAVITY = 1000;
const GROUND_OFFSET = 60;
window.GRAVITY = GRAVITY;
window.GROUND_OFFSET = GROUND_OFFSET;


// ==========================================
// COLLISION
// ==========================================
function rectsIntersect(a,b){
  return a.x < b.x + b.w &&
         a.x + a.w > b.x &&
         a.y < b.y + b.h &&
         a.y + a.h > b.y;
}
window.rectsIntersect = rectsIntersect;


// ==========================================
// ANIMATION
// ==========================================
class Animation {
  constructor({ src, frames, framesSrc, fps=10, loop=true }){
    this.fps=fps; this.loop=loop;
    this.time=0; this.index=0; this.ready=false;

    this.usesList = Array.isArray(framesSrc) && framesSrc.length>0;

    if (this.usesList){
      this.images = framesSrc.map(p=>{
        const im=new Image(); im.src=p; return im;
      });
      Promise.all(this.images.map(im=>new Promise(r=>im.onload=r))).then(()=>{
        this.frameW=this.images[0].naturalWidth;
        this.frameH=this.images[0].naturalHeight;
        this.frames=this.images.length;
        this.ready=true;
      });
    } else {
      this.sheet=new Image(); this.sheet.src=src;
      this.frames = frames || 1;
      this.sheet.onload=()=>{
        this.frameW=Math.floor(this.sheet.naturalWidth/this.frames);
        this.frameH=this.sheet.naturalHeight;
        this.ready=true;
      };
    }
  }
  reset(){ this.time=0; this.index=0; }
  update(dt){
    if(!this.ready) return;
    this.time += dt;
    const frameDur = 1/this.fps;
    while(this.time>=frameDur){
      this.time -= frameDur;
      this.index++;
      if(this.index>=this.frames){
        this.index = this.loop ? 0 : this.frames-1;
      }
    }
  }
  draw(ctx, x, y, scale=1, flip=false){
    const fw=this.frameW||64, fh=this.frameH||96;
    const dw=Math.floor(fw*scale), dh=Math.floor(fh*scale);

    ctx.save();
    if(flip){ ctx.scale(-1,1); x = -x; }
    const dx = Math.floor(x - dw/2);
    const dy = Math.floor(y - dh);

    if(this.ready){
      if(this.usesList){
        ctx.drawImage(this.images[this.index], dx, dy, dw, dh);
      } else {
        const sx=this.index*fw;
        ctx.drawImage(this.sheet, sx,0,fw,fh, dx,dy,dw,dh);
      }
    } else {
      ctx.fillStyle="#555";
      ctx.fillRect(dx,dy,dw,dh);
    }
    ctx.restore();
    return {dw,dh};
  }
}
window.Animation = Animation;


// ==========================================
// BACKGROUND
// ==========================================
class Background {
  constructor(src){
    this.image = new Image();
    this.image.src = src;
  }
  update(ctx, canvas){
    if(!this.image.complete){
      ctx.fillStyle="#111";
      ctx.fillRect(0,0,canvas.width,canvas.height);
      return;
    }
    ctx.drawImage(this.image,0,0,canvas.width,canvas.height);
  }
}
window.Background = Background;


// ==========================================
// PLAYER
// ==========================================
class Fighter {
  constructor({ position, scale=0.35, speed=220, sprites, life=100 }){
    this.pos={...position};
    this.vel={x:0,y:0};
    this.scale=scale;
    this.speed=speed;
    this.facingRight=true;

    this.life=life;
    this.maxLife=life;

    this.attackDamage=15;
    this.attackRange=60;

    this.hasHit=false;

    this.anim={
      idle: new Animation({ src:sprites.idle.src, frames:sprites.idle.totalSpriteFrames, fps:10 }),
      run:  new Animation({ framesSrc:sprites.run.framesSrc, fps:12 }),
      jump: new Animation({ framesSrc:sprites.jump.framesSrc, fps:12 }),
      fall: new Animation({ framesSrc:sprites.jump.framesSrc, fps:12 }),
      atk1: new Animation({ framesSrc:sprites.attack1.framesSrc, fps:14, loop:false }),
      atk2: new Animation({ framesSrc:sprites.attack2.framesSrc, fps:16, loop:false }),
      atk3: new Animation({ framesSrc:sprites.attack3.framesSrc, fps:18, loop:false }),
    };
    this.state="idle";
    this.current=this.anim.idle;

    this.comboIndex=0;
    this.comboTimer=0;
    this.comboWindow=0.28;
  }

  isOnGround(canvas){ return this.pos.y >= canvas.height - GROUND_OFFSET; }

  setState(s){
    if(this.state===s) return;
    this.state=s;
    this.current=this.anim[s];
    this.current.reset();
    if(s.startsWith("atk")) this.hasHit=false;
  }
  jump(pow=15){
    this.vel.y = -pow*35;
    this.setState("jump");
  }
  queueAttack(){
    if(this.state.startsWith("atk")){
      this.comboTimer=this.comboWindow;
      return;
    }
    this.comboIndex=0;
    this.comboTimer=this.comboWindow;
    this.setState("atk1");
  }
  takeDamage(d){ this.life=Math.max(0,this.life-d); }

  getHurtbox(){
    const w=(this.current.frameW||64)*this.scale*0.32;
    const h=(this.current.frameH||96)*this.scale*0.60;
    return { x:this.pos.x-w/2, y:this.pos.y-h, w, h };
  }
  getAttackBox(){
    const w=this.attackRange;
    const h=(this.current.frameH||96)*this.scale*0.38;
    const x=this.facingRight ? this.pos.x+6 : this.pos.x-w-6;
    const y=this.pos.y-h-6;
    return { x,y,w,h };
  }

  update(dt, canvas, input){
    const L=input?.a?.pressed;
    const R=input?.d?.pressed;

    this.vel.x=0;
    if(!this.state.startsWith("atk")){
      if(L){this.vel.x=-this.speed;this.facingRight=false;}
      if(R){this.vel.x= this.speed;this.facingRight=true;}
    } else {
      if(!this.hasHit && this.current.index>=1 && this.current.index<=2 && window.enemy){
        if(rectsIntersect(this.getAttackBox(), enemy.getHurtbox())){
          enemy.takeDamage(this.attackDamage);
          this.hasHit=true;
        }
      }
    }

    this.vel.y += GRAVITY*dt;
    this.pos.x += this.vel.x*dt;
    this.pos.y += this.vel.y*dt;

    const g = canvas.height-GROUND_OFFSET;
    if(this.pos.y>g){ this.pos.y=g; this.vel.y=0; }

    if(this.state.startsWith("atk")){
      this.comboTimer-=dt;
      const finished = this.current.ready && !this.current.loop && this.current.index===this.current.frames-1;
      if(finished){
        if(this.comboTimer>0 && this.comboIndex<2){
          this.comboIndex++;
          this.setState(["atk1","atk2","atk3"][this.comboIndex]);
        } else {
          this.comboIndex=0;
          if(!this.isOnGround(canvas))
            this.setState(this.vel.y>0?"fall":"jump");
          else if(Math.abs(this.vel.x)>1)
            this.setState("run");
          else
            this.setState("idle");
        }
      }
    } else {
      if(!this.isOnGround(canvas))
        this.setState(this.vel.y>0?"fall":"jump");
      else if(Math.abs(this.vel.x)>1)
        this.setState("run");
      else if(this.state!=="idle")
        this.setState("idle");
    }

    this.current.update(dt);
  }

  drawHealthBar(ctx, sz){
    const dh = sz?.dh || (this.current.frameH||96)*this.scale;
    const headY = this.pos.y - dh;
    const bw=80, bh=6, margin=10;
    const x=this.pos.x - bw/2;
    const y=headY - margin;
    ctx.fillStyle="#700"; ctx.fillRect(x,y,bw,bh);
    ctx.fillStyle="#0f0"; ctx.fillRect(x,y,(this.life/this.maxLife)*bw,bh);
    ctx.strokeStyle="#000"; ctx.strokeRect(x,y,bw,bh);
  }

  draw(ctx){
    const sz=this.current.draw(ctx, this.pos.x, this.pos.y, this.scale, !this.facingRight);
    this.drawHealthBar(ctx, sz);
  }
}
window.Fighter = Fighter;
