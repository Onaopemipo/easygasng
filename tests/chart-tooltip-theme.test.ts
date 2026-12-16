import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {themedChartTooltip} from '../apps/web/components/aurora-chart';
import {reviewedNoBuildColourSourceHash} from '../scripts/lib/reviewed-no-build-colours-20261217-source.mjs';
const hash=(b:any)=>createHash('sha256').update(b).digest('hex');
test('NB17-CHART-THEME: real caller trigger settings retain light/dark tooltip defaults and formatter identity',()=>{
 const formatter=()=> 'authorised caller result', option=Object.freeze({trigger:'axis',formatter,axisPointer:Object.freeze({type:'line'})});
 for(const color of ['#10271E','#F2F7F3']){
  const defaults={backgroundColor:color==='#10271E'?'#FFFFFF':'#1A3025',borderColor:'#2B4035',textStyle:{color}};
  const result=themedChartTooltip(option,defaults);
  assert.equal(result.backgroundColor,defaults.backgroundColor);assert.equal(result.textStyle.color,color);
  assert.equal(result.trigger,'axis');assert.equal(result.formatter,formatter);assert.equal(result.axisPointer,option.axisPointer);
  assert.deepEqual(Object.keys(option),['trigger','formatter','axisPointer']);
 }
});
test('NB17-CHART-CONTRACT: explicit caller styles, hidden tooltips and array options survive without changing caller inputs',()=>{
 const defaults={backgroundColor:'#1A3025',borderColor:'#2B4035',textStyle:{color:'#F2F7F3',fontFamily:'caller font'}};
 const option=Object.freeze({show:false,backgroundColor:'#FFFFFF',textStyle:Object.freeze({color:'#10271E',fontWeight:700})});
 const result=themedChartTooltip([option,{trigger:'item'}],defaults);
 assert.equal(result[0].show,false);assert.equal(result[0].backgroundColor,'#FFFFFF');assert.deepEqual(result[0].textStyle,{color:'#10271E',fontFamily:'caller font',fontWeight:700});
 assert.equal(result[1].trigger,'item');assert.equal(result[1].backgroundColor,'#1A3025');assert.deepEqual(themedChartTooltip(undefined,defaults),defaults);assert.notEqual(result[0],option);
});
test('NB17-SOURCE: single chart continuation rejects unknown history and source/operator/manifest tampering; native scope remains empty',async()=>{
 const path='docs/design-system/no-build-followup-20261217/source-changes.json',raw=await fs.readFile(path),m=JSON.parse(raw.toString()),f='apps/web/components/aurora-chart.tsx';
 assert.deepEqual(Object.keys(m.sourceFiles),[f]);assert.equal(await reviewedNoBuildColourSourceHash(f,m.sourceFiles[f].before),hash(await fs.readFile(f)));
 await assert.rejects(reviewedNoBuildColourSourceHash(f,'unknown-history'),/unknown no-build/);
 for(const file of [f,'scripts/lib/reviewed-global-colours-20261216-source.mjs']){const bytes=await fs.readFile(file);try{await fs.appendFile(file,'\n');await assert.rejects(reviewedNoBuildColourSourceHash(f,m.sourceFiles[f].before),/unreviewed no-build/);}finally{await fs.writeFile(file,bytes);}}
 try{await fs.appendFile(path,'\n');await assert.rejects(reviewedNoBuildColourSourceHash(f,m.sourceFiles[f].before),/manifest cannot be altered/);}finally{await fs.writeFile(path,raw);}
});
