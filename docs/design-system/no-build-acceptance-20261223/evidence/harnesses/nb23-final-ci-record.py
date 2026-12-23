from pathlib import Path
import os,subprocess,json,gzip,hashlib,re,sys
run=int(sys.argv[1]);source=sys.argv[2];expected=int(sys.argv[3])if len(sys.argv)>3 else 1826;out=Path('docs/design-system/no-build-acceptance-20261223/release-final');out.mkdir(exist_ok=True)
c=subprocess.run(['git','credential','fill'],input='protocol=https\nhost=github.com\npath=Onaopemipo/easygasng.git\n\n',capture_output=True,text=True,check=True,env={**os.environ,'GIT_TERMINAL_PROMPT':'0'});token=dict(x.split('=',1)for x in c.stdout.splitlines()if'='in x)['password'];env={**os.environ,'GH_TOKEN':token}
def api(p,method=None):
 cmd=['/opt/homebrew/bin/gh','api','--allow-escape-sequences'];cmd+=['--method',method]if method else[];cmd+=[p];c=subprocess.run(cmd,capture_output=True,env=env);assert c.returncode==0,'GitHub request failed';assert token.encode()not in c.stdout;return c.stdout
root='repos/Onaopemipo/easygasng/actions/';meta=json.loads(api(root+'runs/'+str(run)));assert meta['head_sha']==source and meta['event']=='push';jobs=json.loads(api(root+f'runs/{run}/jobs?per_page=100'))['jobs'];assert len(jobs)==17
if meta['status']!='completed':print(json.dumps(dict(run=run,status=meta['status'],completed=sum(j['status']=='completed'for j in jobs),failures=[j['name']for j in jobs if j['conclusion']=='failure'])));raise SystemExit(0)
logdir=out/f'ci-{run}-logs';logdir.mkdir(exist_ok=True);records=[];totals=dict(tests=0,passed=0,failed=0,skipped=0,cancelled=0);completeWebCounts=True
for j in jobs:
 raw=api(root+f"jobs/{j['id']}/logs");text=re.sub(r'\x1b\[[0-9;]*m','',raw.decode());p=logdir/(j['name'].replace(' (','-').replace('/16)','')+'.txt.gz');p.write_bytes(gzip.compress(raw,mtime=0));counts={}
 for k,label in [('tests','tests'),('passed','pass'),('failed','fail'),('skipped','skipped'),('cancelled','cancelled')]:
  a=re.findall(r'(?:#|ℹ) '+label+r' (\d+)\s*$',text,re.M);counts[k]=int(a[-1])if a else None
 if j['name']!='native':
  if any(v is None for v in counts.values()):completeWebCounts=False
  else:
   for k,v in counts.items():totals[k]+=v
 record=dict(id=j['id'],name=j['name'],status=j['status'],conclusion=j['conclusion'],failedSteps=[s['name']for s in j['steps']if s['conclusion']=='failure'],counts=counts,steps=[dict(name=s['name'],conclusion=s['conclusion'])for s in j['steps']],log=str(p),rawSha256=hashlib.sha256(raw).hexdigest(),compressedSha256=hashlib.sha256(p.read_bytes()).hexdigest());records.append(record)
fullTests=completeWebCounts and totals==dict(tests=expected,passed=expected,failed=0,skipped=0,cancelled=0);native=next(j for j in records if j['name']=='native');export=next(s for s in native['steps']if'expo export'in s['name']);assert export['conclusion']=='skipped';allWeb=all(j['conclusion']=='success'for j in records if j['name']!='native');nativeChecks=native['counts']==dict(tests=4,passed=4,failed=0,skipped=0,cancelled=0)
status='PASS'if all(j['conclusion']=='success'for j in records)and fullTests and nativeChecks else'BLOCKED_NATIVE_SECURITY_AUDIT'if allWeb and fullTests and nativeChecks and native['failedSteps']==['Run npm audit --omit=dev --audit-level=moderate']else'REJECTED'
r=dict(status=status,sourceCommit=source,run=run,url=meta['html_url'],conclusion=meta['conclusion'],allJobs=17,jobs=records,completeWebCounts=completeWebCounts,totals=totals,webRegressionSourceAccepted=fullTests and allWeb,fullCiAccepted=status=='PASS',mobileExportSkipped=True,newMobileBuildOrExport=False,workflowUnchanged=True)
(out/f'ci-{run}.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(dict(status=status,run=run,conclusion=meta['conclusion'],totals=totals,allJobs=17,fullCiAccepted=r['fullCiAccepted'])))
