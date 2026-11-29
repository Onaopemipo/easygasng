import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
/** Accept real executed Node logs or structured hosted-run cases, never file/route existence alone. */
export function successfulEvidenceIds(text:string,path:string):Set<string>{
 const ids=new Set<string>();
 if(path.endsWith('.txt')){
  if(!/ℹ fail 0(?:\s|$)/m.test(text)||/ℹ fail [1-9]/m.test(text))return ids;
  for(const line of text.split('\n')){const m=line.match(/^✔\s+([^:\s]+)(?=[:\s])/);if(m){ids.add(m[1]);const full=line.replace(/^✔\s+/, '').replace(/\s+\([^)]*ms\).*$/, '');ids.add(full);if(full.includes(':'))ids.add(full.split(':')[0]);}}return ids;
 }
 if(!path.endsWith('.json'))return ids;
 let report:any;try{report=JSON.parse(text);}catch{return ids;}
 if(report.status!=='PASS'||report.failed!==0||!Array.isArray(report.cases)||report.total!==report.cases.length||report.passed!==report.total)return ids;
 for(const row of report.cases){if(report.evidenceType==='normalized-retained-observations'){if(!Array.isArray(row.sources)||!row.sources.length)return new Set();try{for(const source of row.sources){if(typeof source.path!=='string'||!source.path.startsWith('docs/')||source.path.includes('..')||createHash('sha256').update(readFileSync(source.path)).digest('hex')!==source.sha256)return new Set();}}catch{return new Set();}}if(row.status==='PASS'&&typeof row.id==='string')ids.add(row.id);else return new Set();}return ids;
}
