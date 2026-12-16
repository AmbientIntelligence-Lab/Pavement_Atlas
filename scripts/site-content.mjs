// The published site and validation use the same page and research lists.
import {readFile} from 'node:fs/promises';
export const pages=[
 'index.html','dataset.html','guide.html','schema.html','submit.html',
 'evaluation.html','profile.html','sections.html','methods.html','capture.html',
 'av-model-simulation.html','driving-simulation.html'
];
export const kitFiles=JSON.parse(await readFile(new URL('./kit-files.json',import.meta.url),'utf8'));
export const kitArchive='PaveData-1.4.zip';
export const researchFiles=[...kitFiles,kitArchive,kitArchive+'.sha256'].map(v=>'research/'+v);
export const publicFiles=[...pages,'.nojekyll','README.md','CHANGELOG.md','CREDITS.md',...researchFiles];
export const publicDirs=['assets','data','src','licenses','docs','integrations'];
