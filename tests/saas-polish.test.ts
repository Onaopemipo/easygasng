import {withArchiveVerificationScope} from '../scripts/lib/reviewed-archive-verification-scope.mjs';
import {withHomePolishVerificationScope} from "../scripts/lib/reviewed-home-polish-20261219-source.mjs";
import {reviewedCurrentSourceHash} from "../scripts/lib/reviewed-current-source.mjs";
import test from 'node:test';
import assert from 'node:assert/strict';
import { readOverviewSnapshot } from '../apps/web/components/admin-overview-snapshot';
import { lockDialogScroll, registerDialog, isTopDialog } from '../apps/web/components/dialog-lifecycle';
const input = { role: 'owner', query: 'from=2026-11-01&to=2026-11-29&branchId=lagos', dashboardQuery: 'page=1&branchId=lagos' };
const finance = { finance: { verifiedCompletedRevenueKobo: 150000, recordedExpensesKobo: 0, netProfitKobo: null }, holds: [], alerts: [] };
test('UX29-DATA: financial zero and unknown profit are authoritative values; reads settle together and stay scoped', async () => {
 let release!: (x: any) => void; const actions: string[]=[]; let settled=false;
 const promise=readOverviewSnapshot(async action=>{actions.push(action);if(action.startsWith('admin.dashboard?'))return {allowed:['finance','approvals']};if(action.startsWith('approvals?'))return {total:3};return new Promise(resolve=>release=resolve);},input).then(result=>{settled=true;return result;});
 await new Promise(resolve=>setImmediate(resolve));assert.equal(settled,false);release(finance);const result=await promise;assert.equal(result.finance.finance.recordedExpensesKobo,0);assert.equal(result.finance.finance.netProfitKobo,null);assert.equal(result.pendingApprovals,3);assert.equal(actions.length,3);assert(actions[1].includes('branchId=lagos'));assert(actions[2].includes('branchId=lagos'));
});
test('UX29-ACCESS: no owner financial/approval request for a different role or missing current privilege',async()=>{
 for(const role of ['manager','driver','customer','finance','owner']){const calls:string[]=[];const result=await readOverviewSnapshot(async action=>{calls.push(action);return{allowed:role==='owner'?['orders']:['finance','approvals']};},{...input,role});assert.equal(calls.length,1);assert.equal(result.finance,null);assert.equal(result.pendingApprovals,null);}
});
test('UX29-FAILURE: first finance failure is unavailable, same-scope refresh retains labelled prior values; never zero-fills',async()=>{
 const read=async(action:string)=>{if(action.startsWith('admin.dashboard?'))return{allowed:['finance']};throw Object.assign(Error('timeout'),{status:408});};
 const first=await readOverviewSnapshot(read,input);assert.equal(first.finance,null);assert.deepEqual(first.relatedErrors,['finance']);assert.equal(first.staleFinance,false);
 const second=await readOverviewSnapshot(read,{...input,previous:{...first,finance}});assert.equal(second.finance,finance);assert.equal(second.staleFinance,true);
});
test('UX29-REVOKED: authentication expiry, revoked financial privileges and cancellation never retain old protected values',async()=>{
 for(const failure of [Object.assign(Error('expired'),{status:401}),Object.assign(Error('revoked'),{status:403}),new DOMException('cancelled','AbortError')])await assert.rejects(()=>readOverviewSnapshot(async action=>{if(action.startsWith('admin.dashboard?'))return{allowed:['finance']};throw failure;},{...input,previous:{data:{},finance,pendingApprovals:0,relatedErrors:[],staleFinance:false}}),e=>e===failure);
});
test('UX29-DIALOG: nested scroll locks restore the original body overflow only after the final dialog releases',()=>{
 const prior=(globalThis as any).document;(globalThis as any).document={body:{style:{overflow:'clip'}}};
 try{const first=lockDialogScroll(),second=lockDialogScroll();first();first();assert.equal(document.body.style.overflow,'hidden');second();assert.equal(document.body.style.overflow,'clip');}finally{(globalThis as any).document=prior;}
});
test('UX29-DIALOG-STACK: only the top dialog handles dismissal; out-of-order removal preserves the active child',()=>{
 const parent={} as HTMLElement,child={} as HTMLElement;const removeParent=registerDialog(parent),removeChild=registerDialog(child);assert(!isTopDialog(parent));assert(isTopDialog(child));removeParent();assert(isTopDialog(child));removeChild();assert(!isTopDialog(child));
});
test('UX29-SOURCE: exact approved UI changes preserve all backend, API, schema, business rules and native bytes',async()=>{
 const {readFile}=await import('node:fs/promises'),{createHash}=await import('node:crypto'),{execFileSync}=await import('node:child_process');
 const hash=(b:any)=>createHash('sha256').update(b).digest('hex');
 const review=JSON.parse(await readFile('docs/saas-polish-20261129/reviewed-source-changes.json','utf8'));
 const {reviewedSaasPolishSourceHash}=await import('../scripts/lib/reviewed-saas-polish-source.mjs');
 assert.equal(Object.keys(review.files).length,20);
 assert(Object.keys(review.files).every((p:string)=>p.startsWith('apps/web/components/')||p.startsWith('apps/web/app/')));
 const unchanged=JSON.parse(await readFile('docs/saas-polish-20261129/unchanged-authority.json','utf8'));
 await withArchiveVerificationScope([...Object.keys(review.files),...Object.keys(review.additions),...Object.keys(unchanged.files)],async()=>{
 for(const file of Object.keys(review.files)){await withHomePolishVerificationScope(async()=>{const actual=hash(await readFile(file));const expected=actual===review.workspaceOverlays?.[file]?.mergedSha256?review.workspaceOverlays[file].mergedSha256:review.files[file];assert.equal(await reviewedSaasPolishSourceHash(file,review.baseline[file]),await reviewedCurrentSourceHash(file,expected));});await assert.rejects(()=>withHomePolishVerificationScope(()=>reviewedSaasPolishSourceHash(file,'tampered')),/historical baseline/);}
 for(const [file,sha] of Object.entries(review.additions))assert.equal(hash(await readFile(file)),await reviewedCurrentSourceHash(file, sha));
 for(const file of ['apps/web/lib/auth.ts','apps/web/lib/service.ts','apps/web/lib/db.ts','apps/web/lib/business-reporting.ts','apps/mobile/App.tsx'])assert(unchanged.files[file],file+' protected source must be retained');assert.equal(Object.keys(unchanged.files).length,unchanged.count);
 for(const [file,sha]of Object.entries(unchanged.files)){assert.equal(hash(await readFile(file)),await reviewedCurrentSourceHash(file, sha),file);assert.equal(hash(execFileSync('git',['show',unchanged.baseCommit+':'+file],{maxBuffer:32*1024*1024})),sha,file+' committed source');}
 });
});
