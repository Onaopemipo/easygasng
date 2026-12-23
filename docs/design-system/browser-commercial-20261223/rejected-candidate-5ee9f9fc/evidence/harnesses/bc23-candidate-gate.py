from pathlib import Path
from urllib.parse import urlparse
import json,subprocess,os
p=Path('.data/browser-commercial-20261223');r=json.loads((p/'release.json').read_text());meta=subprocess.run(['/opt/homebrew/bin/vercel','api','/v13/deployments/'+r['candidateDeployment'],'--scope','onaopemipos-projects'],capture_output=True,text=True,check=True);d=json.loads(meta.stdout);assert d['meta']['browserCommercialSource']==r['sourceCommit'];
if d['readyState']!='READY':
 print('Candidate '+d['readyState']+'; application credential/UI cases not started.');raise SystemExit(3)
h=p/'gate-headers.txt';body=p/'gate-body.txt';c=subprocess.run(['/opt/homebrew/bin/vercel','curl','/login','--deployment',r['candidateUrl'],'--scope','onaopemipos-projects','--','--silent','--show-error','--header','x-vercel-set-bypass-cookie: true','--dump-header',str(h.resolve()),'--output',str(body.resolve()),'--write-out','%{http_code}'],capture_output=True,text=True,check=True);status=c.stdout.strip()[-3:];assert status in ['200','307'];assert status!='307' or any(line.lower()=='location: /login' for line in h.read_text().splitlines());cookies=[]
for line in h.read_text().splitlines():
 if line.lower().startswith('set-cookie:'):
  name,value=line.split(':',1)[1].strip().split(';',1)[0].split('=',1)
  if name.startswith('_vercel'):cookies.append(dict(name=name,value=value,domain=urlparse(r['candidateUrl']).hostname,path='/',expires=-1,httpOnly=True,secure=True,sameSite='None'))
assert cookies;f=p/'candidate-browser-auth.json';f.write_text(json.dumps(dict(cookies=cookies,origins=[]))+'\n');f.chmod(0o600)
Path('docs/design-system/browser-commercial-20261223/release/candidate-identity.json').write_text(json.dumps(dict(status='PASS',deployment=d['id'],readyState=d['readyState'],sourceCommit=r['sourceCommit'],protectionPreserved=True,credentialSource='existing controlled hosted-demo QA register',gateCookieDomainScoped=True,newMobileBuildOrExport=False),indent=2)+'\n');print('READY source-matched candidate; official deployment-protection cookie stored privately.')
