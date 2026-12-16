// Verify the deterministic ZIP written by build-research.py, not arbitrary ZIP files.
// The builder uses single-volume local headers and deflate, without data descriptors.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {inflateRawSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {kitFiles,kitArchive} from './site-content.mjs';
const read=f=>readFile(new URL('../research/'+f,import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const z=await read(kitArchive);
const local=new Map();
let at=0;
while(z.readUInt32LE(at)===0x04034b50){
 assert.equal(z.readUInt16LE(at+6),0);
 assert.equal(z.readUInt16LE(at+8),8);
 const n=z.readUInt32LE(at+18),plain=z.readUInt32LE(at+22);
 const len=z.readUInt16LE(at+26),extra=z.readUInt16LE(at+28);
 const member=z.subarray(at+30,at+30+len).toString('utf8');
 assert(member.startsWith('PaveData-1.4/'));
 const key=member.split('/').slice(1).join('/');
 assert(!local.has(key));
 const start=at+30+len+extra;
 const body=inflateRawSync(z.subarray(start,start+n),{maxOutputLength:4000000});
 assert.equal(body.length,plain);
 local.set(key,body);at=start+n;
}
assert.equal(z.readUInt32LE(at),0x02014b50);
assert.equal(z.readUInt32LE(z.length-22),0x06054b50);
assert.equal(z.readUInt16LE(z.length-12),local.size);
assert.deepEqual([...local.keys()].sort(),[...kitFiles,'SHA256SUMS'].sort());
const hashes=new Map(local.get('SHA256SUMS').toString('utf8').trim().split('\n').map(v=>{
 const [digest,key]=v.split('  ');return [key,digest];
}));
assert.equal(hashes.size,kitFiles.length);
for(const key of kitFiles){
 assert(/^[a-zA-Z0-9._/-]+$/.test(key)&&!key.includes('..'));
 const raw=await read(key);
 const canonical=key.endsWith('.gz')?raw:Buffer.from(raw.toString('utf8').replace(/^\uFEFF/,'').replaceAll('\r\n','\n'));
 assert.equal(sha(canonical),hashes.get(key),key+' needs a kit rebuild');
 assert.equal(sha(local.get(key)),hashes.get(key),'Archive mismatch for '+key);
}
console.log('PASS: '+kitFiles.length+' explicit public kit members agree with the manifest, archive and source files.');
