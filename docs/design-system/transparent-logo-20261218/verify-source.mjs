import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {reviewedLogoSurfaceSourceHash} from '../../../scripts/lib/reviewed-logo-surfaces-20261218-source.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const phase='docs/design-system/transparent-logo-20261218',path=phase+'/source-changes.json',raw=await fs.readFile(path),m=JSON.parse(raw),cases=[];
const pass=(id,detail)=>{cases.push({id,status:'PASS',detail});console.log(id+': PASS — '+detail)};
for(const[f,e]of Object.entries({...m.sourceFiles,...m.operatorFiles}))assert.equal(await reviewedLogoSurfaceSourceHash(f,e.before),hash(await fs.readFile(f)));
pass('WLOGO18-SOURCE','Exact single-CSS and three operator/test continuations match committed predecessors and current bytes.');
await assert.rejects(reviewedLogoSurfaceSourceHash('apps/web/app/colours.css','unreviewed-history'),/unknown logo surface baseline/);
try{await fs.appendFile(path,'\n');await assert.rejects(reviewedLogoSurfaceSourceHash('unrelated','same'),/manifest cannot be altered/);}finally{await fs.writeFile(path,raw);}
pass('WLOGO18-FORGED-MANIFEST','Unknown CSS histories and altered current review manifests are rejected.');
const css='apps/web/app/colours.css',bytes=await fs.readFile(css);
try{await fs.appendFile(css,'\nbody{display:none}');await assert.rejects(reviewedLogoSurfaceSourceHash(css,m.sourceFiles[css].before),/unreviewed logo surface source/);}finally{await fs.writeFile(css,bytes);}
pass('WLOGO18-TAMPER','Unreviewed current CSS is rejected; original reviewed bytes restored.');
for(const file of Object.keys(m.operatorFiles)){const original=await fs.readFile(file),stamp=await fs.stat(file);try{const changed=Buffer.from(original);changed[changed.length-2]=changed[changed.length-2]===32?9:32;await fs.writeFile(file,changed);await fs.utimes(file,stamp.atime,stamp.mtime);await assert.rejects(reviewedLogoSurfaceSourceHash('unrelated','same'),/unreviewed logo surface source/);}finally{await fs.writeFile(file,original);}await reviewedLogoSurfaceSourceHash('unrelated','same');}
pass('WLOGO18-CACHE-INVALIDATION','Same-size edits with restored mtimes invalidate each cached operator hash and are rejected.');
const swap=css+'.logo-qa-swap';try{await fs.writeFile(swap,Buffer.concat([bytes,Buffer.from('\n/* unreviewed atomic replacement */')]));await fs.rename(swap,css);await assert.rejects(reviewedLogoSurfaceSourceHash('unrelated','same'),/unreviewed logo surface source/);}finally{await fs.rm(swap,{force:true});await fs.writeFile(css,bytes);}
await reviewedLogoSurfaceSourceHash('unrelated','same');
pass('WLOGO18-CACHE-REPLACE','Atomic source replacement invalidates the hash cache; restored reviewed bytes verify.');

for(const f of ['docs/design-system/source-changes.json','docs/design-system/completion-followup/source-changes.json','docs/design-system/web-release-20261217/source-changes.json','docs/design-system/web-release-20261217/ci-repair-source.json','docs/design-system/web-release-20261217/ci-scheduling-source.json','docs/design-system/no-build-followup-20261217/source-changes.json'])assert.equal(hash(await fs.readFile(f)),hash(execFileSync('git',['show',m.baseCommit+':'+f],{maxBuffer:2**24})));
pass('WLOGO18-HISTORY','All six original colour/source continuation manifests remain byte-identical.');
for(const f of ['apps/web/public/assets/easygas-logo-hd.png','apps/web/public/assets/introduction-logo.webp','apps/web/app/icon.png'])assert.equal(hash(await fs.readFile(f)),hash(execFileSync('git',['show',m.baseCommit+':'+f],{maxBuffer:2**24})));
const business=JSON.parse(await fs.readFile('docs/aurora-working-app/baseline-business-files.json','utf8'));assert.equal(Object.keys(business.files).length,347);for(const[f,h]of Object.entries(business.files))assert.equal(hash(await fs.readFile(f)),h,f);
assert.equal(execFileSync('git',['diff','--name-only',m.baseCommit,'--','apps/mobile'],{encoding:'utf8'}),'');
pass('WLOGO18-BOUNDARY','Original three logo assets, all347 backend/business/database pins and every tracked native file unchanged.');
await fs.writeFile(phase+'/evidence/source-preservation.json',JSON.stringify({status:'PASS',total:cases.length,passed:cases.length,failed:0,cases,newMobileBuildOrExport:false},null,2)+'\n');
