const $=id=>document.getElementById(id), slides=window.ATLAS_DATA, refs=window.ATLAS_REFS;
const icons={grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',expand:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5"/>',play:'<path fill="currentColor" stroke="none" d="M6 3l15 9-15 9z"/>',pause:'<path fill="currentColor" stroke="none" d="M5 3h5v18H5zm9 0h5v18h-5z"/>',restart:'<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7"/>',book:'<path d="M12 6C9 3 5 3 2 4v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-3-1-7-1-10 2zm0 0v15"/>',prev:'<path d="m14 5-7 7 7 7"/>',next:'<path d="m9 5 7 7-7 7"/>',minus:'<path d="M5 12h14"/>',plus:'<path d="M5 12h14m-7-7v14"/>',orbit:'<ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(-28 12 12)"/><circle cx="12" cy="12" r="2"/>',focus:'<path d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5"/><circle cx="12" cy="12" r="3"/>',tag:'<path d="M3 3h8l10 10-8 8L3 11z"/><circle cx="7.5" cy="7.5" r=".8"/>',close:'<path d="m5 5 14 14M19 5 5 19"/>'};
const svg=name=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+icons[name]+'</svg>';
document.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=svg(el.dataset.i));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const modeHelp=slides.map(s=>s[13]);
let current=0,t=0,alt=false,playing=false,previousFrame=0,animateModel=null,view=null,shownPhase=-1,lastInfo='',duration=15,req=0;
const hashIndex=()=>{const m=location.hash.match(/^#escena-(\d{1,2})$/);return m&&+m[1]>=1&&+m[1]<=10?+m[1]-1:0};
const showError=()=>{const e=$('error');e.hidden=false;e.innerHTML='El navegador no pudo dibujar este modelo 3D. Prueba en una pestaña con WebGL habilitado. <a href="investigacion.pdf" target="_blank" rel="noopener">Abrir investigación en PDF</a>.'};
try {view=new AtlasViewport($('surface'),$('labels'))} catch(err){console.error(err);showError()}
function modelFrame(){if(animateModel){animateModel(t,alt);view.render()}}
function playState(){
  $('play').querySelector('i').innerHTML=svg(playing?'pause':t>=1?'restart':'play');
  $('play').querySelector('span').textContent=playing?'Pausar':t>=1?'Repetir':'Reproducir';
}

function timeline(){
  const d=slides[current];let phase=0;for(let i=1;i<d[6].length;i++)if(t+1e-8>=d[6][i])phase=i;
  const info=alt&&current===8?modeHelp[current]:d[7][phase];
  if(phase!==shownPhase||info!==lastInfo){
    $('phaseTitle').textContent=d[5][phase];$('phaseCount').textContent=pad(phase+1)+' / '+pad(d[5].length);$('phaseText').textContent=info;
    [...$('phases').children].forEach((b,i)=>b.setAttribute('aria-current',String(i===phase)));shownPhase=phase;lastInfo=info;
  }

  $('time').value=Math.round(t*1000);$('seconds').textContent='0:'+pad(Math.min(duration,Math.floor(t*duration+.0001)));
  $('time').setAttribute('aria-valuetext',Math.round(t*100)+' %, '+d[5][phase]);
}
function pause(){playing=false;cancelAnimationFrame(req);previousFrame=0;playState()}
function seek(v){pause();t=Math.max(0,Math.min(1,v));modelFrame();timeline();playState()}
function advance(ts){
  if(!playing)return;if(previousFrame)t=Math.min(1,t+Math.min(.14,(ts-previousFrame)/1000)/duration);
  previousFrame=ts;modelFrame();timeline();
  if(t===1){pause();return}req=requestAnimationFrame(advance);
}
function togglePlay(){if(!animateModel)return;if(playing){pause();return}if(t>=1)t=0;playing=true;previousFrame=0;playState();req=requestAnimationFrame(advance)}
function renderSlide(index){
  pause();current=index;t=0;alt=false;shownPhase=-1;lastInfo='';
  const d=slides[index];duration=[15,15,16,13,16,14,17,17,16,18][index];
  $('num').textContent=pad(index+1);$('subtitle').textContent=d[1];$('title').textContent=d[0];document.title=d[0]+' · Atlas digestivo | CHOMPIS';$('intro').textContent=d[2];$('scale').textContent=d[3];$('altLabel').textContent=d[4];$('alt').setAttribute('aria-checked','false');
  $('qual').textContent='Modelo didáctico';
  $('prev').disabled=!index;$('next').querySelector('span').textContent=index===9?'Ver índice':'Siguiente';
  $('slideCount').textContent=pad(index+1)+' / 10';
  $('phases').replaceChildren(...d[5].map((name,i)=>{const b=document.createElement('button');b.title=name;b.setAttribute('aria-label','Ir a la fase '+name);b.onclick=()=>seek(d[6][i]);return b}));
  [...$('steps').children].forEach((b,i)=>i===index?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'));
  animateModel=null;if(view){view.clear();try{const build=[0,1,6,7].includes(index)?window.macroScene:window.microScene;animateModel=build(index+1,view.kit());modelFrame();$('error').hidden=true}catch(err){console.error(err);showError()}}
  for(const id of ['play','restart','time','alt'])$(id).disabled=!animateModel;
  timeline();playState();
}
function go(n){
  if(n<0||n>=slides.length)return;if($('panel').open)$('panel').close();
  if(hashIndex()!==n||!location.hash)location.hash='escena-'+(n+1);else renderSlide(n);
}
function openDialog(kicker,html){pause();$('dialogKicker').textContent=kicker;$('panelBody').innerHTML=html;$('panel').showModal();$('panel').scrollTop=0}
const readLinks='<p class="panellinks"><a href="investigacion.pdf" target="_blank" rel="noopener">Investigación en PDF</a></p>';
function openIndex(){
  openDialog('CHOMPIS · EQUIPO 5','<h2 class="dialogtitle">Índice de la presentación</h2><ol class="indexlist">'+slides.map((d,i)=>'<li><button data-slide="'+i+'" aria-current="'+(current===i)+'"><span>'+pad(i+1)+'</span>'+esc(d[0])+'</button></li>').join('')+'</ol>'+readLinks);
  $('panelBody').querySelectorAll('[data-slide]').forEach(b=>b.onclick=()=>go(+b.dataset.slide));
}
function study(){
  const d=slides[current];openDialog('INVESTIGACIÓN · '+pad(current+1)+' / 10','<div class="reading"><h2 class="dialogtitle">'+esc(d[8])+'</h2><p>'+esc(d[9])+'</p><h3>'+esc(d[10])+'</h3><p>'+esc(d[11])+'</p><h3>Qué comparar en el modelo</h3><p>'+esc(modeHelp[current])+'</p><details><summary>Fuentes de esta diapositiva</summary><ul>'+d[12].map(id=>'<li><a href="'+esc(refs[id][1])+'" target="_blank" rel="noopener">'+esc(refs[id][0])+'</a></li>').join('')+'</ul></details>'+readLinks+'</div>');
}
$('steps').replaceChildren(...slides.map((d,i)=>{const b=document.createElement('button');b.title=d[0];b.setAttribute('aria-label','Diapositiva '+(i+1)+', '+d[0]);b.onclick=()=>go(i);return b}));
$('prev').onclick=()=>go(current-1);$('next').onclick=()=>current===9?openIndex():go(current+1);
$('index').onclick=openIndex;$('study').onclick=study;$('close').onclick=()=>$('panel').close();
$('panel').onclick=e=>{if(e.target===$('panel')){const r=$('panel').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('panel').close()}};
$('play').onclick=togglePlay;$('restart').onclick=()=>seek(0);$('time').oninput=e=>seek(+e.target.value/1000);
$('alt').onclick=()=>{alt=!alt;$('alt').setAttribute('aria-checked',String(alt));timeline();modelFrame()};
$('zoomout').onclick=()=>view?.changeZoom(.86);$('zoomin').onclick=()=>view?.changeZoom(1.16);$('turn').onclick=()=>view?.rotate(-38,0);
$('resetcam').onclick=()=>{if(view){view.reset();view.render()}};
$('tags').onclick=()=>{if(!view)return;view.labelsOn=!view.labelsOn;$('tags').setAttribute('aria-pressed',String(view.labelsOn));$('labels').hidden=!view.labelsOn;view.render()};
$('present').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('present').title='Usa la opción Pantalla completa de tu navegador'}};
document.addEventListener('fullscreenchange',()=>{$('present').querySelector('span').textContent=document.fullscreenElement?'Salir de pantalla completa':'Pantalla completa'});
document.addEventListener('keydown',e=>{if($('panel').open||e.altKey||e.ctrlKey||e.metaKey||e.target.tagName==='INPUT')return;
  if(e.key==='ArrowRight'){e.preventDefault();go(current+1)}else if(e.key==='ArrowLeft'){e.preventDefault();go(current-1)}else if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();togglePlay()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('hashchange',()=>{renderSlide(hashIndex());if(matchMedia('(max-width:700px)').matches)scrollTo(0,0)});
renderSlide(hashIndex());

