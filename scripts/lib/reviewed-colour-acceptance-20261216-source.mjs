import {withHomePolishVerificationScope} from './reviewed-home-polish-20261219-source.mjs';
import {withArchiveImmutableProof} from './reviewed-archive-verification-scope.mjs';
const immutableProof=Symbol('private reviewed-colour-acceptance-20261216-source.mjs');
import {reviewedSidebarResizeSourceHash} from './reviewed-sidebar-resize-20261219-source.mjs';
import {reviewedColourWebReleaseSourceHash} from './reviewed-colour-web-release-20261217-source.mjs';
import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import {execFileSync} from 'node:child_process';
const hash=b=>createHash('sha256').update(b).digest('hex');
const seal='d8b0c4d3fa0fc9ae4369b8d7617b5c9069f44ff2204440dd657a04b7c13b32b8';
const committed=new Map();
function predecessor(base,file){const key=base+':'+file;if(!committed.has(key))committed.set(key,hash(execFileSync('git',['show',key],{maxBuffer:2**24})));return committed.get(key);}
export async function reviewedColourAcceptanceSourceHash(file,incoming){return withHomePolishVerificationScope(()=>resolveReviewedColourAcceptanceSourceHash(file,incoming));}
async function resolveReviewedColourAcceptanceSourceHash(file,incoming){
 const raw=await readFile('docs/design-system/completion-followup/source-changes.json');assert.equal(hash(raw),seal,'colour acceptance manifest cannot be altered');const m=JSON.parse(raw);
 assert.deepEqual(Object.keys(m.sourceFiles).sort(),["apps/mobile/CustomerHome.tsx", "apps/mobile/app.config.js", "apps/mobile/package-lock.json", "apps/mobile/package.json", "apps/mobile/theme.tsx", "apps/web/app/colours.css", "apps/web/components/refill-profiles.module.css"],'unknown colour acceptance scope');
 await withArchiveImmutableProof(immutableProof,async()=>{
 for(const[f,e]of Object.entries({...m.sourceFiles,...m.operatorFiles})){assert.equal(predecessor(m.baseCommit,f),e.before,f+' committed colour acceptance predecessor');assert.equal(hash(await readFile(f)),await reviewedColourWebReleaseSourceHash(f,e.after),f+(f==='apps/web/app/colours.css'?' unreviewed global colour addition':' unreviewed colour acceptance source'));}
 });
 const e=m.sourceFiles[file];if(!e)return reviewedSidebarResizeSourceHash(file,incoming);assert(incoming===e.before||incoming===e.after,file+' unknown colour acceptance baseline');return reviewedColourWebReleaseSourceHash(file,e.after);
}
