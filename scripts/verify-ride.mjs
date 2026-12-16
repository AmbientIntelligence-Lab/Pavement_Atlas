import assert from 'node:assert/strict';
import {wheelInputs,integrateRide,constantPass,roadHeight} from '../src/ride-core.js';
const spec={length:5.5,width:2.28};
const near=(a,b,epsilon=1e-9)=>assert.ok(Math.abs(a-b)<epsilon,[a,b].join(' ≠ '));
near(roadHeight('pothole',.04,-31,0),-.04);
near(roadHeight('pothole',.04,-31,1.75),0);
near(roadHeight('manhole',.04,-31,.78),.04);
near(roadHeight('rutting',.04,-31,-.83),-.04);
near(roadHeight('patch',.04,-31,0),.04);
near(wheelInputs(spec,'patch',40,-31).target,.04);
const state={body:0,bodyVelocity:0,accel:0};
for(let i=0;i<2400;i++)integrateRide(state,'lab',.04,1/240);
near(state.body,.04);near(state.bodyVelocity,0);
const cases=['smooth','pothole','cracks','longitudinal','alligator','rutting','patch','raveling','manhole'];
let n=0;
for(const vehicle of ['lab','aurora']){
 const profile=vehicle==='lab'?spec:{length:8.1,width:2.6};
 for(const surface of cases)for(const speed of [10,28,45]){
  const a=constantPass(profile,vehicle,surface,40,speed);
  const b=constantPass(profile,vehicle,surface,80,speed);
  near(a.length,1441);near(a[720].t,6);near(a[720].x,-31);near(a.at(-1).distance,speed/3.6*12);
  near(a[0].body,0);near(a[0].target,0);
  a.forEach((v,i)=>{
   near(v.target,(v.front+v.rear)/2);
   near(v.t,i/120);near(v.body*2,b[i].body);
   assert(Number.isFinite(v.accel));
   if(surface==='smooth'){near(v.body,0);near(v.accel,0);}
  });
  n++;
 }
}
console.log('PASS: generated profiles, contact positions, equilibrium, linearity, 12 s sampling and '+n+' pairs of controlled traverses.');
