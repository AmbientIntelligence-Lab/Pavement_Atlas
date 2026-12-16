// Static hosting needs the UI, credited assets and explicit public research bundle.
import assert from 'node:assert/strict';
import {mkdir,copyFile,readdir,lstat,readFile} from 'node:fs/promises';
import path from 'node:path';
import {pages,publicFiles,publicDirs} from './site-content.mjs';
const root=path.resolve(import.meta.dirname,'..'),out=path.join(root,'_site');
const manifest=new Set(publicFiles);
const allowed=new Set(['.css','.js','.json','.mjs','.md','.txt','.woff2','.png','.jpg','.webp','.gif','.svg','.html','.gs']);
const workbooks=new Set(['data/Compared_All_Platforms_TH_v4.0.docx','data/Compared_All_Platforms_TH_v4.0.xlsx']);
async function scan(base,dir='',staged=false){
 for(const entry of await readdir(path.join(base,dir),{withFileTypes:true})){
  const f=dir?dir+'/'+entry.name:entry.name;
  assert(!entry.isSymbolicLink(),'Refusing a symlink in the public build: '+f);
  if(entry.isDirectory()){await scan(base,f,staged);continue;}
  if(staged)assert(manifest.has(f),'Unexpected file in _site: '+f);
  else {
   assert(entry.isFile()&&!entry.name.startsWith('.')&&(allowed.has(path.extname(f))||workbooks.has(f)),'Review public asset: '+f);
   manifest.add(f);
  }
 }
}
for(const folder of publicDirs)await scan(root,folder);
await mkdir(out,{recursive:true});
assert(!(await lstat(out)).isSymbolicLink());
await scan(out,'',true); // Leave unrelated local files untouched and fail closed.
for(const f of manifest){
 const dest=path.resolve(out,f);
 assert(dest.startsWith(out+path.sep)&&!f.includes('..')&&!path.isAbsolute(f));
 assert((await lstat(path.join(root,f))).isFile(),f);
 await mkdir(path.dirname(dest),{recursive:true});
 await copyFile(path.join(root,f),dest);
}
for(const page of pages){
 const html=(await readFile(path.join(out,page),'utf8')).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
 for(const [,href] of html.matchAll(/(?:src|href)=["']([^"']+)["']/g)){
  if(/^(?:https?:|mailto:|data:|blob:|#)/.test(href))continue;
  const f=decodeURIComponent(href.split(/[?#]/)[0]);
  if(f)assert(manifest.has(f),page+' requests an unstaged file '+f);
 }
}
console.log('PASS: staged '+manifest.size+' public files including '+pages.length+' pages in _site. No research results directory, local environments or private documents.');
