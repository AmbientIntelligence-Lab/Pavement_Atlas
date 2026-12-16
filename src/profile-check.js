/* Offline browser companion to research/code/check_profile.py.
 * Interprets only the keywords and the fixed schema shipped in PaveData 1.4.
 * No user-supplied schema or URL is fetched, resolved or evaluated. */
(function(root){
'use strict';
const spec=root.PAVE_SCHEMA;
const targets=new Map([['distress','fatigue_area'],['forecast','IRI'],['maintenance','inspection_priority']]);
const required=new Map([['distress','section'],['forecast','corridor'],['maintenance','agency'],['dialogue','dialogue_group']]);
const units=new Map([['fatigue_area','m2'],['IRI','m/km'],['PCI','points'],['pothole_count','count'],['inspection_priority','binary']]);
const day=86400000;
function check(ok,message){
  if(!ok)throw new Error(message);
}
function parse(raw){
  check(typeof raw==='string'&&raw.length<=2000000,'Use the Python checker for files larger than 2 million characters.');
  const input=raw.replace(/^\uFEFF/,'');
  const doc=JSON.parse(input);
  // JSON.parse accepts duplicate keys. Walk the validated token stream to
  // reject them, including keys with different escape representations.
  const stack=[];
  const lex=/("(?:[^"\\]|\\.)*")(\s*:)?|[{}\[\]]/g;
  let match;
  while((match=lex.exec(input))){
    if(match[1]){
      if(match[2]){
        const key=JSON.parse(match[1]),set=stack.at(-1);
        check(!set.has(key),'Duplicate JSON property '+key.slice(0,80)+'.');
        set.add(key);
      }
    }else if(match[0]==='{'||match[0]==='['){
      check(stack.length<64,'Use a shallower document or check the file in Python.');
      stack.push(new Set());
    }else stack.pop();
  }
  return doc;
}
function validDate(value){
  const match=/^(\d{4})-(\d\d)-(\d\d)(?:T(\d\d):(\d\d):(\d\d)(?:\.\d+)?(Z|[+-]\d\d:\d\d))?$/.exec(value);
  if(!match)return false;
  const [,y,m,d,hh,mm,ss,z]=match;
  if(+y<1||+m<1||+m>12||+d<1||+d>new Date(Date.UTC(+y<100?+y+2000:+y,+m,0)).getUTCDate())return false;
  if(hh==null)return true;
  if(+hh>=24||+mm>=60||+ss>=60||(z!=='Z'&&(+z.slice(1,3)>23||+z.slice(-2)>59)))return false;
  return Number.isFinite(Date.parse(value));
}
function instant(value){
  check(typeof value==='string'&&value.length>10&&validDate(value),'An exact comparison needs a timestamp and a UTC offset.');
  return Date.parse(value);
}
function schema(value,s,path){
  if(s.$ref)return schema(value,spec.$defs[s.$ref.split('/').at(-1)],path);
  if(s.oneOf){
    let ok=0;
    for(const choice of s.oneOf){
      try{schema(value,choice,path);ok++;}catch{/* another permitted type may match */}
    }
    check(ok===1,path+' must match one permitted type and format.');
    return;
  }
  if('const' in s)check(value===s.const,path+' must equal '+s.const+'.');
  if(s.enum)check(s.enum.includes(value),path+' must be one of '+s.enum.join(', ')+'.');
  if(!s.type)return;
  const kind=value===null?'null':Array.isArray(value)?'array':typeof value;
  check(kind===s.type||(s.type==='integer'&&Number.isSafeInteger(value)),path+' requires '+s.type+'.');
  if(kind==='object'){
    for(const key of s.required||[])check(Object.hasOwn(value,key),path+' needs the field '+key+'.');
    for(const [k,v] of Object.entries(value)){
      if(!Object.hasOwn(s.properties,k)){check(s.additionalProperties!==false,path+' contains an unknown field '+k.slice(0,80)+'.');continue;}
      schema(v,s.properties[k],path+'.'+k);
    }
  }else if(kind==='array'){
    if(s.minItems!=null)check(value.length>=s.minItems,path+' needs at least '+s.minItems+' entries.');
    if(s.uniqueItems)check(new Set(value).size===value.length,path+' contains repeated keys.');
    value.forEach((v,i)=>schema(v,s.items,path+'['+i+']'));
  }else if(kind==='number'){
    check(Number.isFinite(value),path+' contains a non-finite number.');
    if(s.minimum!=null)check(value>=s.minimum,path+' is below '+s.minimum+'.');
    if(s.exclusiveMinimum!=null)check(value>s.exclusiveMinimum,path+' must exceed '+s.exclusiveMinimum+'.');
    if(s.maximum!=null)check(value<=s.maximum,path+' exceeds '+s.maximum+'.');
  }else if(kind==='string'){
    if(s.minLength!=null)check(Array.from(value).length>=s.minLength,path+' is too short.');
    if(s.maxLength!=null)check(Array.from(value).length<=s.maxLength,path+' is too long.');
    if(s.pattern)check(new RegExp(s.pattern,'u').test(value),path+' does not match the required pattern.');
    if(s.format==='date-time')check(value.includes('T')&&validDate(value),path+' needs a real date, time and offset.');
    if(s.format==='uri'){
      let parsed;
      try{parsed=new URL(value);}catch{/* invalid */}
      check(parsed&&parsed.host&&!/[\s\\<>"]|%(?![a-fA-F0-9]{2})/.test(value),path+' needs an HTTP or HTTPS URI.');
    }
  }
}
function acyclic(rows,parents){
  const graph=new Map(rows.map(r=>[r.id,parents(r)])),done=new Set(),path=new Set();
  function visit(key){
    if(done.has(key))return;
    check(!path.has(key),'A lineage or revision cycle reaches '+key+'.');
    path.add(key);
    for(const k of graph.get(key)||[])visit(k);
    path.delete(key);done.add(key);
  }
  for(const k of graph.keys())visit(k);
}
const equal=(a,b,fields)=>fields.every(k=>a[k]===b[k]);
function road(segment){
  check(segment.direction&&segment.lane,'Direction and lane are required for a spatial decision.');
  return JSON.stringify([segment.agency,segment.network,segment.route,segment.direction,segment.lane]);
}
function compatible(a,b){
  check(equal(a,b,['network_version','linear_reference','crs']),'A network version, datum or reference change requires a crosswalk.');
}
function intersects(a,b){
  if(road(a)!==road(b))return false;
  compatible(a,b);
  return Math.min(a.end_m,b.end_m)>Math.max(a.start_m,b.start_m);
}
function intervals(entries){
  const roads=new Map();
  for(const [seg,role] of entries){
    const key=road(seg);
    if(!roads.has(key))roads.set(key,[]);
    roads.get(key).push([seg,role]);
  }
  for(const group of roads.values()){
    const high=new Map();
    group.sort((a,b)=>a[0].start_m-b[0].start_m);
    for(const [seg,role] of group){
      compatible(seg,group[0][0]);
      for(const [other,end] of high)if(other!==role)check(end<=seg.start_m,'Overlapping road support crosses the split.');
      high.set(role,Math.max(high.get(role)||0,seg.end_m));
    }
  }
}
function partition(ev,samples,get,items){
  const roles=new Set(samples.map(r=>r.split)),units=new Set(ev.split_units),task=ev.task;
  check(roles.has('train')&&roles.has('test')&&!roles.has('unused'),'Declare both training and testing. Exclude unused inputs.');
  if(required.has(task))check(units.has(required.get(task)),'Protect the '+required.get(task)+' unit for this task.');
  if(task==='dialogue')check(units.has('prompt_template')&&samples.some(r=>r.kind==='dialogue'&&r.split==='test'),
    'Protect prompt templates and include held-out dialogue inputs.');
  const links=new Map();
  function root(k){
    if(!links.has(k))links.set(k,k);
    while(k!==links.get(k)){links.set(k,links.get(links.get(k)));k=links.get(k);}
    return k;
  }
  function join(a,b){links.set(root(a),root(b));}
  for(const a of items){
    for(const k of ['parent_group','capture','sha256','dialogue_group'])if(a[k])join('item:'+a.id,k+':'+a[k]);
    for(const k of a.derived_from)join('item:'+a.id,'item:'+k);
  }
  const seen=new Map(), covered=[];
  function protect(field,value,role){
    check(value,'Missing split key '+field+'.');
    const key=JSON.stringify([field,value]);
    if(seen.has(key))check(seen.get(key)===role,'Shared '+field+' across partitions.');
    seen.set(key,role);
  }
  for(const a of samples){
    const role=a.split,c=get('captures',a.capture);
    protect('source, derivative or digest',root('item:'+a.id),role);
    for(const k of units){
      if(['sha256','capture','parent_group','dialogue_group','prompt_template'].includes(k)){
        if(task==='dialogue'&&['dialogue_group','prompt_template'].includes(k)&&a.kind!=='dialogue')continue;
        protect(k,a[k],role);
      }else if(['trip','vehicle','site'].includes(k))protect(k,c[k],role);
      else if(['section','corridor','agency','route'].includes(k)){
        check(c.support,'A section is missing for the proposed split.');
        const g=get('segments',c.support.segment);
        if(k==='section')covered.push([g,role]);
        else if(k==='agency')protect(k,g.agency,role);
        else if(k==='route')protect(k,[g.agency,g.network,g.route],role);
        else protect(k,[g.agency,g.corridor],role);
      }else throw new Error('Unknown split unit.');
    }
    if(targets.has(task)&&!units.has('section')){
      check(c.support,'Missing section for a field task.');
      covered.push([get('segments',c.support.segment),role]);
    }
  }
  intervals(covered);
  const listed=new Set(ev.inputs);
  for(const a of items)if(ev.releases.includes(a.release)&&a.split!=='unused')check(listed.has(a.id),'Assigned input omitted from the declared release.');
}


function survey(y,g){
  const measured=y.status==='observed';
  check((y.value!==null)===measured,'Unrated measurements must remain null. An observed zero is a measurement.');
  if(y.available_at)check(instant(y.available_at)>=instant(y.date),'The measurement cannot be available before the survey.');
  if(!units.has(y.metric))return;
  check(y.unit===units.get(y.metric),'Unexpected unit for '+y.metric+'.');
  if(!measured)return;
  check(y.value>=0,'A measured value cannot be negative for this metric.');
  if(y.metric==='PCI')check(y.value<=100,'PCI cannot exceed 100.');
  if(y.metric==='inspection_priority')check([0,1].includes(y.value),'Inspection priority must be binary.');
  if(y.metric==='pothole_count')check(Number.isInteger(y.value),'The count must be a whole number.');
  if(y.metric==='fatigue_area'){
    check(y.width_m!==null,'Specify the width surveyed for fatigue area.');
    check(y.value<=y.width_m*(g.end_m-g.start_m),'Fatigue area exceeds surveyed area.');
  }
}
function linkage(ev,samples,refs,get,x){
  const task=ev.task, future=['forecast','maintenance'].includes(task),tol=ev.tolerance;
  check(targets.has(task),'No engineering target has been defined for this task.');
  check(samples.length&&refs.length&&tol,'Declare the linking inputs, references and tolerances.');
  let cutoff;
  if(future){
    check(ev.information_cutoff&&ev.horizon_days,'Specify the prediction cutoff and horizon.');
    cutoff=instant(ev.information_cutoff);
    if(task==='maintenance')check(ev.budget,'A decision budget is required.');
  }else check(ev.horizon_days===null&&ev.information_cutoff===null,'No forecast horizon applies to a contemporaneous match.');
  for(const y of refs){
    check(y.status==='observed','The target was not observed.');
    check(y.metric===targets.get(task),'The task and survey target are incompatible.');
  }
  const links=new Map(),used=new Set(),inputs=new Set(ev.inputs),goal=new Set(ev.references);
  for(const m of x.matches){
    if(m.quality_flag==='accepted'&&inputs.has(m.item)&&goal.has(m.survey)){
      check(!links.has(m.item),'Multiple accepted references for one input.');
      links.set(m.item,m);
    }
  }
  for(const a of samples){
    const m=links.get(a.id);
    check(m,'Each input needs one accepted reference.');
    const y=get('surveys',m.survey),g=get('segments',y.segment),cap=get('captures',a.capture),support=cap.support;
    used.add(y.id);
    check(support&&support.segment===g.id,'Capture and reference support do not agree.');
    road(g);
    const fraction=Math.max(0,Math.min(support.end_m,g.end_m)-Math.max(support.start_m,g.start_m))/(g.end_m-g.start_m);
    check(Math.abs(m.overlap-fraction)<1e-6,'The recorded coverage does not match the interval geometry.');
    check(fraction>=tol.min_overlap,'The overlap is too small.');
    check(cap.pose_accuracy_m!==null&&cap.pose_accuracy_m<=tol.max_position_error_m,'Position tolerance is missing or exceeded.');
    check(m.work_history==='documented','The work history is uncertain.');
    const time=instant(cap.time),observed=instant(y.date);
    const jobs=x.treatments.filter(t=>intersects(get('segments',t.segment),g));
    if(future){
      check(m.origin&&cap.available_at&&y.available_at,'Supply the origin and availability timestamps.');
      const origin=instant(m.origin);
      check(time<=instant(cap.available_at)&&instant(cap.available_at)<=origin&&origin<observed,'A prediction uses future information or lacks a later measurement.');
      check(Math.abs((observed-origin)/day-ev.horizon_days)<1e-5,'Incorrect forecast horizon.');
      check((origin-time)/day<=tol.max_abs_lag_days,'The forecast input is too old.');
      if(ev.claim==='benchmark'&&['train','val'].includes(a.split)){
        check(instant(y.available_at)<=cutoff,'Training or tuning outcome unavailable at the cutoff.');
      }else check(origin===cutoff,'The prediction origin differs from the cutoff.');
      if(task==='maintenance')check(jobs.some(t=>instant(t.end)<=origin&&t.cost!==null),'Missing prior treatment and cost evidence.');
    }else{
      check(m.origin===null,'An origin is unexpected for this observation.');
      check(Math.abs(m.lag_days)<=tol.max_abs_lag_days,'The time window was exceeded.');
      check(g.width_m!==null&&y.width_m!==null&&Math.abs(g.width_m-y.width_m)<1e-6,'Verify and reconcile the survey width.');
      for(const t of jobs)check(instant(t.end)<Math.min(time,observed)||instant(t.start)>Math.max(time,observed),
        'An intervention overlaps the comparison period.');
    }
  }
  check(used.size===goal.size,'A reference lacks an accepted input.');
}
function decision(ev,r){
  const values=[ev.identity];
  if(ev.claim!=='inventory')values.push(ev.fit,ev.permission,r.retrieval==='complete'?'pass':r.retrieval==='incomplete'?'fail':'pending');
  if(ev.claim==='benchmark')values.push(ev.independence);
  if(ev.claim==='engineering'||(ev.claim==='benchmark'&&(targets.has(ev.task)||ev.linkage!=='na')))values.push(ev.linkage);
  return values.includes('fail')?'blocked':values.some(v=>v!=='pass')?'pending':'conditions recorded';
}
function validate(x){
  schema(x,spec,'$');
  const keys=new Set(),sets=new Map();
  function unique(id){check(!keys.has(id),'Duplicate ID '+id.slice(0,80)+'.');keys.add(id);}
  for(const [key,values] of Object.entries(x)){
    if(!Array.isArray(values))continue;
    const subset=new Map();
    for(const v of values){unique(v.id);subset.set(v.id,v);}
    sets.set(key,subset);
  }
  for(const r of x.releases)for(const n of r.counts)unique(n.id);
  check(keys.size<=3000,'Run the full Python checker for graphs with more than 3,000 entities.');
  const get=(k,id)=>{
    const r=sets.get(k)?.get(id);
    check(r,'Unknown '+k+' reference '+String(id).slice(0,70)+'.');return r;
  };
  const evidence=r=>{for(const s of [].concat(r.basis))get('sources',s);};
  for(const r of x.sources){
    instant(r.checked);
    if(!x.example)check(r.basis!=='synthetic'&&r.reviewer_role!=='simulation','Declare synthetic sources with the example flag.');
  }
  for(const f of x.findings){
    check(keys.has(f.subject),'Unknown subject for a finding.');
    evidence(f);
    if(f.supersedes!==null)check(equal(get('findings',f.supersedes),f,['criterion','subject']),'A revision requires the same criterion and subject.');
  }
  acyclic(x.findings,r=>r.supersedes?[r.supersedes]:[]);
  for(const r of x.releases){
    for(const n of r.counts){evidence(n);check(x.example||n.kind!=='synthetic','A real release cannot use a synthetic count.');}
    for(const p of r.lineage){get('releases',p.parent);evidence(p);check(p.parent!==r.id,'Self-referential release.');}
  }
  acyclic(x.releases,r=>r.lineage.filter(p=>['derives','subset','supersedes','component'].includes(p.relation)).map(p=>p.parent));
  for(const g of x.segments)check(g.start_m<g.end_m,'Section limits must be increasing.');
  for(const c of x.captures){
    get('releases',c.release);
    if(c.time!==null){instant(c.time);check(c.clock,'Missing time base.');}
    if(c.available_at)check(c.time&&instant(c.available_at)>=instant(c.time),'Check capture time and availability.');
    if(c.support){
      const g=get('segments',c.support.segment),s=c.support;
      check(s.start_m<s.end_m,'Capture limits must increase.');
      check(s.end_m>g.start_m&&g.end_m>s.start_m,'Capture support is outside the section.');
    }
  }
  for(const y of x.surveys){
    evidence(y);if(y.date.length===7)check(validDate(y.date+'-01'),'Invalid survey month.');else instant(y.date);
    survey(y,get('segments',y.segment));
  }
  for(const job of x.treatments){
    get('segments',job.segment);evidence(job);
    check(instant(job.start)<=instant(job.end),'Treatment ends before it starts.');
    check(job.cost===null||job.currency,'Missing treatment currency.');
  }
  for(const a of x.items){
    check(get('captures',a.capture).release===a.release,'The capture belongs to another release.');
    if(a.kind==='dialogue')check(a.dialogue_group&&a.role_pattern&&a.prompt_template,'Specify group, alternating roles and template for dialogue.');
    for(const p of a.derived_from)get('items',p);
  }
  acyclic(x.items,r=>r.derived_from);
  for(const a of x.annotations||[]){
    evidence(a);get('releases',a.release);get('items',a.item);
    if(a.status==='negative')check(a.negative_rule,'A negative annotation requires a convention.');
    if(a.status==='missing')check(a.sha256===null,'A missing annotation cannot have file content.');
    if(a.supersedes!==null)check(equal(a,get('annotations',a.supersedes),['item','kind','scheme']),'Incompatible annotation revision.');
  }
  acyclic(x.annotations||[],r=>r.supersedes?[r.supersedes]:[]);
  for(const m of x.matches){
    evidence(m);
    const a=get('items',m.item),y=get('surveys',m.survey),c=get('captures',a.capture);
    check(m.segment===y.segment,'Match points to another section.');
    check(c.time&&Math.abs((instant(y.date)-instant(c.time))/day-m.lag_days)<1e-5,'Recorded lag is inconsistent with source dates.');
  }
  return x.evaluations.map(ev=>{
    evidence(ev);
    const rel=ev.releases.map(k=>get('releases',k)),samples=ev.inputs.map(k=>get('items',k)),refs=ev.references.map(k=>get('surveys',k));
    check(samples.every(v=>ev.releases.includes(v.release)),'An input release is not declared.');
    if(ev.claim==='engineering')check(targets.has(ev.task),'Engineering target is undefined for this task.');
    if(ev.claim==='benchmark')check(ev.independence!=='na','A benchmark requires an independence decision.');
    if(ev.claim==='engineering'||(ev.claim==='benchmark'&&targets.has(ev.task)))check(ev.linkage!=='na','Record a reference linkage decision.');
    if(ev.independence==='pass'){
      check(ev.claim==='benchmark','Record independent tests as benchmarks.');
      partition(ev,samples,get,x.items);
    }
    if(ev.linkage==='pass'){
      check(['benchmark','engineering'].includes(ev.claim),'Linkage requires an engineering or benchmark use.');
      linkage(ev,samples,refs,get,x);
    }
    const decisions=Object.fromEntries(rel.map(r=>[r.id,decision(ev,r)])),results=Object.values(decisions);
    return {evaluation:ev.id,example:x.example,outcome:results.includes('blocked')?'blocked':results.includes('pending')?'pending':'conditions recorded',decisions};
  });
}
root.PaveProfile=Object.freeze({parse,validate});
})(window);
