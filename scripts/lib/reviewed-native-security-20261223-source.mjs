import {assertReviewedNoBuildAcceptance,noBuildAcceptanceProofFiles,reviewedNoBuildAcceptanceSourceHash,noBuildAcceptancePredecessorHash,reviewedNoBuildAcceptancePredecessorSource}from'./reviewed-no-build-acceptance-20261223-source.mjs';
import assert from 'node:assert/strict';
import {readFileSync,lstatSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const repository=fileURLToPath(new URL('../../',import.meta.url));
const path='docs/design-system/native-security-audit-20261223/source-changes.json';
const seal='bbc6e4ee5415da61fa3d06c49c7c2d45a6e63ae3dc9643ae56a83a490b719b94';
const root='scripts/lib/reviewed-native-security-20261223-source.mjs';
const base='0fcbd2cb7f5c38877b548cfcee37cdba1f71e44c';
const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8',cwd:repository}).trim();
const hash=b=>createHash('sha256').update(b).digest('hex'),snapshots=new Map(),committed=new Map();
function stamp(f){const s=lstatSync(resolve(repository,f),{bigint:true});assert(s.isFile()&&!s.isSymbolicLink(),f+' must be a regular reviewed security input');return[s.dev,s.ino,s.size,s.mtimeNs,s.ctimeNs].join(':');}
function digest(f){const identity=stamp(f),prior=snapshots.get(f);if(prior?.identity===identity)return prior.hash;const value=hash(readFileSync(resolve(repository,f)));assert.equal(stamp(f),identity,f+' changed during security verification');snapshots.set(f,{identity,hash:value});return value;}
function original(commit,file,absent=false){const key=commit+':'+file;if(!committed.has(key)){if(absent){assert.equal(execFileSync('git',['ls-tree',commit,'--',file],{encoding:'utf8',cwd:repository}),'',file+' security addition existed in predecessor');committed.set(key,null);}else committed.set(key,hash(execFileSync('git',['show',key],{maxBuffer:2**24,cwd:repository})));}return committed.get(key);}
let manifest;
function readManifest(){assert.equal(digest(path),seal,'native security manifest cannot be altered');return manifest??=JSON.parse(readFileSync(resolve(repository,path)));}
export function nativeSecurityProofFiles(){return[path,root,...Object.keys(readManifest().files),...noBuildAcceptanceProofFiles()];}
export function assertReviewedNativeSecurity(){
 assert.equal(digest(root),original(head,root),'native security reviewer differs from checked-out commit');
 assertReviewedNoBuildAcceptance();
 const m=readManifest();assert.equal(m.version,1);assert.equal(m.baseCommit,base);assert.equal(Object.keys(m.files).length,8);
 const identities=nativeSecurityProofFiles().map(f=>[f,stamp(f)]);
 for(const[f,e]of Object.entries(m.files)){assert.equal(original(base,f,e.before===null),e.before,f+' committed native security predecessor');assert.equal(digest(f),e.after,f+' unreviewed native security source / unreviewed colour acceptance source / unreviewed global colour addition');}
 for(const[f,s]of identities)assert.equal(stamp(f),s,f+' changed during security verification');
}
export function reviewedNativeSecuritySourceHash(file,incoming){assertReviewedNativeSecurity();const e=manifest.files[file];if(!e)return reviewedNoBuildAcceptanceSourceHash(file,incoming);assert(incoming===e.before||incoming===e.after,file+' unknown native security baseline');return reviewedNoBuildAcceptanceSourceHash(file,e.after);}
export function nativeSecurityPredecessorHash(file,incoming){assertReviewedNativeSecurity();const prior=noBuildAcceptancePredecessorHash(file,incoming),e=manifest.files[file];return e?.after===prior?e.before:prior;}
export function reviewedNativeSecurityPredecessorSource(file,current){assertReviewedNativeSecurity();const e=manifest.files[file];if(!e)return reviewedNoBuildAcceptancePredecessorSource(file,current);assert.equal(hash(current),e.after,file+' unreviewed security predecessor-source request');return e.before?execFileSync('git',['show',base+':'+file],{encoding:'utf8',maxBuffer:2**24,cwd:repository}):current;}
