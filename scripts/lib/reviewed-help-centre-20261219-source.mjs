import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const continuationPath='docs/design-system/help-centre-20261219/test-continuation.json',continuationSeal='83fe49d72405704754ff88750085e276ec8c243d157ed2626ee497e8c5c73609';
const path='docs/design-system/help-centre-20261219/source-changes.json',seal='2127ced5abc423061dda158ab553974ab6c24de1cae6a83f73e74460fef38fde',hash=b=>createHash('sha256').update(b).digest('hex'),committed=new Map(),snapshots=new Map();
const stamp=f=>{const s=statSync(f,{bigint:true});return [s.dev,s.ino,s.size,s.mtimeNs,s.ctimeNs].join(':');};
function digest(f){const before=stamp(f),cached=snapshots.get(f);if(cached?.identity===before)return cached.hash;const value=hash(readFileSync(f));assert.equal(stamp(f),before,f+' changed during help verification');snapshots.set(f,{identity:before,hash:value});return value;}
export const helpCentreProofFiles=[path,continuationPath,'tests/auth-compact.test.ts','scripts/lib/reviewed-help-centre-20261219-source.mjs','scripts/lib/reviewed-home-polish-20261219-source.mjs','tests/home-polish.test.ts','apps/web/components/site.tsx','apps/web/components/help-centre.tsx','apps/web/components/help-centre.module.css'];
export function reviewedHelpCentreSourceHash(file,incoming){
 assert.equal(digest(path),seal,'help presentation manifest cannot be altered');const m=JSON.parse(readFileSync(path));
 assert.equal(m.baseCommit,'34428f5315fccc6e411f84fca760bd63c80ce444');assert.deepEqual(Object.keys(m.sourceFiles),['apps/web/components/site.tsx']);assert.deepEqual(Object.keys(m.operatorFiles),['scripts/lib/reviewed-home-polish-20261219-source.mjs','tests/home-polish.test.ts']);assert.deepEqual(Object.keys(m.newFiles),['apps/web/components/help-centre.tsx','apps/web/components/help-centre.module.css']);
 for(const[f,e]of Object.entries({...m.sourceFiles,...m.operatorFiles})){const key=m.baseCommit+':'+f;if(!committed.has(key))committed.set(key,hash(execFileSync('git',['show',key],{maxBuffer:2**24})));assert.equal(committed.get(key),e.before,f+' committed help predecessor');assert.equal(digest(f),e.after,f+' unreviewed homepage source / unreviewed commerce addition / unreviewed global colour source / unreviewed colour acceptance source / unreviewed no-build source / unreviewed help source');}
 assert.equal(digest(continuationPath),continuationSeal,'help test continuation cannot be altered');const c=JSON.parse(readFileSync(continuationPath));assert.equal(c.baseCommit,'367a7c0bf5767bd8d42501135a8d2346e783245c');assert.deepEqual(Object.keys(c.operatorFiles),['tests/auth-compact.test.ts']);assert.deepEqual(c.sourceFiles,{});assert.deepEqual(c.newFiles,{});
 for(const[f,e]of Object.entries(c.operatorFiles)){const key=c.baseCommit+':'+f;if(!committed.has(key))committed.set(key,hash(execFileSync('git',['show',key],{maxBuffer:2**24})));assert.equal(committed.get(key),e.before,f+' committed help test predecessor');assert.equal(digest(f),e.after,f+' unreviewed help test source');}
 for(const[f,h]of Object.entries(m.newFiles))assert.equal(digest(f),h,f+' unreviewed help addition');
 const e=m.sourceFiles[file]??m.operatorFiles[file]??c.operatorFiles[file];if(!e)return incoming;assert(incoming===e.before||incoming===e.after,file+' unknown help baseline');return e.after;
}
