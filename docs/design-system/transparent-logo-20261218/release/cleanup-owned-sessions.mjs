import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const privateFile='.data/transparent-logo-20261218/sessions.json',out='docs/design-system/transparent-logo-20261218/release/cleanup-hosted.json',base='https://easygas-client-demo.vercel.app';
const sessions=JSON.parse(await fs.readFile(privateFile,'utf8')),cases=[];
for(const [role,token]of Object.entries(sessions)){
 const headers={origin:base,'content-type':'application/json','x-easygas-client':'native',authorization:'Bearer '+token};
 const logout=await fetch(base+'/api/logout',{method:'POST',headers,body:'{}',signal:AbortSignal.timeout(45000)});
 assert([200,401].includes(logout.status),role+' logout status');
 const me=await fetch(base+'/api/me',{headers,signal:AbortSignal.timeout(45000)});assert.equal(me.status,401,role+' owned session remains usable');
 delete sessions[role];await fs.writeFile(privateFile,JSON.stringify(sessions),{mode:0o600});
 cases.push({id:'WLOGO18-CLEANUP-'+role.toUpperCase(),status:'PASS',logoutStatus:logout.status,subsequentMeStatus:me.status,detail:logout.status===200?'Owned session revoked and confirmed invalid.':'Owned session already invalid; confirmed401 before dropping local reference.'});
}
assert.deepEqual(sessions,{});await fs.writeFile(out,JSON.stringify({status:'PASS',total:cases.length,passed:cases.length,failed:0,cases,onlyVerifierOwnedSessions:true,remainingOwnedSessionReferences:0,businessWrites:0,newMobileBuildOrExport:false},null,2)+'\n');console.log('PASS: '+cases.length+'owned verifier sessions are unusable; local references cleared.');
