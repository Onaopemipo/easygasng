import{reviewedOfflineLocalSourceHash}from'../scripts/lib/reviewed-offline-local-source.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import{readFile,writeFile}from'node:fs/promises';import{createHash}from'node:crypto';import{execFileSync}from'node:child_process';
import{reviewedLocalCompletionSourceHash}from'../scripts/lib/reviewed-local-completion-source.mjs';
const hash=(v:Uint8Array)=>createHash('sha256').update(v).digest('hex');
test('LOCAL02-SOURCE: every authorised application delta has an exact committed predecessor; unrelated source and unknown claims cannot advance',async()=>{
 const m=JSON.parse(await readFile('docs/completion-local-20261202/source-changes.json','utf8'));assert.equal(Object.keys(m.sourceFiles).length,32);
 for(const[file,e]of Object.entries(m.sourceFiles)as[string,any][]){if(e.before)assert.equal(hash(execFileSync('git',['show',m.baseCommit+':'+file],{maxBuffer:32*1024*1024})),e.before,file);assert.equal(await reviewedLocalCompletionSourceHash(file,e.before),await reviewedOfflineLocalSourceHash(file,e.after),file);}
 await assert.rejects(()=>reviewedLocalCompletionSourceHash('apps/web/lib/payments/refunds.ts','0'.repeat(64)),/unknown local completion/);assert.equal(await reviewedLocalCompletionSourceHash('unrelated/source','unchanged'),'unchanged');
});
test('LOCAL02-TAMPER: altered application bytes or a forged scope manifest fail closed without rewriting any historical evidence',async()=>{
 const mpath='docs/completion-local-20261202/source-changes.json',manifest=await readFile(mpath),m=JSON.parse(manifest.toString()),file='apps/web/lib/payments/refunds.ts',original=await readFile(file);
 try{await writeFile(file,Buffer.concat([original,Buffer.from('\n// Isolated synthetic source tamper\n')]));await assert.rejects(()=>reviewedLocalCompletionSourceHash(file,m.sourceFiles[file].before),/(?:unreviewed (current|required-only forms) source|unreviewed global colour (?:source|addition))/);}finally{await writeFile(file,original);}
 try{await writeFile(mpath,JSON.stringify({...m,sourceFiles:{}}));await assert.rejects(()=>reviewedLocalCompletionSourceHash(file,m.sourceFiles[file].before),/manifest cannot be altered/);}finally{await writeFile(mpath,manifest);}
});
