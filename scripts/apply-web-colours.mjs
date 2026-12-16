import fs from 'node:fs';
import postcss from 'postcss';
const {plans,review}=JSON.parse(fs.readFileSync('docs/design-system/web-colour-plan.json','utf8'));
if(!review.includes('Approved'))throw Error('Review the semantic declaration plan first.');
for(const file of new Set(plans.map(x=>x.file))){const root=postcss.parse(fs.readFileSync(file,'utf8'),{from:file});root.walkDecls(d=>{const plan=plans.find(x=>x.file===file&&x.line===d.source.start.line&&x.selector===(d.parent.selector??d.parent.name)&&x.property===d.prop&&x.before===d.value);if(plan)d.value=plan.after;});fs.writeFileSync(file,root.toString());}
