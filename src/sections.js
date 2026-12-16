/* Inspect the exact support of a survey comparison. Chainages are integers
 * until formatting, so a rounded IoU never admits a near-threshold interval. */
(function(){
'use strict';
const M=window.PaveMath,F=window.PaveFigures,H=window.PAVE_INTERVALS;
const {get,text,fmt,percent,select,table,download,csv,copy}=window.PaveUI;
const {C,label,rect,line,dot,path,chart}=F;
const sets={
  route:[['IH0010-KG','I-10'],['IH0035-KG','I-35'],['IH0037-KG','I-37']],
  year:[['2022','2021 to 2022'],['2023','2022 to 2023'],['2024','2023 to 2024']],
  rule:[['full','Full support'],['exact','Exact endpoints'],['iou95','Single IoU ≥ 0.95'],['iou90','Single IoU ≥ 0.90'],['iou75','Single IoU ≥ 0.75'],['iou50','Single IoU ≥ 0.50']],
  unit:[['ipm','in/mi'],['si','m/km']]
};
const params=new URLSearchParams(location.search);
const s={};
function name(k){return sets[k].find(v=>v[0]===s[k])[1];}
function unit(v){return s.unit==='si'?v*.0254/1.609344:v;}
const print=v=>v==null?'Unavailable':fmt(unit(v),s.unit==='si'?3:2)+' '+name('unit');
const mi=v=>fmt(v/H.scale,v%10===0?3:4);
const when=(year,month)=>year+'-'+String(month).padStart(2,'0');
const controls=get('routeControls');
const slider=get('sectionSlider'),choice=get('targetChoice');
const classify=r=>r.links.exact.value!==null?'Exact ends':r.links.full.value!==null?'Full support only':'Incomplete support';
const classColor=r=>r.links.exact.value!==null?C.teal:r.links.full.value!==null?C.blue:C.rust;
let rows, current=0, diagram, previousWidth;
for(const k of Object.keys(sets)){
  s[k]=sets[k].some(r=>r[0]===params.get(k))?params.get(k):sets[k][0][0];
}
controls.innerHTML=Object.entries({route:'Interstate',year:'Reporting years',rule:'Comparison',unit:'IRI units'}).map(([k,l])=>select(k,l,sets[k],s[k])).join('');
function chooseRoute(start){
  rows=M.intervals(H,s.route,s.year);
  const found=rows.findIndex(r=>r.t.id===start);
  current=found<0?0:found;
  choice.innerHTML=rows.map(({t},i)=>`<option value="${i}">${mi(t.start)}–${mi(t.end)} mi · ${t.id}</option>`).join('');
  slider.max=rows.length-1;
  render();
}

function routeStrip(w){
  const cols=Math.max(16,Math.floor(w/10.8)), spacing=w/cols;
  const h=Math.ceil(rows.length/cols)*spacing+3;
  const pos=i=>[(i%cols+.5)*spacing,(Math.floor(i/cols)+.5)*spacing+1.5];
  let body=rows.map((r,i)=>{
    const [x,y]=pos(i);
    return '<g data-interval="'+i+'"><title>'+text(mi(r.t.start)+'–'+mi(r.t.end)+' mi · '+classify(r))+'</title>'+
      rect(x-spacing/2,y-spacing/2,spacing,spacing,'transparent')+dot(x,y,3.6,classColor(r))+'</g>';
  }).join('');
  const [x,y]=pos(current);
  body+='<g pointer-events="none">'+dot(x,y,5,'none',null,C.ink,1.6)+dot(x,y,1.55,C.white)+'</g>';
  return chart(w,Math.ceil(h),body,'Target intervals ordered by start milepoint',
    'Each dot represents one reporting interval. Use the adjacent slider and select control to inspect each interval.');
}

function geometry(row,w){
  const {t,links,candidates:prior,year}=row;
  const link=links[s.rule],small=w<460;
  const low=Math.min(t.start,...prior.map(p=>p.start)),high=Math.max(t.end,...prior.map(p=>p.end));
  const x=F.scale(low,high,5,w-5);
  const a=60,b=149,bh=29;
  let body=label(5,17,(year-1)+' · Overlapping predecessors','start',12.6,C.ink,610)+
    label(w-5,17,small?'':'Distance in miles','end',11.5);
  body+=label(5,40,mi(low)+' mi','start',11.5)+label(w-5,40,mi(high)+' mi','end',11.5);
  body+=line(5,46,w-5,46,C.rule)+line(5,42,5,51,C.rule)+line(w-5,42,w-5,51,C.rule);
  body+=rect(5,a,w-10,bh,C.light,2);
  if(!prior.length)body+=label(w/2,a+19,'No previous coverage','middle',12,C.muted,530);
  prior.forEach((p,i)=>{
    const selected=link.prev.includes(p),start=x(p.start),end=x(p.end);
    const left=x(Math.max(t.start,p.start)),right=x(Math.min(t.end,p.end));
    const color=selected?(i%2?C.blue:C.teal):'#b4c6d4';
    body+='<g><title>'+text(`Source ${p.id}, ${mi(p.start)}–${mi(p.end)} mi, ${print(p.iri)}`)+'</title>';
    body+=rect(start,a,Math.max(1,end-start),bh,selected?color:'#d5e1e9',1);
    body+=path(`M${left} ${a+bh} L${right} ${a+bh} V${b} H${left} Z`,'none',0,selected?(i%2?'#dce9f4':'#d5eeea'):'#edf1f5');
    if(i)body+=line(start,a,start,a+bh,C.white,1.5);
    if(end-start>17)body+=label((start+end)/2,a+19,end-start>84?`${String.fromCharCode(65+i)} · ${fmt(unit(p.iri),s.unit==='si'?3:0)}`:
      String.fromCharCode(65+i),'middle',12.5,selected?C.white:C.ink,640);
    if(selected && right-left>48)body+=label((left+right)/2,122,percent(p.intersection/t.len,1),'middle',11.5,C.ink,590);
    body+='</g>';
  });
  const xl=x(t.start),xr=x(t.end);
  body+=line(xl,52,xl,b+bh+5,C.ink,1,'3 3')+line(xr,52,xr,b+bh+5,C.ink,1,'3 3');
  body+=rect(xl,b,xr-xl,bh,C.ink,1);
  if(xr-xl>95)body+=label((xl+xr)/2,b+19,print(t.iri),'middle',12.3,C.white,640);
  const apart=xr-xl>105 && xl>25 && xr<w-26;
  if(apart){
    body+=label(xl,b+bh+18,mi(t.start),'middle',11.5)+label(xr,b+bh+18,mi(t.end),'middle',11.5);
  }else{
    body+=label(Math.min(w-94,Math.max(94,(xl+xr)/2)),b+bh+18,mi(t.start)+'–'+mi(t.end)+' mi','middle',11.7);
  }
  body+=label(5,225,year+' · Target interval','start',12.6,C.ink,610);
  body+=label(w-5,225,print(t.iri),'end',12,C.ink,600);
  return chart(w,235,body,`${name('route')} · ${mi(t.start)}–${mi(t.end)} miles`,
    'IRI in '+name('unit')+'. Selected source lengths as shares of target support. Colors distinguish contributing intervals.');
}

function candidates(row){
  const used=row.links[s.rule].prev;
  return row.candidates.map((p,i)=>({
    key:String.fromCharCode(65+i),source_csv_row:p.id,month:when(row.year-1,p.month),
    begin_mi:p.start/H.scale,end_mi:p.end/H.scale,iri_ipm:p.iri,
    shared_mi:p.intersection/H.scale,target_share_pct:+(100*p.intersection/row.t.len).toFixed(6),
    iou:+p.iou.toFixed(7),selected:used.includes(p),
    weight:used.includes(p)?+(p.intersection/M.sum(used.map(q=>q.intersection))).toFixed(7):0
  }));
}
function metrics(row){
  const {t,links}=row;
  const link=links[s.rule], prev=link.prev,ok=link.value!==null;
  const title=!ok?'No qualifying match':prev.length===1?'One predecessor':prev.length+' predecessors';
  const calc=prev.map(p=>fmt(unit(p.iri),s.unit==='si'?3:0)+' × '+fmt(p.intersection/M.sum(prev.map(q=>q.intersection)),3)).join(' + ');
  const why=ok?`<p class="route-calc">${calc} ≈ <b>${print(link.value)}</b></p><p>Weights use shared length divided by the total selected length. Displayed values are rounded.</p>`:
    `<p>${!row.candidates.length?'No previous interval overlaps this target.':s.rule==='full'?'The previous intervals do not cover the entire target.':s.rule==='exact'?'The two endpoints do not both coincide with a prior interval.':'There is no unique previous interval meeting this overlap threshold.'}</p>`;
  const n=rows.filter(r=>r.links[s.rule].value!==null).length;
  const mae=M.mean(rows.filter(r=>r.links[s.rule].error!==null).map(r=>Math.abs(r.links[s.rule].error)));
  const data=[['Survey month',when(row.year,t.month)],['Target length',mi(t.len)+' mi'],['Prior coverage',percent(row.covered/t.len)],
    ['Highest IoU',row.candidates.length?fmt(Math.max(...row.candidates.map(p=>p.iou)),3):'Unavailable'],
    ['Target IRI',print(t.iri)],['Prior estimate',print(link.value)],['Signed error',print(link.error)]];
  return `<h3>${title}</h3>${why}<dl class="lab-pairs">${data.map(([a,b])=>'<div><dt>'+a+'</dt><dd>'+b+'</dd></div>').join('')}</dl>
    <p>Across ${name('route')} in ${row.year}, this rule matches <b>${fmt(n)} of ${fmt(rows.length)}</b> targets. ${mae!=null?'Mean absolute error is '+print(mae)+'.':'Mean absolute error is unavailable.'}</p>`;
}
function address(){
  const u=new URL(location.href);
  u.search=new URLSearchParams({...s,row:rows[current].t.id});u.hash='';
  return u.href;
}
function render(){
  const row=rows[current], r=row.t;
  const w=Math.max(210,Math.floor(get('routeMap').getBoundingClientRect().width));
  previousWidth=w;
  choice.value=String(current);slider.value=current;
  const summary=`${name('route')} · ${mi(r.start)}–${mi(r.end)} mi`;
  slider.setAttribute('aria-valuetext',summary+' · target '+(current+1)+' of '+rows.length);
  get('prevSection').disabled=current===0;
  get('nextSection').disabled=current===rows.length-1;
  get('windowTitle').textContent=summary;
  get('routeMap').innerHTML=routeStrip(w);
  diagram=geometry(row,w);
  const el=get('intervalChart');
  el.innerHTML=diagram;
  // Animate the selected support as a single read direction, respecting reduced motion.
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches && el.animate) {
    for(const p of el.querySelectorAll('path'))p.animate([{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0 0 0% 0)'}],
      {duration:370,easing:'cubic-bezier(.16,1,.3,1)'});
  }
  get('sectionMetrics').innerHTML=metrics(row);
  get('intervalData').innerHTML=table(candidates(row),'Candidates for target CSV row '+r.id+'. The first data line is row 2.');
  get('routeLive').textContent=summary+'. '+get('sectionMetrics').innerText;
  if(location.protocol!=='file:')history.replaceState(null,'',address());
}
function position(i){current=Math.min(rows.length-1,Math.max(0,i));render();}
slider.oninput=()=>position(+slider.value);
choice.onchange=()=>position(+choice.value);
get('prevSection').onclick=()=>position(current-1);
get('nextSection').onclick=()=>position(current+1);
get('routeMap').onclick=e=>{const point=e.target.closest('[data-interval]');if(point)position(+point.dataset.interval);};
controls.onchange=e=>{
  const k=e.target.dataset.option;
  if(!Object.hasOwn(sets,k))return;
  s[k]=e.target.value;
  if(k==='route'||k==='year')chooseRoute(0);else render();
};
get('copyTarget').onclick=()=>copy(address(),get('linkStatus'));
get('saveDiagram').onclick=()=>{
  const row=rows[current];
  const body=F.exportSvg(diagram,get('windowTitle').textContent,name('year')+' · '+name('rule')+'. Top bars are prior intervals and the bottom bar is the target. IRI in '+name('unit')+'. Prior estimate '+print(row.links[s.rule].value)+'.',
    'PaveData Atlas 1.4 · FHWA HPMS · source CSV target row '+row.t.id+' · predecessor rows '+(row.links[s.rule].prev.map(p=>p.id).join(', ')||'none'));
  download('hpms-'+row.t.id+'.svg',body,'image/svg+xml;charset=utf-8');
};
get('saveLinks').onclick=()=>{
  const data=rows.map(row=>{
    const {t,links}=row,q=links[s.rule];
    return {route:row.route,target_row:t.id,target_month:when(row.year,t.month),begin_mi:t.start/H.scale,end_mi:t.end/H.scale,
      rule:s.rule,measured_ipm:t.iri,estimate_ipm:q.value,error_ipm:q.error,
      error_m_km:q.error===null?null:q.error*.0254/1.609344,group:classify(row),
      possible_rows:row.candidates.map(p=>p.id).join('|'),selected_rows:q.prev.map(p=>p.id).join('|'),
      shared_miles:q.prev.map(p=>p.intersection/H.scale).join('|')};
  });
  download(`hpms-${s.route}-${s.year}-${s.rule}.csv`,csv(data),'text/csv;charset=utf-8');
};
chooseRoute(+(params.get('row')||1123));
new ResizeObserver(()=>{if(Math.max(210,Math.floor(get('routeMap').getBoundingClientRect().width))!==previousWidth)render();}).observe(get('routeMap'));
})();
