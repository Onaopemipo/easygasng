import fs from 'node:fs';import ts from 'typescript';
const inventory=JSON.parse(fs.readFileSync('docs/design-system/colour-inventory.json','utf8'));
const excluded=['theme.tsx','typography.tsx','surfaces.tsx','BrandLogo.tsx','EasyGasLoader.tsx'];
const files=Object.keys(inventory.byFile).filter(f=>f.startsWith('apps/mobile/')&&!excluded.some(x=>f.endsWith('/'+x)));
const colour=/^(#[0-9a-f]{3,8}|rgba?\([^)]*\)|white|black)$/i;
function rgb(v){if(v==='white')return[255,255,255];if(v==='black')return[0,0,0];let h=v.slice(1);if(h.length<=4)h=h.split('').map(x=>x+x).join('');return[0,2,4].map(i=>parseInt(h.slice(i,i+2),16));}
function context(n,ast){let out=[];for(let p=n.parent;p;p=p.parent){if(ts.isPropertyAssignment(p))out.push(p.name.getText(ast));if(ts.isJsxAttribute(p))out.push(p.name.getText(ast));if(ts.isVariableDeclaration(p)){out.push(p.name.getText(ast));break;}}return out.join('.');}
function choose(n,ast,file){const ctx=context(n,ast).toLowerCase(),v=n.text.toLowerCase(),[r,g,b]=rgb(v),bg=/background|fill|stopcolor|surface|headergreen/.test(ctx),border=/border/.test(ctx),light=(r+g+b)/3>190,brand=file.endsWith('/Onboarding.tsx');
 if(/shadow/.test(ctx))return'shadow';
 if(/error|danger|failed|critical/.test(ctx))return bg?'errorBackground':border?'errorBorder':'error';
 if(/warn|pending/.test(ctx))return bg?'warningBackground':border?'warningBorder':'warning';
 if(border)return /input|skip|dot|tag/.test(ctx)?'controlBorder':'border';
 if(brand){if(bg)return /dotactive/.test(ctx)?'brandAccent':light?'surface':'brandSurface';if(/nexttext/.test(ctx))return'foreground';if(/emphasis/.test(ctx))return'brandAccent';if(light)return'onBrand';return'brandSurface';}
 if(/authpresentation/.test(file.toLowerCase())){if(/stopcolor/.test(ctx))return'brandSurface';if(bg){if(light)return'surface';if(/primary|selectedsegment/.test(ctx))return'actionPrimary';if(/fill/.test(ctx))return'brandAccent';return'brandSurface';}if(light)return /welcome|mode/.test(ctx)?'onBrand':'onPrimary';return'link';}
 if(/customerwallet/.test(file.toLowerCase())){if(bg)return light?'brandAccent':'brandSurface';return light?'onBrand':'onAccent';}
 if(bg){if(/#[0-9a-f]{8}/i.test(v)&&v.endsWith('99'))return'overlay';if(light)return'surface';if(/screen|header|hero|banner/.test(ctx))return'brandSurface';if(/badge/.test(ctx)&&r>g*1.3)return'error';return'actionPrimary';}
 if(light)return /button|primarytext|tab|selected|sign|action/.test(ctx)?'onPrimary':'foreground';
 if(/muted|caption|hint|small|sub|fine|body|note/.test(ctx))return'textSecondary';
 if(/link|price|brand|title|heading/.test(ctx))return'link';
 return'foreground';
}
const report=[];
for(const file of files){let source=fs.readFileSync(file,'utf8');let ast=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);const replacements=[];const affectedGlobals=new Set(),affectedFunctions=new Set();
 function enclosing(n){let fn;for(let p=n.parent;p;p=p.parent){if((ts.isFunctionDeclaration(p)||ts.isArrowFunction(p)||ts.isFunctionExpression(p))&&p.body&&ts.isBlock(p.body)){const parent=p.parent;let name=p.name?.text??(ts.isVariableDeclaration(parent)?parent.name.getText(ast):'');if(name&&/^[A-Z]/.test(name))fn=p;}if(ts.isVariableDeclaration(p)&&p.parent.parent.parent===ast)affectedGlobals.add(p);}return fn;}
 function walk(n){if(ts.isStringLiteralLike(n)&&colour.test(n.text)){const key=choose(n,ast,file),fn=enclosing(n);if(fn)affectedFunctions.add(fn);let p=n;while(p.parent&&p.parent!==ast){if(ts.isVariableDeclaration(p)&&p.parent.parent.parent===ast){affectedGlobals.add(p);break;}p=p.parent;}
 const jsx=ts.isJsxAttribute(n.parent);replacements.push({start:n.getStart(ast),end:n.end,text:jsx?'{palette.'+key+'}':'palette.'+key});report.push({file,line:ast.getLineAndCharacterOfPosition(n.getStart()).line+1,context:context(n,ast),before:n.text,semantic:key});}ts.forEachChild(n,walk);}walk(ast);
 // Make module-level style objects hook factories; each component resolves its own
 // styles using the existing provider, avoiding global mutable theme state.
 const globals=[...affectedGlobals].filter(n=>n.initializer);for(const n of globals){const name=n.name.getText(ast),factory='use'+name[0].toUpperCase()+name.slice(1)+'Colours';
  const inside=replacements.filter(e=>e.start>=n.initializer.getStart(ast)&&e.end<=n.initializer.end);let init=n.initializer.getText(ast);for(const e of inside.sort((a,b)=>b.start-a.start))init=init.slice(0,e.start-n.initializer.getStart(ast))+e.text+init.slice(e.end-n.initializer.getStart(ast));for(const e of inside)replacements.splice(replacements.indexOf(e),1);
  replacements.push({start:n.getStart(ast),end:n.end,text:factory+' = () => { const palette = useTheme().colors; return '+init+'; }'});
  // A module component may use this style object through a nested render helper.
  const topFunctions=ast.statements.filter(ts.isFunctionDeclaration);for(const fn of topFunctions){if(!fn.body)continue;let used=false;function refs(x){if(ts.isIdentifier(x)&&x.text===name)used=true;ts.forEachChild(x,refs);}refs(fn.body);if(used){if(!/^[A-Z]/.test(fn.name?.text??''))throw Error(file+': noncomponent style reference '+fn.name?.text);replacements.push({start:fn.body.getStart(ast)+1,end:fn.body.getStart(ast)+1,text:'\n  const '+name+' = '+factory+'();\n'});}}
 }
 for(const fn of affectedFunctions)replacements.push({start:fn.body.getStart(ast)+1,end:fn.body.getStart(ast)+1,text:'\n  const palette = useTheme().colors;\n'});
 for(const e of replacements.sort((a,b)=>b.start-a.start))source=source.slice(0,e.start)+e.text+source.slice(e.end);
 if(!/import\s*\{[^}]*\buseTheme\b[^}]*\}\s*from\s*["']\.\/theme/.test(source))source='import { useTheme } from "./theme";\n'+source;
 fs.writeFileSync(file,source);
}
fs.writeFileSync('docs/design-system/native-colour-plan.json',JSON.stringify({review:'Context/property/foreground-background migration, with hook-based resolution and no global preference state. No handlers or API calls changed. Review type/contract/browser/device evidence before acceptance.',plans:report},null,2)+'\n');console.log('Migrated '+report.length+' native presentation literals in '+files.length+' modules.');
