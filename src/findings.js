/* PaveData 1.4 · interactive views of the frozen, unit-tested analyses. */
(function(){
'use strict';
const {text,fmt,percent,external,source,select,checkbox,table,download,csv,copy,svgIcon,get}=window.PaveUI;
const D=window.PAVE_FINDINGS, S=window.PAVE_STUDY, F=window.PaveFigures, M=window.PaveMath;
const {C}=F;
const taskNames=['Classification','Detection','Segmentation'];
const caseLink=(id,label='Review the release check')=>`<a class="research-jump" href="evaluation.html?case=${id}#cases">${text(label)}${svgIcon('arrow',15)}</a>`;
const record=(id,label=id)=>`<a href="dataset.html?id=${id}">${text(label)}</a>`;
const meth=(id,label='How this was calculated')=>`<a href="methods.html#${id}">${label}</a>`;
const rowList=rows=>'<dl class="plot-metrics">'+rows.map(([k,v])=>`<div><dt>${text(k)}</dt><dd>${text(v)}</dd></div>`).join('')+'</dl>';
const aside=(title,description,rows=[],tail='')=>`<h4>${text(title)}</h4><p>${description}</p>${rows.length?rowList(rows):''}${tail}`;
const note=(summary,more)=>`<details class="plot-note"><summary>${text(summary)}</summary><div>${more}</div></details>`;
const titleCase=s=>s[0].toUpperCase()+s.slice(1).replaceAll('_',' ');
const sourceRef=(ref,caption)=>`<p class="plot-caption">${caption}</p><p class="plot-sources">${ref}</p>`;
const valOr=(v,options,def)=>options.some(a=>String(a[0])===v)?v:def;
const taskChoices=D.tasks.map((v,i)=>[v,taskNames[i]]);
const rules=[['exact','Exact ends'],['iou95','IoU ≥ 0.95'],['iou90','IoU ≥ 0.90'],['iou75','IoU ≥ 0.75'],['iou50','IoU ≥ 0.50'],['full','Full support']];
const levels=['negative','alligator_crack','longitudinal_crack','patch','pothole','transverse_crack'];
const policies=['Supplied test','Remove own training','Remove all training','Also remove validation','Regroup all paths'];
const routeLabels=[['all','All three routes'],['IH0010-KG','I-10'],['IH0035-KG','I-35'],['IH0037-KG','I-37']];
const labelOf=(a,v)=>a.find(r=>String(r[0])===String(v))?.[1]||'';
const presets={
  overlap:{target:'segmentation',train:'7',tuning:'0'},
  balance:{view:'rule',policy:'2'},
  sections:{view:'links',route:'all',year:'all',unit:'ipm',rule:'full',shift:'2'},
  language:{view:'types',kind:'single_turn',type:'P',key:'image_prompt_answer'},
  drives:{view:'uncertainty',metric:'f1',pair:'0'},
  copies:{split:'train',view:'retained',sort:'name',stratum:'water_gravel'},
  bounds:{scope:'all',weight:'domains',record:'DS-096',profile:'common'}
};
const params=new URLSearchParams(location.search);
const titles=[['overlap','Image overlap'],['balance','Class mix'],['sections','Road sections'],['language','Visual questions'],['drives','Drive groups'],['copies','Release copies'],['bounds','Evidence bounds']];
let active=valOr(params.get('figure'),titles,'overlap');
const states=structuredClone(presets);
for(const k of Object.keys(states[active])){
  const v=params.get(k); if(v&&v.length<60)states[active][k]=v;
}
let savedIds=null, savedWeights=null;
if(active==='bounds'&&params.has('ids')&&/^(?:[0-9]{3}(?:,[0-9]{3})*)?$/.test(params.get('ids')))savedIds=new Set(params.get('ids').split(',').map(x=>'DS-'+x));
if(active==='bounds'&&params.has('weights')&&/^\d{1,3}(,\d{1,3}){5}$/.test(params.get('weights')))savedWeights=params.get('weights').split(',').map(Number);
let current=null;
const mode=(o,key,options,defaultValue=String(options[0][0]))=>o[key]=valOr(o[key],options,defaultValue);
const option=(name,label,options,o=states[active])=>select(name,label,options,mode(o,name,options,presets[active][name]||String(options[0][0])));
const matchClass=(mask)=>taskNames.filter((_,j)=>mask&(1<<j)).join(' + ');
const viewURL=()=>{
  const u=new URL(location.href);u.search='';u.hash='findings';
  u.searchParams.set('figure',active);
  for(const [key,v] of Object.entries(states[active]))if(v!==presets[active][key])u.searchParams.set(key,v);
  if(active==='bounds'){
    const items=scopeRecords();
    if(items.length!==window.ATLAS_DATA.length)u.searchParams.set('ids',items.map(d=>d.id.slice(3)).join(','));
    if(states.bounds.weight==='custom')u.searchParams.set('weights',activeWeights().join(','));
  }
  return u.href;
};
function go(next,replace=false){
  const target=new URL(viewURL());
  const here=new URL(location.href);
  if(here.searchParams.has('q'))target.searchParams.set('q',here.searchParams.get('q'));
  if(!next)target.hash=here.hash;
  if(target.href!==location.href && location.protocol!=='file:'){
    if(replace)history.replaceState(null,'',target);
    else history.pushState(null,'',target);
  }
}

function cover(){
  const points=M.cells(D,'segmentation');
  const svg=get('coverDots');
  svg.innerHTML=points.map((p,i)=>F.dot(i%54*10+5,Math.floor(i/54)*10+5,3.65,'#d9e2e9')).join('');
  const dots=[...svg.children], buttons=[...document.querySelectorAll('[data-cover]')];
  const names={1:'classification',4:'segmentation',7:'all three visual tasks'};
  function set(mask){
    const result=M.exposure(D,'segmentation',mask);
    let rank=0;
    dots.forEach((dot,i)=>{
      const color=points[i][0]&mask?'#00786f':'#cedae4';
      if(dot.getAttribute('fill')===color)return;
      dot.style.transitionDelay=matchMedia('(prefers-reduced-motion: reduce)').matches?'0ms':Math.min(165,rank++*.17)+'ms';
      dot.setAttribute('fill',color);
    });
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.cover===mask)));
    const msg=`${fmt(result.exposed)} of ${fmt(result.total)} segmentation test paths (${percent(result.share)}) match training images for ${names[mask]} by SHA-256.`;
    svg.setAttribute('aria-label',msg);
    const href=`?figure=overlap&target=segmentation&train=${mask}#findings`;
    get('coverTitle').href=href;
    get('coverResult').innerHTML=`<b>${fmt(result.exposed)} of ${fmt(result.total)} dots</b> mark segmentation test paths that match ${mask===7?'a training image in at least one visual task':'a '+names[mask]+' training image'} by SHA-256. <a href="${href}">See the analysis</a>`;
    for(const a of [get('coverTitle'),get('coverResult').querySelector('a')])a.onclick=e=>{
      if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
      e.preventDefault();Object.assign(states.overlap,{target:'segmentation',train:String(mask),tuning:'0'});
      openTab('overlap',true);get('findings').scrollIntoView({block:'start'});
    };
  }
  buttons.forEach(b=>b.onclick=()=>set(+b.dataset.cover));set(1);
}

