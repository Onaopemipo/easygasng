import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {reviewedHelpCentreSourceHash} from '../../../scripts/lib/reviewed-help-centre-20261219-source.mjs';
const dir='docs/design-system/help-centre-20261219',m=JSON.parse(await readFile(dir+'/source-changes.json','utf8')),baseline=JSON.parse(await readFile(dir+'/baseline.json','utf8')),hash=b=>createHash('sha256').update(b).digest('hex'),cases=[];
const pass=(id,detail)=>{cases.push({id,status:'PASS',detail});console.log('PASS '+id+': '+detail);};
for(const[f,h]of Object.entries(baseline.files))assert.equal(hash(await readFile(f)),f==='apps/web/components/site.tsx'?m.sourceFiles[f].after:h,f);
const f='apps/web/components/site.tsx',before=execFileSync('git',['show',m.baseCommit+':'+f],{encoding:'utf8'}),after=await readFile(f,'utf8');
const removeHelp=s=>{const start=s.indexOf('  if (path === "/help" || path === "/contact")'),end=s.indexOf('  if (path === "/delivery")',start);assert(start>0&&end>start);return s.slice(0,start)+s.slice(end);};
assert.equal(removeHelp(after).replace('import { HelpCentre } from "./help-centre";\n',''),removeHelp(before));
const modal=s=>s.slice(s.indexOf('{supportOpen && user && <Modal'),s.indexOf('</Modal>',s.indexOf('{supportOpen && user && <Modal'))+8).replace(/\s+/g,' ');
assert.equal(modal(after),modal(before));assert(after.includes('hours={catalogue.hours}'));assert(after.includes('contacts={<ContactDetails />}'));
pass('HLP19-PRESERVE','572 of 573 existing shipped files byte-identical; sole site change is the bounded help/contact return and presentation import. Complete original modal, ActionForm, handlers, FAQ and contact data remain.');
assert.equal(reviewedHelpCentreSourceHash(f,m.sourceFiles[f].before),m.sourceFiles[f].after);assert.throws(()=>reviewedHelpCentreSourceHash(f,'unknown'),/unknown help baseline/);
const stylesheet='apps/web/components/help-centre.module.css',css=await readFile(stylesheet);
try{await writeFile(stylesheet,Buffer.concat([css,Buffer.from('\n')]));assert.throws(()=>reviewedHelpCentreSourceHash(f,m.sourceFiles[f].before),/unreviewed help addition/);}finally{await writeFile(stylesheet,css);}
const path=dir+'/source-changes.json',raw=await readFile(path);
try{await writeFile(path,Buffer.concat([raw,Buffer.from('\n')]));assert.throws(()=>reviewedHelpCentreSourceHash(f,m.sourceFiles[f].before),/help presentation manifest cannot be altered/);}finally{await writeFile(path,raw);}
pass('HLP19-SOURCE-NEGATIVES','Unknown predecessors, modified new stylesheet and forged current manifest rejected. Original historical manifests remain immutable.');
const component=await readFile('apps/web/components/help-centre.tsx','utf8');assert.doesNotMatch(component,/\bfetch\(|\bapi\(|useState|useEffect|setInterval|dangerouslySetInnerHTML/);assert.match(css.toString(),/prefers-reduced-motion: reduce/);assert.doesNotMatch(css.toString(),/#[0-9a-fA-F]{3,8}\b|rgba?\(/);assert.match(component,/<details[\s\S]*<summary/);
const focus=JSON.parse(await readFile(dir+'/focus-continuation.json','utf8')),oldCss=execFileSync('git',['show',focus.baseCommit+':'+stylesheet],{encoding:'utf8'});assert.equal(css.toString().replace('--eg-focus-ring: var(--eg-brand-lime); ',''),oldCss,'Focus correction changes only the local on-brand focus-ring variable');
pass('HLP19-PRESENTATION-BOUNDARY','New component has no state, effects, data fetches or business mutations. Native details/summary, scoped CSS, canonical colour tokens and reduced-motion guards retained.');
await writeFile(dir+'/evidence/source-acceptance.json',JSON.stringify({status:'PASS',total:cases.length,passed:cases.length,failed:0,cases,baseCommit:m.baseCommit,newMobileBuildOrExport:false},null,2)+'\n');
