import {withHomePolishVerificationScope} from './reviewed-home-polish-20261219-source.mjs';
import {withArchiveImmutableProof} from './reviewed-archive-verification-scope.mjs';
const immutableProof=Symbol('private reviewed-colour-web-release-20261217-source.mjs');
import {reviewedRetainedPagesSourceHash} from './reviewed-retained-pages-20261220-source.mjs';
import {reviewedLogoSurfaceSourceHash} from './reviewed-logo-surfaces-20261218-source.mjs';
import {reviewedNoBuildColourSourceHash} from './reviewed-no-build-colours-20261217-source.mjs';
import {reviewedColourCiRepairSourceHash} from './reviewed-colour-ci-repair-20261217-source.mjs';
import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import {execFileSync} from 'node:child_process';
const hash=b=>createHash('sha256').update(b).digest('hex');
const seal='32038868e60bbbf15032b98ce743c6fd4197da4d6a6d874db427d35f26a947e2';
const committed=new Map();
export async function reviewedColourWebReleaseSourceHash(file,incoming){return withHomePolishVerificationScope(()=>resolveReviewedColourWebReleaseSourceHash(file,incoming));}
async function resolveReviewedColourWebReleaseSourceHash(file,incoming){
 const raw=await readFile('docs/design-system/web-release-20261217/source-changes.json');assert.equal(hash(raw),seal,'colour web release manifest cannot be altered');const m=JSON.parse(raw);
 assert.deepEqual(Object.keys(m.sourceFiles),['apps/web/app/colours.css'],'unknown colour web release scope');
 await withArchiveImmutableProof(immutableProof,async()=>{
 for(const[f,e]of Object.entries({...m.sourceFiles,...m.operatorFiles})){const key=m.baseCommit+':'+f;if(!committed.has(key))committed.set(key,hash(execFileSync('git',['show',key],{maxBuffer:2**24})));assert.equal(committed.get(key),e.before,f+' committed colour web release predecessor');assert.equal(hash(await readFile(f)),await reviewedLogoSurfaceSourceHash(f,e.after),f+' unreviewed global colour addition / web release source');}
 });
 const e=m.sourceFiles[file];if(!e&&file==='tests/global-colours.test.ts')return reviewedNoBuildColourSourceHash(file,incoming);if(!e)return ['apps/mobile/app.config.js','scripts/lib/reviewed-global-colours-20261216-source.mjs'].includes(file)?reviewedColourCiRepairSourceHash(file,incoming):reviewedRetainedPagesSourceHash(file,incoming);assert(incoming===e.before||incoming===e.after,file+' unknown colour web release baseline');return reviewedLogoSurfaceSourceHash(file,e.after);
}
