import {reviewedNativeRemediesSourceHash} from '../scripts/lib/reviewed-native-remedies-20261222-source.mjs';
import {reviewedGlobalColourSourceHash} from '../scripts/lib/reviewed-global-colours-20261216-source.mjs';
import {withArchiveVerificationScope,withArchiveImmutableProof} from '../scripts/lib/reviewed-archive-verification-scope.mjs';
import {mkdtemp,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import{readFile,writeFile,stat,utimes,rename,unlink}from'node:fs/promises';
import{assertReviewedNoBuildPartials,reviewedNoBuildPartialsSourceHash,withNoBuildPartialsVerificationScope}from'../scripts/lib/reviewed-no-build-partials-20261222-source.mjs';
import{withHomePolishVerificationScope}from'../scripts/lib/reviewed-home-polish-20261219-source.mjs';
import{reviewedCurrentSourceHash}from'../scripts/lib/reviewed-current-source.mjs';
test('NB22-GUARD: exact continuation retains predecessor proofs, rejects unknown history, source/reviewer/manifest tampering, restored edits and cross-resolution reuse',async()=>{
 const p='docs/design-system/no-build-partials-20261222/source-changes.json',raw=await readFile(p),m=JSON.parse(raw.toString());
 for(const[f,e]of Object.entries(m.files)as[string,any][]){assert.equal(reviewedNoBuildPartialsSourceHash(f,e.before),reviewedNativeRemediesSourceHash(f,e.after));for(const incoming of ['unknown',undefined])assert.throws(()=>reviewedNoBuildPartialsSourceHash(f,incoming),/unknown NB22 source baseline/);}
 const f='apps/web/components/theme-provider.tsx',bytes=await readFile(f);assert.equal(await reviewedCurrentSourceHash(f,m.files[f].before),m.files[f].after);await assert.rejects(reviewedCurrentSourceHash(f,'unknown'),/unknown .* baseline|unknown historical/);
 for(const kind of ['restored-mtime','atomic-replacement','edit-and-restore']){const temp=f+'.nb22-test';try{await assert.rejects(withHomePolishVerificationScope(async()=>{await reviewedCurrentSourceHash(f,m.files[f].before);const s=await stat(f);if(kind==='atomic-replacement'){await writeFile(temp,bytes);await rename(temp,f);}else{const b=Buffer.from(bytes);b[b.length-2]^=1;await writeFile(f,b);if(kind==='edit-and-restore')await writeFile(f,bytes);else await utimes(f,s.atime,s.mtime);}}),/changed during verification scope/);}finally{await writeFile(f,bytes);await unlink(temp).catch((e:any)=>{if(e.code!=='ENOENT')throw e;});}}
 try{await writeFile(f,Buffer.concat([bytes,Buffer.from('\n')]));assert.throws(assertReviewedNoBuildPartials,/unreviewed NB22 source/);}finally{await writeFile(f,bytes);}
 try{await writeFile(p,Buffer.concat([raw,Buffer.from('\n')]));assert.throws(assertReviewedNoBuildPartials,/manifest cannot be altered/);}finally{await writeFile(p,raw);}
 const root='scripts/lib/reviewed-no-build-partials-20261222-source.mjs',rootBytes=await readFile(root);try{await writeFile(root,Buffer.concat([rootBytes,Buffer.from('\n')]));assert.throws(assertReviewedNoBuildPartials,/reviewer differs from checked-out commit/);}finally{await writeFile(root,rootBytes);}
 let started!:()=>void,release!:()=>void;const ready=new Promise<void>(r=>started=r),gate=new Promise<void>(r=>release=r);const first=withNoBuildPartialsVerificationScope(async()=>{assertReviewedNoBuildPartials();started();await gate;});await ready;
 try{await writeFile(f,Buffer.concat([bytes,Buffer.from('\n')]));await assert.rejects(withNoBuildPartialsVerificationScope(async()=>assertReviewedNoBuildPartials()),/unreviewed NB22 source/);await writeFile(f,bytes);const rejection=assert.rejects(first,/changed during verification scope/);release();await rejection;}finally{await writeFile(f,bytes);release();}
 assertReviewedNoBuildPartials();
});

test('NB22-ARCHIVE: whole-operation bounds reject edits to earlier inputs, restored time/bytes, atomic replacement, unknown histories, expired callbacks and cross-operation contamination',async()=>{
 const dir=await mkdtemp(path.join(os.tmpdir(),'easygas-nb22-archive-')),a=path.join(dir,'first.txt'),b=path.join(dir,'second.txt'),temp=path.join(dir,'replacement.txt');
 const bytes=Buffer.from('archive input one'),other=Buffer.from('archive input two'),hash=(v:any)=>createHash('sha256').update(v).digest('hex');
 const f='apps/web/components/theme-provider.tsx',m=JSON.parse(await readFile('docs/design-system/no-build-partials-20261222/source-changes.json','utf8'));
 try{
  await writeFile(a,bytes);await writeFile(b,other);
  await withArchiveVerificationScope([a,b],async()=>{assert.equal(hash(await readFile(a)),hash(bytes));assert.equal(await reviewedCurrentSourceHash(f,m.files[f].before),m.files[f].after);assert.equal(hash(await readFile(b)),hash(other));});
  for(const kind of ['restored-time','restored-bytes-and-time','atomic']){
   try{await assert.rejects(withArchiveVerificationScope([a,b],async()=>{
    assert.equal(hash(await readFile(a)),hash(bytes));const original=await stat(a);
    if(kind==='atomic'){await writeFile(temp,bytes);await rename(temp,a);}else{const edited=Buffer.from(bytes);edited[0]^=1;await writeFile(a,edited);if(kind==='restored-bytes-and-time')await writeFile(a,bytes);await utimes(a,original.atime,original.mtime);}
    assert.equal(hash(await readFile(b)),hash(other));
   }),/changed during verification scope/);}finally{await writeFile(a,bytes);await unlink(temp).catch((e:any)=>{if(e.code!=='ENOENT')throw e;});}
  }
  await assert.rejects(withArchiveVerificationScope([a,b],()=>reviewedCurrentSourceHash(f,'unknown')),/unknown .*baseline|unknown historical/);
  let started!:()=>void,release!:()=>void;const ready=new Promise<void>(r=>started=r),gate=new Promise<void>(r=>release=r);
  const first=withArchiveVerificationScope([a,b],async()=>{assert.equal(hash(await readFile(a)),hash(bytes));started();await gate;});await ready;
  try{const s=await stat(a);await writeFile(a,Buffer.from('archive edit gone'));await writeFile(a,bytes);await utimes(a,s.atime,s.mtime);
   await withArchiveVerificationScope([a,b],async()=>{assert.equal(hash(await readFile(a)),hash(bytes));assert.equal(await reviewedCurrentSourceHash(f,m.files[f].before),m.files[f].after);});
   const rejected=assert.rejects(first,/changed during verification scope/);release();await rejected;
  }finally{release();await writeFile(a,bytes);}
  let resume!:()=>void,later!:Promise<unknown>;const delayed=new Promise<void>(r=>resume=r);
  await withArchiveVerificationScope([a,b],async()=>{later=(async()=>{await delayed;return withArchiveVerificationScope([a,b],()=>reviewedCurrentSourceHash(f,m.files[f].before));})();});
  const closed=assert.rejects(later,/closed/);resume();await closed;
  await withArchiveVerificationScope([a,b],async()=>{assert.equal(hash(await readFile(a)),hash(bytes));assert.equal(await reviewedCurrentSourceHash(f,m.files[f].before),m.files[f].after);});
  const globalManifest=JSON.parse(await readFile('docs/design-system/source-changes.json','utf8')),palette='packages/design-system/colours.ts',paletteBytes=await readFile(palette),paletteBefore=globalManifest.newFiles[palette];assert(paletteBefore);
  let immutableAudits=0;const owned=Symbol('private test audit');
  await withArchiveVerificationScope([a,b],async()=>{await Promise.all([withArchiveImmutableProof(owned,async()=>{immutableAudits++;await Promise.resolve();}),withArchiveImmutableProof(owned,async()=>{immutableAudits++;})]);assert.equal(immutableAudits,1);await reviewedGlobalColourSourceHash(palette,paletteBefore);await assert.rejects(reviewedGlobalColourSourceHash(palette,'unknown'),/unknown global colour addition/);});
  await withArchiveVerificationScope([a,b],()=>withArchiveImmutableProof(owned,async()=>{immutableAudits++;}));assert.equal(immutableAudits,2,'No async audit acceptance survives an operation');
  const deep='docs/design-system/completion-followup/source-changes.json',deepBytes=await readFile(deep);
  try{await assert.rejects(withArchiveVerificationScope([a,b],async()=>{await reviewedGlobalColourSourceHash(palette,paletteBefore);const st=await stat(deep);await writeFile(deep,Buffer.concat([deepBytes,Buffer.from('\n')]));await writeFile(deep,deepBytes);await utimes(deep,st.atime,st.mtime);await reviewedGlobalColourSourceHash(palette,paletteBefore);}),/changed during verification scope/);}finally{await writeFile(deep,deepBytes);}
  let spoofRefused=false;try{await assert.rejects(withArchiveVerificationScope([palette],async()=>{await withArchiveImmutableProof(Symbol('private global colour additions'),async()=>{});await writeFile(palette,Buffer.concat([paletteBytes,Buffer.from('\n')]));try{try{await reviewedGlobalColourSourceHash('unrelated','same');}catch(error){assert.match(String(error),/unreviewed|changed during verification scope/);spoofRefused=true;}}finally{await writeFile(palette,paletteBytes);}}),/changed during verification scope/);assert(spoofRefused,'A caller-created Symbol must not suppress the real audit');}finally{await writeFile(palette,paletteBytes);}
  const recursive=Symbol('recursive audit');await assert.rejects(withArchiveVerificationScope([a,b],()=>withArchiveImmutableProof(recursive,()=>withArchiveImmutableProof(recursive,async()=>{}))),/recursive immutable proof dependency/);
  const retryProof=Symbol('failed immutable audit');let attempts=0;
  await withArchiveVerificationScope([a,b],async()=>{await assert.rejects(withArchiveImmutableProof(retryProof,async()=>{attempts++;throw Error('probe failure');}),/probe failure/);await withArchiveImmutableProof(retryProof,async()=>{attempts++;});assert.equal(attempts,2,'A rejected immutable audit must never be cached');});
  const isolated=Symbol('concurrent immutable audit');let auditStarted!:()=>void,auditRelease!:()=>void,isolatedRuns=0;const auditReady=new Promise<void>(r=>auditStarted=r),auditGate=new Promise<void>(r=>auditRelease=r);
  const operationA=withArchiveVerificationScope([a,b],()=>withArchiveImmutableProof(isolated,async()=>{isolatedRuns++;auditStarted();await auditGate;}));await auditReady;
  try{await withArchiveVerificationScope([a,b],()=>withArchiveImmutableProof(isolated,async()=>{isolatedRuns++;}));assert.equal(isolatedRuns,2,'Concurrent operations must not share pending or completed audits');}finally{auditRelease();await operationA;}
  let complete!:()=>void,pending!:Promise<unknown>;const unfinished=new Promise<void>(r=>complete=r);
  await assert.rejects(withArchiveVerificationScope([a,b],async()=>{pending=withArchiveImmutableProof(Symbol('unfinished audit'),()=>unfinished);}),/unfinished asynchronous proofs/);
  const unfinishedReject=assert.rejects(pending,/closed/);complete();await unfinishedReject;
 }finally{await rm(dir,{recursive:true,force:true});}
});
