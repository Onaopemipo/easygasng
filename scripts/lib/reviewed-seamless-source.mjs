import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {reviewedDriverLoadReadinessHash} from './reviewed-driver-load-readiness-source.mjs';
/** Explicit continuation; historical hashes remain unchanged and unrecognised claims never advance. */
export async function reviewedSeamlessSourceHash(file,incoming){
 const r=JSON.parse(await readFile('docs/seamless-ordering/reviewed-source-changes.json','utf8'));
 let next=incoming;
 if(r.files[file] && /^[a-f0-9]{64}$/.test(incoming)){
  assert.equal(incoming,r.baseline[file],file+' seamless historical baseline');
  next=r.files[file];
 }
 const continuation=JSON.parse(await readFile('docs/admin-order-modal/evidence/address-confirmation/reviewed-source.json','utf8'));
 const reviewed=continuation.files[file];
 if(reviewed && /^[a-f0-9]{64}$/.test(next)){
  assert.equal(next,reviewed.baselineSha256,file+' address confirmation historical baseline');
  next=reviewed.sha256;
 }
 const assignment=JSON.parse(await readFile('docs/admin-order-modal/evidence/driver-assignment/reviewed-source.json','utf8'));
 const assigned=assignment.files[file];
 if(assigned && /^[a-f0-9]{64}$/.test(next)){
  assert.equal(next,assigned.baselineSha256,file+' driver assignment modal historical baseline');
  next=assigned.sha256;
 }
 const statuses=JSON.parse(await readFile('docs/admin-order-modal/evidence/status-workflow/reviewed-source.json','utf8'));
 const status=statuses.files[file];
 if(status && /^[a-f0-9]{64}$/.test(next)){
  assert.equal(next,status.baselineSha256,file+' status workflow modal historical baseline');
  next=status.sha256;
 }
 const full=JSON.parse(await readFile('docs/admin-order-modal/evidence/full-workflow/reviewed-source.json','utf8'));
 const checked=full.files[file];
 if(checked && /^[a-f0-9]{64}$/.test(next)){
  assert.equal(next,checked.baselineSha256,file+' full order workflow historical baseline');
  next=checked.sha256;
 }
 const driver=JSON.parse(await readFile('docs/ios-driver-journey/reviewed-source.json','utf8'));
 const repaired=driver.files[file];
 if(repaired && /^[a-f0-9]{64}$/.test(next)){
  if (file === 'apps/mobile/app.config.js' && next === repaired.normalizedBaselineSha256) {
   next = repaired.normalizedSha256; // Exact CUI-SCOPE Android-plugin normalization; full runtime hashes are retained separately.
  } else {
   assert.equal(next,repaired.baselineSha256,file+' iOS driver journey historical baseline');
   next=repaired.sha256;
  }
 }
 return reviewedDriverLoadReadinessHash(file,next);
}
