import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
const files=[];
for(const dir of ['apps/web/components','apps/mobile']){
 for(const e of fs.readdirSync(dir,{withFileTypes:true}))if(e.isFile()&&/\.tsx$/.test(e.name))files.push(path.join(dir,e.name));
}
const rows=files.map(file=>{const source=fs.readFileSync(file,'utf8'),tree=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);const buttons=[],dialogs=[],loaders=[];
 function walk(n){if(ts.isJsxOpeningElement(n)||ts.isJsxSelfClosingElement(n)){const tag=n.tagName.getText(tree),attributes=n.attributes.properties.filter(ts.isJsxAttribute),attr=name=>attributes.find(a=>a.name.getText(tree)===name)?.initializer?.getText(tree);const line=tree.getLineAndCharacterOfPosition(n.getStart(tree)).line+1;
 if(['button','Pressable','TouchableOpacity','PrimaryButton','NextButton','Button'].includes(tag))buttons.push({line,tag,className:attr('className')??null});
 if(['Modal','ScreenModal','ContextSheet','ModalAlertHost'].includes(tag)||/dialog/.test(attr('role')??''))dialogs.push({line,tag,role:attr('role')??null});
 if(/Loading|Loader|Skeleton|ActivityIndicator/.test(tag))loaders.push({line,tag});}ts.forEachChild(n,walk)}walk(tree);return{file,platform:file.includes('/mobile/')?'native':'web',buttons,dialogs,loaders};});
const report={date:'2026-11-29',kind:'AST source inventory; counts are not visual/device acceptance',summary:{files:rows.length,web:rows.filter(x=>x.platform==='web').length,native:rows.filter(x=>x.platform==='native').length,buttonSites:rows.reduce((n,x)=>n+x.buttons.length,0),dialogSites:rows.reduce((n,x)=>n+x.dialogs.length,0),loadingSites:rows.reduce((n,x)=>n+x.loaders.length,0)},surfaces:rows};fs.mkdirSync('docs/saas-polish-20261129',{recursive:true});fs.writeFileSync('docs/saas-polish-20261129/surface-inventory.json',JSON.stringify(report,null,2)+'\n');console.log(report.summary);
