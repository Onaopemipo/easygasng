import {reviewedCurrentSourceHash} from "../scripts/lib/reviewed-current-source.mjs";
import {reviewedSaasPolishSourceHash} from "../scripts/lib/reviewed-saas-polish-source.mjs";
import {assertReviewedAuthenticationNativeScope} from "../scripts/lib/reviewed-authentication-source.mjs";
import {reviewedSameVisitSourceHash} from "../scripts/lib/reviewed-same-visit-source.mjs";
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { reviewedAdminLoadingSourceHash } from '../scripts/lib/reviewed-admin-loading-source.mjs';
const sha=(b:any)=>createHash('sha256').update(b).digest('hex');
test('AL-SOURCE: exact reviewed read-only repairs retain committed baselines; native, mutation, finance, stock and assignment guards remain unchanged',async()=>{
 const r=JSON.parse(await readFile('docs/admin-loading-20261124/reviewed-source-changes.json','utf8'));
 assert.deepEqual(Object.keys(r.files).sort(),['apps/web/components/admin-overview.tsx','apps/web/lib/admin-dashboard.ts','apps/web/lib/navigation.ts']);
 for(const f of Object.keys(r.files)){
  assert.equal(sha(execFileSync('git',['show',r.baseCommit+':'+f])),r.baseline[f]);const current=await reviewedSaasPolishSourceHash(f,r.files[f]);assert.equal(sha(await readFile(f)),await reviewedCurrentSourceHash(f, current));assert.equal(await reviewedAdminLoadingSourceHash(f,r.baseline[f]),current);await assert.rejects(()=>reviewedAdminLoadingSourceHash(f,'tampered'),/admin loading historical baseline/);
 }
 assert.deepEqual(Object.keys(r.additions),['apps/web/lib/admin-dashboard-batch.ts']);
 assert.equal(sha(await readFile('apps/web/lib/admin-dashboard-batch.ts')),await reviewedCurrentSourceHash('apps/web/lib/admin-dashboard-batch.ts', r.additions['apps/web/lib/admin-dashboard-batch.ts']));
 // Preserve the original committed boundary; only the separately approved exact same-visit continuation may advance it.
 for(const f of ['apps/web/lib/auth.ts','apps/web/lib/dispatch-trip.ts','apps/web/lib/dispatch-vehicle.ts','apps/web/lib/order-tracking.ts','apps/web/lib/inventory-business.ts','apps/web/lib/business-reporting.ts','apps/web/lib/bulk-lpg.ts','apps/web/lib/vehicle-products.ts','packages/business-rules/src/staff-privileges.ts'])assert.equal(sha(await readFile(f)),await reviewedCurrentSourceHash(f, await reviewedSameVisitSourceHash(f,sha(execFileSync('git',['show',r.baseCommit+':'+f])))));
 await assertReviewedAuthenticationNativeScope(r.baseCommit);
 assert.equal(await reviewedAdminLoadingSourceHash('apps/mobile/App.tsx','retained-native'),'retained-native');
});
