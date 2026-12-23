import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,writeFile,stat,utimes,rename,unlink} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {assertReviewedBrowserCommercial,reviewedBrowserCommercialSourceHash,reviewedBrowserCommercialPredecessorSource} from '../scripts/lib/reviewed-browser-commercial-20261223-source.mjs';
import {assertReviewedNoBuildPartials,withNoBuildPartialsVerificationScope} from '../scripts/lib/reviewed-no-build-partials-20261222-source.mjs';
const hash=(v:any)=>createHash('sha256').update(v).digest('hex');
test('BC23 SOURCE: exact inline-link continuation rejects unknown baselines and changed UI, reviewer or manifest',async()=>{
 const path='docs/design-system/browser-commercial-20261223/source-changes.json',raw=await readFile(path),m=JSON.parse(raw.toString());
 for(const[f,e]of Object.entries(m.files)as[string,any][]){assert.equal(reviewedBrowserCommercialSourceHash(f,e.before),e.after);assert.equal(reviewedBrowserCommercialSourceHash(f,e.after),e.after);for(const invalid of['unapproved',undefined])assert.throws(()=>reviewedBrowserCommercialSourceHash(f,invalid),/unknown browser commercial baseline/);if(e.before!==null)assert.equal(hash(reviewedBrowserCommercialPredecessorSource(f,await readFile(f))),e.before);}
 for(const[f,pattern]of [['apps/web/app/browser-accessibility.css',/unreviewed browser commercial source/],[path,/manifest cannot be altered/],['scripts/lib/reviewed-browser-commercial-20261223-source.mjs',/reviewer differs from checked-out commit/]]as const){const bytes=await readFile(f);try{await writeFile(f,Buffer.concat([bytes,Buffer.from('\n')]));assert.throws(assertReviewedBrowserCommercial,pattern);assert.throws(assertReviewedNoBuildPartials,pattern);}finally{await writeFile(f,bytes);}}
 assertReviewedNoBuildPartials();
});
test('BC23 SCOPE: CSS restored-time, restored-bytes and atomic replacement remain detectable at scope closure',async()=>{
 const f='apps/web/app/browser-accessibility.css',bytes=await readFile(f),temp=f+'.bc23-test';for(const mode of['restored-time','restored-bytes','atomic']){try{await assert.rejects(withNoBuildPartialsVerificationScope(async()=>{assertReviewedNoBuildPartials();const old=await stat(f);if(mode==='atomic'){await writeFile(temp,bytes);await rename(temp,f);}else{const b=Buffer.from(bytes);b[b.length-2]^=1;await writeFile(f,b);if(mode==='restored-bytes')await writeFile(f,bytes);await utimes(f,old.atime,old.mtime);}}),/changed during verification scope/);}finally{await writeFile(f,bytes);await unlink(temp).catch((e:any)=>{if(e.code!=='ENOENT')throw e;});}await withNoBuildPartialsVerificationScope(async()=>assertReviewedNoBuildPartials());}
});
test('BC23 PRESERVATION: inline links gain a non-colour cue without changing palette, root layout behaviour or previous assertions',async()=>{
 const m=JSON.parse(await readFile('docs/design-system/browser-commercial-20261223/source-changes.json','utf8'));const old=execFileSync('git',['show',m.baseCommit+':apps/web/app/layout.tsx'],{encoding:'utf8'}),current=await readFile('apps/web/app/layout.tsx','utf8');assert.equal(current.replace('import "./browser-accessibility.css";\n',''),old);
 const css=await readFile('apps/web/app/browser-accessibility.css','utf8');assert.match(css,/main p a\[href\]/);assert.match(css,/text-decoration-line: underline/);assert.doesNotMatch(css,/(?:background|color)\s*:/);assert.doesNotMatch(css,/!important/);
 const header=await readFile('apps/web/components/public-header.tsx','utf8'),input=header.slice(header.indexOf('<input'),header.indexOf('</form>'));assert.doesNotMatch(input.slice(0,input.indexOf('/>')),/aria-expanded/);assert.match(input.slice(input.indexOf('<button')),/aria-expanded=\{searchState !== "idle"\}/);assert.match(input,/aria-controls=\{searchState !== "idle" \? "public-search-results" : undefined\}/);
 const f='scripts/lib/reviewed-no-build-acceptance-20261223-source.mjs',previous=execFileSync('git',['show',m.baseCommit+':'+f],{encoding:'utf8'}),next=await readFile(f,'utf8');const calls=(s:string)=>s.match(/assert(?:\.\w+)?\([^;]+?\);/g)??[];for(const call of calls(previous))assert(next.includes(call),'preserve previous assertion: '+call);
});
