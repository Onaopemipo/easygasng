import subprocess,os,json,time,datetime
from pathlib import Path
run=51316515194;source='3f42529faf05f87b286f7d86fbadedc945a9e139';p=Path('docs/design-system/browser-commercial-20261223/fresh-3f42529f/evidence');history=[]
c=subprocess.run(['git','credential','fill'],input='protocol=https\nhost=github.com\npath=Onaopemipo/easygasng.git\n\n',capture_output=True,text=True,check=True,env={**os.environ,'GIT_TERMINAL_PROMPT':'0'});token=dict(x.split('=',1)for x in c.stdout.splitlines()if'='in x)['password'];env={**os.environ,'GH_TOKEN':token}
def api(route):
 c=subprocess.run(['/opt/homebrew/bin/gh','api','repos/Onaopemipo/easygasng/actions/'+route],capture_output=True,text=True,env=env,check=True);return json.loads(c.stdout)
last=None
for _ in range(120):
 r=api('runs/'+str(run));assert r['head_sha']==source;jobs=api(f'runs/{run}/jobs?per_page=100')['jobs'];d=dict(at=datetime.datetime.now(datetime.timezone.utc).isoformat(),sourceCommit=source,run=run,status=r['status'],conclusion=r['conclusion'],jobs=[dict(name=j['name'],status=j['status'],conclusion=j['conclusion'],currentStep=next((s['name']for s in j['steps']if s['status']=='in_progress'),None))for j in jobs]);history.append(d);(p/'final-ci-progress.json').write_text(json.dumps(dict(observations=history),indent=2)+'\n');summary=dict(status=r['status'],completed=sum(j['status']=='completed'for j in jobs),failures=[j['name']for j in jobs if j['conclusion']=='failure']);key=json.dumps(summary)
 if key!=last:print(key,flush=True);last=key
 if r['status']=='completed':
  subprocess.run(['python3','/private/tmp/bc23-ci-record.py',str(run),source],check=True);break
 time.sleep(30)
else:raise RuntimeError('CI remains unfinished; no deployment permitted')
