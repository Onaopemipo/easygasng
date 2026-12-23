from pathlib import Path
import json,time,subprocess,os,hashlib,datetime
run=Path('docs/design-system/browser-commercial-20261223/fresh-3f42529f');source='3f42529faf05f87b286f7d86fbadedc945a9e139';names=[('order-controls',12),('navigation',28),('commercial',30),('theme-proof',36),('interactions-read',7),('responsive-settled',12),('staff-widgets',12),('error-states',4),('menu-states-final',28)]
for _ in range(360):
 records=[]
 for engine in ['chromium','firefox','webkit']:
  for name,count in names:
   effective='order-controls-keyboard'if name=='order-controls'and engine=='webkit'else'navigation-ready'if name=='navigation'and engine=='chromium'else name
   path=run/'candidate'/('staff/'+engine+'/candidate-date-browser-corrected.json'if name=='staff-widgets'else effective+'-'+engine+'.json')
   try:d=json.loads(path.read_text())
   except (FileNotFoundError,json.JSONDecodeError):continue
   assert d.get('sourceCommit',d.get('webSource'))==source and d['runId']=='BC23-FRESH-3F42529F'and d['harnessSha256']==hashlib.sha256((run/(effective+'.mjs')).read_bytes()).hexdigest()
   assert d['status']=='PASS'and d['total']==d['passed']==count,'Fresh mandatory suite failed: '+str(path)
   records.append((path,count))
 if len(records)==27:
  assert sum(n for _,n in records)==507
  assert not list(Path('.data/browser-commercial-20261223/owned-sessions').glob('*.json'))
  script=run/'final-visual.mjs';log=run/'evidence/raw-final-visual.txt';assert not log.exists();receipt=dict(sourceCommit=source,startedAt=datetime.datetime.now(datetime.timezone.utc).isoformat(),harnessSha256=hashlib.sha256(script.read_bytes()).hexdigest(),commonHarnessSha256=hashlib.sha256((run/'browser-common.mjs').read_bytes()).hexdigest(),rawLog=str(log),status='RUNNING');(run/'evidence/final-visual-execution.json').write_text(json.dumps(receipt,indent=2)+'\n');print('All507 fresh cases pass. Starting four final viewport captures.',flush=True)
  with log.open('w')as output:r=subprocess.run(['node','--import','tsx',str(script)],stdout=output,stderr=subprocess.STDOUT,env={**os.environ,'BC23_TARGET':'candidate','PLAYWRIGHT_BROWSERS_PATH':'/private/tmp/easygas-browser-engines-20261224'})
  receipt.update(exitCode=r.returncode,status='PASS_PROCESS'if r.returncode==0 else'FAIL_PROCESS',finishedAt=datetime.datetime.now(datetime.timezone.utc).isoformat(),rawLogSha256=hashlib.sha256(log.read_bytes()).hexdigest());(run/'evidence/final-visual-execution.json').write_text(json.dumps(receipt,indent=2)+'\n');raise SystemExit(r.returncode)
 time.sleep(5)
raise RuntimeError('Fresh suite remains incomplete; no visual acceptance started')
