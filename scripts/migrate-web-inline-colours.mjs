import fs from 'node:fs';import ts from 'typescript';
const files=['apps/web/app/layout.tsx','apps/web/components/admin-overview.tsx','apps/web/components/aurora-chart.tsx','apps/web/components/inventory-workspace.tsx','apps/web/components/owner-governance-links.tsx','apps/web/components/customer-introduction.tsx','apps/web/components/delivery-pin-picker.tsx'];
const plans=[];
for(const file of files){let source=fs.readFileSync(file,'utf8');const ast=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);const edits=[];let chart=0;function walk(n){if(ts.isStringLiteralLike(n)&&/#(?:[0-9a-f]{3,8})\b/i.test(n.text)){let key;
 if(file.includes('admin-overview')){key=ts.isArrayLiteralExpression(n.parent)?'chart'+(++chart):n.text==='#77878f'?'chart-text':n.text==='#c3d3db'?'chart-grid':'chart1';}
 else if(file.includes('aurora-chart')||file.includes('inventory-workspace'))key='chart'+(++chart);
 else if(file.includes('layout.tsx'))key=n.text==='#fff3cd'?'warning-background':n.text==='#513b00'?'warning':n.text.includes('#e3bd55')?'warning-border':'shadow';
 else if(file.includes('customer-introduction'))key=n.text==='#cef0b0'?'accent':n.text==='#62bd34'?'brand-primary':'brand-forest';
 else if(file.includes('delivery-pin'))key=n.text==='#87c900'?'accent':'link';
 else key=n.text.includes('#53665b')?'text-muted':n.text.includes('#d8e6dc')?'border':n.text==='#fff'?'on-primary':'action-primary';
 const value=n.text.replace(/#[0-9a-f]{3,8}\b/ig,'var(--eg-'+key+')');const jsx=ts.isJsxAttribute(n.parent);edits.push({start:n.getStart(ast),end:n.end,text:jsx?'{'+JSON.stringify(value)+'}':JSON.stringify(value)});plans.push({file,line:ast.getLineAndCharacterOfPosition(n.getStart()).line+1,before:n.text,after:value,semantic:key});}ts.forEachChild(n,walk);}walk(ast);for(const e of edits.sort((a,b)=>b.start-a.start))source=source.slice(0,e.start)+e.text+source.slice(e.end);fs.writeFileSync(file,source);}
fs.writeFileSync('docs/design-system/web-inline-plan.json',JSON.stringify({review:'Reviewed style properties, SVG decoration and chart series only. Original loader/product SVG artwork, provider marks and class names remain exceptions.',plans},null,2)+'\n');
