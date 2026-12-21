import {retainedUnreviewedChangedPaths} from '../scripts/lib/reviewed-retained-pages-20261220-source.mjs';
import {reviewedHomePolishSourceHash} from '../scripts/lib/reviewed-home-polish-20261219-source.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,writeFile,stat,utimes} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import postcss from 'postcss';
import {reviewedCommerceSourceHash} from '../scripts/lib/reviewed-commerce-20261219-source.mjs';
const phase='docs/design-system/aqverin-20261219';
const hash=(b:Buffer|string)=>createHash('sha256').update(b).digest('hex');
test('AQ19-PRESERVE: every existing application, native, asset, route, config, SEO, analytics and security source byte stays intact except one CSS import',async()=>{
 const b=JSON.parse(await readFile(phase+'/baseline.json','utf8'));
 assert.ok(Object.keys(b.files).length>=680);
 for(const [f,h]of Object.entries(b.files)){
  const bytes=await readFile(f).catch(e=>{if(e.code==='ENOENT')return null;throw e;});
  if(f==='apps/web/app/aurora.css')assert.equal(hash(bytes!.toString().replace(/^@import "\.\/commerce.css";\n/,'')),h,f);
  else assert.equal(bytes===null?null:hash(bytes),await reviewedHomePolishSourceHash(f,h),f);
 }
 assert.deepEqual(retainedUnreviewedChangedPaths(b.baseCommit,['apps/mobile']),[]);
});
test('AQ19-SOURCE: approved historical continuation fails closed for unknown history, same-size stylesheet tampering and forged manifest',async()=>{
 const m=JSON.parse(await readFile(phase+'/source-changes.json','utf8'));
 assert.equal(await reviewedCommerceSourceHash('apps/web/app/aurora.css',m.sourceFiles['apps/web/app/aurora.css'].before),m.sourceFiles['apps/web/app/aurora.css'].after);
 await assert.rejects(reviewedCommerceSourceHash('apps/web/app/aurora.css','unapproved-history'),/unknown commerce baseline/);
 const f='apps/web/app/commerce.css',original=await readFile(f),stamp=await stat(f);
 try{const changed=Buffer.from(original);changed[changed.length-2]=changed[changed.length-2]===32?9:32;await writeFile(f,changed);await utimes(f,stamp.atime,stamp.mtime);await assert.rejects(reviewedCommerceSourceHash('unrelated','same'),/unreviewed commerce addition/);}finally{await writeFile(f,original);}
 const p=phase+'/source-changes.json',raw=await readFile(p);try{await writeFile(p,Buffer.concat([raw,Buffer.from('\n')]));await assert.rejects(reviewedCommerceSourceHash('unrelated','same'),/manifest cannot be altered/);}finally{await writeFile(p,raw);}
 assert.equal(await reviewedCommerceSourceHash('unrelated','same'),'same');
});
test('AQ19-MOTION: finite motion respects reduced-motion; presentation uses existing tokens and no remote template imports or hidden controls',async()=>{
 const css=await readFile('apps/web/app/commerce.css','utf8'),ast=postcss.parse(css);assert.doesNotMatch(css,/https?:|@import|infinite|visibility\s*:\s*hidden|(?:^|[;{])\s*content\s*:/);
 ast.walkDecls('display',d=>{if(d.value==='none')assert.equal((d.parent as any).selector,'html[data-theme] body .compact-home #home-products::-webkit-scrollbar','Only the explicitly requested native scrollbar is hidden;cards/controls stay present');});
 ast.walkDecls(d=>assert.doesNotMatch(d.value,/#(?:[a-f0-9]{3}){1,2}\b|rgba?\(/i,'Colours must use approved semantic tokens'));
 const reduced:any[]=[];ast.walkAtRules('media',r=>{if(r.params==='(prefers-reduced-motion:reduce)')r.walkDecls(d=>{reduced.push(d.prop+':'+d.value);});});assert.ok(reduced.includes('animation:none'));assert.ok(reduced.includes('transition:none'));assert.ok(css.includes('@view-transition { navigation: auto; }'));
});
