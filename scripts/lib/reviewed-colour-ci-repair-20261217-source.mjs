import {reviewedCiSchedulingSourceHash} from './reviewed-ci-scheduling-20261217-source.mjs';
import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import {execFileSync} from 'node:child_process';
const hash=b=>createHash('sha256').update(b).digest('hex');const seal='f84c0422b5c9d48f4a448f36ed61dd304fa572c7ecc4e6c0f6d43070151ed021';const committed=new Map();
export async function reviewedColourCiRepairSourceHash(file,incoming){
 const raw=await readFile('docs/design-system/web-release-20261217/ci-repair-source.json');assert.equal(hash(raw),seal,'colour CI repair manifest cannot be altered');const m=JSON.parse(raw);assert.deepEqual(Object.keys(m.sourceFiles),['apps/mobile/app.config.js']);assert.deepEqual(Object.keys(m.newFiles),['apps/mobile/plugins/with-launch-colour.js']);
 for(const[f,e]of Object.entries({...m.sourceFiles,...m.operatorFiles})){const key=m.baseCommit+':'+f;if(!committed.has(key))committed.set(key,hash(execFileSync('git',['show',key],{maxBuffer:2**24})));assert.equal(committed.get(key),e.before,f+' committed CI repair predecessor');assert.equal(hash(await readFile(f)),f==='.github/workflows/release-validation.yml'?await reviewedCiSchedulingSourceHash(f,e.after):e.after,f+' unreviewed colour acceptance source / CI repair source');}
 for(const[f,h]of Object.entries(m.newFiles))assert.equal(hash(await readFile(f)),h,f+' unreviewed colour acceptance source / new CI plugin');
 if(m.newFiles[file]){assert(incoming==null||incoming===m.newFiles[file],file+' unknown new CI plugin baseline');return m.newFiles[file];}
 const e=m.sourceFiles[file]??m.operatorFiles[file];if(!e)return incoming;assert(incoming===e.before||incoming===e.after,file+' unknown colour CI repair baseline');return e.after;
}
