import {reviewedCurrentSourceHash} from '../../scripts/lib/reviewed-current-source.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
/** Keep prior releases immutable while allowing only this verified, bounded successor. */
export async function assertReviewedDefaultBranchSource(path:string,previousHash:unknown,previousDeployment:string){
 const current=createHash('sha256').update(await readFile(path)).digest('hex');if(current===previousHash)return;
 const m=JSON.parse(await readFile('docs/traceability/lagos-default-rtm.json','utf8')),s=JSON.parse(await readFile('docs/lagos-default/evidence/release-source.json','utf8'));
 assert(m.supersedes?.includes('RADD-RELEASE/RSEL-RELEASE current source bytes for Lagos defaults only'));
 assert(m.requirements.every((r:any)=>r.status==='VERIFIED_COMPLETE'));assert.equal(s.status,'PASS');assert.equal(s.baselineDeployment,previousDeployment);assert.equal(s.allUploadedSha1Match,true);assert.equal(await reviewedCurrentSourceHash(path,s.sourceSha256[path]??previousHash),current,path);
}