function overlap(o){
  const masks=[7,1,2,4,3,5,6].map(n=>[String(n),n===7?'All three visual tasks':matchClass(n)]);
  const controls=option('target','Test task',taskChoices)+option('train','Training tasks',masks)+
    checkbox('tuning','Include validation images',o.tuning==='1');
  const tuning=o.tuning==='1', mask=+o.train;
  const selected=M.exposure(D,o.target,mask,tuning);
  const rows=[];
  for(const n of [1,2,4,mask]){
    for(const [key,label] of taskChoices){
      const a=M.exposure(D,key,n,tuning);
      rows.push({source:rows.length>=9?'Selected union':matchClass(n),training_tasks:matchClass(n),
        include_validation:tuning,target:label,test_paths:a.total,train_matches:a.train,
        validation_only:a.tuningOnly,train_and_validation:a.both,combined_matches:a.exposed,
        unmatched:a.remaining,share_pct:+(a.share*100).toFixed(4)});
    }
  }
  const hints=rows.map(r=>`${r.source} to ${r.target} · ${fmt(r.combined_matches)} of ${fmt(r.test_paths)} paths (${fmt(r.share_pct,1)}%)`);
  const q=D.retention.find(v=>v.task===o.target&&v.role==='train');
  return {
    title:'Which test images also appear in training?',
    intro:'Match PaveBench files by SHA-256 across three visual tasks. Each column keeps its own test set. Select a circle to inspect a comparison.',
    controls, graphic:F.matrix(D,o.target,mask,tuning),
    legend:[['Single source',C.blue],['Selected union',C.teal],['Area equals matched share',C.rule,'ring']],
    side:aside(`${fmt(selected.exposed)} of ${fmt(selected.total)} paths match`,
      `For <b>${o.target}</b>, ${percent(selected.share)} of test paths match at least one image among the selected ${tuning?'training or validation files':'training files'}.`,
      [['Training matches',fmt(selected.train)],['Validation only'+(tuning?'':' (excluded)'),fmt(selected.tuningOnly)],['Neither role',fmt(selected.total-selected.train-selected.tuningOnly)]],
      `<p>With all three test sets protected first, ${fmt(q.protect_test_only)} of ${fmt(q.original)} ${o.target} training paths remain before removing validation conflicts.</p>`+caseLink('C04')),
    foot:sourceRef(source('PBdata','PaveBench · 7afe6072')+' · '+record('DS-096')+' · '+meth('overlap'),
      'The denominator counts paths, including repeats. Matching files can belong to several training tasks. The union counts each test path once. A match documents possible exposure. Actual model use and physical road independence require further evidence.'),
    rows,hints, choose:i=>{o.target=D.tasks[i%3];if(i<9)o.train=String(1<<Math.floor(i/3));},
    exportText:`Test task ${o.target}. Source tasks ${matchClass(mask)}. ${tuning?'Training and validation':'Training only'}. Blue shows one source, green the selected union. Area encodes the matched share.`,
    credit:'PaveBench · MML-Group, revision 7afe6072 · DS-096', context:'overlap'
  };
}

