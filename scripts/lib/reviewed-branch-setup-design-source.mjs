import{reviewedRelease20261203SourceHash}from'./reviewed-release-20261203-source.mjs';
import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import {execFileSync} from 'node:child_process';
const hash=b=>createHash('sha256').update(b).digest('hex');const SEAL='be05e17aaa774c73d28ee859c0e966776857595f99be98d09dfb43d28dd008ab';
export async function reviewedBranchSetupDesignSourceHash(file,incoming){
 const bytes=await readFile('docs/branch-setup-design-20261203/source-changes.json');assert.equal(hash(bytes),SEAL,'branch setup design manifest cannot be altered');const m=JSON.parse(bytes),e=m.sourceFiles[file];if(!e)return reviewedRelease20261203SourceHash(file,incoming);
 assert(incoming===e.before||incoming===e.after,file+' unknown branch setup design historical baseline');
 if(e.before!==null)assert.equal(hash(execFileSync('git',['show',m.baseCommit+':'+file],{maxBuffer:32*1024*1024})),e.before,file+' committed branch setup design predecessor');
 const expected=await reviewedRelease20261203SourceHash(file,e.after);assert.equal(hash(await readFile(file)),expected,file+' unreviewed branch setup design source');return expected;
}
