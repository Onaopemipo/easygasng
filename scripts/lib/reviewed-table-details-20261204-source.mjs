import{reviewedTablePortalSourceHash}from'./reviewed-table-portal-fix-20261204-source.mjs';
import assert from 'node:assert/strict';
import {reviewedAuroraSourceHash} from './reviewed-aurora-working-app-source.mjs';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
export async function reviewedTableDetailsSourceHash(file,incoming){
 const bytes=await readFile('docs/table-details-20261204/source-changes.json');
 assert.equal(hash(bytes),'29ce190c3dc344c390c305aec7fb32336a817e1d62d6be43d339e6b6d28cdb14','table details manifest cannot be altered');
 const m=JSON.parse(bytes);
 for(const[f,h]of Object.entries(m.newFiles))assert.equal(hash(await readFile(f)),await reviewedTablePortalSourceHash(f,h),f+' unreviewed table details source');
 if(m.newFiles[file]){assert(incoming==null||incoming===m.newFiles[file],file+' unknown table details baseline');return reviewedTablePortalSourceHash(file,m.newFiles[file]);}
 const e=m.sourceFiles[file];if(!e)return reviewedTablePortalSourceHash(file,incoming);
 assert(incoming===e.before||incoming===e.after,file+' unknown table details historical baseline');
 assert.equal(hash(execFileSync('git',['show',m.baseCommit+':'+file],{maxBuffer:32*1024*1024})),e.before,file+' committed table details predecessor');
 const expected=await reviewedAuroraSourceHash(file,e.after);
 assert.equal(hash(await readFile(file)),expected,file+' unreviewed table details source');return expected;
}
