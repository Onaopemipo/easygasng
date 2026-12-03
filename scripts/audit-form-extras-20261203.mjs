import ts from 'typescript';
import {execFileSync} from 'node:child_process';
import {writeFileSync,readFileSync} from 'node:fs';
const [out='docs/forms-required-only-20261203/baseline-inventory.json',ref]=process.argv.slice(2);
const names=(ref?execFileSync('git',['ls-tree','-r','--name-only','-z',ref]):execFileSync('git',['ls-files','--cached','--others','--exclude-standard','-z'])).toString().split('\0');
const files=[...new Set(names)].filter(p=>/^(apps\/(web|mobile)|packages\/business-rules)\//.test(p)&&/\.(tsx?|json)$/.test(p)&&!p.includes('node_modules/'));
const read=p=>ref?execFileSync('git',['show',ref+':'+p]).toString():readFileSync(p,'utf8');
const rows=[],unmarked=[];let sourceFiles=0;
for(const file of files.filter(p=>/\.tsx?$/.test(p))){sourceFiles++;const content=read(file),s=ts.createSourceFile(file,content,ts.ScriptTarget.Latest,true,file.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
 const add=(n,kind,extra={})=>rows.push({file,line:s.getLineAndCharacterOfPosition(n.getStart(s)).line+1,kind,source:n.getText(s),...extra});
 const props=n=>Object.fromEntries(n.properties.filter(ts.isPropertyAssignment).map(p=>[p.name.getText(s).replace(/^['"]|['"]$/g,''),p.initializer]));
 function visit(n){
  if(ts.isObjectLiteralExpression(n)){const p=props(n);if(p.name&&p.label&&(p.required?.kind===ts.SyntaxKind.FalseKeyword||p.optional?.kind===ts.SyntaxKind.TrueKeyword))add(n,'descriptor',{name:p.name.getText(s),label:p.label.getText(s)});}
  if(ts.isJsxElement(n)||ts.isJsxSelfClosingElement(n)){const o=ts.isJsxElement(n)?n.openingElement:n;const tag=o.tagName.getText(s);if(tag==='FieldCaption'){const a=o.attributes.properties.find(p=>ts.isJsxAttribute(p)&&p.name.getText(s)==='required');if(a?.initializer&&ts.isJsxExpression(a.initializer)&&a.initializer.expression?.kind===ts.SyntaxKind.FalseKeyword)add(n,'caption');}}
  if(ts.isJsxText(n)&&/\boptional\b/i.test(n.text))add(n,'optional-copy');
  if(ts.isJsxOpeningElement(n)||ts.isJsxSelfClosingElement(n)){
   const tag=n.tagName.getText(s),a=Object.fromEntries(n.attributes.properties.filter(ts.isJsxAttribute).map(a=>[a.name.getText(s),a.initializer?.getText(s)]));
   if(['input','FormInput','textarea','TextInput','NextField'].includes(tag)&&!('required'in a)&&!['"checkbox"','"hidden"','"search"','"file"'].includes(a.type)){
    let parent=n.parent;while(parent&&!ts.isJsxElement(parent))parent=parent.parent;
    const context=parent?.getText(s)||'';
    if(!/FieldCaption required(?:=\{true\})?>/.test(context))unmarked.push({file,line:s.getLineAndCharacterOfPosition(n.getStart(s)).line+1,kind:'unmarked-control',tag,name:a.name||a.accessibilityLabel||a.label||a['aria-label']||'',source:n.getText(s),context:context.slice(0,200)});
   }
  }
  ts.forEachChild(n,visit);
 }visit(s);
}
const contracts=JSON.parse(read('packages/business-rules/src/native-workflow-contracts.json'));
for(const[action,contract]of Object.entries(contracts)){function fields(list,prefix=''){for(const f of list||[]){const path=prefix+f.name;if(f.required===false)rows.push({file:'packages/business-rules/src/native-workflow-contracts.json',action,name:path,kind:'native-contract',type:f.type,nullable:f.nullable===true});if(f.fields)fields(f.fields,path+'.');if(f.item?.fields)fields(f.item.fields,path+'[].');}}fields(contract.fields);}
rows.push(...unmarked);
rows.forEach((r,i)=>r.id=`FORM03-SITE-${String(i+1).padStart(3,'0')}`);
writeFileSync(out,JSON.stringify({baselineCommit:ref??null,sourceFiles,total:rows.length,sites:rows},null,2)+'\n');
console.log(JSON.stringify({sourceFiles,total:rows.length,kinds:Object.fromEntries([...new Set(rows.map(r=>r.kind))].map(k=>[k,rows.filter(r=>r.kind===k).length]))}));
