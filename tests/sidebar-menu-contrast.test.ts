import {reviewedRetainedPagesSourceHash} from '../scripts/lib/reviewed-retained-pages-20261220-source.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {reviewedSidebarInteractionSourceHash} from '../scripts/lib/reviewed-sidebar-interaction-20261220-source.mjs';
import {withHomePolishVerificationScope,reviewedHomePolishSourceHash} from '../scripts/lib/reviewed-home-polish-20261219-source.mjs';
test('NAV20-GUARD: exact sidebar continuation rejects unknown histories, modified CSS, forged manifest and mutations restored inside a verification scope',async()=>{
 const path='docs/design-system/sidebar-menu-contrast-20261220/source-changes.json',raw=await readFile(path),m=JSON.parse(raw.toString()),file='apps/web/app/colours.css',bytes=await readFile(file);
 assert.equal(reviewedSidebarInteractionSourceHash(file,m.sourceFiles[file].before),reviewedRetainedPagesSourceHash(file,m.sourceFiles[file].after));
 for(const value of ['unknown',null,undefined])assert.throws(()=>reviewedSidebarInteractionSourceHash(file,value),/unknown sidebar interaction baseline/);
 try{await writeFile(file,Buffer.concat([bytes,Buffer.from('\nbody{display:none}\n')]));assert.throws(()=>reviewedSidebarInteractionSourceHash('unrelated','same'),/unreviewed global colour addition/);}finally{await writeFile(file,bytes);}
 try{await writeFile(path,Buffer.concat([raw,Buffer.from('\n')]));assert.throws(()=>reviewedSidebarInteractionSourceHash('unrelated','same'),/manifest cannot be altered/);}finally{await writeFile(path,raw);}
 try{await assert.rejects(withHomePolishVerificationScope(async()=>{await reviewedHomePolishSourceHash('unrelated','same');await writeFile(file,Buffer.concat([bytes,Buffer.from('\n')]));await writeFile(file,bytes);}),/changed during verification scope/);}finally{await writeFile(file,bytes);}
 assert.equal(reviewedSidebarInteractionSourceHash('unrelated','same'),'same');
});

