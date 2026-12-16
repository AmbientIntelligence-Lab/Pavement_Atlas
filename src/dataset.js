/* Dedicated record view. Every detail is escaped; external links accept HTTPS/HTTP only. */
(async function(){
 const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const url=u=>{try{const x=new URL(u);return /^https?:$/.test(x.protocol)?x.href:'';}catch{return '';}};
 const record=ATLAS_DATA.find(x=>x.id===new URLSearchParams(location.search).get('id')),main=document.getElementById('record-content');
 if(!record){main.innerHTML='<h1>Dataset not found.</h1><p>This link does not match an Atlas record. <a href="index.html#register">Search the dataset register</a>.</p>';return;}
 const d=record,score=AtlasScore.score(d);let detailed=null;
 document.title=d.n+' · PaveData Atlas 1.4';document.getElementById('record-id').textContent=d.id;
 const rows=arr=>'<dl class="meta">'+arr.map(([k,v])=>'<dt>'+e(k)+'</dt><dd>'+e(v===null||v===undefined||v===''?'Not reported':v)+'</dd>').join('')+'</dl>';
 const link=(u,title)=>url(u)?'<a href="'+e(url(u))+'" target="_blank" rel="noopener noreferrer">'+e(title)+' ↗</a>':e(title);
 const allLinks=[...new Map(Object.entries(d.urls||{}).filter(([,u])=>url(u)).map(([k,u])=>[u,k])).entries()];
 const samples=ATLAS_SAMPLES[d.id]||[];
 const study=window.PAVE_STUDY;
 const snapshot=study.register.find(r=>r.id===d.id);
 const ref=window.AtlasReferences;
 const source=ref?.record(d.id);
 const otherRecords=ref?.peers(d.id)||[];
 const sourceBox=()=>{
   if(!source)return '';
   const s=source;
   const category=ref.kinds.find(k=>k.key===s.reference_type);
   const reference=s.reference_type==='unresolved'?'Initial check':category.label;
   const caution=s.reference_type==='tree'?'This commit fixes the repository tree. Check linked data files separately.':
     s.reference_type==='doi'?'Confirm the specific distribution and edition behind this identifier.':
     s.reference_type==='version'?'This version was reported at the check date. Reconcile it with the edition used for testing.':
     s.reference_type==='page'?'This link identified a page. Record the version and subset you use.':s.check_limit;
   const date=s.checked_utc.slice(0,19).replace('T',' ');
   const canonical=s.endpoint_kind==='HuggingFace'&&s.source_id&&!s.primary_url.toLowerCase().endsWith(s.source_id.toLowerCase());
   const related=otherRecords.map(r=>`<a href="dataset.html?id=${e(r.id)}#research">${e(r.id)}</a>`);
   const l=s.related_study_url||s.followup_url;
   return `<div class="checked-source">
      <p><strong>${e(reference)}</strong> ${link(s.reference_url,ref.mainLink(s))}</p>
      <p>${e(caution)}</p>
      ${canonical?`<p>The service returned the repository name <strong>${e(s.source_id)}</strong> for a differently named source URL. Check the history before merging records.</p>`:''}
      ${s.followup_kind?`<div class="checked-followup"><p><strong>Follow-up</strong> ${link(l,s.related_study_url?'Related study':ref.followLabel(s))}</p><p>${e(s.followup_note)}</p></div>`:''}
      ${related.length?`<p>This record shares its address with ${related.join(' and ')}. Compare the subsets before treating them as the same data.</p>`:''}
      <details><summary>Source check log</summary>
       <p>${e(date)} UTC · ${s.http_status?'HTTP '+e(s.http_status):'No response code'} · ${link(s.endpoint_url,'Requested endpoint')}</p>
       ${s.revision?`<p>Recorded revision <code>${e(s.revision)}</code></p>`:''}
       ${s.response_sha256?`<p>SHA-256 of the metadata response <code>${e(s.response_sha256)}</code></p><p>This digest covers the returned page or metadata only. The response may change on a later visit.</p>`:''}
       <p><a href="methods.html?find=${encodeURIComponent(d.id)}#source-checks">Find this entry in the source log</a></p>
      </details>
    </div>`;
 };
 const cases=study.cases.filter(r=>r.id===d.id);
 const taskLabel=key=>study.tasks.find(t=>t.task===key)?.purpose||key;
 const probe={GitHub:'GitHub',Kaggle:'Kaggle',Figshare:'Figshare',Dataverse:'Dataverse',Page:'primary webpage','DataCite-M':'DataCite record (Mendeley Data)','DataCite-Z':'DataCite record (Zenodo)',HuggingFace:'Hugging Face'};
 const features={
  'DS-096':[['index.html?figure=overlap#findings','Shared training inputs'],['index.html?figure=balance#findings','Class balance'],['index.html?figure=language#findings','Text baseline'],['profile.html?example=masks','Mask conflict']],
  'DS-100':[['index.html?figure=copies#findings','Compare provider and copy'],['methods.html#copies','Distribution checks']],
  'DS-190':[['profile.html?example=hrp','Trace 1.0 and 1.01'],['methods.html#copies','Distribution checks']],
  'DS-047':[['evaluation.html?task=forecast','Plan a forecast'],['methods.html#sections','Separate HPMS example']]
 };
 const anchors=[...(features[d.id]||[]),['methods.html#bounds','Scope definitions'],['evaluation.html','Task guide']];
 const linkList=anchors.map(([u,title])=>`<a href="${e(u)}">${e(title)}</a>`).join('');
 const report=`<section id="research" class="record-observations">
 <h2>Research checks</h2>
 <p class="probe ${e(snapshot.metadata_probe)}">${snapshot.metadata_probe==='metadata'?'Metadata or page title found':'Metadata check unresolved'} · ${e(probe[snapshot.endpoint_kind]||snapshot.endpoint_kind)}</p>
 <p>Automated check on ${e(study.frozen)} UTC. A response alone cannot verify the version, files or use rights. The historical scores below are unchanged.</p>
 ${sourceBox()}
 <p>${snapshot.common?(snapshot.condition?'Included in the condition-screening subset.':'Outside the condition-screening subset.')+' '+(snapshot.named?'An explicit condition target was identified.':'The stricter named-target rule was not met.'):'One of four records in the unlabeled profile. The labeled-only scope comparisons exclude this record.'}</p>
 ${cases.length?`<h3>Release and task decisions</h3>
 <p>The default policy applies only to these proposed evaluations. Open a row for source evidence, unresolved conditions and next checks. These AI-assisted judgments await independent verification.</p>
 ${cases.map(c=>`<a class="record-assessment" href="evaluation.html?case=${e(c.case)}#cases"><span>${e(c.case+' · '+taskLabel(c.task))}<small>${e(c.edition)}</small></span><b class="${e(c.main)}">${c.main==='blocked'?'Blocked':'Pending'} →</b></a>`).join('')}`:'<p>No task-specific decision was recorded for this ID in the 21-case study.</p>'}
 <p class="record-more">${linkList}</p></section>`;
 const checks=ATLAS_RUBRIC.criteria.map((c,i)=>{const state=AtlasScore.criterion(d,i);return '<h3>'+e(c.key+' · '+c.n)+'</h3>'+(state.excluded?'<p>Excluded from the Unlabeled-13 cohort. No dataset-specific denominator adjustment.</p>':'<div class="evidence-checks">'+c.checks.map((check,j)=>'<div class="check"><b>'+e(check[0])+'</b><span class="state '+state.s[j]+'">'+e(state.s[j])+'</span><div><strong>'+e(check[1])+'</strong><p>'+e(check[2])+'</p></div></div>').join('')+'</div>')+'<details><summary>Recorded evidence for '+e(c.n)+'</summary><p>'+e(d.r2.why[i]||'Not reported')+'</p></details>';}).join('');
 const citation=`Ambient Intelligence Lab (2026). ${d.n}. Catalog record ${d.id}, website version 1.4, source workbook v4.0. https://ambientintelligence-lab.github.io/Pavement_Atlas/dataset.html?id=${d.id}`;
 main.innerHTML='<h1>'+e(d.n)+'</h1><div class="chips">'+[d.id,d.yr||'Year not reported',d.cohort,...d.plats].map(v=>'<span class="chip">'+e(v)+'</span>').join('')+'</div><div class="record-layout"><div class="record-main"><p class="summary">'+e(d.dst||d.labels||'Open the source for the dataset description.')+'</p>'+rows([['Tasks',d.tasks.join('; ')],['Modalities',d.mods.join('; ')],['Collection setting',d.acq],['Geography',d.geography||d.ctrys.join('; ')],['Sample accounting',d.img],['Resolution / rate',d.res],['Annotations',d.annT],['File / label format',d.annF],['Release',d.release||d.r2.pin]])+
 (samples.length?'<h2>Preview from the source</h2><div class="record-samples">'+samples.map(s=>'<figure><a href="'+e(url(s.src))+'" target="_blank" rel="noopener"><img loading="lazy" src="'+e(s.data)+'" alt="Documentation preview from '+e(d.n)+'"></a><figcaption>Preview from dataset documentation. '+link(s.src,'Original and attribution')+'. Author’s rights and source terms apply.</figcaption></figure>').join('')+'</div>':'')+
 report+'<h2>Provenance and limitations</h2>'+rows([['Publisher / collector',d.publisher],['Parent dataset',d.parent],['Relationships',d.rel],['Reported limitations',d.lim],['Review notes',d.notes],['Viewpoint',d.view],['Viewpoint evidence',d.viewEvidence||d.vq],['Evidence status',d.manualReview||d.vver]])+
 '<h2 id="evidence">Selection evidence</h2><div class="evidence-intro"><span class="score-range">'+score.conf.toFixed(1)+'–'+score.upper.toFixed(1)+'</span>out of 100 · '+e(d.cohort)+' · equal dimension weights<p>Y confirms a documented check. N fails it. U is unknown and X is conflicting. The upper bound includes U and X. The interval summarizes documented evidence. It cannot predict model performance. '+score.res.toFixed(1)+'% of the weighted evidence is resolved.</p><a href="guide.html#criteria">How the rubric works</a></div>'+checks+
 '<h3>Eligibility gates</h3>'+rows(Object.entries(d.r2.gates||{}))+'<p>Gates retain their source status. Inventory admission or a high evidence score does not confirm rights, successful retrieval or absence of leakage.</p><h2 id="citation">Refer to this record</h2><p>Follow the original dataset’s requested citation when using its data. The text below identifies this Atlas entry.</p><div class="citation" id="citation-text">'+e(citation)+'</div><p><button class="btn" id="copy-citation">Copy catalog citation</button> <button class="btn" id="bibtex">Download BibTeX</button></p><div id="copy-status" role="status" class="status"></div><h2>Full source metadata</h2><p>All_Datasets worksheet, row '+e(d.sourceRow)+'. Missing entries remain unreported.</p><details><summary>View all normalized source fields</summary>'+rows(Object.entries(d.metadata||{}).filter(([k])=>!k.startsWith('_')).map(([k,v])=>[k,typeof v==='object'?JSON.stringify(v):v]))+'</details><details id="raw-evidence"><summary>Original source rows and evidence ledger</summary><div id="raw-content"><p>Loading source evidence…</p></div></details></div><aside class="record-aside"><h2>Access the dataset</h2>'+(url(d.url)?'<a class="btn primary" href="'+e(url(d.url))+'" target="_blank" rel="noopener">Open preferred source ↗</a>':'<p>No verified source URL is recorded.</p>')+'<p><b>Access route</b><br>'+e(d.acc||'Not reported')+'</p><p><b>Data license / terms</b><br>'+e(d.lic||'Not reported — confirm with the publisher before reuse')+'</p><p>'+allLinks.map(([u,k])=>link(u,k)).join('<br>')+'</p><button class="btn" id="download-json">Download metadata JSON</button><a class="btn" href="data/Compared_All_Platforms_TH_v4.0.xlsx">Source workbook (.xlsx)</a><a class="btn" href="submit.html">Suggest a correction</a><p>Links lead to the publisher or repository. The Atlas does not mirror the complete dataset.</p></aside></div>';
 function download(content,name,type){const object=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=object;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(object),1000);}
 if(source){
  const aside=main.querySelector('.record-aside');
  const first=aside.querySelector('a.btn.primary');
  if(first){
   const jump=document.createElement('a');
   jump.href='#research';
   jump.className='btn source-jump';
   jump.textContent=source.followup_kind?'Inspect source follow-up':'Inspect checked source';
   first.after(jump);
   if(source.followup_kind){
    first.textContent='Original source ↗';
    first.classList.remove('primary');
    jump.classList.add('primary');
    first.before(jump);
   }
  }
 }
 document.getElementById('download-json').onclick=()=>download(JSON.stringify({...detailed,dataset:detailed?.dataset||d,researchSnapshot:{dateUTC:study.frozen,scope:snapshot,sourceCheck:source,samePrimaryURL:otherRecords.map(r=>r.id),cases,methods:'https://ambientintelligence-lab.github.io/Pavement_Atlas/methods.html',independentlyAdjudicated:false}},null,2),d.id+'-metadata.json','application/json');
 document.getElementById('copy-citation').onclick=async()=>{try{await navigator.clipboard.writeText(citation);document.getElementById('copy-status').textContent='Citation copied.';}catch{document.getElementById('copy-status').textContent='Select and copy the citation text above.';}};
 document.getElementById('bibtex').onclick=()=>download('@misc{pavedata_'+d.id.replace('-','_')+'_2026,\n  title = {'+d.n.replace(/[{}\\]/g,'').replace(/([&%#_$])/g,'\\$1')+'},\n  howpublished = {PaveData Atlas catalog record '+d.id+'},\n  year = {2026},\n  url = {https://ambientintelligence-lab.github.io/Pavement_Atlas/dataset.html?id='+d.id+'},\n  note = {Website 1.4. Source workbook v4.0. Cite the original dataset separately.}\n}\n',d.id+'.bib','application/x-bibtex');
 if(location.hash==='#research'||location.hash==='#evidence'||location.hash==='#citation')document.getElementById(location.hash.slice(1))?.scrollIntoView({block:'start',behavior:'instant'});
 const structured={'@context':'https://schema.org','@type':'Dataset',name:d.n,identifier:d.id,description:d.dst||d.labels||d.n,url:location.href,sameAs:url(d.url),keywords:[...d.tasks,...d.mods],additionalProperty:[{'@type':'PropertyValue',name:'catalogSource',value:'Compared_All_Platforms_TH_v4.0.xlsx · All_Datasets row '+d.sourceRow}]};
 if(d.yr)structured.datePublished=String(d.yr);if(d.lic)structured.license=d.lic;
 const ld=document.createElement('script');ld.type='application/ld+json';ld.textContent=JSON.stringify(structured);document.head.append(ld);
 try{const response=await fetch(d.detailPath);if(!response.ok)throw Error('HTTP '+response.status);detailed=await response.json();document.getElementById('raw-content').innerHTML=Object.entries(detailed).filter(([k])=>k!=='dataset').map(([k,v])=>'<h3>'+e(k)+'</h3><pre class="raw-json">'+e(JSON.stringify(v,null,2))+'</pre>').join('');}catch{document.getElementById('raw-content').innerHTML='<p>Source evidence could not be loaded. Run the site through HTTP or open the source workbook. Normalized metadata remains available above.</p>';}
})();
