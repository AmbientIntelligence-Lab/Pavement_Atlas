/* Exact central ray and first derivatives for an ideal, level road.
 * X is forward, Y is across, Z is up. Ground units are metres, pixel
 * coordinates refer to continuous edges, and row fraction grows downward.
 * No manufacturer parameters or empirical defect outcomes are used. */
(function(root){
'use strict';
const rad=Math.PI/180;
const verticalHalf=(width,height,fov)=>Math.atan(height/width*Math.tan(fov*rad/2))/rad;
function geometry(input){
  const {height,pitch,fov,width,rows,speed,rate,shutter}=input;
  if(![height,pitch,fov,width,rows,speed,rate,shutter].every(Number.isFinite)||
    height<=0||width<1||rows<1||fov<=0||fov>=180||speed<0||rate<=0||shutter<=0||shutter>1000/rate)
    throw RangeError('Check dimensions, positive exposure and frame timing.');
  if(pitch<=verticalHalf(width,rows,fov)||pitch>90)
    throw RangeError('The entire image must lie below the horizon. Use a steeper pitch.');
  const f=width/(2*Math.tan(fov*rad/2)),sn=Math.sin(pitch*rad),cs=Math.cos(pitch*rad);
  const delta=speed/3.6/rate,travel=speed/3.6*shutter; // m/frame and mm per exposure
  function sample(t){
    if(!Number.isFinite(t)||t<0||t>1)throw RangeError('Image row fraction must be between zero and one.');
    const v=(t-.5)*rows/f,D=sn+v*cs,lambda=height/D;
    const along=1000*height/(f*D*D),across=lambda*1000/f;
    return {t,x:lambda*(cs-v*sn),span:width*lambda/f,along,across,smear:travel/along};
  }
  const near=sample(1),far=sample(0),mid=sample(.5),length=far.x-near.x;
  const area=length*(far.span+near.span)/2;
  // In a level, unrolled view the footprint is a trapezoid. Its width
  // grows linearly with X. The trailing part of frame B lies inside A.
  const widthAt=x=>near.span+(far.span-near.span)*(x-near.x)/length;
  const overlapAt=dx=>{
    if(!Number.isFinite(dx)||dx<0)throw RangeError('Frame displacement must be finite and nonnegative.');
    const run=Math.max(0,length-dx);
    const endSpan=widthAt(near.x+run);
    const shared=run*(near.span+endSpan)/2;
    return {run,endSpan,area:shared,share:shared/area,line:run/length};
  };
  return {near,mid,far,f,delta,travel,length,area,sample,widthAt,overlapAt,overlap:overlapAt(delta)};
}
root.PaveCamera=Object.freeze({geometry,verticalHalf});
})(window);