function balance(o){
  const views=[['rule','Fixed prediction'],['mix','Class proportions'],['draws','1,000 grouped splits']];
  let controls=option('view','Show',views);
  const showDraws=o.view==='draws';
  if(!showDraws)controls+=option('policy','Inspect a partition',policies.map((v,i)=>[String(i),v]));
  const s=D.partition.negative_share;
  const foot=sourceRef(source('PBdata','PaveBench · 7afe6072')+' · '+record('DS-096')+' · '+meth('balance'),
    'The original classification test contains 2,018 paths and 2,017 encoded images. Exclusion leaves a subset of those paths. Regrouping assigns every digest one role across tasks and creates a new test set. Shared roads can remain.');
  const credit='PaveBench · 7afe6072 · six-class classification';
  if(showDraws){
    return {controls,foot,credit,context:'grouped',title:'Is one grouped split representative?',
      intro:'Assign each of 19,960 image digests to a common role for all tasks. Each draw gives a digest a 10% chance of entering the test set.',
      graphic:F.histogram(D.draws,s),legend:[['Central bins',C.teal],['Outer bins',C.blue],['Fixed split',C.rust,'dash']],
      side:aside('One partition sits near the upper tail',
        `The fixed split has ${percent(s.fixed,2)} negative paths. ${fmt(s.below)} of 1,000 independent draws produced a smaller share.`,
        [['Median',percent(s.median,2)],['2.5th percentile',percent(s.p025,2)],['97.5th percentile',percent(s.p975,2)]],
        '<p>This interval describes split variation conditional on the file groups. It does not estimate generalization error.</p>'),
      rows:D.draws.map((v,i)=>({replicate:i+1,negative_share:v,fixed_negative_share:s.fixed,seed:14911})),
      exportText:'Grouped random assignments. Negative share in 1,000 test sets. Each bin spans 0.25 percentage points. Dashed line shows the fixed digest partition.'};
  }
  const i=+o.policy, p=D.policies[i];
  const rows=D.policies.map((v,j)=>{
    const parts=Object.fromEntries(D.mix.filter(r=>r.policy===v.policy).map(r=>[r.category,r.paths]));
    return {label:policies[j],short:policies[j],n:v.n,v:v.accuracy,ref:v.balanced_accuracy,parts,
      hint:`${policies[j]} · ${fmt(v.negative)} negative paths among ${fmt(v.n)} · ${percent(v.accuracy)} accuracy`};
  });
  const mix=o.view==='mix';
  return {controls,foot,credit,context:'balance-'+o.view,title:'Accuracy can rise with no change in predictions',
    intro:'Predict “negative” for every test image. Removing matched paths changes the class mix, so the same rule receives a different accuracy.',
    graphic:mix?F.mix(rows,levels,i):F.horizontal(rows,{active:i,left:165,row:52,domain:[0,1],ticks:[0,.25,.5,.75,1],axis:'Score',tick:v=>percent(v,0),number:percent,
      title:'Fixed negative rule',desc:'Accuracy changes with the negative share. Balanced accuracy remains one sixth.'}),
    legend:mix?levels.map((k,j)=>[titleCase(k),F.palette[j],'bar']):[['Accuracy',C.teal],['Balanced accuracy',C.blue,'ring']],
    side:aside(policies[i],`<b>${fmt(p.negative)} of ${fmt(p.n)}</b> test paths are negative. This rule misses every positive instance, including ${fmt(p.pothole)} pothole paths.`,
      [['Accuracy',percent(p.accuracy)],['Balanced accuracy',percent(p.balanced_accuracy)],['Macro F1',fmt(p.macro_f1,3)],['Distribution shift (TV)',fmt(p.tv,3)]],
      '<p>All six classes remain. Total variation (TV) compares class proportions with the supplied test set.</p>'),
    rows:D.policies.map((v,j)=>({partition:policies[j],paths:v.n,...rows[j].parts,accuracy:v.accuracy,balanced_accuracy:v.balanced_accuracy,macro_f1:v.macro_f1,tv:v.tv})),
    hints:rows.map(r=>r.hint),choose:j=>{o.policy=String(j);},
    exportText:mix?'Class shares from left to right. Negative, alligator, longitudinal, patch, pothole, transverse. Test-path counts shown at right.':'Predict negative for every test path. Filled teal shows accuracy and the blue ring marks balanced accuracy.'};
}


function sections(o){
  const views=[['links','Matching rules'],['offset','Chainage shift']];
  let controls=option('view','Show',views);
  const offset=o.view==='offset';
  if(!offset)controls+=option('route','Route',routeLabels)+option('year','Target survey',[['all','2022–24'],['2022','2022'],['2023','2023'],['2024','2024']]);
  controls+=option('unit','IRI units',[['ipm','in/mi'],['si','m/km']]);
  const si=o.unit==='si', unit=si?'m/km':'in/mi',factor=si ? .0254/1.609344 : 1;
  const show=v=>v==null?'Unavailable':fmt(v*factor,si?3:2)+' '+unit;
  const cohort=[o.year,o.route].filter(v=>v!=='all').join(' ')||'pooled';
  const fixed=D.agency.filter(r=>r.cohort===cohort&&r.subset==='all');
  const extra=D.agency.find(r=>r.cohort===cohort&&r.subset==='additional over exact');
  const shifts=D.stress.scenarios;
  const vals=shifts.map((r,i)=>[String(i),(r.shift_mi>0?'+':'')+fmt(r.shift_mi,2)+' mi']);
  controls+=offset?option('shift','Shift prior intervals',vals):option('rule','Inspect rule',rules);
  const picked=offset?+o.shift:rules.findIndex(r=>r[0]===o.rule);
  const rows=offset?shifts.map((r,i)=>({label:vals[i][1].split(' ')[0],share:r.matched,error:r.mae_ipm*factor,
      hint:`${vals[i][1]} · ${fmt(r.matched)} covered · MAE ${show(r.mae_ipm)} on ${fmt(r.common_n)} common targets`})):
    fixed.map((r,i)=>({label:['Exact','0.95','0.90','0.75','0.50','Full'][i],share:r.coverage,error:r.mae_ipm==null?null:r.mae_ipm*factor,
      separate:i===5,hint:`${rules[i][1]} · ${fmt(r.matched)} of ${fmt(r.eligible)} · MAE ${show(r.mae_ipm)}`}));
  const high=Math.max(...rows.map(r=>r.error??0));
  const step=si ? .1 : 5;
  const yMax=Math.max(step,Math.ceil(high/step)*step);
  const r=offset?shifts[picked]:fixed[picked];
  const labURL='sections.html?route='+encodeURIComponent(o.route==='all'?'IH0010-KG':o.route)+'&year='+(o.year==='all'?'2022':o.year)+'&rule='+encodeURIComponent(o.rule);
  const example=`<a class="research-jump" href="${text(labURL)}">Inspect the road intervals${svgIcon('arrow',15)}</a>`;
  const side=offset?aside('Sensitivity to location',
    `Shift every prior interval by <b>${vals[picked][1]}</b>. The error comparison uses the ${fmt(r.common_n)} targets that remain covered at all five offsets.`,
    [['Covered targets',fmt(r.matched)],['Common-target MAE',show(r.mae_ipm)],['Mean prediction change',show(r.prediction_shift_ipm)]],
    '<p>The shifts test sensitivity to alignment. They are hypothetical offsets, with unchanged roughness values.</p>'):
    aside(`${fmt(r.matched)} of ${fmt(r.eligible)} target intervals`,
     r.matched ? `<b>${fmt(r.coverage,1)}%</b> have a match under this rule. Carry forward the prior roughness and compare with the next reported value.`:
     'No prior interval satisfies this rule in the selected window. The error is undefined.',
     [['Mean absolute error',show(r.mae_ipm)],['Signed bias',show(r.bias_ipm)],['Length-weighted MAE',show(r.length_mae_ipm)],
       ['Prior route median MAE',show(r.reference_median_mae_ipm)]],
     `<p>${extra.matched?`Full coverage adds ${fmt(extra.matched)} targets to the exact set. Their MAE is ${show(extra.mae_ipm)}.`:'No extra targets under full coverage.'}</p>`+example);
  return {controls,side,title:offset?'What if reference points shift?':'What counts as the same section a year later?',
    intro:offset?'Move the prior milepoints along the route and repeat the full-support calculation across all three Texas windows.':
      'For I-10, I-35 and I-37 near San Antonio, compare single predecessors with a length-weighted estimate from all prior intervals covering the target.',
    graphic:F.linked(rows,{active:picked,max:offset?3500:null,high:yMax,decimals:si,
      coverage:offset?'Matched targets out of 3,377':'Target coverage (%)',error:'Mean absolute error ('+unit+')',
      xname:offset?'Offset in miles':'Single-interval overlap (IoU) and full support',title:'HPMS reporting intervals',desc:rows[picked].hint}),
    legend:offset?[['Coverage count',C.blue],['Same-target error',C.teal]]:[['Single predecessor · coverage',C.blue],['Single predecessor · MAE',C.teal],['Full support',C.rust]],
    foot:sourceRef(source('HPMSmap','FHWA HPMS windows')+' · '+source('HPMS2024','Roadway events')+' · '+meth('sections','All years and methods'),
      'IRI is the International Roughness Index. IoU divides the intersection by the union of two intervals. The full rule accepts complete prior coverage and weights IRI by intersection length. Targets use later boundaries in retrospect. These are reporting intervals without verified lane identities or complete treatment histories.'),
    rows:offset?shifts.map(v=>({...v,mae_m_km:+(v.mae_ipm*.0254/1.609344).toFixed(7)})):
      fixed.map(v=>({...v,mae_m_km:v.mae_ipm==null?null:+(v.mae_ipm*.0254/1.609344).toFixed(7),
        full_additional_n:v.rule==='full'?extra.matched:null,full_additional_mae_ipm:v.rule==='full'?extra.mae_ipm:null})),
    hints:rows.map(r=>r.hint),choose:i=>{if(offset)o.shift=String(i);else o.rule=rules[i][0];},
    exportText:offset?'Shift prior milepoints with values fixed. Bottom panel is restricted to 3,298 target intervals common to all five scenarios.':
      `${labelOf(routeLabels,o.route)} · ${o.year==='all'?'2022–24':o.year}. Red marks full length-weighted coverage. Other points vary the permitted single-predecessor overlap. Samples change across rules.`,
    credit:'Federal Highway Administration · HPMS 2021–24, Texas windows',context:'sections-'+o.view};
}

