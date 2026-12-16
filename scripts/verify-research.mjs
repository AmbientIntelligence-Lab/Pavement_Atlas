/* Data-integrity regressions for all browser calculations in PaveData 1.4. */
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
const path=k=>new URL('../'+k,import.meta.url);
const read=k=>readFile(path(k),'utf8');
const ctx=vm.createContext({window:{}});
for(const file of ['data/study.js','data/models.js','data/examples.js','data/findings.js','data/intervals.js','src/evidence-core.js','data/source-checks.js','src/source-checks.js']){
  vm.runInContext(await read(file),ctx,{filename:file});
}
const {PAVE_STUDY:S,PAVE_EXAMPLES:E,PAVE_FINDINGS:D,PAVE_INTERVALS:H,PaveMath:M}=ctx.window;
const cat=JSON.parse(await read('data/catalog.json'));
const approx=(a,b,tol=1e-6,field='')=>assert(Number.isFinite(a)&&Math.abs(a-b)<tol,field+' '+a+' vs '+b);
const simpleCSV=async file=>{
  const [header,...rows]=(await read('research/reference/'+file+'.csv')).trim().split(/\r?\n/);
  return rows.map(line=>Object.fromEntries(header.split(',').map((name,i)=>[name,line.split(',')[i]])));
};
assert.equal(S.version,'1.4');
assert.equal(S.register.length,233);
assert.equal(S.register.filter(r=>r.metadata_probe==='metadata').length,219);
const checkLog=ctx.window.PAVE_CHECKS,refs=ctx.window.AtlasReferences;
assert.equal(checkLog.length,233);
const quoteField=s=>/[",\r\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s;
const logCSV=[Object.keys(checkLog[0]).join(','),...checkLog.map(r=>Object.values(r).map(quoteField).join(','))].join('\n')+'\n';
assert.equal(logCSV,(await read('research/reference/source_checks.csv')).replaceAll('\r\n','\n'));
for(const d of cat){
 const r=refs.record(d.id);
 assert.equal(r.primary_url,d.url);assert.equal(r.record_name,d.n);
 assert.equal(r.metadata_probe,S.register.find(x=>x.id===d.id).metadata_probe);
 assert.equal(r.checked_utc.slice(0,10),S.frozen);
 for(const k of ['reference_url','primary_url','endpoint_url','followup_url','related_study_url']){
  if(r[k])assert.equal(new URL(r[k]).protocol,'https:');
 }
 assert.equal(Boolean(r.followup_note),r.metadata_probe==='unresolved');
 if(r.reference_type==='tree'){
   assert.match(r.revision,/^[a-f\d]{40}$/);assert.ok(r.reference_url.endsWith('/'+r.source_id+'/tree/'+r.revision));
 }
 assert.ok(refs.peers(d.id).every(rr=>rr.primary_url===d.url&&rr.id!==d.id));
}
for(const [unit,total,success,same,counts] of [
 ['records',233,219,17,[78,76,36,29,14]],['urls',224,211,8,[78,70,36,27,13]]]){
 const base=refs.compare({unit});
 assert.equal(base.n,total);assert.equal(base.parsed,success);
 assert.equal(refs.compare({unit,shared:true}).n,same);
 assert.equal(refs.toCSV(base.selected,unit).length,total);
 assert.deepEqual(Array.from(base.totals,r=>r.n),counts);
 for(const {key,n}of base.totals){
   const only=refs.compare({unit,kind:key});
   assert.equal(only.n,total);assert.equal(only.selected.length,n);
   assert(only.selected.every(g=>g.every(r=>r.reference_type===key)));
 }
}
assert.equal(refs.compare({unit:'urls',find:'DS-230'}).selected[0].length,2);
assert.equal(refs.compare({unit:'records',find:'DS-230'}).selected[0].length,1);
assert.equal(refs.compare({find:'7afe6072d79c'}).selected[0][0].id,'DS-096');
assert.deepEqual([...refs.peers('DS-009')].map(r=>r.id),['DS-013','DS-014']);
assert.equal(refs.compare({find:'no-such-identifier'}).n,0);
console.log('Verified all 233 dated source checks, 224 URLs, 14 follow-ups and five reference types.');
assert.equal(S.tasks.length,11);
const A=ctx.window.PAVE_MODELS;
assert.deepEqual(JSON.parse(JSON.stringify(A)),JSON.parse(await read('research/reference/models.json')));
assert.equal(A.checked,S.frozen);
assert.equal(Object.keys(A.models).length,19);
assert.equal(Object.values(A.models).filter(r=>r.revision).length,11);
for(const r of Object.values(A.models)){
  assert(r.name&&r.check&&r.use);
  assert.equal(new URL(r.url).protocol,'https:');
  if(r.revision){
    assert.match(r.revision,/^[\da-f]{40}$/);
    assert.equal(r.permalink,r.url+'/tree/'+r.revision);
  }else assert.equal(r.permalink,null);
}
assert.deepEqual(Object.keys(A.plans).sort(),Array.from(S.tasks,t=>t.task).sort());
assert.deepEqual(new Set(Object.values(A.plans).flatMap(p=>p.models)),new Set(Object.keys(A.models)));
for(const p of Object.values(A.plans)){
  assert(p.name&&p.question&&p.baseline&&p.stress&&p.limit&&p.models.length);
}
assert.equal(S.sources.length,37);
for(const key of ['url','key'])assert.equal(new Set(S.sources.map(r=>r[key])).size,S.sources.length);
for(const r of S.sources)assert(r.title&&new URL(r.url).protocol==='https:');
assert.equal(createHash('sha256').update(await readFile(path('assets/public-sans-latin.woff2'))).digest('hex'),
  '5ed4d31c988e73b258894244f209069ebe77dc7e564861954b21198b6de90d68');
assert.equal(S.cases.length,21);
assert.equal(new Set(S.cases.map(r=>r.id)).size,16);
assert.equal(S.criteria.length,40);
const yes={Y:0,N:0,U:0,X:0};
for(const r of S.cases){
  assert(S.tasks.some(t=>t.task===r.task));
  assert(cat.some(d=>d.id===r.id&&d.n===r.name));
  for(const v of Object.values(r.states))yes[v]++;
  assert.equal(M.gate(r),r.main);
  assert.equal(M.gate(r,true),r.bytes_only);
}
assert.deepEqual(yes,{Y:22,N:11,U:111,X:0});
assert.equal(S.cases.filter(r=>r.main==='blocked').length,8);
assert.equal(S.cases.filter(r=>r.bytes_only==='blocked').length,7);
assert.equal(S.examples.length,10);
for(const e of S.examples) {
  const f=JSON.parse(await read('research/'+e.file));
  assert.equal(e.synthetic,f.example);
  assert.equal(JSON.stringify(f),JSON.stringify(E[e.id]));
}
for(const r of cat){
  const b=M.bounds(r);
  for(const [target,k]of [['Lower /100','lower'],['Upper /100','upper']])approx(b[k],r.metadata[target]);
}
const sensitivity=await simpleCSV('scope_sensitivity');
assert.equal(sensitivity.length,60);
for(const row of sensitivity){
  const b=M.compareBounds(cat,S.register,row.scope,row.weight);
  assert.equal(b.total,+row.IDs);assert.equal(b.pairs,+row.pairs);
  assert.equal(b.separated,+row.strict_separation);
  approx(b.lower,+row.mean_lower);approx(b.upper,+row.mean_upper);approx(b.resolved,+row.resolved);
}
assert.equal(M.compareBounds(cat,S.register,'all','domains',null,'unlabeled').total,4);
assert.equal(M.compareBounds([],S.register).pairs,0);
const patterns=await simpleCSV('hash_overlap');
for(const p of patterns.filter(p=>p.b==='test')){
  const idx=D.tasks.indexOf(p.source);
  const a=M.cells(D,p.target);
  assert.equal(a.length,+p.test_files);
  assert.equal(a.filter(v=>v[p.a==='train'?0:1]&(1<<idx)).length,+p.test_exposed);
}
for(const task of D.tasks)for(const n of [1,2,3,4,5,6,7])for(const tune of [true,false]){
  const q=M.exposure(D,task,n,tune);
  assert.equal(q.exposed,M.cells(D,task).filter(([t,v])=>t&n||tune&&(v&n)).length);
  assert.equal(q.remaining+q.exposed,q.total);
}
assert.equal(M.exposure(D,'segmentation',7).exposed,962);
assert.equal(M.exposure(D,'segmentation',1).exposed,961);
assert.equal(M.exposure(D,'segmentation',4).exposed,31);
assert.equal(D.draws.length,1000);
assert.equal(D.draws.filter(v=>v<D.partition.negative_share.fixed).length,984);
for(const p of D.policies){
  const a=D.mix.filter(r=>r.policy===p.policy);
  assert.equal(a.length,6);assert.equal(M.sum(a.map(q=>q.paths)),p.n);
  approx(p.accuracy,p.negative/p.n);
  approx(p.balanced_accuracy,1/6);
}
const total=D.language.find(r=>r.kind==='all');
for(const key of ['cat','fold'])for(const field of ['match','global_match','rows','covered']){
  assert.equal(M.sum(D.language.filter(r=>r.kind===key).map(r=>r[field])),total[field]);
}
assert.equal(total.rows,10360);assert.equal(total.match,2866);
for(const split of D.copies.filter(a=>a.split!=='pooled')){
  const a=D.strata.filter(r=>r.split===split.split);
  assert.equal(a.length,27);
  for(const k of ['hub','zip','same_size'])assert.equal(M.sum(a.map(r=>r[k])),split[k]);
  approx(M.sum(a.map(r=>Math.abs(r.delta)))/2,split.tv);
}
const targets=Object.keys(H.iri).flatMap(route=>[2022,2023,2024].flatMap(y=>M.intervals(H,route,y)));
assert.equal(targets.length,3377);assert.equal(new Set(targets.map(d=>d.t.id)).size,3377);
for(const cell of D.agency){
  const group=targets.filter(r=>cell.cohort==='pooled'||cell.cohort===r.route||cell.cohort===String(r.year)||cell.cohort===r.year+' '+r.route);
  assert.equal(group.length,cell.eligible);
  const matched=group.filter(r=>r.links[cell.rule].value!==null&&(cell.subset==='all'||r.links.exact.value===null));
  assert.equal(matched.length,cell.matched);
  const diffs=matched.map(r=>r.links[cell.rule].error);
  assert.equal(new Set(matched.flatMap(r=>r.links[cell.rule].prev.map(p=>p.id))).size,cell.source_rows);
  if(!diffs.length){
    assert.equal(cell.mae_ipm,null);
    continue;
  }
  const len=M.sum(matched.map(r=>r.t.len));
  approx(len/H.scale,cell.matched_mi);
  approx(M.mean(diffs.map(Math.abs)),cell.mae_ipm);
  approx(M.mean(diffs),cell.bias_ipm);
  approx(M.sum(matched.map((r,i)=>r.t.len*Math.abs(diffs[i])))/len,cell.length_mae_ipm);
}
const chosen=targets.find(v=>v.t.id===1123);
assert.equal(chosen.links.exact.value,null);
approx(chosen.links.full.value,43.63);
const zip=await readFile(path('research/PaveData-1.4.zip'));
assert.equal(createHash('sha256').update(zip).digest('hex'),(await read('research/PaveData-1.4.zip.sha256')).trim().split(/\s/)[0]);
console.log('PASS: 11 task plans, 19 candidate methods, 37 sources, public font, 233 records, 60 scope policies, 21 release checks, 10 graphs, 42 task comparisons, 1,000 regroupings, language folds, RSCD and all 3,377 intervals across '+D.agency.length+' scenarios.');
