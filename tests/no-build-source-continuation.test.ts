import {withArchiveVerificationScope} from '../scripts/lib/reviewed-archive-verification-scope.mjs';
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
 for(const[f,e]of Object.entries(m.files)as[string,any][]){assert.equal(reviewedNoBuildPartialsSourceHash(f,e.before),e.after);for(const incoming of ['unknown',undefined])assert.throws(()=>reviewedNoBuildPartialsSourceHash(f,incoming),/unknown NB22 source baseline/);}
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
 }finally{await rm(dir,{recursive:true,force:true});}
});
