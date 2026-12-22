import assert from 'node:assert/strict';
import {AsyncLocalStorage} from 'node:async_hooks';
import {execFileSync} from 'node:child_process';
import {withHomePolishVerificationScope} from './reviewed-home-polish-20261219-source.mjs';
import {withRetainedResolutionProof,withRetainedAsyncResolutionProof} from './reviewed-retained-pages-20261220-source.mjs';
import {assertReviewedNoBuildPartials} from './reviewed-no-build-partials-20261222-source.mjs';
const archives=new AsyncLocalStorage(),inventoryProof=Symbol('private operation proof inventory');
// Every current tracked proof source/document is included, not just archive files.
// Inventory is fresh per operation. Unexpected index kinds/stages fail closed.
function proofInputs(){
 const records=execFileSync('git',['ls-files','--stage','-z'],{encoding:'utf8',maxBuffer:2**25}).split('\0').filter(Boolean);
 return records.map(record=>{const tab=record.indexOf('\t');assert(tab>0,'invalid proof inventory entry');assert.match(record.slice(0,tab),/^100(?:644|755) [0-9a-f]+ 0$/,'unreviewed proof inventory kind or stage');return record.slice(tab+1);});
}
// One archive/authority-set operation, never a process or test-lifetime proof.
// Original byte/history/count assertions stay in callers. All first-seen inputs
// also close at operation exit, including inputs checked before a later edit.
export function withArchiveVerificationScope(files,run){
 assert(Array.isArray(files)&&files.length>0,'archive scope requires explicit input paths');
 assert(files.every(f=>typeof f==='string'&&f.length>0),'archive scope input path is invalid');
 const inputs=[...new Set(files)],proof=Symbol('private archive input boundary');
 return withHomePolishVerificationScope(async()=>{
  const parent=archives.getStore();assert(!parent?.closed,'archive verification scope already closed');assertReviewedNoBuildPartials();
  withRetainedResolutionProof(proof,inputs,()=>{});
  if(parent)return await run();
  const scope={closed:false};return archives.run(scope,async()=>{try{return await run();}finally{scope.closed=true;}});
 });
}
export function withArchiveImmutableProof(token,verify){
 assert.equal(typeof token,'symbol','proof key must be a private Symbol');
 const scope=archives.getStore();assert(!scope?.closed,'archive verification scope already closed');
 // In an existing source resolution, inventory is captured once. With no live
 // resolution the retained APIs execute the original audit without caching.
 withRetainedResolutionProof(inventoryProof,proofInputs,()=>{});
 return withRetainedAsyncResolutionProof(token,[],verify);
}
