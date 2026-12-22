import {withHomePolishVerificationScope} from './reviewed-home-polish-20261219-source.mjs';
import {withArchiveImmutableProof} from './reviewed-archive-verification-scope.mjs';
const immutableProof=Symbol('private reviewed-no-build-colours-20261217-source.mjs');
import {reviewedLogoSurfaceSourceHash} from './reviewed-logo-surfaces-20261218-source.mjs';
import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import {execFileSync} from 'node:child_process';
const hash=b=>createHash('sha256').update(b).digest('hex'),seal='cfdb5b292a8007285b96873be025145a400155b3f1b25edb8f6d4c14ef9968a3',committed=new Map();
export async function reviewedNoBuildColourSourceHash(file,incoming){return withHomePolishVerificationScope(()=>resolveReviewedNoBuildColourSourceHash(file,incoming));}
async function resolveReviewedNoBuildColourSourceHash(file,incoming){
 const raw=await readFile('docs/design-system/no-build-followup-20261217/source-changes.json');assert.equal(hash(raw),seal,'no-build colour manifest cannot be altered');const m=JSON.parse(raw);assert.deepEqual(Object.keys(m.sourceFiles),['apps/web/components/aurora-chart.tsx']);assert.deepEqual(Object.keys(m.operatorFiles),['scripts/lib/reviewed-global-colours-20261216-source.mjs','scripts/lib/reviewed-colour-web-release-20261217-source.mjs','scripts/lib/reviewed-colour-ci-repair-20261217-source.mjs','scripts/lib/reviewed-ci-scheduling-20261217-source.mjs','tests/global-colours.test.ts']);assert.deepEqual(m.newFiles,{});
 await withArchiveImmutableProof(immutableProof,async()=>{
 for(const[f,e]of Object.entries({...m.sourceFiles,...m.operatorFiles})){const key=m.baseCommit+':'+f;if(!committed.has(key))committed.set(key,hash(execFileSync('git',['show',key],{maxBuffer:2**24})));assert.equal(committed.get(key),e.before,f+' committed no-build predecessor');assert.equal(hash(await readFile(f)),await reviewedLogoSurfaceSourceHash(f,e.after),f+' unreviewed colour acceptance source / unreviewed no-build colour source');}
 });
 const e=m.sourceFiles[file]??m.operatorFiles[file];if(!e)return incoming;assert(incoming===e.before||incoming===e.after,file+' unknown no-build colour baseline');return reviewedLogoSurfaceSourceHash(file,e.after);
}
