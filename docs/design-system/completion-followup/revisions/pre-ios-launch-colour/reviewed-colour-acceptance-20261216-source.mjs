import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import {execFileSync} from 'node:child_process';
const hash=b=>createHash('sha256').update(b).digest('hex');
const seal='0c1cfdcb5c4bb37df5de6e5e124d7ff3755f616e833c6700a73e07217ec8e22f';
const committed=new Map();
function predecessor(base,file){const key=base+':'+file;if(!committed.has(key))committed.set(key,hash(execFileSync('git',['show',key],{maxBuffer:2**24})));return committed.get(key);}
export async function reviewedColourAcceptanceSourceHash(file,incoming){
 const raw=await readFile('docs/design-system/completion-followup/source-changes.json');assert.equal(hash(raw),seal,'colour acceptance manifest cannot be altered');const m=JSON.parse(raw);
 assert.deepEqual(Object.keys(m.sourceFiles).sort(),["apps/mobile/CustomerHome.tsx", "apps/mobile/app.config.js", "apps/mobile/package-lock.json", "apps/mobile/package.json", "apps/mobile/theme.tsx", "apps/web/app/colours.css", "apps/web/components/refill-profiles.module.css"],'unknown colour acceptance scope');
 for(const[f,e]of Object.entries({...m.sourceFiles,...m.operatorFiles})){assert.equal(predecessor(m.baseCommit,f),e.before,f+' committed colour acceptance predecessor');assert.equal(hash(await readFile(f)),e.after,f+(f==='apps/web/app/colours.css'?' unreviewed global colour addition':' unreviewed colour acceptance source'));}
 const e=m.sourceFiles[file];if(!e)return incoming;assert(incoming===e.before||incoming===e.after,file+' unknown colour acceptance baseline');return e.after;
}
