import {reviewedCurrentSourceHash} from '../scripts/lib/reviewed-current-source.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {reviewedDriverLoadReadinessHash} from '../scripts/lib/reviewed-driver-load-readiness-source.mjs';
const base='docs/ios-driver-journey/evidence/';
test('IOSDRV-IOS-JOURNEY: saved actual iOS run and canonical readback prove accept, metered refill, real upload retry and guarded completion',async()=>{
 const state=JSON.parse(await fs.readFile(base+'verified-server-readback.json','utf8')),proof=JSON.parse(await fs.readFile(base+'verified-private-proof.json','utf8')),log=await fs.readFile(base+'verified-journey.log','utf8');
 assert.match(log,/testFreshPaidRefillAcceptThroughCompletion\]' passed/);assert.match(log,/\*\* TEST SUCCEEDED \*\*/);assert.match(log,/with 0 failures/);
 assert.equal(state.order.status,'delivered');assert.equal(state.order.payment_status,'verified');assert.equal(state.order.attempt.state,'delivered');assert.equal(Number(state.load.dispensed_grams),6000);
 assert(state.order.gas_lines.every((line:any)=>line.cylinder_id===null&&line.inspected_at===null));
 for(const action of ['dispatch.respond','driver.depart','delivery.arrived','bulk.dispense'])assert(state.requests.some((r:any)=>r.action===action&&r.status===200),action);
 const media=state.requests.filter((r:any)=>r.action==='media');assert.deepEqual(media.map((r:any)=>r.status),[503,200]);
 const completion=state.requests.filter((r:any)=>r.action==='driver.complete');assert.deepEqual(completion.map((r:any)=>r.status),[409,200]);assert.match(completion[0].error,/proof photo/);assert.equal(completion[0].input.operationKey,completion[1].input.operationKey);
 assert.equal('code' in completion[1].input,false);assert.equal(completion[1].input.handover,true);
 assert.equal(proof.status,200);assert.equal(proof.photos.length,1);assert.equal(proof.photos[0].order_id,state.order.id);assert.equal(proof.photos[0].alt.toLowerCase(),'refill');
 assert.match(await fs.readFile(base+'verified-journey.swift','utf8'),/Pickup and delivery are still separate/);
});
test('IOSDRV-SOURCE-EVIDENCE: reviewed current native repairs match the exercised runtime; physical camera and release limits stay explicit',async()=>{
 const runtime=JSON.parse(await fs.readFile(base+'runtime-verification.json','utf8')),review=JSON.parse(await fs.readFile('docs/ios-driver-journey/reviewed-source.json','utf8'));
 assert.equal(runtime.status,'delivered');assert.equal(runtime.expoExtra.driverCameraEnabled,true);assert.equal(runtime.signedEasyGasBuildCreated,false);assert.match(runtime.proofMode,/no physical camera/);assert.equal(Object.keys(review.files).length,6);
  const config=JSON.parse(await fs.readFile(base+'native-config-introspection.json','utf8'));assert.equal(config.testResult,'PASS');assert.match(config.cameraUsageDescription,/customer consent/);assert.equal(config.microphoneUsageDescription,null);assert.equal(config.bundleIdentifier,'com.easygasng.customer');
 for(const [file,entry]of Object.entries(review.files) as any[]){const hash=createHash('sha256').update(await fs.readFile(file)).digest('hex');assert.equal(hash,await reviewedCurrentSourceHash(file,await reviewedDriverLoadReadinessHash(file,entry.sha256)),file);assert.equal(entry.sha256,runtime.sourceHashes[file],file);}
 const png=await fs.readFile(base+'verified-delivery.png');assert(png.length>10000);assert.equal(png.subarray(1,4).toString(),'PNG');
});
