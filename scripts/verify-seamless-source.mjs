import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const base='.data/seamless-release/',review=JSON.parse(await fs.readFile('docs/seamless-ordering/reviewed-source-changes.json','utf8')),dry=JSON.parse(await fs.readFile(base+'dry.json','utf8'));
const hash=(b,algorithm='sha256')=>createHash(algorithm).update(b).digest('hex');
const old=JSON.parse(await fs.readFile('.data/assignment-acceptance-release/final-remote-files.json','utf8')).find(n=>n.name==='src'),prior={};
function flatten(nodes,result,p=''){for(const n of nodes){const f=p?p+'/'+n.name:n.name;if(n.type==='directory')flatten(n.children??[],result,f);else result[f]=n.uid;}}
flatten(old.children,prior);
const uploaded=dry.files;
assert.equal(uploaded.length,480);
assert(uploaded.every(f=>!/(^|\/)(?:\.env[^/]*|\.data|node_modules|\.next[^/]*|apps\/mobile)(\/|$)/.test(f.path)));
assert(Object.keys(prior).every(f=>uploaded.some(x=>x.path===f)),'No retained published source may disappear');
const changed=uploaded.filter(f=>prior[f.path]&&prior[f.path]!==f.sha).map(f=>f.path).sort(),added=uploaded.filter(f=>!prior[f.path]).map(f=>f.path).sort();
assert.deepEqual(changed,Object.keys(review.files).filter(f=>!f.startsWith('apps/mobile/')).sort());
assert.deepEqual(added,Object.keys(review.additions).filter(f=>!f.startsWith('apps/mobile/')).sort());
for(const [file,h]of Object.entries({...review.files,...review.additions}))assert.equal(hash(await fs.readFile(file)),h,file+' exact phase source');
for(const f of uploaded)assert.equal(hash(await fs.readFile(path.join(base,'source',f.path)),'sha1'),f.sha,f.path+' exact upload');
for(const f of Object.keys(review.files).filter(f=>!f.startsWith('apps/mobile/')))assert.equal(hash(await fs.readFile('.data/assignment-acceptance-release/source/'+f)),review.baseline[f],f+' published pre-phase baseline');
const report={status:'PASS',total:uploaded.length,changed,added,retained:uploaded.length-changed.length-added.length,removed:0,baseDeployment:'dpl_BQ3UeUiZmKtGgF9F4cmaGoL3oXra',reviewHash:hash(await fs.readFile('docs/seamless-ordering/reviewed-source-changes.json'))};
if(process.argv[2]==='remote'){
 const remote=JSON.parse(await fs.readFile(base+'remote-files.json','utf8')).find(n=>n.name==='src'),files={};flatten(remote.children,files);assert.deepEqual(Object.keys(files).sort(),uploaded.map(f=>f.path).sort());for(const f of uploaded)assert.equal(files[f.path],f.sha,f.path+' hosted uploaded source');report.remote='PASS';report.deploymentId=JSON.parse(await fs.readFile(base+'candidate-config.json','utf8')).id;
}
await fs.writeFile('docs/seamless-ordering/evidence/upload-scope.json',JSON.stringify(report,null,2)+'\n');console.log('PASS SEAM-SOURCE: '+report.total+' files; '+changed.length+' changed, '+added.length+' added, '+report.retained+' retained; no removed source, secrets, generated caches or native binaries. '+(report.remote?'Hosted source matches.':''));
