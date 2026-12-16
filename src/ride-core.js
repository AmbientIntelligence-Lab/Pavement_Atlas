// A teaching model. Input shape and coefficients do not describe a measured road or vehicle.
const smooth=(v,a,b)=>{
 const u=Math.max(0,Math.min(1,(v-a)/(b-a)));
 return u*u*(3-2*u);
};
// Metres relative to route origin and lane center.
export function roadHeight(type,d,x,z){
 if(type==='smooth'||Math.abs(z)>1.75)return 0;
 if(type==='pothole'){const r=Math.sqrt(((x+31)/1.4)**2+((z)/1.15)**2);return r<1?-d*Math.pow(Math.cos(r*Math.PI/2),2):0;}
 if(type==='cracks'){let result=0;for(const at of [-40,-32,-24]){const t=Math.abs(x-at);if(t<.17)result-=d*(1-t/.17);}return result;}
 if(type==='longitudinal'){const envelope=smooth(x,-44,-42)*(1-smooth(x,-21,-18)),offset=Math.abs(z-(.78+Math.sin((x+43)/.48*.89)*.08));return offset<.16?-d*envelope*(1-offset/.16):0;}
 if(type==='alligator'){const envelope=smooth(x,-42,-40)*(1-smooth(x,-25,-23));return -d*.30*envelope*(.5+.5*Math.sin(x*6.8+z*3.7))*(.5+.5*Math.cos(x*2.7-z*4.3));}
 if(type==='raveling'){const envelope=smooth(x,-42,-40)*(1-smooth(x,-25,-23));return d*.30*envelope*(Math.sin(x*12+z*8)+Math.sin(x*7.2-z*5))*.5;}
 if(type==='manhole'){const r=Math.hypot(x+31,z-.78);return r<.77?d*(1-smooth(r,.6,.77)):0;}
 if(type==='rutting'){const envelope=smooth(x,-43,-39)*(1-smooth(x,-23,-19));const wheel=Math.min(Math.abs(z-(-.83)),Math.abs(z-(.83)));return wheel<.5?-d*envelope*Math.max(0,1-wheel/.5):0;}
 if(type==='patch')return d*smooth(x,-40.5,-39.5)*(1-smooth(x,-24.5,-23.5));return 0;}

// Two axles placed at ±30% of model length. Four ideal point contacts.
// A single body degree of freedom responds to the mean contact elevation.
export function wheelInputs(spec,surface,severity,x,offset=0){
 const axle=spec.length*.30,track=spec.width*.4;
 const sample=(x,z)=>roadHeight(surface,severity/1000,x,z);
 const front=(sample(x+axle,offset-track)+sample(x+axle,offset+track))/2;
 const rear=(sample(x-axle,offset-track)+sample(x-axle,offset+track))/2;
 return {axle,front,rear,target:(front+rear)/2};
}
export function integrateRide(state,vehicle,target,dt){
 const omega=vehicle==='aurora'?7.5:10.5;
 state.accel=omega**2*(target-state.body)-2*.72*omega*state.bodyVelocity;
 state.bodyVelocity+=state.accel*dt;
 state.body+=state.bodyVelocity*dt;
}
export function constantPass(spec,vehicle,surface,severity,kmh){
 if(!(kmh>=10&&kmh<=45&&severity>=0&&severity<=90))throw RangeError('Outside the teaching scenario.');
 const body={body:0,bodyVelocity:0,accel:0};
 const speed=kmh/3.6,hz=240,rows=[];
 // A 12 s traverse centered on x = −31 m with no steering or traffic.
 for(let i=0;i<=12*hz;i++){
  const t=i/hz,x=-31+speed*(t-6);
  const {front,rear,target}=wheelInputs(spec,surface,severity,x);
  if(i)integrateRide(body,vehicle,target,1/hz);
  if(i%2===0)rows.push({t,x,speed,distance:speed*t,vehicle,surface,severity,front,rear,target,
    body:body.body,accel:body.accel,lighting:'none',weather:'none'});
 }
 return rows;
}
