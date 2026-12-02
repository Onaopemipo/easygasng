// Execute the real client dialog/component tree. SSR deliberately omits portal content.
import {after} from 'node:test';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const req=createRequire(resolve('tests/native-renderer/package.json'));
const R=req('react'),{create,act}=req('react-test-renderer');
let temp:string,bundle:Promise<any>;
after(async()=>{if(temp)await rm(temp,{recursive:true,force:true});});
async function component(){if(!bundle)bundle=(async()=>{
 temp=await mkdtemp(join(tmpdir(),'easygas-client-order-'));const browser=join(temp,'browser.tsx');
 await writeFile(browser,`import React from 'react';export const createPortal=c=>c;export const usePathname=()=>'/admin/orders';export const useRouter=()=>({push(){},replace(){},refresh(){}});export const useSearchParams=()=>new URLSearchParams();export default function Link({children,...p}){return <a {...p}>{children}</a>}`);
 await build({stdin:{contents:"export {default} from './apps/web/components/admin-order-details';",resolveDir:process.cwd(),loader:'tsx'},outfile:join(temp,'ui.cjs'),bundle:true,format:'cjs',platform:'node',jsx:'automatic',plugins:[{name:'browser-hosts',setup(b){b.onResolve({filter:/^react(\/.*)?$/},a=>({path:req.resolve(a.path),external:true}));b.onResolve({filter:/^(react-dom|next\/navigation|next\/link)$/},()=>({path:browser}));}}]});
 return createRequire(import.meta.url)(join(temp,'ui.cjs')).default;
})();return bundle;}
function node(tree:any):any {if(tree==null||typeof tree==='string')return tree;if(Array.isArray(tree))return tree.map(node);const props={...tree.props};for(const k of Object.keys(props))if(k.startsWith('on')||k==='ref')delete props[k];return React.createElement(tree.type,props,...(tree.children??[]).map(node));}
export async function renderClientOrder(element:React.ReactElement<any>){
 const Component=await component(),previous={document:(globalThis as any).document,window:(globalThis as any).window,fetch:globalThis.fetch,IS_REACT_ACT_ENVIRONMENT:(globalThis as any).IS_REACT_ACT_ENVIRONMENT};let renderer:any;
 (globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;
 (globalThis as any).document={body:{style:{overflow:''}},activeElement:null,addEventListener(){},removeEventListener(){},querySelector(){return null;}};
 (globalThis as any).window={location:{pathname:'/admin/orders',href:'https://synthetic.invalid/admin/orders'},addEventListener(){},removeEventListener(){},dispatchEvent(){}};
 globalThis.fetch=(async(_url:any,options:any)=>{if(options?.method&&options.method!=='GET')throw Error('Presentation test must not mutate');return{ok:true,status:200,json:async()=>({runs:[],vehicles:[],drivers:[]})};}) as any;
 try{await act(async()=>{renderer=create(R.createElement(Component,element.props));});return renderToStaticMarkup(node(renderer.toJSON()));}
 finally{if(renderer)await act(async()=>renderer.unmount());Object.assign(globalThis,previous);}
}
