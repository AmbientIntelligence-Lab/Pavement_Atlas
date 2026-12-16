import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const ctx=vm.createContext({window:{}});
vm.runInContext(await readFile(new URL('../src/camera-core.js',import.meta.url),'utf8'),ctx);
const {geometry,verticalHalf}=ctx.window.PaveCamera;
const base={height:2,pitch:90,fov:90,width:1920,rows:1080,speed:36,rate:10,shutter:.5};
const close=(a,b,tol=1e-7)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<tol,[a,b].join(' differs from '));
const flat=geometry(base);
close(flat.f,960);close(flat.near.x,-1.125);close(flat.length,2.25);close(flat.area,9);
close(flat.overlap.area,5);close(flat.delta,1);close(flat.overlap.line,flat.overlap.share);
close(flat.mid.smear,2.4);
assert.throws(()=>geometry({...base,pitch:verticalHalf(base.width,base.rows,base.fov)}));
assert.throws(()=>geometry({...base,shutter:101}));
assert.throws(()=>geometry({...base,rate:0}));
assert.throws(()=>geometry({...base,height:NaN}));
let n=0;
for(const height of [.5,2,4])for(const pitch of [47,56,78,90])for(const fov of [30,80,105])for(const speed of [0,20,80,110])for(const rate of [1,10,60]){
  const g=geometry({...base,height,pitch,fov,speed,rate});
  assert(g.area>0&&g.length>0&&g.far.span+1e-7>=g.near.span);
  assert(g.overlap.share>=0&&g.overlap.share<=g.overlap.line+1e-8&&g.overlap.line<=1);
  // Independent integration at midpoints of the overlap.
  const dx=(g.length-g.delta)/1000;
  let area=0;
  if(dx>0)for(let k=0;k<1000;k++){
    const x=g.near.x+g.delta+dx*(k+.5);
    const width=x=>base.width*(height*Math.sin(pitch*Math.PI/180)+x*Math.cos(pitch*Math.PI/180))/g.f;
    area+=Math.min(width(x),width(x-g.delta))*dx;
  }
  close(g.overlap.area,area);
  for(const t of [.01,.25,.5,.99]){
    const q=g.sample(t);
    close(q.along,1000*(g.sample(t-1e-6).x-g.sample(t+1e-6).x)/(2e-6*base.rows),1e-5);
    close(q.across,q.span*1000/base.width);
    close(q.x,height/Math.tan(pitch*Math.PI/180+Math.atan((t-.5)*base.rows/g.f)));
  }
  n++;
}
console.log('PASS: camera geometry, projection derivatives, overlap quadrature and limits for '+n+' configurations.');
