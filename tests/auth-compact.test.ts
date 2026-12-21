import {reviewedRetainedPredecessorSource} from '../scripts/lib/reviewed-retained-pages-20261220-source.mjs';
import {reviewedGlobalColourSourceHash} from '../scripts/lib/reviewed-global-colours-20261216-source.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import ts from 'typescript';
import {reviewedAuthCompactSourceHash} from '../scripts/lib/reviewed-auth-compact-20261216-source.mjs';
const hash=(b:Buffer|string)=>createHash('sha256').update(b).digest('hex');
test('AUTHC17-CONTRACTS: only auth presentation changes; actual submit, session and every other site function retain committed implementation',async()=>{
 const file='apps/web/components/site.tsx',before=execFileSync('git',['show','8ad5783:'+file],{encoding:'utf8'}),after=reviewedRetainedPredecessorSource(file,await fs.readFile(file,'utf8'));
 const functions=(text:string)=>Object.fromEntries(ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX).statements.filter(ts.isFunctionDeclaration).map(n=>[n.name!.text,n.getText()]));
 const old=functions(before),now=functions(after);assert.deepEqual(Object.keys(now),Object.keys(old));const help=JSON.parse(await fs.readFile('docs/design-system/help-centre-20261219/source-changes.json','utf8'));assert.equal(hash(now.ContentPage),help.contentPage.after,'Exact approved help presentation only');now.ContentPage=old.ContentPage;assert.deepEqual(Object.keys(old).filter(n=>old[n]!==now[n]&&!['Home','ProductGrid','Footer'].includes(n)),['Site','Auth']);assert.equal(now.Site,old.Site.replace('}, [pathname, protectedPath]);','}, [pathname === "/login" || pathname === "/register" ? "/login" : pathname, protectedPath]);'));
 const submit=(source:string)=>{const root=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);const auth=root.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='Auth') as ts.FunctionDeclaration;return auth.body!.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='submit')!.getText();};
 assert.equal(submit(after),submit(before));
 const fields=(source:string)=>{const root=ts.createSourceFile(file,functions(source).Auth,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),result:string[]=[];const visit=(n:ts.Node)=>{if(ts.isJsxSelfClosingElement(n)&&n.tagName.getText()==='AuthField')result.push(n.getText());ts.forEachChild(n,visit);};visit(root);return result;};
 assert.deepEqual(fields(after),fields(before));
 assert.match(after,/<Auth key=\{pathname\}/,'mode unmount must abort in-flight auth and clear sensitive state');
});
test('AUTHC17-SOURCE: approved continuation retains predecessors and rejects unknown hashes, modified styles and forged manifests',async()=>{
 const path='docs/auth-compact-20261216/source-changes.json',raw=await fs.readFile(path),m=JSON.parse(raw.toString());
 for(const[file,e]of Object.entries(m.sourceFiles)as[string,any][]){assert.equal(hash(execFileSync('git',['show',m.baseCommit+':'+file])),e.before);assert.equal(await reviewedAuthCompactSourceHash(file,e.before),await reviewedGlobalColourSourceHash(file,e.after));await assert.rejects(reviewedAuthCompactSourceHash(file,'unknown'),/unknown compact authentication baseline/);}
 const css='apps/web/app/auth-access.css',original=await fs.readFile(css);
 try{await fs.appendFile(css,'\n.unreviewed{display:none}');await assert.rejects(reviewedAuthCompactSourceHash('apps/web/components/site.tsx',m.sourceFiles['apps/web/components/site.tsx'].before),/unreviewed (?:compact authentication addition|global colour source)/);}finally{await fs.writeFile(css,original);}
 try{await fs.appendFile(path,'\n');await assert.rejects(reviewedAuthCompactSourceHash('anything','same'),/manifest cannot be altered/);}finally{await fs.writeFile(path,raw);}
 assert.equal(await reviewedAuthCompactSourceHash('unrelated','same'),'same');
});
