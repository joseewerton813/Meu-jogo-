//control.js
const keys = {
  a:{pressed:false},
  d:{pressed:false},
  w:{pressed:false},
  space:{pressed:false},
  mouseleft:{pressed:false}
};
window.keys = keys;

let jumppressed = false;
let jumppower = 15;
window.setjumppower = v => jumppower = v;

window.addEventListener("keydown",(e)=>{
  const k = e.key.toLowerCase();
  if(k==="a") keys.a.pressed=true;
  if(k==="d") keys.d.pressed=true;

  if(k==="w" || k===" "){
    if (window.player && !jumppressed && player.isOnGround(window.canvas)){
      player.jump(jumppower);
      jumppressed=true;
    }
  }
});
window.addEventListener("keyup",(e)=>{
  const k=e.key.toLowerCase();
  if(k==="a") keys.a.pressed=false;
  if(k==="d") keys.d.pressed=false;
  if(k==="w"||k===" ") jumppressed=false;
});

window.addEventListener("mousedown",(e)=>{
  if(e.button===0){
    keys.mouseleft.pressed=true;
    if(window.player) player.queueAttack();
  }
});
window.addEventListener("mouseup",(e)=>{
  if(e.button===0) keys.mouseleft.pressed=false;
});
