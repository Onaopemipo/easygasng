import {withArchiveImmutableProof} from './reviewed-archive-verification-scope.mjs';
import {reviewedHomePolishSourceHash,withHomePolishVerificationScope} from './reviewed-home-polish-20261219-source.mjs';
import {reviewedNoBuildColourSourceHash} from './reviewed-no-build-colours-20261217-source.mjs';
import {reviewedColourAcceptanceSourceHash} from './reviewed-colour-acceptance-20261216-source.mjs';
import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import {execFileSync} from 'node:child_process';
const hash=b=>createHash('sha256').update(b).digest('hex');
const additionsProof=Symbol('private global colour additions');
const seal='26300b9de1a7e84e0a5ddcffc64b04b09d14c2d981fc76552ea551931c4cd9ea';
export async function reviewedGlobalColourSourceHash(file,incoming){return withHomePolishVerificationScope(()=>resolveGlobalColourSourceHash(file,incoming));}
async function resolveGlobalColourSourceHash(file,incoming){
 const raw=await readFile('docs/design-system/source-changes.json');assert.equal(hash(raw),seal,'global colour manifest cannot be altered');
 const m=JSON.parse(raw);await withArchiveImmutableProof(additionsProof,async()=>{for(const[f,h]of Object.entries(m.newFiles))assert.equal(hash(await readFile(f)),await reviewedColourAcceptanceSourceHash(f,h),f+' unreviewed global colour addition');});
 const e=m.sourceFiles[file];if(!e){if(m.newFiles[file]){const latest=await reviewedColourAcceptanceSourceHash(file,m.newFiles[file]);assert(incoming==null||incoming===m.newFiles[file]||incoming===latest,file+' unknown global colour addition');return latest;}return ['apps/mobile/package.json','apps/mobile/package-lock.json','apps/mobile/app.config.js'].includes(file)?reviewedColourAcceptanceSourceHash(file,incoming):reviewedHomePolishSourceHash(file,incoming);}
 assert(incoming===e.before||incoming===e.after,file+' unknown global colour baseline');
 assert.equal(hash(execFileSync('git',['show',m.baseCommit+':'+file],{maxBuffer:2**24})),e.before,file+' committed global colour predecessor');
 const reviewed=await reviewedColourAcceptanceSourceHash(file,e.after),latest=file==='apps/web/components/aurora-chart.tsx'?await reviewedNoBuildColourSourceHash(file,reviewed):reviewed;assert.equal(hash(await readFile(file)),latest,file+' unreviewed global colour source');return latest;
}
