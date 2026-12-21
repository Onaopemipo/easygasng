import {retainedUnreviewedChangedPaths} from '../scripts/lib/reviewed-retained-pages-20261220-source.mjs';
import {reviewedRetainedPagesSourceHash,reviewedRetainedPredecessorSource} from '../scripts/lib/reviewed-retained-pages-20261220-source.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,writeFile,stat,utimes,rename,unlink} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import ts from 'typescript';
import {productPageStops,randomProductPage,productRotationAllowed,shuffledProductIndexes} from '../apps/web/lib/home-products-rotation';
import {reviewedHomePolishSourceHash,withHomePolishVerificationScope} from '../scripts/lib/reviewed-home-polish-20261219-source.mjs';
const phase='docs/design-system/home-polish-20261219';
const hash=(b:Buffer|string)=>createHash('sha256').update(b).digest('hex');
test('HP19-ROTATION: random pages never repeat or escape bounds; incomplete rows remain reachable; shuffle retains every product',()=>{
 for(const pages of [1,2,3,8])for(let current=0;current<pages;current++)for(const draw of [0,.15,.5,.99,1]){const next=randomProductPage(current,pages,()=>draw);assert.ok(next>=0&&next<pages);if(pages>1)assert.notEqual(next,current);}
 assert.deepEqual(productPageStops(8,4,250,1000),[0,1000]);assert.deepEqual(productPageStops(5,4,250,250),[0,250]);assert.deepEqual(productPageStops(2,4,250,0),[0]);assert.deepEqual(productPageStops(8,1,300,2100),[0,300,600,900,1200,1500,1800,2100]);
 const mixed=shuffledProductIndexes(8,()=>0);assert.notDeepEqual(mixed,[0,1,2,3,4,5,6,7]);assert.deepEqual([...mixed].sort((a,b)=>a-b),[0,1,2,3,4,5,6,7]);assert.deepEqual(shuffledProductIndexes(0),[]);
});
test('HP19-PAUSE: autoplay stops on reduced motion,focus,hover,hidden document,offscreen,pause and single-page catalogues',()=>{
 const active={enabled:true,reducedMotion:false,focused:false,hovered:false,inView:true,documentVisible:true,pages:2};assert.equal(productRotationAllowed(active),true);
 for(const override of [{enabled:false},{reducedMotion:true},{focused:true},{hovered:true},{inView:false},{documentVisible:false},{pages:1}])assert.equal(productRotationAllowed({...active,...override}),false);
});
function functions(source:string){return Object.fromEntries(ts.createSourceFile('site.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX).statements.filter(ts.isFunctionDeclaration).map(n=>[n.name!.text,n.getText()]));}
function attributes(source:string,pattern:RegExp){const found:string[]=[];const root=ts.createSourceFile('site.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);function visit(n:ts.Node){if(ts.isJsxAttribute(n)&&pattern.test(n.name.getText(root)))found.push(n.getText(root));ts.forEachChild(n,visit);}visit(root);return found;}
test('HP19-PRESERVE: exact app baseline except approved presentation; all auth,checkout,API,content,footer links and product actions retained',async()=>{
 const baseline=JSON.parse(await readFile(phase+'/baseline.json','utf8'));
 for(const[f,h]of Object.entries(baseline.files)){const bytes=await readFile(f).catch(e=>{if(e.code==='ENOENT')return null;throw e;});assert.equal(bytes===null?null:hash(bytes),await reviewedHomePolishSourceHash(f,h),f);}
 const f='apps/web/components/site.tsx',before=execFileSync('git',['show',baseline.baseCommit+':'+f],{encoding:'utf8'}),after=reviewedRetainedPredecessorSource(f,await readFile(f,'utf8')),old=functions(before),now=functions(after);
 assert.deepEqual(Object.keys(now),Object.keys(old));const help=JSON.parse(await readFile('docs/design-system/help-centre-20261219/source-changes.json','utf8'));assert.equal(hash(now.ContentPage),help.contentPage.after,'Exact approved help presentation only');now.ContentPage=old.ContentPage;assert.deepEqual(Object.keys(old).filter(name=>old[name]!==now[name]),['Home','ProductGrid','Footer']);
 assert.deepEqual(attributes(now.ProductGrid,/^on[A-Z]|disabled|href|title|aria-label/),attributes(old.ProductGrid,/^on[A-Z]|disabled|href|title|aria-label/));
 assert.deepEqual(attributes(now.Footer,/^href|target|rel$/),attributes(old.Footer,/^href|target|rel$/));
 const text=(s:string)=>{const a:string[]=[];const root=ts.createSourceFile('site.tsx',s,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);function v(n:ts.Node){if(ts.isJsxText(n))a.push(n.text.trim().replace(/\s+/g,' '));ts.forEachChild(n,v);}v(root);return a.filter(Boolean);};assert.deepEqual(text(now.Footer),text(old.Footer));
 assert.deepEqual(retainedUnreviewedChangedPaths(baseline.baseCommit,['apps/mobile', 'packages', 'database', '.github']),[]);
});
test('HP19-SOURCE: approved continuation fails closed for unknown history,same-size edits and forged manifests',async()=>{
 const manifest=phase+'/source-changes.json',raw=await readFile(manifest),m=JSON.parse(raw.toString());const f='apps/web/app/commerce.css';assert.equal(await reviewedHomePolishSourceHash(f,m.sourceFiles[f].before),m.sourceFiles[f].after);await assert.rejects(reviewedHomePolishSourceHash(f,'unknown'),/unknown homepage baseline/);
 const css=await readFile(f);try{const changed=Buffer.from(css);changed[changed.length-2]=changed[changed.length-2]===32?9:32;await writeFile(f,changed);await assert.rejects(reviewedHomePolishSourceHash('unrelated','same'),/unreviewed homepage source/);}finally{await writeFile(f,css);}
 try{await writeFile(manifest,Buffer.concat([raw,Buffer.from('\n')]));await assert.rejects(reviewedHomePolishSourceHash('unrelated','same'),/manifest cannot be altered/);}finally{await writeFile(manifest,raw);}
});

test('HP19-SCOPE-IDENTITY: async proof exit rejects same-size edits with restored mtime,atomic replacement and restored manifests',async()=>{
 const m=JSON.parse(await readFile(phase+'/source-changes.json','utf8')),f='apps/web/app/commerce.css',original=await readFile(f);
 for(const kind of ['same-size-restored-mtime','atomic-replacement']){
  const temp=f+'.hp19-scope-test';
  try{await assert.rejects(withHomePolishVerificationScope(async()=>{
   assert.equal(await reviewedHomePolishSourceHash(f,m.sourceFiles[f].before),m.sourceFiles[f].after);
   if(kind==='atomic-replacement'){await writeFile(temp,original);await rename(temp,f);}else{const metadata=await stat(f),changed=Buffer.from(original);changed[changed.length-2]=changed[changed.length-2]===32?9:32;await writeFile(f,changed);await utimes(f,metadata.atime,metadata.mtime);}
   // A nested proof is provisional until the outer async scope checks its exit.
   assert.equal(await reviewedHomePolishSourceHash(f,m.sourceFiles[f].before),m.sourceFiles[f].after);
  }),/changed during verification scope/);}finally{await writeFile(f,original);await unlink(temp).catch(e=>{if(e.code!=='ENOENT')throw e;});}
 }
 const manifest=phase+'/ci-source-continuation.json',raw=await readFile(manifest);
 try{await assert.rejects(withHomePolishVerificationScope(async()=>{await reviewedHomePolishSourceHash(f,m.sourceFiles[f].before);await writeFile(manifest,Buffer.concat([raw,Buffer.from('\n')]));await writeFile(manifest,raw);}),/changed during verification scope/);}finally{await writeFile(manifest,raw);}
 assert.equal(await withHomePolishVerificationScope(()=>reviewedHomePolishSourceHash(f,m.sourceFiles[f].before)),m.sourceFiles[f].after);
});
test('HP19-SCOPE-ISOLATION: concurrent async resolutions cannot reuse another resolution proof;unknown histories still fail',async()=>{
 const m=JSON.parse(await readFile(phase+'/source-changes.json','utf8')),f='apps/web/app/commerce.css',raw=await readFile(f);let release!:()=>void,started!:()=>void;const gate=new Promise<void>(resolve=>{release=resolve;}),ready=new Promise<void>(resolve=>{started=resolve;});
 const first=withHomePolishVerificationScope(async()=>{await reviewedHomePolishSourceHash(f,m.sourceFiles[f].before);started();await gate;return reviewedHomePolishSourceHash(f,m.sourceFiles[f].before);});
 await ready;
 try{await writeFile(f,Buffer.concat([raw,Buffer.from('\n')]));await assert.rejects(withHomePolishVerificationScope(()=>reviewedHomePolishSourceHash('unrelated','same')),/unreviewed homepage source/);await writeFile(f,raw);assert.equal(await withHomePolishVerificationScope(()=>reviewedHomePolishSourceHash(f,m.sourceFiles[f].before)),m.sourceFiles[f].after);const rejected=assert.rejects(first,/changed during verification scope/);release();await rejected;await assert.rejects(withHomePolishVerificationScope(()=>reviewedHomePolishSourceHash(f,'unknown')),/unknown homepage baseline/);}finally{await writeFile(f,raw);release();}
});

test('HP19-SCOPE-ENTRY: entry wrapper retains the complete original resolver and rejects forged operator source or continuation',async()=>{
 const path=phase+'/ci-entry-continuation.json',raw=await readFile(path),m=JSON.parse(raw.toString()),f='scripts/lib/reviewed-current-source.mjs',e=m.operatorFiles[f],before=execFileSync('git',['show',m.baseCommit+':'+f],{encoding:'utf8'}),current=await readFile(f,'utf8'),historicalCurrent=reviewedRetainedPredecessorSource(f,current);
 assert.equal(historicalCurrent.replace("import {withHomePolishVerificationScope} from './reviewed-home-polish-20261219-source.mjs';\n",'').replace('export async function reviewedCurrentSourceHash(file,incoming){return withHomePolishVerificationScope(()=>resolveCurrentSourceHash(file,incoming));}\nasync function resolveCurrentSourceHash(file,incoming){','export async function reviewedCurrentSourceHash(file,incoming){'),before);
 const sf='scripts/lib/reviewed-sidebar-resize-20261219-source.mjs',sb=execFileSync('git',['show',m.baseCommit+':'+sf],{encoding:'utf8'}),sa=await readFile(sf,'utf8');assert.equal(sa.replace("import {withHomePolishVerificationScope} from './reviewed-home-polish-20261219-source.mjs';\n",'').replace('export async function reviewedSidebarResizeSourceHash(file,incoming){return withHomePolishVerificationScope(()=>resolveSidebarResizeSourceHash(file,incoming));}\nasync function resolveSidebarResizeSourceHash(file,incoming){','export async function reviewedSidebarResizeSourceHash(file,incoming){'),sb);assert.equal(hash(sb),m.operatorFiles[sf].before);assert.equal(hash(sa),m.operatorFiles[sf].after);
 assert.equal(hash(before),e.before);assert.equal(hash(historicalCurrent),e.after);assert.equal(hash(current),reviewedRetainedPagesSourceHash(f,e.after));assert.equal(await reviewedHomePolishSourceHash(f,e.before),reviewedRetainedPagesSourceHash(f,e.after));await assert.rejects(reviewedHomePolishSourceHash(f,'unknown'),/unknown homepage baseline/);
 try{await writeFile(f,current+'\n');await assert.rejects(withHomePolishVerificationScope(()=>reviewedHomePolishSourceHash('unrelated','same')),/unreviewed homepage source/);}finally{await writeFile(f,current);}
 try{await writeFile(path,Buffer.concat([raw,Buffer.from('\n')]));await assert.rejects(withHomePolishVerificationScope(()=>reviewedHomePolishSourceHash('unrelated','same')),/entry manifest cannot be altered/);}finally{await writeFile(path,raw);}
});
