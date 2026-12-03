// Read-only guard: a Date display must state the business timezone instead of inheriting the browser's.
import ts from 'typescript';import fs from 'node:fs';import path from 'node:path';
const sites=[];
for(const entry of fs.readdirSync('apps/web/components')){
 if(!entry.endsWith('.tsx'))continue;
 const file=path.join('apps/web/components',entry),source=fs.readFileSync(file,'utf8'),s=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 function walk(n){if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&/^toLocale(?:DateString|TimeString|String)$/.test(n.expression.name.text)&&ts.isNewExpression(n.expression.expression)&&n.expression.expression.expression.getText(s)==='Date'&&n.arguments.length<2)sites.push({file,line:s.getLineAndCharacterOfPosition(n.getStart(s)).line+1,source:n.getText(s)});ts.forEachChild(n,walk)}walk(s);
}
console.log(JSON.stringify({unscopedDateDisplays:sites.length,sites},null,2));if(process.argv.includes('--check')&&sites.length)process.exitCode=1;
