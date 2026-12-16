/* Keep the two selected records, their profile and weights together.
 * Reuse the workbook arithmetic. The two lower bounds are not a rank. */
(function(){
'use strict';
const {get,fmt,text,select,download,csv,copy,table}=window.PaveUI;
const {C,chart,label,scale,line,dot,rect}=window.PaveFigures;
const query=new URLSearchParams(location.search);
const urlIds=(query.get('compare')||'').split(',');
const values=(query.get('weighting')||'').split(',').map(Number);
const byId=new Map(window.ATLAS_DATA.map(q=>[q.id,q]));
const usable=urlIds.length===2&&urlIds.every(id=>byId.has(id))&&urlIds[0]!==urlIds[1]&&AtlasScore.cohort(byId.get(urlIds[0]))===AtlasScore.cohort(byId.get(urlIds[1]));
if(usable){
  PROFILE=AtlasScore.cohort(byId.get(urlIds[0]));
  W=defaultWeights(PROFILE);
  if(values.length===6&&values.every(v=>Number.isInteger(v)&&v>=0&&v<=40)&&values.some(v=>v>0)&&(PROFILE!=='unlabeled'||!values[1]))W=values;
  renderWeights();updateAir();
}
const menu=get('pairChoices'),bars=get('pairBars'),result=get('pairConclusion'),fields=get('pairEvidence');
const fallback={labeled:['DS-096','DS-035'],unlabeled:[]};
let chosen=usable?urlIds:fallback.labeled.slice(),previousProfile=PROFILE,signature,rows=[],graphRows=[];
const link=id=>'dataset.html?id='+encodeURIComponent(id);
function draw(){
 if(graphRows.length!==2){bars.replaceChildren();return;}
 const w=Math.max(190,Math.floor(bars.clientWidth)),x=scale(0,100,8,w-14);
 let svg='';
 for(const tick of [0,25,50,75,100]){
  const at=x(tick);
  svg+=line(at,20,at,134,C.grid)+label(at,13,String(tick),'middle',11.5);
 }
 let desc='';
 graphRows.forEach(({r,score},i)=>{
  const y=61+i*58,ink=i?C.teal:C.blue;
  const a=x(score.conf),b=x(score.upper);
  const range=fmt(score.conf,1)+'–'+fmt(score.upper,1);
  svg+=label(4,y-15,r.id,'start',13,ink,660)+label(w-4,y-15,range,'end',13,ink,660);
  svg+=rect(8,y-3,w-22,6,'#eef2f5',3)+line(a,y,b,y,ink,3)+dot(a,y,5,ink,'',C.white,1.2);
  if(b>a+.2)svg+=dot(b,y,4.5,C.white,'',ink,2);
  desc+=r.id+' '+range+' out of 100. ';
 });
 bars.innerHTML=chart(w,141,svg,'Documentation bounds',desc);
}
function display(){
 const all=screeningBase().slice().sort((a,b)=>a.id.localeCompare(b.id));
 const available=new Map(all.map(a=>[a.id,a]));
 const token=all.map(d=>d.id).join('/');
 const disabled=all.length<2;
 for(const b of [get('downloadPair'),get('linkPair')])b.disabled=disabled;
 get('pairFeedback').textContent='';
 if(disabled){
  menu.replaceChildren();fields.replaceChildren();graphRows=[];draw();
  result.innerHTML='<p>Choose a profile with at least two records, or broaden the <a href="#filters">global filters</a>.</p>';
  signature=null;return;
 }
 if(previousProfile!==PROFILE){chosen=fallback[PROFILE].slice();previousProfile=PROFILE;signature=null;}
 if(!available.has(chosen[0]))chosen[0]=all.find(d=>d.id!==chosen[1]).id;
 if(!available.has(chosen[1])||chosen[0]===chosen[1])chosen[1]=all.find(d=>d.id!==chosen[0]).id;
 if(signature!==token){
  const options=all.map(r=>[r.id,r.id+' · '+r.n]);
  menu.innerHTML=select('pairA','First record',options,chosen[0])+select('pairB','Second record',options,chosen[1]);
  signature=token;
 }
 get('control-pairA').value=chosen[0];get('control-pairB').value=chosen[1];
 graphRows=chosen.map(id=>({r:available.get(id),score:r2Score(available.get(id))}));
 draw();
 const [a,b]=graphRows.map(v=>v.score);
 const margin=Math.max(a.conf,b.conf)-Math.min(a.upper,b.upper);
 const higher=chosen[a.conf>b.conf?0:1];
 const gap=margin>1e-9;
 const outcome=gap?higher+' has the higher documentation interval. The gap is '+fmt(margin,2)+' points.':
 Math.abs(margin)<1e-9?'The intervals meet at '+fmt(Math.max(a.conf,b.conf),2)+'. Touching counts as overlap.':
 'The intervals overlap by '+fmt(-margin,2)+' points. These checks cannot establish a strict order.';
 const note=chosen.includes('DS-096')?'<a href="evaluation.html?case=C04#cases">PaveBench has a blocked joint-training case</a> even with a complete historical record.':'For task fit, permissions and independent splits, consult the <a href="evaluation.html#cases">release checks</a>.';
 result.innerHTML=`<strong class="${gap?'pair-gap':''}">${text(outcome)}</strong><p>${note}</p>`;
 const previouslyOpen=fields.querySelector('details')?.open;
 const sum=W.reduce((a,b)=>a+b,0);
 rows=[];
 const encoded=CRITERIA.map((c,i)=>{
  const [p,q]=graphRows.map(v=>r2Crit(v.r,i));
  if(p.excluded)return '';
  return c.checks.map((check,j)=>{
    const key=check[0];
    rows.push({check:key,definition:check[1],profile:PROFILES[PROFILE].n,domain:c.key,
      weight_percent:+(100*W[i]/sum/p.m).toFixed(6),[chosen[0]]:p.s[j],[chosen[1]]:q.s[j]});
    const title=key+' · '+check[1]+' · '+chosen[0]+' '+p.s[j]+' · '+chosen[1]+' '+q.s[j];
    return `<span class="pair-item" title="${text(title)}" aria-label="${text(title)}"><b>${text(key)}</b>
       <i data-code="${text(p.s[j])}">${text(p.s[j])}</i><i data-code="${text(q.s[j])}">${text(q.s[j])}</i></span>`;
  }).join('');
 }).join('');
 fields.innerHTML=`<p class="pair-scroll-help">Scroll across the checks for all domains.</p><div class="pair-grid"><span class="pair-head"><b>Check</b>${chosen.map(k=>'<a href="'+link(k)+'#evidence">'+k+'</a>').join('')}</span><div class="pair-codes" tabindex="0" role="group" aria-label="Evidence checks. Scroll horizontally for all checks.">${encoded}</div></div>
 <details class="research-table" ${previouslyOpen?'open':''}><summary>Definitions and effective weights</summary>
 <p>Y indicates support, N a documented negative, U uncertainty and X conflict. Each active domain divides its weight equally among its checks.</p>
 ${table(rows,'Per-check weights in this comparison',['check','definition','weight_percent',...chosen])}</details>`;
}
menu.onchange=e=>{
 const idx=e.target.id==='control-pairA'?0:1;
 if(e.target.value===chosen[1-idx])chosen[1-idx]=chosen[idx];
 chosen[idx]=e.target.value;
 display();
};
get('downloadPair').onclick=()=>download('atlas-'+chosen.join('-')+'-checks.csv',csv(rows),'text/csv;charset=utf-8');
get('linkPair').onclick=()=>{
 const u=new URL('index.html',location.href);u.search=new URLSearchParams({compare:chosen.join(','),weighting:W.join(',')});u.hash='readiness';
 copy(u.href,get('pairFeedback'));
};
window.PaveCompareRefresh=display;
display();
new ResizeObserver(draw).observe(bars);
})();
