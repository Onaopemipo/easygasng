// Test-only Node probes: real XML/CSS/parser and Metro module APIs; no app bundle/export.
if(process.argv[2]==='svg'){await (async()=>{
const fs=await import('node:fs/promises'),path=(await import('node:path')).default,os=(await import('node:os')).default,{createRequire}=await import('node:module');
const root=process.cwd(),req=createRequire(path.join(root,'package.json')),native=createRequire(path.join(root,'apps/mobile/package.json')),{build}=req('esbuild');
const dir=await fs.mkdtemp(path.join(os.tmpdir(),'easygas-ns23-svg-')),svg=path.join(root,'apps/mobile/node_modules/react-native-svg/src');
try{
await fs.writeFile(path.join(dir,'svg-api.ts'),`export {parse,camelCase,SvgAst}from ${JSON.stringify(path.join(svg,'xml.tsx'))};export {fetchText}from ${JSON.stringify(path.join(svg,'utils/fetchData.ts'))};`);
await fs.writeFile(path.join(dir,'tags.ts'),`export const tags=Object.fromEntries(['svg','style','g','rect','circle','path','defs','linearGradient','stop','text','use','foreignObject'].map(x=>[x,x]));`);
await fs.writeFile(path.join(dir,'native.ts'),`export const Platform={OS:'ios'};`);
await build({stdin:{contents:`export {parse}from ${JSON.stringify(path.join(svg,'xml.tsx'))};export {inlineStyles}from ${JSON.stringify(path.join(svg,'css/css.tsx'))};`,resolveDir:root,loader:'tsx'},outfile:path.join(dir,'probe.cjs'),bundle:true,platform:'node',format:'cjs',jsx:'automatic',plugins:[{name:'native-drawing-host-only',setup(b){b.onResolve({filter:/^react(\/.*)?$/},a=>({path:native.resolve(a.path),external:true}));b.onResolve({filter:/^react-native-svg$/},()=>({path:path.join(dir,'svg-api.ts')}));b.onResolve({filter:/^\.\/xmlTags$/},a=>a.importer===path.join(svg,'xml.tsx')?{path:path.join(dir,'tags.ts')}:undefined);b.onResolve({filter:/^react-native$/},()=>({path:path.join(dir,'native.ts')}));}}]});
const {parse,inlineStyles}=createRequire(import.meta.url)(path.join(dir,'probe.cjs'));
const fixtures=JSON.parse(await fs.readFile(path.join(root,'docs/design-system/native-security-audit-20261223/svg-baseline.json'),'utf8')).map(x=>[x.id,x.xml]);
function summary(n){return typeof n==='string'?n:{tag:n.tag,props:n.props,style:n.style??null,children:n.children.map(summary)};}
const output=[];for(const[id,xml]of fixtures){let result;parse(xml,ast=>{inlineStyles(ast);result=summary(ast);return ast;});output.push({id,xml,result});}
await fs.writeFile(process.argv[3],JSON.stringify(output,null,2)+'\n');console.log('Verified actual unchanged SVG XML/CSS parser on'+output.length+' fixtures;drawing surfaces only are stubbed.');
}finally{await fs.rm(dir,{recursive:true,force:true});}

})();}else if(process.argv[2]==='metro'){await (async()=>{
const fs=await import('node:fs'),path=(await import('node:path')).default,{createRequire}=await import('node:module'),assert=(await import('node:assert/strict')).default;
const root=process.cwd(),mobile=path.join(root,'apps/mobile'),req=createRequire(path.join(mobile,'package.json')),config=req(path.join(mobile,'metro.config.cjs')),{resolve}=req('metro-resolver'),babel=req('@babel/core');
const packages=['css-select','domutils','domhandler','domelementtype','dom-serializer','entities','nth-check','boolbase'];
const getPackage=p=>fs.existsSync(p)?JSON.parse(fs.readFileSync(p,'utf8')):null;
function getPackageForModule(f){for(let d=path.dirname(f);d!==path.dirname(d)&&path.basename(d)!=='node_modules';d=path.dirname(d)){const p=path.join(d,'package.json');if(fs.existsSync(p))return{rootPath:d,packageJson:getPackage(p),packageRelativePath:path.relative(d,f)};}return null;}
const results=[];
for(const platform of ['ios','android'])for(const esm of [false,true])for(const name of packages){
 const warnings=[];const ctx={allowHaste:false,assetExts:new Set(config.resolver.assetExts),customResolverOptions:{},dev:false,disableHierarchicalLookup:config.resolver.disableHierarchicalLookup,doesFileExist:p=>fs.existsSync(p)&&fs.statSync(p).isFile(),extraNodeModules:config.resolver.extraNodeModules,getPackage,getPackageForModule,isESMImport:esm,fileSystemLookup:p=>{try{const s=fs.statSync(p);return{exists:true,type:s.isDirectory()?'d':'f',realPath:fs.realpathSync(p)};}catch(e){if(e.code==='ENOENT'||e.code==='ENOTDIR')return{exists:false};throw e;}},mainFields:config.resolver.resolverMainFields,nodeModulesPaths:config.resolver.nodeModulesPaths,originModulePath:path.join(mobile,'node_modules/react-native-svg/src/css/css.tsx'),preferNativePlatform:true,resolveAsset:()=>null,redirectModulePath:p=>p,resolveHasteModule:()=>null,resolveHastePackage:()=>null,sourceExts:config.resolver.sourceExts,unstable_conditionNames:config.resolver.unstable_conditionNames,unstable_conditionsByPlatform:config.resolver.unstable_conditionsByPlatform,unstable_enablePackageExports:config.resolver.unstable_enablePackageExports,unstable_incrementalResolution:false,unstable_logWarning:m=>warnings.push(m)};
 const r=resolve(ctx,name,platform);assert.equal(r.type,'sourceFile');assert(r.filePath.startsWith(path.join(mobile,'node_modules',name)));assert.deepEqual(warnings,[]);
 const transformed=babel.transformSync(fs.readFileSync(r.filePath,'utf8'),{filename:r.filePath,cwd:mobile,babelrc:false,configFile:false,presets:[createRequire(config.transformer.babelTransformerPath).resolve('babel-preset-expo')],caller:{name:'metro',platform,isDev:false,isServer:false,supportsStaticESM:false}});assert(transformed?.code);assert(!/\b(?:import\s+(?:\w|\{|\*)|export\s+(?:\{|\*|default|const|function))/.test(transformed.code));results.push({platform,import:esm,package:name,path:path.relative(root,r.filePath),resolvedAndTransformed:true});
}
fs.writeFileSync(process.argv[3],JSON.stringify({status:'PASS',cases:results,total:results.length,mobileAppBundleProduced:false},null,2)+'\n');console.log('PASS'+results.length+'actual Metro package resolutions and Expo/Babel single-module transforms; no app bundle.');

})();}else{throw Error('Unknown test probe mode');}
