import {nativeRemediesPreservesHistoricalFile} from './reviewed-native-remedies-20261222-source.mjs';
import {assertReviewedNoBuildPartials,noBuildPartialsProofFiles,withNoBuildPartialsVerificationScope,reviewedNoBuildPartialsSourceHash,noBuildPartialsPredecessorHash,reviewedNoBuildPartialsPredecessorSource} from './reviewed-no-build-partials-20261222-source.mjs';
import assert from 'node:assert/strict';
import {readFileSync,statSync,lstatSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {AsyncLocalStorage} from 'node:async_hooks';
import {dirname} from 'node:path';
const path='docs/design-system/retained-pages-contrast-20261220/source-changes.json',seal='5b08061f760f15153f6da44c079b1da0c202e16e4708144c211128de2adb15c0';
const hash=b=>createHash('sha256').update(b).digest('hex'),snapshots=new Map(),committed=new Map(),scopes=new AsyncLocalStorage();
const proofExecutions=new AsyncLocalStorage();
const stamp=f=>{try{const s=lstatSync(f,{bigint:true});assert(s.isFile()&&!s.isSymbolicLink(),f+' must be a regular reviewed file');return [s.dev,s.ino,s.size,s.mtimeNs,s.ctimeNs].join(':');}catch(e){if(e.code==='ENOENT'){const s=statSync(dirname(f),{bigint:true});return 'absent:'+ [s.dev,s.ino,s.size,s.mtimeNs,s.ctimeNs].join(':');}throw e;}};
function digest(f){const identity=stamp(f);assert(!identity.startsWith('absent:'),f+' missing reviewed source');const old=snapshots.get(f);if(old?.identity===identity)return old.hash;const value=hash(readFileSync(f));assert.equal(stamp(f),identity,f+' changed during verification');snapshots.set(f,{identity,hash:value});return value;}
const diagnostic=' unreviewed retained-page source / unreviewed global colour addition / unreviewed global colour source / unreviewed colour acceptance source / unreviewed homepage source / unreviewed commerce addition / unreviewed no-build source / unreviewed help source / unreviewed public chrome source';
const rootPath='scripts/lib/reviewed-retained-pages-20261220-source.mjs',rootCommit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const rootHash=()=>{const key=rootCommit+':'+rootPath;if(!committed.has(key))committed.set(key,hash(execFileSync('git',['show',key],{maxBuffer:2**24})));return committed.get(key);};
let manifest;
export function retainedPagesProofFiles(){const m=readManifest();return [...new Set([path,'scripts/lib/reviewed-retained-pages-20261220-source.mjs',...Object.keys(m.files),...noBuildPartialsProofFiles()])];}
function readManifest(){assert.equal(digest(path),seal,'retained pages manifest cannot be altered');return manifest??=JSON.parse(readFileSync(path));}
function close(scope){for(const[f,s]of [...(scope.identities??[]),...(scope.extraIdentities??[])])assert.equal(stamp(f),s,f+' changed during verification scope');}
export async function withRetainedPagesVerificationScope(run){const existing=scopes.getStore();if(existing){assert(!existing.closed,'verification scope already closed');return run();}const scope={verified:false,identities:null,proofs:new Set(),pendingProofs:new Map(),extraIdentities:new Map(),closed:false};return withNoBuildPartialsVerificationScope(()=>scopes.run(scope,async()=>{try{return await run();}finally{try{assert.equal(scope.pendingProofs.size,0,'verification scope has unfinished asynchronous proofs');close(scope);}finally{scope.closed=true;}}}));}
export function assertReviewedRetainedPages(){
 const scope=scopes.getStore();assert(!scope?.closed,'verification scope already closed');if(scope?.verified)return;
 assert.equal(digest(rootPath),rootHash(),'retained-page reviewer differs from checked-out commit');
 const m=readManifest();assert.equal(m.baseCommit,'14f2c4fd36ff100dd665bb289f53d68381989a64');assert.equal(m.version,1);
 const identities=retainedPagesProofFiles().map(f=>[f,stamp(f)]);if(scope)scope.identities=identities;
 assertReviewedNoBuildPartials();
 for(const[f,e]of Object.entries(m.files)){
  const key=m.baseCommit+':'+f;
  if(!committed.has(key)){if(e.before===null){assert.equal(execFileSync('git',['ls-tree',m.baseCommit,'--',f],{encoding:'utf8'}),'',f+' addition must not exist in predecessor');committed.set(key,null);}else committed.set(key,hash(execFileSync('git',['show',key],{maxBuffer:2**24})));}
  assert.equal(committed.get(key),e.before,f+' committed retained-page predecessor');
  const expected=reviewedNoBuildPartialsSourceHash(f,e.after);
  if(expected===null)assert(stamp(f).startsWith('absent:'),f+' reviewed removal must remain absent');else assert.equal(digest(f),expected,f+diagnostic);
 }
 close({identities});if(scope)scope.verified=true;
}
export function reviewedRetainedPagesSourceHash(file,incoming){assertReviewedRetainedPages();const e=manifest.files[file];if(!e)return reviewedNoBuildPartialsSourceHash(file,incoming);const latest=reviewedNoBuildPartialsSourceHash(file,e.after);assert(incoming===e.before||incoming===e.after||incoming===latest,file+' unknown retained-page baseline');return latest;}
// Reverse only an already resolved proof result for older historical witnesses.
export function retainedPredecessorHash(file,incoming){assertReviewedRetainedPages();const prior=noBuildPartialsPredecessorHash(file,incoming),e=manifest.files[file];return e&&e.after===prior?e.before:prior;}
// Historical structural assertions still run on their exact committed predecessor;
// the complete current file must first pass the independently sealed continuation.
export function reviewedRetainedPredecessorSource(file,current){const actual=hash(current);assert.equal(reviewedRetainedPagesSourceHash(file,retainedPredecessorHash(file,actual)),actual,file+' current continuation');const e=manifest.files[file];return e?.before?execFileSync('git',['show',manifest.baseCommit+':'+file],{encoding:'utf8',maxBuffer:2**24}):reviewedNoBuildPartialsPredecessorSource(file,current);}

export function assertRetainedRemoval(file){assertReviewedRetainedPages();const e=manifest.files[file];assert(e?.before&&e.after===null,file+' missing path has no approved exact removal');return true;}

// Preserve the historical zero-diff assertion at its own predecessor. A current
// difference is accepted only when the exact new continuation is verified AND
// its committed predecessor is byte-identical to that historical protected file.
export function retainedUnreviewedChangedPaths(base,paths){
 assertReviewedRetainedPages();
 return execFileSync('git',['diff','--name-only',base,'--',...paths],{encoding:'utf8'}).trim().split('\n').filter(Boolean).filter(file=>{
  const e=manifest.files[file];if(!e?.before||e.after===null)return !nativeRemediesPreservesHistoricalFile(file,base);
  const before=hash(execFileSync('git',['show',base+':'+file],{maxBuffer:2**24}));
  return before!==e.before;
 });
}

// A missing current file is a value only for an exact, independently verified
// removal. All other missing paths and unreviewed source still fail closed.
export function retainedCurrentFileHash(file){if(stamp(file).startsWith('absent:')){assertRetainedRemoval(file);return null;}return digest(file);}

// Keys are private Symbols owned by the leaf verifier, never exported strings.
// Only the repeated immutable leaf audit is reused. Each caller still validates
// its incoming history; all first-seen proof identities close at resolution exit.
export function withRetainedResolutionProof(token,files,verify){
 assert.equal(typeof token,'symbol','proof key must be a private Symbol');
 const scope=scopes.getStore();if(!scope)return verify();assert(!scope.closed,'verification scope already closed');
 if(scope.proofs.has(token))return;
 const paths=typeof files==='function'?files():files;
 const identities=paths.map(file=>[file,stamp(file)]);
 for(const[file,identity]of identities){if(scope.extraIdentities.has(file))assert.equal(identity,scope.extraIdentities.get(file),file+' changed during verification scope');else scope.extraIdentities.set(file,identity);}
 const result=verify();assert(!result||typeof result.then!=='function','leaf proof must complete synchronously');close({identities});scope.proofs.add(token);return result;
}

// Async immutable audits use the same private-key and first-seen boundary rules.
// Reuse is confined to one live resolution; every caller still checks its input.
export async function withRetainedAsyncResolutionProof(token,files,verify){
 assert.equal(typeof token,'symbol','proof key must be a private Symbol');
 const scope=scopes.getStore();if(!scope)return verify();assert(!scope.closed,'verification scope already closed');
 assert(!proofExecutions.getStore()?.has(token),'recursive immutable proof dependency');
 if(scope.proofs.has(token))return;if(scope.pendingProofs.has(token))return scope.pendingProofs.get(token);
 const paths=typeof files==='function'?files():files;
 const identities=paths.map(file=>[file,stamp(file)]);
 for(const[file,identity]of identities){if(scope.extraIdentities.has(file))assert.equal(identity,scope.extraIdentities.get(file),file+' changed during verification scope');else scope.extraIdentities.set(file,identity);}
 const owners=new Set(proofExecutions.getStore()??[]);owners.add(token);
 const pending=Promise.resolve().then(()=>proofExecutions.run(owners,verify)).then(()=>{assert(!scope.closed,'verification scope already closed');close({identities});scope.proofs.add(token);});
 scope.pendingProofs.set(token,pending);
 try{return await pending;}finally{scope.pendingProofs.delete(token);}
}
