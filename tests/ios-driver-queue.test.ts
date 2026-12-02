import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
const dir=await fs.mkdtemp(path.join(os.tmpdir(),'easygas-ios-queue-'));after(()=>fs.rm(dir,{recursive:true,force:true}));
const host=path.join(dir,'device.mjs');
await fs.writeFile(host,`export default {expoConfig:{extra:{easygasRuntime:'local-demo'}}};
export const files=new Map(),keys=new Map();export const documentDirectory='file:///documents/',cacheDirectory='file:///cache/',EncodingType={Base64:'base64'};
export const getInfoAsync=async p=>({exists:files.has(p)||[...files.keys()].some(k=>k.startsWith(p))});
export const makeDirectoryAsync=async()=>{};export const writeAsStringAsync=async(p,v)=>files.set(p,v);export const readAsStringAsync=async p=>{if(!files.has(p))throw Error('Missing QA file');return files.get(p)};
export const readDirectoryAsync=async p=>[...files.keys()].filter(k=>k.startsWith(p)).map(k=>k.slice(p.length));
export const moveAsync=async({from,to})=>{files.set(to,files.get(from));files.delete(from)};export const deleteAsync=async p=>{files.delete(p)};
export const WHEN_UNLOCKED_THIS_DEVICE_ONLY=1,AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY=2;export const getItemAsync=async k=>keys.get(k)||null,setItemAsync=async(k,v)=>keys.set(k,v),deleteItemAsync=async k=>keys.delete(k);
export const getRandomBytesAsync=async n=>crypto.getRandomValues(new Uint8Array(n)),randomUUID=()=>crypto.randomUUID();
export class File {constructor(p){this.uri=p;this.name=p.split('/').pop();this.type=p.endsWith('.png')?'image/png':'image/jpeg'}async bytes(){return new Uint8Array(Buffer.from(files.get(this.uri),'base64'))}slice(){throw Error('Legacy React Native Blob does not support ArrayBuffer parts')}};export const fetch=(...args)=>globalThis.fetch(...args);export const requestMediaLibraryPermissionsAsync=async()=>({granted:false}),launchImageLibraryAsync=async()=>({canceled:true});
export const blobToArrayBufferAsync=b=>b.arrayBuffer();
export const View='View',Pressable='Pressable',Switch='Switch',Text='Text',FieldCaption='Text',TextInput='TextInput',useTheme=()=>({colors:{}}),useState=()=>[];
`);
await build({stdin:{contents:`export {photoUploader} from './apps/mobile/DriverPhoto';export {captureFieldEvent,fieldQueue,syncDriverFieldQueue} from './apps/mobile/field-queue';export {files} from '${host}';export {convertFormDataAsync} from './apps/mobile/node_modules/expo/src/winter/fetch/convertFormData';`,resolveDir:process.cwd(),loader:'tsx'},outfile:path.join(dir,'queue.cjs'),bundle:true,platform:'node',format:'cjs',define:{__DEV__:'true'},plugins:[{name:'device-adapters',setup(b){b.onResolve({filter:/blobUtils$/},()=>({path:host}));b.onResolve({filter:/^(react|react-native|expo-constants|expo-crypto|expo-secure-store|expo-file-system(\/legacy)?|expo\/fetch|expo-image-picker|\.\/(typography|theme|surfaces))$/},()=>({path:host}));}}]});
const {photoUploader,captureFieldEvent,fieldQueue,syncDriverFieldQueue,files,convertFormDataAsync}=createRequire(import.meta.url)(path.join(dir,'queue.cjs'));
test('IOSDRV-UPLOAD-RETRY: transient upload failure remains encrypted and retryable; successful retry removes queue only after server receipt',async()=>{
 const userId=crypto.randomUUID(),orderId=crypto.randomUUID(),attemptId=crypto.randomUUID();
 const originalFetch=globalThis.fetch,OriginalForm=globalThis.FormData;let requests=0;
 (globalThis as any).FormData=class{values:any[]=[];append(...a:any[]){this.values.push(a)}entries(){return this.values.map(([k,v])=>[k,v])[Symbol.iterator]()}};
 globalThis.fetch=async(_url:any,init:any)=>{requests++;assert.equal(init.headers.Authorization,'Bearer qa-token');assert.equal(typeof init.body.values.find(([k]:any)=>k==='image')[1].bytes,'function');const serialized=await convertFormDataAsync(init.body,'qa-boundary');assert(serialized.body instanceof Uint8Array);assert(Buffer.from(serialized.body).includes(Buffer.from('synthetic-qa')));assert.equal(init.body.values.find(([k]:any)=>k==='orderId')[1],orderId);return requests===1?Response.json({error:'Synthetic outage'},{status:503}):Response.json({id:'server-photo'});};
 try{
  await captureFieldEvent(userId,'order:'+orderId,1,'photo',{orderId,attemptId,base64:'c3ludGhldGljLXFh',alt:'Synthetic consented refill',consent:true,mime:'image/jpeg'});
  const sealed=[...files.values()].join('');assert(!sealed.includes('Synthetic consented refill'));assert(!sealed.includes('c3ludGhldGljLXFh'));
  const api=async()=>[{id:orderId,status:'out_for_delivery',attempt:{id:attemptId}}],upload=photoUploader('http://127.0.0.1:3166','qa-token');
  const failed=await syncDriverFieldQueue(userId,api,upload);assert.equal(failed.sent,0);assert.equal((await fieldQueue(userId)).length,1);assert.notEqual((await fieldQueue(userId))[0].syncState,'Conflict');
  const retried=await syncDriverFieldQueue(userId,api,upload);assert.equal(retried.sent,1);assert.deepEqual(retried.conflicts,[]);assert.equal((await fieldQueue(userId)).length,0);assert.equal(requests,2);
 }finally{globalThis.fetch=originalFetch;globalThis.FormData=OriginalForm;}
});
test('IOSDRV-UPLOAD-ATTEMPT: reassigned attempts retain encrypted photo for review and never upload it into a different visit',async()=>{
 const userId=crypto.randomUUID(),orderId=crypto.randomUUID();let uploaded=0;
 await captureFieldEvent(userId,'order:'+orderId,1,'photo',{orderId,attemptId:'old-attempt',base64:'c3ludGhldGlj',alt:'Synthetic photo',consent:true});
 const result=await syncDriverFieldQueue(userId,async()=>[{id:orderId,status:'out_for_delivery',attempt:{id:'new-attempt'}}],async()=>{uploaded++});
 assert.equal(uploaded,0);assert.equal(result.sent,0);assert.match(result.conflicts[0],/Requires Review/);assert.equal((await fieldQueue(userId))[0].syncState,'Conflict');
});