function language(o){
  const views=[['types','Question types'],['folds','Held-out folds'],['reuse','Expected reuse']];
  let controls=option('view','Show',views);
  const reuse=o.view==='reuse', folds=o.view==='folds';
  const foot=sourceRef(source('PBdata','PaveBench · PaveVQA')+' · '+record('DS-096')+' · '+meth('language'),
    'Across the three arrays, 14,972 alternating interactions contain 33,868 question–answer pairs and 976 distinct images. We excluded 275 multi-turn rows with irregular roles. Question types are provisional. No model was trained or run on the images.');
  const credit='PaveVQA · PaveBench 7afe6072 · MML-Group';
  if(reuse){
    const sets=[['single_turn','Single turn'],['multi_turn','Multi-turn'],['correction','Correction'],['pooled','All arrays']];
    controls+=option('kind','Interactions',sets);
    const labels={image:'Image',prompt:'Prompt',answer:'Answer',image_prompt:'Image + prompt',image_answer:'Image + answer',
      image_prompt_answer:'Image + prompt + answer',prompt_answer:'Prompt + answer',template:'Template'};
    const choices=Object.entries(labels);
    controls+=option('key','Inspect identity',choices);
    const sub=D.reuse.filter(v=>v.kind===o.kind), focus=sub.findIndex(v=>v.key===o.key), r=sub[focus];
    const rate=v=>v>.99999&&v<1?'>99.999%':percent(v);
    const rows=sub.map(v=>({label:labels[v.key],v:v.expected_row,ref:v.expected_grouped,
      hint:`${labels[v.key]} · row ${rate(v.expected_row)}, image group ${rate(v.expected_grouped)}`}));
    return {controls,foot,credit,title:'How much of a held-out interaction can recur?',
      intro:'Keep each conversation intact. Compare random row assignment with grouping every interaction attached to an image. Training probability is 0.80.',
      graphic:F.horizontal(rows,{domain:[0,1],left:169,active:focus,ticks:[0,.25,.5,.75,1],axis:'Expected match in training',tick:v=>percent(v,0),number:v=>percent(v),
        title:'Expected training exposure',desc:rows[focus].hint}),
      legend:[['Random row',C.teal],['Whole image group',C.blue,'ring']],
      side:aside(labels[o.key],`Among ${fmt(r.rows)} interactions there are <b>${fmt(r.unique)}</b> distinct keys. For multi-turn rows the full sequence is the key.`,
        [['Random row',rate(r.expected_row)],['By image',rate(r.expected_grouped)],['Fixed image test',fmt(r.fixed_test_matched)+' / '+fmt(r.test)]],
        '<p>The probability concerns a repeated key, conditional on a test row. Sharing wording does not imply sharing an image.</p>'+caseLink('C11')),
      rows:sub,hints:rows.map(v=>v.hint),choose:i=>{o.key=sub[i].key;},context:'reuse',
      exportText:labelOf(sets,o.kind)+'. Filled teal shows random rows. The blue ring groups all rows by image. Probability of training assignment is 0.80.'};
  }
  const sub=D.language.filter(r=>r.kind===(folds?'fold':'cat'));
  const totals=D.language.find(r=>r.kind==='all');
  const label=r=>folds?'Fold '+(Number(r.level)+1):titleCase(r.description);
  const choices=sub.map(v=>[String(v.level),label(v)]);
  if(!choices.some(p=>p[0]===o.type))o.type=folds?'0':'P';
  controls+=select('type',folds?'Inspect fold':'Inspect type',choices,o.type);
  const rows=sub.map(r=>({label:label(r),v:r.rate,ref:r.global_match/r.rows,
    hint:`${label(r)} · ${fmt(r.match)} / ${fmt(r.rows)} per template, ${fmt(r.global_match)} overall-mode matches`}));
  const selected=choices.findIndex(r=>r[0]===o.type);
  const r=sub[selected];
  return {controls,foot,credit,title:'How much can a text-only rule answer?',
    intro:'On single-turn rows, predict the most common training answer for each prompt template. Compare with the most common answer overall in the same training folds.',
    graphic:F.horizontal(rows,{domain:[0,.5],left:185,row:37,smallRow:45,active:selected,ticks:[0,.1,.2,.3,.4,.5],axis:'Exact matches',tick:v=>percent(v,0),number:v=>percent(v),
      title:'Image-grouped out-of-fold exact match',desc:'Comparison of template-specific and global training modes.'}),
    legend:[['Per-template mode',C.teal],['Overall mode',C.blue,'ring']],
    side:aside(label(r),`The template rule matches <b>${fmt(r.match)} of ${fmt(r.rows)}</b> answers across ${fmt(r.images)} images.`,
      [['Per-template mode',percent(r.rate)],['Overall mode',percent(r.global_match/r.rows)],['Image-weighted template rate',percent(r.image_mean)]],
      `<p>Across all rows, ${fmt(totals.match)} of ${fmt(totals.rows)} exact answers (${percent(totals.rate)}) are recoverable by template, versus ${fmt(totals.global_match)} (${percent(totals.global_match/totals.rows)}) by overall mode.</p><p>Ten image-blocked folds hold out each image once. A text match provides no evidence of visual grounding.</p>`+caseLink('C11')),
    rows:[totals,...sub].map(r=>({group:r.kind==='all'?'All':label(r),...r,global_rate:+(r.global_match/r.rows).toFixed(9)})),
    hints:rows.map(r=>r.hint),choose:i=>{o.type=String(sub[i].level);},context:'language-'+o.view,
    exportText:'Single-turn rows only. Filled teal is the most frequent training answer per template. The blue ring is the overall training mode. Ten folds grouped by image.'};
}


