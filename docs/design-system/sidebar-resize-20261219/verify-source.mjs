import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {reviewedSidebarResizeSourceHash,sidebarMobileRule} from '../../../scripts/lib/reviewed-sidebar-resize-20261219-source.mjs';
const root='docs/design-system/sidebar-resize-20261219',path=root+'/source-changes.json',raw=await fs.readFile(path),m=JSON.parse(raw),cases=[],hash=b=>createHash('sha256').update(b).digest('hex');
const pass=(id,detail)=>{cases.push({id,status:'PASS',detail});console.log(id+': PASS — '+detail);};
for(const[f,e]of Object.entries({...m.sourceFiles,...m.operatorFiles}))assert.equal(await reviewedSidebarResizeSourceHash(f,e.before),hash(await fs.readFile(f)));
pass('SIDE19-SOURCE','Exact single-CSS/three-operator continuation matches committed predecessor and reviewed current bytes.');
const css='apps/web/app/aurora.css',bytes=await fs.readFile(css),before=execFileSync('git',['show',m.baseCommit+':'+css],{maxBuffer:2**24,encoding:'utf8'});assert.equal(bytes.toString().replace(sidebarMobileRule,''),before);assert.equal(bytes.toString().split(sidebarMobileRule).length,2);assert(bytes.toString().includes('@media (max-width: 900px) {\n'+sidebarMobileRule));
pass('SIDE19-DELTA','Only one existing900px mobile override added; every earlier CSS byte, motion and desktop dimension retained.');
await assert.rejects(reviewedSidebarResizeSourceHash(css,'unknown-history'),/unknown sidebar resize baseline/);
try{await fs.appendFile(path,'\n');await assert.rejects(reviewedSidebarResizeSourceHash('unrelated','same'),/manifest cannot be altered/);}finally{await fs.writeFile(path,raw);}
pass('SIDE19-MANIFEST','Unknown source history and altered current manifest rejected.');
try{await fs.appendFile(css,'\nbody{display:none}');await assert.rejects(reviewedSidebarResizeSourceHash('unrelated','same'),/unreviewed sidebar resize source/);}finally{await fs.writeFile(css,bytes);}
pass('SIDE19-TAMPER','Unreviewed source rejected and exact reviewed bytes restored.');
for(const file of Object.keys(m.operatorFiles)){const original=await fs.readFile(file),stamp=await fs.stat(file);try{const changed=Buffer.from(original);changed[changed.length-2]=changed[changed.length-2]===32?9:32;await fs.writeFile(file,changed);await fs.utimes(file,stamp.atime,stamp.mtime);await assert.rejects(reviewedSidebarResizeSourceHash('unrelated','same'),/unreviewed sidebar resize source/);}finally{await fs.writeFile(file,original);}await reviewedSidebarResizeSourceHash('unrelated','same');}
pass('SIDE19-CACHE','Same-size operator edits with restored modification times invalidate hashes and are rejected.');
const swap=css+'.sidebar-qa-swap';try{await fs.writeFile(swap,Buffer.concat([bytes,Buffer.from('\n/* changed */')]));await fs.rename(swap,css);await assert.rejects(reviewedSidebarResizeSourceHash('unrelated','same'),/unreviewed sidebar resize source/);}finally{await fs.rm(swap,{force:true});await fs.writeFile(css,bytes);}
await reviewedSidebarResizeSourceHash('unrelated','same');pass('SIDE19-REPLACE','Atomic file replacement invalidates cache; restored reviewed bytes verify.');
for(const f of ['docs/design-system/source-changes.json','docs/design-system/completion-followup/source-changes.json','docs/design-system/web-release-20261217/source-changes.json','docs/design-system/web-release-20261217/ci-repair-source.json','docs/design-system/web-release-20261217/ci-scheduling-source.json','docs/design-system/no-build-followup-20261217/source-changes.json','docs/design-system/transparent-logo-20261218/source-changes.json','apps/web/public/assets/easygas-logo-hd.png','apps/web/public/assets/introduction-logo.webp','apps/web/app/icon.png'])assert.equal(hash(await fs.readFile(f)),hash(execFileSync('git',['show',m.baseCommit+':'+f],{maxBuffer:2**24})));
const b=JSON.parse(await fs.readFile('docs/aurora-working-app/baseline-business-files.json'));assert.equal(Object.keys(b.files).length,347);for(const[f,h]of Object.entries(b.files))assert.equal(hash(await fs.readFile(f)),h,f);assert.equal(execFileSync('git',['diff','--name-only',m.baseCommit,'--','apps/mobile'],{encoding:'utf8'}),'');
pass('SIDE19-BOUNDARY','Seven historical manifests, original artwork,347business/backend/database pins and all native files unchanged.');
await fs.writeFile(root+'/evidence/source-preservation.json',JSON.stringify({status:'PASS',total:cases.length,passed:cases.length,failed:0,cases,newMobileBuildOrExport:false},null,2)+'\n');
