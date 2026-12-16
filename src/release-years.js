/* Release years are missing for many records. Show those records in a separate
 * band. Equal lower bounds share a mark. The menu preserves every individual ID. */
(function(){
'use strict';
const {get,text,fmt,download,csv,table}=window.PaveUI;
const {chart,exportSvg,scale,label,line,dot,rect,C}=window.PaveFigures;
const mount=get('scatterBox'),years=get('yearSelect'),records=get('yearRecord');
const title='Documentation by release year',missing='No year';
let groups=new Map(),items=[],picked='DS-096',summary='',graphic='',tied=[],raw=[];
const option=(value,name)=>`<option value="${text(value)}">${text(name)}</option>`;
const files=['yearCsv','yearSvg'];
function fillRecords(key){
  const batch=groups.get(key);
  records.innerHTML=batch.map(r=>option(r.id,r.id+' · '+r.name)).join('');
  if(!batch.some(r=>r.id===picked))picked=batch[0].id;
  records.value=picked;
}
function show(){
  if(!items.length)return;
  const batch=groups.get(years.value);
  const r=batch.find(v=>v.id===picked);
  const rank=batch.indexOf(r)+1;
  const equal=batch.filter(v=>v.lower===r.lower).length;
  const desc='Record '+rank+' of '+batch.length+' · '+(r.year||'Unreported year');
  get('yearResult').innerHTML=`<p>${desc}</p>
   <h4><a href="dataset.html?id=${r.id}">${text(r.name)}</a></h4>
   <strong>${fmt(r.lower,1)}–${fmt(r.upper,1)} / 100</strong>
   <p>${fmt(r.upper-r.lower,1)} points unresolved at these weights. ${equal>1?equal+' records share this dot.':''}</p>`;
  get('yearPrev').disabled=get('yearNext').disabled=batch.length<2;
  draw();
}
function draw(){
  if(!items.length){mount.replaceChildren();graphic='';return;}
  const w=Math.max(185,Math.floor(mount.clientWidth));
  const row=31,top=71,first=w<390?66:88,right=w-33;
  const extra=25,h=top+row*groups.size-10+extra, x=scale(0,100,first,right);
  const yr=years.value;
  let body=label(2,15,'Year','start',11.5,C.ink,610)
   +label(first,15,w<345?'Lower (0–100)':'Lower bound (0–100)','start',11.5,C.ink,610)
   +label(w-1,15,'n','end',12,C.ink,610);
  const chosen=items.find(r=>r.id===picked);
  const digit=[...groups.keys()].indexOf(yr);
  body+=rect(0,top+digit*row-row/2+1,w,row-2+extra,C.light,4);
  for(const v of w<280?[0,50,100]:[0,25,50,75,100]){
    body+=line(x(v),44,x(v),h,C.grid)+label(x(v),36,''+v,'middle',11);
  }
  let j=0;
  tied=[];
  for(const [key,batch] of groups){
    const y=top+j*row+(j>digit?extra:0), isPicked=yr===key;
    j++;
    const ink=isPicked?C.teal:C.ink;
    body+=label(2,y+4,key,'start',11.5,ink,isPicked?700:510)+label(w-1,y+4,''+batch.length,'end',11.5,ink,580)
         +line(first,y,right,y,C.grid,1);
    const subsets=new Map();
    for(const r of batch){
      if(!subsets.has(r.lower))subsets.set(r.lower,[]);
      subsets.get(r.lower).push(r);
    }
    for(const [lower,group] of [...subsets].sort((a,b)=>b[1].length-a[1].length)){
      const idx=tied.length;tied.push(group);
      const size=Math.min(11.5,3.8*Math.sqrt(group.length));
      const note=key+' · '+fmt(lower,1)+' points · '+group.length+(group.length===1?' record':' records');
      body+=`<g data-year-point="${idx}" opacity=".81"><title>${text(note)}</title>${dot(x(lower),y,size,C.blue,null,C.white,.85)}${dot(x(lower),y,Math.max(6,size),'transparent')}</g>`;
    }
  }
  const cy=top+digit*row+extra,p=x(chosen.lower),q=x(chosen.upper);
  const end=dot(q,cy,5.6,C.white,null,C.teal,2.2);
  body+='<g pointer-events="none">'+label(2,cy+3.5,picked,'start',10.8,C.teal,680)
   +line(p,cy-extra,p,cy,C.teal,1.3,'2 2')+dot(p,cy-extra,4.5,C.teal,null,C.white,1.6)
   +line(p,cy,q,cy,C.teal,3.5)+end+
   dot(p,cy,p===q?3.2:5.1,C.teal,null,C.white,p===q?0:1.2)+'</g>';
  const note=summary+' Selected '+picked+', '+(chosen.year||missing)+', '+fmt(chosen.lower,1)+' to '+fmt(chosen.upper,1)+' points.';
  graphic=chart(w,h,body,title,note);
  mount.innerHTML=graphic;
}
function refresh(){
  const base=screeningBase();
  items=base.map(d=>{
    const s=r2Score(d);
    return {id:d.id,year:d.yr||null,name:d.n,lower:+s.conf.toFixed(6),upper:+s.upper.toFixed(6)};
  }).sort((a,b)=>(a.year||Infinity)-(b.year||Infinity)||a.lower-b.lower||a.id.localeCompare(b.id));
  const n=items.length,k=items.filter(r=>!r.year).length;
  summary=n?'Release year recorded for '+(n-k)+' of '+n+' matching records. Missing for '+k+'.':'No matches. Clear filters or switch the profile.';
  if(n===1)summary=k?'The only matching record has no recorded year.':'One matching record has a recorded year.';
  get('scNote').textContent=summary;
  get('yearDetail').hidden=!n;
  mount.parentElement.hidden=!n;
  for(const id of files)get(id).disabled=!n;
  raw=items.map(r=>({...r,profile:PROFILE,weights:W.join('/'),selected:r.id===picked?1:0}));
  groups=new Map();
  for(const r of items){
    const key=String(r.year||missing);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(r);
  }
  get('yearTable').innerHTML=table(raw,'Release years and documentation bounds for the current profile',['id','year','name','lower','upper']);
  if(!n){years.replaceChildren();records.replaceChildren();draw();return;}
  const selected=items.find(r=>r.id===picked)||items[0];
  picked=selected.id;
  years.innerHTML=[...groups].map(([key,a])=>option(key,key+' ('+a.length+')')).join('');
  years.value=String(selected.year||missing);
  fillRecords(years.value);show();
}
years.onchange=()=>{fillRecords(years.value);show();};
records.onchange=()=>{picked=records.value;show();};
for(const [id,dir]of [['yearPrev',-1],['yearNext',1]])get(id).onclick=()=>{
  const batch=groups.get(years.value);
  picked=batch[(records.selectedIndex+dir+batch.length)%batch.length].id;
  records.value=picked;show();
};
mount.onclick=e=>{
  const group=e.target.closest('[data-year-point]');
  if(!group)return;
  const batch=tied[+group.dataset.yearPoint];
  const pos=batch.findIndex(r=>r.id===picked);
  picked=batch[(pos+1)%batch.length].id;
  years.value=String(batch[0].year||missing);
  fillRecords(years.value);show();
};
get('yearCsv').onclick=()=>download('atlas-release-years.csv',csv(raw.map(r=>({...r,selected:+(r.id===picked)}))),'text/csv;charset=utf-8');
get('yearSvg').onclick=()=>{
  const selected=items.find(r=>r.id===picked);
  const sub=summary+' Dots group lower bounds. '+picked+' spans '+fmt(selected.lower,1)+' to '+fmt(selected.upper,1)+' points.';
  const source='PaveData Atlas 1.4 · workbook 4.0 · '+PROFILE+' · weights '+W.join('/')+' in domain order.';
  download('atlas-release-years-'+picked+'.svg',exportSvg(graphic,title,sub,source),'image/svg+xml;charset=utf-8');
};
window.PaveYearRefresh=refresh;
refresh();
new ResizeObserver(draw).observe(mount);
})();
