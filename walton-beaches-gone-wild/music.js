// The same audio element lives throughout the title, role changes and gameplay.
const audio=document.getElementById('soundtrack');
const toggle=document.getElementById('musicToggle');
let wanted=true,pending=false,playing=false,unavailable=false,hasStarted=false;
audio.volume=.72;
function sync(){
  playing=!audio.paused&&!audio.ended;
  toggle.classList.toggle('on',playing);
  toggle.setAttribute('aria-pressed',String(playing));
  toggle.textContent=unavailable?'♪ Music Unavailable':playing?'♪ Music On':wanted&&!hasStarted?'♪ Play Music':'♪ Music Off';
  toggle.setAttribute('aria-label',unavailable?'Music unavailable':playing?'Pause music':'Play music');
}
function start(){
  if(!wanted||pending||unavailable||!audio.paused)return;
  pending=true;
  const play=audio.play();
  if(play&&typeof play.then==='function')play.then(()=>{
    hasStarted=true;
    if(!wanted)audio.pause();
  }).catch(()=>{}).finally(()=>{pending=false;sync()});
  else{pending=false;sync()}
}
audio.addEventListener('playing',()=>{hasStarted=true;sync()});
audio.addEventListener('pause',sync);
audio.addEventListener('ended',sync);
audio.addEventListener('error',()=>{unavailable=true;sync()});
toggle.addEventListener('click',()=>{
  if(playing||pending){wanted=false;audio.pause();sync()}
  else{wanted=true;start();sync()}
});
function unlock(e){
  if(!e.isTrusted||e.target?.closest?.('#musicToggle'))return;
  if(wanted&&!playing)start();
}
document.addEventListener('click',unlock,{capture:true});
document.addEventListener('keydown',unlock,{capture:true});
document.addEventListener('pointerup',unlock,{capture:true});
sync();start();
