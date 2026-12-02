import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
const req=createRequire(path.resolve('tests/native-renderer/package.json'));
const React=req('react'),{create,act}=req('react-test-renderer');
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;
const dir=await fs.mkdtemp(path.join(os.tmpdir(),'easygas-ios-driver-'));
after(()=>fs.rm(dir,{recursive:true,force:true}));
const host=path.join(dir,'host.tsx');
await fs.writeFile(host,`import React from 'react';
export const View='View',Image='Image',Switch='Switch',Text='Text',TextInput='TextInput',FieldCaption='FieldCaption',Card='Card',Copy='Copy',Title='Title';
export const Button=({label,...p})=><button {...p}>{label}</button>;
export const useTheme=()=>({colors:{text:'#123',border:'#ddd',input:'#fff'}});
export default {expoConfig:{extra:{driverCameraEnabled:true}}};
export const cacheDirectory='file:///qa-cache/';export const deleteAsync=async()=>{};
export const requestCameraPermissionsAsync=async()=>globalThis.iosDriver.permission;
export const requestMediaLibraryPermissionsAsync=requestCameraPermissionsAsync;
export const launchCameraAsync=async()=>{globalThis.iosDriver.launches++;return globalThis.iosDriver.pick()};
export const launchImageLibraryAsync=launchCameraAsync;
export const captureFieldEvent=async(...args)=>globalThis.iosDriver.queue(...args);
`);
await build({entryPoints:['apps/mobile/DriverProof.tsx'],outfile:path.join(dir,'proof.cjs'),bundle:true,platform:'node',format:'cjs',jsx:'automatic',plugins:[{name:'native-host',setup(b){
 b.onResolve({filter:/^react(\/.*)?$/},a=>({path:req.resolve(a.path),external:true}));
 b.onResolve({filter:/^(react-native|expo-constants|expo-image-picker|expo-file-system\/legacy|\.\/(typography|theme|CustomerUI|field-queue))$/},()=>({path:host}));
}}]});
const Proof=req(path.join(dir,'proof.cjs')).default;
const button=(tree:any,label:string)=>tree.root.findAllByType('button').find((b:any)=>b.children[0]===label);
async function proof(){
 const state={permission:{granted:true},launches:0,records:[] as any[],pick:async()=>({canceled:false,assets:[{uri:'file:///qa-cache/photo.jpeg',base64:'aGVsbG8=',mimeType:'image/jpeg'}]}),queue:async(...args:any[])=>{state.records.push(args)}};
 (globalThis as any).iosDriver=state;let tree:any,queued=0;
 await act(async()=>{tree=create(React.createElement(Proof,{userId:'driver',order:{id:'order',attempt:{id:'current-attempt'}},galleryApproved:true,onQueued:()=>queued++}));});
 return {tree,state,queued:()=>queued,ready:async()=>{await act(async()=>{tree.root.findByType('TextInput').props.onChangeText('Consented completed refill photo');tree.root.findByType('Switch').props.onValueChange(true);});}};
}
test('IOSDRV-CAMERA-CONFIG: shared app enables driver camera and native permission copy without requesting microphone',()=>{
 const load=createRequire(path.resolve('apps/mobile/app.config.js'));delete load.cache[load.resolve('./app.config.js')];const config=load('./app.config.js');
 assert.equal(config.extra.driverCameraEnabled,true);
 const picker=config.plugins.find((p:any)=>Array.isArray(p)&&p[0]==='expo-image-picker')[1];
 assert.match(picker.cameraPermission,/customer consent/);assert.equal(picker.microphonePermission,false);
});
test('IOSDRV-PROOF-NEGATIVE: consent, denied permission, cancellation and encrypted-save failure never fabricate uploaded proof',async()=>{
 const {tree,state,ready,queued}=await proof();
 try{
  await act(async()=>button(tree,'Take Photo').props.onPress());assert.equal(state.launches,0);assert.match(JSON.stringify(tree.toJSON()),/Confirm consent/);
  await ready();state.permission.granted=false;
  await act(async()=>button(tree,'Take Photo').props.onPress());assert.equal(state.launches,0);assert.match(JSON.stringify(tree.toJSON()),/permission denied/);
  state.permission.granted=true;state.pick=async()=>({canceled:true} as any);
  await act(async()=>button(tree,'Choose approved photo from Gallery').props.onPress());assert.equal(state.records.length,0);assert.equal(queued(),0);
  state.pick=async()=>({canceled:false,assets:[{uri:'file:///qa-cache/photo.jpeg',base64:'aGVsbG8=',mimeType:'image/jpeg'}]});state.queue=async()=>{throw Error('Encrypted storage unavailable')};
  await act(async()=>button(tree,'Take Photo').props.onPress());assert.equal(queued(),0);assert.match(JSON.stringify(tree.toJSON()),/Encrypted storage unavailable/);
 }finally{await act(async()=>tree.unmount());}
});
test('IOSDRV-PROOF-REPEAT: repeated capture presses launch one picker and queue one current-attempt photo',async()=>{
 const {tree,state,ready,queued}=await proof();let resolve:any;
 try{
  await ready();state.pick=()=>new Promise(r=>resolve=r);let first:any,second:any;
  await act(async()=>{const press=button(tree,'Take Photo').props.onPress;first=press();second=press();});
  assert.equal(state.launches,1);
  await act(async()=>{resolve({canceled:false,assets:[{uri:'file:///qa-cache/photo.jpeg',base64:'aGVsbG8=',mimeType:'image/jpeg'}]});await Promise.all([first,second]);});
  assert.equal(state.records.length,1);assert.equal(state.records[0][4].attemptId,'current-attempt');assert.equal(queued(),1);
  assert.match(JSON.stringify(tree.toJSON()),/Pending Sync/);
 }finally{await act(async()=>tree.unmount());}
});
