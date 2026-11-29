import {reviewedCurrentSourceHash} from './reviewed-current-source.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const hash=x=>createHash('sha256').update(x).digest('hex');
/** Retain earlier immutable proof bytes, then bind this explicit UI-only continuation. */
export async function reviewedSaasPolishSourceHash(file,incoming){
 const r=JSON.parse(await readFile('docs/saas-polish-20261129/reviewed-source-changes.json','utf8'));
 if(!r.files[file])return incoming;
 assert.equal(incoming,r.baseline[file],file+' SaaS polish historical baseline');
 assert.equal(hash(execFileSync('git',['show',r.baseCommit+':'+file])),incoming,file+' retained SaaS polish source');
 const bytes=await readFile(file),actual=hash(bytes),overlay=r.workspaceOverlays?.[file];
 if(actual!==r.files[file]&&actual!==overlay?.mergedSha256){
  assert.equal(hash(execFileSync('git',['show','f61ae30:'+file])),r.files[file],file+' retained published SaaS bytes');
  return reviewedCurrentSourceHash(file,r.files[file]);
 }
 if(actual!==r.files[file] && overlay){
  const prior=JSON.parse(await readFile(overlay.preservedPhase,'utf8'));
  assert.equal(prior.files[file],overlay.preservedSha256,file+' explicit retained authentication overlay');
  assert.equal(hash(Buffer.from(bytes.toString().replace('import "./saas-ui.css";\n',''))),overlay.preservedSha256,file+' unchanged authentication bytes around stylesheet import');
  assert.equal(actual,overlay.mergedSha256,file+' exact guarded workspace merge');
  return actual;
 }
 assert.equal(actual,r.files[file],file+' reviewed SaaS polish current source');
 return r.files[file];
}
