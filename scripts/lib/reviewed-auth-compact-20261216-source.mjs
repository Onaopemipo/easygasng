import {reviewedGlobalColourSourceHash} from './reviewed-global-colours-20261216-source.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const hash=b=>createHash('sha256').update(b).digest('hex');
const seal='862b296762db1e0a166a1a91879052e7e8118be96e00474622871ce6237761bb';
export async function reviewedAuthCompactSourceHash(file,incoming){
 const raw=await readFile('docs/auth-compact-20261216/source-changes.json');
 assert.equal(hash(raw),seal,'compact authentication manifest cannot be altered');
 const m=JSON.parse(raw),entry=m.sourceFiles[file];
 for(const[f,h]of Object.entries(m.newFiles))assert.equal(hash(await readFile(f)),await reviewedGlobalColourSourceHash(f,h),f+' unreviewed compact authentication addition');
 if(!entry)return reviewedGlobalColourSourceHash(file,incoming);
 assert(incoming===entry.before||incoming===entry.after,file+' unknown compact authentication baseline');
 assert.equal(hash(execFileSync('git',['show',m.baseCommit+':'+file],{maxBuffer:2**24})),entry.before,file+' committed compact authentication predecessor');
 const expected=await reviewedGlobalColourSourceHash(file,entry.after);
 assert.equal(hash(await readFile(file)),expected,file+' unreviewed compact authentication source');
 return expected;
}
