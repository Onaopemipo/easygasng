import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {reviewedCurrentSourceHash} from '../scripts/lib/reviewed-current-source.mjs';
import {reviewedColourCiRepairSourceHash} from '../scripts/lib/reviewed-colour-ci-repair-20261217-source.mjs';
const hash=(b:any)=>createHash('sha256').update(b).digest('hex');
test('COL16-CI-PLUGIN: extracted plugin retains the previously exercised launch mod function exactly; shared and nested configs use resolvable string entries',async()=>{
 const prior=execFileSync('git',['show','09e4e73847afeebb84f6875de191369dbd4dab5a:apps/mobile/app.config.js'],{encoding:'utf8'});
 const start=prior.indexOf('function withLaunchColour(config) {'),end=prior.indexOf('\n\nconst localDemo',start);
 const plugin=await fs.readFile('apps/mobile/plugins/with-launch-colour.js','utf8');
 assert.equal(plugin.slice(plugin.indexOf('module.exports = ')).replace('module.exports = ','').trim().replace(/;$/,''),prior.slice(start,end).trim());
 const config=await fs.readFile('apps/mobile/app.config.js','utf8');assert(config.includes('"./plugins/with-launch-colour",'));assert(!config.includes('function withLaunchColour'));
 for(const role of ['driver','technician']){const raw=execFileSync(process.execPath,['-e',`console.log(JSON.stringify(require('./apps/mobile/${role}/app.config.js').plugins))`],{env:{...process.env,EAS_BUILD_PROFILE:'local-demo',EXPO_PUBLIC_API_URL:'http://127.0.0.1:3098'},encoding:'utf8'});const entries=JSON.parse(raw);assert(entries.every((p:any)=>typeof(Array.isArray(p)?p[0]:p)==='string'));assert(entries.some((p:any)=>typeof p==='string'&&p.endsWith('/apps/mobile/plugins/with-launch-colour')));}
});
test('COL16-CI-HISTORY: historical config hashes traverse the approved continuation; unknown hashes and altered new plugin/manifest fail closed',async()=>{
 const p='apps/mobile/app.config.js',mPath='docs/design-system/web-release-20261217/ci-repair-source.json',raw=await fs.readFile(mPath),m=JSON.parse(raw.toString());
 const old=JSON.parse(await fs.readFile('docs/design-system/completion-followup/source-changes.json','utf8')).sourceFiles[p];
 assert.equal(await reviewedCurrentSourceHash(p,old.before),hash(await fs.readFile(p)));
 await assert.rejects(reviewedCurrentSourceHash(p,'unapproved-history'),/unknown historical source hash/);
 const plugin='apps/mobile/plugins/with-launch-colour.js',bytes=await fs.readFile(plugin);try{await fs.appendFile(plugin,'\n');await assert.rejects(reviewedColourCiRepairSourceHash(p,m.sourceFiles[p].before),/unreviewed colour acceptance source/);}finally{await fs.writeFile(plugin,bytes);}
 try{await fs.appendFile(mPath,'\n');await assert.rejects(reviewedColourCiRepairSourceHash(p,m.sourceFiles[p].before),/CI repair manifest cannot be altered/);}finally{await fs.writeFile(mPath,raw);}
});
