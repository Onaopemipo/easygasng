// Browser-only QA. No app build/export/install, business action, or user browser profile.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash}from'node:crypto';
import {gzipSync}from'node:zlib';
import assert from'node:assert/strict';
import{pathToFileURL}from'node:url';
const {chromium}=await import(process.env.EASYGAS_PLAYWRIGHT_MODULE||'/Users/philipog/Workspace/everwinning-connect/node_modules/playwright-core/index.mjs');
const fieldRetest=true;
const base='https://easygas-client-demo-9tx8xjrhd-onaopemipos-projects.vercel.app',phase='docs/design-system/no-build-acceptance-20261223',out=path.join(phase,'release-final'),sha=b=>createHash('sha256').update(b).digest('hex');
const paintFolder='paint-release';await fs.mkdir(path.join(out,paintFolder),{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.EASYGAS_QA_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
const results=[],sessions=[],cleanup=[],rejected=[],authContexts=[];
const configs=[{name:'saved-light',pref:'light',os:'dark',expected:'light'},{name:'saved-dark',pref:'dark',os:'light',expected:'dark'},{name:'system-dark',pref:'system',os:'dark',expected:'dark'},{name:'system-light',pref:'system',os:'light',expected:'light'},{name:'malformed',pref:'DARK',os:'dark',expected:'light'},{name:'denied-read',pref:'dark',os:'dark',readFailure:true,expected:'light'},{name:'media-system',pref:'system',os:'dark',mediaFailure:true,expected:'light'},{name:'media-dark',pref:'dark',os:'light',mediaFailure:true,expected:'dark'},{name:'denied-write',pref:'dark',os:'light',writeFailure:true,expected:'dark'}];
async function runCase({id,route,config,width,storageState,role='anonymous'}){
 const context=await browser.newContext({viewport:{width,height:width===390?844:900},colorScheme:config.os,storageState});let release;const gate=new Promise(r=>release=r),held=[],frames=[],errors=[],diagnostics=[],responseErrors=[],restrictions=[],forbidden=[];let capture=true;
 await context.addInitScript(config=>{
  const key='easygas.theme',nativeGet=Storage.prototype.getItem,nativeSet=Storage.prototype.setItem;
  nativeSet.call(localStorage,key,config.pref);
  Storage.prototype.getItem=function(k){if(k===key&&config.readFailure)throw new DOMException('QA storage read denied','SecurityError');return nativeGet.call(this,k)};
  Storage.prototype.setItem=function(k,v){if(k===key&&config.writeFailure)throw new DOMException('QA storage write denied','QuotaExceededError');return nativeSet.call(this,k,v)};
  if(config.mediaFailure){const original=window.matchMedia.bind(window);window.matchMedia=q=>{if(q==='(prefers-color-scheme: dark)')throw Error('QA media query unavailable');return original(q)}}
  window.__nb23={phase:'scripts-held',paints:[],themes:[],samples:[]};
  const snapshot=()=>({at:performance.now(),phase:window.__nb23.phase,theme:document.documentElement?.dataset.theme,scheme:document.documentElement?.style.colorScheme,bg:document.body?getComputedStyle(document.body).backgroundColor:null});
  function observeRoot(){if(!document.documentElement)return false;new MutationObserver(()=>window.__nb23.themes.push(snapshot())).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','style']});return true;}
  if(!observeRoot()){const observer=new MutationObserver(()=>{if(observeRoot())observer.disconnect()});observer.observe(document,{childList:true})}
  new PerformanceObserver(list=>{for(const e of list.getEntries())window.__nb23.paints.push({name:e.name,startTime:e.startTime,...snapshot()})}).observe({type:'paint',buffered:true});
  let previous='';function raf(){const s=snapshot(),key=JSON.stringify([s.phase,s.theme,s.scheme,s.bg]);if(previous!==key){window.__nb23.samples.push(s);previous=key;}if(window.__nb23.phase!=='finished')requestAnimationFrame(raf)}requestAnimationFrame(raf);
 },config);
 const page=await context.newPage(),cdp=await context.newCDPSession(page);let targetCommitted=false;
 page.on('pageerror',e=>errors.push({kind:'javascript',text:e.message}));page.on('console',m=>{if(m.type()==='error')diagnostics.push({text:m.text(),url:m.location().url})});page.on('response',r=>{if(r.status()>=400)responseErrors.push({path:new URL(r.url()).pathname,status:r.status()})});
 await page.route('**/*',async r=>{const q=r.request();if(!['GET','HEAD','OPTIONS'].includes(q.method())){const p=new URL(q.url()).pathname;const permitted=q.method()==='POST'&&((role==='driver'&&p==='/api/driver.restrict')||(role==='technician'&&p==='/api/technician.restrict'))&&q.postData()==='{}';if(permitted){restrictions.push({method:q.method(),path:p,purpose:'Narrow this owned QA session only'});return r.continue();}forbidden.push({method:q.method(),path:p});return r.abort('blockedbyclient');}if(q.resourceType()==='script'&&new URL(q.url()).pathname.startsWith('/_next/static/')){held.push(new URL(q.url()).pathname);await gate;}return r.continue();});
 await cdp.send('Page.enable');cdp.on('Page.frameNavigated',e=>{if(!e.frame.parentId&&e.frame.url.startsWith(base))targetCommitted=true});
 cdp.on('Page.screencastFrame',e=>{if(capture)frames.push({timestamp:e.metadata.timestamp,targetCommitted,data:e.data});cdp.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{})});
 await cdp.send('Page.startScreencast',{format:'png',maxWidth:640,maxHeight:900,everyNthFrame:1});
 const result={id,role,route,config:config.name,width,expected:config.expected,status:'FAIL',errors,diagnostics,responseErrors,restrictions,forbidden};
 try{
  const response=await page.goto(base+route,{waitUntil:'commit'});assert(response?.ok(),id+' HTTP response');
  await page.waitForFunction(()=>performance.getEntriesByType('paint').some(e=>e.name==='first-contentful-paint'),{timeout:15000});await page.waitForTimeout(180);
  result.preHydration=await page.evaluate(()=>({timeOrigin:performance.timeOrigin,theme:document.documentElement.dataset.theme,scheme:document.documentElement.style.colorScheme,bg:getComputedStyle(document.body).backgroundColor,state:window.__nb23,headings:[...document.querySelectorAll('h1')].map(e=>e.textContent),jsHeld:true}));
  result.heldScripts=held.length;assert(held.length>0,id+' must actually hold hydration scripts');assert.equal(result.preHydration.theme,config.expected,id+' bootstrap');assert.equal(result.preHydration.scheme,config.expected,id+' bootstrap colour scheme');
  const fcp=result.preHydration.state.paints.find(e=>e.name==='first-contentful-paint');assert(fcp,id+' actual first contentful paint');assert.equal(fcp.theme,config.expected,id+' FCP theme');assert.equal(fcp.phase,'scripts-held',id+' FCP before hydration');
  result.preFrames=frames.length;result.releaseAt=await page.evaluate(()=>{window.__nb23.phase='scripts-released';return performance.timeOrigin+performance.now()});release();
  await page.locator('h1').first().waitFor({state:'visible',timeout:20000});await page.waitForTimeout(300);
  result.settled=await page.evaluate(()=>({theme:document.documentElement.dataset.theme,scheme:document.documentElement.style.colorScheme,bg:getComputedStyle(document.body).backgroundColor,heading:document.querySelector('h1')?.textContent,clientWidth:document.documentElement.clientWidth,documentWidth:document.documentElement.scrollWidth,state:window.__nb23}));
  assert.equal(result.settled.theme,config.expected,id+' hydrated theme');assert.equal(result.settled.scheme,config.expected,id+' hydrated scheme');assert(result.settled.documentWidth<=result.settled.clientWidth,id+' overflow');
  result.interaction={};
  if(config.name==='system-dark'||config.name==='system-light'){
   const changed=config.os==='dark'?'light':'dark';await page.emulateMedia({colorScheme:changed});await page.waitForFunction(v=>document.documentElement.dataset.theme===v,changed);result.interaction.systemChange=changed;await page.emulateMedia({colorScheme:config.os});await page.waitForFunction(v=>document.documentElement.dataset.theme===v,config.expected);
  }
  if(config.writeFailure){const toggle=page.getByRole('button',{name:'Switch to light mode'}).first();await toggle.click();await page.waitForFunction(()=>document.documentElement.dataset.theme==='light');result.interaction.failedWrite={current:'light',stored:await page.evaluate(()=>localStorage.getItem('easygas.theme'))};assert.equal(result.interaction.failedWrite.stored,'dark');}
  const snapshots=await page.evaluate(()=>{window.__nb23.phase='finished';return window.__nb23});result.finalSamples=snapshots.samples;result.finalThemes=snapshots.themes;
  capture=false;await cdp.send('Page.stopScreencast');
  const gz=gzipSync(JSON.stringify(frames),{mtime:0});result.framesFile=path.join(out,paintFolder,id+'.frames.json.gz');await fs.writeFile(result.framesFile,gz);result.framesSha256=sha(gz);result.frames=frames.length;
  if((role==='anonymous'&&config.name==='saved-dark')||(role!=='anonymous'&&config.name==='saved-dark')){result.screenshot=path.join(out,paintFolder,id+'.settled.png');await page.screenshot({path:result.screenshot});}
  assert.equal(forbidden.length,0,id+' no business POST attempted');
  result.expectedAnonymousResponses=responseErrors.filter(r=>role==='anonymous'&&r.path==='/api/me'&&r.status===401);
  const unexpectedResponses=responseErrors.filter(r=>!(role==='anonymous'&&r.path==='/api/me'&&r.status===401));
  const unexpectedDiagnostics=diagnostics.filter(d=>!(role==='anonymous'&&new URL(d.url||base,base).pathname==='/api/me'&&/status of 401/.test(d.text)&&result.expectedAnonymousResponses.length>0));
  assert.equal(unexpectedResponses.length,0,id+' unexpected HTTP errors: '+JSON.stringify(unexpectedResponses));assert.equal(unexpectedDiagnostics.length,0,id+' unexpected console diagnostics: '+JSON.stringify(unexpectedDiagnostics));assert.equal(errors.length,0,id+' JavaScript errors');result.status='PASS';
 }catch(e){result.failure=String(e.message);rejected.push({id,error:result.failure});console.error('FAIL',id,result.failure);}
 finally{capture=false;release();await cdp.send('Page.stopScreencast').catch(()=>{});await context.close();}
 results.push(result);await fs.writeFile(path.join(out,'candidate-paint-progress.json'),JSON.stringify({status:'RUNNING',browser:browser.version(),results},null,2)+'\n');console.log(JSON.stringify({id,status:result.status,held:result.heldScripts,frames:result.frames,failure:result.failure}));
}
try{
 if(!fieldRetest)for(const width of [390,1440]){
  for(const config of configs)await runCase({id:`NB23-RELEASE-PAINT-login-${config.name}-${width}`,route:'/login',config,width});
  for(const route of ['/','/register','/help'])for(const config of configs.slice(0,2))await runCase({id:`NB23-RELEASE-PAINT-${route==='/'?'home':route.slice(1)}-${config.name}-${width}`,route,config,width});
 }
 const accounts=JSON.parse(await fs.readFile('.data/design-system-release-20261217/qa-credentials.json','utf8')).accounts;
 for(const account of accounts.filter(a=>a.role==='owner')){
  const context=await browser.newContext({storageState:JSON.parse(await fs.readFile('.data/no-build-acceptance-20261223/candidate-browser-auth.json','utf8'))});const identity=await context.request.get(base+'/api/status',{maxRedirects:0});assert.equal(identity.status(),200);assert.deepEqual(await identity.json(),{status:'ready',scope:'demo'});authContexts.push(context);const response=await context.request.post(base+'/api/login',{data:{identifier:account.email,password:account.password},headers:{Origin:'https://easygas-client-demo.vercel.app'}});const data=await response.json();assert(response.ok()&&data.role===account.role,'Owned QA authentication must match role');const storageState=await context.storageState();sessions.push({role:account.role,created:true});
  for(const width of [390,1440])for(const config of [configs[0],configs[1]])await runCase({id:`NB23-RELEASE-PAINT-${account.role}-${config.name}-${width}`,route:account.role==='customer'?'/account':'/admin',config,width,storageState,role:account.role});
 }
}finally{
 for(let i=0;i<authContexts.length;i++){const context=authContexts[i];try{const response=await context.request.post(base+'/api/logout',{data:{},headers:{Origin:'https://easygas-client-demo.vercel.app'}}),after=await context.request.get(base+'/api/me');cleanup.push({role:sessions[i]?.role,logout:response.status(),meAfter:after.status(),invalidated:after.status()===401});}catch(e){cleanup.push({role:sessions[i]?.role,invalidated:false,error:String(e.message)})}await context.close();}
 await browser.close();
 const summary={status:results.length===4&&cleanup.length===1&&results.every(r=>r.status==='PASS')&&cleanup.every(r=>r.invalidated)?'PASS':'FAIL',browser:'Chrome159 / Playwright1.66',base,deployment:'dpl_Fz4Tc4RSG2SW3jQhWv3k91tLfsww',webSource:'d17d73b08849b6cf1609a31638cac293ce378549',currentBase:'f698b9baf594612b3ee2749e5fb6a9afb9767505',harnessSha256:sha(await fs.readFile(new URL(import.meta.url))),total:results.length,passed:results.filter(r=>r.status==='PASS').length,failed:results.filter(r=>r.status!=='PASS').length,results,cleanup,rejected,noMobileBuildOrExport:true,businessWrites:0,limits:['Isolated desktop Chrome with390px mobile viewport; not Android/iOS hardware or spoken assistive output.','Pre-hydration loaded shell captured with actual CDN scripts delayed; not physical display/pre-navigation browser blank certification.','Only six existing hosted QA roles authenticated; commercial role and complete external-provider/role/state Cartesian coverage remain open.']};await fs.writeFile(path.join(out,'candidate-paint.json'),JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify({status:summary.status,total:summary.total,passed:summary.passed,failed:summary.failed,cleanup}));if(summary.status!=='PASS')process.exitCode=1;
}
