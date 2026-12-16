(function(){
'use strict';
const {get,text,select,download,copy,svgIcon}=window.PaveUI;
const graphs=window.PAVE_EXAMPLES, S=window.PAVE_STUDY, spec=window.PAVE_SCHEMA, check=window.PaveProfile;
const summaries={
  masks:['PaveBench mask conflict','image-0','Two files with the same encoded input have different labels on 3,169 of 262,144 pixels. The graph preserves both annotation records. The test input also appears in training, which blocks the independent benchmark.','evaluation.html?case=C04#cases'],
  hrp:['HRP4K release history','h21941931','Version 1.0 lacks 1,917 referenced training JPEGs. Version 1.01 resolves that inventory mismatch. Trace each count to the distribution where it was checked.','evaluation.html?case=C15#cases'],
  drives:['Linked drives','evaluation','Three selected crops illustrate a split using recorded drive groups. Separation on these keys cannot rule out a repeated road segment. Use conditions still need review.','index.html?figure=drives#findings'],
  hpms:['HPMS roughness intervals','iri-1123','Two 2021 source intervals overlap a 2022 reporting interval. Measurements are available by month, with no verified lane key. A prospective lane-level claim remains pending.','sections.html?row=1123'],
  patch:['Independent image groups','i1','Trace a patch back to its parent, capture and release. The fixture declares three distinct groups in three roles.','evaluation.html?task=patch'],
  dialogue:['Dialogue grouping','i1','The image, dialogue group and prompt family travel with their assigned role. Inspect how the evaluation lists the protected units.','evaluation.html?task=dialogue'],
  linked:['Measured and unrated observations','m','One accepted match covers 98% of the synthetic section. The paired survey records fatigue area. A different, unrated count has a null value, preserving the distinction from zero.','evaluation.html?task=distress'],
  distress:['Fatigue area','m1','Three lane sections illustrate contemporary measurement. Each accepted link must satisfy the recorded physical and temporal tolerances.','evaluation.html?task=distress'],
  forecast:['Future roughness','m3','The prediction origin precedes the test observation. Inspect the availability times and the horizon, including the cutoff for earlier training and tuning outcomes.','evaluation.html?task=forecast'],
  maintenance:['Inspection priority','e','The decision fixture adds a budget and prior cost records. Its binary reference is inspection priority. It supplies no evidence of the causal effect of repair.','evaluation.html?task=maintenance']
};
const types={
  source:['Source','A dated locator, retrieval basis and optional content digest.'],
  finding:['Finding','An evidence state attached to one subject and criterion, including revisions.'],
  extent:['Count','An explicitly typed denominator inside a release.'],
  release:['Release','A specific distribution, its version, terms, inventory and relationship to earlier material.'],
  capture:['Capture','The device, acquisition, clock, site, available time and spatial support.'],
  item:['Item','A single file or dialogue and its grouping, transform, split and ancestry.'],
  annotation:['Annotation','A target and encoding version, including missing and negative conventions.'],
  segment:['Segment','The agency reference system, road, direction, lane and half-open chainage interval.'],
  survey:['Survey','A field measurement with its status, units and availability.'],
  treatment:['Treatment','A recorded action, time window and, where known, cost.'],
  match:['Match','A proposed association with overlap, lag, quality and work-history evidence.'],
  evaluation:['Evaluation','A scoped task, inputs, reference outcomes, protected groups and recorded conditions.']
};
const labels=Object.fromEntries(Object.entries(spec.properties).filter(([,v])=>v.items).map(([k,v])=>[k,v.items.$ref.split('/').at(-1)]));
const sampleKeys=Object.keys(summaries);
const params=new URLSearchParams(location.search);
let selected=sampleKeys.includes(params.get('example'))?params.get('example'):'masks', node,entities,links,stack=[];
const cap=v=>v[0].toUpperCase()+v.slice(1);
const badge=(v,label=cap(v))=>`<span class="lab-status" data-status="${text(v)}">${text(label)}</span>`;
const menu=get('exampleMenu'),pick=get('entityMenu');
function connections(doc){
  entities=new Map();links=[];
  function add(kind,r){
    entities.set(r.id,{id:r.id,kind,data:r,label:types[kind][0]});
  }
  for(const [key,kind]of Object.entries(labels)){
    for(const r of doc[key]||[]){
      add(kind,r);
      if(kind==='release')for(const c of r.counts)add('extent',c);
    }
  }
  for(const entry of entities.values()){
    const {id,data:r,kind}=entry;
    function connect(name,key){
      for(const k of [].concat(key||[]))if(entities.has(k))links.push({from:id,to:k,field:name});
    }
    for(const k of ['subject','supersedes','release','item','capture','derived_from','segment','survey','inputs','references','releases'])connect(k,r[k]);
    if(kind!=='source')connect('basis',r.basis);
    if(kind==='release'){
      for(const p of r.lineage){connect(p.relation,p.parent);connect('lineage basis',p.basis);}
      for(const c of r.counts)connect('counts',c.id);
    }
    if(r.support)connect('support',r.support.segment);
  }
}
function address(){
  const u=new URL(location.href);
  u.search=new URLSearchParams({example:selected,entity:node});u.hash='examples';return u.href;
}
function chooseExample(next,focusId){
  selected=next;
  const graph=graphs[next],meta=S.examples.find(q=>q.id===next);
  const info=summaries[next];
  connections(graph);stack=[];
  menu.innerHTML=select('example','Source or synthetic case',sampleKeys.map(k=>[k,(graphs[k].example?'Synthetic':'Observed')+' · '+summaries[k][0]]),next);
  get('exampleName').textContent=info[0];
  get('exampleSummary').textContent=info[2];
  get('exampleBadges').innerHTML=badge('type',meta.synthetic?'Synthetic fixture':'Observed source')+badge(meta.state);
  get('exampleSource').href=info[3];
  get('exampleSource').textContent=meta.synthetic?'See the task plan':'Open related evidence';
  get('graphPreview').textContent=JSON.stringify(graph,null,2);
  get('exampleFeedback').textContent='';
  get('saveExample').textContent='Save example JSON';
  show(entities.has(focusId)?focusId:info[1],false);
}
function describe(v){
  if(v===null)return '<span class="value-empty">null</span>';
  if(Array.isArray(v)&&!v.length)return '<span class="value-empty">Empty list</span>';
  if(typeof v==='object')return '<pre>'+text(JSON.stringify(v,null,2))+'</pre>';
  return text(v);
}
function neighbor(side){
  const list=links.filter(v=>v[side]===node);
  const title=side==='to'?'Referenced by':'Refers to';
  const children=list.map(v=>{
    const key=side==='to'?v.from:v.to, n=entities.get(key);
    return `<button type="button" data-key="${text(key)}"><span>${text(n.label)} · ${text(key)}</span><small>${text(v.field.replaceAll('_',' '))}</small></button>`;
  }).join('');
  return `<div class="neighbors"><h3>${title}</h3>${children||'<span class="none">No direct links</span>'}</div>`;
}
function show(key,push=true){
  if(!entities.has(key))return;
  if(push&&key!==node)stack.push(node);
  node=key;
  const r=entities.get(key);
  const selectedRows=[...entities.values()].map(q=>[q.id,q.label+' · '+q.id]);
  pick.innerHTML=select('entity','Inspect an entity',selectedRows,key)+`<span>${entities.size} entities · ${links.length} references</span>`;
  get('entityGraph').innerHTML=neighbor('to')+
    `<div class="active-node">${svgIcon('arrow',24)}<div><h3>${r.label}</h3><code>${text(r.id)}</code><p>${text(types[r.kind][1])}</p></div>${svgIcon('arrow',24)}</div>`+
    neighbor('from');
  for(const group of get('entityGraph').querySelectorAll('.neighbors')){
    if(group.querySelector('.none'))get('entityGraph').querySelectorAll('.active-node>svg')[group===get('entityGraph').firstChild?0:1].style.visibility='hidden';
  }
  get('entityBack').disabled=!stack.length;
  get('exampleFields').innerHTML=`<details class="research-table" open><summary>${r.label} fields · ${text(r.id)}</summary><dl class="entity-fields">${
    Object.entries(r.data).map(([k,v])=>`<div><dt>${text(k)}</dt><dd>${describe(v)}</dd></div>`).join('')
  }</dl></details>`;
  if(location.protocol!=='file:'){
    const u=new URL(address());u.hash=location.hash;
    history.replaceState(null,'',u.href);
  }
}
menu.onchange=e=>{chooseExample(e.target.value);get('control-example').focus({preventScroll:true});};
pick.onchange=e=>{show(e.target.value);get('control-entity').focus({preventScroll:true});};
get('entityGraph').onclick=e=>{
  const b=e.target.closest('[data-key]');if(!b)return;
  show(b.dataset.key);get('control-entity').focus({preventScroll:true});
};
get('entityBack').onclick=()=>{if(stack.length)show(stack.pop(),false);};
get('copyExample').onclick=()=>copy(address(),get('exampleFeedback'));
get('saveExample').onclick=()=>download('example-'+selected+'.json',JSON.stringify(graphs[selected],null,2)+'\n','application/json');
chooseExample(selected,params.get('entity'));


const editor=get('graphEditor'),file=get('graphFile'),report=get('checkReport');
const original=report.innerHTML;
let working=null;
function instruction(message){
  working=null;get('saveGraph').disabled=true;
  report.innerHTML=message?'<p>'+text(message)+'</p>':original;
}
function replaceEditor(raw){
  if(editor.value.trim()&&editor.value.trim()!==raw.trim()&&!confirm('Replace the text currently in the local checker?'))return false;
  editor.value=raw;instruction('Choose Check graph to assess this working copy.');
  return true;
}
function run(){
  try{
    const doc=check.parse(editor.value);
    const decisions=check.validate(doc);
    working=doc;
    get('saveGraph').disabled=false;
    report.innerHTML=`<h3>Structure and local checks passed</h3><p>${doc.example?'Synthetic example':'Graph marked as observed'} · ${doc.releases.length} release${doc.releases.length===1?'':'s'} · ${decisions.length} evaluation${decisions.length===1?'':'s'}</p>`+
      (decisions.length?decisions.map(r=>`<div class="check-entry"><b>${text(r.evaluation)}</b>${badge(r.outcome)}</div>`).join(''):'<p>Inventory only. No evaluation was declared.</p>')+
      '<p>Run the reference Python checker and verify all evidence before relying on the recorded conditions.</p>';
  }catch(e){
    instruction();
    report.innerHTML=`<h3>Check failed</h3><p>${text((e.message||'Invalid JSON').slice(0,350))}</p><p>Keep the working copy, correct the first reported issue and try again.</p>`;
  }
}
editor.addEventListener('input',()=>instruction('Working copy changed. Check it again before saving.'));
file.onchange=async()=>{
  const item=file.files[0];if(!item)return;
  if(item.size>2000000){instruction('Use the reference Python checker for files over 2 MB.');file.value='';return;}
  try{const raw=await item.text();if(replaceEditor(raw))run();}
  catch{instruction('The browser could not read this file. Paste its JSON below.');}
  file.value='';
};
get('editExample').onclick=()=>{
  if(!replaceEditor(get('graphPreview').textContent))return;
  get('check').scrollIntoView({block:'start'});editor.focus({preventScroll:true});run();
};
get('clearGraph').onclick=()=>{editor.value='';file.value='';instruction();editor.focus();};
get('validateGraph').onclick=run;
get('saveGraph').onclick=()=>{
  if(working)download('pavedata-checked-graph.json',editor.value,'application/json');
};

const kind=get('defChoice'),query=get('fieldSearch'),list=get('fieldList');
kind.innerHTML='<option value="all">All entities</option><option value="graph">Top-level object</option>'+
  Object.entries(types).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('');
function expression(s){
  if(s.$ref)return s.$ref.split('/').at(-1);
  if(s.oneOf)return s.oneOf.map(expression).join(' or ');
  if('const' in s)return 'exactly '+s.const;
  if(s.type==='array')return 'list of '+expression(s.items)+(s.minItems?' · at least '+s.minItems:'')+(s.uniqueItems?' · unique':'');
  if(s.type==='object')return 'object with '+s.required.join(', ');
  if(s.enum)return s.enum.join(' / ');
  return [s.type,s.format,s.pattern==='\\S'?'nonblank':s.pattern,
    s.minimum!=null?'min '+s.minimum:'',s.maximum!=null?'max '+s.maximum:'',
    s.exclusiveMinimum!=null?'greater than '+s.exclusiveMinimum:''].filter(Boolean).join(' · ');
}
function dictionary(){
  const term=query.value.trim().toLowerCase();
  let fields=0;
  list.innerHTML=Object.entries({graph:spec,...spec.$defs}).map(([k,d])=>{
    if(kind.value!=='all'&&kind.value!==k)return '';
    const subject=k==='graph'?['Top-level object','All required arrays must be present. Use an empty array when no records apply and the minimum length permits it.']:types[k];
    const members=Object.entries(d.properties).filter(([key,v])=>
      !term||[key,k,expression(v),subject[0]].join(' ').toLowerCase().includes(term));
    if(!members.length)return '';
    fields+=members.length;
    return `<details class="research-table" ${kind.value!=='all'||term||k==='graph'?'open':''}><summary>${subject[0]} · ${members.length}</summary>
     <p>${text(subject[1])}</p><dl class="entity-fields">${members.map(([name,prop])=>`<div><dt>${text(name)}<small>${d.required.includes(name)?'Required':'Optional'}</small></dt><dd>${text(expression(prop))}</dd></div>`).join('')}</dl></details>`;
  }).join('');
  get('fieldStats').textContent=fields?fields+' matching fields across '+list.children.length+' record definitions.':'No matching fields. Try a shorter search or reset the selection.';
}
query.oninput=dictionary;kind.onchange=dictionary;
get('fieldReset').onclick=()=>{query.value='';kind.value='all';dictionary();};
dictionary();
})();