// RC20 keeps the earlier NAV20 cases above; these exercise the new exact continuation.
test('RC20-GUARD: exact source continuation rejects unknown hashes, additions, removals, restored timestamps, atomic replacement and forged manifests',async()=>{
 const {assertReviewedRetainedPages,withRetainedPagesVerificationScope,reviewedRetainedPagesSourceHash}=await import('../scripts/lib/reviewed-retained-pages-20261220-source.mjs');
 const {stat,utimes,rename,unlink}=await import('node:fs/promises');
 const root='scripts/lib/reviewed-retained-pages-20261220-source.mjs',rootBytes=await readFile(root);try{await writeFile(root,Buffer.concat([rootBytes,Buffer.from('\n')]));assert.throws(assertReviewedRetainedPages,/reviewer differs from checked-out commit/);}finally{await writeFile(root,rootBytes);}
 const path='docs/design-system/retained-pages-contrast-20261220/source-changes.json',raw=await readFile(path),m=JSON.parse(raw.toString());
 const {reviewedNoBuildPartialsSourceHash}=await import('../scripts/lib/reviewed-no-build-partials-20261222-source.mjs');
 for(const[f,e]of Object.entries(m.files) as [string,any][]){const current=reviewedNoBuildPartialsSourceHash(f,e.after);assert.equal(reviewedRetainedPagesSourceHash(f,e.before),current);assert.equal(reviewedRetainedPagesSourceHash(f,e.after),current);assert.equal(reviewedRetainedPagesSourceHash(f,current),current);for(const value of ['unknown',undefined])assert.throws(()=>reviewedRetainedPagesSourceHash(f,value),/unknown retained-page baseline/);}
 const f='apps/web/components/retained-read-store.ts',original=await readFile(f),removed='apps/web/app/loading.tsx';
 const {reviewedCurrentSourceHash}=await import('../scripts/lib/reviewed-current-source.mjs');assert.equal(await reviewedCurrentSourceHash(removed,m.files[removed].before),null);await assert.rejects(reviewedCurrentSourceHash(removed,'unknown'),/unknown historical source hash|unknown .* baseline/);
 const {retainedCurrentFileHash}=await import('../scripts/lib/reviewed-retained-pages-20261220-source.mjs');assert.equal(retainedCurrentFileHash(removed),null);assert.throws(()=>retainedCurrentFileHash('apps/web/app/not-an-approved-removal.tsx'),/missing path has no approved exact removal/);
 for(const kind of ['same-size-restored-mtime','atomic-replacement','edit-and-restore']){const temp=f+'.rc20-test';try{await assert.rejects(withRetainedPagesVerificationScope(async()=>{assertReviewedRetainedPages();const s=await stat(f);if(kind==='atomic-replacement'){await writeFile(temp,original);await rename(temp,f);}else{const changed=Buffer.from(original);changed[changed.length-2]^=1;await writeFile(f,changed);if(kind==='edit-and-restore')await writeFile(f,original);else await utimes(f,s.atime,s.mtime);}await Promise.resolve();}),/changed during verification scope/);}finally{await writeFile(f,original);await unlink(temp).catch((e:any)=>{if(e.code!=='ENOENT')throw e;});}}
 try{await writeFile(f,Buffer.concat([original,Buffer.from('\n')]));assert.throws(assertReviewedRetainedPages,/unreviewed retained-page source/);}finally{await writeFile(f,original);}
 try{await assert.rejects(withRetainedPagesVerificationScope(async()=>{assertReviewedRetainedPages();await writeFile(removed,'// transient restored loader');await unlink(removed);}),/changed during verification scope/);}finally{await unlink(removed).catch((e:any)=>{if(e.code!=='ENOENT')throw e;});}
 try{await writeFile(removed,'// unexpected restored loader');assert.throws(assertReviewedRetainedPages,/reviewed removal must remain absent/);}finally{await unlink(removed);}
 try{await writeFile(path,Buffer.concat([raw,Buffer.from('\n')]));assert.throws(assertReviewedRetainedPages,/manifest cannot be altered/);}finally{await writeFile(path,raw);}
 let start!:()=>void,release!:()=>void;const ready=new Promise<void>(r=>start=r),gate=new Promise<void>(r=>release=r);
 const first=withRetainedPagesVerificationScope(async()=>{assertReviewedRetainedPages();start();await gate;});await ready;
 try{await writeFile(f,Buffer.concat([original,Buffer.from('\n')]));await assert.rejects(withRetainedPagesVerificationScope(async()=>assertReviewedRetainedPages()),/unreviewed retained-page source/);await writeFile(f,original);assertReviewedRetainedPages();const rejected=assert.rejects(first,/changed during verification scope/);release();await rejected;}finally{await writeFile(f,original);release();}
 const {withRetainedResolutionProof}=await import('../scripts/lib/reviewed-retained-pages-20261220-source.mjs');
 const css='apps/web/app/colours.css',cssBytes=await readFile(css),proof=Symbol('test-only');let audits=0;
 await withRetainedPagesVerificationScope(async()=>{withRetainedResolutionProof(proof,[css],()=>{audits++;});withRetainedResolutionProof(proof,[css],()=>{audits++;});});assert.equal(audits,1);
 await withRetainedPagesVerificationScope(async()=>{withRetainedResolutionProof(proof,[css],()=>{audits++;});});assert.equal(audits,2,'No proof acceptance survives its resolution');
 try{await assert.rejects(withRetainedPagesVerificationScope(async()=>{withRetainedResolutionProof(proof,[css],()=>{});await writeFile(css,Buffer.concat([cssBytes,Buffer.from('\n')]));await writeFile(css,cssBytes);withRetainedResolutionProof(proof,[css],()=>{});}),/changed during verification scope/);}finally{await writeFile(css,cssBytes);}
 try{await withRetainedPagesVerificationScope(async()=>{withRetainedResolutionProof(Symbol('SidebarInteraction'),[],()=>{});await writeFile(css,Buffer.concat([cssBytes,Buffer.from('\n')]));assert.throws(()=>reviewedSidebarInteractionSourceHash('unrelated','same'),/unreviewed/);});}finally{await writeFile(css,cssBytes);}
 assertReviewedRetainedPages();
});