function drives(o){
  let controls=option('view','Show',[['uncertainty','Sampling units'],['paired','Paired seed series']]);
  const pair=o.view==='paired',g=D.controls,m=g.model;
  const codes={irdd:'IRDD',coco:'COCO',resnet50:'ResNet-50'};
  const foot=sourceRef(source('RoadSense','Taher, Kadhem & Naser · v5')+' · '+external('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')+' · '+meth('drives'),
    'We aggregated released predictions by linked drive component and resampled the counts. The provider reports 648 of 3,744 test crops within 20 m of a training or validation image from another drive. The coordinates are withheld. A model helped create annotations. The ranges are descriptive and conditional on the supplied labels, groups and predictions.');
  const credit='Adapted from Taher, Kadhem & Naser v5 · doi:10.5281/zenodo.24526637 · CC BY 4.0';
  if(pair){
    const rows=g.paired.map(r=>{
      const p=r.paired_component_boot_f1, label=codes[r.first]+' − '+codes[r.second];
      return {label,v:r.difference,interval:[p[0],p[2]],color:C.teal,hint:`${label} · ${fmt(r.difference,4)} (${fmt(p[0],4)} to ${fmt(p[2],4)})`};
    });
    controls+=option('pair','Inspect difference',rows.map((r,i)=>[String(i),r.label]));
    const ix=+o.pair, r=g.paired[ix];
    return {controls,foot,credit,title:'Compare fixed outputs on the same drives',
      intro:'Three published training runs per series share the same resampled component counts. Each contrast subtracts the second series from the first.',
      graphic:F.horizontal(rows,{active:ix,left:154,row:69,domain:[-.032,.012],ticks:[-.03,-.02,-.01,0,.01],axis:'Difference in mean macro F1',tick:v=>fmt(v,2),number:v=>fmt(v,4),end:65,
        title:'Paired component resampling',desc:'The three paired differences are conditional on the published predictions.'}),
      legend:[['Difference in means',C.teal],['2.5th to 97.5th percentile',C.teal,'line']],
      side:aside(rows[ix].label,'The same twelve test groups are sampled for each seed and series.',
        [[codes[r.first]+' mean',fmt(g.predictions[r.first].mean,4)],[codes[r.second]+' mean',fmt(g.predictions[r.second].mean,4)],
          ['Paired range',rows[ix].interval.map(v=>fmt(v,4)).join(' to ')]],
        '<p>These conditional differences cannot isolate the effect of initialization. The individual runs are distinct from the final prediction file.</p>'),
      rows:g.paired.map((r,i)=>({contrast:rows[i].label,first_mean:g.predictions[r.first].mean,second_mean:g.predictions[r.second].mean,
        difference:r.difference,p025:r.paired_component_boot_f1[0],median:r.paired_component_boot_f1[1],p975:r.paired_component_boot_f1[2]})),
      hints:rows.map(r=>r.hint),choose:i=>{o.pair=String(i);},context:'paired',
      exportText:'Paired differences in the three-seed means. Each line covers the central 95% of 5,000 linked-drive bootstrap replicates.'};
  }
  controls+=option('metric','Metric',[['f1','Macro F1'],['accuracy','Accuracy']]);
  const f1=o.metric==='f1',metric=f1?'macro_f1':'accuracy',point=m.pooled[metric],name=f1?'Macro F1':'Accuracy';
  const rows=['crop','component'].map((kind,i)=>{
    const q=m[kind+'_boot_'+o.metric],label=i?'Linked components':'Individual crops';
    return {label,v:point,interval:[q[0],q[2]],median:q[1],color:i?C.teal:C.blue,hint:`${label} · ${fmt(q[0],4)} to ${fmt(q[2],4)}`};
  });
  const ratio=(rows[1].interval[1]-rows[1].interval[0])/(rows[0].interval[1]-rows[0].interval[0]);
  return {controls,foot,credit,title:'Uncertainty depends on what gets resampled',
    intro:'Keep the 3,744 test predictions fixed. Resample individual crops or entire linked drive groups with replacement 5,000 times.',
    graphic:F.horizontal(rows,{left:148,row:83,smallRow:74,domain:[.90,1],ticks:[.90,.92,.94,.96,.98,1],axis:name,tick:v=>fmt(v,2),number:v=>fmt(v,4),end:56,
      title:name+' by resampling unit',desc:'Two percentile intervals around the same pooled point estimate.'}),
    legend:[['Crop resampling',C.blue],['Linked groups',C.teal],['Central 95% of draws',C.muted,'line']],
    side:aside(`${fmt(ratio,1)} times as wide`,`The linked-group range is wider at the same pooled ${name} of <b>${fmt(point,4)}</b>. There are 14 test drives in 12 linked components.`,
      rows.map(r=>[r.label,r.interval.map(v=>fmt(v,4)).join(' to ')]).concat([['Equal group mass',fmt(m.equal_component[metric],4)]]),
      '<p>Equal mass reweights the confusion matrix so a large drive contributes no more than a small one.</p>'),
    extra:note('Show the pooled confusion matrix',table(m.confusion.map((r,i)=>({observed:g.classes[i],...Object.fromEntries(r.map((n,j)=>['predicted_'+g.classes[j],n]))})),
      'Recorded class by prediction for the released final output')),
    rows:rows.map((r,i)=>({unit:r.label,units:i?12:3744,metric,pooled:r.v,p025:r.interval[0],median:r.median,p975:r.interval[1],resamples:g.replicates,seed:g.seed})),
    hints:rows.map(r=>r.hint),context:'drives',
    exportText:`${name} for the published final predictions. Dots show pooled estimates. Lines span the 2.5th and 97.5th percentiles across 5,000 draws.`};
}

