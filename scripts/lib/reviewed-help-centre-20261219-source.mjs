import {reviewedRetainedPagesSourceHash} from './reviewed-retained-pages-20261220-source.mjs';
import {reviewedPublicChromeSourceHash} from './reviewed-public-chrome-20261219-source.mjs';
import assert from 'node:assert/strict';
import {AsyncLocalStorage} from 'node:async_hooks';
import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const scopePath='docs/design-system/help-centre-20261219/guard-scope-continuation.json',scopeSeal='db085d7a51bdb737f67dc4d096f4740d7b6f7f51a591c6513231901b7767bbfa',scopes=new AsyncLocalStorage();
const focusPath='docs/design-system/help-centre-20261219/focus-continuation.json',focusSeal='d1b1ac871cbcbea363a175f0c604f8da509c6383a238513f328d673a49eb1db7';
const continuationPath='docs/design-system/help-centre-20261219/test-continuation.json',continuationSeal='83fe49d72405704754ff88750085e276ec8c243d157ed2626ee497e8c5c73609';
const path='docs/design-system/help-centre-20261219/source-changes.json',seal='2127ced5abc423061dda158ab553974ab6c24de1cae6a83f73e74460fef38fde',hash=b=>createHash('sha256').update(b).digest('hex'),committed=new Map(),snapshots=new Map();
const stamp=f=>{const s=statSync(f,{bigint:true});return [s.dev,s.ino,s.size,s.mtimeNs,s.ctimeNs].join(':');};
function digest(f){const before=stamp(f),cached=snapshots.get(f);if(cached?.identity===before)return cached.hash;const value=hash(readFileSync(f));assert.equal(stamp(f),before,f+' changed during help verification');snapshots.set(f,{identity:before,hash:value});return value;}
let manifest,testManifest,focusManifest,scopeManifest;
export const helpCentreProofFiles=[path,continuationPath,focusPath,scopePath,'tests/auth-compact.test.ts','scripts/lib/reviewed-help-centre-20261219-source.mjs','scripts/lib/reviewed-home-polish-20261219-source.mjs','tests/home-polish.test.ts','apps/web/components/site.tsx','apps/web/components/help-centre.tsx','apps/web/components/help-centre.module.css'];
function unchanged(scope){for(const[f,identity]of scope.identities??[])assert.equal(stamp(f),identity,f+' unreviewed homepage source / unreviewed commerce addition / unreviewed global colour source / unreviewed colour acceptance source / unreviewed no-build source / unreviewed help source (changed during verification scope)');}
// One async resolution only. No proof is cached across independent resolutions.
// Every leaf assertion runs before reuse, and final identities close the boundary.
export async function withHelpCentreVerificationScope(run){
 if(scopes.getStore())return run();
 const scope={verified:false,identities:null};
 return scopes.run(scope,async()=>{try{return await run();}finally{unchanged(scope);}});
}
export function reviewedHelpCentreSourceHash(file,incoming){
 const scope=scopes.getStore();
 if(!scope?.verified){
 const identities=helpCentreProofFiles.map(f=>[f,stamp(f)]);if(scope)scope.identities=identities;
 assert.equal(digest(path),seal,'help presentation manifest cannot be altered');const m=manifest??=JSON.parse(readFileSync(path));
 assert.equal(m.baseCommit,'34428f5315fccc6e411f84fca760bd63c80ce444');assert.deepEqual(Object.keys(m.sourceFiles),['apps/web/components/site.tsx']);assert.deepEqual(Object.keys(m.operatorFiles),['scripts/lib/reviewed-home-polish-20261219-source.mjs','tests/home-polish.test.ts']);assert.deepEqual(Object.keys(m.newFiles),['apps/web/components/help-centre.tsx','apps/web/components/help-centre.module.css']);
 assert.equal(digest(scopePath),scopeSeal,'help guard scope continuation cannot be altered');const next=scopeManifest??=JSON.parse(readFileSync(scopePath));assert.equal(next.baseCommit,'00e05fb66eaf7aa6923cb677ebcbd73983781f5a');assert.deepEqual(Object.keys(next.operatorFiles),['scripts/lib/reviewed-home-polish-20261219-source.mjs']);assert.deepEqual(next.sourceFiles,{});assert.deepEqual(next.newFiles,{});
 for(const[f,e]of Object.entries(next.operatorFiles)){assert.equal(m.operatorFiles[f].after,e.before,f+' retained help guard predecessor');const key=next.baseCommit+':'+f;if(!committed.has(key))committed.set(key,hash(execFileSync('git',['show',key],{maxBuffer:2**24})));assert.equal(committed.get(key),e.before,f+' committed help guard predecessor');}
 for(const[f,e]of Object.entries({...m.sourceFiles,...m.operatorFiles})){const key=m.baseCommit+':'+f;if(!committed.has(key))committed.set(key,hash(execFileSync('git',['show',key],{maxBuffer:2**24})));assert.equal(committed.get(key),e.before,f+' committed help predecessor');assert.equal(digest(f),reviewedPublicChromeSourceHash(f,next.operatorFiles[f]?.after??e.after),f+' unreviewed homepage source / unreviewed commerce addition / unreviewed global colour source / unreviewed colour acceptance source / unreviewed no-build source / unreviewed help source');}
 assert.equal(digest(continuationPath),continuationSeal,'help test continuation cannot be altered');const c=testManifest??=JSON.parse(readFileSync(continuationPath));assert.equal(c.baseCommit,'367a7c0bf5767bd8d42501135a8d2346e783245c');assert.deepEqual(Object.keys(c.operatorFiles),['tests/auth-compact.test.ts']);assert.deepEqual(c.sourceFiles,{});assert.deepEqual(c.newFiles,{});
 for(const[f,e]of Object.entries(c.operatorFiles)){const key=c.baseCommit+':'+f;if(!committed.has(key))committed.set(key,hash(execFileSync('git',['show',key],{maxBuffer:2**24})));assert.equal(committed.get(key),e.before,f+' committed help test predecessor');assert.equal(digest(f),reviewedRetainedPagesSourceHash(f,e.after),f+' unreviewed help test source');}
 assert.equal(digest(focusPath),focusSeal,'help focus continuation cannot be altered');const focus=focusManifest??=JSON.parse(readFileSync(focusPath));assert.equal(focus.baseCommit,'e7cccbab3e9a5b7cdb9763dfa2802d3aa7703315');assert.deepEqual(Object.keys(focus.sourceFiles),['apps/web/components/help-centre.module.css']);assert.deepEqual(focus.operatorFiles,{});assert.deepEqual(focus.newFiles,{});
 for(const[f,e]of Object.entries(focus.sourceFiles)){assert.equal(m.newFiles[f],e.before,f+' retained help focus predecessor');const key=focus.baseCommit+':'+f;if(!committed.has(key))committed.set(key,hash(execFileSync('git',['show',key],{maxBuffer:2**24})));assert.equal(committed.get(key),e.before,f+' committed help focus predecessor');}
 for(const[f,h]of Object.entries(m.newFiles))assert.equal(digest(f),focus.sourceFiles[f]?.after??h,f+' unreviewed help addition');
 unchanged({identities});if(scope)scope.verified=true;
 }
 const m=manifest,c=testManifest,focus=focusManifest,latest=scopeManifest.operatorFiles[file]?.after;
 const e=m.sourceFiles[file]??m.operatorFiles[file]??c.operatorFiles[file]??focus.sourceFiles[file];if(!e)return reviewedPublicChromeSourceHash(file,incoming);assert(incoming===e.before||incoming===e.after||(latest!==undefined&&incoming===latest),file+' unknown help baseline');return reviewedPublicChromeSourceHash(file,latest??e.after);
}
