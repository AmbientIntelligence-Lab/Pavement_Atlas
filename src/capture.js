(function(){
'use strict';
const UI=window.PaveUI,M=window.PaveCamera,F=window.PaveFigures;
const {get,fmt,percent,csv,download,table,copy}=UI;
const {chart,path,label,line,dot,rect,scale,C}=F;
const settings={
  survey:[1.8,90,68,3840,24,20,.3],
  oblique:[2,54,76,1920,36,10,.5],
  sparse:[1.4,75,60,1920,54,5,.4]
};
const units={mount:' m',pitch:'°',angle:'°',pixelSize:'',speed:' km/h',rate:' fps',shutter:' ms'};
const names=Object.keys(units),sliders=names.map(get);
const params=new URLSearchParams(location.search),row=get('sampleRow');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let input,G,planGraphic,scaleGraphic,frame,parameter,graphLimits,drawWidth;
function apply(v){
  for(const i of [3,2,0,4,5,6,1]){
    const el=sliders[i];
    if(i===1)limitAngle();
    const value=Number(v[i]);
    if(!Number.isFinite(value))continue;
    if(i===3&&![1280,1920,3840].includes(value))continue;
    el.value=String(value);
  }
}
function limitAngle(){
  const w=+get('pixelSize').value;
  const min=Math.ceil(M.verticalHalf(w,w*9/16,+get('angle').value)+5);
  get('pitch').min=String(min);
  if(+get('pitch').value<min)get('pitch').value=String(min);
  get('minAngle').textContent='Allowed pitch for this view is '+min+'° to 90°.';
}
function tickStep(target){
  const power=Math.pow(10,Math.floor(Math.log10(target)));
  return power*([1,2,2.5,5,10].find(s=>s*power>=target)||10);
}
function formatTick(v){return String(+v.toFixed(3));}
function link(){
  const u=new URL(location.href);
  u.search=new URLSearchParams(sliders.concat(row).map(el=>[el.id,el.value]));
  return u.href;
}
function updateAddress(){
  if(location.protocol!=='file:')history.replaceState(null,'',link());
}
function cancel(){
  cancelAnimationFrame(frame);get('runFrame').textContent=motion.matches?'Show first frame':'Replay one step';
}
function footprint(){
  const w=drawWidth=Math.max(200,Math.floor(get('footprint').clientWidth));
  const h=w<440?320:334,top=29,bottom=h-44,left=45,right=w-14;
  const zero=Math.min(G.near.x,0),end=G.far.x+G.delta;
  const k=Math.min((right-left)/(G.far.span*1.06),(bottom-top)/(end-zero));
  const origin=(left+right)/2,low=(top+bottom+(end+zero)*k)/2;
  const x=v=>origin+v*k,y=v=>low-v*k;
  const stepX=tickStep((right-left)/k/(w<400?4:7)),stepY=tickStep((bottom-top)/k/5);
  function trap(start,end,width1,width2){
    return 'M'+x(-width1/2)+' '+y(start)+'L'+x(width1/2)+' '+y(start)+'L'+x(width2/2)+' '+y(end)+'L'+x(-width2/2)+' '+y(end)+'Z';
  }
  function geometryAt(delta){
    const first=trap(G.near.x,G.far.x,G.near.span,G.far.span);
    const second=trap(G.near.x+delta,G.far.x+delta,G.near.span,G.far.span);
    const m=G.overlapAt(delta);
    const shared=m.run>0?trap(G.near.x+delta,G.far.x,G.near.span,m.endSpan):'';
    return {first,second,shared};
  }
  const u=geometryAt(G.delta);
  let s=label(3,14,'Along road (m)','start',12,C.ink,570);
  s+=label(right,14,'Plan view','end',12,C.muted);
  s+=rect(left,top-7,right-left,bottom-top+10,'#f7f9fc',5);
  for(let i=-Math.floor((right-origin)/k/stepX);i<=Math.floor((right-origin)/k/stepX);i++){
    const p=i*stepX,at=x(p);
    s+=line(at,top-7,at,bottom+3,i===0?C.rule:C.grid,1,i===0?'6 5':null)+label(at,bottom+20,formatTick(p),'middle',11.5);
  }
  for(let i=Math.ceil((low-bottom)/k/stepY);i<=Math.floor((low-top)/k/stepY);i++){
    const p=i*stepY,at=y(p);
    s+=line(left,at,right,at,i===0?C.rule:C.grid)+label(left-7,at+4,formatTick(p),'end',11.5);
  }
  s+=label(origin,bottom+40,'Across road (m)','middle',12,C.ink,550);
  s+=`<path d="${u.first}" fill="#dcebf8" stroke="${C.blue}" stroke-width="2"/>
  <path data-next="" d="${u.second}" fill="#eee8f6" fill-opacity=".85" stroke="${C.iris}" stroke-dasharray="6 3" stroke-width="1.8"/>
  <path data-shared="" d="${u.shared}" fill="#8fd1c1" fill-opacity=".92" stroke="${C.teal}" stroke-width="1.4"/>`;
  const rowData=G.sample(+row.value/100);
  s+=line(x(-rowData.span/2),y(rowData.x),x(rowData.span/2),y(rowData.x),C.rust,2.2,'4 3');
  s+=dot(origin,y(0),4,C.blue,'',C.white,1.2);
  s+=`<circle data-mount="" cx="${origin}" cy="${y(G.delta)}" r="4" fill="${C.iris}" stroke="#fff" stroke-width="1.3"/>`;
  const title='Successive camera footprints';
  planGraphic=chart(w,h,s,title,get('overlapStory').textContent);
  get('footprint').innerHTML=planGraphic;
  const first=get('footprint').querySelector('[data-next]'),shared=get('footprint').querySelector('[data-shared]'),camera=get('footprint').querySelector('[data-mount]');
  parameter=progress=>{
    const d=G.delta*progress,u=geometryAt(d);
    first.setAttribute('d',u.second);
    shared.setAttribute('d',u.shared);
    camera.setAttribute('cy',y(d));
  };
}
function replay(){
  const b=get('runFrame');
  if(motion.matches){
    const start=b.textContent==='Show first frame';parameter(start?0:1);
    b.textContent=start?'Show both frames':'Show first frame';return;
  }
  if(b.textContent==='Finish step'){cancel();parameter(1);return;}
  b.textContent='Finish step';
  const t0=performance.now();
  function tick(t){
    const fraction=Math.max(0,Math.min(1,(t-t0)/1450));
    parameter(.5-.5*Math.cos(Math.PI*fraction));
    if(fraction<1)frame=requestAnimationFrame(tick);else b.textContent='Replay one step';
  }
  frame=requestAnimationFrame(tick);
}
function trend(){
  const w=Math.max(200,Math.floor(get('scaleGraph').clientWidth)),h=260;
  const x0=41,x1=w-22,top=48,base=h-48;
  const ceiling=G.far.along*1.06,step=tickStep(ceiling/4),cap=Math.ceil(ceiling/step)*step;
  const x=scale(0,1,x0,x1),y=scale(0,cap,base,top);
  graphLimits={x0,x1,w};
  const samples=Array.from({length:101},(_,i)=>G.sample(i/100));
  let s=label(3,14,'Ground spacing (mm/pixel)','start',12.5,C.ink,610);
  s+=line(4,32,25,32,C.teal,2.5)+label(33,36,'Along travel','start',12);
  s+=line(126,32,148,32,C.blue,2.5,'5 3')+label(156,36,'Across','start',12);
  for(let v=0;v<=cap+1e-8;v+=step)s+=line(x0,y(v),x1,y(v),C.grid)+label(x0-7,y(v)+4,formatTick(v),'end',11.5);
  for(const t of [0,.25,.5,.75,1])s+=label(x(t),base+18,Math.round(t*100)+'%','middle',11.5);
  s+=label((x0+x1)/2,base+39,'Position from top of image','middle',12);
  const data=key=>samples.map((q,i)=>(i?'L':'M')+x(q.t)+' '+y(q[key])).join(' ');
  s+=path(data('along'),C.teal,2.7)+`<path d="${data('across')}" fill="none" stroke="${C.blue}" stroke-width="2.4" stroke-dasharray="5 3"/>`;
  const sample=samples[+row.value],X=x(sample.t);
  s+=line(X,top,X,base,C.rust,1.6,'4 3')+dot(X,y(sample.along),5,C.teal,'',C.white,1.4)+dot(X,y(sample.across),3.8,C.white,'',C.blue,2);
  scaleGraphic=chart(w,h,s,'Local pixel spacing along the central column',get('rowResults').innerText);
  get('scaleGraph').innerHTML=scaleGraphic;
}


function rowData(){
  return Array.from({length:101},(_,i)=>{
    const q=G.sample(i/100),z=n=>+n.toFixed(6);
    return {row_percent:i,forward_m:z(q.x),span_m:z(q.span),along_mm_per_px:z(q.along),across_mm_per_px:z(q.across),motion_px_approx:z(q.smear),
      height_m:input.height,pitch_degrees:input.pitch,horizontal_fov_degrees:input.fov,pixel_width:input.width,pixel_height:input.rows,
      speed_kmh:input.speed,frames_per_s:input.rate,exposure_ms:input.shutter,area_m2:z(G.area),step_m:z(G.delta),overlap_fraction:z(G.overlap.share),model:'ideal plane, illustrative'};
  });
}
function makeTable(){
  if(get('sampleData').open)get('sampleTable').innerHTML=table(rowData(),'Ideal sampling along the center column',
    ['row_percent','forward_m','span_m','along_mm_per_px','across_mm_per_px','motion_px_approx']);
}
function inspect(){
  const q=G.sample(+row.value/100);
  get('rowOutput').textContent=row.value+'%';
  get('rowName').textContent=row.value+'% from the top';
  const pairs=[['Forward position',fmt(q.x,2)+' m'],['Frame width here',fmt(q.span,2)+' m'],['Along travel',fmt(q.along,3)+' mm/pixel'],['Across travel',fmt(q.across,3)+' mm/pixel'],['Motion estimate',fmt(q.smear,2)+' px']];
  get('rowResults').innerHTML=pairs.map(([name,amount])=>'<div><dt>'+name+'</dt><dd>'+amount+'</dd></div>').join('');
  get('motionNote').textContent='During this exposure the camera travels '+fmt(G.travel,2)+' mm. The motion estimate uses the local spacing along travel.';
  cancel();footprint();trend();updateAddress();
}
function render(){
  limitAngle();
  const [height,pitch,fov,width,speed,rate,shutter]=sliders.map(el=>+el.value);
  input={height,pitch,fov,width,rows:width*9/16,speed,rate,shutter};
  G=M.geometry(input);
  for(const el of sliders){
    const out=get(el.id+'Value');
    if(out)out.textContent=fmt(+el.value,['mount','shutter'].includes(el.id)?1:0)+units[el.id];
  }
  for(const b of document.querySelectorAll('[data-setting]')){
    b.setAttribute('aria-pressed',String(settings[b.dataset.setting].every((v,i)=>v===+sliders[i].value)));
  }
  const pairs=[['Shared area',percent(G.overlap.share)],['Step',fmt(G.delta,2)+' m'],['One frame',fmt(G.area,2)+' m²']];
  get('captureMetrics').innerHTML=pairs.map(([k,v])=>'<div><strong>'+v+'</strong><span>'+k+'</span></div>').join('');
  const compare=G.delta===0?'The camera is stationary. Both outlines coincide.':G.overlap.run>0?
    `The frames share ${fmt(G.overlap.area,2)} m². Along the centerline they overlap for ${fmt(G.overlap.run,2)} m (${percent(G.overlap.line)} of the footprint length).`:
    `The frames leave a centerline gap of ${fmt(G.delta-G.length,2)} m.`;
  get('overlapStory').textContent=compare+' The dashed orange line marks the selected image row. Dots show the vertical projections of the camera.';
  get('runFrame').disabled=G.delta===0;
  inspect();makeTable();
}
let raf;
function change(){
  cancelAnimationFrame(raf);raf=requestAnimationFrame(render);
}
for(const b of document.querySelectorAll('[data-setting]')){
  b.onclick=()=>{apply(settings[b.dataset.setting]);row.value=50;render();};
}
for(const e of sliders)e.addEventListener('input',change);
row.oninput=inspect;
get('scaleGraph').onclick=e=>{
  const box=get('scaleGraph').getBoundingClientRect(),v=(e.clientX-box.left)*graphLimits.w/box.width;
  row.value=Math.round(100*(v-graphLimits.x0)/(graphLimits.x1-graphLimits.x0));
  inspect();
};
get('runFrame').onclick=replay;
get('linkCapture').onclick=()=>copy(link(),get('captureMessage'));
get('saveSample').onclick=()=>download('pavedata-camera-geometry.csv',csv(rowData()),'text/csv;charset=utf-8');
function svg(foot){
  const title=foot?'Successive frame footprints':'Center-column pixel spacing';
  const description=`${input.height} m mount, ${input.pitch}° down, ${input.fov}° horizontal field, ${input.width} × ${input.rows} px, ${input.speed} km/h, ${input.rate} fps, ${input.shutter} ms. Row ${row.value}% from top. `+(foot?`Blue first frame, purple dashed next, green overlap (${percent(G.overlap.share)}). Orange marks the selected row.`:'Spacing in mm/pixel. Orange marks the selected row.');
  download(foot?'camera-footprints.svg':'camera-pixel-scale.svg',F.exportSvg(foot?planGraphic:scaleGraphic,title,description,
    'PaveData Atlas 1.4 · Synthetic pinhole view of a level plane. Actual imaging requires calibration.'),'image/svg+xml;charset=utf-8');
}
get('svgCapture').onclick=()=>svg(true);get('svgSampling').onclick=()=>svg(false);
get('sampleData').ontoggle=makeTable;
apply(names.map((k,i)=>params.get(k)??settings.oblique[i]));
row.value=params.get('sampleRow')??50;
render();
new ResizeObserver(()=>{if(Math.floor(get('footprint').clientWidth)!==drawWidth)inspect();}).observe(get('footprint'));
motion.addEventListener('change',inspect);
})();
