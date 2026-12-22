import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
import {themeBootstrapFor, resolvedTheme} from '../packages/business-rules/src/theme';

// Executes the actual shipping bootstrap and provider. This is contract evidence,
// not a claim about physical first-paint frames, browser hydration or VoiceOver.
function bootstrap({preference='light',systemDark=false,readFailure=false,mediaFailure=false,enabled=true}:any={}) {
  const writes:string[]=[]; let reads=0, mediaReads=0;
  const document={documentElement:{dataset:{} as Record<string,string>,style:{} as Record<string,string>}};
  const localStorage={getItem(key:string){assert.equal(key,'easygas.theme');reads++;if(readFailure)throw new Error('Storage denied');return preference;}};
  vm.runInNewContext(themeBootstrapFor(enabled),{document,localStorage,matchMedia:(query:string)=>{assert.equal(query,'(prefers-color-scheme: dark)');mediaReads++;if(mediaFailure)throw Error('Media query unavailable');return{matches:systemDark};}},{timeout:100});
  return {theme:document.documentElement.dataset.theme,scheme:document.documentElement.style.colorScheme,reads,mediaReads,writes};
}
const req=createRequire(path.resolve('tests/native-renderer/package.json'));const React=req('react'),{create,act}=req('react-test-renderer');(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;
const temp=await fs.mkdtemp(path.join(os.tmpdir(),'easygas-nb22-theme-'));after(()=>fs.rm(temp,{recursive:true,force:true}));
await fs.writeFile(path.join(temp,'navigation.ts'),"export const usePathname=()=>globalThis.__nb22Route ?? '/account';");
await build({entryPoints:[path.resolve('apps/web/components/theme-provider.tsx')],outfile:path.join(temp,'provider.cjs'),bundle:true,platform:'node',format:'cjs',jsx:'automatic',plugins:[{name:'theme-host-boundaries',setup(b){b.onResolve({filter:/^react(\/.*)?$/},a=>({path:req.resolve(a.path),external:true}));b.onResolve({filter:/^next\/navigation$/},()=>({path:path.join(temp,'navigation.ts')}));}}]});
const {ThemeProvider,useTheme}=createRequire(import.meta.url)(path.join(temp,'provider.cjs'));let observed:any;
function Probe(){observed=useTheme();return React.createElement('theme-state',{selected:observed.theme,resolved:observed.resolvedTheme});}
async function provider(options:any={},run:(state:any,tree:any)=>Promise<void>){
  const keys=['document','window','localStorage','matchMedia','__nb22Route'];const previous=Object.fromEntries(keys.map(k=>[k,{present:Object.hasOwn(globalThis,k),value:(globalThis as any)[k]}]));
  const listeners=new Map<string,Set<any>>();const mediaListeners=new Set<any>();const media:any={matches:!!options.systemDark,addEventListener:(_k:string,f:any)=>mediaListeners.add(f),removeEventListener:(_k:string,f:any)=>mediaListeners.delete(f)};
  if(options.legacyMedia){media.addListener=(f:any)=>mediaListeners.add(f);media.removeListener=(f:any)=>mediaListeners.delete(f);delete media.addEventListener;delete media.removeEventListener;}
  const state={stored:options.preference??'light',writes:[]as any[],meta:[]as any[],media,mediaListeners,listeners,root:{dataset:{theme:'bootstrap'},style:{colorScheme:'bootstrap'}}};
  Object.assign(globalThis,{__nb22Route:'/account',document:{documentElement:state.root,getElementById:(id:string)=>{assert.equal(id,'easygas-theme-colour');return{setAttribute:(k:string,v:string)=>state.meta.push([k,v])};}},localStorage:{getItem:(k:string)=>{assert.equal(k,'easygas.theme');if(options.readFailure)throw Error('Storage denied');return state.stored;},setItem:(k:string,v:string)=>{assert.equal(k,'easygas.theme');if(options.writeFailure)throw Error('Storage full');state.stored=v;state.writes.push([k,v]);}},matchMedia:(q:string)=>{assert.equal(q,'(prefers-color-scheme: dark)');if(options.mediaFailure)throw Error('Media API unavailable');return media;},window:{addEventListener:(k:string,f:any)=>{if(!listeners.has(k))listeners.set(k,new Set());listeners.get(k)!.add(f);},removeEventListener:(k:string,f:any)=>listeners.get(k)?.delete(f)}});
  let tree:any;
  try{await act(async()=>{tree=create(React.createElement(ThemeProvider,{enabled:options.enabled!==false},React.createElement(Probe)));});await run(state,tree);}finally{if(tree)await act(async()=>tree.unmount());for(const[k,v]of Object.entries(previous)){if(v.present)(globalThis as any)[k]=v.value;else delete(globalThis as any)[k];}}
  assert.equal(mediaListeners.size,0,'OS subscription cleaned up');assert.equal(listeners.get('storage')?.size??0,0,'cross-tab subscription cleaned up');
}
test('NB22-BOOT-SAVED: actual bootstrap resolves saved Light/Dark/System before any app effect, without touching unrelated storage',()=>{
  for(const systemDark of [false,true])for(const preference of ['light','dark','system']){
    const r=bootstrap({preference,systemDark});const expected=preference==='dark'||(preference==='system'&&systemDark)?'dark':'light';assert.equal(r.theme,expected);assert.equal(r.scheme,expected);assert.equal(r.reads,1);assert.equal(r.mediaReads,preference==='system'?1:0);
  }
});
test('NB22-BOOT-FAILURE: denied storage, malformed preferences and failed System media queries safely select the existing Light fallback',()=>{
  for(const systemDark of [false,true]){
    for(const preference of [null,'','corrupt','DARK']){const r=bootstrap({preference,systemDark});assert.equal(r.theme,'light');assert.equal(r.scheme,'light');}
    for(const options of [{readFailure:true},{preference:'system',mediaFailure:true}]){const r=bootstrap({...options,systemDark});assert.equal(r.theme,'light');assert.equal(r.scheme,'light');}
  }
});
test('NB22-BOOT-DISABLED: disabled appearance cannot read storage or media and always resolves Light',()=>{
  const r=bootstrap({enabled:false,preference:'dark',readFailure:true,mediaFailure:true});assert.equal(r.theme,'light');assert.equal(r.scheme,'light');assert.equal(r.reads,0);assert.equal(r.mediaReads,0);
});
test('NB22-BOOT-ROUTES: the 79 retained route patterns do not override a selected theme, including System and invalid-value fallback',async()=>{
  const inventory=JSON.parse(await fs.readFile('docs/design-system/route-coverage.json','utf8'));assert.equal(inventory.webRoutes.length,79);
  for(const {route}of inventory.webRoutes)for(const preference of ['light','dark','system'] as const)for(const systemDark of [false,true])assert.equal(resolvedTheme(preference,systemDark,route),preference==='dark'||(preference==='system'&&systemDark)?'dark':'light',route);
});

test('NB22-PROVIDER-READ: actual provider recovers denied storage without an unhandled effect or mismatched resolved root/colour scheme',async()=>{
  await provider({readFailure:true,systemDark:true},async s=>{assert.equal(observed.theme,'light');assert.equal(observed.resolvedTheme,'light');assert.equal(s.root.dataset.theme,'light');assert.equal(s.root.style.colorScheme,'light');assert.equal(s.meta.at(-1)[0],'content');});
});
test('NB22-PROVIDER-WRITE: failed storage writes preserve usable current appearance without claiming persistence, and do not clear unrelated storage',async()=>{
  await provider({preference:'dark',writeFailure:true},async s=>{await act(async()=>observed.setTheme('light'));assert.equal(observed.resolvedTheme,'light');assert.equal(s.root.dataset.theme,'light');assert.equal(s.root.style.colorScheme,'light');assert.equal(s.stored,'dark');assert.deepEqual(s.writes,[]);});
});
test('NB22-PROVIDER-SYSTEM: actual provider follows OS changes in System mode and preserves selected Dark across OS/route changes',async()=>{
  await provider({preference:'system'},async(s,tree)=>{assert.equal(observed.resolvedTheme,'light');s.media.matches=true;await act(async()=>{for(const f of s.mediaListeners)f();});assert.equal(observed.resolvedTheme,'dark');await act(async()=>observed.setTheme('dark'));s.media.matches=false;await act(async()=>{for(const f of s.mediaListeners)f();(globalThis as any).__nb22Route='/admin/orders';tree.update(React.createElement(ThemeProvider,null,React.createElement(Probe)));});assert.equal(observed.resolvedTheme,'dark');assert.equal(s.root.dataset.theme,'dark');assert.deepEqual(s.writes,[['easygas.theme','dark']]);});
});
test('NB22-PROVIDER-TABS: actual cross-tab preference updates and removals apply; unrelated storage events cannot change appearance',async()=>{
  await provider({preference:'dark'},async s=>{const event=async(key:string|null,newValue:string|null)=>act(async()=>{for(const f of s.listeners.get('storage')??[])f({key,newValue});});await event('other-app.preference','light');assert.equal(observed.theme,'dark');await event('easygas.theme','light');assert.equal(observed.resolvedTheme,'light');await event('easygas.theme','dark');assert.equal(s.root.dataset.theme,'dark');await event('easygas.theme',null);assert.equal(observed.theme,'light');await event(null,null);assert.equal(s.root.style.colorScheme,'light');assert.deepEqual(s.writes,[]);});
});
test('NB22-PROVIDER-DISABLED: disabled provider exposes Light and cannot persist a requested Dark selection',async()=>{
  await provider({enabled:false,preference:'dark'},async s=>{await act(async()=>observed.setTheme('dark'));assert.equal(observed.resolvedTheme,'light');assert.equal(s.root.dataset.theme,'light');assert.deepEqual(s.writes,[]);});
});

test('NB22-PROVIDER-MEDIA-RECOVERY: unavailable OS appearance APIs and legacy subscriptions cannot crash a saved-theme workspace',async()=>{
 for(const preference of ['light','dark','system'])await provider({preference,mediaFailure:true},async s=>{const expected=preference==='dark'?'dark':'light';assert.equal(observed.resolvedTheme,expected);assert.equal(s.root.dataset.theme,expected);await act(async()=>observed.setTheme('dark'));assert.equal(s.root.dataset.theme,'dark');});
 await provider({preference:'system',legacyMedia:true},async s=>{assert.equal(s.mediaListeners.size,1);s.media.matches=true;await act(async()=>{for(const f of s.mediaListeners)f();});assert.equal(observed.resolvedTheme,'dark');});
});
