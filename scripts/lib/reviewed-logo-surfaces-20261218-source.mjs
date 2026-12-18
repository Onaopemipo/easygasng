import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const hash=b=>createHash('sha256').update(b).digest('hex'),seal='13eb57e4a69330c97b774f47d65ecd22138d4f48b6bcd68197d562532864e049',committed=new Map();
export async function reviewedLogoSurfaceSourceHash(file,incoming){
 const raw=await readFile('docs/design-system/transparent-logo-20261218/source-changes.json');assert.equal(hash(raw),seal,'logo surface manifest cannot be altered');const m=JSON.parse(raw);
 assert.deepEqual(Object.keys(m.sourceFiles),['apps/web/app/colours.css']);assert.deepEqual(Object.keys(m.operatorFiles),['scripts/lib/reviewed-colour-web-release-20261217-source.mjs','scripts/lib/reviewed-no-build-colours-20261217-source.mjs','tests/colour-acceptance-source.test.ts']);assert.deepEqual(m.newFiles,{});
 for(const[f,e]of Object.entries({...m.sourceFiles,...m.operatorFiles})){const key=m.baseCommit+':'+f;if(!committed.has(key))committed.set(key,hash(execFileSync('git',['show',key],{maxBuffer:2**24})));assert.equal(committed.get(key),e.before,f+' committed logo surface predecessor');assert.equal(hash(await readFile(f)),e.after,f+' unreviewed global colour addition / unreviewed colour acceptance source / unreviewed no-build colour source / unreviewed logo surface source');}
 const e=m.sourceFiles[file]??m.operatorFiles[file];if(!e)return incoming;assert(incoming===e.before||incoming===e.after,file+' unknown logo surface baseline');return e.after;
}
