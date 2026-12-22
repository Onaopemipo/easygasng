import {withRetainedResolutionProof,reviewedRetainedPagesSourceHash,retainedPagesProofFiles} from './reviewed-retained-pages-20261220-source.mjs';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const path='docs/design-system/sidebar-menu-contrast-20261220/source-changes.json',seal='0371c68883a78c0628924892f8b7b98341da9c2fc03d10ec62a5a382516df22f',hash=b=>createHash('sha256').update(b).digest('hex'),snapshots=new Map(),committed=new Map();
const stamp=f=>{const s=statSync(f,{bigint:true});return [s.dev,s.ino,s.size,s.mtimeNs,s.ctimeNs].join(':');};
function digest(f){const before=stamp(f),old=snapshots.get(f);if(old?.identity===before)return old.hash;const value=hash(readFileSync(f));assert.equal(stamp(f),before,f+' changed during sidebar interaction verification');snapshots.set(f,{identity:before,hash:value});return value;}
let manifest;
export const sidebarInteractionProofFiles=Object.freeze([...retainedPagesProofFiles(),path,'scripts/lib/reviewed-sidebar-interaction-20261220-source.mjs','apps/web/app/colours.css','scripts/lib/reviewed-logo-surfaces-20261218-source.mjs','scripts/lib/reviewed-public-chrome-20261219-source.mjs']);
const leafProof=Symbol('SidebarInteraction');
export function assertReviewedSidebarInteraction(){return withRetainedResolutionProof(leafProof,sidebarInteractionProofFiles,verifySidebarInteraction);}
function verifySidebarInteraction(){
 assert.equal(digest(path),seal,'sidebar interaction manifest cannot be altered');const m=manifest??=JSON.parse(readFileSync(path));
 assert.equal(m.baseCommit,'184c0526928ec5fe86673113bc0c580aac79188a');assert.deepEqual(Object.keys(m.sourceFiles),['apps/web/app/colours.css']);assert.deepEqual(Object.keys(m.operatorFiles),['scripts/lib/reviewed-logo-surfaces-20261218-source.mjs','scripts/lib/reviewed-public-chrome-20261219-source.mjs']);assert.deepEqual(m.newFiles,{});
 for(const[f,e]of Object.entries({...m.sourceFiles,...m.operatorFiles})){const key=m.baseCommit+':'+f;if(!committed.has(key))committed.set(key,hash(execFileSync('git',['show',key],{maxBuffer:2**24})));assert.equal(committed.get(key),e.before,f+' committed sidebar interaction predecessor');assert.equal(digest(f),reviewedRetainedPagesSourceHash(f,e.after),f+' unreviewed global colour addition / unreviewed global colour source / unreviewed colour acceptance source / unreviewed sidebar interaction source');}
}
export function reviewedSidebarInteractionSourceHash(file,incoming){
 assertReviewedSidebarInteraction();const e=manifest.sourceFiles[file]??manifest.operatorFiles[file];if(!e)return reviewedRetainedPagesSourceHash(file,incoming);
 assert(incoming===e.before||incoming===e.after,file+' unknown sidebar interaction baseline');return reviewedRetainedPagesSourceHash(file,e.after);
}
