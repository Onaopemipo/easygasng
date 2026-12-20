import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {reviewedSidebarInteractionSourceHash} from '../scripts/lib/reviewed-sidebar-interaction-20261220-source.mjs';
import {withHomePolishVerificationScope,reviewedHomePolishSourceHash} from '../scripts/lib/reviewed-home-polish-20261219-source.mjs';
test('NAV20-GUARD: exact sidebar continuation rejects unknown histories, modified CSS, forged manifest and mutations restored inside a verification scope',async()=>{
 const path='docs/design-system/sidebar-menu-contrast-20261220/source-changes.json',raw=await readFile(path),m=JSON.parse(raw.toString()),file='apps/web/app/colours.css',bytes=await readFile(file);
 assert.equal(reviewedSidebarInteractionSourceHash(file,m.sourceFiles[file].before),m.sourceFiles[file].after);
 for(const value of ['unknown',null,undefined])assert.throws(()=>reviewedSidebarInteractionSourceHash(file,value),/unknown sidebar interaction baseline/);
 try{await writeFile(file,Buffer.concat([bytes,Buffer.from('\nbody{display:none}\n')]));assert.throws(()=>reviewedSidebarInteractionSourceHash('unrelated','same'),/unreviewed global colour addition/);}finally{await writeFile(file,bytes);}
 try{await writeFile(path,Buffer.concat([raw,Buffer.from('\n')]));assert.throws(()=>reviewedSidebarInteractionSourceHash('unrelated','same'),/manifest cannot be altered/);}finally{await writeFile(path,raw);}
 try{await assert.rejects(withHomePolishVerificationScope(async()=>{await reviewedHomePolishSourceHash('unrelated','same');await writeFile(file,Buffer.concat([bytes,Buffer.from('\n')]));await writeFile(file,bytes);}),/changed during verification scope/);}finally{await writeFile(file,bytes);}
 assert.equal(reviewedSidebarInteractionSourceHash('unrelated','same'),'same');
});
