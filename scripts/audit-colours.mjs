import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import postcss from 'postcss';
import ts from 'typescript';
const files=execFileSync('git',['ls-files','--cached','--others','--exclude-standard','apps/web','apps/mobile','packages'],{encoding:'utf8'}).trim().split('\n').filter(f=>/\.(css|tsx?|svg)$/.test(f)&&!f.includes('/public/')&&!f.includes('/assets/'));
const raw=/#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{4}|[0-9a-f]{3})\b|\brgba?\([^)]*\)|\bhsla?\([^)]*\)|(?<![-\w])(?:white|black)(?![-\w])/ig;
const records=[];
for(const file of files){const source=fs.readFileSync(file,'utf8');if(file.endsWith('.css')){const root=postcss.parse(source,{from:file});root.walkDecls(d=>{if(raw.test(d.value)){records.push({file,line:d.source.start.line,selector:d.parent.selector??d.parent.name,property:d.prop,value:d.value});}raw.lastIndex=0;});}else {const ast=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,file.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);function walk(n){if(ts.isStringLiteralLike(n)&&!(ts.isJsxAttribute(n.parent)&&n.parent.name.getText(ast)==='className')&&raw.test(n.text)){records.push({file,line:ast.getLineAndCharacterOfPosition(n.getStart()).line+1,property:n.parent&&ts.isPropertyAssignment(n.parent)?n.parent.name.getText(ast):n.parent?.kind,value:n.text,context:n.parent?.getText(ast).slice(0,200)});}raw.lastIndex=0;ts.forEachChild(n,walk);}walk(ast);}}
const byFile={};for(const r of records)byFile[r.file]=(byFile[r.file]??0)+1;
const manifest={head:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),branch:execFileSync('git',['branch','--show-current'],{encoding:'utf8'}).trim(),files:files.length,colours:records.length,byFile,records};
fs.writeFileSync(process.argv[2]??'docs/design-system/colour-inventory.json',JSON.stringify(manifest,null,2)+'\n');console.log(JSON.stringify({files:files.length,colours:records.length,byFile},null,2));
