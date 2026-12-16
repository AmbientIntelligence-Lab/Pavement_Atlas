/* Shared local-only controls for figures, evaluation and profile pages. */
(function(root) {
  'use strict';
  const get=id=>document.getElementById(id);
  const text=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt=(v,d=0)=>v==null||!Number.isFinite(+v)?'—':(+v).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
  const percent=(v,d=1)=>v==null?'—':fmt(100*v,d)+'%';
  const svgIcon=(name,sz=18)=>{
    const paths={link:'M6 16 16 6M6 6h10v10',download:'M10 2v10m-4-4 4 4 4-4M3 12v5h14v-5',arrow:'M3 10h14m-6-6 6 6-6 6',
      yes:'m3 10 4 4L17 4',left:'M15 10H4m5-5-5 5 5 5',right:'M5 10h11m-5-5 5 5-5 5'};
    return '<svg viewBox="0 0 20 20" width="'+sz+'" height="'+sz+'" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';
  };
  const external=(url,label)=>/^https?:\/\//.test(url)?
    '<a href="'+text(url)+'" rel="noopener noreferrer" target="_blank">'+text(label)+svgIcon('link',14)+'</a>':text(label);
  const source=(key,label)=>{
    const s=root.PAVE_STUDY.sources.find(r=>r.key===key);
    if(!s)throw new Error('Missing source '+key);
    return external(s.url,label||s.title);
  };
  function select(name,label,choices,value) {
    return '<label><span>'+text(label)+'</span><select id="control-'+name+'" data-option="'+name+'">'+
      choices.map(p=>'<option value="'+text(p[0])+'"'+(String(p[0])===String(value)?' selected':'')+'>'+text(p[1])+'</option>').join('')+
      '</select></label>';
  }
  function checkbox(name,label,on) {
    return '<label class="check"><input type="checkbox" data-option="'+name+'" id="control-'+name+'"'+(on?' checked':'')+'>'+text(label)+'</label>';
  }
  function table(rows,caption,fields) {
    if(!rows.length)return '<p class="empty-note">No rows match this selection.</p>';
    const cols=fields||Object.keys(rows[0]);
    return '<div class="lab-scroll" role="region" aria-label="'+text(caption)+'" tabindex="0"><table class="lab-table"><caption>'+text(caption)+'</caption><thead><tr>'+
      cols.map(k=>'<th scope="col">'+text(k.replaceAll('_',' '))+'</th>').join('')+'</tr></thead><tbody>'+
      rows.map(row=>'<tr>'+cols.map((k,i)=>{
        const tag=i?'td':'th scope="row"';
        return '<'+tag+'>'+text(row[k]??'—')+'</'+(i?'td':'th')+'>';
      }).join('')+'</tr>').join('')+'</tbody></table></div>';
  }
  function download(name,content,type='text/plain;charset=utf-8') {
    const blob=new Blob([content],{type});
    const a=document.createElement('a');
    a.href=URL.createObjectURL(blob); a.download=name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  }
  function csv(rows) {
    if(!rows.length)return '';
    const columns=Object.keys(rows[0]);
    const encode=v=>{
      let s=v==null?'':String(v);
      if(typeof v==='string' && /^[\s]*[=+\-@\t\r]/.test(s) && !/^[-+]?\d+(\.\d+)?$/.test(s))s="'"+s;
      return '"'+s.replaceAll('"','""')+'"';
    };
    return '\ufeff'+[columns,...rows.map(row=>columns.map(c=>row[c]))].map(r=>r.map(encode).join(',')).join('\r\n')+'\r\n';
  }
  async function copy(url,box) {
    const value=String(url);
    try{
      await navigator.clipboard.writeText(value);
      box.textContent='Link copied.';
      setTimeout(()=>{if(box.textContent==='Link copied.') box.textContent='';},3000);
    }catch{
      box.innerHTML='<label>Copy this link <input aria-label="View link" readonly></label>';
      const input=box.querySelector('input');
      input.value=value;input.focus();input.select();
    }
  }
  function activateMenu(){
    const nav=get('atlasLinks'), toggle=get('atlasMenu');
    if(!nav||!toggle)return;
    const details=Array.from(nav.querySelectorAll('details'));
    function closeAll(except){for(const el of details)if(el!==except)el.open=false;}
    function close(){closeAll();toggle.setAttribute('aria-expanded','false');nav.classList.remove('is-open');}
    for(const d of details) d.addEventListener('toggle',()=>{if(d.open)closeAll(d);});
    toggle.addEventListener('click',()=>{
      if(nav.classList.contains('is-open'))close();
      else {nav.classList.add('is-open');toggle.setAttribute('aria-expanded','true');}
    });
    document.addEventListener('click',event=>{
      if(!event.target.closest('.nav-inner')||event.target.closest('.nav-inner a'))close();
    });
    document.addEventListener('keydown',event=>{
      if(event.key!=='Escape')return;
      const open=details.find(d=>d.open);
      if(open){open.open=false;open.querySelector('summary').focus();}
      else if(nav.classList.contains('is-open')){close();toggle.focus();}
    });
    document.addEventListener('focusin',e=>{if(!e.target.closest('.nav-inner'))close();});
    nav.addEventListener('focusin',e=>{
      const d=e.target.closest('details');
      if(d)closeAll(d);else closeAll();
    });
  }
  activateMenu();
  root.PaveUI=Object.freeze({get,text,fmt,percent,svgIcon,external,source,select,checkbox,table,download,csv,copy});
})(window);
