import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {AsyncLocalStorage} from 'node:async_hooks';
const hash=b=>createHash('sha256').update(b).digest('hex'),seal='0eaee7a6d282fc0f38275762f461c40748f0ea454d29b073be98a0b4baba809e',continuationSeal='baffdfe64b29b27441d228f9dc91ebf562c5c8d79c8d5db199672b3cfc501782',committed=new Map(),snapshots=new Map(),scopes=new AsyncLocalStorage();
const identity=s=>[s.dev,s.ino,s.size,s.mtimeNs,s.ctimeNs].join(':');
const stamp=file=>identity(statSync(file,{bigint:true}));
const diagnostic=' unreviewed homepage source / unreviewed commerce addition / unreviewed global colour source / unreviewed colour acceptance source';
function currentHash(file){const before=stamp(file),cached=snapshots.get(file);if(cached?.identity===before)return cached.hash;const digest=hash(readFileSync(file));assert.equal(stamp(file),before,file+' changed during verification');snapshots.set(file,{identity:before,hash:digest});return digest;}
function predecessor(base,file){const key=base+':'+file;if(!committed.has(key))committed.set(key,hash(execFileSync('git',['show',key],{maxBuffer:2**24})));return committed.get(key);}
function unchanged(scope){for(const[f,s]of scope.identities??[])assert.equal(stamp(f),s,f+diagnostic+' (changed during verification scope)');}
// The scope belongs to one async resolution, never to a test or process lifetime.
// Every source/history assertion still runs. Only repeated full leaf audits within
// that same resolution reuse a proof; a final identity check closes the boundary.
export async function withHomePolishVerificationScope(run){
 if(scopes.getStore())return run();
 const scope={verified:false,identities:null};
 return scopes.run(scope,async()=>{try{return await run();}finally{unchanged(scope);}});
}
let manifest,continuation;
export async function reviewedHomePolishSourceHash(file,incoming){
 const path='docs/design-system/home-polish-20261219/source-changes.json',nextPath='docs/design-system/home-polish-20261219/ci-source-continuation.json',scope=scopes.getStore();
 if(!scope?.verified){
  assert.equal(currentHash(path),seal,'homepage manifest cannot be altered');const m=manifest??=JSON.parse(readFileSync(path));
  assert.equal(currentHash(nextPath),continuationSeal,'homepage CI continuation manifest cannot be altered');const next=continuation??=JSON.parse(readFileSync(nextPath));
  assert.deepEqual(Object.keys(m.sourceFiles),["apps/web/app/commerce.css", "apps/web/components/site.tsx"]);assert.deepEqual(Object.keys(m.operatorFiles),["scripts/lib/reviewed-global-colours-20261216-source.mjs", "scripts/lib/reviewed-commerce-20261219-source.mjs", "tests/commerce-design.test.ts", "tests/global-colours.test.ts", "tests/auth-compact.test.ts"]);assert.deepEqual(Object.keys(m.newFiles),["apps/web/components/home-products-carousel.tsx", "apps/web/lib/home-products-rotation.ts"]);
  assert.equal(next.baseCommit,'621694421b117dac4a16e541af1f688f3e7b4d81');assert.deepEqual(Object.keys(next.operatorFiles),['scripts/lib/reviewed-global-colours-20261216-source.mjs']);assert.deepEqual(next.sourceFiles,{});assert.deepEqual(next.newFiles,{});
  const identities=[...new Set([path,nextPath,...Object.keys(m.sourceFiles),...Object.keys(m.operatorFiles),...Object.keys(m.newFiles)])].map(f=>[f,stamp(f)]);
  if(scope)scope.identities=identities;
  for(const[f,e]of Object.entries({...m.sourceFiles,...m.operatorFiles})){assert.equal(predecessor(m.baseCommit,f),e.before,f+' committed homepage predecessor');const n=next.operatorFiles[f];if(n){assert.equal(n.before,e.after,f+' retained homepage operator boundary');assert.equal(predecessor(next.baseCommit,f),n.before,f+' committed CI operator predecessor');}assert.equal(currentHash(f),n?.after??e.after,f+diagnostic);}
  for(const[f,h]of Object.entries(m.newFiles))assert.equal(currentHash(f),h,f+' unreviewed homepage addition');
  unchanged({identities});if(scope)scope.verified=true;
 }
 const e=manifest.sourceFiles[file]??manifest.operatorFiles[file];if(!e)return incoming;const latest=continuation.operatorFiles[file]?.after??e.after;assert(incoming===e.before||incoming===e.after||incoming===latest,file+' unknown homepage baseline');return latest;
}
