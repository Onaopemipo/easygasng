import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const hash=b=>createHash('sha256').update(b).digest('hex'),seal='0eaee7a6d282fc0f38275762f461c40748f0ea454d29b073be98a0b4baba809e',committed=new Map(),snapshots=new Map();
const identity=s=>[s.dev,s.ino,s.size,s.mtimeNs,s.ctimeNs].join(':');
function currentHash(file){const before=identity(statSync(file,{bigint:true})),cached=snapshots.get(file);if(cached?.identity===before)return cached.hash;const digest=hash(readFileSync(file));assert.equal(identity(statSync(file,{bigint:true})),before,file+' changed during verification');snapshots.set(file,{identity:before,hash:digest});return digest;}
let manifest;
export async function reviewedHomePolishSourceHash(file,incoming){
 const path='docs/design-system/home-polish-20261219/source-changes.json';assert.equal(currentHash(path),seal,'homepage manifest cannot be altered');const m=manifest??=JSON.parse(readFileSync(path));
 assert.deepEqual(Object.keys(m.sourceFiles),["apps/web/app/commerce.css", "apps/web/components/site.tsx"]);assert.deepEqual(Object.keys(m.operatorFiles),["scripts/lib/reviewed-global-colours-20261216-source.mjs", "scripts/lib/reviewed-commerce-20261219-source.mjs", "tests/commerce-design.test.ts", "tests/global-colours.test.ts", "tests/auth-compact.test.ts"]);assert.deepEqual(Object.keys(m.newFiles),["apps/web/components/home-products-carousel.tsx", "apps/web/lib/home-products-rotation.ts"]);
 for(const[f,e]of Object.entries({...m.sourceFiles,...m.operatorFiles})){const key=m.baseCommit+':'+f;if(!committed.has(key))committed.set(key,hash(execFileSync('git',['show',key],{maxBuffer:2**24})));assert.equal(committed.get(key),e.before,f+' committed homepage predecessor');assert.equal(currentHash(f),e.after,f+' unreviewed homepage source / unreviewed commerce addition / unreviewed global colour source / unreviewed colour acceptance source');}
 for(const[f,h]of Object.entries(m.newFiles))assert.equal(currentHash(f),h,f+' unreviewed homepage addition');
 const e=m.sourceFiles[file]??m.operatorFiles[file];if(!e)return incoming;assert(incoming===e.before||incoming===e.after,file+' unknown homepage baseline');return e.after;
}
