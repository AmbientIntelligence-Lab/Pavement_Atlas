/* Release 1.4. All calculations use named units and explicit denominators.
 * Functions in this file run unchanged in the browser and the regression suite. */
(function (root) {
  'use strict';
  const sum = xs => xs.reduce((a,b)=>a+b, 0);
  const mean = xs => xs.length ? sum(xs)/xs.length : null;
  const mask = i => 1 << i;

  function exposure(findings, target, trainMask, includeValidation = false) {
    const patterns = findings.patterns.filter(p => p.target === target);
    const train = p => Boolean(p.train & trainMask);
    const tune = p => Boolean(p.validation & trainMask);
    const n = pred => sum(patterns.filter(pred).map(p=>p.paths));
    const total = n(()=>true);
    const first = n(train);
    const tuningOnly = n(p=>!train(p) && tune(p));
    const exposed = first + (includeValidation ? tuningOnly : 0);
    return {target, total, train:first, tuningOnly, both:n(p=>train(p) && tune(p)), exposed,
      remaining:total-exposed, share: total ? exposed/total : null};
  }

  function cells(findings, target) {
    // Grouped for visual clarity. A position is always the same test path
    // across interactions. No original file names are carried in the viewer.
    const out=[];
    for (const p of findings.patterns) {
      if (p.target !== target) continue;
      for (let i=0;i<p.paths;i++) out.push([p.train,p.validation]);
    }
    return out.sort((a,b)=>b[0]-a[0] || b[1]-a[1]);
  }

  const scopes = {
    all:()=>true, condition:r=>r.condition, named:r=>r.named,
    both:r=>r.condition && r.named, primary:r=>r.primary, detailed:r=>r.detailed,
    condition_primary:r=>r.condition && r.primary, named_primary:r=>r.named && r.primary,
    other:r=>!r.detailed, named_detailed:r=>r.named && r.detailed, named_other:r=>r.named && !r.detailed,
    condition_detailed:r=>r.condition && r.detailed, condition_other:r=>r.condition && !r.detailed,
    legacy:r=>r.legacy, extension:r=>!r.legacy
  };

  function bounds(d, policy='domains', customWeights=null) {
    const labels=['A','L','D','C','R','M'];
    const states = d.r2.st.slice();
    // L4 is the third check in the fixed L1, L2, L4 order.
    if (policy==='without_L4') states[1]=states[1].slice(0,2);
    const weights=states.map((s,i)=>!s.length ? 0 :
      customWeights ? (+customWeights[i] || 0) :
      policy==='items' ? s.length : policy==='omit_A' && !i ? 0 : 1);
    const den=sum(weights);
    if (!den) return null;
    const fraction = state => sum(states.map((s,i)=>
      s.length ? weights[i]*[...s].filter(x=>x===state).length/s.length : 0))/den;
    const yes=fraction('Y'), no=fraction('N');
    return {id:d.id, name:d.n, lower:100*yes, upper:100*(1-no),
      resolved:100*(yes+no), positive:states.join('').split('Y').length-1,
      evidence:labels.map((l,i)=>l+' '+(states[i]||'NA')).join(' · ')};
  }

  function compareBounds(items, register, scope='all', policy='domains', weights=null, profile='common') {
    const members = new Map(register.map(d=>[d.id,d]));
    const rows=items.filter(d=>{
      const r=members.get(d.id);
      return r && (profile==='common' ? Boolean(r.common) : !r.common) && scopes[scope](r);
    }).map(d=>bounds(d,policy,weights)).filter(Boolean);
    rows.sort((a,b)=>b.lower-a.lower || a.id.localeCompare(b.id));
    let separated=0;
    const partners=new Set();
    for(let i=0;i<rows.length;i++) {
      for(let j=i+1;j<rows.length;j++) {
        if (rows[i].lower-rows[j].upper > 1e-9 || rows[j].lower-rows[i].upper > 1e-9) {
          separated++;
          partners.add(rows[i].id);
          partners.add(rows[j].id);
        }
      }
    }
    return {rows, total:rows.length, pairs:rows.length<2?0:rows.length*(rows.length-1)/2, separated, partners,
      lower:mean(rows.map(d=>d.lower)),upper:mean(rows.map(d=>d.upper)),resolved:mean(rows.map(d=>d.resolved))};
  }

  const rules=['exact','iou95','iou90','iou75','iou50','full'];
  function intervals(data, route, year) {
    // Integer coordinates in units of 0.0001 miles. The supplied slices
    // are non-overlapping within a route and reporting year.
    const rd=data.iri[route], past=rd[year-1], targets=rd[year].filter(r=>r[5]);
    const decode=([id,start,end,iri,month])=>({id,start,end,iri,month,len:end-start});
    let cursor=0;
    return targets.map(row=>{
      const t=decode(row), candidates=[];
      while(cursor<past.length && past[cursor][2]<=t.start) cursor++;
      for(let i=cursor;i<past.length && past[i][1]<t.end;i++) {
        const p=decode(past[i]);
        const len=Math.min(t.end,p.end)-Math.max(t.start,p.start);
        if (len<=0) continue;
        const union=t.len+p.len-len;
        candidates.push({...p, intersection:len,union,iou:len/union});
      }
      let best=null, tied=false;
      for(const p of candidates) {
        if(!best || p.intersection*best.union>best.intersection*p.union) {best=p;tied=false;}
        else if(p.intersection*best.union===best.intersection*p.union) tied=true;
      }
      const covered=sum(candidates.map(c=>c.intersection));
      const links={};
      for (const rule of rules) {
        const threshold=rule==='exact'?100:+rule.slice(3);
        const prev=rule==='full' ? (covered===t.len ? candidates : []) :
          (best && !tied && best.intersection*100>=threshold*best.union ? [best] : []);
        const value=prev.length?sum(prev.map(p=>p.intersection*p.iri))/sum(prev.map(p=>p.intersection)):null;
        links[rule]={prev, value, error:value===null?null:value-t.iri};
      }
      return {route,year:+year,t,candidates,covered,links};
    });
  }

  function gate(c,bytesOnly=false) {
    const fields=[c.identity,c.fit,c.rights,
      c.retrieval==='complete'?'pass':c.retrieval==='incomplete'?'fail':'pending',
      bytesOnly?c.split_bytes_only:c.independence];
    if(['forecast','distress','maintenance'].includes(c.task) || c.linkage!=='na') fields.push(c.linkage);
    return fields.includes('fail')?'blocked':fields.every(v=>v==='pass')?'conditions recorded':'pending';
  }

  root.PaveMath=Object.freeze({sum,mean,mask,exposure,cells,bounds,compareBounds,scopes,rules,intervals,gate});
})(typeof window==='undefined'?globalThis:window);