function copies(o){
  const splits=[['train','Train'],['vali_20k','Validation'],['test_50k','Test']];
  let controls=option('split','Split',splits)+option('view','Measure',[['retained','Share retained'],['delta','Class mix change']])+
    option('sort','Order',[['name','Class name'],['size','Largest first']]);
  const delta=o.view==='delta';
  const sub=D.strata.filter(v=>v.split===o.split).sort((a,b)=>o.sort==='name'?a.stratum.localeCompare(b.stratum):
    (delta?Math.abs(b.delta)-Math.abs(a.delta):b.retained-a.retained));
  const label=r=>titleCase(r.stratum);
  controls+=option('stratum','Inspect class',sub.map(v=>[v.stratum,label(v)]));
  const index=sub.findIndex(v=>v.stratum===o.stratum), r=sub[index], a=D.copies.find(v=>v.split===o.split);
  const format=v=>delta?(v>0?'+':'')+fmt(v*100,2):percent(v);
  const rows=sub.map(d=>({label:label(d),v:delta?d.delta:d.retained,color:delta&&d.delta<0?C.rust:C.teal,
    hint:`${label(d)} · ${fmt(d.hub)} of ${fmt(d.zip)} paths · ${percent(d.retained)}`}));
  return {controls,title:'Is the smaller RSCD copy representative?',
    intro:'The Hub inventory has 155,084 JPEG paths with matching lengths in the provider archive of 1,028,301. Compare representation across the 27 classes.',
    graphic:F.horizontal(rows,{domain:delta?[-.03,.03]:[0,.32],ticks:delta?[-.03,-.02,-.01,0,.01,.02,.03]:[0,.08,.16,.24,.32],
      axis:delta?'Change in share (percentage points)':'Share of provider paths retained',tick:v=>delta?fmt(v*100,0):percent(v,0),number:format,left:165,bar:true,active:index,row:29,smallRow:42,
      title:'Road surface class representation',desc:'Counts refer to matching relative paths and byte lengths, not full verification of bytes.'}),
    legend:delta?[['Higher share on Hub',C.teal,'bar'],['Lower share on Hub',C.rust,'bar']]:[['Hub count divided by archive count',C.teal,'bar']],
    side:aside(label(r),`The Hub retains <b>${percent(r.retained)}</b> of the paths in this class, compared with ${percent(a.retained)} of all ${labelOf(splits,o.split).toLowerCase()} paths.`,
      [['Provider archive',fmt(r.zip)],['Hub copy',fmt(r.hub)],['Change in class share',fmt(100*r.delta,2)+' pp'],['Split total variation',fmt(a.tv,3)]],
      `<p>Within this split, retention ranges from ${percent(a.minimum)} to ${percent(a.maximum)}. Specify the distribution before comparing results.</p>${record('DS-100','Open RSCD record')}`),
    foot:sourceRef(source('RSCDsite','RSCD provider')+' · '+source('RSCDhub','Hub · 957b9dbb')+' · '+meth('copies'),
      'Twelve sampled JPEG pairs also matched by SHA-256. Path and length agreement elsewhere does not establish byte equality. Check the provider’s noncommercial terms before reuse.'),
    rows:sub,hints:rows.map(r=>r.hint),choose:i=>{o.stratum=sub[i].stratum;},context:'copies-'+o.sort+'-'+o.view,
    exportText:labelOf(splits,o.split)+(delta?'. Hub class share minus archive class share, in percentage points. Negative differences are orange.':'. Share of provider JPEG paths present in the smaller copy with the same length.'),
    credit:'RSCD · provider file 36625041 and Hub revision 957b9dbb · DS-100'};
}


