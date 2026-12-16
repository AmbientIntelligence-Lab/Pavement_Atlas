/* Source locators are observations dated 16 December 2026. Never substitute them for scored evidence. */
(function(root){
  'use strict';
  if(!root.PAVE_CHECKS)return;
  const records=root.PAVE_CHECKS;
  const kinds=[
    {key:'doi',label:'DOI',color:'#165d88'},
    {key:'tree',label:'Repository revision',color:'#00746f'},
    {key:'version',label:'Platform version',color:'#6c5796'},
    {key:'page',label:'Page only',color:'#566e82'},
    {key:'unresolved',label:'Unresolved',color:'#ae4b20'}
  ];
  const byURL=new Map(),byID=new Map();
  for(const r of records){
    if(!byURL.has(r.primary_url))byURL.set(r.primary_url,[]);
    byURL.get(r.primary_url).push(r);
    byID.set(r.id,r);
  }
  const recordGroups=records.map(r=>[r]),urlGroups=[...byURL.values()];
  const folded=s=>String(s).normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g,'');
  const searchable=new Map(records.map(r=>[r.id,folded([r.record_name,r.primary_url,r.id,r.source_id,r.revision,r.endpoint_kind,
    r.reference_url,r.followup_note,r.followup_url,r.related_study_url,r.check_limit].join(' '))]));
  function compare({unit='records',shared=false,find='',kind=''}={}){
    const words=folded(find).trim().split(/\s+/).filter(Boolean);
    const groups=(unit==='urls'?urlGroups:recordGroups).filter(group=>
      (!shared||byURL.get(group[0].primary_url).length>1)&&
      group.some(r=>words.every(w=>searchable.get(r.id).includes(w))));
    const totals=kinds.map(k=>({...k,n:groups.filter(g=>g[0].reference_type===k.key).length}));
    const selected=groups.filter(g=>!kind||g[0].reference_type===kind);
    return {groups,totals,selected,n:groups.length,parsed:groups.length-totals[4].n};
  }
  function provider(r){
    const names={'DataCite-Z':'Zenodo','DataCite-M':'Mendeley Data',HuggingFace:'Hugging Face'};
    return names[r.endpoint_kind]||(r.endpoint_kind==='Page'?r.primary_url.split('/')[2].replace(/^www\./,''):r.endpoint_kind);
  }
  function mainLink(r){
    if(r.reference_type==='tree')return provider(r)+' · '+r.revision.slice(0,10);
    if(r.reference_type==='version')return provider(r)+' · version '+r.revision;
    if(r.reference_type==='doi')return r.source_id.replace(/^doi:/,'')+(r.revision?' · '+r.revision:'');
    if(r.reference_type==='unresolved')return 'Original link';
    return provider(r)+' · page';
  }
  function followLabel(r){
    return ({version:'Version metadata',related:'Related competition',programme:'Program documentation',request:'Request form (PDF)',unresolved:'Unresolved address'})[r.followup_kind]||'Follow-up';
  }
  function toCSV(groups,unit){
    if(unit==='records')return groups.flat();
    return groups.map(g=>{
      const r=g[0];
      return {primary_url:r.primary_url,n_records:g.length,ids:g.map(v=>v.id).join(' | '),
        records:JSON.stringify(g.map(v=>v.record_name)),reference_type:r.reference_type,metadata_probe:r.metadata_probe,
        checked_utc:r.checked_utc,source_id:r.source_id,revision:r.revision,reference_url:r.reference_url,
        endpoint_kind:r.endpoint_kind,endpoint_url:r.endpoint_url,http_status:r.http_status,response_sha256:r.response_sha256,
        check_limit:r.check_limit,followups:JSON.stringify(g.filter(v=>v.followup_kind).map(v=>({id:v.id,kind:v.followup_kind,
          url:v.followup_url,note:v.followup_note,study:v.related_study_url})))};
    });
  }
  root.AtlasReferences=Object.freeze({kinds,compare,mainLink,followLabel,provider,toCSV,record:key=>byID.get(key),
    peers:key=>byURL.get(byID.get(key)?.primary_url)?.filter(v=>v.id!==key)||[]});
})(window);
