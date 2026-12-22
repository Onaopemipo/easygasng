import {withHomePolishVerificationScope} from './reviewed-home-polish-20261219-source.mjs';
import {withArchiveImmutableProof} from './reviewed-archive-verification-scope.mjs';
const immutableProof=Symbol('private reviewed-ci-scheduling-20261217-source.mjs');
import {reviewedNoBuildColourSourceHash} from './reviewed-no-build-colours-20261217-source.mjs';
import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import {execFileSync} from 'node:child_process';
const hash=b=>createHash('sha256').update(b).digest('hex'),seal='006f9af2b216fdf248e8b1de29d71516534a05312faeaf1183113da909bdb41d',committed=new Map();
export async function reviewedCiSchedulingSourceHash(file,incoming){return withHomePolishVerificationScope(()=>resolveReviewedCiSchedulingSourceHash(file,incoming));}
async function resolveReviewedCiSchedulingSourceHash(file,incoming){
 const raw=await readFile('docs/design-system/web-release-20261217/ci-scheduling-source.json');assert.equal(hash(raw),seal,'CI scheduling manifest cannot be altered');const m=JSON.parse(raw);assert.deepEqual(Object.keys(m.sourceFiles),[]);assert.deepEqual(Object.keys(m.operatorFiles),['.github/workflows/release-validation.yml','scripts/lib/reviewed-colour-ci-repair-20261217-source.mjs','tests/colour-ci-repair.test.ts']);
 await withArchiveImmutableProof(immutableProof,async()=>{
 for(const[f,e]of Object.entries(m.operatorFiles)){const key=m.baseCommit+':'+f;if(!committed.has(key))committed.set(key,hash(execFileSync('git',['show',key],{maxBuffer:2**24})));assert.equal(committed.get(key),e.before,f+' committed CI scheduling predecessor');assert.equal(hash(await readFile(f)),f==='scripts/lib/reviewed-colour-ci-repair-20261217-source.mjs'?await reviewedNoBuildColourSourceHash(f,e.after):e.after,f+' unreviewed colour acceptance source / CI scheduling source');}
 });
 const e=m.operatorFiles[file];if(!e)return incoming;assert(incoming===e.before||incoming===e.after,file+' unknown CI scheduling baseline');return file==='scripts/lib/reviewed-colour-ci-repair-20261217-source.mjs'?reviewedNoBuildColourSourceHash(file,e.after):e.after;
}
