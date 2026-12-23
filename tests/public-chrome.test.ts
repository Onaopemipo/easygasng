import {reviewedRetainedPredecessorSource} from '../scripts/lib/reviewed-retained-pages-20261220-source.mjs';
import {retainedUnreviewedChangedPaths} from '../scripts/lib/reviewed-retained-pages-20261220-source.mjs';
import {reviewedRetainedPagesSourceHash} from '../scripts/lib/reviewed-retained-pages-20261220-source.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {assertReviewedPublicChrome,reviewedPublicChromeSourceHash} from '../scripts/lib/reviewed-public-chrome-20261219-source.mjs';
import {withHomePolishVerificationScope,reviewedHomePolishSourceHash} from '../scripts/lib/reviewed-home-polish-20261219-source.mjs';
const phase='docs/design-system/public-chrome-20261219',hash=(b:Buffer|string)=>createHash('sha256').update(b).digest('hex');
test('PFC19-PRESERVE: original public header and analytics consent workflows remain byte-identical apart from isolated scroll-control mount',async()=>{
 const m=JSON.parse(await readFile(phase+'/source-changes.json','utf8')),file='apps/web/components/public-header.tsx',before=execFileSync('git',['show',m.baseCommit+':'+file],{encoding:'utf8'}),after=reviewedRetainedPredecessorSource(file,await readFile(file,'utf8'));
 assert.equal(after.replace('import PublicScrollControls from "./public-scroll-controls";\n','').replace('      <PublicScrollControls />\n',''),before);
 for(const f of ['apps/web/components/google-analytics.tsx','apps/web/lib/analytics-browser.ts','apps/web/components/site.tsx','apps/web/app/layout.tsx','apps/web/components/help-centre.tsx','apps/web/components/help-centre.module.css'])assert.equal(hash(await readFile(f)),reviewedRetainedPagesSourceHash(f,hash(execFileSync('git',['show',m.baseCommit+':'+f]))),f);
 assert.deepEqual(retainedUnreviewedChangedPaths(m.baseCommit,['apps/mobile', 'packages', 'database', '.github']),[]);assertReviewedPublicChrome();
});
test('PFC19-GUARD: unknown history, changed controls and forged source manifest fail closed, including async closing boundaries',async()=>{
 const path=phase+'/source-changes.json',raw=await readFile(path),m=JSON.parse(raw.toString()),f='apps/web/components/public-header.tsx';
 assert.equal(hash(reviewedRetainedPredecessorSource(f,await readFile(f))),m.sourceFiles[f].after);
 assert.equal(reviewedPublicChromeSourceHash(f,m.sourceFiles[f].before),reviewedRetainedPagesSourceHash(f,m.sourceFiles[f].after));for(const input of ['unknown',null,undefined])assert.throws(()=>reviewedPublicChromeSourceHash(f,input),/unknown public chrome baseline/);
 const control='apps/web/components/public-scroll-controls.tsx',original=await readFile(control);
 try{await writeFile(control,Buffer.concat([original,Buffer.from('\n')]));assert.throws(()=>assertReviewedPublicChrome(),/unreviewed public chrome addition/);}finally{await writeFile(control,original);}
 try{await writeFile(path,Buffer.concat([raw,Buffer.from('\n')]));assert.throws(()=>assertReviewedPublicChrome(),/manifest cannot be altered/);}finally{await writeFile(path,raw);}
 try{await assert.rejects(withHomePolishVerificationScope(async()=>{await reviewedHomePolishSourceHash('unrelated','same');await writeFile(control,Buffer.concat([original,Buffer.from('\n')]));await writeFile(control,original);}),/changed during verification scope/);}finally{await writeFile(control,original);}
 const clearance=phase+'/sticky-clearance-continuation.json',clearanceRaw=await readFile(clearance);
 try{await writeFile(clearance,Buffer.concat([clearanceRaw,Buffer.from('\n')]));assert.throws(()=>assertReviewedPublicChrome(),/clearance continuation cannot be altered/);}finally{await writeFile(clearance,clearanceRaw);}
 assertReviewedPublicChrome();
});
