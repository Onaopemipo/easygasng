from pathlib import Path
import json,subprocess,os,time,datetime,hashlib
run=Path('docs/design-system/browser-commercial-20261223/fresh-3f42529f');source='3f42529faf05f87b286f7d86fbadedc945a9e139';registration=json.loads((run/'additional-text-focus-registration.json').read_text());script=run/'full-text-focus.mjs';assert hashlib.sha256(script.read_bytes()).hexdigest()==registration['harnessSha256']
for _ in range(360):
 try:v=json.loads((run/'evidence/final-visual-execution.json').read_text())
 except (FileNotFoundError,json.JSONDecodeError):v={}
 if v.get('status')=='PASS_PROCESS'and v.get('sourceCommit')==source:break
 if v.get('status')=='FAIL_PROCESS':raise RuntimeError('Supplemental visual run failed; no full-text acceptance started')
 time.sleep(5)
else:raise RuntimeError('Visual run remains pending')
assert not list(Path('.data/browser-commercial-20261223/owned-sessions').glob('*.json'));processes=[]
for engine in ['chromium','firefox','webkit']:
 log=run/'evidence'/('raw-full-text-focus-'+engine+'.txt');assert not log.exists();record=dict(sourceCommit=source,engine=engine,startedAt=datetime.datetime.now(datetime.timezone.utc).isoformat(),harnessSha256=registration['harnessSha256'],commonHarnessSha256=hashlib.sha256((run/'browser-common.mjs').read_bytes()).hexdigest(),rawLog=str(log),status='RUNNING');path=run/'evidence'/('full-text-focus-execution-'+engine+'.json');path.write_text(json.dumps(record,indent=2)+'\n');out=log.open('w');proc=subprocess.Popen(['node','--import','tsx',str(script),engine],stdout=out,stderr=subprocess.STDOUT,env={**os.environ,'BC23_TARGET':'candidate','PLAYWRIGHT_BROWSERS_PATH':'/private/tmp/easygas-browser-engines-20261224'});processes.append((proc,out,path,record,log))
while any(proc.poll()is None for proc,*_ in processes):time.sleep(5)
failed=False
for proc,out,path,record,log in processes:
 out.close();record.update(exitCode=proc.returncode,status='PASS_PROCESS'if proc.returncode==0 else'FAIL_PROCESS',finishedAt=datetime.datetime.now(datetime.timezone.utc).isoformat(),rawLogSha256=hashlib.sha256(log.read_bytes()).hexdigest());path.write_text(json.dumps(record,indent=2)+'\n');print(json.dumps({k:record[k]for k in ['engine','status','exitCode']}),flush=True);failed|=proc.returncode!=0
raise SystemExit(1 if failed else 0)
