'use strict';
/* --- музыка (процедурная, только после нажатия) --- */
let musicOn=false,musicTimer=null,musicStep=0;
try{musicOn=localStorage.getItem('ef_music')==='1'}catch(e){}
function toggleMusic(force){
 musicOn=force!==undefined?force:!musicOn;
 try{localStorage.setItem('ef_music',musicOn?'1':'0')}catch(e){}
 const btn=$('btnMusic');if(btn)btn.textContent=musicOn?'🎵 Музыка: вкл':'🎵 Музыка: выкл';
 if(musicTimer){clearInterval(musicTimer);musicTimer=null}
 if(!musicOn)return;
 // марш: бас + мелодия, тихо
 const bass=[98,98,147,98,110,110,165,110],mel=[392,440,494,587,494,440,392,330,349,392,440,523,440,392,330,294];
 const play=()=>{
  if(!musicOn)return;
  beep(bass[musicStep%8],0.42,'triangle',0.035);
  beep(mel[musicStep%16],0.30,'square',0.016);
  if(musicStep%4===2)beep(196,0.2,'sine',0.025);
  musicStep++;
 };
 play();musicTimer=setInterval(play,430);
}
