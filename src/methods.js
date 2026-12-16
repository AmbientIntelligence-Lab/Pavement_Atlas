(function(){
'use strict';
const {get,external,text,download}=window.PaveUI;
const search=get('findSource'),list=get('sourceList'),sources=window.PAVE_STUDY.sources;
function display(){
  const terms=search.value.toLowerCase().trim().split(/\s+/);
  const rows=sources.filter(r=>{
    const content=[r.key,r.title,r.url].join(' ').toLowerCase();
    return terms.every(s=>content.includes(s));
  });
  get('sourceNumber').textContent=rows.length?rows.length+' of '+sources.length+' sources.':'No matches. Try a title, repository or identifier.';
  list.innerHTML=rows.map(r=>`<li><span>${text(new URL(r.url).hostname.replace(/^www\./,''))}</span>${external(r.url,r.title)}</li>`).join('');
}
search.oninput=display;
get('clearSources').onclick=()=>{search.value='';display();search.focus();};
display();
get('citeAtlas').onclick=()=>download('PaveData-Atlas-1.4.bib',`@misc{AmbientIntelligenceLab2026PaveData14,
  author = {{Ambient Intelligence Lab}},
  title = {{PaveData Atlas}, version 1.4},
  year = {2026},
  month = dec,
  url = {https://ambientintelligence-lab.github.io/Pavement_Atlas/},
  note = {Research snapshot of 16 December 2026}
}
`,'application/x-bibtex');

const contents=[...document.querySelectorAll('.method-nav a')];
const panels=contents.map(a=>get(a.hash.slice(1)));
let dirty=false;
function locate(){
  dirty=false;
  const y=innerHeight*.27;
  let chosen=0;
  panels.forEach((p,i)=>{if(p.getBoundingClientRect().top<=y)chosen=i;});
  if(innerHeight+scrollY>=document.documentElement.scrollHeight-5)chosen=panels.length-1;
  contents.forEach((link,i)=>{
    if(chosen===i)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');
  });
}
function update(){
  if(dirty)return;
  dirty=true;
  requestAnimationFrame(locate);
}
window.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update);
locate();
})();
