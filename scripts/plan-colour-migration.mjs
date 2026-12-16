import fs from 'node:fs';
import postcss from 'postcss';
const inventory=JSON.parse(fs.readFileSync('docs/design-system/colour-inventory.json','utf8'));
const raw=/#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{4}|[0-9a-f]{3})\b|\brgba?\([^)]*\)|\bhsla?\([^)]*\)|\b(?:white|black)\b/ig;
const kebab=s=>s.replace(/[A-Z]/g,v=>'-'+v.toLowerCase());
const custom={page:'background',surface:'surface',card:'surface',popover:'surfaceElevated',raised:'surfaceSecondary',foreground:'foreground',ink:'foreground',muted:'textSecondary',primary:'actionPrimary','primary-foreground':'onPrimary',green:'link',lime:'accent',orange:'brandOrange',secondary:'surfaceSecondary',accent:'selected',border:'border',line:'border',input:'input','input-placeholder':'placeholder',ring:'focusRing',soft:'surfaceSecondary',cream:'rewardsBackground',success:'success',warning:'warning',danger:'error',disabled:'onDisabled',overlay:'overlay',skeleton:'skeleton',footer:'sidebar','chart-1':'chart1','chart-2':'chart2','auth-green':'actionPrimary','auth-text':'foreground','auth-muted':'textSecondary','auth-border':'border','auth-surface':'surface','auth-bg':'input','intro-paper':'surface','intro-ink':'foreground','intro-accent':'accent','loader-track':'loaderTrack','loader-active':'loaderActive','loader-end':'loaderEnd','loader-disc':'loaderDisc','loader-halo':'loaderHalo','loader-orange':'loaderOrange'};
function rgb(v){if(v==='white')return[255,255,255,1];if(v==='black')return[0,0,0,1];if(v.startsWith('#')){let h=v.slice(1);if(h.length<=4)h=h.split('').map(x=>x+x).join('');return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16)).concat(h.length===8?parseInt(h.slice(6),16)/255:1);}let a=v.match(/[\d.]+/g)?.map(Number)??[0,0,0];return a.length===4?a:a.concat(1);}
function category(v){let[r,g,b]=rgb(v);if(Math.max(r,g,b)-Math.min(r,g,b)<28)return'neutral';if(r>g*1.35&&r>b*1.1)return g>b*1.4?'warning':'error';if(b>r*1.2&&b>g*1.05)return'information';return'success';}
function token(d,selector,v){const p=d.prop,s=selector.toLowerCase().replace(/:not\([^)]*\)/g,''),[r,g,b,a]=rgb(v),light=(r+g+b)/3>190;
 if(/eg-auth-access/.test(s)&&!p.startsWith('--')){
  if(/form > button|\.button/.test(s)&&! /shadow/.test(p))return /color$/.test(p)?'onPrimary':/background/.test(p)?(/hover/.test(s)?'actionHover':'actionPrimary'): 'controlBorder';
  if(/auth-kicker|brand-footer/.test(s)&&p==='color')return'brandMuted';
  if(/brand-copy h2 span/.test(s)&&p==='color')return'accent';
  if(/brand-copy p/.test(s)&&p==='color')return'brandMuted';
  if(/auth-kicker > span|brand-footer i/.test(s)&&p==='background')return'accent';
  if(/body:has|account-access-page/.test(s)&&p==='background')return'background';
 }
 const ownBg=d.parent.nodes?.find(n=>n.prop==='background'||n.prop==='background-color')?.value;
 if(p==='color'&&light&&ownBg&&!ownBg.startsWith('var(')){
  const matches=ownBg.match(raw);raw.lastIndex=0;
  if(matches?.some(c=>rgb(c.toLowerCase()).slice(0,3).reduce((a,b)=>a+b,0)/3<130))return /hero|intro|promo|sidebar|footer/.test(s)?'onBrand':'onPrimary';
 }
 if(p.startsWith('--')){const k=p.slice(2);if(custom[k])return custom[k];if(/border|line/.test(k))return'border';if(/muted/.test(k))return'textSecondary';if(/surface/.test(k))return'surface';if(/shadow/.test(k))return'shadow';}
 if(/shadow|filter/.test(p))return'shadow';
 if(/outline/.test(p))return'focusRing';
 const bg=/background|fill/.test(p),border=/border/.test(p),fg=!bg&&!border;
 const state=/error|danger|critical|failed|cancelled|rejected|destructive/.test(s)?'error':/warn|pending|attention|caution|awaiting/.test(s)?'warning':/success|completed|healthy|verified|approved/.test(s)?'success':/info|in.progress/.test(s)?'information':/inactive|neutral/.test(s)?'neutral':/rewards|loyalty|testimonial-stars/.test(s)?'rewards':null;
 if(state)return state+(bg?'Background':border?'Border':'');
 if(/chart|donut|spark|trend|series/.test(s)){const c=category(v);return bg||p==='fill'?'chart'+({success:1,information:2,error:6,warning:4,neutral:8}[c]):fg?'chartText':'chartGrid';}
 if(/sidebar|footer/.test(s)&&!/header|customer-sidebar/.test(s)){if(bg)return light?'surface':'sidebar';if(border)return'controlBorder';return light?'sidebarForeground':'sidebarMuted';}
 const branded=/auth-hero|auth-brand|auth-art|intro-|onboard|app-promo|wallet-summary|wallet-card|phone-mock|hero-badge|owner-receipts/.test(s);
 if(branded){if(bg){if(light)return'surface';return category(v)==='warning'?'brandOrange':(r>80&&g>120&&b<130)?'accent':'brandForest';}if(border)return'controlBorder';if(light)return'onBrand';}
 if(border)return /input|select|textarea|button|field|control/.test(s)?'controlBorder':'border';
 if(bg){if(a<.85&&(r+g+b)/3<90)return'overlay';if(light)return /input|field/.test(s)?'input':r===g&&g===b?'surface':'surfaceSecondary';if(/button|btn|submit|tab.*active|active.*tab|selected/.test(s))return /secondary|outline/.test(s)?'surfaceSecondary':'actionPrimary';if(/orange|flame|energy/.test(s))return'brandOrange';return category(v)==='neutral'?'surfaceElevated':'actionPrimary';}
 if(/button|btn|submit/.test(s)&&light)return /secondary|outline|white/.test(s)?'link':'onPrimary';
 if(/white|inverse/.test(s)&&light)return'onBrand';
 if(/placeholder/.test(s))return'placeholder';
 if(/muted|small|note|description|hint|subtitle|caption/.test(s))return'textSecondary';
 return light?'foreground':/link|active|icon|a:|\.brand|highlight|price/.test(s)?'link':'foreground';
}
const plans=[];
for(const file of Object.keys(inventory.byFile).filter(f=>f.endsWith('.css'))){const root=postcss.parse(fs.readFileSync(file,'utf8'),{from:file});root.walkDecls(d=>{if(!raw.test(d.value)){raw.lastIndex=0;return;}raw.lastIndex=0;const selector=d.parent.selector??d.parent.name;const changes=[];let next=d.value.replace(raw,v=>{const key=token(d,selector,v.toLowerCase());changes.push({from:v,token:key});let result='var(--eg-'+kebab(key)+')';const a=rgb(v.toLowerCase())[3];if(a<1&&!/shadow|overlay/.test(key))result=`color-mix(in srgb,${result} ${+(a*100).toFixed(2)}%,transparent)`;return result;});plans.push({file,line:d.source.start.line,selector,property:d.prop,before:d.value,after:next,decisions:changes});});}
fs.writeFileSync('docs/design-system/web-colour-plan.json',JSON.stringify({review:'Property/selector-specific semantic decisions; review before apply. No non-colour values change.',plans},null,2)+'\n');const counts={};for(const p of plans)for(const d of p.decisions)counts[d.token]=(counts[d.token]??0)+1;console.log(JSON.stringify({declarations:plans.length,semanticUse:counts},null,2));
