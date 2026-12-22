import {withHomePolishVerificationScope} from './reviewed-home-polish-20261219-source.mjs';
import {withArchiveImmutableProof} from './reviewed-archive-verification-scope.mjs';
const immutableProof=Symbol('private reviewed-logo-surfaces-20261218-source.mjs');
import {reviewedSidebarInteractionSourceHash} from './reviewed-sidebar-interaction-20261220-source.mjs';
import {reviewedSidebarResizeSourceHash} from './reviewed-sidebar-resize-20261219-source.mjs';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const hash=b=>createHash('sha256').update(b).digest('hex'),seal='13eb57e4a69330c97b774f47d65ecd22138d4f48b6bcd68197d562532864e049',committed=new Map();
// Historical source guards call this leaf repeatedly. Cache content hashes only
// while inode/device, size and nanosecond modification/change timestamps agree.
// Writes, same-size edits, restored mtimes and atomic replacements invalidate it.
const snapshots=new Map();
const identity=s=>[s.dev,s.ino,s.size,s.mtimeNs,s.ctimeNs].join(':');
function currentHash(file){
 const before=identity(statSync(file,{bigint:true})),cached=snapshots.get(file);
 if(cached?.identity===before)return cached.hash;
 const digest=hash(readFileSync(file));
 assert.equal(identity(statSync(file,{bigint:true})),before,file+' changed during source verification');
 snapshots.set(file,{identity:before,hash:digest});return digest;
}
let manifest;
export async function reviewedLogoSurfaceSourceHash(file,incoming){return withHomePolishVerificationScope(()=>resolveReviewedLogoSurfaceSourceHash(file,incoming));}
async function resolveReviewedLogoSurfaceSourceHash(file,incoming){
 const path='docs/design-system/transparent-logo-20261218/source-changes.json';assert.equal(currentHash(path),seal,'logo surface manifest cannot be altered');const m=manifest??=JSON.parse(readFileSync(path));
 assert.deepEqual(Object.keys(m.sourceFiles),['apps/web/app/colours.css']);assert.deepEqual(Object.keys(m.operatorFiles),['scripts/lib/reviewed-colour-web-release-20261217-source.mjs','scripts/lib/reviewed-no-build-colours-20261217-source.mjs','tests/colour-acceptance-source.test.ts']);assert.deepEqual(m.newFiles,{});
 await withArchiveImmutableProof(immutableProof,async()=>{
 for(const[f,e]of Object.entries({...m.sourceFiles,...m.operatorFiles})){const key=m.baseCommit+':'+f;if(!committed.has(key))committed.set(key,hash(execFileSync('git',['show',key],{maxBuffer:2**24})));assert.equal(committed.get(key),e.before,f+' committed logo surface predecessor');assert.equal(currentHash(f),reviewedSidebarInteractionSourceHash(f,e.after),f+' unreviewed global colour addition / unreviewed colour acceptance source / unreviewed no-build colour source / unreviewed logo surface source');}
 });
 const e=m.sourceFiles[file]??m.operatorFiles[file];if(!e)return reviewedSidebarResizeSourceHash(file,incoming);assert(incoming===e.before||incoming===e.after,file+' unknown logo surface baseline');return reviewedSidebarInteractionSourceHash(file,e.after);
}
