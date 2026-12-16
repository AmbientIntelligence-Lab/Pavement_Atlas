// Remember choices even when the sibling scene is still lazy-loading.
const frames=[document.getElementById('avFrame'),document.getElementById('driveFrame')];
const vehicles=new Set(['waymo','cybercab','aurora','rivian','adas','lab']);
const requestedModel=new URLSearchParams(location.search).get('vehicle');
let currentVehicle=vehicles.has(requestedModel)?requestedModel:null;
function passVehicle(frame){
  if(currentVehicle&&frame?.contentWindow&&location.origin!=='null'){
    frame.contentWindow.postMessage({type:'atlas-vehicle',vehicle:currentVehicle},location.origin);
  }
}
for(const frame of frames){
  frame?.addEventListener('load',()=>passVehicle(frame));
  passVehicle(frame);
}
window.addEventListener('message',e=>{
 const sender=frames.find(f=>f?.contentWindow===e.source);
 if(!sender||e.origin!==location.origin)return;
 if(['atlas-viewer-height','atlas-driving-height'].includes(e.data?.type)&&Number.isFinite(e.data.height))
   sender.style.height=Math.min(4400,Math.max(680,e.data.height+8))+'px';
 if(e.data?.type==='atlas-vehicle'&&vehicles.has(e.data.vehicle)){
  currentVehicle=e.data.vehicle;
  frames.filter(f=>f!==sender).forEach(passVehicle);
 }
});
// Semantic access for dynamically rebuilt dataset tiles.
const enhance=()=>document.querySelectorAll('.clickable,.task-row,.geo-row').forEach(el=>{if(el.dataset.keyboard)return;el.dataset.keyboard='true';el.tabIndex=0;el.setAttribute('role','button');el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.click();}});});
function initializeKeyboardAccess(){
 const main=document.querySelector('main');
 if(main)new MutationObserver(enhance).observe(main,{childList:true,subtree:true});
 enhance();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initializeKeyboardAccess,{once:true});
else initializeKeyboardAccess();
