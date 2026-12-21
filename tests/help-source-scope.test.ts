import {reviewedRetainedPagesSourceHash} from '../scripts/lib/reviewed-retained-pages-20261220-source.mjs';
import {reviewedPublicChromeSourceHash} from '../scripts/lib/reviewed-public-chrome-20261219-source.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,writeFile,stat,utimes,rename,unlink} from 'node:fs/promises';
import {reviewedHelpCentreSourceHash,withHelpCentreVerificationScope} from '../scripts/lib/reviewed-help-centre-20261219-source.mjs';
import {reviewedHomePolishSourceHash,withHomePolishVerificationScope} from '../scripts/lib/reviewed-home-polish-20261219-source.mjs';
const phase='docs/design-system/help-centre-20261219',file='apps/web/components/site.tsx',cssPath='apps/web/components/help-centre.module.css';
const manifest=async()=>JSON.parse(await readFile(phase+'/source-changes.json','utf8'));
test('HLP19-GUARD-HISTORY: every cached incoming hash is checked; null,undefined,unknown predecessors and forged continuation fail closed',async()=>{
 const m=await manifest(),e=m.sourceFiles[file];assert.equal(reviewedHelpCentreSourceHash(file,e.before),reviewedRetainedPagesSourceHash(file,e.after));
 await withHelpCentreVerificationScope(async()=>{assert.equal(reviewedHelpCentreSourceHash(file,e.before),reviewedRetainedPagesSourceHash(file,e.after));for(const unknown of ['unknown',null,undefined])assert.throws(()=>reviewedHelpCentreSourceHash(file,unknown),/unknown help baseline/);});
 const path=phase+'/guard-scope-continuation.json',raw=await readFile(path);
 try{await writeFile(path,Buffer.concat([raw,Buffer.from('\n')]));assert.throws(()=>reviewedHelpCentreSourceHash(file,e.before),/help guard scope continuation cannot be altered/);}finally{await writeFile(path,raw);}
 const guard=JSON.parse(raw.toString()),parent='scripts/lib/reviewed-home-polish-20261219-source.mjs';assert.equal(reviewedHelpCentreSourceHash(parent,guard.operatorFiles[parent].before),reviewedPublicChromeSourceHash(parent,guard.operatorFiles[parent].after));assert.throws(()=>reviewedHelpCentreSourceHash(parent,'unknown'),/unknown help baseline/);
 assert.equal(await withHelpCentreVerificationScope(()=>reviewedHelpCentreSourceHash(file,e.before)),reviewedRetainedPagesSourceHash(file,e.after));
});
test('HLP19-GUARD-BOUNDARY: same-size restored-mtime edits,atomic replacement and restored manifest bytes invalidate the provisional leaf proof',async()=>{
 const m=await manifest(),e=m.sourceFiles[file],original=await readFile(cssPath),temp=cssPath+'.hlp19-scope-test';
 for(const kind of ['same-size-restored-mtime','atomic-replacement']){
  try{await assert.rejects(withHelpCentreVerificationScope(async()=>{
   assert.equal(reviewedHelpCentreSourceHash(file,e.before),reviewedRetainedPagesSourceHash(file,e.after));
   if(kind==='atomic-replacement'){await writeFile(temp,original);await rename(temp,cssPath);}else{const metadata=await stat(cssPath),changed=Buffer.from(original);changed[changed.length-2]=changed[changed.length-2]===32?9:32;await writeFile(cssPath,changed);await utimes(cssPath,metadata.atime,metadata.mtime);}
   assert.equal(reviewedHelpCentreSourceHash(file,e.before),reviewedRetainedPagesSourceHash(file,e.after));
  }),/changed during verification scope/);}finally{await writeFile(cssPath,original);await unlink(temp).catch(error=>{if(error.code!=='ENOENT')throw error;});}
 }
 const path=phase+'/guard-scope-continuation.json',raw=await readFile(path);
 try{await assert.rejects(withHelpCentreVerificationScope(async()=>{reviewedHelpCentreSourceHash(file,e.before);await writeFile(path,Buffer.concat([raw,Buffer.from('\n')]));await writeFile(path,raw);}),/changed during verification scope/);}finally{await writeFile(path,raw);}
 assert.equal(await withHelpCentreVerificationScope(()=>reviewedHelpCentreSourceHash(file,e.before)),reviewedRetainedPagesSourceHash(file,e.after));
});
test('HLP19-GUARD-ISOLATION: concurrent root resolutions cannot share a leaf proof and the original closing boundary remains authoritative',async()=>{
 const m=await manifest(),e=m.sourceFiles[file],raw=await readFile(cssPath);let release!:()=>void,started!:()=>void;const gate=new Promise<void>(r=>{release=r;}),ready=new Promise<void>(r=>{started=r;});
 const first=withHomePolishVerificationScope(async()=>{assert.equal(await reviewedHomePolishSourceHash('unrelated','same'),'same');assert.equal(reviewedHelpCentreSourceHash(file,e.before),reviewedRetainedPagesSourceHash(file,e.after));started();await gate;return reviewedHelpCentreSourceHash(file,e.before);});await ready;
 try{await writeFile(cssPath,Buffer.concat([raw,Buffer.from('\n')]));await assert.rejects(withHomePolishVerificationScope(()=>reviewedHomePolishSourceHash('unrelated','same')),/unreviewed help addition/);await writeFile(cssPath,raw);assert.equal(await withHomePolishVerificationScope(()=>reviewedHomePolishSourceHash('unrelated','same')),'same');const rejected=assert.rejects(first,/changed during verification scope/);release();await rejected;await assert.rejects(withHelpCentreVerificationScope(()=>reviewedHelpCentreSourceHash(file,'unknown')),/unknown help baseline/);}finally{await writeFile(cssPath,raw);release();}
});
