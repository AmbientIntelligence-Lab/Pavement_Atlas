import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const context=vm.createContext({window:{},URL});
for(const f of ['data/profile-schema.js','data/examples.js','src/profile-check.js']){
  vm.runInContext(await readFile(new URL('../'+f,import.meta.url),'utf8'),context,{filename:f});
}
const api=context.window.PaveProfile;
assert.throws(()=>api.parse('{"a":1,"\\u0061":2}'),/Duplicate/);
assert.throws(()=>api.parse('{"a":{"x":2,"x":4}}'),/Duplicate/);
assert.deepEqual(JSON.parse(JSON.stringify(api.parse('{"a":{"x":2},"b":{"x":4}}'))),{a:{x:2},b:{x:4}});
let n=0, errors=0;
for(const [name,doc] of Object.entries(context.window.PAVE_EXAMPLES)){
  const s=api.validate(api.parse(JSON.stringify(doc)));
  if(name==='masks')assert.equal(s[0].outcome,'blocked');
  n++;
}
assert.equal(n,10);
if(!process.argv.includes('--examples')){
  const buf=[];
  for await (const part of process.stdin)buf.push(part);
  const tests=JSON.parse(Buffer.concat(buf).toString());
  assert.equal(tests.length,123);
  for(const t of tests){
    let r=null,message='';
    try{r=api.validate(api.parse(t.graph));}catch(e){message=e.message;}
    if(JSON.stringify(r)!==JSON.stringify(t.result)){
      console.log(t.label,'expected',t.result,'actual',r,message);errors++;
    }
  }
  assert.equal(errors,0,'browser and reference validator disagree');
  console.log('PASS: all 123 structural, temporal, spatial, semantic and grouping outcomes agree with the reference checker.');
}
console.log('PASS: 10 metadata graphs, including the blocked mask example, plus duplicate-key controls.');
