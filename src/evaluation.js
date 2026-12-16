/* Task-specific benchmarks. The gate reads recorded states only. */
(function(){
'use strict';
const {get,text,external,select,download,csv,copy,svgIcon}=window.PaveUI;
const M=window.PaveMath,S=window.PAVE_STUDY, {models,plans,checked}=window.PAVE_MODELS;
const tasklist=S.tasks.map(r=>[r.task,plans[r.task].name]);
const params=new URLSearchParams(location.search);
let chosen=S.cases.find(c=>c.case===params.get('case'))||S.cases.find(c=>c.task===params.get('task'))||S.cases.find(c=>c.case==='C04');
let task=chosen.task,bytes=params.get('evidence')==='bytes',group='all',outcome='all',selectedGate='';
const options=[['default','Precautionary'],['bytes','Confirmed bytes only']];
const colors={blocked:'Blocked',pending:'Pending',pass:'Supported',fail:'Failed',sample:'Sample',manifest:'Inventory',metadata:'Metadata',incomplete:'Incomplete',na:'Outside scope',Y:'Y · Support',N:'N · Contradiction',U:'U · Unknown',X:'X · Conflict'};
const badge=s=>`<span class="lab-status" data-status="${text(s)}">${text(colors[s]||s)}</span>`;
const pretty=s=>s.charAt(0).toUpperCase()+s.slice(1);
const features=rows=>'<dl class="lab-pairs">'+rows.map(([k,v])=>`<div><dt>${text(k)}</dt><dd>${text(v)}</dd></div>`).join('')+'</dl>';
const all=()=>S.cases.filter(r=>r.task===task);
const gates={
  identity:['Release','Check that the version, distribution and exact inventory can be identified. Mirrors require an explicit link to the source.'],
  fit:['Target fit','Check that the available labels, reference measurements and population answer this question. A related task may need different evidence.'],
  rights:['Permission','Check component terms and authorization for this use with the rights holder. No clearance follows from a public landing page.'],
  retrieval:['Retrieval','Metadata, inventory and sampled files support different observations. The proposed benchmark requires a complete authorized set. Incomplete required material blocks the comparison.'],
  independence:['Independence','Test the declared independent unit across all fitting, tuning and evaluation inputs. Preserve uncertainty about transforms, repeated drives and undisclosed training.'],
  linkage:['Reference','Link the measured target to the correct lane, direction, surveyed support and date. For future decisions, use only information available at the prediction origin.']
};
function gateValue(k){return k==='independence'&&bytes?chosen.split_bytes_only:chosen[k];}
function viewUrl(anchor='cases'){
  const u=new URL(location.href);
  u.search=new URLSearchParams({task,case:chosen.case,evidence:bytes?'bytes':'default'});u.hash=anchor;return u.href;
}
function preserve(){
  if(location.protocol!=='file:')history.replaceState(null,'',viewUrl(location.hash.slice(1)));
}
function renderPlan(){
  const q=S.tasks.find(r=>r.task===task),p=plans[task];
  for(const b of get('taskChoices').children)b.setAttribute('aria-pressed',String(b.dataset.task===task));
  get('mobileTask').value=task;
  get('taskDetails').innerHTML=`<h2>${text(p.question)}</h2>
   <div class="plan-fields">
     ${features([['Population',pretty(q.target_population)],['Inputs',pretty(q.inputs)],['Reference',pretty(q.target)]])}
     ${features([['Unit',pretty(q.unit)],['Keep together',pretty(q.protect)],['Metric',q.primary_metric],['Also report',pretty(q.report)]])}
   </div>
   <div class="plan-steps"><h3>Start with a baseline</h3><p>${text(p.baseline)}</p>
   <h3>Challenge the comparison</h3><p>${text(p.stress)} ${text(p.limit)}</p></div>
   <p class="plan-links"><a href="#modelOptions">Review ${p.models.length} alternatives</a> <a href="index.html?figure=${p.more}#findings">Explore a related finding</a></p>`;
  get('modelSummary').textContent=p.name+'. These resources provide candidate methods or comparison designs. Use the same population and evaluation protocol for each eligible model.';
  get('modelList').innerHTML=p.models.map(id=>{
    const m=models[id];
    return `<article class="model-row"><div><h3>${external(m.url,m.name)}</h3>${m.permalink?
      '<div class="model-version">'+external(m.permalink,'Revision '+m.revision.slice(0,9))+'</div>':'<div class="model-version">Reference page</div>'}</div>
    <div><p>${text(m.use)}</p><p><b>Check before use.</b> ${text(m.check)}</p></div></article>`;
  }).join('');
}
function showGate(k){
  selectedGate=k;
  for(const b of get('gateFlow').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.gate===k));
  const value=gateValue(k);
  const why=k==='independence'&&chosen.case==='C06'?
    (bytes?'The reorientation evidence alone cannot confirm identical bytes. This branch remains pending.':'The transformation screen triggers the declared precautionary stop. Exact ancestry remains unresolved.'):gates[k][1];
  get('gateInfo').innerHTML=`<p><strong>${text(gates[k][0])} · ${text(colors[value]||value)}</strong> &nbsp; ${text(why)}</p>`;
}
function renderCase(){
  const focus=document.activeElement?.id;
  const c=chosen, final=M.gate(c,bytes);
  const selections=all().map(r=>[r.case,r.case+' · '+r.edition]);
  const trigger=Object.keys(gates).filter(k=>gateValue(k)!=='na');
  const fail=trigger.find(k=>['fail','incomplete'].includes(gateValue(k)));
  get('caseControls').innerHTML=select('caseTask','Task',tasklist,task)+select('caseChoice','Inspected edition',selections,c.case)+
    select('policy','Split evidence',options,bytes?'bytes':'default');
  if(focus?.startsWith('control-'))get(focus)?.focus({preventScroll:true});
  get('caseRecord').innerHTML=`<div><h3><a href="dataset.html?id=${c.id}">${text(c.name)}</a></h3>
     <p>${c.case} · ${c.id} · ${external(c.source,c.edition)}${c.also?' · '+external(c.also,'Related source'):''}</p></div>
     <div>${badge(final)}</div>`;
  const flow=get('gateFlow');
  flow.style.setProperty('--gates',trigger.length);
  flow.innerHTML=trigger.map(k=>`<button type="button" data-gate="${k}" aria-controls="gateInfo" aria-pressed="false">
    <span>${text(gates[k][0])}</span>${badge(gateValue(k))}</button>`).join('');
  const inspect=fail||trigger.find(k=>gateValue(k)==='pending')||trigger[0];
  showGate(inspect);
  get('caseDetails').innerHTML=`<div class="decision-pair"><div><h3>Evidence for this use</h3><p>${text(c.note)}</p>
      <p>Protect <b>${text(c.group)}</b> in the proposed split.</p></div>
      <div><h3>Next check</h3><p>${text(c.needed_to_continue)}.</p>
      <p class="threshold">${c.case==='C06'&&bytes?'The byte-only policy requires a confirmed identical pair for this split objection.':'Stop condition · '+text(c.minimum_to_reject_or_halt)}</p></div></div>
      ${c.case==='C09'||c.case==='C20'?'<p class="source-limits">The automated LTPP endpoint check was unresolved. Verify the report number FHWA-HRT-21-038 and release notes before using the engineering fields.</p>':''}
      ${c.id==='DS-190'?'<p><a href="evaluation.html?case='+(c.case==='C14'?'C15':'C14')+'#cases">Compare HRP4K '+(c.case==='C14'?'1.01':'1.0')+'</a> · <a href="profile.html?example=hrp">Compare both version records</a></p>':''}`;
  get('moduleBody').innerHTML=`<p>${text(c.conditional_basis)}</p>`+Object.entries(c.states).map(([key,state])=>{
    const def=S.criteria.find(d=>d.id===key);
    return `<div class="module-line"><div>${badge(state)}</div><div><strong>${key} · ${text(def.name)}</strong><p>${text(def.definition)}</p></div></div>`;
  }).join('')+'<p>These evidence checks do not add points to the historical score. Missing tests and unknown provider information both use U.</p>';
  get('caseFeedback').textContent='';
}
function filteredCases(){return S.cases.filter(c=>(group==='all'||c.task===group)&&(outcome==='all'||M.gate(c,bytes)===outcome));}
function list(){
  const cases=filteredCases();
  const n=cases.filter(c=>M.gate(c,bytes)==='blocked').length;
  get('listStats').textContent=`${cases.length} questions · ${n} blocked · ${cases.length-n} pending · ${bytes?'confirmed bytes only':'precautionary policy'}`;
  get('saveAssessments').disabled=!cases.length;
  get('allCases').innerHTML=cases.length?cases.map(c=>`<a class="case-row" href="evaluation.html?case=${c.case}&amp;evidence=${bytes?'bytes':'default'}#cases" data-id="${c.case}">
    <span>${c.case}</span><span><b>${c.id}</b> · ${text(c.edition)}</span><span>${text(plans[c.task].name)}</span>
    <span>${badge(M.gate(c,bytes))}</span>${svgIcon('arrow')}</a>`).join(''):'<p class="empty-note">No assessments match both filters. Choose a different task or outcome.</p>';
}
function setTask(key,c){
  if(!Object.hasOwn(plans,key))return;
  task=key;chosen=c||all()[0];renderPlan();renderCase();list();preserve();
}
get('taskChoices').innerHTML=tasklist.map(([k,label])=>`<button type="button" data-task="${k}">${text(label)}${svgIcon('arrow',16)}</button>`).join('');
get('taskChoices').onclick=e=>{const b=e.target.closest('[data-task]');if(b)setTask(b.dataset.task);};
get('mobileTask').innerHTML=tasklist.map(([k,label])=>`<option value="${k}">${text(label)}</option>`).join('');
get('mobileTask').onchange=e=>setTask(e.target.value);
get('caseControls').onchange=e=>{
  const k=e.target.dataset.option,v=e.target.value;
  if(k==='caseTask'){setTask(v);return;}
  if(k==='caseChoice')chosen=S.cases.find(c=>c.case===v);
  if(k==='policy')bytes=(v==='bytes');
  renderCase();list();preserve();
};
get('gateFlow').onclick=e=>{const b=e.target.closest('[data-gate]');if(b)showGate(b.dataset.gate);};
get('listControls').innerHTML=select('listTask','Task',[['all','All tasks'],...tasklist],group)+
  select('status','Outcome',[['all','Any outcome'],['blocked','Blocked'],['pending','Pending']],outcome);
get('listControls').onchange=e=>{
  if(e.target.dataset.option==='listTask')group=e.target.value;else outcome=e.target.value;
  list();
};
get('allCases').onclick=e=>{
  const a=e.target.closest('[data-id]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  const c=S.cases.find(v=>v.case===a.dataset.id);setTask(c.task,c);
  location.hash='cases';get('cases').scrollIntoView({block:'start'});get('control-caseChoice').focus({preventScroll:true});
};
get('copyPlan').onclick=()=>copy(viewUrl('taskPlan'),get('planFeedback'));
get('caseCopy').onclick=()=>copy(viewUrl(),get('caseFeedback'));
get('caseExport').onclick=()=>download('pavedata-'+chosen.case+'.json',JSON.stringify({
  version:S.version,freeze:S.frozen,decision_policy:bytes?'bytes_only':'precautionary',outcome:M.gate(chosen,bytes),
  task_reference:S.tasks.find(t=>t.task===task),assessment:chosen,assessment_url:viewUrl(),
  scope:'Provisional AI-assisted scenario. This file is not a validated metadata graph or a clearance for use.'
},null,2)+'\n','application/json');
get('saveAssessments').onclick=()=>{
  const rows=filteredCases().map(c=>{const {states,...p}=c;return {...p,selected_policy:bytes?'bytes_only':'precautionary',outcome:M.gate(c,bytes),
    ...Object.fromEntries(S.totals.map(r=>[r.criterion,states[r.criterion]||'-']))};});
  download('pavedata-assessments.csv',csv(rows),'text/csv;charset=utf-8');
};


get('savePlan').onclick=()=>{
  const q=S.tasks.find(r=>r.task===task),p=plans[task];
  const selected=p.models.map(k=>{
    const m=models[k];return `* [${m.name}](${m.permalink||m.url}). ${m.use} ${m.check}`;
  }).join('\n');
  const md=`# ${p.name} study plan

${p.question}

## Proposed design

* Intended population — ${q.target_population}.
* Inputs — ${q.inputs}.
* Target — ${q.target}.
* Unit — ${q.unit}.
* Protect together — ${q.protect}.
* Primary metric — ${q.primary_metric}.
* Also report — ${q.report}.

${p.baseline}

${p.stress} ${p.limit}

## Inspected example

[${chosen.case} · ${chosen.id} · ${chosen.edition}](${chosen.source})

For this comparison the ${bytes?'byte-only':'precautionary'} rule gives **${M.gate(chosen,bytes)}**. ${chosen.note}

Next check — ${chosen.needed_to_continue}.

This example is a provisional AI-assisted assessment. Verify the conditions and permissions independently. No candidate model is endorsed or tested here.

## Candidate comparisons

${selected}

## Record before testing

- [ ] Release identifier and distribution URI, version, license scope and retrieval status
- [ ] Manifest hash and exact denominators for files, captures and protected groups
- [ ] Inclusion criteria, missing values, negative convention and label version
- [ ] Dates and locations held out, information cutoff and exposure across tasks
- [ ] Acquisition scale, sensor timing, calibration and field linkage if applicable
- [ ] Model and processor revision, weights digest, fitting data, prompt or transform policy
- [ ] Training and tuning budgets, seeds, rejection rules and validation-only settings
- [ ] Prespecified comparison, uncertainty unit, subgroups and excluded observations
- [ ] Independent review, failure examples, unresolved risks and limits on deployment

Generated from PaveData Atlas ${S.version} · Evidence snapshot ${checked}.
[Method and source locators](https://ambientintelligence-lab.github.io/Pavement_Atlas/methods.html)
`;
  download('pavedata-'+task+'-'+chosen.case+'.md',md,'text/markdown;charset=utf-8');
};
renderPlan();renderCase();list();
})();
