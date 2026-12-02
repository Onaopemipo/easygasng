// Read-only visual verification of the existing demo. Only this verifier's login/logout mutate sessions.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire('/Users/philipog/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/package.json');
const {chromium}=require('playwright');
const root='/Users/philipog/Documents/ChatGPT/Easygas Smart Solution';
const base='https://easygas-client-demo.vercel.app',out='docs/saas-polish-20261129/browser';
const credentials=JSON.parse(await fs.readFile(root+'/.data/demo-test-logins-20261110.json','utf8'));
const account=credentials.accounts.find(x=>x.role==='owner');
const report={status:'RUNNING',base,businessWrites:0,checks:[],geometry:[]};
let token,browser;
async function auth(action,body){assert(['login','logout'].includes(action));const r=await fetch(base+'/api/'+action,{method:'POST',headers:{origin:base,'content-type':'application/json','x-easygas-client':'native',...(token?{authorization:'Bearer '+token}:{})},body:JSON.stringify(body),signal:AbortSignal.timeout(45000)});assert.equal(r.status,200);return r.json();}
function pass(name){report.checks.push(name);console.log('PASS',name);}
try{
 token=(await auth('login',{email:account.email,password:account.password})).token;assert(token);
 browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
 await context.addCookies([{name:'easygas_session',value:token,url:base,httpOnly:true,sameSite:'Lax'}]);
 const page=await context.newPage();page.setDefaultTimeout(60000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/business.snapshot?**',async route=>{await new Promise(resolve=>setTimeout(resolve,700));await route.continue();});
 await page.goto(base+'/admin',{waitUntil:'domcontentloaded'});
 await page.locator('.ac-financial-kpis').waitFor();assert.equal(await page.locator('.ac-financial-kpi').count(),4);assert.equal(await page.locator('.ac-financial-kpis .eg-loader').count(),0);
 pass('Published dashboard reveals four settled financial cards');await page.screenshot({path:out+'/hosted-dashboard.png',fullPage:true});
 const before=await page.locator('.ac-financial-kpis').innerText();await page.getByRole('button',{name:'Refresh',exact:true}).last().click();
 assert.equal(await page.locator('.ac-financial-kpis').innerText(),before);await page.getByText('Refreshing…',{exact:true}).waitFor();assert.equal(await page.locator('.ac-financial-kpis .eg-loader').count(),0);await page.getByText('Refreshing…',{exact:true}).waitFor({state:'hidden'});pass('Published refresh retains figures without per-card loaders');
 await page.goto(base+'/admin/orders',{waitUntil:'domcontentloaded'});
 const details=page.locator('tr').filter({hasText:/cancelled|delivered/i}).getByRole('button',{name:/^View .* details$/}).first();await details.waitFor();
 assert((await details.boundingBox()).height>=44);pass('Published Details action has a 44px target');
 for(const [width,height] of [[1440,1000],[390,844]]){
  await page.setViewportSize({width,height});await details.click();const dialog=page.getByRole('dialog');await dialog.waitFor();
  const g=await dialog.evaluate(el=>{const r=el.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height,vw:innerWidth,vh:innerHeight,directBody:el.parentElement.parentElement===document.body,locked:document.body.style.overflow==='hidden'};});report.geometry.push(g);
  assert(g.directBody&&g.locked);assert(Math.abs(g.x+g.width/2-width/2)<2);assert(Math.abs(g.y+g.height/2-height/2)<2);assert(g.y>=7&&g.y+g.height<=height-7);
  await page.screenshot({path:out+'/hosted-order-'+width+'.png'});await page.keyboard.press('Tab');assert(await dialog.evaluate(el=>el.contains(document.activeElement)));await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
  assert(await details.evaluate(el=>el===document.activeElement));assert.notEqual(await page.evaluate(()=>document.body.style.overflow),'hidden');
 }
 pass('Published desktop and phone dialogs centre, trap focus and restore scrolling');assert.deepEqual(errors,[]);report.status='PASS';
}catch(error){report.status='FAIL';report.error=error.stack;throw error;}finally{if(browser)await browser.close();if(token){await auth('logout',{});report.sessionRevoked=true;}await fs.writeFile(out+'/hosted-report.json',JSON.stringify(report,null,2)+'\n');}
