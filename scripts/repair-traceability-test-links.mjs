// Preserve descriptions and historical scope; replace prose-only test references with executable negative case IDs.
import fs from 'node:fs/promises';
const map={
 'admin-approval-hosted-audit':{ids:['ADM-H39-unauthenticated-and-cross-branch-denials','ADM-H38-qualification-record-and-self-elevation-guard'],files:['scripts/lib/admin-hosted-cases.ts'],historical:true},
 'gy-reward-test':{ids:['RADD-GUARDS','RADD-REPLAY'],files:['tests/admin-reward-points.test.ts']},
 'philip-reward-test':{ids:['RADD-GUARDS','RADD-REPLAY'],files:['tests/admin-reward-points.test.ts']},
 'driver-availability':{ids:['DRIVER-AVAIL-01'],files:['tests/staff-management.test.ts']},
 'daily-delivery':{ids:['DAY03','DAY05','DAY-PG'],files:['tests/daily-delivery.test.ts','tests/daily-delivery-postgres.test.ts']},
 'lagos-default':{ids:['LAG-REGISTER','LAG-EDIT','LAG-GUARD','LAG-OPERATOR'],files:['tests/lagos-default.test.ts','tests/lagos-default-migration.test.ts']},
 'admin-reward-points':{ids:['RADD-GUARDS','RADD-REPLAY','RADD-ATOMIC','RADD-CONCURRENCY'],files:['tests/admin-reward-points.test.ts']},
 'easygas-invoicing':{ids:['DOC-IDENTITY-APPROVAL'],files:['tests/financial-document.test.ts']},
 'owner-auto-approval':{ids:['OWNER-AUTO07','OWNER-AUTO08'],files:['tests/owner-auto-approval.test.ts']},
 'staff-invite-drivers':{ids:['STAFF-INV-02'],files:['tests/staff-management.test.ts']},
 'reward-customer-selection':{ids:['RSEL-SEARCH','RSEL-DENIAL','RSEL-STALE','RSEL-ROLLBACK'],files:['tests/reward-customer-selection.test.ts']},
};
for(const file of(await fs.readdir('docs/traceability')).filter(f=>f.endsWith('-rtm.json'))){const p='docs/traceability/'+file,m=JSON.parse(await fs.readFile(p,'utf8'));let changed=false;const repair=map[file.replace('-rtm.json','')];for(const r of m.requirements){if(!r.testIds){r.testIds=[];changed=true;}
 r.testIds=r.testIds.map(id=>id.split(/\s+/)[0]);
 if(repair&&r.priority==='P0'){
 r.negativeTestDescriptions??=r.negativeTests;r.negativeTests=repair.ids;r.testFiles=[...new Set([...r.testFiles,...repair.files])];r.testIds=[...new Set([...r.testIds,...repair.ids])];if(!repair.historical)r.evidence=[...new Set([...r.evidence,'docs/settings-simple-20261129/security-regressions.txt'])];changed=true;
 }
 }if(changed){m.changeLog??=[];m.changeLog.push({date:'2026-11-29',change:'Keep original negative-test descriptions and requirement states. Link executable negative case IDs and actual successful evidence. Earlier independent-business-approval wording is superseded only by the approved Admin single-approval phase; self-privilege and qualification protections remain.'});await fs.writeFile(p,JSON.stringify(m,null,2)+'\n');}}
