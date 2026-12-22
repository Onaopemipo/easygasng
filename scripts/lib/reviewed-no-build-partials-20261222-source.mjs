import {assertReviewedNativeRemedies,nativeRemediesProofFiles,reviewedNativeRemediesSourceHash,nativeRemediesPredecessorHash,reviewedNativeRemediesPredecessorSource} from './reviewed-native-remedies-20261222-source.mjs';
import assert from 'node:assert/strict';
import {readFileSync,lstatSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {AsyncLocalStorage} from 'node:async_hooks';
const path='docs/design-system/no-build-partials-20261222/source-changes.json',seal='6283f0f7cc1e15bdbd302f89ee398eb98b718941b9ca8346ef6b1e0dd43798bf';
const root='scripts/lib/reviewed-no-build-partials-20261222-source.mjs';
const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const hash=b=>createHash('sha256').update(b).digest('hex'),snapshots=new Map(),committed=new Map(),scopes=new AsyncLocalStorage();
const stamp=f=>{const s=lstatSync(f,{bigint:true});assert(s.isFile()&&!s.isSymbolicLink(),f+' must be a regular reviewed file');return[s.dev,s.ino,s.size,s.mtimeNs,s.ctimeNs].join(':');};
function digest(f){const identity=stamp(f),prior=snapshots.get(f);if(prior?.identity===identity)return prior.hash;const value=hash(readFileSync(f));assert.equal(stamp(f),identity,f+' changed during verification');snapshots.set(f,{identity,hash:value});return value;}
function original(commit,file,absent=false){const key=commit+':'+file;if(!committed.has(key)){if(absent){assert.equal(execFileSync('git',['ls-tree',commit,'--',file],{encoding:'utf8'}),'',file+' unreviewed addition predecessor');committed.set(key,null);}else committed.set(key,hash(execFileSync('git',['show',key],{maxBuffer:2**24})));}return committed.get(key);}
let manifest;
function readManifest(){assert.equal(digest(path),seal,'NB22 source manifest cannot be altered');return manifest??=JSON.parse(readFileSync(path));}
export function noBuildPartialsProofFiles(){return[path,root,...Object.keys(readManifest().files),...nativeRemediesProofFiles()];}
function close(scope){for(const[f,s]of scope.identities??[])assert.equal(stamp(f),s,f+' changed during verification scope');}
export async function withNoBuildPartialsVerificationScope(run){const current=scopes.getStore();if(current){assert(!current.closed,'NB22 verification scope already closed');return run();}const scope={verified:false,identities:null,closed:false};return scopes.run(scope,async()=>{try{return await run();}finally{try{close(scope);}finally{scope.closed=true;}}});}
export function assertReviewedNoBuildPartials(){
 const scope=scopes.getStore();assert(!scope?.closed,'NB22 verification scope already closed');if(scope?.verified)return;
 assert.equal(digest(root),original(head,root),'NB22 reviewer differs from checked-out commit');
 assertReviewedNativeRemedies();
 const m=readManifest();assert.equal(m.version,1);assert.equal(m.baseCommit,'5e02bf47260c2a33cd7d503daa7aa2c1d75ae7ff');
 const identities=noBuildPartialsProofFiles().map(f=>[f,stamp(f)]);if(scope)scope.identities=identities;
 for(const[f,e]of Object.entries(m.files)){assert.equal(original(m.baseCommit,f,e.before===null),e.before,f+' committed NB22 predecessor');assert.equal(digest(f),reviewedNativeRemediesSourceHash(f,e.after),f+' unreviewed NB22 source / unreviewed colour acceptance source / unreviewed global colour source / unreviewed global colour addition / unreviewed no-build colour source / CI repair source');}
 close({identities});if(scope)scope.verified=true;
}
export function reviewedNoBuildPartialsSourceHash(file,incoming){assertReviewedNoBuildPartials();const e=manifest.files[file];if(!e)return reviewedNativeRemediesSourceHash(file,incoming);const latest=reviewedNativeRemediesSourceHash(file,e.after);assert(incoming===e.before||incoming===e.after||incoming===latest,file+' unknown NB22 source baseline');return latest;}
// Reverse only computed proof results for earlier historical witnesses.
export function noBuildPartialsPredecessorHash(file,incoming){assertReviewedNoBuildPartials();const prior=nativeRemediesPredecessorHash(file,incoming),e=manifest.files[file];return e?.after===prior?e.before:prior;}
export function reviewedNoBuildPartialsPredecessorSource(file,current){assertReviewedNoBuildPartials();const e=manifest.files[file];if(!e)return reviewedNativeRemediesPredecessorSource(file,current);assert.equal(hash(current),reviewedNativeRemediesSourceHash(file,e.after),file+' unreviewed NB22 predecessor-source request');return e.before?execFileSync('git',['show',manifest.baseCommit+':'+file],{encoding:'utf8',maxBuffer:2**24}):current;}