function scopeRecords(){
  return savedIds!==null?window.ATLAS_DATA.filter(r=>savedIds.has(r.id)):gfBase(window.ATLAS_DATA);
}
function activeWeights(){return savedWeights||W.slice();}
function bounds(o){
  const sets=[['all','All records in profile'],['condition','Condition candidates'],['named','Named distress'],['both','Condition and named'],
    ['primary','Primary discovery'],['condition_primary','Primary and condition'],['named_primary','Primary and named'],
    ['detailed','Detailed checks'],['other','No detailed check'],['named_detailed','Named, detailed'],['named_other','Named, no detailed check'],
    ['condition_detailed','Condition, detailed'],['condition_other','Condition, no detailed check'],['legacy','Initial register'],['extension','Later additions']];
  const weights=[['domains','Equal domains'],['items','Equal checks'],['omit_A','Omit access'],['without_L4','Omit review check L4'],['custom','Screening sliders']];
  let controls=option('profile','Profile',[['common','Labeled · 16 checks'],['unlabeled','Unlabeled · 13 checks']]);
  if(o.profile==='common')controls+=option('scope','Population',sets);
  else o.scope='all';
  controls+=option('weight','Weights',o.profile==='common'?weights:weights.filter(q=>q[0]!=='without_L4'));
  const items=scopeRecords();
  const w=o.weight==='custom'?activeWeights():null;
  const result=M.compareBounds(items,S.register,o.scope,o.weight,w,o.profile);
  const count=result.rows.length;
  const footer=sourceRef('<a href="#filters">Catalog filters</a> · <a href="#readiness">Screening weights</a> · '+meth('bounds','Criteria and scope'),
    'Each line spans confirmed evidence to the upper bound if every unresolved or conflicting check were met. Intervals describe documentation, without statistical coverage or a quality ranking. Only this figure follows global catalog filters.'+
    (w?' Domain weights A, L, D, C, R, M are '+w.join(', ')+'. The unlabeled profile excludes L.':''));
  const intro=`${savedIds!==null?'A shared selection fixes':'The catalog filters retain'} ${fmt(items.length)} register records. Compare only records with the same profile. Touching intervals count as overlapping.`;
  const title='Can the available evidence distinguish records?';
  const action=savedIds!==null||savedWeights?'<button type="button" class="a-action" id="releaseScope">Use current filters and weights</button>':'';
  if(!count)return {title,intro,controls,graphic:'',context:'bounds',side:aside('No comparison available',
    `Select a broader population, reset the <a href="#filters">catalog filters</a> or check that at least one scoring domain has weight.`,[],action),foot:footer,rows:[],
    message:'No records meet these conditions.'};
  const choices=result.rows.map(r=>[r.id,r.id]);
  mode(o,'record',choices);
  controls+=select('record','Inspect record',choices,o.record);
  const ix=result.rows.findIndex(r=>r.id===o.record), q=result.rows[ix];
  const separated=result.rows.filter(s=>s.lower-q.upper>1e-9||q.lower-s.upper>1e-9);
  const comparison=separated.length?`<p>Disjoint from ${separated.slice(0,5).map(s=>record(s.id)).join(', ')}${separated.length>5?' and '+(separated.length-5)+' more':''}.</p>`:'<p>No strictly separate interval for this record in the current set.</p>';
  const side=aside(count>1?`${fmt(result.separated)} of ${fmt(result.pairs)} pairs separate`:'One record remains',
    `<b>${count} ${o.profile==='common'?'labeled':'unlabeled'} records</b>. The selected interval for ${record(q.id)} is ${fmt(q.lower,1)}–${fmt(q.upper,1)}%.`,
    [['Mean lower bound',fmt(result.lower,2)+'%'],['Mean upper bound',fmt(result.upper,2)+'%'],['Mean resolution',fmt(result.resolved,2)+'%']],
    `<p>${text(q.name)}</p>${comparison}${action}`);
  return {title,intro,controls,side,foot:footer,graphic:F.bounds(result,ix),context:'bounds',
    legend:[['Confirmed',C.blue],['Upper bound',C.teal],['Member of a separate pair',C.rust,'line']],
    rows:result.rows.map(r=>({record:r.id,name:r.name,scope:o.scope,profile:o.profile,policy:o.weight,weights:w?w.join('/'):o.weight,
      lower_pct:+r.lower.toFixed(6),upper_pct:+r.upper.toFixed(6),resolution_pct:+r.resolved.toFixed(6),in_separate_pair:result.partners.has(r.id)})),
    hints:result.rows.map(r=>`${r.id} · ${fmt(r.lower,2)}–${fmt(r.upper,2)}% · ${r.name}`),choose:i=>{o.record=result.rows[i].id;},
    exportText:`${labelOf(sets,o.scope)} · ${labelOf(weights,o.weight)} · ${count} records. ${result.separated} of ${fmt(result.pairs)} pairs strictly separate. Blue and green show the lower and upper bounds. Orange marks membership in a disjoint pair.`,
    credit:'PaveData register · workbook v4.0 · '+(o.profile==='common'?'Labeled':'Unlabeled')};
}

