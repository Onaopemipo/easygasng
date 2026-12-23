import {assertReviewedNativeSecurity,nativeSecurityProofFiles,reviewedNativeSecuritySourceHash,nativeSecurityPredecessorHash,reviewedNativeSecurityPredecessorSource} from './reviewed-native-security-20261223-source.mjs';
import assert from 'node:assert/strict';
import {readFileSync,lstatSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const path='docs/design-system/native-source-remedies-20261222/source-changes.json';
const seal='9b1cd512bb00da265925f4528871271b4bd614376a75e89a60833830699d2ef6';
const root='scripts/lib/reviewed-native-remedies-20261222-source.mjs';
const base='66fc1ca19f7f73639845014eb32c221f80db8ec4';
const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const hash=b=>createHash('sha256').update(b).digest('hex');
const snapshots=new Map(),committed=new Map();
function stamp(f){const s=lstatSync(f,{bigint:true});assert(s.isFile()&&!s.isSymbolicLink(),f+' must be a regular reviewed native source');return[s.dev,s.ino,s.size,s.mtimeNs,s.ctimeNs].join(':');}
function digest(f){const identity=stamp(f),old=snapshots.get(f);if(old?.identity===identity)return old.hash;const value=hash(readFileSync(f));assert.equal(stamp(f),identity,f+' changed during native verification');snapshots.set(f,{identity,hash:value});return value;}
function original(commit,file,absent=false){const key=commit+':'+file;if(!committed.has(key)){if(absent){assert.equal(execFileSync('git',['ls-tree',commit,'--',file],{encoding:'utf8'}),'',file+' native addition existed in predecessor');committed.set(key,null);}else committed.set(key,hash(execFileSync('git',['show',key],{maxBuffer:2**24})));}return committed.get(key);}
let manifest;
function readManifest(){assert.equal(digest(path),seal,'native remedies manifest cannot be altered');return manifest??=JSON.parse(readFileSync(path));}
export function nativeRemediesProofFiles(){return[path,root,...Object.keys(readManifest().files),...nativeSecurityProofFiles()];}
export function assertReviewedNativeRemedies(){
 assert.equal(digest(root),original(head,root),'native remedies reviewer differs from checked-out commit');
 assertReviewedNativeSecurity();
 const m=readManifest();assert.equal(m.version,1);assert.equal(m.baseCommit,base);assert.equal(Object.keys(m.files).length,7);
 const identities=nativeRemediesProofFiles().map(f=>[f,stamp(f)]);
 for(const[f,e]of Object.entries(m.files)){assert.equal(original(base,f,e.before===null),e.before,f+' committed native remedies predecessor');assert.equal(digest(f),e.after,f+' unreviewed native remedies source');}
 for(const[f,s]of identities)assert.equal(stamp(f),s,f+' changed during native verification');
}
export function reviewedNativeRemediesSourceHash(file,incoming){assertReviewedNativeRemedies();const e=manifest.files[file];if(!e)return reviewedNativeSecuritySourceHash(file,incoming);assert(incoming===e.before||incoming===e.after,file+' unknown native remedies baseline');return reviewedNativeSecuritySourceHash(file,e.after);}
// Reverse only an already resolved exact current proof for older witnesses.
export function nativeRemediesPredecessorHash(file,incoming){assertReviewedNativeRemedies();const prior=nativeSecurityPredecessorHash(file,incoming),e=manifest.files[file];return e?.after===prior?e.before:prior;}
export function reviewedNativeRemediesPredecessorSource(file,current){assertReviewedNativeRemedies();const e=manifest.files[file];if(!e)return reviewedNativeSecurityPredecessorSource(file,current);assert.equal(hash(current),e.after,file+' unreviewed native predecessor-source request');return e.before?execFileSync('git',['show',base+':'+file],{encoding:'utf8',maxBuffer:2**24}):current;}

// A historical zero-diff witness may advance only when its exact committed file
// equals this independently approved predecessor; current bytes are sealed above.
export function nativeRemediesPreservesHistoricalFile(file,baseCommit){
 assertReviewedNativeRemedies();const e=manifest.files[file];if(!e?.before)return false;
 assert.match(baseCommit,/^[0-9a-f]{40}$/,'native historical witness requires an exact commit');
 return original(baseCommit,file)===e.before;
}
