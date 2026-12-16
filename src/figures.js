/* Original inline SVG charts. Every chart is paired with a plain HTML table.
 * All style needed by the exported SVG is contained in the graphic. */
(function(root){
  'use strict';
  const {get,text,fmt,percent}=root.PaveUI;
  const ns='http://www.w3.org/2000/svg';
  const C={ink:'#19374f',muted:'#536879',rule:'#ccd7e1',grid:'#e5ecf1',light:'#f4f7fa',
    blue:'#286596',teal:'#00786f',rust:'#b54726',iris:'#74519d',gold:'#99680e',pale:'#d3e4ee',green:'#d9efea',
    white:'#ffffff',pink:'#f8e6dd'};
  const palette=[C.blue,C.teal,'#a94a27','#725695','#896216','#9ec3d8'];
  function width(){return Math.max(240,Math.floor(get('plotMount').getBoundingClientRect().width));}
  function attrs(fields){return Object.entries(fields).filter(([,v])=>v!=null)
    .map(([k,v])=>k+'="'+text(v)+'"').join(' ');}
  const line=(x1,y1,x2,y2,stroke=C.grid,w=1,dash=null)=>'<line '+attrs({x1,y1,x2,y2,stroke,'stroke-width':w,'stroke-dasharray':dash})+'/>';
  const rect=(x,y,w,h,fill,r=0,key)=>'<rect '+attrs({x,y,width:Math.max(0,w),height:h,fill,rx:r,'data-shape':key})+'/>';
  const dot=(cx,cy,r,fill,key,stroke,w=0)=>'<circle '+attrs({cx,cy,r,fill,stroke,'stroke-width':w,'data-shape':key})+'/>';
  const path=(d,stroke=C.ink,w=1.5,fill='none')=>'<path '+attrs({d,fill,stroke,'stroke-width':w,'stroke-linejoin':'round','stroke-linecap':'round'})+'/>';
  const label=(x,y,value,anchor='start',size=12,fill=C.muted,weight=450)=>'<text '+attrs({x,y,'text-anchor':anchor,'font-size':size,fill,'font-weight':weight})+'>'+text(value)+'</text>';
  function chart(w,h,content,title,desc,custom=''){
    return '<svg xmlns="'+ns+'" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+text(title+'. '+desc)+'" '+
      'font-family="Public Sans, Segoe UI, Arial, sans-serif" style="font-variant-numeric:tabular-nums" '+custom+'><title>'+text(title)+'</title><desc>'+text(desc)+'</desc>'+
      rect(0,0,w,h,C.white)+content+'</svg>';
  }
  function hit(x,y,w,h,index,summary,selected=false){
    return '<g class="mark-hit'+(selected?' picked':'')+'" data-hit="'+index+'"><title>'+text(summary)+'</title>'+
      '<rect '+attrs({x,y,width:w,height:h,fill:'transparent',rx:4})+'/></g>';
  }
  function scale(a,b,left,right){return v=>left+(right-left)*(v-a)/(b-a);}
  function ticks(x,a,y,bottom,format,place='bottom'){
    return a.map((v)=>line(x(v),y,x(v),bottom,C.grid)+
      label(x(v),place==='bottom'?bottom+19:y-10,format(v),'middle',11.5)).join('');
  }
  function wrap(value,max){
    const lines=[];let line='';
    for(const token of value.split(/\s+/)){
      if(line && line.length+token.length+1>max){lines.push(line);line=token;}
      else line+=(line?' ':'')+token;
    }
    if(line)lines.push(line);
    return lines;
  }
  function legend(series) {
    return series.map(([name,color,style='dot'])=>'<span><i class="'+style+'" style="--mark:'+color+'"></i>'+text(name)+'</span>').join('');
  }

  // Linked dot plot, interval and bar marks. Renders long row names above
  // their own marks on a narrow screen instead of reducing the text size.
  function horizontal(rows,o) {
    const w=width(), tight=w<490, top=44;
    const left=tight?12:Math.min(o.left||155,w*.415);
    const right=w-(o.end||60);
    const x=scale(o.domain[0],o.domain[1],left,right);
    const rh=tight?(o.smallRow||51):(o.row||39);
    const h=top+rows.length*rh+8;
    let s=label(2,15,o.axis||'','start',12.5,C.ink,610);
    const xt=tight&&o.ticks.length>5?o.ticks.filter((_,i)=>i%2===0||i===o.ticks.length-1):o.ticks;
    s+=ticks(x,xt,top,h-8,o.tick,'top');
    if(o.domain[0]<0 && o.domain[1]>0)s+=line(x(0),top,x(0),h-8,'#7f91a1',1.35);
    const hits=[];
    rows.forEach((r,i)=>{
      const y0=top+i*rh, y=y0+(tight?rh-15:rh/2);
      const active=o.active===i;
      if(active)s+='<g opacity=".78">'+rect(0,y0+1,w,rh-2,'#eaf3fa',5)+'</g>';
      const name=tight?r.short||r.label:r.label;
      if(!tight && name.length*6.6>left-7){
        const lines=wrap(name,Math.floor((left-9)/6.36));
        s+=lines.map((v,k)=>label(3,y+4+14*(k-(lines.length-1)/2),v,'start',12,C.ink,active?650:460)).join('');
      }else s+=label(3,tight?y0+16:y+4,name,'start',tight&&name.length>28?11.5:12.5,C.ink,active?660:480);
      const zero=o.domain[0]<0?0:o.domain[0];
      const col=r.color||C.teal;
      if(r.v!=null) {
        if(o.bar) {
          const t=x(zero), end=x(r.v);
          s+=rect(Math.min(t,end),y-6,Math.abs(end-t),12,col,2,'bar'+i);
        }else if(r.interval) {
          const [a,b]=r.interval;
          s+=line(x(a),y,x(b),y,col,2.4)+line(x(a),y-5,x(a),y+5,col,1.6)+line(x(b),y-5,x(b),y+5,col,1.6);
        }else if(r.ref!=null){
          s+=line(x(r.ref),y,x(r.v),y,'#95acbd',2);
          s+=dot(x(r.ref),y,5,C.white,'ref'+i,r.refColor||C.blue,2);
        }else{s+=line(x(zero),y,x(r.v),y,C.rule,1.8);}
        if(!o.bar)s+=dot(x(r.v),y,r.ref!=null&&Math.abs(x(r.ref)-x(r.v))<8?3.2:5,col,'v'+i,C.white,.8);
      }
      s+=label(w-2,y+4,r.read??(r.v==null?'—':o.number(r.v)),'end',12,col,620);
      if(i<rows.length-1)s+=line(0,y0+rh,w,y0+rh,'#e8edf2',.8);
      hits.push(hit(0,y0,w,rh,i,r.hint||r.label+' · '+(r.v==null?'Unavailable':o.number(r.v)),active));
    });
    return chart(w,h,s+hits.join(''),o.title,o.desc);
  }

  function matrix(d,target,sources,tuning) {
    const w=width(), narrow=w<440;
    const left=narrow?78:Math.min(147,w*.23);
    const col=(w-left)/3, row=narrow?70:83, top=64;
    const h=top+row*4+8;
    const selected=d.tasks.indexOf(target);
    const x=j=>left+col*(j+.5), y=i=>top+row*(i+.5);
    const labels=narrow?['Class','Boxes','Masks']:['Classification','Detection','Segmentation'];
    let s=label(left+(w-left)/2,15,'Supplied test paths','middle',13,C.ink,610);
    s+=label(2,40,tuning?'Train + val':'Training','start',narrow?11.5:12.5,C.ink,600);
    const hits=[];
    labels.forEach((name,j)=>{
      const n=root.PaveMath.exposure(d,d.tasks[j],7,tuning).total;
      s+=label(x(j),38,name,'middle',narrow?11.5:12.5,j===selected?C.blue:C.ink,j===selected?690:520)+
        label(x(j),54,'n = '+fmt(n),'middle',narrow?10.5:11.7);
      if(j===selected)s+=rect(x(j)-col/2+1,top,col-2,row*4,C.light,7);
    });
    labels.concat([narrow?'Selected':'Selected union']).forEach((name,i)=>{
      s+=label(2,y(i)+4,name,'start',narrow?11.3:12.5,i===3?C.teal:C.ink,i===3?680:500);
      if(i===3)s+=line(0,top+row*i,w,top+row*i,'#b6c8d4',1.2);
      for(let j=0;j<3;j++) {
        const key=i*3+j;
        const result=root.PaveMath.exposure(d,d.tasks[j],i===3?sources:1<<i,tuning);
        const cy=y(i)-10;
        const radius=Math.min(narrow?18:23,col*.3);
        const r=Math.sqrt(result.share)*radius;
        const color=i===3?C.teal:C.blue;
        s+=dot(x(j),cy,radius,C.white,null,C.rule,1)+dot(x(j),cy,r,color,'e'+key);
        if(i===3&&j===selected)s+=dot(x(j),cy,radius+3,'none',null,C.teal,1.65);
        const val=narrow?fmt(result.exposed):fmt(result.exposed)+' · '+percent(result.share);
        s+=label(x(j),y(i)+(narrow?21:26),val,'middle',narrow?11.5:12,i===3?C.teal:C.ink,i===3?675:510);
        hits.push(hit(x(j)-col/2+1,y(i)-row/2+1,col-2,row-2,key,
          name+' to '+labels[j]+' · '+fmt(result.exposed)+' / '+fmt(result.total)+' ('+percent(result.share)+')'));
      }
    });
    return chart(w,h,s+hits.join(''),'PaveBench encoded-image matches',
      'Circle area represents the share of test paths matched. The last row is the union of selected source tasks.');
  }

  function mix(rows,levels,active) {
    const w=width(), tight=w<545, h=5+rows.length*63+32;
    const x=scale(0,1,2,w-2);
    let s='';
    const hits=[];
    rows.forEach((r,i)=>{
      const y=5+i*63;
      s+=label(2,y+14,tight?r.short:r.label,'start',12.5,i===active?C.teal:C.ink,i===active?700:500);
      s+=label(w-2,y+14,'n = '+fmt(r.n),'end',12,C.muted);
      let share=0;
      levels.forEach((k,j)=>{
        const next=share+r.parts[k]/r.n;
        s+=rect(x(share),y+24,x(next)-x(share),23,palette[j],0,'mix'+i+'-'+j);
        if(x(next)-x(share)>55)s+=label((x(share)+x(next))/2,y+40,percent(next-share),'middle',11.2,j===5?C.ink:C.white,650);
        share=next;
      });
      if(i===active)s+=line(2,y+50,w-2,y+50,C.teal,1.7);
      hits.push(hit(0,y,w,55,i,r.hint));
    });
    for(const v of [0,.25,.5,.75,1])s+=label(x(v),h-5,percent(v,0),v===0?'start':v===1?'end':'middle',11.6);
    return chart(w,h,s+hits.join(''),'Classification mix by partition rule','Shares use the class counts in the selected set of test paths.');
  }

  function histogram(values,stats) {
    const w=width(), h=286, top=45, bottom=h-38;
    const start=.37, end=.45;
    const groups=Array(32).fill(0);
    for(const v of values)groups[Math.min(31,Math.max(0,Math.floor((v-start)/.0025)))]++;
    const max=Math.ceil(Math.max(...groups)/25)*25;
    const x=scale(start,end,37,w-22),y=scale(0,max,bottom,top);
    let s=label(1,15,'Draws per 0.25 percentage points','start',12,C.ink,600);
    for(let i=0;i<=max;i+=25)s+=line(36,y(i),w-22,y(i))+label(30,y(i)+4,i,'end',11.5);
    const edges=w<350?[.37,.41,.45]:[.37,.39,.41,.43,.45];
    for(const tick of edges)s+=label(x(tick),bottom+19,percent(tick,0),'middle',11.5);
    groups.forEach((n,i)=>{
      const a=start+i*.0025,b=a+.0025;
      const color=b<=stats.p025||a>=stats.p975?C.blue:C.teal;
      s+='<g><title>'+text(percent(a,2)+' to '+percent(b,2)+' · '+n+' draws')+'</title>'+
        rect(x(a)+.55,y(n),Math.max(1,x(b)-x(a)-1.1),bottom-y(n),color,1,'bin'+i)+'</g>';
    });
    s+=line(x(stats.fixed),top-3,x(stats.fixed),bottom,C.rust,2.2,'5 3')+
      label(x(stats.fixed)+2,top-10,'Fixed '+percent(stats.fixed),'end',12,C.rust,640);
    return chart(w,h,s,'Negative share in 1,000 grouped test draws','The vertical dashed mark identifies the fixed partition.');
  }


  // Matched coverage and error occupy different panels with their own axes.
  // Full support is a different rule, so no line connects it to an IoU point.
  function linked(rows,o){
    const w=width(), compact=w<450, h=382, left=compact?42:48,right=w-(compact?18:31);
    const step=(right-left)/(rows.length-.55);
    const xs=rows.map((r,i)=>left+step*(i+(r.separate ? .45 : 0)));
    const hits=[];
    const points=[],high=o.high||Math.max(5,Math.ceil(Math.max(...rows.map(r=>r.error||0))/5)*5);
    let s='';
    for(const [panel,top,bottom,max,yname,field,clr] of [
       [0,43,154,o.max||100,o.coverage,'share',C.blue],
       [1,224,335,high,o.error,'error',C.teal]]){
      const y=scale(0,max,bottom,top);
      s+=label(2,top-24,yname,'start',12,C.ink,610);
      for(const q of [0,.25,.5,.75,1]){
        const v=q*max;
        s+=line(left,y(v),right+3,y(v))+label(left-6,y(v)+4,fmt(v,Number.isInteger(v)?0:o.decimals&&panel?2:1),'end',11.2);
      }
      let last=null;
      const marks=[];
      rows.forEach((r,i)=>{
        const px=xs[i],v=r[field],py=v===null?null:y(v);
        if(i===o.active)s+=line(px,top,px,bottom,'#9ab1c2',1.5,'3 3');
        if(r.separate)s+=line(px-step*.71,top,px-step*.71,bottom,C.rule,1,'4 4');
        if(v!=null){
          if(last&&!r.separate)s+=line(last[0],last[1],px,py,clr,2);
          marks.push(dot(px,py,i===o.active?6.5:4.6,r.separate?C.rust:clr,'link'+panel+'-'+i,C.white,1.3));
          if(i===o.active||!i||r.separate) {
            const val=panel?fmt(v,o.decimals?3:2):fmt(v,o.max?0:1)+(o.max?'':'%');
            marks.push(label(px,v>max*.76?py+19:py-11,val,!i?'start':i===rows.length-1?'end':'middle',11.5,
              r.separate?C.rust:clr,650));
          }
          last=[px,py];
        }else {
          marks.push(label(px,bottom-16,'N/A',i===0?'start':'middle',10.7,C.muted));last=null;
        }
        if(panel) {
          s+=label(px,bottom+20,compact?r.short||r.label:r.label,'middle',compact?10.5:12,i===o.active?C.ink:C.muted,i===o.active?710:500);
          const x0=i?(xs[i-1]+px)*.5:0, x1=i<xs.length-1?(px+xs[i+1])*.5:w;
          hits.push(hit(x0,top-185,x1-x0,bottom-top+210,i,r.hint));
        }
      });
      points.push(marks.join(''));
    }
    s+=label((left+right)/2,h-3,o.xname,'middle',11.5);
    return chart(w,h,s+points.join('')+hits.join(''),o.title,o.desc);
  }

  function bounds(result,focus){
    const {rows,partners}=result,w=width(), h=312;
    const left=36,right=w-22,top=30,bottom=h-42;
    const x=scale(0,Math.max(1,rows.length-1),left,right),y=scale(0,100,bottom,top);
    let s=label(2,12,'Documentation bounds (%)','start',12,C.ink,610);
    for(const v of [0,25,50,75,100])s+=line(left,y(v),right,y(v))+label(left-7,y(v)+4,v,'end',11.5);
    const hits=[];
    const spacing=(right-left)/Math.max(1,rows.length-1);
    rows.forEach((d,i)=>{
      const px=rows.length===1?(left+right)/2:x(i);
      const col=partners.has(d.id)?C.rust:'#96b5c9';
      const bold=i===focus;
      const mark=bold?C.ink:col;
      const thick=Math.max(1,Math.min(3,spacing*.56));
      s+=line(px,y(d.upper),px,y(d.lower),mark,bold?2.5:thick)+
         dot(px,y(d.lower),bold?4:Math.min(3,thick*.94),bold?C.ink:C.blue,'lower-'+d.id)+
         dot(px,y(d.upper),bold?4:Math.min(3,thick*.94),bold?C.ink:C.teal,'upper-'+d.id);
      hits.push(hit(px-spacing/2,top-6,spacing,bottom-top+12,i,d.id+' · '+fmt(d.lower,1)+'–'+fmt(d.upper,1)+'%'));
    });
    if(rows.length){
      const ix=Array.from(new Set([0,Math.floor((rows.length-1)/2),rows.length-1]));
      for(const i of ix) s+=label(rows.length===1?(left+right)/2:x(i),bottom+18,i+1,'middle',11.5);
    }
    s+=label((left+right)/2,h-2,'Records in decreasing order of the lower bound','middle',w<360?10.5:11.5);
    return chart(w,h,s+hits.join(''),'Register documentation intervals',
      'Each line runs from confirmed evidence to the highest value still compatible with unresolved checks.');
  }

  function animateInto(mount,markup,identity){
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const before=new Map();
    if(mount.dataset.plot===identity&&!reduced){
      for(const shape of mount.querySelectorAll('[data-shape]'))before.set(shape.dataset.shape,shape);
    }
    if(mount.__raf)cancelAnimationFrame(mount.__raf);
    mount.innerHTML=markup;
    mount.dataset.plot=identity;
    const tracks=[];
    for(const shape of mount.querySelectorAll('[data-shape]')){
      const old=before.get(shape.dataset.shape);
      if(!old||old.nodeName!==shape.nodeName)continue;
      for(const k of ['width','height','x','y','r','cx','cy']){
        if(!shape.hasAttribute(k))continue;
        const start=+old.getAttribute(k), end=+shape.getAttribute(k);
        if(Number.isFinite(start+end)&&Math.abs(start-end)>.05)tracks.push([shape,k,start,end]);
      }
    }
    if(!tracks.length)return;
    const startTime=performance.now();
    function frame(now){
      const progress=Math.min(1,Math.max(0,(now-startTime)/430));
      const q=progress===1?1:1-2**(-10*progress);
      for (const [shape,key,a,b] of tracks)shape.setAttribute(key,progress===1?b:a+(b-a)*q);
      if(progress<1)mount.__raf=requestAnimationFrame(frame);
    }
    frame(startTime);
  }

  function exportSvg(markup,title,sub,sourceLine) {
    const doc=new DOMParser().parseFromString(markup,'image/svg+xml');
    if(doc.querySelector('parsererror'))throw new Error('Could not prepare this figure.');
    const svg=doc.documentElement;
    for(const node of svg.querySelectorAll('.mark-hit'))node.remove();
    for(const node of svg.querySelectorAll('[data-shape]'))node.removeAttribute('data-shape');
    const w=+svg.getAttribute('width'),h=+svg.getAttribute('height');
    const titleLines=wrap(title,Math.max(22,Math.floor(w/10.8)));
    const subLines=wrap(sub,Math.max(27,Math.floor(w/7.25)));
    const sourceLines=wrap(sourceLine,Math.max(30,Math.floor(w/6.9)));
    const top=32+titleLines.length*24+subLines.length*18;
    const height=h+top+sourceLines.length*17+40;
    let body=titleLines.map((v,i)=>label(0,20+i*24,v,'start',18,C.ink,690)).join('');
    body+=subLines.map((v,i)=>label(0,22+titleLines.length*24+i*18,v,'start',12.5,C.muted)).join('');
    body+='<g transform="translate(0 '+top+')">'+Array.from(svg.children).filter(n=>!['title','desc'].includes(n.nodeName)).map(n=>new XMLSerializer().serializeToString(n)).join('')+'</g>';
    body+=line(0,top+h+9,w,top+h+9,C.rule)+sourceLines.map((v,i)=>label(0,top+h+30+i*17,v,'start',11.5,C.muted)).join('');
    return '<?xml version="1.0" encoding="UTF-8"?>\n'+chart(w+48,height+36,'<g transform="translate(24 18)">'+body+'</g>',title,sub);
  }

  root.PaveFigures=Object.freeze({ns,C,palette,width,attrs,line,rect,dot,path,label,chart,hit,scale,ticks,wrap,legend,
    horizontal,matrix,mix,histogram,linked,bounds,animateInto,exportSvg});
})(window);