const analyses={overlap,balance,sections,language,drives,copies,bounds};
function draw(reset=false,announce=true) {
  const old=document.activeElement?.id;
  const mount=get('plotMount');
  const view=analyses[active](states[active]);
  current=view;
  const replace=(key,value)=>{const el=get(key);if(el.__value!==value){el.innerHTML=value;el.__value=value;}};
  get('plotTitle').textContent=view.title; get('plotIntro').textContent=view.intro;
  replace('plotControls',view.controls);
  if(old?.startsWith('control-'))get(old)?.focus({preventScroll:true});
  replace('plotAside',view.side);
  replace('plotFoot',view.foot);
  replace('plotLegend',F.legend(view.legend||[]));
  replace('plotExtra',view.extra||'');
  get('saveCsv').disabled=!view.rows.length;
  get('saveSvg').disabled=!view.graphic;
  get('plotFeedback').textContent='';
  if(view.graphic){
    F.animateInto(mount,view.graphic,view.context);
  }else{
    mount.innerHTML='<p class="empty-note">'+text(view.message)+'</p>';
  }
  const tab=get('plotTable').parentElement;
  if(reset)tab.open=false;
  function makeTable(){if(tab.open)replace('plotTable',table(view.rows,view.title));}
  tab.ontoggle=makeTable;
  makeTable();
  if(announce)get('plotLive').textContent=view.title+'. '+get('plotAside').innerText.split('\n').slice(0,3).join(' ');
  if(get('releaseScope'))get('releaseScope').onclick=()=>{savedIds=null;savedWeights=null;draw();go(false,true);};
}
function openTab(key,push=false,focus=true){
  if(!Object.hasOwn(analyses,key))key='overlap';
  active=key;
  const tabId='view-'+active;
  for(const t of get('figureMenu').children){
    const on=t.id===tabId;t.tabIndex=on?0:-1;t.setAttribute('aria-selected',String(on));
    if(on&&focus)t.focus({preventScroll:true});
  }
  get('figurePage').setAttribute('aria-labelledby',tabId);
  draw(true,focus);
  if(push)go(true);
}
function init(){
  cover();
  const bar=get('figureMenu');
  bar.innerHTML=titles.map(([k,title])=>`<button type="button" id="view-${k}" role="tab" data-view="${k}" aria-controls="figurePage">${title}</button>`).join('');
  bar.addEventListener('click',e=>{const b=e.target.closest('[data-view]');if(b)openTab(b.dataset.view,true);});
  bar.addEventListener('keydown',e=>{
    const n=titles.length,i=titles.findIndex(([k])=>k===active);
    const j={ArrowLeft:(i-1+n)%n,ArrowRight:(i+1)%n,Home:0,End:n-1}[e.key];
    if(j==null)return;
    e.preventDefault();openTab(titles[j][0],true);get('view-'+active).scrollIntoView({block:'nearest',inline:'nearest'});
  });
  get('plotControls').addEventListener('change',e=>{
    const el=e.target,k=el.dataset.option;
    if(!k||!Object.hasOwn(states[active],k))return;
    states[active][k]=el.type==='checkbox'?(el.checked?'1':'0'):el.value;
    if(k==='weight')savedWeights=null;
    if(k==='profile' && states[active].profile==='unlabeled'&&states[active].weight==='without_L4')states[active].weight='domains';
    if(k==='record')get('plotAside').scrollTop=0;
    draw();go(false,true);
  });
  const mount=get('plotMount');
  mount.addEventListener('click',e=>{
    const mark=e.target.closest('[data-hit]');if(!mark||!current.choose)return;
    current.choose(+mark.dataset.hit);draw();go(false,true);
  });
  const tip=document.createElement('div');tip.className='plot-tip';tip.hidden=true;tip.setAttribute('aria-hidden','true');
  document.body.appendChild(tip);
  mount.addEventListener('pointermove',e=>{
    const mark=e.target.closest('[data-hit]');
    if(e.pointerType==='touch'||!mark||!current.hints){tip.hidden=true;return;}
    const msg=current.hints[+mark.dataset.hit];
    if(!msg)return;
    tip.textContent=msg;tip.hidden=false;
    tip.style.left=Math.max(10,Math.min(e.clientX+12,innerWidth-tip.offsetWidth-12))+'px';
    tip.style.top=Math.max(10,Math.min(e.clientY+16,innerHeight-tip.offsetHeight-12))+'px';
  });
  for(const key of ['pointerleave','pointerdown','pointercancel'])mount.addEventListener(key,()=>{tip.hidden=true;});
  window.addEventListener('scroll',()=>{tip.hidden=true;},{passive:true});
  window.addEventListener('keydown',e=>{if(e.key==='Escape')tip.hidden=true;});
  get('saveCsv').onclick=()=>download('pavedata-1.4-'+active+'.csv',csv(current.rows),'text/csv;charset=utf-8');
  get('saveSvg').onclick=()=>{
    try{
      const body=F.exportSvg(current.graphic,current.title,current.exportText,'PaveData Atlas 1.4 · 16 Dec 2026 · '+current.credit);
      download('pavedata-1.4-'+active+'.svg',body,'image/svg+xml;charset=utf-8');
    }catch(err){get('plotFeedback').textContent='Could not export this figure. Try the CSV or the offline kit.';console.error(err);}
  };
  get('copyFigure').onclick=()=>copy(viewURL(),get('plotFeedback'));
  window.PaveResearchRefresh=()=>{if(active==='bounds'){draw(false,false);go(false,true);}};
  window.addEventListener('popstate',()=>{
    const u=new URL(location.href);
    const f=valOr(u.searchParams.get('figure'),titles,'overlap');
    states[f]={...presets[f]};
    for(const key of Object.keys(states[f])){
      const v=u.searchParams.get(key);
      if(v&&v.length<60)states[f][key]=v;
    }
    if(f==='bounds'){
      const ids=u.searchParams.get('ids'),weights=u.searchParams.get('weights');
      savedIds=ids!==null&&/^(?:[0-9]{3}(?:,[0-9]{3})*)?$/.test(ids)?new Set(ids.split(',').map(d=>'DS-'+d)):null;
      savedWeights=weights&&/^\d{1,3}(,\d{1,3}){5}$/.test(weights)?weights.split(',').map(Number):null;
    }
    openTab(f,false,false);
  });
  openTab(active,false,false);
  let lastWidth=F.width(),raf;
  new ResizeObserver(()=>{
    const w=F.width();if(w===lastWidth)return;
    lastWidth=w;cancelAnimationFrame(raf);
    raf=requestAnimationFrame(()=>draw(false,false));
  }).observe(mount);
}
init();
})();
