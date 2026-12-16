import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import { nativePalettes } from '../packages/design-system/native';
const require = createRequire(path.resolve('tests/native-renderer/package.json'));
const React = require('react');
const {create, act} = require('react-test-renderer');
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const temp = await fs.mkdtemp(path.join(os.tmpdir(),'easygas-colour-contexts-'));
after(()=>fs.rm(temp,{recursive:true,force:true}));
const hosts = path.join(temp,'hosts.tsx');
await fs.writeFile(hosts, `import React from 'react';
import {nativePalettes} from ${JSON.stringify(path.resolve('packages/design-system/native.ts'))};
export const useTheme=()=>({colors:nativePalettes[globalThis.__easygasColourMode??'light'],dark:globalThis.__easygasColourMode==='dark'});
export const View='View',Pressable='Pressable';
export const StyleSheet={create:x=>x,flatten:x=>Array.isArray(x)?Object.assign({},...x.filter(Boolean)):x};
export const Text=({style,children,...props})=>React.createElement('Text',{...props,style:[{color:useTheme().colors.text},style]},children);
export const NextText=Text,NextCard=View,NextList=View,ContextSheet=View;
export const Ionicons=()=>null,NativeWalletFunding=()=>null,Feedback=()=>null,NextButton=()=>null;
export const NextIntro=()=>null,NextRow=()=>null,NextEmpty=()=>null;
export const money=value=>String(value);
`);
async function component(file:string){const out=path.join(temp,path.basename(file)+'.cjs');await build({entryPoints:[path.resolve(file)],outfile:out,bundle:true,platform:'node',format:'cjs',jsx:'automatic',plugins:[{name:'colour-hosts',setup(b){b.onResolve({filter:/^react(\/.*)?$/},a=>({path:require.resolve(a.path),external:true}));b.onResolve({filter:/^(react-native|@expo\/vector-icons|\.\/(theme|typography|HostedPayment|ContextSheet|CustomerUI|MobileNextUI))$/},()=>({path:hosts}));}}]});return createRequire(import.meta.url)(out);}
const [{DriverBadge},{default:Wallet}] = await Promise.all([component('apps/mobile/DriverSaaS.tsx'),component('apps/mobile/CustomerWallet.tsx')]);
function flatten(style:any):any{return Array.isArray(style)?Object.assign({},...style.filter(Boolean).map(flatten)):style??{};}
function background(node:any,fallback:string){for(let p=node.parent;p;p=p.parent){const bg=flatten(p.props.style).backgroundColor;if(bg)return bg;}return fallback;}
function luminance(hex:string){const v=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return v[0]*.2126+v[1]*.7152+v[2]*.0722;}
function ratio(a:string,b:string){const x=luminance(a),y=luminance(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
test('COL16-NATIVE-BADGES: actual driver badge labels retain readable foreground/background pairs for every existing tone in both themes',async()=>{
 for(const mode of ['light','dark'] as const){(globalThis as any).__easygasColourMode=mode;for(const label of ['Delivered','At destination','In progress','Picked up','Assigned','Unknown']){let tree:any;await act(async()=>{tree=create(React.createElement(DriverBadge,{label}));});const text=tree.root.findByType('Text');assert.deepEqual(text.props.children,label);const fg=flatten(text.props.style).color,bg=background(text,nativePalettes[mode].surface);assert.ok(ratio(fg,bg)>=4.5,`${mode} ${label}: ${fg}/${bg}`);await act(async()=>tree.unmount());}}
});
test('COL16-NATIVE-WALLET: actual wallet action remains legible in both themes without changing balance or calling a business API',async()=>{
 for(const mode of ['light','dark'] as const){(globalThis as any).__easygasColourMode=mode;let calls=0,tree:any;await act(async()=>{tree=create(React.createElement(Wallet,{wallet:{balanceKobo:123456,entries:[]},api:async()=>{calls++;throw Error('No business call expected');},userId:'synthetic-colour-only',navigate:()=>{},reload:async()=>{}}));});const action=tree.root.findAllByType('Text').find((x:any)=>x.props.children==='Add money');assert.ok(action);assert.ok(ratio(flatten(action.props.style).color,background(action,nativePalettes[mode].surface))>=4.5,mode);assert.ok(tree.root.findAllByType('Text').some((x:any)=>x.props.children==='123456'));assert.equal(calls,0);await act(async()=>tree.unmount());}
});
