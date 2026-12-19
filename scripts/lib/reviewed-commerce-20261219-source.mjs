import {reviewedHomePolishSourceHash} from './reviewed-home-polish-20261219-source.mjs';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const hash=b=>createHash('sha256').update(b).digest('hex'),seal='78446524693c37e2b9193a7255de8d4c49dcc014419741d9ef8979137eff039a',committed=new Map(),snapshots=new Map();
const identity=s=>[s.dev,s.ino,s.size,s.mtimeNs,s.ctimeNs].join(':');
function currentHash(file){const before=identity(statSync(file,{bigint:true})),cached=snapshots.get(file);if(cached?.identity===before)return cached.hash;const digest=hash(readFileSync(file));assert.equal(identity(statSync(file,{bigint:true})),before,file+' changed during source verification');snapshots.set(file,{identity:before,hash:digest});return digest;}
let manifest;
export async function reviewedCommerceSourceHash(file,incoming){
 const path='docs/design-system/aqverin-20261219/source-changes.json';assert.equal(currentHash(path),seal,'commerce design manifest cannot be altered');const m=manifest??=JSON.parse(readFileSync(path));
 assert.deepEqual(Object.keys(m.sourceFiles),['apps/web/app/aurora.css']);assert.deepEqual(Object.keys(m.operatorFiles),['scripts/lib/reviewed-sidebar-resize-20261219-source.mjs']);assert.deepEqual(Object.keys(m.newFiles),['apps/web/app/commerce.css']);
 for(const[f,e]of Object.entries({...m.sourceFiles,...m.operatorFiles})){const key=m.baseCommit+':'+f;if(!committed.has(key))committed.set(key,hash(execFileSync('git',['show',key],{maxBuffer:2**24})));assert.equal(committed.get(key),e.before,f+' committed commerce predecessor');assert.equal(currentHash(f),await reviewedHomePolishSourceHash(f,e.after),f+' unreviewed commerce source');}
 for(const[f,h]of Object.entries(m.newFiles))assert.equal(currentHash(f),await reviewedHomePolishSourceHash(f,h),f+' unreviewed commerce addition');
 const e=m.sourceFiles[file]??m.operatorFiles[file];if(!e)return reviewedHomePolishSourceHash(file,incoming);assert(incoming===e.before||incoming===e.after,file+' unknown commerce baseline');return reviewedHomePolishSourceHash(file,e.after);
}
