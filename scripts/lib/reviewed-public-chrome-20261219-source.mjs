import {withRetainedResolutionProof,reviewedRetainedPagesSourceHash} from './reviewed-retained-pages-20261220-source.mjs';
import {assertReviewedSidebarInteraction,reviewedSidebarInteractionSourceHash,sidebarInteractionProofFiles} from './reviewed-sidebar-interaction-20261220-source.mjs';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const path='docs/design-system/public-chrome-20261219/source-changes.json',seal='f9d8ad163718be0949894677f1a50d280de8dac92bc19e1e38d6bc06ad685a36',hash=b=>createHash('sha256').update(b).digest('hex'),snapshots=new Map(),committed=new Map();
const stamp=f=>{const s=statSync(f,{bigint:true});return [s.dev,s.ino,s.size,s.mtimeNs,s.ctimeNs].join(':');};
function digest(f){const identity=stamp(f),old=snapshots.get(f);if(old?.identity===identity)return old.hash;const value=hash(readFileSync(f));assert.equal(stamp(f),identity,f+' changed during public chrome verification');snapshots.set(f,{identity,hash:value});return value;}
let manifest,clearanceManifest;
const clearancePath="docs/design-system/public-chrome-20261219/sticky-clearance-continuation.json",clearanceSeal="bbe694edcb8c2f6ad94f4b7dc400b0af451d0d368985c66bd749c775c074aaf9";
export const publicChromeProofFiles=Object.freeze([...sidebarInteractionProofFiles,path,"docs/design-system/public-chrome-20261219/sticky-clearance-continuation.json",'scripts/lib/reviewed-public-chrome-20261219-source.mjs','tests/help-source-scope.test.ts','apps/web/components/public-header.tsx','apps/web/components/public-scroll-controls.tsx','apps/web/components/public-scroll-controls.css']);
const leafProof=Symbol('PublicChrome');
export function assertReviewedPublicChrome(){return withRetainedResolutionProof(leafProof,publicChromeProofFiles,verifyPublicChrome);}
function verifyPublicChrome(){
 assertReviewedSidebarInteraction();
 assert.equal(digest(path),seal,'public chrome manifest cannot be altered');const m=manifest??=JSON.parse(readFileSync(path));
 assert.equal(m.baseCommit,'12fe2dd5cf4907eb13a9109d95df8cea918925e2');assert.deepEqual(Object.keys(m.sourceFiles),['apps/web/components/public-header.tsx']);assert.deepEqual(Object.keys(m.operatorFiles),['scripts/lib/reviewed-home-polish-20261219-source.mjs','scripts/lib/reviewed-help-centre-20261219-source.mjs','tests/help-source-scope.test.ts']);assert.deepEqual(Object.keys(m.newFiles),['apps/web/components/public-scroll-controls.tsx','apps/web/components/public-scroll-controls.css']);
 for(const[f,e]of Object.entries({...m.sourceFiles,...m.operatorFiles})){const key=m.baseCommit+':'+f;if(!committed.has(key))committed.set(key,hash(execFileSync('git',['show',key],{maxBuffer:2**24})));assert.equal(committed.get(key),e.before,f+' committed public chrome predecessor');assert.equal(digest(f),reviewedRetainedPagesSourceHash(f,e.after),f+' unreviewed public chrome source / unreviewed homepage source / unreviewed help source');}
 assert.equal(digest(clearancePath),clearanceSeal,'public chrome clearance continuation cannot be altered');const next=clearanceManifest??=JSON.parse(readFileSync(clearancePath));assert.equal(next.baseCommit,'8e4ef8a2e6a0c53053c59fca1c9b11dea30456df');assert.deepEqual(Object.keys(next.sourceFiles),['apps/web/components/public-scroll-controls.css']);assert.deepEqual(next.operatorFiles,{});assert.deepEqual(next.newFiles,{});
 for(const[f,e]of Object.entries(next.sourceFiles)){assert.equal(m.newFiles[f],e.before,f+' retained public chrome clearance predecessor');const key=next.baseCommit+':'+f;if(!committed.has(key))committed.set(key,hash(execFileSync('git',['show',key],{maxBuffer:2**24})));assert.equal(committed.get(key),e.before,f+' committed clearance predecessor');}
 for(const[f,h]of Object.entries(m.newFiles))assert.equal(digest(f),next.sourceFiles[f]?.after??h,f+' unreviewed public chrome addition');
}
export function reviewedPublicChromeSourceHash(file,incoming){
 assertReviewedPublicChrome();const e=manifest.sourceFiles[file]??manifest.operatorFiles[file];if(!e)return reviewedSidebarInteractionSourceHash(file,incoming);
 assert(incoming===e.before||incoming===e.after,file+' unknown public chrome baseline');return reviewedRetainedPagesSourceHash(file,e.after);
}
