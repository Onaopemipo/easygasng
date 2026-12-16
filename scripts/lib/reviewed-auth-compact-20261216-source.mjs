import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const hash=b=>createHash('sha256').update(b).digest('hex');
const seal='6add9469e632e176e19ca40475ac42f1c98b8302add1c8647aaf4714e1ac6de4';
export async function reviewedAuthCompactSourceHash(file,incoming){
 const raw=await readFile('docs/auth-compact-20261216/source-changes.json');
 assert.equal(hash(raw),seal,'compact authentication manifest cannot be altered');
 const m=JSON.parse(raw),entry=m.sourceFiles[file];
 for(const[f,h]of Object.entries(m.newFiles))assert.equal(hash(await readFile(f)),h,f+' unreviewed compact authentication addition');
 if(!entry)return incoming;
 assert(incoming===entry.before||incoming===entry.after,file+' unknown compact authentication baseline');
 assert.equal(hash(execFileSync('git',['show',m.baseCommit+':'+file],{maxBuffer:2**24})),entry.before,file+' committed compact authentication predecessor');
 assert.equal(hash(await readFile(file)),entry.after,file+' unreviewed compact authentication source');
 return entry.after;
}
