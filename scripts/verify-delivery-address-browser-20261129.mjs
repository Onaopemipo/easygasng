import fs from 'node:fs/promises';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
const req=createRequire('/Users/philipog/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/package.json'),{chromium}=req('playwright');
const base=process.env.EASYGAS_ADDRESS_QA_BASE??'http://127.0.0.1:3191',out='docs/delivery-address-20261129';
assert(['http://127.0.0.1:3191','https://easygas-client-demo.vercel.app'].includes(base));
const hosted=base.startsWith('https:');
const qa=hosted?JSON.parse(await fs.readFile('/Users/philipog/Documents/ChatGPT/Easygas Smart Solution/.data/demo-test-logins-20261110.json','utf8')).accounts.find(x=>x.role==='owner'):JSON.parse(await fs.readFile('.data/admin-order-modal-qa.json','utf8'));
const suffix=hosted?'hosted-':'';
const report={status:'RUNNING',base,syntheticOnly:true,businessWrites:0,checks:[]};let token,browser,page;
async function call(action,body){return fetch(base+'/api/'+action,{method:'POST',headers:{origin:base,'content-type':'application/json','x-easygas-client':'native',...(token?{authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});}
const pass=x=>{report.checks.push(x);console.log('PASS',x);};
try{
 const login=await call('login',{email:qa.email,password:qa.password});assert.equal(login.status,200);token=(await login.json()).token;
 const denied=await fetch(base+'/api/delivery-address-search',{method:'POST',headers:{origin:'https://outside.invalid','content-type':'application/json'},body:'{}'});assert.equal(denied.status,403);
 const oversized=await call('delivery-address-search',{street:'x'.repeat(2100),zone:'Victoria Island'});assert.equal(oversized.status,413);
 const invalid=await call('delivery-address-search',{street:'27 Adeola Odeku Street',zone:'Brisbane'});assert.equal(invalid.status,400);pass('Real HTTP route rejects foreign origins, oversized payloads and unsupported delivery areas');
 const live=await call('delivery-address-search',{street:'27 Adeola Odeku Street',zone:'Victoria Island'});assert.equal(live.status,200);const result=await live.json();assert(result.suggestions.length);assert(result.suggestions.every(p=>p.latitude>6&&p.latitude<7&&p.longitude>3&&p.longitude<4));report.providerResult=result;pass('Live provider returns Lagos delivery suggestions without device coordinates');
 browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});const context=await browser.newContext({viewport:{width:1440,height:1000},geolocation:{latitude:-27.63705,longitude:152.85417},permissions:['geolocation']});await context.addCookies([{name:'easygas_session',value:token,url:base,httpOnly:true,sameSite:'Lax'}]);page=await context.newPage();
 report.lookupResponses=[];page.on("response",async r=>{if(new URL(r.url()).pathname==="/api/delivery-address-search")report.lookupResponses.push({status:r.status(),data:await r.json().catch(()=>null)});});page.setDefaultTimeout(45000);
 await page.addInitScript(()=>{window.gpsCalls=0;const original=navigator.geolocation.getCurrentPosition.bind(navigator.geolocation);navigator.geolocation.getCurrentPosition=(...args)=>{window.gpsCalls++;return original(...args);};});
 await page.goto(base+'/gas-order',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>{const el=document.querySelector('.delivery-pin-picker button');return el&&Object.keys(el).some(k=>k.startsWith('__reactProps'));});
 await page.getByLabel('Complete house address').fill('27 Adeola Odeku Street');await page.getByLabel('Delivery location',{exact:false}).last().selectOption('victoria-island');
 await page.getByText('Check the suggested location and confirm the pin below.',{exact:true}).waitFor();assert.equal(await page.evaluate(()=>window.gpsCalls),0);
 const picker=page.locator('.delivery-pin-picker'),confirm=picker.getByRole('checkbox');assert.equal(await confirm.isChecked(),false);
 if(await confirm.isDisabled())await picker.getByRole('button',{name:new RegExp(result.suggestions[0].label.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'))}).click();
 await confirm.check();assert.equal(await confirm.isChecked(),true);pass('Real checkout automatically searches entered address; customer explicitly confirms Lagos pin while device is in Australia');
 await picker.getByRole('button',{name:'Use my current location'}).click();await picker.getByText(/Your current location is outside Victoria Island/).waitFor();assert.equal(await confirm.isChecked(),true);pass('Overseas GPS explains the alternative and preserves confirmed Lagos delivery pin');
 await picker.screenshot({path:out+'/'+suffix+'checkout-address-desktop.png'});await page.setViewportSize({width:390,height:844});await picker.screenshot({path:out+'/'+suffix+'checkout-address-phone.png'});
 await page.getByLabel('Complete house address').fill('28 Another Lagos Street');assert.equal(await confirm.isChecked(),false);pass('Editing the delivery address requires a fresh confirmation');
 await page.route('**/api/delivery-address-search',route=>route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'Lookup unavailable'})}));await picker.getByRole('button',{name:'Find entered address'}).click();await picker.getByText(/Address lookup is unavailable/).waitFor();await picker.getByText('Paste a map link or coordinates',{exact:true}).click();await picker.getByLabel('Full map link or latitude, longitude').fill('6.43,3.42');await picker.getByRole('button',{name:'Use this location',exact:true}).click();await confirm.check();assert(await confirm.isChecked());pass('Provider failure retains manual map-link fallback and explicit confirmation');
 report.status='PASS';
}catch(error){report.status='FAIL';report.error=error.stack;if(page){report.pickerText=await page.locator('.delivery-pin-picker').innerText().catch(()=>null);report.formValues=await page.locator('textarea,select').evaluateAll(xs=>xs.map(x=>({tag:x.tagName,value:x.value,disabled:x.disabled}))).catch(()=>[]);await page.screenshot({path:out+'/'+suffix+'debug.png',fullPage:true}).catch(()=>{});}throw error;}finally{if(browser)await browser.close();if(token){assert.equal((await call('logout',{})).status,200);report.sessionRevoked=true;}await fs.writeFile(out+'/'+suffix+'browser.json',JSON.stringify(report,null,2)+'\n');}
