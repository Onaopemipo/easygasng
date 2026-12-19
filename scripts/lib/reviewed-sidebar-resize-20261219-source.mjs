import {withHomePolishVerificationScope} from './reviewed-home-polish-20261219-source.mjs';
import {reviewedCommerceSourceHash} from './reviewed-commerce-20261219-source.mjs';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
export const sidebarMobileRule="  /* Mobile drawers stay expanded without changing the saved desktop preference. */\n  html[data-theme] body .workspace-shell,\n  html[data-theme] body .workspace-shell.sidebar-compact { --workspace-sidebar-width: min(300px,calc(100vw - 32px)); }\n";
const hash=b=>createHash('sha256').update(b).digest('hex'),seal='86fa8cd66d8bcd43baa21b3d44f1e3ab461c662a5ee2d52bc494b9a8bc0c6d84',committed=new Map(),snapshots=new Map();
const identity=s=>[s.dev,s.ino,s.size,s.mtimeNs,s.ctimeNs].join(':');
function currentHash(file){const before=identity(statSync(file,{bigint:true})),cached=snapshots.get(file);if(cached?.identity===before)return cached.hash;const digest=hash(readFileSync(file));assert.equal(identity(statSync(file,{bigint:true})),before,file+' changed during source verification');snapshots.set(file,{identity:before,hash:digest});return digest;}
let manifest;
export async function reviewedSidebarResizeSourceHash(file,incoming){return withHomePolishVerificationScope(()=>resolveSidebarResizeSourceHash(file,incoming));}
async function resolveSidebarResizeSourceHash(file,incoming){
 const path='docs/design-system/sidebar-resize-20261219/source-changes.json';assert.equal(currentHash(path),seal,'sidebar resize manifest cannot be altered');const m=manifest??=JSON.parse(readFileSync(path));
 assert.deepEqual(Object.keys(m.sourceFiles),['apps/web/app/aurora.css']);assert.deepEqual(Object.keys(m.operatorFiles),['scripts/lib/reviewed-colour-acceptance-20261216-source.mjs','scripts/lib/reviewed-logo-surfaces-20261218-source.mjs','tests/global-colours.test.ts']);assert.deepEqual(m.newFiles,{});
 for(const[f,e]of Object.entries({...m.sourceFiles,...m.operatorFiles})){const key=m.baseCommit+':'+f;if(!committed.has(key))committed.set(key,hash(execFileSync('git',['show',key],{maxBuffer:2**24})));assert.equal(committed.get(key),e.before,f+' committed sidebar resize predecessor');assert.equal(currentHash(f),await reviewedCommerceSourceHash(f,e.after),f+' unreviewed global colour source / unreviewed colour acceptance source / unreviewed sidebar resize source');}
 const e=m.sourceFiles[file]??m.operatorFiles[file];if(!e)return reviewedCommerceSourceHash(file,incoming);assert(incoming===e.before||incoming===e.after,file+' unknown sidebar resize baseline');return reviewedCommerceSourceHash(file,e.after);
}
