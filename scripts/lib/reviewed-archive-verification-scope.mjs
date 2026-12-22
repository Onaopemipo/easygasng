import assert from 'node:assert/strict';
import {withHomePolishVerificationScope} from './reviewed-home-polish-20261219-source.mjs';
import {withRetainedResolutionProof} from './reviewed-retained-pages-20261220-source.mjs';
import {assertReviewedNoBuildPartials} from './reviewed-no-build-partials-20261222-source.mjs';
// One archive/authority-set operation, never a process or test-lifetime proof.
// Callers retain every original byte, history, count and negative assertion.
// First-seen identities for ALL inputs also close at the operation boundary,
// including inputs already checked before a later asynchronous edit/restore.
export function withArchiveVerificationScope(files,run){
 assert(Array.isArray(files)&&files.length>0,'archive scope requires explicit input paths');
 assert(files.every(f=>typeof f==='string'&&f.length>0),'archive scope input path is invalid');
 const inputs=[...new Set(files)],proof=Symbol('private archive input boundary');
 return withHomePolishVerificationScope(async()=>{
  assertReviewedNoBuildPartials();
  withRetainedResolutionProof(proof,inputs,()=>{});
  return await run();
 });
}
