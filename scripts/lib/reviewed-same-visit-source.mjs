import {reviewedDoorstepRefillSourceHash} from './reviewed-doorstep-refill-source.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const hash=b=>createHash('sha256').update(b).digest('hex');
export async function reviewedSameVisitSourceHash(file,incoming){
 const r=JSON.parse(await readFile('docs/same-visit-orders/reviewed-source-changes.json','utf8'));
 if(!r.files[file]||!/^[a-f0-9]{64}$/.test(incoming))return reviewedDoorstepRefillSourceHash(file,incoming);
 assert.equal(incoming,r.baseline[file],file+' same-visit historical baseline');
 assert.equal(hash(execFileSync('git',['show',r.baseCommit+':'+file],{maxBuffer:32*1024*1024})),incoming,file+' retained pre-visit source');
 return reviewedDoorstepRefillSourceHash(file,r.files[file]);
}
