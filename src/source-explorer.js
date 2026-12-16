/* The bars describe the searched population. Selecting a bar filters its detail list. */
(function(){
  'use strict';
  const ref=window.AtlasReferences;
  if(!ref)return;
  const {get,text,external,csv,download,copy,percent}=window.PaveUI;
  const panel=get('checkExplorer'),filter=get('checkFind'),unit=get('checkUnit'),shared=get('checkShared'),plot=get('checkPlot');
  const params=new URL(location.href).searchParams,keys=ref.kinds.map(k=>k.key),pageSize=5;
  unit.value=params.get('unit')==='urls'?'urls':'records';
  shared.checked=params.get('shared')==='1';
  filter.value=(params.get('find')||'').slice(0,180);
  let chosen=keys.includes(params.get('kind'))?params.get('kind'):'';
  let page=Math.max(1,Math.floor(Number(params.get('page'))||1)),data;
  const singular=()=>unit.value==='urls'?'primary URL':'record';
  const unitName=(n=2)=>singular()+(n===1?'':'s');
  const terms=()=>({find:filter.value.trim(),unit:unit.value,shared:shared.checked,kind:chosen});
  const link=()=>{
    const u=new URL(location.href);
    for(const [key,value] of Object.entries({unit:unit.value==='urls'?'urls':'',kind:chosen,find:filter.value.trim(),shared:shared.checked?'1':'',page:page>1?String(page):''})){
      if(value)u.searchParams.set(key,value);else u.searchParams.delete(key);
    }
    u.hash='source-checks';
    return u;
  };
  const category=()=>ref.kinds.find(k=>k.key===chosen)?.label||'All source types';
  function bar(key,label,color){
    return '<button type="button" class="check-bar" data-kind="'+key+'" aria-pressed="false" style="--series:'+color+'">'+
      '<span>'+text(label)+'</span><span class="check-track" aria-hidden="true"><i></i></span><strong></strong><small></small></button>';
  }
  plot.innerHTML=ref.kinds.map(k=>bar(k.key,k.label,k.color)).join('');
  const bars=[...plot.querySelectorAll('button')];
  const record=r=>'<a class="check-record" href="dataset.html?id='+encodeURIComponent(r.id)+'#research"><span>'+text(r.id)+'</span> '+text(r.record_name)+'</a>';
  function item(group){
    const first=group[0],peers=ref.peers(first.id);
    const multi=peers.length>0;
    const context=unit.value==='records'&&multi?
      '<small>Same URL as '+peers.map(r=>'<a href="dataset.html?id='+encodeURIComponent(r.id)+'#research">'+text(r.id)+'</a>').join(', ')+'</small>':'';
    const notes=group.filter(r=>r.followup_kind).map(r=>{
      const target=r.related_study_url||r.followup_url;
      const label=r.related_study_url?'Related study':ref.followLabel(r);
      return '<div class="ref-follow">'+(group.length>1?text(r.id)+' · ':'')+external(target,label)+' '+text(r.followup_note)+'</div>';
    }).join('');
    return '<li><div class="ref-heading">'+group.map(record).join('')+context+'</div>'+
      '<div class="ref-target">'+external(first.reference_url,ref.mainLink(first))+
      (first.check_limit?'<small>'+text(first.check_limit)+'</small>':'')+'</div>'+notes+'</li>';
  }
  function render(updateURL=true){
    data=ref.compare(terms());
    const total=data.selected.length,maxpage=Math.max(1,Math.ceil(total/pageSize));
    page=Math.max(1,Math.min(maxpage,page));
    get('checkSummary').textContent=data.n?data.parsed+' of '+data.n+' '+unitName(data.n)+' yielded metadata or a page title.':'No matching '+unitName()+'.';
    data.totals.forEach((v,i)=>{
      const b=bars[i];
      const share=data.n?v.n/data.n:0;
      b.querySelector('strong').textContent=v.n;
      b.querySelector('small').textContent=data.n?percent(share):'—';
      b.querySelector('i').style.transform='scaleX('+share+')';
      b.setAttribute('aria-pressed',String(v.key===chosen));
      b.setAttribute('aria-label',v.label+', '+v.n+' of '+data.n+' '+unitName(data.n)+(data.n?', '+percent(share):''));
    });
    const offset=(page-1)*pageSize,shown=data.selected.slice(offset,offset+pageSize);
    get('checkListTitle').textContent=category();
    const status=total?'Showing '+(offset+1)+'–'+(offset+shown.length)+' of '+total+' '+unitName(total)+'.'+
      (unit.value==='urls'?' Each URL includes all linked record IDs.':''):'No matches. Change your search or reset the filters.';
    get('checkNumber').textContent=status;
    get('checkList').innerHTML=shown.map(item).join('');
    get('checkPage').textContent='Page '+page+' of '+maxpage;
    get('previousChecks').disabled=page===1;
    get('nextChecks').disabled=page===maxpage;
    get('checkPage').parentNode.hidden=maxpage<=1;
    get('downloadChecks').disabled=!total;
    get('exportCheckPlot').disabled=!data.n;
    get('checkMessage').textContent='';
    if(updateURL&&location.protocol!=='file:')history.replaceState(null,'',link());
  }
  function refresh(){page=1;render();}
  for(const el of [unit,shared])el.addEventListener('change',refresh);
  filter.addEventListener('input',refresh);
  for(const b of bars)b.addEventListener('click',()=>{
    chosen=chosen===b.dataset.kind?'':b.dataset.kind;
    refresh();
  });
  function move(delta){
    page+=delta;render();
    const t=get('checkListTitle');t.focus({preventScroll:true});t.scrollIntoView({block:'start'});
  }
  get('previousChecks').onclick=()=>move(-1);
  get('nextChecks').onclick=()=>move(1);
  get('clearChecks').onclick=()=>{
    filter.value='';shared.checked=false;unit.value='records';chosen='';refresh();unit.focus();
  };
  get('downloadChecks').onclick=()=>{
    const out=ref.toCSV(data.selected,unit.value);
    if(!out.length)return;
    download('PaveData-1.4-source-'+unit.value+'-'+(chosen||'all')+'.csv',csv(out),'text/csv;charset=utf-8');
    get('checkMessage').textContent=out.length+' '+unitName(out.length)+' exported across all matching pages.';
  };
  get('copyChecks').onclick=()=>copy(link().href,get('checkMessage'));
  get('exportCheckPlot').onclick=()=>{
    if(!data.n)return;
    const q=terms(),phrase=q.find?'Search “'+q.find+'”':'No search restriction';
    const context=(q.shared?'Shared URLs only. ':'')+phrase;
    const lines=Array.from(context).reduce((acc,ch)=>{
      const last=acc.length-1;
      if(Array.from(acc[last]).length>=69)acc.push(ch);else acc[last]+=ch;
      return acc;
    },['']);
    const height=389+lines.length*21;
    const description='Source references in PaveData Atlas 1.4. '+get('checkSummary').textContent+' '+context+'.';
    const markup='<svg xmlns="http://www.w3.org/2000/svg" width="860" height="'+height+'" viewBox="0 0 860 '+height+'" role="img" aria-labelledby="heading explanation">'+
     '<title id="heading">Source references by type</title><desc id="explanation">'+text(description)+'</desc>'+
     '<rect width="100%" height="100%" fill="#fff"/><g font-family="Arial,Helvetica,sans-serif" fill="#173953" font-size="17">'+
     '<text x="32" y="40" font-size="25" font-weight="700">Source references by type</text><text x="32" y="72">'+text(get('checkSummary').textContent)+'</text>'+
     data.totals.map((r,i)=>{
       const y=105+45*i,w=420*r.n/data.n;
       return '<g transform="translate(32,'+y+')"><text y="14">'+text(r.label)+'</text>'+
         '<rect x="194" width="420" height="16" fill="#edf1f3"/><rect x="194" width="'+w.toFixed(3)+'" height="16" fill="'+r.color+'"/>'+
         '<text text-anchor="end" x="686" y="14" font-weight="700">'+r.n+'</text><text text-anchor="end" x="784" y="14">'+percent(r.n/data.n)+'</text></g>';
     }).join('')+
     lines.map((line,i)=>'<text x="32" y="'+(348+i*21)+'" font-size="14" fill="#455a68">'+text(line)+'</text>').join('')+
     '<text x="32" y="'+(height-21)+'" font-size="14">PaveData Atlas 1.4 · 16 December 2026 UTC · Initial source check only. Access and use rights require verification.</text></g></svg>';
    download('PaveData-1.4-source-'+unit.value+'.svg',markup,'image/svg+xml;charset=utf-8');
    get('checkMessage').textContent='Chart exported with all five source types for the current search.';
  };
  panel.hidden=false;
  render(false);
})();
