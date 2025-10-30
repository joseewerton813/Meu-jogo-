//app.js
window.canvas = document.querySelector("canvas");
window.ctx = canvas.getContext("2d", { alpha:false });
ctx.imageSmoothingEnabled = false;


// ===============================
// BACKGROUND
// ===============================
const background = new Background("./assets/background/placeholder.png");


// ===============================
// PLAYER SPRITES
// ===============================
const spritesDef = {
  idle: { src:"./assets/player/parado.png", totalSpriteFrames:1 },
  run:  { framesSrc:[
    "./assets/player/corrida 1.png","./assets/player/corrida 2.png","./assets/player/corrida 3.png",
    "./assets/player/corrida 4.png","./assets/player/corrida 5.png","./assets/player/corrida 6.png"
  ]},
  jump: { framesSrc:[
    "./assets/player/pulo 1.png","./assets/player/pulo 2.png","./assets/player/pulo 3.png"
  ]},
  attack1:{ framesSrc:[
    "./assets/player/ataque 1.png","./assets/player/ataque 2.png","./assets/player/ataque 3.png"
  ]},
  attack2:{ framesSrc:[
    "./assets/player/ataque 1.png","./assets/player/ataque 2.png","./assets/player/ataque 3.png"
  ]},
  attack3:{ framesSrc:[
    "./assets/player/ataque 1.png","./assets/player/ataque 2.png","./assets/player/ataque 3.png"
  ]},
};


// ===============================
// ENEMY SPRITES
// ===============================
const enemySprites = {
  idle:  { src:"./assets/inimigo/parado.png", totalSpriteFrames:1 },
  run:   { framesSrc:[
    "./assets/inimigo/corrida 1.png","./assets/inimigo/corrida 2.png","./assets/inimigo/corrida 3.png","./assets/inimigo/corrida 4.png"
  ]},
  attack:{ framesSrc:[
    "./assets/inimigo/ataque 1.png","./assets/inimigo/ataque 2.png","./assets/inimigo/ataque 3.png"
  ]},
  death: { framesSrc:[
    "./assets/inimigo/morte 1.png","./assets/inimigo/morte 2.png","./assets/inimigo/morte 3.png",
    "./assets/inimigo/morte 4.png","./assets/inimigo/morte 5.png","./assets/inimigo/morte 6.png"
  ]},
};


// ===============================
// INSTÂNCIAS
// ===============================
window.player = new Fighter({
  position:{ x:200, y: canvas.height - GROUND_OFFSET },
  scale:0.35,
  speed:220,
  sprites:spritesDef,
  life:100
});

let score=0;

function spawnEnemy(){
  const x = player.pos.x > canvas.width/2 ? 220 : (canvas.width-220);
  return new Enemy({
    position:{ x, y: canvas.height - GROUND_OFFSET },
    sprites: enemySprites,
    scale:0.35,
    speed:120,
    life:100
  });
}
window.enemy = spawnEnemy();

window.onEnemyKilled = () => {
  score++;
  window.enemy = spawnEnemy();
};


// ===============================
// LOOP
// ===============================
let last = performance.now();
function loop(now){
  requestAnimationFrame(loop);

  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;

  // se o player morreu, liga o gameOver
  if (!gameOver && player.life <= 0) {
    gameOver = true;
  }

  // UPDATE
  if (!gameOver) {
    player.update(dt, canvas, window.keys);
    enemy.update(dt, canvas, player);
  }

  // DRAW
  ctx.fillStyle = "black";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  background.update(ctx, canvas);

  player.draw(ctx);
  enemy.draw(ctx);

  // HUD
  ctx.fillStyle = "white";
  ctx.font = "16px monospace";
  ctx.fillText(`Score: ${score}`, 20, 24);

  // Tela de Fim de Jogo
  if (gameOver) {
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.font = "bold 48px sans-serif";
    ctx.fillText("FIM DE JOGO", canvas.width/2, canvas.height/2 - 20);

    ctx.font = "20px monospace";
    ctx.fillText("Pressione R para reiniciar", canvas.width/2, canvas.height/2 + 20);

    ctx.textAlign = "start"; // volta ao normal para outros textos
  }
}
requestAnimationFrame(loop);

requestAnimationFrame(loop);


let gameOver = false;

function resetGame(){
  score = 0;

  // recria player
  window.player = new Fighter({
    position:{ x:200, y: canvas.height - GROUND_OFFSET },
    scale:0.35, speed:220, sprites:spritesDef, life:100
  });

  // respawna inimigo
  window.enemy = spawnEnemy();

  gameOver = false;
}

// tecla R para reiniciar
window.addEventListener("keydown", (e)=>{
  if (gameOver && e.key.toLowerCase() === "r") {
    resetGame();
  }
});

