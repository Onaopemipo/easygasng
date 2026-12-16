import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {createHash} from 'node:crypto';
const baseCommit='5087ae944ac7126519536590b33d7bf566fad9e6',sha=b=>createHash('sha256').update(b).digest('hex');
const files=execFileSync('git',['diff','--name-only',baseCommit,'--','apps/web','apps/mobile','packages'],{encoding:'utf8'}).trim().split('\n').filter(Boolean);
const sourceFiles=Object.fromEntries(files.map(f=>[f,{before:sha(execFileSync('git',['show',baseCommit+':'+f],{maxBuffer:2**24})),after:sha(fs.readFileSync(f))}]));
const additions=['packages/design-system/colours.ts','packages/design-system/native.ts','apps/web/app/colours.generated.css','apps/web/app/colours.css'];
const m={baseCommit,scope:'Approved global colour-only migration; original business functions, routes, permissions and dimensions remain authoritative. No deployment.',sourceFiles,newFiles:Object.fromEntries(additions.map(f=>[f,sha(fs.readFileSync(f))]))};
const raw=JSON.stringify(m,null,2)+'\n';fs.writeFileSync('docs/design-system/source-changes.json',raw);const p='scripts/lib/reviewed-global-colours-20261216-source.mjs';fs.writeFileSync(p,fs.readFileSync(p,'utf8').replace(/const seal='[^']+';/,"const seal='"+sha(raw)+"';"));console.log('Sealed '+files.length+' reviewed existing source files and '+additions.length+' additions.');
